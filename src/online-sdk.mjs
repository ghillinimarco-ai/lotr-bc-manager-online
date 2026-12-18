import { getApps, initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { getDatabase, goOnline, goOffline, ref, onValue, get, set, remove, onDisconnect, serverTimestamp } from 'firebase/database';
import QRCode from 'qrcode';
import companyUtils from '../www/js/online-company.js';
import setupUtils from '../www/js/online-setup.js';
import matchUtils from '../www/js/online-match.js';

const APP_NAME = 'bc-manager-online';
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

async function connect(config, name = APP_NAME) {
    const deadline = Date.now() + 20000;
    const app = getApps().find(item => item.name === name) || initializeApp(config, name);
    const auth = getAuth(app);
    await within(auth.authStateReady(), deadline);
    const user = auth.currentUser || (await within(signInAnonymously(auth), deadline)).user;
    if (!user.isAnonymous) throw new Error('Identità online non valida.');
    const database = getDatabase(app);
    goOnline(database);
    try {
        await waitForConnection(database, deadline);
        return {database, uid: user.uid};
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

function stateFor(room, uid, connected, offset=0) {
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
        match: matchUtils.read(room?.battle,room?.setup?.id),
        offset, connected
    };
}

export async function openRoom(config, code, action, options = {}) {
    const path = roomPath(code);
    const {database, uid} = await connect(config, options.appName || APP_NAME);
    const roomRef = ref(database, path);
    let joined = false;
    try {
        if (action === 'create') {
            await bounded(set(roomRef, {version: 1, hostUid: uid, state: 'open', createdAt: serverTimestamp()}));
        } else if (action === 'join') {
            // A database rule atomically allows only the first guest to claim the empty slot.
            // If already a member, the subsequent authorized read permits re-entry.
            try { await bounded(set(ref(database, path + '/guestUid'), uid)); }
            catch (error) {
                if (!/permission.denied|permission_denied/i.test(String(error.code) + ' ' + error.message)) throw error;
            }
        } else {
            throw new Error('Operazione non valida.');
        }
        let room;
        try {room = (await bounded(get(roomRef))).val();}
        catch (error) {throw new Error('Stanza non disponibile: verifica il codice o chiedi un nuovo invito.');}
        if (!room || room.state !== 'open' || (room.hostUid !== uid && room.guestUid !== uid)) {
            throw new Error('Stanza non disponibile o già chiusa.');
        }
        if (options.company && !room.setup) {
            const summary=companyUtils.makeSummary(options.company);
            await bounded(set(ref(database,path+'/companies/'+uid),summary));
            // The first state already contains the server-acknowledged summary.
            room={...room,companies:{...room.companies,[uid]:summary}};
        }
        joined = true;
        const connectionId = [...crypto.getRandomValues(new Uint8Array(16))].map(byte => byte.toString(16).padStart(2,'0')).join('');
        const presenceRef = ref(database, path + '/presence/' + uid + '/' + connectionId);
        let active = true, live = false, epoch = 0, current = room, notify = () => {}, fail = () => {};
        let listening = false, offset=0, stopOffset=()=>{}, stopRoom = () => {}, stopConnected = () => {};
        const emit = () => {if (active) notify(stateFor(current, uid, live, offset));};
        function subscribe(onState, onError) {
            if (!active || listening) throw new Error('Sessione non disponibile.');
            listening = true;
            notify = onState;
            fail = onError;
            stopOffset=onValue(ref(database,'.info/serverTimeOffset'),snap=>{offset=Number(snap.val())||0;emit();});
            stopRoom = onValue(roomRef, snap => {
                current = snap.val();
                emit();
            }, error => {if(active){live=false;fail(error);}});
            stopConnected = onValue(ref(database,'.info/connected'), async snap => {
                const generation = ++epoch;
                live = false; emit();
                if (!active || snap.val() !== true || current?.state !== 'open') return;
                try {
                    // Register cleanup before advertising presence on every reconnect.
                    await bounded(onDisconnect(presenceRef).remove());
                    if (!active || generation !== epoch) return;
                    await bounded(set(presenceRef, true));
                    if (active && generation === epoch) {live = true; emit();}
                } catch (error) {if(active && generation===epoch){live=false;emit();fail(error);}}
            }, error => {if(active){live=false;fail(error);}});
            emit();
        }
        async function leave() {
            if (!active) return;
            active = false; ++epoch;
            stopRoom(); stopConnected(); stopOffset();
            try {
                if (live) await within(remove(presenceRef),Date.now()+4000);
            } catch (_) {
                // Server onDisconnect handles abrupt departures.
            } finally {goOffline(database);}
        }
        async function close() {
            if (!active || !live || current?.hostUid !== uid) throw new Error('Solo il creatore connesso può chiudere la stanza.');
            await bounded(set(ref(database,path+'/state'),'closed'));
        }
        async function updateCompany(value) {
            if(!active||!live||current?.state!=='open'||current.setup)throw new Error('Stanza non connessa o rating bloccato.');
            const summary=companyUtils.makeSummary(value);
            await bounded(set(ref(database,path+'/companies/'+uid),summary));
            return summary;
        }
        function requireOpenSetup(id){
            if(!active||!live||current?.state!=='open'||current?.setup?.id!==id||!id)throw Error('Preparazione non disponibile.');
        }
        async function startSetup(){
            if(!active||!live||current?.state!=='open'||current.hostUid!==uid||current.setup)throw Error('Preparazione non disponibile.');
            const id=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');
            await bounded(set(ref(database,path+'/setup'),{version:1,id}));
        }
        async function selectAdvantage(id,kind,detail=''){
            requireOpenSetup(id);
            await bounded(set(ref(database,path+'/setup/advantage'),setupUtils.advantage(id,kind,detail)));
        }
        async function selectScenario(id,mode,index=0,table=0,roll=0){
            requireOpenSetup(id);
            await bounded(set(ref(database,path+'/setup/scenario'),setupUtils.scenario(id,mode,index,table,roll)));
        }
        async function confirmSetup(id){
            requireOpenSetup(id);
            await bounded(set(ref(database,path+'/setup/ready/'+uid),id));
        }
        async function resetSetup(id){
            requireOpenSetup(id);
            await bounded(remove(ref(database,path+'/setup')));
        }
        async function startMatch(id,mode,duration){
            requireOpenSetup(id);
            if(current.hostUid!==uid||current.battle||!setupUtils.readSetup(current.setup,current.hostUid,current.guestUid)?.locked)throw Error('Battaglia non disponibile.');
            await bounded(set(ref(database,path+'/battle'),matchUtils.initial(id,mode,duration)));
        }
        async function clockAction(action){
            requireOpenSetup(current?.setup?.id);
            if(current.hostUid!==uid||!current.battle||current.battle.finish)throw Error('Cronometro non disponibile.');
            await bounded(set(ref(database,path+'/battle/clock'),matchUtils.nextClock(current.battle.clock,action,serverTimestamp())));
        }
        async function scoreAction(delta){
            requireOpenSetup(current?.setup?.id);
            if(!current.battle||current.battle.finish)throw Error('Battaglia non disponibile.');
            const key=current.hostUid===uid?'hostScore':'guestScore';
            await bounded(set(ref(database,path+'/battle/'+key),matchUtils.nextScore(current.battle[key],delta)));
        }
        function currentMatch(){
            requireOpenSetup(current?.setup?.id);
            const m=matchUtils.read(current.battle,current.setup.id);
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
                await bounded(set(ref(database,path+'/battle/dice/'+role()+'/'+key),{faces,at:serverTimestamp()}));
                return {key,faces};
            }finally{dicePending=false;}
        }
        async function confirmFinish(){
            const m=currentMatch();
            await bounded(set(ref(database,path+'/battle/finish/'+role()),matchUtils.confirmation(m)));
        }
        async function cancelFinish(){
            const m=currentMatch();
            if(!matchUtils.locked(m)||matchUtils.final(m))throw Error('Conferma non annullabile.');
            await bounded(remove(ref(database,path+'/battle/finish')));
        }
        async function verifiedResult(){
            const m=currentMatch();
            if(!matchUtils.final(m))throw Error('Risultato non confermato.');
            // Reaffirm an immutable confirmation and wait for server acknowledgement.
            await confirmFinish();
            if(!live)throw Error('Connessione non disponibile.');
            return matchUtils.result(m,role());
        }
        async function markApplied(){
            if(!matchUtils.final(currentMatch()))throw Error('Risultato non confermato.');
            await bounded(set(ref(database,path+'/battle/applied/'+role()),true));
        }
        return Object.freeze({rollDice,confirmFinish,cancelFinish,verifiedResult,markApplied,code, snapshot: () => stateFor(current,uid,live,offset), subscribe, leave, close, updateCompany,startSetup,selectAdvantage,selectScenario,confirmSetup,resetSetup,startMatch,clockAction,scoreAction});
    } finally {
        if (!joined) goOffline(database);
    }
}

export function inviteQR(url) {
    return QRCode.toDataURL(url, {width: 240, margin: 3, errorCorrectionLevel: 'M'});
}
