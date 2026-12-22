// Integration transport for two authenticated clients on the isolated emulator.
// No production paths, no writes to companies, accounts or ordinary rooms.
import {ref,get,set,onValue,serverTimestamp} from 'firebase/database';
import {createWriteGate,matchesPersonalIdentity,isFriendlyEmulatorDatabase,isCampaignTestDatabase,openFriendlyRoomOnEmulator} from './online-sdk.mjs';
const key=/^[A-Za-z0-9_-]{1,128}$/;
const roomId=/^[a-f0-9]{32}$/;
const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
const checkKey=v=>{if(typeof v!=='string'||!key.test(v))throw Error('Identificativo non valido.');return v;};
const revision=v=>{if(!Number.isSafeInteger(v)||v<1||v>2147483647)throw Error('Revisione non valida.');return v;};
const limit=p=>{let timer;return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Operazione ancora in verifica.')),15000);})]).finally(()=>clearTimeout(timer));};
export function createFriendlyEmulatorTransport(database,auth,expectedUid){return createTransport(database,auth,expectedUid,false);}
export function createFriendlyCloudTransport(database,auth,expectedUid){return createTransport(database,auth,expectedUid,true);}
function createTransport(database,auth,expectedUid,cloud){
    if(!(cloud?isCampaignTestDatabase(database):isFriendlyEmulatorDatabase(database)))throw Error('Disponibile soltanto nell’ambiente di collaudo.');
    const uid=checkKey(expectedUid);
    const requireIdentity=()=>{if(disposed||!matchesPersonalIdentity(auth.currentUser,uid))throw Error('Account non valido o cambiato.');};
    const gate=createWriteGate(()=>{},limit);
    let connected=false,disposed=false;
    const stop=onValue(ref(database,'.info/connected'),snapshot=>{connected=snapshot.val()===true;},()=>{connected=false;});
    const dispose=()=>{disposed=true;connected=false;stop();};
    const pairPath=(campaignId,from,to)=>{
        [campaignId,from,to].forEach(checkKey);
        if(from===to||![from,to].includes(uid))throw Error('Partecipanti non validi.');
        return (cloud?'campaignFriendlySessionsV1/':'friendlySessionsPrototype/')+[campaignId,from,to].join('/');
    };
    const path=c=>{
        if(!c||typeof c.id!=='string'||!roomId.test(c.id))throw Error('Sfida non valida.');
        return pairPath(c.campaignId,c.from,c.to)+'/'+c.id;
    };
    async function read(p){
        requireIdentity();
        const value=(await limit(get(ref(database,p)))).val();
        requireIdentity();return value;
    }
    async function write(p,value){
        requireIdentity();
        if(gate.pending||!connected)throw Error('Connessione non pronta.');
        requireIdentity();
        return gate.run(()=>{requireIdentity();return set(ref(database,p),value);});
    }
    async function summaries(campaignId,from,to){
        if(!cloud)return await read('companyPrototype/'+checkKey(campaignId)+'/battleSummaries')||{};
        const p='campaignCloudV1/'+checkKey(campaignId)+'/companies/';
        const [a,b]=await Promise.all([read(p+checkKey(from)),read(p+checkKey(to))]);
        if(a?.state!=='approved'||b?.state!=='approved')throw Error('Compagnie non approvate.');
        return {[from]:a,[to]:b};
    }
    async function request(campaignId,to){
        const c=Object.freeze({campaignId:checkKey(campaignId),from:uid,to:checkKey(to),id:id()});
        const p=path(c);
        const all=await summaries(campaignId,uid,to);
        await write(p,{state:'requested',createdAt:serverTimestamp(),hostRevision:revision(all[uid]?.revision),guestRevision:revision(all[to]?.revision)});
        return c;
    }
    async function respond(c,state){
        if(!((c.to===uid&&['accepted','declined'].includes(state))||(c.from===uid&&state==='cancelled')))throw Error('Azione non consentita.');
        const p=path(c),old=await read(p);
        if(old?.state!=='requested')throw Error('Sfida non più disponibile.');
        await write(p,{...old,state});
    }
    function subscribePair(campaignId,from,to,change,error){
        requireIdentity();
        return onValue(ref(database,pairPath(campaignId,from,to)),snap=>{
            try{requireIdentity();change(snap.val()||{});}catch(e){error(e);}
        },error);
    }
    function subscribeRoomState(c,change,error){
        requireIdentity();
        const room=(cloud?'campaignFriendlyRoomsV1/':'friendlyRoomsPrototype/')+path(c).split('/').slice(1).join('/')+'/state';
        return onValue(ref(database,room),snap=>{try{requireIdentity();change(snap.val());}catch(e){error(e);}},error);
    }
    async function open(c,action='resume'){
        const data=await read(path(c));
        if(data?.state!=='accepted')throw Error('Sfida non accettata.');
        let proof=null;
        if(action==='create'){
            if(uid!==c.from)throw Error('Solo il mittente apre la stanza.');
            const all=await summaries(c.campaignId,c.from,c.to);
            if(all[c.from]?.revision!==data.hostRevision||all[c.to]?.revision!==data.guestRevision)throw Error('Compagnia aggiornata: invia una nuova sfida.');
            proof={[c.from]:all[c.from].summary,[c.to]:all[c.to].summary};
        }
        requireIdentity();
        return openFriendlyRoomOnEmulator({database,uid,auth},c,action,proof,cloud?'cloud':'prototype');
    }
    return Object.freeze({request,respond,subscribePair,subscribeRoomState,read:c=>read(path(c)),open,dispose});
}
