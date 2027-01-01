// Canonical cloud repository. Integration gate: only the local Firebase emulator.
import {ref,get,set,update,onValue,increment,serverTimestamp} from 'firebase/database';
import {createWriteGate,matchesPersonalIdentity,isCampaignTestDatabase,openFriendlyRoomOnEmulator} from './online-sdk.mjs';
import company from '../www/js/campaign-company.js';
import ranking from '../www/js/campaign-ranking.js';
import companySummary from '../www/js/online-company.js';
import {STANDARD_SCENARIOS,confirmedStandardIndex,standardGroupIndices,standardDrawPool,drawFromStandardPool,normalizeCampaignScenario,parseCampaignScenario,catalogueRows,nextCatalogueSlot,proposalRows,normalizeProposalReason,customOfficialScenario,mixedDrawPool,drawMixed} from './campaign-scenarios.mjs';
const ID=/^[a-f0-9]{32}$/, UID=/^[A-Za-z0-9_-]{1,128}$/;
const uuid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
const key=(value,re=ID)=>{if(typeof value!=='string'||!re.test(value))throw Error('Identificativo non valido.');return value;};
const name=(value,max=80)=>company.text(value,max);
const one=(v,allowed)=>{if(!allowed.includes(v))throw Error('Opzione non valida.');return v;};
const integer=(v,min,max)=>{if(!Number.isSafeInteger(v)||v<min||v>max)throw Error('Numero non valido.');return v;};
const bool=v=>{if(typeof v!=='boolean')throw Error('Opzione non valida.');return v;};
const timeout=p=>{let timer;return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Operazione ancora in verifica.')),15000);})]).finally(()=>clearTimeout(timer));};
const campaignPath=cid=>'campaignCloudV1/'+key(cid);
export function encodeCampaignInvite(cid,token){return 'CP-'+key(cid).toUpperCase()+'-'+key(token).toUpperCase();}
export function decodeCampaignInvite(value){
    const m=/^CP-([a-f0-9]{32})-([a-f0-9]{32})$/i.exec(String(value||'').trim());
    if(!m)throw Error('Codice campagna non valido.');
    return {cid:m[1].toLowerCase(),token:m[2].toLowerCase()};
}
export function normalizeCloudSettings(input={}){
    return {name:name(input.name),limit:integer(input.limit??20,1,20),founderPlayer:bool(input.founderPlayer??false),
        lateJoin:bool(input.lateJoin??false),spectators:bool(input.spectators??false),companyApproval:bool(input.companyApproval??true),
        visibility:one(input.visibility??'summary',['summary','middle','full']),companies:one(input.companies??'both',['new','existing','both']),
        mode:one(input.mode??'free',['free','turns'])};
}
export function normalizeTurnSettings(input={}){
    return {pairing:one(input.pairing,['free','manual','random']),battles:integer(input.battles,1,20)};
}
// A slot is one scheduling opportunity, including a rest. A fixture links
// to exactly one current official appointment; the authoritative ledger stores results.
const fixturesPath=cid=>'campaignTurnFixturesV1/'+key(cid);
const pairKey=(a,b)=>[a,b].sort().join('/');
export function planRandomTurn(players,battles,history=[],random=Math.random){
    integer(battles,1,20);
    const ids=[...new Set(players.map(v=>key(v,UID)))];
    if(ids.length<2||ids.length>20)throw Error('Servono almeno due compagnie approvate.');
    const counts=new Map(),rests=new Map();
    for(const g of history){if(g.b){const k=pairKey(g.a,g.b);counts.set(k,(counts.get(k)||0)+1);}else rests.set(g.a,(rests.get(g.a)||0)+1);}
    const out=[];
    for(let n=1;n<=battles;n++){
        const order=[...ids];
        for(let i=order.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
        if(order.length%2){ // Rotate rests first, prioritizing those with fewest historical rests.
            const min=Math.min(...order.map(u=>rests.get(u)||0)),i=order.findIndex(u=>(rests.get(u)||0)===min),[a]=order.splice(i,1);
            out.push({a,b:'',sa:n,sb:0,date:0});rests.set(a,(rests.get(a)||0)+1);
        }
        // Exact minimum-weight perfect matching for this scheduling lane.
        // Penalize repeats first, then multiplicity; randomized order breaks ties.
        const memo=new Map(),chosen=new Map(),cost=(a,b)=>{const k=counts.get(pairKey(a,b))||0;return k?100000+k:0;};
        const solve=mask=>{
            if(!mask)return 0;if(memo.has(mask))return memo.get(mask);
            const first=31-Math.clz32(mask&-mask),remain=mask^(1<<first);let best=Infinity,other=-1;
            for(let j=first+1;j<order.length;j++)if(remain&(1<<j)){const v=cost(order[first],order[j])+solve(remain^(1<<j));if(v<best){best=v;other=j;}}
            memo.set(mask,best);chosen.set(mask,other);return best;
        };
        let mask=(1<<order.length)-1;solve(mask);
        while(mask){const i=31-Math.clz32(mask&-mask),j=chosen.get(mask),a=order[i],b=order[j],k=pairKey(a,b);out.push({a,b,sa:n,sb:n,date:0});counts.set(k,(counts.get(k)||0)+1);mask^=(1<<i)|(1<<j);}
    }
    return out;
}
const turnsPath=cid=>'campaignTurnsV1/'+key(cid);
export function createCampaignCloud(database,auth,expectedUid){
    if(!isCampaignTestDatabase(database))throw Error('Repository disponibile soltanto nell’ambiente di collaudo.');
    const uid=key(expectedUid,UID);
    let disposed=false,connected=false;
    const requireIdentity=()=>{if(disposed||!matchesPersonalIdentity(auth.currentUser,uid))throw Error('Account non disponibile o cambiato.');};
    const gate=createWriteGate(()=>{},timeout);
    const stop=onValue(ref(database,'.info/connected'),s=>{connected=s.val()===true;},()=>{connected=false;});
    const listeners=new Set();
    function dispose(){disposed=true;connected=false;stop();for(const unsub of listeners)unsub();listeners.clear();}
    async function read(p){requireIdentity();const s=await timeout(get(ref(database,p)));requireIdentity();return s.val();}
    async function write(values){
        requireIdentity();if(!connected||gate.pending)throw Error('Connessione non pronta o operazione in verifica.');
        return gate.run(()=>{requireIdentity();return update(ref(database),values);});
    }
    function listen(p,onData,onError){
        requireIdentity();
        const off=onValue(ref(database,p),s=>{try{requireIdentity();onData(s.val());}catch(e){onError(e);}},onError);
        listeners.add(off);return ()=>{off();listeners.delete(off);};
    }
    const displayName=label=>name(label||auth.currentUser?.displayName||'Giocatore',40);
    function record(kind,label,admin=false){return {name:displayName(label),kind,admin,state:'active',joinedAt:serverTimestamp(),reason:''};}
    async function create(settings,label){
        const cfg=normalizeCloudSettings(settings),cid=uuid(),p=campaignPath(cid);
        const value={meta:{schema:1,owner:uid,...cfg,status:'preparation',createdAt:serverTimestamp()},
            admission:{players:cfg.founderPlayer?1:0,observers:0,revision:0,lastUid:uid},members:{[uid]:record(cfg.founderPlayer?'player':'organizer',label,true)}};
        await write({[p]:value,['campaignIndexV1/'+uid+'/'+cid]:true});return cid;
    }
    async function issueInvite(cid,{kind='player',maxUses=20,days=7}={}){
        const p=campaignPath(cid),token=uuid();
        one(kind,['player','observer']);integer(maxUses,1,20);integer(days,1,30);
        await write({[p+'/invites/'+token]:{kind,maxUses,uses:0,enabled:true,expiresAt:Date.now()+days*86400000-1000}});
        return encodeCampaignInvite(cid,token);
    }
    async function revokeInvite(value){
        const {cid,token}=decodeCampaignInvite(value),p=campaignPath(cid)+'/invites/'+token;
        const old=await read(p);if(!old?.enabled)throw Error('Invito non attivo.');
        await write({[p]:{...old,enabled:false}});
    }
    async function join(code,label){
        const {cid,token}=decodeCampaignInvite(code),p=campaignPath(cid);
        const invitation=await read(p+'/invites/'+token);
        if(!invitation?.enabled||invitation.expiresAt<=Date.now()||invitation.uses>=invitation.maxUses)throw Error('Invito non disponibile.');
        const kind=one(invitation.kind,['player','observer']);
        const values={[p+'/members/'+uid]:record(kind,label),[p+'/claims/'+uid]:token,[p+'/invites/'+token+'/uses']:increment(1),
            [p+'/admission/'+(kind==='player'?'players':'observers')]:increment(1),[p+'/admission/revision']:increment(1),
            [p+'/admission/lastUid']:uid,['campaignIndexV1/'+uid+'/'+cid]:true};
        await write(values);return cid;
    }
    async function listWithUnavailable(){
        requireSettledConnection();
        const index=await read('campaignIndexV1/'+uid)||{};
        const unavailable=[];
        const entries=await Promise.all(Object.keys(index).map(async cid=>{
            try{const meta=await read(campaignPath(cid)+'/meta');if(meta)return {id:cid,meta};}
            catch(e){if(!/permission.denied|permission_denied/i.test(String(e)))throw e;}
            unavailable.push(cid);return null;
        }));
        requireSettledConnection();
        return {rows:entries.filter(Boolean),unavailable:unavailable.sort()};
    }
    async function list(){return (await listWithUnavailable()).rows;}
    // Only the caller's index, never campaign contents or another account.
    // Re-check the actual inaccessible entries before removing any.
    async function pruneUnavailable(){
        const {unavailable}=await listWithUnavailable();
        if(unavailable.length)await write(Object.fromEntries(unavailable.map(cid=>['campaignIndexV1/'+uid+'/'+key(cid),null])));
        return listWithUnavailable();
    }
    async function changeStatus(cid,status){await write({[campaignPath(cid)+'/meta/status']:one(status,['active','suspended','concluded','archived'])});}
    async function getClosureInfo(cid){const locks=await read(controlPath(cid)+'/locks')||{};return {pending:Object.keys(locks).length};}
    async function forceConclude(cid,reason){
        const p=campaignPath(cid);
        await write({[p+'/meta/status']:'concluded',[p+'/meta/closure']:{by:uid,at:serverTimestamp(),reason:name(reason,240)}});
    }
    async function setAdmin(cid,target,admin){
        const p=campaignPath(cid)+'/members/'+key(target,UID),old=await read(p);
        if(!old)throw Error('Giocatore non disponibile.');
        await write({[p]:{...old,admin:bool(admin)}});
    }
    async function transferOwnership(cid,target,reason){
        const p=campaignPath(cid),to=key(target,UID),meta=await read(p+'/meta'),member=await read(p+'/members/'+to);
        if(!meta||meta.owner!==uid||!['preparation','active'].includes(meta.status)||to===uid||member?.state!=='active'||member.admin!==true)throw Error('Puoi trasferire la proprietà soltanto a un altro amministratore attivo.');
        if(!/[A-Za-z0-9]/.test(String(reason)))throw Error('Inserisci la motivazione.');
        const id=uuid();
        await write({[p+'/meta/owner']:to,[p+'/meta/ownerEvent']:id,[p+'/meta/ownerHistory/'+id]:{from:uid,to,previous:meta.ownerEvent||'',at:serverTimestamp(),reason:name(reason,240)}});
        return read(p+'/meta');
    }
    async function recoverOwnership(cid,reason){
        requireSettledConnection();
        const p=campaignPath(cid),[meta,people]=await Promise.all([read(p+'/meta'),read(p+'/members')]);
        if(!meta||meta.owner===uid||people?.[uid]?.state!=='active'||people[uid].admin!==true)throw Error('Recupero riservato a un amministratore attivo.');
        reason=adjustmentReason(reason);
        const id=uuid();
        // The server alone confirms the old founder's terminal account marker.
        await write({[p+'/meta/owner']:uid,[p+'/meta/ownerEvent']:id,[p+'/meta/ownerHistory/'+id]:{from:meta.owner,to:uid,previous:meta.ownerEvent||'',at:serverTimestamp(),reason,recovered:true}});
        return read(p+'/meta');
    }
    async function exportArchive(cid){
        requireSettledConnection();
        const p=campaignPath(cid),[meta,members]=await Promise.all([read(p+'/meta'),read(p+'/members')]);
        const allowed=m=>m?.owner===uid&&['concluded','archived'].includes(m.status);
        if(!allowed(meta)||members?.[uid]?.state!=='active'||members[uid].admin!==true)throw Error('Archivio esportabile dal fondatore dopo la conclusione.');
        const readNodes={admission:p+'/admission',rules:rankingPath(cid),ledger:ledgerPath(cid),adjustments:adjustmentsPath(cid),narratives:narrativePath(cid),scenarios:scenarioPath(cid),scenarioProposals:proposalPath(cid),...(meta.mode==='turns'?{turns:turnsPath(cid),fixtures:fixturesPath(cid)}:{}),unresolvedLocks:controlPath(cid)+'/locks'};
        const sections=Object.fromEntries(await Promise.all(Object.entries(readNodes).map(async ([k,path])=>[k,await read(path)])));
        const companies={};
        for(const target of Object.keys(members)){
            const record=await getCompany(cid,target);if(!record)continue;
            const [roster,middle]=await Promise.all([read(p+'/rosters/'+target),read(p+'/middle/'+target)]);
            companies[target]={record,roster,middle};
        }
        const changes=Object.fromEntries(await Promise.all(Object.keys(meta.changes||{}).map(async id=>[id,await getChangePayload(cid,id)])));
        const [last,people]=await Promise.all([read(p+'/meta'),read(p+'/members')]);requireSettledConnection();
        if(!allowed(last)||JSON.stringify(last)!==JSON.stringify(meta)||JSON.stringify(people)!==JSON.stringify(members))throw Error('Archivio cambiato durante l’esportazione. Riprova.');
        return {format:'bc-campaign-archive',version:1,campaignId:cid,exportedAt:Date.now(),meta,members,companies,changes,...sections,
            scope:'historical-campaign-records-not-restorable',excluded:['accountBackups','inviteTokens','claims','privateNotifications','liveRooms','privateOfflineDrafts']};
    }
    async function leave(cid,target=uid,reason=''){
        const p=campaignPath(cid),u=key(target,UID),old=await read(p+'/members/'+u);
        if(old?.state!=='active')throw Error('Giocatore non disponibile.');
        const state=u===uid?'withdrawn':'expelled';
        if(state==='expelled'&&!/[A-Za-z0-9]/.test(String(reason)))throw Error('Indica la motivazione dell’espulsione.');
        await write({[p+'/members/'+u]:{...old,state,admin:false,reason:state==='expelled'?name(reason,240):'',departure:{by:uid,at:serverTimestamp()}},
            ...(old.kind==='organizer'?{}:{[p+'/admission/'+(old.kind==='player'?'players':'observers')]:increment(-1)}),[p+'/admission/revision']:increment(1),[p+'/admission/lastUid']:u});
    }
    async function submitCompany(cid,army,summary,origin,transferHistory=false){
        const p=campaignPath(cid),snap=company.snapshot(army),projection=companySummary.makeSummary(summary);
        if(projection.name!==snap.name)throw Error('Il riepilogo non corrisponde alla compagnia.');
        // Only explicit portable transfer with existing-company enrollment carries earlier game history.
        if(transferHistory&&origin!=='existing')throw Error('Il trasferimento storico richiede una compagnia già avviata.');
        const data=transferHistory?company.transferData(snap):snap.data;
        const payload=JSON.stringify({name:snap.name,data});
        const units=[...snap.data.h,...snap.data.t].filter(u=>u.model).map(u=>({name:u.name,model:u.model,rank:u.rank||'',miss:!!u.miss}));
        const meta=await read(p+'/meta'),old=await read(p+'/companies/'+uid);
        if(!meta)throw Error('Campagna non disponibile.');
        const record={state:origin==='existing'||meta.companyApproval&&meta.owner!==uid?'pending':'approved',revision:(old?.revision||0)+1,
            origin:one(origin,['new','existing']),reason:'',summary:projection};
        await write({[p+'/companies/'+uid]:record,[p+'/rosters/'+uid]:payload,[p+'/middle/'+uid]:JSON.stringify(units)});
        return record;
    }
    async function reviewCompany(cid,target,decision,reason=''){
        const p=campaignPath(cid)+'/companies/'+key(target,UID),old=await read(p);
        if(old?.state!=='pending')throw Error('Compagnia non in attesa.');
        await write({[p]:{...old,state:one(decision,['approved','rejected']),reason:decision==='rejected'?name(reason,240):''}});
    }
    async function getCompany(cid,target=uid){return read(campaignPath(cid)+'/companies/'+key(target,UID));}
    async function getRoster(cid,target=uid){
        const payload=await read(campaignPath(cid)+'/rosters/'+key(target,UID));
        if(typeof payload!=='string')throw Error('Compagnia non disponibile.');
        return company.snapshot(JSON.parse(payload));
    }
    // Administrative roster workflow: never overwrite history; proposals are
    // immutable and tied to the exact current revision and private snapshot.
    async function setReplacementAllowed(cid,allowed){
        await write({[campaignPath(cid)+'/meta/replacementAllowed']:bool(allowed)});
    }
    const changePath=(cid,op)=>campaignPath(cid)+'/meta/changes/'+key(op);
    const changePayload=(cid,op)=>campaignPath(cid)+'/changePayloads/'+key(op);
    const getChangePayload=(cid,op)=>read(changePayload(cid,op));
    async function proposeCompanyChange(cid,target,kind,army,summary,origin,reason,delegate='',expectedRevision=null){
        requireSettledConnection();key(target,UID);one(kind,['correction','replacement']);reason=adjustmentReason(reason);
        if(delegate)key(delegate,UID);
        const cp=campaignPath(cid),[before,old,meta,people,lock]=await Promise.all([read(cp+'/rosters/'+target),getCompany(cid,target),read(cp+'/meta'),read(cp+'/members'),target===uid?getOfficialLock(cid):Promise.resolve(null)]);
        if(old?.state!=='approved'||people?.[target]?.kind!=='player'||people[target].state!=='active'||!['preparation','active'].includes(meta?.status)||lock||expectedRevision!==null&&old.revision!==expectedRevision)throw Error('Compagnia non disponibile, prenotata o aggiornata. Ricarica.');
        if(kind==='correction'&&people?.[uid]?.admin!==true||kind==='replacement'&&(uid!==target||meta.replacementAllowed!==true))throw Error('Operazione non autorizzata.');
        if(delegate&&(meta.owner!==uid||delegate===uid||delegate===target||people[delegate]?.state!=='active'||people[delegate]?.kind!=='player'))throw Error('Delegato non disponibile.');
        const base=company.snapshot(JSON.parse(before)),snap=company.snapshot(army),projection=companySummary.makeSummary(summary);
        if(projection.name!==snap.name||projection.hasWanderer!==!!snap.data.wand||kind==='correction'&&(snap.data.bc!==base.data.bc||projection.faction!==old.summary.faction))throw Error('Riepilogo o fazione non valido.');
        origin=kind==='correction'?old.origin:one(origin,['new','existing']);
        if(kind==='replacement'&&meta.companies!=='both'&&meta.companies!==origin)throw Error('Origine non ammessa.');
        // Correction keeps history exactly as read; replacement starts a fresh
        // independent roster and archives the entire old snapshot in before.
        const data={...snap.data,...(kind==='correction'?{campaignHistory:base.prior.battles,campaignEvents:base.prior.events}:{})};
        const after=JSON.stringify({name:snap.name,data});
        if(after===before||kind==='correction'&&snap.name===base.name&&JSON.stringify(snap.data)===JSON.stringify(base.data))throw Error('Nessuna modifica effettiva.');
        if(new TextEncoder().encode(after).length>company.MAX_BYTES)throw Error('Compagnia troppo grande.');
        const middle=JSON.stringify([...snap.data.h,...snap.data.t].filter(u=>u.model).map(u=>({name:u.name,model:u.model,rank:u.rank||'',miss:!!u.miss})));
        const op=uuid(),event={by:uid,target,kind,rev:old.revision,delegate,reason,at:serverTimestamp()};
        await write({[changePath(cid,op)]:event,[changePayload(cid,op)]:{before,after,middle,origin,summary:projection}});
        return op;
    }
    async function decideCompanyChange(cid,op,state,reason){
        requireSettledConnection();one(state,['approved','rejected']);reason=adjustmentReason(reason);
        const cp=campaignPath(cid),p=changePath(cid,op),event=await read(p);
        if(!event||event.decision)throw Error('Richiesta non disponibile o già decisa.');
        const decision={state,by:uid,at:serverTimestamp(),reason},values={[p+'/decision']:decision};
        if(state==='approved'){
            const [payload,old,lock]=await Promise.all([getChangePayload(cid,op),getCompany(cid,event.target),event.target===uid?getOfficialLock(cid):Promise.resolve(null)]);
            if(!payload||old?.revision!==event.rev||old.state!=='approved'||lock)throw Error('Compagnia aggiornata o incontro prenotato. Rifiuta la richiesta e creane una nuova.');
            const fresh=company.snapshot(JSON.parse(payload.after));
            if(fresh.name!==payload.summary.name)throw Error('Copia non coerente.');
            Object.assign(values,{[cp+'/meta/changeHead']:op,[cp+'/companies/'+event.target]:{state:'approved',revision:event.rev+1,origin:payload.origin,reason:'',summary:payload.summary},[cp+'/rosters/'+event.target]:payload.after,[cp+'/middle/'+event.target]:payload.middle});
            if(event.kind==='replacement')values[cp+'/meta/identities/'+event.target]=op;
        }
        await write(values);
        return (await read(p))?.decision;
    }
    async function revokeCompanyDelegate(cid,op){await write({[changePath(cid,op)+'/delegateRevoked']:serverTimestamp()});}
    async function ledgerIdentities(cid,from,to){
        const m=await read(campaignPath(cid)+'/meta'),ids=m?.identities||{};
        return {...(ids[from]?{fromCompany:ids[from]}:{}),...(ids[to]?{toCompany:ids[to]}:{})};
    }
    async function friendlyCopy(cid){
        const current=await getCompany(cid);
        if(current?.state!=='approved')throw Error('Compagnia non approvata.');
        const roster=await getRoster(cid),after=await getCompany(cid);
        if(after?.state!=='approved'||after.revision!==current.revision)throw Error('Compagnia aggiornata durante il recupero.');
        return {temporary:true,sourceRevision:current.revision,roster:{name:roster.name,data:roster.data}};
    }
    // An accepted appointment is not a match or a roster lock (24.5B).
    const officialPair=(cid,from,to)=>{
        key(cid);key(from,UID);key(to,UID);
        if(from===to||![from,to].includes(uid))throw Error('Partecipanti non validi.');
        return ['campaignOfficialInvitesV1',cid,from,to].join('/');
    };
    const officialPath=c=>officialPair(c.campaignId,c.from,c.to)+'/'+key(c.id);
    // Read only the two invitation directions for this pair; neither friendly
    // sessions nor other opponents influence this optional client-side policy.
    async function getPlayedStandardScenarios(cid,to){
        requireSettledConnection();
        const directions=[[uid,to],[to,uid]];
        const histories=await Promise.all(directions.map(([from,to])=>read(officialPair(cid,from,to))));
        const encounters=directions.flatMap(([from,to],i)=>Object.entries(histories[i]||{}).filter(([,r])=>r?.state==='accepted').map(([id])=>({campaignId:cid,from,to,id:key(id)})));
        const used=new Set();
        for(let i=0;i<encounters.length&&used.size<STANDARD_SCENARIOS.length;i+=8){
            requireSettledConnection();
            const indices=await Promise.all(encounters.slice(i,i+8).map(async c=>{
                const r=await getReservation(c);
                if(r?.state!=='reserved'||r.cancelFrom||r.cancelTo)return null;
                const room=r.offline?null:await read(officialRoomPath(c));
                return confirmedStandardIndex(r,room);
            }));
            for(const index of indices)if(index!==null)used.add(index);
        }
        requireSettledConnection();
        return [...used].sort((a,b)=>a-b);
    }
    async function getPlayedCustomScenarios(cid,to){
        requireSettledConnection();
        const histories=await Promise.all([[uid,to],[to,uid]].map(([a,b])=>read(officialPair(cid,a,b))));
        const encounters=histories.flatMap((rows,i)=>Object.entries(rows||{}).filter(([,r])=>r?.state==='accepted'&&r.customScenarioSlot).map(([id])=>({campaignId:cid,from:i?to:uid,to:i?uid:to,id:key(id)})));
        const used=new Set();
        for(let i=0;i<encounters.length;i+=8){
          await Promise.all(encounters.slice(i,i+8).map(async c=>{
            const r=await getReservation(c);if(r?.state!=='reserved'||r.cancelFrom||r.cancelTo)return;
            const custom=customOfficialScenario(r);if(!custom)return;
            const room=r.offline?null:await read(officialRoomPath(c));
            if(offlineAgreed(c,r)||room?.battle?.finish?.host&&room.battle.finish.guest)used.add('custom:'+custom.slot);
          }));
        }
        requireSettledConnection();return [...used];
    }
    async function requestOfficial(cid,to,scheduledAt=0,scenarioIndex=null,group='all',fixture=null){
        const rank=await getRankingConfig(cid),pref=ranking.scenarioPreference(rank.versions?.[rank.head?.id]);
        if(pref.mode==='assigned'){const assigned=ranking.assignedScenario(pref);if(scenarioIndex!==assigned||group!=='all')throw Error('Scenario assegnato dal regolamento corrente. Aggiorna la proposta.');}
        const random=['random','random-unique'].includes(scenarioIndex);
        const custom=typeof scenarioIndex==='string'&&/^custom:s(?:[1-9]|[1-3][0-9]|40)$/.test(scenarioIndex);
        if(scenarioIndex!==null&&!random&&!custom)integer(scenarioIndex,1,18);
        if(!random&&group!=='all')throw Error('Il gruppo è disponibile solo per il sorteggio.');
        
        integer(scheduledAt,0,Number.MAX_SAFE_INTEGER);
        if(!fixture&&scheduledAt&&(scheduledAt<=Date.now()||scheduledAt>Date.now()+31536000000))throw Error('Scegli una data futura entro un anno.');
        const c={campaignId:cid,from:uid,to,id:uuid()},p=officialPath(c);
        const [meta,a,b]=await Promise.all([read(campaignPath(cid)+'/meta'),getCompany(cid),getCompany(cid,to)]);
        if(meta?.status!=='active'||a?.state!=='approved'||b?.state!=='approved')throw Error('Serve una campagna attiva e due compagnie approvate.');
        let link={},changes={};
        if(meta.mode==='turns'){
            if(!fixture)throw Error('Seleziona un incontro del calendario.');
            const tid=key(fixture.turnId),fid=key(fixture.fixtureId),{round}=await turnContext(cid,tid),g=round.games?.[fid];
            if(!g?.b||g.decision||!((g.a===uid&&g.b===to)||(g.b===uid&&g.a===to)))throw Error('Incontro non disponibile.');
            if(scheduledAt!==g.date)throw Error('Data del calendario aggiornata. Riapri la proposta.');
            if(scenarioIndex===null)throw Error('Concorda uno scenario prima di inviare la proposta.');
            if(g.link){
                const prior=decodeFixtureLink(cid,g.link),[inv,res]=await Promise.all([getOfficial(prior),getReservation(prior)]);
                if(!['cancelled','declined'].includes(inv?.state)&&res?.state!=='cancelled')throw Error('Esiste già una proposta o prenotazione per questo incontro.');
            }
            link={turnId:tid,fixtureId:fid};changes[fixturesPath(cid)+'/'+tid+'/games/'+fid+'/link']=matchKey(c);
        }else if(meta.mode!=='free'||fixture)throw Error('Incontro non disponibile.');

        // Resolve only after the appointment has been validated. Persist the ordinary
        // agreed index, never a request to roll again: acceptance and reservation freeze it.
        let drawInfo,snapshot={};
        if(random){
            const catalogue=(group==='mixed'||Array.isArray(group)&&group.some(x=>typeof x==='string'))?await getCampaignScenarios(cid):[];
            const played=scenarioIndex==='random-unique'?[...await getPlayedStandardScenarios(cid,to),...(catalogue.length?await getPlayedCustomScenarios(cid,to):[])]:[];
            const all=mixedDrawPool([],group,catalogue).pool,{pool,playedCount,fallback}=mixedDrawPool(played,group,catalogue);
            drawInfo={groupSize:all.length,eligibleCount:pool.length,playedCount,fallback:scenarioIndex==='random-unique'&&fallback,antiRepeat:scenarioIndex==='random-unique'};
            scenarioIndex=drawMixed(pool);
        }
        if(typeof scenarioIndex==='string'&&scenarioIndex.startsWith('custom:')){
            requireSettledConnection();
            const slot=scenarioIndex.slice(7),row=(await getCampaignScenarios(cid)).find(r=>r.slot===slot);
            if(!row||row.invalid)throw Error('Scenario non pubblicato o non valido.');
            snapshot={customScenarioSlot:slot,customScenarioPayload:JSON.stringify(row.definition)};
            scenarioIndex=null;
        }
        await write({...changes,[p]:{state:'requested',createdAt:serverTimestamp(),scheduledAt,hostRevision:a.revision,guestRevision:b.revision,...(scenarioIndex===null?{}:{scenarioIndex}),...snapshot,...link}});
        return drawInfo?{...c,...link,drawInfo}:{...c,...link};
    }
    async function respondOfficial(c,state){
        if(!((c.from===uid&&state==='cancelled')||(c.to===uid&&['accepted','declined'].includes(state))))throw Error('Azione non consentita.');
        const p=officialPath(c),old=await read(p);
        if(old?.state!=='requested')throw Error('Invito non più disponibile.');
        if(state==='accepted')customOfficialScenario(old);
        await write({[p]:{...old,state}});
    }
    const subscribeOfficial=(cid,from,to,fn,err)=>listen(officialPair(cid,from,to),rows=>fn(rows||{}),err);
    const getOfficial=c=>read(officialPath(c));
    const controlPath=cid=>'campaignOfficialControlV1/'+key(cid);
    const matchKey=c=>{officialPath(c);return [c.from,c.to,c.id].join('/');};
    const matchPath=c=>controlPath(c.campaignId)+'/matches/'+matchKey(c);
    const getReservation=c=>read(matchPath(c));
    const lockPath=(cid,u)=>controlPath(cid)+'/locks/'+key(u,UID);
    const getOfficialLock=cid=>read(lockPath(cid,uid));
    const subscribeOfficialLock=(cid,fn,err)=>listen(lockPath(cid,uid),fn,err);
    const subscribeReservation=(c,fn,err)=>listen(matchPath(c),fn,err);
    const scenarioPath=cid=>'campaignScenarioCatalogueV1/'+key(cid);
    async function getCampaignScenarios(cid){
        requireSettledConnection();
        const raw=await read(scenarioPath(cid));
        requireSettledConnection();
        return catalogueRows(raw);
    }
    async function publishCampaignScenario(cid,definition){
        requireSettledConnection();
        const {definition:normalized}=normalizeCampaignScenario(definition);
        const rows=await getCampaignScenarios(cid),payload=JSON.stringify(normalized);
        if(rows.some(r=>r.definition&&JSON.stringify(r.definition)===payload))throw Error('Scenario identico già pubblicato.');
        const slot=nextCatalogueSlot(rows),path=scenarioPath(cid)+'/'+slot;
        await write({[path]:{by:uid,at:serverTimestamp(),payload}});
        const saved=catalogueRows({[slot]:await read(path)})[0];
        if(saved?.invalid||saved.by!==uid||JSON.stringify(saved.definition)!==payload)throw Error('Pubblicazione ancora in verifica. Aggiorna la libreria.');
        return saved;
    }
    const proposalPath=cid=>'campaignScenarioProposalsV1/'+key(cid);
    async function getScenarioProposals(cid){
        requireSettledConnection();const raw=await read(proposalPath(cid));requireSettledConnection();return proposalRows(raw);
    }
    async function proposeCampaignScenario(cid,definition){
        requireSettledConnection();
        const {definition:normalized}=normalizeCampaignScenario(definition),payload=JSON.stringify(normalized);
        const [rows,catalogue]=await Promise.all([getScenarioProposals(cid),getCampaignScenarios(cid)]);
        if(rows.some(r=>r.state!=='rejected'&&r.definition&&JSON.stringify(r.definition)===payload)||catalogue.some(r=>r.definition&&JSON.stringify(r.definition)===payload))throw Error('Scenario identico già proposto o pubblicato.');
        if(rows.length>=40)throw Error('Registro proposte pieno (40).');
        const slot=nextCatalogueSlot(rows),path=proposalPath(cid)+'/'+slot;
        await write({[path]:{by:uid,at:serverTimestamp(),payload}});
        const saved=proposalRows({[slot]:await read(path)})[0];
        if(saved?.invalid||saved.by!==uid||JSON.stringify(saved.definition)!==payload)throw Error('Proposta ancora in verifica. Aggiorna la libreria.');
        return saved;
    }
    async function decideScenarioProposal(cid,slot,state,reason){
        requireSettledConnection();
        if(!/^s(?:[1-9]|[1-3][0-9]|40)$/.test(slot)||!['approved','rejected'].includes(state))throw Error('Decisione non valida.');
        reason=normalizeProposalReason(reason);
        const path=proposalPath(cid)+'/'+slot, row=proposalRows({[slot]:await read(path)})[0];
        if(row?.state!=='pending'||row.by===uid)throw Error('Proposta non disponibile per la decisione.');
        const changes={},decision={state,by:uid,at:serverTimestamp(),slot:'',reason};
        if(state==='approved'){
            const rows=await getCampaignScenarios(cid),payload=JSON.stringify(row.definition);
            if(rows.some(r=>r.definition&&JSON.stringify(r.definition)===payload))throw Error('Scenario identico già pubblicato.');
            decision.slot=nextCatalogueSlot(rows);
            changes[scenarioPath(cid)+'/'+decision.slot]={by:uid,at:serverTimestamp(),payload};
        }
        changes[path+'/decision']=decision;
        await write(changes);
        const saved=proposalRows({[slot]:await read(path)})[0];
        if(saved?.state!==state||saved.decision.by!==uid)throw Error('Decisione ancora in verifica. Aggiorna la libreria.');
        return saved;
    }
    const rankingPath=cid=>'campaignRankingV1/'+key(cid);
    async function getRankingConfig(cid){
        requireSettledConnection();
        const value=await read(rankingPath(cid));
        requireSettledConnection();
        return value?{head:value.head??null,versions:value.versions??{}}:{head:null,versions:{}};
    }
    async function publishRanking(cid,expectedId,settings){
        requireSettledConnection();
        const config=ranking.normalizeSettings(settings);
        if(expectedId!==null)key(expectedId);
        const old=await getRankingConfig(cid);
        if((old.head?.id??null)!==expectedId)throw Error('Regolamento modificato da un altro amministratore. Rileggi la versione corrente.');
        const seq=integer((old.head?.seq??0)+1,1,1000),id=uuid(),p=rankingPath(cid);
        const version={...config,seq,by:uid,at:serverTimestamp()};
        const previous=old.versions?.[old.head?.id];
        // Omitted text retains the prior narrative; the editor sends an explicit empty string to clear it in a NEW version.
        if(Object.hasOwn(settings,'narrativeRules')||Object.hasOwn(previous||{},'narrativeRules'))
            version.narrativeRules=ranking.normalizeNarrativeRules(Object.hasOwn(settings,'narrativeRules')?settings.narrativeRules:ranking.displayNarrativeRules(previous.narrativeRules));
        if(Object.hasOwn(settings,'scenarioPreference')||Object.hasOwn(previous||{},'scenarioPreference'))
            version.scenarioPreference=ranking.normalizeScenarioPreference(Object.hasOwn(settings,'scenarioPreference')?settings.scenarioPreference:previous.scenarioPreference);
        if(version.scenarioPreference?.mode==='assigned'&&version.scenarioPreference.slot){const slot=version.scenarioPreference.slot;if(!(await getCampaignScenarios(cid)).some(r=>r.slot===slot&&!r.invalid))throw Error('Scenario assegnato non disponibile.');}
        try{
            await write({[p+'/head']:{id,seq},[p+'/versions/'+id]:version});
        }catch(e){
            if(!connected||gate.pending)throw e;
            const saved=await read(p+'/versions/'+id).catch(()=>null);
            if(saved?.seq===seq&&saved.by===uid)return {id,version:saved};
            throw e;
        }
        const saved=await read(p+'/versions/'+id);
        if(saved?.seq!==seq||saved.by!==uid)throw Error('Pubblicazione ancora in verifica. Rileggi il regolamento.');
        return {id,version:saved};
    }
    const ledgerPath=cid=>'campaignResultLedgerV1/'+key(cid);
    const ledgerEntryPath=c=>ledgerPath(c.campaignId)+'/'+matchKey(c);
    async function getRankingLedger(cid){
        requireSettledConnection();
        const raw=await read(ledgerPath(cid))||{};
        requireSettledConnection();
        return ranking.flattenLedger(raw);
    }
    const narrativePath=cid=>'campaignNarrativesV1/'+key(cid);
    async function getNarratives(cid){
        requireSettledConnection();
        const raw=await read(narrativePath(cid));requireSettledConnection();
        return ranking.flattenNarratives(raw);
    }
    async function publishNarrative(cid,resultId,rawText){
        requireSettledConnection();
        const parts=typeof resultId==='string'?resultId.split('/'):[];
        if(parts.length!==3)throw Error('Incontro non valido.');
        const [from,to,match]=parts;key(from,UID);key(to,UID);key(match);
        if(from===to||![from,to].includes(uid))throw Error('Solo i giocatori dell’incontro possono pubblicare un resoconto.');
        const text=ranking.narrativeText(rawText),p=narrativePath(cid)+'/'+resultId+'/'+uid;
        const old=await read(p);
        if(old){if(old.text===text)return old;throw Error('Resoconto già pubblicato e non modificabile.');}
        if(!(await read(ledgerPath(cid)+'/'+resultId)))throw Error('Risultato ufficiale non disponibile.');
        try{await write({[p]:{text,at:serverTimestamp()}});}
        catch(e){if(!connected||gate.pending||(await read(p).catch(()=>null))?.text!==text)throw e;}
        requireSettledConnection();const saved=await read(p);requireSettledConnection();
        if(saved?.text!==text||!Number.isSafeInteger(saved.at))throw Error('Pubblicazione ancora in verifica. Aggiorna le cronache.');
        return saved;
    }
    const storyPath=cid=>rankingPath(cid)+'/events';
    async function getStoryEvents(cid){
        requireSettledConnection();const raw=await read(storyPath(cid));requireSettledConnection();return ranking.flattenStoryEvents(raw);
    }
    async function publishStoryEvent(cid,rawText,adjustment=null){
        requireSettledConnection();
        const text=ranking.narrativeText(rawText),id=uuid(),p=storyPath(cid)+'/'+id;
        const [meta,members]=await Promise.all([read(campaignPath(cid)+'/meta'),read(campaignPath(cid)+'/members')]);
        if(meta?.status!=='active'||members?.[uid]?.state!=='active'||members[uid].admin!==true)throw Error('Solo amministratori di campagne attive.');
        const row={by:uid,at:serverTimestamp(),text};
        if(adjustment){key(adjustment);const approved=(await getRankingAdjustments(cid)).find(a=>a.id===adjustment&&a.state==='approved');if(!approved)throw Error('Rettifica approvata non disponibile.');row.adjustment=adjustment;}
        try{await write({[p]:row});}catch(e){if(!connected||gate.pending||(await read(p).catch(()=>null))?.text!==text)throw e;}
        requireSettledConnection();const saved=await read(p);requireSettledConnection();
        const event=ranking.flattenStoryEvents({[id]:saved})[0];
        if(event.by!==uid||event.text!==text||event.adjustment!==(adjustment||null))throw Error('Pubblicazione ancora in verifica. Aggiorna le cronache.');
        return event;
    }
    const notificationPath=cid=>'campaignNotificationReadV1/'+key(cid)+'/'+uid;
    async function getNotificationRead(cid){
        requireSettledConnection();const raw=await read(notificationPath(cid))||{};requireSettledConnection();return raw;
    }
    async function markNotificationsRead(cid,ids){
        requireSettledConnection();if(!Array.isArray(ids)||ids.length<1||ids.length>10)throw Error('Seleziona da 1 a 10 notifiche.');
        const marks={};for(const id of ids)marks[notificationPath(cid)+'/'+ranking.noticeKey(id)]=true;
        await write(marks);requireSettledConnection();return getNotificationRead(cid);
    }
    // Explicit, one-campaign foreground snapshot; never subscribe or scan other campaigns.
    async function getNotificationSnapshot(cid){
        requireSettledConnection();
        const p=campaignPath(cid),[meta,members]=await Promise.all([read(p+'/meta'),read(p+'/members')]);
        const actor=members?.[uid];if(!meta||actor?.state!=='active')throw Error('Accesso non disponibile.');
        const own=await getCompany(cid,uid),companies=own?{[uid]:own}:{},invites=[];
        const active=['preparation','active'].includes(meta.status),eligible=active&&actor.kind==='player'&&own?.state==='approved';
        if(actor.admin||eligible){
            await Promise.all(Object.keys(members).filter(u=>u!==uid&&members[u].state==='active'&&members[u].kind==='player').map(async other=>{
                try{const c=await getCompany(cid,other);if(c)companies[other]=c;}
                catch(e){if(!/permission.denied|permission_denied/i.test(String(e)))throw e;}
            }));
        }
        if(eligible){
            const pairs=Object.keys(companies).filter(u=>u!==uid&&companies[u].state==='approved').flatMap(other=>[[uid,other],[other,uid]]);
            const kinds=meta.status==='active'?['official','friendly']:['friendly'];
            const calendar=meta.mode==='turns'?await getTurnCalendar(cid):[];
            const paths=pairs.flatMap(([from,to])=>kinds.map(kind=>({from,to,kind})));
            // A bounded batch keeps network concurrency under control on mobile.
            for(let start=0;start<paths.length;start+=8)await Promise.all(paths.slice(start,start+8).map(async({from,to,kind})=>{
                const path=kind==='official'?officialPair(cid,from,to):'campaignFriendlySessionsV1/'+[key(cid),key(from,UID),key(to,UID)].join('/');
                const rows=await read(path)||{};
                for(const [id,r] of Object.entries(rows)){
                    key(id);
                    if(kind==='official'&&r.turnId&&!calendar.some(g=>g.current&&!g.decision&&g.link===from+'/'+to+'/'+id))continue;
                    if(kind==='friendly'&&r.state==='accepted'&&from===uid){
                        const state=await read('campaignFriendlyRoomsV1/'+[cid,from,to,id,'state'].join('/'));
                        if(state==='closed')continue;
                    }
                    invites.push({kind,from,to,id,state:r.state,createdAt:r.createdAt});
                }
            }));
        }
        const [narratives,storyEvents]=await Promise.all([getNarratives(cid),getStoryEvents(cid)]),[results,adjustments,marks]=await Promise.all([getRankingLedger(cid),getRankingAdjustments(cid),getNotificationRead(cid)]);
        const config=await getRankingConfig(cid),[freshMeta,freshMembers]=await Promise.all([read(p+'/meta'),read(p+'/members')]);
        requireSettledConnection();
        if(freshMeta.status!==meta.status||JSON.stringify(freshMembers)!==JSON.stringify(members))throw Error('Campagna aggiornata. Riprova.');
        const turnEvents=meta.mode==='turns'?await getTurnEvents(cid):[];
        const events=ranking.chronicle({turnEvents,meta:freshMeta,members:freshMembers,results,versions:config.versions||{},adjustments,narratives,storyEvents});
        return ranking.notificationRows({uid,meta:freshMeta,members:freshMembers,companies,invites,events,adjustments,read:marks});
    }
    const adjustmentsPath=cid=>'campaignRankingAdjustmentsV1/'+key(cid);
    async function getRankingAdjustments(cid){
        requireSettledConnection();
        const raw=await read(adjustmentsPath(cid));requireSettledConnection();
        return ranking.flattenAdjustments(raw);
    }
    const adjustmentPoints=v=>{integer(v,-999,999);if(!v)throw Error('Inserisci un valore diverso da zero.');return v;};
    const adjustmentReason=v=>{const s=name(v,240);if(!/^.*[A-Za-z0-9].*$/.test(s))throw Error("Inserisci una motivazione testuale su una riga, con almeno una lettera A-Z o una cifra.");return s;};
    async function createRankingAdjustment(cid,op,version,player,points,reason){
        requireSettledConnection();key(op);key(version);key(player,UID);points=adjustmentPoints(points);reason=adjustmentReason(reason);
        const p=adjustmentsPath(cid)+'/'+op;
        const currentMeta=await read(campaignPath(cid)+'/meta'),identity=currentMeta?.identities?.[player]||player;
        const matches=a=>a?.by===uid&&a.player===player&&a.companyId===identity&&a.version===version&&a.points===points&&a.reason===reason;
        const old=await read(p);
        if(old){if(matches(old))return ranking.flattenAdjustments({[op]:old})[0];throw Error('Identificativo movimento già utilizzato.');}
        const value={player,companyId:identity,by:uid,at:serverTimestamp(),version,points,reason};
        if(player!==uid)value.decision={state:'approved',by:uid,at:serverTimestamp(),reason};
        try{await write({[p]:value});}
        catch(e){if(!connected||gate.pending||!matches(await read(p).catch(()=>null)))throw e;}
        requireSettledConnection();const saved=await read(p);
        if(!matches(saved))throw Error('Movimento ancora in verifica. Rileggi lo storico prima di riprovare.');
        return ranking.flattenAdjustments({[op]:saved})[0];
    }
    async function decideRankingAdjustment(cid,op,state,reason){
        requireSettledConnection();key(op);one(state,['approved','rejected']);reason=adjustmentReason(reason);
        const p=adjustmentsPath(cid)+'/'+op,old=await read(p);
        const matches=d=>d?.by===uid&&d.state===state&&d.reason===reason;
        if(!old)throw Error('Movimento non disponibile.');
        if(old.decision){if(matches(old.decision))return ranking.flattenAdjustments({[op]:old})[0];throw Error('Movimento già deciso. Aggiorna lo storico.');}
        try{await write({[p+'/decision']:{state,by:uid,at:serverTimestamp(),reason}});}
        catch(e){if(!connected||gate.pending||!matches((await read(p).catch(()=>null))?.decision))throw e;}
        requireSettledConnection();const saved=await read(p);
        if(!matches(saved?.decision))throw Error('Decisione ancora in verifica. Rileggi lo storico.');
        return ranking.flattenAdjustments({[op]:saved})[0];
    }
    // Explicit recovery for matches already confirmed in B1. Unversioned
    // and sealed campaigns remain untouched; normal B2 confirmation is atomic.
    async function recoverRankingResult(c){
        requireSettledConnection();
        const p=ledgerEntryPath(c),r=await getReservation(c);
        if(!r?.rankingVersion||r.state!=='reserved'||r.cancelFrom||r.cancelTo)throw Error('Incontro senza risultato classificabile.');
        const old=await read(p);if(old)return old;
        let result;
        if(offlineAgreed(c,r)){
            result={source:'offline',matchId:c.id,scoreFrom:r.offline[c.from].scoreFor,scoreTo:r.offline[c.to].scoreFor};
        }else{
            const m=(await read(officialRoomPath(c)))?.battle;
            if(!m?.finish?.host||!m?.finish?.guest)throw Error('Risultato non confermato da entrambi.');
            result={source:'online',matchId:m.id,scoreFrom:m.hostScore.points,scoreTo:m.guestScore.points};
        }
        try{await write({[p]:{version:r.rankingVersion,...result,...await ledgerIdentities(c.campaignId,c.from,c.to),at:serverTimestamp()}});}
        catch(e){if(!connected||gate.pending||!(await read(p).catch(()=>null)))throw e;}
        const saved=await read(p);if(!saved)throw Error('Risultato in verifica. Riprova.');
        return saved;
    }
    async function reserveOfficial(c){
        const p=matchPath(c),id=matchKey(c),[inv,old,lock,rank]=await Promise.all([getOfficial(c),getReservation(c),getOfficialLock(c.campaignId),getRankingConfig(c.campaignId)]);
        if(old)throw Error('Questo incontro è già stato preparato o annullato.');
        if(lock)throw Error('La tua compagnia è già impegnata in un altro incontro ufficiale.');
        if(inv?.state!=='accepted')throw Error('Prima concorda l’incontro con l’avversario.');
        if(inv.turnId&&!rank.head?.id)throw Error('Prima pubblica il regolamento di classifica della campagna.');
        const [host,guest]=inv.turnId?await Promise.all([getCompany(c.campaignId,c.from),getCompany(c.campaignId,c.to)]):[null,null];
        const record={from:c.from,to:c.to,id:c.id,state:'reserved',hostRevision:host?.revision??inv.hostRevision,guestRevision:guest?.revision??inv.guestRevision,createdAt:serverTimestamp(),rulesVersion:1,cancelFrom:false,cancelTo:false};
        if(inv.scenarioIndex!==undefined)record.scenarioIndex=integer(inv.scenarioIndex,1,18);
        const custom=customOfficialScenario(inv);
        if(custom){record.rulesVersion=2;record.customScenarioSlot=custom.slot;record.customScenarioPayload=inv.customScenarioPayload;}
        if(rank.head?.id)record.rankingVersion=key(rank.head.id);
        await write({[p]:record,[lockPath(c.campaignId,c.from)]:id,[lockPath(c.campaignId,c.to)]:id});
        return getReservation(c);
    }
    const officialRoomPath=c=>'campaignFriendlyRoomsV1/'+key(c.campaignId)+'/'+matchKey(c);
    const subscribeOfficialRoom=(c,fn,err)=>listen(officialRoomPath(c),r=>fn(r?{state:r.state,final:!!(r.battle?.finish?.host&&r.battle?.finish?.guest)}:null),err);
    // Receipt reconciliation never writes or releases a lock; completed matches
    // can be checked even after a later match changed the company revision.
    function verifiedReceipt(reservation,c,post=null){
        if(!reservation||reservation.id!==c.id||reservation.from!==c.from||reservation.to!==c.to)throw Error('Prenotazione non disponibile.');
        const receipt=reservation.receipts?.[uid];
        if(!receipt)return null;
        const revision=uid===c.from?reservation.hostRevision:reservation.guestRevision;
        if(!ID.test(receipt.matchId)||receipt.revision!==revision+1||
            !Number.isSafeInteger(receipt.scoreFor)||!Number.isSafeInteger(receipt.scoreAgainst)||
            !Number.isSafeInteger(receipt.at)||receipt.at<=0||
            (post&&(receipt.matchId!==post.id||receipt.revision!==post.revision+1)))throw Error('Ricevuta non corrispondente.');
        return receipt;
    }
    const requireSettledConnection=()=>{requireIdentity();if(!connected||gate.pending)throw Error('Connessione non pronta o registrazione ancora in verifica. Riprova dopo la riconnessione.');};
    // Download-only preparation. No offline action is a server-confirmed result.
    async function prepareOfficialOffline(c){
        requireSettledConnection();
        const opponent=c.from===uid?c.to:c.from,p=campaignPath(c.campaignId),id=matchKey(c);
        const inspect=async()=>{
            const [inv,reservation,meta,own,other,lock,room]=await Promise.all([
                getOfficial(c),getReservation(c),read(p+'/meta'),getCompany(c.campaignId),getCompany(c.campaignId,opponent),getOfficialLock(c.campaignId),read(officialRoomPath(c))]);
            requireSettledConnection();
            const custom=customOfficialScenario(reservation);
            if(inv?.state!=='accepted'||!Number.isSafeInteger(inv.scheduledAt)||inv.scheduledAt<=0)throw Error('Serve un incontro concordato con data e ora.');
            if(meta?.status!=='active'||!(meta.mode==='free'||meta.mode==='turns')||reservation?.state!=='reserved'||reservation.cancelFrom||reservation.cancelTo||reservation.receipts||lock!==id||room||
                own?.state!=='approved'||other?.state!=='approved'||own.revision!==(uid===c.from?reservation.hostRevision:reservation.guestRevision)||
                other.revision!==(uid===c.from?reservation.guestRevision:reservation.hostRevision)||
                (!inv.turnId&&(inv.hostRevision!==reservation.hostRevision||inv.guestRevision!==reservation.guestRevision)))
                throw Error('Prenotazione offline non disponibile o incontro già avviato.');
            const prepared={schema:1,uid,campaignId:c.campaignId,from:c.from,to:c.to,id:c.id,campaignName:meta.name,scheduledAt:inv.scheduledAt,
                hostRevision:reservation.hostRevision,guestRevision:reservation.guestRevision,rulesVersion:reservation.rulesVersion,reservedAt:reservation.createdAt,
                own:companySummary.makeSummary(own.summary),opponent:companySummary.makeSummary(other.summary)};
            if(reservation.scenarioIndex!==undefined){
                const index=integer(reservation.scenarioIndex,1,18);
                if(inv.scenarioIndex!==index)throw Error('Scenario della prenotazione non corrispondente.');
                prepared.scenarioIndex=index;prepared.scenarioName=STANDARD_SCENARIOS[index-1];
            }
            if(custom){
                if(inv.customScenarioSlot!==custom.slot||inv.customScenarioPayload!==reservation.customScenarioPayload)throw Error('Definizione concordata non corrispondente.');
                prepared.customScenarioSlot=custom.slot;prepared.customScenarioPayload=reservation.customScenarioPayload;
            }
            if(reservation.rankingVersion){
                const version=await read(rankingPath(c.campaignId)+'/versions/'+key(reservation.rankingVersion));
                requireSettledConnection();
                prepared.regulation=ranking.regulationSnapshot(reservation.rankingVersion,version);
            }
            return prepared;
        };
        const before=await inspect(),copy=await friendlyCopy(c.campaignId),after=await inspect();
        if(JSON.stringify(before)!==JSON.stringify(after)||copy.sourceRevision!==(uid===c.from?after.hostRevision:after.guestRevision))throw Error('La prenotazione è cambiata durante la preparazione.');
        return {...after,copy};
    }
    async function getOfficialReceipt(c){
        requireSettledConnection();
        const reservation=await getReservation(c);
        requireSettledConnection();
        return verifiedReceipt(reservation,c);
    }
    // Offline consent is a pair of independently submitted, mirrored declarations.
    const offlineAgreed=(c,r)=>{
        const a=r?.offline?.[c.from],b=r?.offline?.[c.to];
        return !!(a&&b&&a.scenario===b.scenario&&a.scenarioKey===b.scenarioKey&&a.scoreFor===b.scoreAgainst&&a.scoreAgainst===b.scoreFor);
    };
    const stableJSON=x=>JSON.stringify(x,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
    async function offlineDeclaration(c,post,reservation){
        const custom=customOfficialScenario(reservation);
        const data=JSON.parse(post?.text||'null'),row=data?.campaignHistory?.[0];
        if(post?.id!==c.id||!Number.isSafeInteger(post.revision)||data?.campaignHistory?.length!==1||row?.id!=='offline-'+c.id||!Array.isArray(row.score)||row.score.length!==2)throw Error('Bozza offline non conclusa o non corrispondente.');
        const scenario=name(row.scenario,120),scoreFor=integer(row.score[0],0,999),scoreAgainst=integer(row.score[1],0,999);
        if(reservation?.scenarioIndex&&(scenario!==STANDARD_SCENARIOS[reservation.scenarioIndex-1]||row.customScenario!=null))throw Error('Risultato diverso dallo scenario concordato.');
        if(custom&&(scenario!==custom.definition.name||JSON.stringify(row.customScenario?.definition)!==reservation.customScenarioPayload||row.customScenario?.role!==(uid===c.from?'attacker':'defender')||scoreFor>custom.maxima[uid===c.from?'attacker':'defender']||scoreAgainst>custom.maxima[uid===c.from?'defender':'attacker']))throw Error('Risultato diverso dalla definizione concordata.');
        const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(stableJSON({scenario,definition:row.customScenario?.definition??null})));
        const scenarioKey=Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
        return {revision:post.revision,scenario,scenarioKey,scoreFor,scoreAgainst,...(custom?{customScenarioPayload:reservation.customScenarioPayload}:{})};
    }
    const sameDeclaration=(a,b)=>!!a&&!!b&&['revision','scenario','scenarioKey','scoreFor','scoreAgainst','customScenarioPayload'].every(k=>a[k]===b[k]);
    async function declareOffline(c,post){
        requireSettledConnection();
        const r=await getReservation(c),d=await offlineDeclaration(c,post,r);
        requireSettledConnection();
        if(sameDeclaration(r?.offline?.[uid],d))return r;
        if(offlineAgreed(c,r)||r?.receipts||r?.state!=='reserved'||r.cancelFrom||r.cancelTo||d.revision!==(uid===c.from?r.hostRevision:r.guestRevision))throw Error('Dichiarazione non modificabile o prenotazione non valida.');
        const declaration={...d,at:serverTimestamp()};
        const submit=async reservation=>{
            const changes={[matchPath(c)+'/offline/'+uid]:declaration};
            const next={...reservation,offline:{...reservation.offline,[uid]:declaration}};
            if(reservation.rankingVersion&&offlineAgreed(c,next)){
                changes[ledgerEntryPath(c)]={version:reservation.rankingVersion,source:'offline',matchId:c.id,
                    scoreFrom:next.offline[c.from].scoreFor,scoreTo:next.offline[c.to].scoreFor,...await ledgerIdentities(c.campaignId,c.from,c.to),at:serverTimestamp()};
            }
            await write(changes);
        };
        try{await submit(r);}catch(e){
            if(!connected||gate.pending||!/permission.denied|permission_denied/i.test(String(e.code)+' '+e.message))throw e;
            const fresh=await getReservation(c);
            if(sameDeclaration(fresh?.offline?.[uid],d))return fresh;
            if(!fresh?.rankingVersion||offlineAgreed(c,fresh)||fresh?.state!=='reserved')throw e;
            await submit(fresh);
        }
        const saved=await getReservation(c);
        if(!sameDeclaration(saved?.offline?.[uid],d))throw Error('Dichiarazione in verifica. Ricarica lo stato prima di riprovare.');
        return saved;
    }
    async function withdrawOffline(c){
        requireSettledConnection();
        const r=await getReservation(c);
        if(offlineAgreed(c,r)||r?.receipts||r?.state!=='reserved')throw Error('Risultato già confermato o prenotazione non valida.');
        if(r.offline?.[uid])await write({[matchPath(c)+'/offline/'+uid]:null});
        const saved=await getReservation(c);if(saved?.offline?.[uid])throw Error('Ritiro non confermato.');return saved;
    }
    async function commitOfficial(c,post,summary,offline=false){
        requireSettledConnection();
        const existing=await getOfficialReceipt(c);
        if(existing){
            if(existing.matchId!==post?.id||existing.revision!==post?.revision+1)throw Error('Ricevuta non corrispondente.');
            return existing;
        }
        const p=matchPath(c),cp=campaignPath(c.campaignId),id=matchKey(c);
        const [reservation,room,old,lock,base]=await Promise.all([getReservation(c),read(officialRoomPath(c)),getCompany(c.campaignId),getOfficialLock(c.campaignId),getRoster(c.campaignId)]);
        requireSettledConnection();
        const priorReceipt=verifiedReceipt(reservation,c,post);
        if(priorReceipt)return priorReceipt;
        const m=room?.battle,host=uid===c.from,revision=host?reservation?.hostRevision:reservation?.guestRevision;
        const declared=offline?await offlineDeclaration(c,post,reservation):null;
        const matchId=offline?c.id:m?.id;
        const final=offline?!room&&offlineAgreed(c,reservation)&&sameDeclaration(reservation?.offline?.[uid],declared):!reservation?.offline&&!!m?.finish?.host&&!!m.finish.guest;
        if(reservation?.state!=='reserved'||reservation.cancelFrom||reservation.cancelTo||lock!==id||old?.state!=='approved'||old.revision!==revision||post?.revision!==revision||!final||post.id!==matchId)throw Error('Risultato non disponibile o revisione cambiata.');
        const data=JSON.parse(post.text),row=data?.campaignHistory?.[0],score=offline?[declared.scoreFor,declared.scoreAgainst]:host?[m.hostScore.points,m.guestScore.points]:[m.guestScore.points,m.hostScore.points];
        if(data?.bc!==base.data.bc||data.campaignHistory?.length!==1||row?.id!==(offline?'offline-':'online-')+matchId||row.score?.length!==2||row.score.some((n,i)=>n!==score[i])||base.prior.battles.some(b=>b.id===row.id))throw Error('Bozza non corrispondente alla battaglia.');
        const custom=customOfficialScenario(reservation);
        if(custom&&(row.scenario!==custom.definition.name||JSON.stringify(row.customScenario?.definition)!==reservation.customScenarioPayload||row.customScenario?.role!==(host?'attacker':'defender')))throw Error('Storico non corrispondente alla definizione fissata.');
        const units=[...(data.h||[]),...(data.t||[]),...(data.wand&&data.ex?.w?[data.ex.w]:[])];
        if(data.recruitment||data.commandSuccession&&data.commandSuccession.pending||units.some(u=>u.inj||u.injTreatment||u.advPending>0||u.lvUp))throw Error('Risolvi prima ferite e avanzamenti in sospeso.');
        const snap=company.snapshot({name:base.name,data}),projection=companySummary.makeSummary(summary);
        if(projection.name!==old.summary.name||projection.faction!==old.summary.faction||projection.hasWanderer!==!!snap.data.wand)throw Error('Riepilogo compagnia non valido.');
        const payload=JSON.stringify({name:snap.name,data:{...snap.data,campaignHistory:[...snap.prior.battles,...base.prior.battles],campaignEvents:[...snap.prior.events,...base.prior.events]}});
        if(new TextEncoder().encode(payload).length>company.MAX_BYTES)throw Error('Archivio campagna troppo grande. Nessun dato modificato.');
        const middle=JSON.stringify([...snap.data.h,...snap.data.t].filter(u=>u.model).map(u=>({name:u.name,model:u.model,rank:u.rank||'',miss:!!u.miss})));
        const receipt={matchId,revision:revision+1,scoreFor:score[0],scoreAgainst:score[1],at:serverTimestamp()};
        try{
            await write({[p+'/receipts/'+uid]:receipt,[cp+'/companies/'+uid]:{...old,revision:revision+1,summary:projection},[cp+'/rosters/'+uid]:payload,[cp+'/middle/'+uid]:middle,[lockPath(c.campaignId,uid)]:null});
        }catch(e){
            // A timed-out write may already have reached the server. Never
            // retry an additive operation or report success without a receipt.
            if(!connected||gate.pending)throw e;
            const recovered=await getOfficialReceipt(c).catch(()=>null);
            if(recovered?.matchId===matchId&&recovered.revision===revision+1)return recovered;
            throw e;
        }
        const saved=await getOfficialReceipt(c);
        if(saved?.matchId!==matchId||saved.revision!==revision+1)throw Error('Registrazione ancora in verifica. Rientra per controllare la ricevuta.');
        return saved;
    }
    async function openOfficial(c,action='resume'){
        const [reservation,meta,a,b]=await Promise.all([getReservation(c),read(campaignPath(c.campaignId)+'/meta'),getCompany(c.campaignId,c.from),getCompany(c.campaignId,c.to)]);
        if(meta?.status!=='active'||!(meta.mode==='free'||meta.mode==='turns')||reservation?.state!=='reserved'||reservation.cancelFrom||reservation.cancelTo||reservation.offline||reservation.receipts?.[uid]||a?.state!=='approved'||b?.state!=='approved'||(!reservation.receipts?.[c.from]&&a.revision!==reservation.hostRevision)||(!reservation.receipts?.[c.to]&&b.revision!==reservation.guestRevision))throw Error('Prenotazione ufficiale non disponibile.');
        const custom=customOfficialScenario(reservation);
        const copy=await friendlyCopy(c.campaignId);
        if(copy.sourceRevision!==(uid===c.from?reservation.hostRevision:reservation.guestRevision))throw Error('Revisione compagnia non valida.');
        if(action==='create'&&uid!==c.from)throw Error('Il mittente deve aprire la stanza.');
        requireIdentity();
        const session=await openFriendlyRoomOnEmulator({database,uid,auth},c,action,{[c.from]:a.summary,[c.to]:b.summary},'official',reservation.rankingVersion||null,reservation.scenarioIndex??null,custom);
        return {copy,session};
    }
    async function cancelReservation(c){
        const p=matchPath(c),old=await getReservation(c);
        if(old?.state!=='reserved')throw Error('Incontro non più disponibile.');
        const own=uid===c.from?'cancelFrom':'cancelTo';
        if(old[own])return old;
        const next={...old,[own]:true};
        const changes={[p]:next};
        if(next.cancelFrom&&next.cancelTo){next.state='cancelled';changes[lockPath(c.campaignId,c.from)]=null;changes[lockPath(c.campaignId,c.to)]=null;}
        await write(changes);return getReservation(c);
    }
    async function getTurns(cid){
        requireSettledConnection();
        const raw=await read(turnsPath(cid))||{};
        requireSettledConnection();
        return {settings:raw.settings||null,head:raw.head||null,rounds:raw.rounds||{}};
    }
    async function saveTurnSettings(cid,expectedRevision,settings){
        requireSettledConnection();integer(expectedRevision,0,999999);
        const normalized=normalizeTurnSettings(settings),state=await getTurns(cid);
        if((state.settings?.revision||0)!==expectedRevision)throw Error('Configurazione aggiornata da un altro amministratore. Ricarica.');
        await write({[turnsPath(cid)+'/settings']:{...normalized,revision:expectedRevision+1,by:uid,at:serverTimestamp()}});
        return getTurns(cid);
    }
    async function openTurn(cid,expectedRevision,expectedHead){
        requireSettledConnection();integer(expectedRevision,1,1000000);
        if(expectedHead!==null)key(expectedHead);
        const state=await getTurns(cid);
        if(!state.settings||state.settings.revision!==expectedRevision||(state.head?.id||null)!==expectedHead)throw Error('Configurazione o calendario cambiato. Ricarica.');
        if(state.head&&!state.rounds[state.head.id]?.closed)throw Error('Chiudi prima il turno corrente.');
        const id=uuid(),seq=integer((state.head?.seq||0)+1,1,1000),p=turnsPath(cid);
        const snapshot={seq,revision:expectedRevision,...normalizeTurnSettings(state.settings),by:uid,at:serverTimestamp()};
        await write({[p+'/head']:{id,seq},[p+'/rounds/'+id]:snapshot});
        return getTurns(cid);
    }
    async function closeEmptyTurn(cid,id,reason){
        requireSettledConnection();key(id);reason=name(reason,240);
        if(!/[A-Za-z0-9]/.test(reason))throw Error('Inserisci una motivazione valida.');
        const state=await getTurns(cid);
        if(state.head?.id!==id||!state.rounds[id]||state.rounds[id].closed)throw Error('Turno non disponibile o già chiuso. Ricarica.');
        await write({[turnsPath(cid)+'/rounds/'+id+'/closed']:{by:uid,at:serverTimestamp(),reason}});
        return getTurns(cid);
    }
    function decodeFixtureLink(cid,link){const parts=String(link).split('/');if(parts.length!==3)throw Error('Collegamento calendario non valido.');return {campaignId:cid,from:key(parts[0],UID),to:key(parts[1],UID),id:key(parts[2])};}
    async function getTurnCalendar(cid){
        const [turns,fixtures,ledger]=await Promise.all([getTurns(cid),getTurnFixtures(cid),getRankingLedger(cid)]);
        const rows=[];
        for(const [tid,r] of Object.entries(fixtures))for(const [fid,g] of Object.entries(r.games||{})){
            const turn=turns.rounds[tid],current=turns.head?.id===tid&&!turn?.closed;
            const c=g.link?decodeFixtureLink(cid,g.link):null;
            const result=c?ledger.find(x=>x.id===g.link):null;
            rows.push({turnId:tid,fixtureId:fid,seq:turn?.seq,current,...g,match:c,result,status:!g.b?'rest':result?'confirmed':g.decision?'decided':c?'linked':'scheduled'});
        }
        const own=rows.filter(r=>r.match&&[r.a,r.b].includes(uid)&&!r.result&&!r.decision&&r.current);
        for(let i=0;i<own.length;i+=8)await Promise.all(own.slice(i,i+8).map(async r=>{
            let inv,res;try{[inv,res]=await Promise.all([getOfficial(r.match),getReservation(r.match)]);}catch(e){if(/permission.denied|permission_denied/i.test(String(e)))return;throw e;}
            r.status=['cancelled','declined'].includes(inv?.state)||res?.state==='cancelled'?'retry':res?.state==='reserved'?'reserved':inv?.state==='accepted'?'accepted':'pending';
            // Unversioned historical data never grants a second attempt.
        }));
        return rows;
    }
    async function getTurnFixtures(cid){
        requireSettledConnection();const value=await read(fixturesPath(cid))||{};requireSettledConnection();return value;
    }
    async function getTurnEligible(cid){
        const members=await read(campaignPath(cid)+'/members'),ids=Object.keys(members||{}).filter(u=>members[u].state==='active'&&members[u].kind==='player');
        const result=await Promise.all(ids.map(async u=>{try{const c=await getCompany(cid,u);return c?.state==='approved'?u:null;}catch(e){if(/permission.denied|permission_denied/i.test(String(e)))return null;throw e;}}));return result.filter(Boolean);
    }
    async function turnContext(cid,tid){
        key(tid);const [state,fixtures,eligible]=await Promise.all([getTurns(cid),getTurnFixtures(cid),getTurnEligible(cid)]);
        const turn=state.rounds[tid];if(state.head?.id!==tid||!turn||turn.closed)throw Error('Turno non disponibile o chiuso.');
        return {turn,fixtures,round:fixtures[tid]||{},eligible};
    }
    const available=(round,u,max)=>{for(let n=1;n<=max;n++)if(!round.slots?.[u]?.['s'+n])return n;throw Error('Limite di incontri raggiunto.');};
    const fixtureDate=x=>integer(x??0,0,9007199254740991);
    function fixtureWrites(p,items){
        const changes={};for(const item of items){const id=uuid(),g={...item,by:uid,at:serverTimestamp()};changes[p+'/games/'+id]=g;changes[p+'/slots/'+g.a+'/s'+g.sa]=id;if(g.b)changes[p+'/slots/'+g.b+'/s'+g.sb]=id;}return changes;
    }
    async function addManualFixture(cid,tid,a,b,date=0){
        key(a,UID);key(b,UID);const {turn,round,eligible}=await turnContext(cid,tid);
        if(turn.pairing!=='manual'||a===b||!eligible.includes(a)||!eligible.includes(b))throw Error('Abbinamento non disponibile.');
        await write(fixtureWrites(fixturesPath(cid)+'/'+tid,[{a,b,sa:available(round,a,turn.battles),sb:available(round,b,turn.battles),date:fixtureDate(date)}]));return getTurnFixtures(cid);
    }
    async function offerFixture(cid,tid,to,date=0){
        key(to,UID);const {turn,round,eligible}=await turnContext(cid,tid);if(turn.pairing!=='free'||to===uid||!eligible.includes(uid)||!eligible.includes(to))throw Error('Avversario non disponibile.');
        available(round,uid,turn.battles);available(round,to,turn.battles);
        await write({[fixturesPath(cid)+'/'+tid+'/offers/'+uid]:{to,date:fixtureDate(date),at:serverTimestamp()}});return getTurnFixtures(cid);
    }
    async function withdrawFixtureOffer(cid,tid,from){
        key(from,UID);const {round}=await turnContext(cid,tid);if(!round.offers?.[from]||(from!==uid&&round.offers[from].to!==uid))throw Error('Proposta non disponibile.');
        await write({[fixturesPath(cid)+'/'+tid+'/offers/'+from]:null});return getTurnFixtures(cid);
    }
    async function acceptFixtureOffer(cid,tid,from){
        key(from,UID);const {turn,round,eligible}=await turnContext(cid,tid),offer=round.offers?.[from];
        if(turn.pairing!=='free'||!offer||offer.to!==uid||!eligible.includes(from)||!eligible.includes(uid))throw Error('Proposta non disponibile.');
        const p=fixturesPath(cid)+'/'+tid;
        await write({...fixtureWrites(p,[{a:from,b:uid,sa:available(round,from,turn.battles),sb:available(round,uid,turn.battles),date:offer.date}]),[p+'/offers/'+from]:null});return getTurnFixtures(cid);
    }
    async function generateRandomFixtures(cid,tid){
        const {turn,round,fixtures,eligible}=await turnContext(cid,tid);if(turn.pairing!=='random'||Object.keys(round.games||{}).length)throw Error('Sorteggio già effettuato o non disponibile.');
        const history=Object.entries(fixtures).filter(([id])=>id!==tid).flatMap(([,r])=>Object.values(r.games||{}));
        const items=planRandomTurn(eligible,turn.battles,history);
        await write(fixtureWrites(fixturesPath(cid)+'/'+tid,items));return getTurnFixtures(cid);
    }
    const turnReason=value=>{const reason=name(value,240);if(!/[A-Za-z0-9]/.test(reason))throw Error('Inserisci una motivazione valida.');return reason;};
    async function scheduleTurnFixture(cid,tid,id,date,reason='Data calendario aggiornata'){
        key(id);const {round}=await turnContext(cid,tid),g=round.games?.[id];date=fixtureDate(date);reason=turnReason(reason);
        if(!g?.b||g.decision||date===g.date)throw Error('Incontro non disponibile o data invariata.');
        const p=fixturesPath(cid)+'/'+tid+'/games/'+id,op=uuid(),changes={[p+'/date']:date,[p+'/dateEvent']:op,[p+'/dateHistory/'+op]:{from:g.date,to:date,by:uid,at:serverTimestamp(),reason,...(g.link?{link:g.link}:{})}};
        if(g.link)changes[p+'/link']=null;
        await write(changes);return getTurnFixtures(cid);
    }
    async function decideTurnFixture(cid,tid,id,reason){
        key(id);reason=turnReason(reason);const {round}=await turnContext(cid,tid),g=round.games?.[id];
        if(!g?.b||g.decision)throw Error('Incontro non disponibile.');
        await write({[fixturesPath(cid)+'/'+tid+'/games/'+id+'/decision']:{by:uid,at:serverTimestamp(),reason}});
        return getTurnFixtures(cid);
    }
    async function closeTurn(cid,tid,reason){
        reason=turnReason(reason);const {round}=await turnContext(cid,tid),calendar=await getTurnCalendar(cid);
        if(calendar.some(g=>g.turnId===tid&&g.b&&!g.result&&!g.decision))throw Error('Risolvi tutti gli incontri non disputati prima della chiusura.');
        if((await getClosureInfo(cid)).pending)throw Error('Completa i dopobattaglia o annulla le prenotazioni ancora aperte.');
        const p=fixturesPath(cid)+'/'+tid,changes={[turnsPath(cid)+'/rounds/'+tid+'/closed']:{by:uid,at:serverTimestamp(),reason}};
        for(const [u,slots] of Object.entries(round.slots||{}))for(const slot of Object.keys(slots))changes[p+'/slots/'+u+'/'+slot]=null;
        await write(changes);return getTurns(cid);
    }
    async function getTurnEvents(cid){
        const [turns,fixtures]=await Promise.all([getTurns(cid),getTurnFixtures(cid)]),events=[];
        for(const [tid,t] of Object.entries(turns.rounds)){
            events.push({id:tid,type:'turnOpened',seq:t.seq,at:t.at,by:t.by,people:[t.by]});
            if(t.closed)events.push({id:tid,type:'turnClosed',seq:t.seq,...t.closed,people:[t.closed.by]});
            for(const [fid,g] of Object.entries(fixtures[tid]?.games||{})){
                if(g.decision)events.push({id:fid,type:'turnDecision',seq:t.seq,...g.decision,people:[g.a,g.b,g.decision.by]});
                for(const [op,h] of Object.entries(g.dateHistory||{}))events.push({id:op,type:'turnDate',seq:t.seq,...h,people:[g.a,g.b,h.by]});
            }
        }
        return events;
    }
    return Object.freeze({setReplacementAllowed,proposeCompanyChange,decideCompanyChange,revokeCompanyDelegate,getChangePayload,getTurnEvents,decideTurnFixture,closeTurn,getTurnCalendar,getTurnFixtures,getTurnEligible,addManualFixture,offerFixture,withdrawFixtureOffer,acceptFixtureOffer,generateRandomFixtures,scheduleTurnFixture,getTurns,saveTurnSettings,openTurn,closeEmptyTurn,customOfficialScenario,getScenarioProposals,proposeCampaignScenario,decideScenarioProposal,getCampaignScenarios,publishCampaignScenario,parseCampaignScenario,normalizeCampaignScenario,getRankingConfig,getRankingLedger,getNarratives,publishNarrative,getStoryEvents,publishStoryEvent,getNotificationRead,markNotificationsRead,getNotificationSnapshot,getRankingAdjustments,createRankingAdjustment,decideRankingAdjustment,recoverRankingResult,publishRanking,exportArchive,recoverOwnership,listWithUnavailable,pruneUnavailable,create,issueInvite,revokeInvite,join,list,changeStatus,getClosureInfo,forceConclude,setAdmin,transferOwnership,leave,submitCompany,reviewCompany,getCompany,getRoster,friendlyCopy,getPlayedStandardScenarios,getPlayedCustomScenarios,requestOfficial,respondOfficial,subscribeOfficial,getOfficial,reserveOfficial,cancelReservation,getReservation,getOfficialLock,subscribeOfficialLock,subscribeReservation,openOfficial,subscribeOfficialRoom,commitOfficial,getOfficialReceipt,prepareOfficialOffline,declareOffline,withdrawOffline,offlineAgreed,commitOffline:(c,post,summary)=>commitOfficial(c,post,summary,true),
        getMeta:cid=>read(campaignPath(cid)+'/meta'),getMembers:cid=>read(campaignPath(cid)+'/members'),
        getAdmission:cid=>read(campaignPath(cid)+'/admission'),getMiddle:async(cid,u)=>JSON.parse(await read(campaignPath(cid)+'/middle/'+key(u,UID))),
        subscribeMeta:(cid,fn,err)=>listen(campaignPath(cid)+'/meta',fn,err),
        subscribeMembers:(cid,fn,err)=>listen(campaignPath(cid)+'/members',fn,err),dispose});
}
