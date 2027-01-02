import { getApps, initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onIdTokenChanged } from 'firebase/auth';
import { getDatabase, goOnline, goOffline, ref, onValue, get, set, update, remove, onDisconnect, serverTimestamp } from 'firebase/database';
import QRCode from 'qrcode';
import jsQR from 'jsqr';

export function decodeInviteFrame(data,width,height){
    return jsQR(data,width,height,{inversionAttempts:'attemptBoth'})?.data||null;
}
import companyUtils from '../www/js/online-company.js';
import setupUtils from '../www/js/online-setup.js';
import matchUtils from '../www/js/online-match.js';
import customUtils from '../www/js/custom-scenarios.js';

import { createCampaignCloud } from './campaign-cloud.mjs';
import {makeLiveGearProbe} from './campaign-gear-probe.mjs';
import {makeGearClient} from './campaign-gear-client.mjs';
import {makeStoryClient} from './campaign-story-client.mjs';
import {makeNarrativeClient} from './campaign-story-membership-client.mjs';
import { createFriendlyCloudTransport } from './campaign-friendly-transport.mjs';
import { ACCOUNT_APP_NAME } from './account-auth.mjs';
const APP_NAME = 'bc-manager-online';
export const matchesPersonalIdentity=(user,uid)=>!!uid && !!user && user.uid===uid && !user.isAnonymous && user.emailVerified===true;
const CODE_RE = /^[0-9A-HJKMNP-TV-Z]{16}$/;

function within(promise, deadline) {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Connessione non disponibile: tempo scaduto.')), Math.max(0, deadline - Date.now()));
        Promise.resolve(promise).then(
            value => { clearTimeout(timer); resolve(value); },
            error => { clearTimeout(timer); reject(error); }
        );
    });
}

async function waitForConnection(database, deadline) {
    let stop = () => {};
    try {
        await within(new Promise((resolve, reject) => {
            stop = onValue(ref(database, '.info/connected'), snapshot => {
                if (snapshot.val() === true) resolve();
            }, reject);
        }), deadline);
    } finally {
        stop();
    }
}

async function connect(config, name = APP_NAME, personalUid = null) {
    const deadline = Date.now() + 20000;
    const app = getApps().find(item => item.name === name) || initializeApp(config, name);
    const auth = getAuth(app);
    await within(auth.authStateReady(), deadline);
    const user = personalUid ? auth.currentUser : auth.currentUser || (await within(signInAnonymously(auth), deadline)).user;
    if (personalUid ? !matchesPersonalIdentity(user,personalUid) : !user?.isAnonymous) throw Object.assign(Error('Identità online non valida.'),{code:'ROOM_IDENTITY'});
    if(personalUid) await within(user.getIdToken(true),deadline);
    if(personalUid && !matchesPersonalIdentity(auth.currentUser,personalUid))throw Object.assign(Error('Account cambiato.'),{code:'ROOM_IDENTITY'});
    const database = getDatabase(app);
    goOnline(database);
    try {
        await waitForConnection(database, deadline);
        return {database, uid: user.uid, auth};
    } catch (error) {
        goOffline(database);
        throw error;
    }
}

export async function testConnection(config) {
    const {database, uid} = await connect(config);
    try {
        await within(get(ref(database, 'connectionChecks/' + uid)), Date.now() + 15000);
        return true;
    } finally {
        goOffline(database);
    }
}

const roomPath = code => {
    if (!CODE_RE.test(code)) throw new Error('Codice di invito non valido.');
    return 'rooms/' + code;
};
const bounded = promise => within(promise, Date.now() + 15000);
// A client-side deadline does not cancel a Firebase set(). Keep the gate
// closed until Firebase actually acknowledges/rejects the original write.
export function createWriteGate(changed=()=>{},limit=bounded){
    let pending=null;
    return Object.freeze({
        get pending(){return pending;},
        async run(operation){
            if(pending)throw Error('Operazione precedente ancora in verifica.');
            const actual=Promise.resolve().then(operation);
            pending=actual;changed();
            const settled=actual.then(value=>{pending=null;changed();return value;},error=>{pending=null;changed();throw error;});
            return limit(settled);
        }
    });
}
const outstanding=new WeakMap();

function stateFor(room, uid, connected, offset=0, pending=false,custom=null) {
    const hasPresence = member => !!member && Object.values(room?.presence?.[member] || {}).some(value => value === true);
    return {
        closed: !room || room.state !== 'open',
        role: room?.hostUid === uid ? 'host' : room?.guestUid === uid ? 'guest' : null,
        guestJoined: !!room?.guestUid,
        hostOnline: hasPresence(room?.hostUid),
        guestOnline: hasPresence(room?.guestUid),
        hostCompany: companyUtils.readSummary(room?.companies?.[room?.hostUid]),
        guestCompany: companyUtils.readSummary(room?.companies?.[room?.guestUid]),
        setup: setupUtils.readSetup(room?.setup,room?.hostUid,room?.guestUid),
        match: matchUtils.read(room?.battle,room?.setup?.id,room?.setup?.scenario?.index,custom?.definition??null,customUtils),
        offset, connected, pending
    };
}

export async function openRoom(config, code, action, options = {}) {
    const path = roomPath(code);
    const personalUid=options.personalUid||null;
    const {database, uid, auth} = await connect(config, personalUid ? ACCOUNT_APP_NAME : options.appName || APP_NAME, personalUid);
    const identityValid=()=>!personalUid||matchesPersonalIdentity(auth.currentUser,personalUid);
    const requireIdentity=()=>{if(!identityValid())throw Object.assign(Error('Account cambiato.'),{code:'ROOM_IDENTITY'});};
    return openRoomSession({database,uid,auth},path,code,action,options,identityValid,requireIdentity);
}

// Same protocol for the ordinary room and the isolated friendly transport.
// Friendly paths can only be constructed by the emulator-only adapter below.
async function openRoomSession({database,uid,auth},path,code,action,options,identityValid,requireIdentity,friendly=null) {
    const personalUid=options.personalUid||null;
    const roomRef = ref(database, path);
    let joined = false;
    try {
        // A previous session may have exited after an uncertain write. Do
        // not begin a new session until its original request has settled.
        if(outstanding.has(database))await bounded(outstanding.get(database).catch(()=>{}));
        requireIdentity();
        if (friendly) {
            if (action === 'create' && uid===friendly.from) {
                if (!(await bounded(get(roomRef))).exists()) {
                    try {
                        await bounded(set(roomRef, {version:friendly.custom?2:1,hostUid:friendly.from,guestUid:friendly.to,state:'open',
                            createdAt:serverTimestamp(),companies:friendly.companies}));
                    } catch(error) {
                        // Only recover from a permission-denied concurrent creation.
                        if (!/permission.denied|permission_denied/i.test(String(error.code)+' '+error.message) ||
                            !(await bounded(get(roomRef))).exists()) throw error;
                    }
                }
            } else if (action !== 'resume') throw Error('Azione amichevole non valida.');
        } else if (action === 'create') {
            await bounded(set(roomRef, {version: 1, hostUid: uid, state: 'open', createdAt: serverTimestamp()}));
        } else if (action === 'join') {
            // A database rule atomically allows only the first guest to claim the empty slot.
            // If already a member, the subsequent authorized read permits re-entry.
            try { await bounded(set(ref(database, path + '/guestUid'), uid)); }
            catch (error) {
                if (!/permission.denied|permission_denied/i.test(String(error.code) + ' ' + error.message)) throw error;
            }
        } else if(action!=='resume') {
            throw new Error('Operazione non valida.');
        }
        let room;
        try {room = (await bounded(get(roomRef))).val();}
        catch (error) {throw new Error('Stanza non disponibile: verifica il codice o chiedi un nuovo invito.');}
        if (!room || room.version!==(friendly?.custom?2:1) || room.state !== 'open' || (room.hostUid !== uid && room.guestUid !== uid)) {
            const error=new Error('Stanza non disponibile o già chiusa.');if(room?.state==='closed')error.code='ROOM_CLOSED';throw error;
        }
        requireIdentity();
        if (!friendly && options.company && !room.setup) {
            const summary=companyUtils.makeSummary(options.company);
            await bounded(set(ref(database,path+'/companies/'+uid),summary));
            // The first state already contains the server-acknowledged summary.
            room={...room,companies:{...room.companies,[uid]:summary}};
        }
        requireIdentity();
        joined = true;
        const connectionId = [...crypto.getRandomValues(new Uint8Array(16))].map(byte => byte.toString(16).padStart(2,'0')).join('');
        const presenceRef = ref(database, path + '/presence/' + uid + '/' + connectionId);
        let active = true, live = false, epoch = 0, current = room, notify = () => {}, fail = () => {};
        let identityLost=false, stopIdentity=()=>{}, listening = false, offset=0, roomVersion=0, beforeWrite=null, stopOffset=()=>{}, stopRoom = () => {}, stopConnected = () => {};
        const snapshot=()=>{const r=beforeWrite||current,s=stateFor(r,uid,live&&!identityLost,offset,!!gate.pending,friendly?.custom);return {...s,invalidCustomMatch:!!(friendly?.custom&&r?.battle&&!s.match),identityLost,scenarioIndex:friendly?.scenarioIndex??null,customScenario:friendly?.custom?.definition??null};};
        const emit = () => {if (active) notify(snapshot());};
        const gate=createWriteGate(()=>{
            if(gate.pending)outstanding.set(database,gate.pending);
            else {outstanding.delete(database);beforeWrite=null;}
            emit();
        });
        function mutate(operation){
            requireIdentity();
            if(!active||!live||identityLost||gate.pending)throw Error('Connessione non pronta o operazione in verifica.');
            beforeWrite=current;
            return gate.run(operation);
        }
        function subscribe(onState, onError) {
            if (!active || listening) throw new Error('Sessione non disponibile.');
            listening = true;
            notify = onState;
            fail = onError;
            if(personalUid)stopIdentity=onIdTokenChanged(auth,user=>{
                if(!active||identityLost||matchesPersonalIdentity(user,personalUid))return;
                identityLost=true;live=false;++epoch;goOffline(database);emit();fail(Error('Account cambiato. Esci e accedi nuovamente.'));
            });
            stopOffset=onValue(ref(database,'.info/serverTimeOffset'),snap=>{offset=Number(snap.val())||0;emit();});
            stopRoom = onValue(roomRef, snap => {
                roomVersion++;current = snap.val();
                emit();
            }, error => {if(active){++epoch;live=false;emit();fail(error);}});
            stopConnected = onValue(ref(database,'.info/connected'), async snap => {
                const generation = ++epoch;
                live = false; emit();
                if (!active || identityLost || !identityValid() || snap.val() !== true) return;
                try {
                    // Read the room again before restoring controls. Never
                    // overwrite a more recent subscription event with an older read.
                    const version=roomVersion;
                    const fresh=(await bounded(get(roomRef))).val();
                    if(!active||generation!==epoch)return;
                    if(roomVersion===version)current=fresh;
                    if(current?.state!=='open'){emit();return;}
                    // Register cleanup before advertising presence on every reconnect.
                    await bounded(onDisconnect(presenceRef).remove());
                    if (!active || generation !== epoch) return;
                    await bounded(set(presenceRef, true));
                    if(gate.pending)await bounded(gate.pending.catch(()=>{}));
                    if (active && generation === epoch) {live = true; emit();}
                } catch (error) {if(active && generation===epoch){live=false;emit();fail(error);}}
            }, error => {if(active){live=false;fail(error);}});
            emit();
        }
        function reconnect(){
            if(!active||identityLost||!identityValid())throw Error('Sessione non disponibile.');
            live=false;++epoch;emit();goOffline(database);goOnline(database);
        }
        async function leave() {
            if (!active) return;
            active = false; ++epoch;
            stopRoom(); stopConnected(); stopOffset(); stopIdentity();
            try {
                if (live && identityValid()) await within(remove(presenceRef),Date.now()+4000);
            } catch (_) {
                // Server onDisconnect handles abrupt departures.
            } finally {if(!friendly)goOffline(database);}
        }
        async function close() {
            if(friendly?.official)throw Error('Chiusura ufficiale non disponibile.');
            const m=matchUtils.read(current?.battle,current?.setup?.id,current?.setup?.scenario?.index);
            const completed=matchUtils.final(m)&&m.applied?.host&&m.applied?.guest;
            if (!active || !live || (current?.hostUid!==uid&&!(current?.guestUid===uid&&completed))) throw new Error('Chiusura non consentita.');
            await mutate(()=>set(ref(database,path+'/state'),'closed'));
        }
        async function updateCompany(value) {
            if(friendly||!active||!live||gate.pending||current?.state!=='open'||current.setup)throw new Error('Stanza non connessa o rating bloccato.');
            const summary=companyUtils.makeSummary(value);
            await mutate(()=>set(ref(database,path+'/companies/'+uid),summary));
            return summary;
        }
        function requireOpenSetup(id){
            if(!active||!live||gate.pending||current?.state!=='open'||current?.setup?.id!==id||!id)throw Error('Preparazione non disponibile.');
        }
        async function startSetup(){
            if(!active||!live||gate.pending||current?.state!=='open'||current.hostUid!==uid||current.setup)throw Error('Preparazione non disponibile.');
            const id=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');
            await mutate(()=>set(ref(database,path+'/setup'),{version:2,id}));
        }
        async function selectAdvantage(id,kind,detail=''){
            requireOpenSetup(id);
            const value=setupUtils.advantage(id,kind,detail),role=current.hostUid===uid?'host':'guest';
            const host=companyUtils.readSummary(current.companies?.[current.hostUid]),guest=companyUtils.readSummary(current.companies?.[current.guestUid]);
            if(!setupUtils.validateChoice(value,current.setup.version,host,guest,role,!!(friendly?.custom||friendly?.scenarioIndex)))throw Error('Budget rating non valido.');
            await mutate(()=>set(ref(database,path+'/setup/advantage'),value));
        }
        async function selectScenario(id,mode,index=0,table=0,roll=0){
            requireOpenSetup(id);
            if(friendly?.custom&&(mode!=='none'||index!==0||table!==0||roll!==0))throw Error('Scenario personalizzato concordato.');
            if(friendly?.scenarioIndex&&(mode!=='manual'||index!==friendly.scenarioIndex))throw Error('Scenario diverso da quello concordato.');
            await mutate(()=>set(ref(database,path+'/setup/scenario'),setupUtils.scenario(id,mode,index,table,roll)));
        }
        async function confirmSetup(id){
            requireOpenSetup(id);
            await mutate(()=>set(ref(database,path+'/setup/ready/'+uid),id));
        }
        async function resetSetup(id){
            requireOpenSetup(id);
            await mutate(()=>remove(ref(database,path+'/setup')));
        }
        async function startMatch(id,mode,duration){
            requireOpenSetup(id);
            if(current.hostUid!==uid||current.battle||!setupUtils.readSetup(current.setup,current.hostUid,current.guestUid)?.locked)throw Error('Battaglia non disponibile.');
            await mutate(()=>set(ref(database,path+'/battle'),matchUtils.initial(id,mode,duration)));
        }
        async function clockAction(action){
            requireOpenSetup(current?.setup?.id);
            if(current.hostUid!==uid||!current.battle||current.battle.finish)throw Error('Cronometro non disponibile.');
            await mutate(()=>set(ref(database,path+'/battle/clock'),matchUtils.nextClock(current.battle.clock,action,serverTimestamp())));
        }
        async function scoreAction(delta){
            requireOpenSetup(current?.setup?.id);
            if(friendly?.custom||!current.battle||current.battle.finish)throw Error('Battaglia non disponibile.');
            const key=current.hostUid===uid?'hostScore':'guestScore';
            await mutate(()=>set(ref(database,path+'/battle/'+key),matchUtils.nextScore(current.battle[key],delta)));
        }
        async function scoreCriterion(row,value){
            const m=currentMatch();
            if(matchUtils.locked(m))throw Error('Battaglia non disponibile.');
            const key=role()+'Score';
            await mutate(()=>set(ref(database,path+'/battle/'+key),friendly?.custom?matchUtils.nextCustomCriterion(m[key],friendly.custom.definition,role()==='host'?'attacker':'defender',row,value,customUtils):matchUtils.nextCriterion(m[key],current.setup.scenario.index,row,value)));
        }
        function currentMatch(){
            requireOpenSetup(current?.setup?.id);
            const m=matchUtils.read(current.battle,current.setup.id,current.setup.scenario?.index,friendly?.custom?.definition??null,customUtils);
            if(!m)throw Error('Battaglia non disponibile.');
            return m;
        }
        const role=()=>current.hostUid===uid?'host':'guest';
        let dicePending=false;
        async function rollDice(count){
            const m=currentMatch();
            if(matchUtils.locked(m)||dicePending)throw Error('Lancio non disponibile.');
            const key=matchUtils.nextRollKey(m.dice,role()),faces=matchUtils.rollFaces(count,b=>crypto.getRandomValues(b));
            dicePending=true;
            try{
                await mutate(()=>set(ref(database,path+'/battle/dice/'+role()+'/'+key),{faces,at:serverTimestamp()}));
                return {key,faces};
            }finally{dicePending=false;}
        }
        async function confirmFinish(){
            const m=currentMatch();
            const side=role(),other=side==='host'?'guest':'host',confirmation=matchUtils.confirmation(m);
            if(!friendly?.rankingVersion)return mutate(()=>set(ref(database,path+'/battle/finish/'+side),confirmation));
            const ledgerPath='campaignResultLedgerV1/'+friendly.ledgerKey;
            await mutate(async()=>{
                const submit=async battle=>{
                    const changes={[path+'/battle/finish/'+side]:confirmation};
                    if(battle.finish?.[other]&&!(await bounded(get(ref(database,ledgerPath)))).exists()){
                        const cid=friendly.ledgerKey.split('/')[0],ids=(await bounded(get(ref(database,'campaignCloudV1/'+cid+'/meta')))).val()?.identities||{};
                        const [,from,to]=friendly.ledgerKey.split('/');
                        changes[ledgerPath]={...(ids[from]?{fromCompany:ids[from]}:{}),...(ids[to]?{toCompany:ids[to]}:{}),version:friendly.rankingVersion,source:'online',matchId:battle.id,scoreFrom:battle.hostScore.points,scoreTo:battle.guestScore.points,at:serverTimestamp()};
                    }
                    requireIdentity();return update(ref(database),changes);
                };
                try{await submit(m);}catch(e){
                    // Two first confirmations can race. Retry only with the
                    // same score/clock revisions and a newly visible opponent consent.
                    if(!/permission.denied|permission_denied/i.test(String(e.code)+' '+e.message))throw e;
                    const fresh=(await bounded(get(roomRef))).val()?.battle;
                    if(!fresh?.finish?.[other]||fresh.id!==m.id||JSON.stringify(matchUtils.confirmation(fresh))!==JSON.stringify(confirmation))throw e;
                    await submit(fresh);
                }
            });
        }
        async function cancelFinish(){
            const m=currentMatch();
            if(!matchUtils.locked(m)||matchUtils.final(m))throw Error('Conferma non annullabile.');
            await mutate(()=>remove(ref(database,path+'/battle/finish')));
        }
        async function verifiedResult(){
            const m=currentMatch();
            if(!matchUtils.final(m))throw Error('Risultato non confermato.');
            // Reaffirm an immutable confirmation and wait for server acknowledgement.
            await confirmFinish();
            if(!live||gate.pending)throw Error('Connessione non disponibile.');
            const result=matchUtils.result(m,role());
            return friendly?{...result,id:'friendly-'+m.id,temporary:true}:result;
        }
        async function markApplied(){
            if(friendly?.official)throw Error('Registrazione ufficiale non disponibile.');
            if(!matchUtils.final(currentMatch()))throw Error('Risultato non confermato.');
            await mutate(()=>set(ref(database,path+'/battle/applied/'+role()),true));
        }
        return Object.freeze({...(friendly?{temporary:true,official:!!friendly.official}:{}),rollDice,confirmFinish,cancelFinish,verifiedResult,markApplied,code, snapshot, subscribe, reconnect, leave, close, updateCompany,startSetup,selectAdvantage,selectScenario,confirmSetup,resetSetup,startMatch,clockAction,scoreAction,scoreCriterion});
    } finally {
        if (!joined&&!friendly) goOffline(database);
    }
}

export function isFriendlyEmulatorDatabase(database) {
    try {
        const {projectId,databaseURL}=database.app.options;
        const u=new URL(databaseURL);
        return projectId==='demo-bc-campaign'&&u.protocol==='http:'&&['127.0.0.1','localhost'].includes(u.hostname)&&
            !!u.port&&u.pathname==='/'&&!u.username&&!u.password&&!u.hash&&
            u.searchParams.size===1&&u.searchParams.get('ns')==='demo-bc-campaign-default-rtdb';
    } catch (_) {return false;}
}
const TEST_PROJECT='lotr-bc-campaign-test';
const TEST_DATABASE='https://lotr-bc-campaign-test-default-rtdb.europe-west1.firebasedatabase.app';
export function isCampaignTestConfig(config){
    return config?.projectId===TEST_PROJECT&&config?.databaseURL===TEST_DATABASE&&config?.authDomain===TEST_PROJECT+'.firebaseapp.com';
}
export const isCampaignTestDatabase=db=>isFriendlyEmulatorDatabase(db)||isCampaignTestConfig(db?.app?.options);
// Only the isolated remote test project can use the existing personal-account
// Firebase instance. No caller-supplied arbitrary project is accepted.
export async function connectCampaignTest(config,uid){
    if(!isCampaignTestConfig(config))throw Error('Ambiente di collaudo non valido.');
    const {database,auth}=await connect(config,ACCOUNT_APP_NAME,uid);
    if(!isCampaignTestDatabase(database)||!matchesPersonalIdentity(auth.currentUser,uid))throw Error('Identità non valida.');
    const marker=ref(database,'accountBackups/'+uid+'/closed');
    if((await get(marker)).val()===true)throw Object.assign(Error('Account chiuso definitivamente.'),{code:'CAMPAIGN_ACCOUNT_CLOSED'});
    if(!matchesPersonalIdentity(auth.currentUser,uid))throw Error('Identità non valida.');
    const cloud=createCampaignCloud(database,auth,uid),transport=createFriendlyCloudTransport(database,auth,uid);
    const identityValid=()=>matchesPersonalIdentity(auth.currentUser,uid);
    const runGearProbe=makeLiveGearProbe({config,origin:typeof location==='object'?location.origin:'',cloud,auth,uid,identityValid});
    const editEquipment=makeGearClient({config,origin:typeof location==='object'?location.origin:'',auth,uid,identityValid});
    const storyRequest=makeStoryClient({config,origin:typeof location==='object'?location.origin:'',auth,uid,identityValid});
    const narrativeRequest=makeNarrativeClient({config,origin:typeof location==='object'?location.origin:'',auth,uid,identityValid});
    return Object.freeze({cloud,transport,identityValid,runGearProbe,editEquipment,storyRequest,narrativeRequest,
      subscribeIdentity:fn=>{const offAuth=onIdTokenChanged(auth,user=>fn(matchesPersonalIdentity(user,uid)));const offClose=onValue(marker,s=>{if(s.val()===true)fn(false,'closed');},()=>fn(false,'revoked'));return ()=>{offAuth();offClose();};}});
}
// Internal integration gate: only Firebase Emulator Suite, never production.
// The UI must not wire campaign friends through the ordinary personal lobby.
export async function openFriendlyRoomOnEmulator(connection,challenge,action,proof,backend='prototype',rankingVersion=null,scenarioIndex=null,custom=null) {
    const {database,uid,auth}=connection;
    const {campaignId,from,to,id}=challenge;
    const key=/^[A-Za-z0-9_-]{1,128}$/;
    if(!(backend!=='prototype'?isCampaignTestDatabase(database):isFriendlyEmulatorDatabase(database))||!['campaignId','from','to','id'].every(k=>typeof challenge[k]==='string'&&key.test(challenge[k]))||
        !/^[a-f0-9]{32}$/.test(id)||from===to||![from,to].includes(uid)||!matchesPersonalIdentity(auth.currentUser,uid))throw Error('Sessione amichevole test non valida.');
    const identityValid=()=>matchesPersonalIdentity(auth.currentUser,uid);
    const requireIdentity=()=>{if(!identityValid())throw Object.assign(Error('Account cambiato.'),{code:'ROOM_IDENTITY'});};
    requireIdentity();
    if(!['prototype','cloud','official'].includes(backend))throw Error('Repository non valido.');
    if(scenarioIndex!==null&&(backend!=='official'||!Number.isInteger(scenarioIndex)||scenarioIndex<1||scenarioIndex>18))throw Error('Scenario concordato non valido.');
    if(custom&&(backend!=='official'||scenarioIndex!==null))throw Error('Scenario custom non valido.');
    const path=(backend!=='prototype'?'campaignFriendlyRoomsV1/':'friendlyRoomsPrototype/')+[campaignId,from,to,id].join('/');
    const companies=proof?{[from]:companyUtils.makeSummary(proof[from]),[to]:companyUtils.makeSummary(proof[to])}:null;
    return openRoomSession(connection,path,id,action,{personalUid:uid},identityValid,requireIdentity,{from,to,companies,official:backend==='official',rankingVersion:backend==='official'?rankingVersion:null,scenarioIndex,custom,ledgerKey:[campaignId,from,to,id].join('/')});
}

export function inviteQR(url) {
    return QRCode.toDataURL(url, {width: 240, margin: 3, errorCorrectionLevel: 'M'});
}


export { createAccountAuth } from "./account-auth.mjs";




// Read-only canonical catalogue for detached campaign foundation.
export {foundationOptions,foundedStarter} from './campaign-story-starters.mjs';
