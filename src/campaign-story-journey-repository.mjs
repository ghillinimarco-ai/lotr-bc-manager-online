/* N5B: private CAS parent for a multi-chapter narrative.
 * Not routed. No write can become visible in the currently deployed N4D API.
 * A completed chapter is immutable; only its pointer, next plan and all
 * pending locks move together under the campaign ETag.
 */
import * as M from './campaign-story-membership.mjs';
import {authorize} from './campaign-story-domain.mjs';
import {parseNarrativeChapter,serializeNarrativeChapter,settledException,narrativeNodeResolution,chapterMembershipView,chapterInvolved,narrativeResolutionMembershipSupport,upgradeNarrativeResolution} from './campaign-story-reservations.mjs';
import {battleBinding,battleSides,validateBattleMeta,otherSide} from './campaign-story-battle-state.mjs';
import {chapterHistory,checkNarrativeHistory,prepareNarrativeTransition,narrativeJourneyView,stageNarrativeArchive,verifyNarrativeArchive,reviseNarrativeJourney} from './campaign-story-progression.mjs';
import {frozenNarrativeProof,prepareNarrativePostMaterial,invalidateOtherProposals} from './campaign-story-battle-repository.mjs';
import {verifyNarrativePostReceipt,verifyNarrativeBattleRoster} from './campaign-story-battle.mjs';
import {labelNarrativeRoster} from './campaign-story-roster-transition.mjs';
import {candidateRecord} from './campaign-story-repository.mjs';
import {validateCampaignData} from './campaign-story-import-history.mjs';
const ID=/^[a-f0-9]{32}$/,UID=/^[A-Za-z0-9_-]{1,128}$/,MAX=320*1024,MAX_REV=2147483647;
const ok=(v,m='Percorso narrativo non valido')=>{if(!v)throw Error(m)};
const copy=v=>JSON.parse(JSON.stringify(v));
const rec=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const exact=(v,k)=>rec(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const int=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b;
const id=v=>typeof v==='string'&&ID.test(v);
const uid=v=>typeof v==='string'&&UID.test(v)&&!['__proto__','constructor','prototype'].includes(v);
const bytes=v=>new TextEncoder().encode(v).length;
const encode=v=>{const raw=JSON.stringify(v);ok(bytes(raw)<=MAX,'Archivio percorso troppo grande');return raw};
const decode=raw=>{ok(typeof raw==='string'&&raw.length<=MAX&&bytes(raw)<=MAX,'Archivio percorso troppo grande');return JSON.parse(raw)};
const chapterFields=['plan','fixtures','cancelled','battles','resolution'];
const pendingFields=['archiveId','nodeId','number','reservationId','matchId','side','uid','snapshotId','revision'];
const pendingKey=p=>p.archiveId+'|'+p.number+'|'+p.side;
const canonical=v=>JSON.stringify(v,(_k,x)=>rec(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
const same=(a,b)=>canonical(a)===canonical(b);
const contentKey=async(...parts)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(parts)))),b=>b.toString(16).padStart(2,'0')).join('').slice(0,32);
function compactChapter(s){return Object.fromEntries(chapterFields.map(k=>[k,copy(s[k])]))}
function unpackChapter(s){return {schema:4,kind:'narrative-active',status:'active',revision:s.revision,membership:s.membership,...s.chapter}}
function validate(v){
 ok(exact(v,['schema','kind','revision','membership','history','chapter','pending','receiptPages',...(Object.hasOwn(v??{},'versions')?['versions']:[]),...(Object.hasOwn(v??{},'conclusion')?['conclusion']:[])])&&v.schema===5&&v.kind==='narrative-journey'&&int(v.revision,1,MAX_REV),'Percorso non valido');
 const membership=M.parseNarrativeMembership(encode(v.membership)),h=checkNarrativeHistory(membership.project,v.history);
 ok(v.revision>=membership.revision&&v.revision>(h.events.at(-1)?.closedRevision??0),'Revisione percorso incoerente');
 const s={schema:5,kind:'narrative-journey',revision:v.revision,membership,history:h.events,chapter:null,pending:[],receiptPages:[],versions:[],conclusion:null};
 if(h.current.type==='finale'){ok(v.chapter===null,'Non si può aprire una battaglia dopo il finale')}
 else{
  ok(exact(v.chapter,chapterFields),'Capitolo corrente non valido');
  const current=parseNarrativeChapter(encode(unpackChapter({...s,chapter:v.chapter})),chapterHistory(s.history));
  ok(current.schema===4&&current.plan.campaignId===membership.id,'Capitolo non corrispondente');s.chapter=compactChapter(current);
 }
 ok(Array.isArray(v.pending)&&v.pending.length<=20,'Indice dopobattaglia non valido');
 const seen=new Set(),locked=new Set();
 for(const p of v.pending){
  ok(exact(p,pendingFields)&&id(p.archiveId)&&id(p.reservationId)&&id(p.matchId)&&uid(p.uid)&&id(p.snapshotId)&&int(p.revision,1,MAX_REV)&&battleSides.includes(p.side),'Riferimento dopobattaglia non valido');
  const e=s.history.find(e=>e.archiveId===p.archiveId),m=membership.members.find(m=>m.uid===p.uid);
  ok(e&&p.nodeId===e.from&&int(p.number,1,e.summary.required)&&!seen.has(pendingKey(p))&&!locked.has(p.uid)&&m?.kind==='player'&&m.company?.side===p.side&&m.company.snapshotId===p.snapshotId&&m.company.revision===p.revision,'Lock storico non coerente');
  seen.add(pendingKey(p));locked.add(p.uid);s.pending.push(copy(p));
 }
 ok(Array.isArray(v.receiptPages)&&v.receiptPages.length<=s.history.length,'Indice ricevute non valido');
 const pages=new Set();for(const p of v.receiptPages){ok(exact(p,['archiveId','receiptId'])&&id(p.archiveId)&&id(p.receiptId)&&!pages.has(p.archiveId)&&s.history.some(e=>e.archiveId===p.archiveId),'Pagina ricevute non valida');pages.add(p.archiveId);s.receiptPages.push(copy(p));}
 const versions=v.versions??[];ok(Array.isArray(versions)&&versions.length<=256,'Revisioni progetto non valide');
 let lastVersion=0;for(const e of versions){ok(exact(e,['revision','snapshotId'])&&int(e.revision,lastVersion+1,membership.project.revision-1)&&id(e.snapshotId),'Versione progetto non valida');lastVersion=e.revision;s.versions.push(copy(e));}
 if(v.conclusion!=null){const c=v.conclusion;ok(!s.chapter&&!s.pending.length&&exact(c,['by','at','reason','revision'])&&membership.members.some(m=>m.uid===c.by)&&int(c.at,s.history.at(-1)?.closedAt??0,Number.MAX_SAFE_INTEGER)&&int(c.revision,(s.history.at(-1)?.closedRevision??0)+1,s.revision)&&typeof c.reason==='string'&&c.reason===c.reason.trim()&&c.reason.length>0&&c.reason.length<=240&&!/[\x00-\x1f\x7f]/.test(c.reason),'Conclusione non valida');s.conclusion=copy(c);}
 if(s.chapter){const r=s.chapter.plan.projectRevision;ok(r>=(s.history.at(-1)?.projectRevision??1)&&(r===membership.project.revision||s.versions.some(e=>e.revision===r)),'Versione del capitolo non verificata');}
 // Never allow a second official reservation while a previous postbattle
 // is pending. Proposal options will also exclude these players in N5C.
 if(s.chapter){const c=unpackChapter(s);for(let i=0;i<c.fixtures.length;i++){
  const f=c.fixtures[i];if(!f||f.reservedAt===null||settledException(c,i))continue;
  for(const k of battleSides)if(!c.battles[i]?.receipts[k])ok(!locked.has(c.plan.slots[i].pair[k].uid),'Compagnia bloccata in un capitolo precedente');
 }}
 return s;
}
export function parseNarrativeJourney(raw){return validate(decode(raw))}
export function serializeNarrativeJourney(s){return encode(validate(s))}
export function currentNarrativeChapter(s){
 const v=validate(s);return v.chapter?unpackChapter(v):null;
}
export function journeyLocks(s){
 const v=validate(s),locks=new Map(v.pending.map(p=>[p.uid,p.reservationId]));
 if(v.chapter){const c=unpackChapter(v);for(let i=0;i<c.fixtures.length;i++){
  const f=c.fixtures[i];if(!f||f.reservedAt===null||settledException(c,i))continue;
  for(const side of battleSides)if(!c.battles[i]?.receipts[side]){const uid=c.plan.slots[i].pair[side].uid;ok(!locks.has(uid),'Lock concorrente');locks.set(uid,f.id)}
 }}
 return locks;
}
function member(s,actor){const m=s.membership.members.find(x=>x.uid===actor.uid);authorize({...actor,member:m});return m}
function view(s,actor){
 const m=member(s,actor),dto=narrativeJourneyView({...actor,member:m},s.membership.project,s.history);
 return {...dto,id:s.membership.id,revision:s.revision,ownLock:journeyLocks(s).get(actor.uid)??null,pendingCount:s.pending.length,ownPending:s.pending.filter(p=>p.uid===actor.uid).map(({nodeId,number,reservationId,matchId,side})=>({nodeId,number,reservationId,matchId,side})),canOpenChapter:s.chapter!==null};
}
// Private membership compatibility layer, only supplied by the future
// progression gate. N4D's activeSupport cannot parse schema 5.
export const narrativeJourneyMembershipSupport=Object.freeze({
 supportsSchema:schema=>schema===5,
 parse:raw=>decode(raw).schema===5?parseNarrativeJourney(raw):narrativeResolutionMembershipSupport.parse(raw),
 membership:s=>s.schema===5?{...s.membership,revision:s.revision}:narrativeResolutionMembershipSupport.membership(s),
 view(s,actor){
  if(s.schema!==5)return narrativeResolutionMembershipSupport.view(s,actor);
  const j=view(s,actor),membership={...s.membership,revision:s.revision},m=M.narrativeMembershipView(membership,actor);
  const base=s.chapter?chapterMembershipView(unpackChapter(s),actor,chapterHistory(s.history),s.pending):{...m,status:'active',slots:[],canPropose:false,ownLock:j.ownLock,enrollment:{...m.enrollment,origins:[]}};
  return {...base,status:s.conclusion?'completed':base.status,view:j.view,chronicle:j.chronicle,finale:j.finale,ownPending:j.ownPending,pendingCount:j.pendingCount,conclusion:s.conclusion?{at:s.conclusion.at,reason:s.conclusion.reason}:null};
 },
 involved(s,uid){return s.schema===5?s.pending.some(p=>p.uid===uid)||!!s.chapter&&chapterInvolved(unpackChapter(s),uid):narrativeResolutionMembershipSupport.involved(s,uid)},
 allowEnrollment:s=>s.schema!==5||s.chapter!==null,
 replaceMembership(source,next){
  if(source.schema!==5)return narrativeResolutionMembershipSupport.replaceMembership(source,next);
  const s=validate(source);ok(next.id===s.membership.id&&next.revision===s.revision+1&&same(next.project,s.membership.project),'Campagna aggiornata o progetto congelato');
  const updated=validate({...s,membership:next,revision:next.revision}),raw=encode(updated);
  const occupied=updated.chapter?updated.chapter.fixtures.filter((f,i)=>f&&!settledException(unpackChapter(updated),i)).length:0;
  ok(bytes(raw)+occupied*4096+128<=MAX,'Spazio insufficiente per gli annullamenti');
  return updated;
 },
 serialize:s=>s.schema===5?serializeNarrativeJourney(s):narrativeResolutionMembershipSupport.serialize(s)
});
function rootJourney(raw){
 const s=upgradeNarrativeResolution(parseNarrativeChapter(raw,[]));ok(s.schema===4,'Schema risoluzione richiesto');
 return validate({schema:5,kind:'narrative-journey',revision:s.revision,membership:s.membership,history:[],chapter:compactChapter(s),pending:[],receiptPages:[]});
}
function fromRaw(raw){
 const v=decode(raw);return v.schema===5?validate(v):rootJourney(raw);
}
// Atomic change from a trusted, already-finalized current chapter. No branch,
// score, identity, archive key or next node is accepted from a request.
export async function planJourneyAdvance(source){
 const s=validate(source);ok(s.chapter&&s.revision<MAX_REV,'Nessun capitolo da avanzare');
 const raw=serializeNarrativeChapter(unpackChapter(s),chapterHistory(s.history));
 const t=await prepareNarrativeTransition(raw,s.history),next=t.nextPlan;
 const chapter=next?{plan:next,fixtures:next.slots.map(()=>null),cancelled:[],battles:next.slots.map(()=>null),resolution:{exceptions:[],decision:null,replans:[],abandonments:[]}}:null;
 const updated=validate({...s,revision:s.revision+1,history:[...s.history,t.event],chapter,pending:[...s.pending,...t.pending]});
 const parentRaw=serializeNarrativeJourney(updated);
 return {transition:t,updated,parentRaw};
}
export function createNarrativeJourneyRepository({db,assertOpen,readClosed,validatePost=null,clock=()=>Date.now()}){
 ok(typeof db?.get==='function'&&typeof db?.put==='function'&&typeof assertOpen==='function'&&typeof readClosed==='function');
 async function verified(actor){ok(uid(actor?.uid)&&actor.verified===true&&actor.allowlisted===true&&actor.accountClosed===false,'Account non autorizzato');await assertOpen(actor);ok(await readClosed(actor.uid)===false,'Account chiuso o non verificato')}
 async function state(actor,id_){await verified(actor);ok(id(id_),'ID campagna non valido');const row=await db.get(id_);ok(rec(row)&&typeof row.etag==='string','Campagna non disponibile');const s=fromRaw(row.raw);ok(s.membership.id===id_,'Campagna non corrispondente');member(s,actor);return {...row,s}}
 async function read(actor,id_){const {s}=await state(actor,id_);await verified(actor);return view(s,actor)}
 // Request-scoped private database facade. Legacy N4D repositories retain
 // their validated chapter payload and CAS semantics. The facade translates
 // only the authoritative campaign key. Immutable objects/rooms keep their
 // existing keys. The final official result and branch share one parent CAS.
 async function currentScope(actor,id_,first){
  first??=await state(actor,id_);ok(first.s.chapter,'Finale raggiunto');
  const nodeId=first.s.chapter.plan.nodeId,history=chapterHistory(first.s.history),priorLocks=copy(first.s.pending);
  let firstRead=true,observed=first;
  async function current(){const r=await state(actor,id_);ok(r.s.chapter?.plan.nodeId===nodeId&&same(chapterHistory(r.s.history),history),'Capitolo superato: ricarica');return r}
  const scoped={
   async get(k){
    if(k!==id_)return db.get(k);
    const r=firstRead?first:await current();firstRead=false;observed=r;return {etag:r.etag,raw:serializeNarrativeChapter(unpackChapter(r.s),history)};
   },
   async put(k,raw,etag){
    await verified(actor);if(k!==id_)return db.put(k,raw,etag);
    const r=observed;ok(r.etag===etag,'Campagna aggiornata: ricarica');
    const chapter=parseNarrativeChapter(raw,history);
    ok(chapter.schema===4&&chapter.membership.id===id_&&chapter.plan.nodeId===nodeId&&chapter.revision>r.s.revision&&same(chapter.membership.project,r.s.membership.project),'Capitolo non corrispondente');
    const merged=validate({...r.s,revision:chapter.revision,membership:chapter.membership,chapter:compactChapter(chapter)});
    let nextRaw;
    if(narrativeNodeResolution(chapter).status==='closed'){
     const advancement=await planJourneyAdvance(merged);
     await stageNarrativeArchive({db,transition:advancement.transition,assertOpen:()=>verified(actor)});nextRaw=advancement.parentRaw;
    }else nextRaw=decode(r.raw).schema===5?serializeNarrativeJourney(merged):raw;
    await verified(actor);try{await db.put(id_,nextRaw,r.etag)}catch(e){if((await db.get(id_)).raw!==nextRaw)throw e}
    firstRead=false;
   }
  };
  return {db:scoped,history,priorLocks,nodeId};
 }

 async function scopeCurrent(actor,id_){return currentScope(actor,id_)}
 // Node identity is a routing hint only. The authorized parent determines
 // which node is reached; archived access verifies the exact reservation and
 // participant before returning any result or frozen roster.
 async function routeBattle(actor,id_,nodeId,number,reservationId){
  const first=await state(actor,id_),s=first.s;
  const pending=s.pending.find(p=>p.uid===actor.uid&&p.number===number&&p.reservationId===reservationId);
  const target=nodeId??pending?.nodeId??s.chapter?.plan.nodeId;
  ok(typeof target==='string','Incontro non disponibile');
  if(s.chapter?.plan.nodeId===target)return {current:await currentScope(actor,id_,first),nodeId:target};
  ok(s.history.some(e=>e.from===target),'Nodo non raggiunto');
  return {current:null,nodeId:target};
 }
 async function close(actor,id_,expected,reason){
  const {s,etag}=await state(actor,id_),m=member(s,actor);authorize({...actor,member:m},true);
  ok(typeof reason==='string'&&reason.trim().length>0&&reason.trim().length<=240&&!/[\x00-\x1f\x7f]/.test(reason),'Motivazione non valida');
  if(s.conclusion){ok(s.conclusion.revision===expected+1&&s.conclusion.by===actor.uid&&s.conclusion.reason===reason.trim(),'Campagna già conclusa');return view(s,actor)}
  ok(!s.chapter&&!s.pending.length&&s.revision===expected&&s.revision<MAX_REV,'Finale non raggiunto, dopobattaglia pendenti o revisione superata');
  const updated=validate({...s,revision:s.revision+1,conclusion:{by:actor.uid,at:clock(),reason:reason.trim(),revision:s.revision+1}}),raw=encode(updated);
  await verified(actor);try{await db.put(id_,raw,etag)}catch(e){if((await db.get(id_)).raw!==raw)throw e}return view(updated,actor);
 }
 async function revise(actor,id_,expected,project){
  const {s,etag}=await state(actor,id_);const m=member(s,actor);authorize({...actor,member:m},true);
  ok(s.chapter&&s.revision===expected&&s.revision<MAX_REV,'Campagna aggiornata o finale raggiunto');
  const next=reviseNarrativeJourney({...actor,member:m},s.membership.project,project,s.history);
  const membership=M.reviseNarrativeMembershipProject({...s.membership,revision:s.revision},expected,actor,next);
  const previousRaw=encode({schema:1,kind:'narrative-project-version',campaignId:id_,project:s.membership.project}),snapshotId=await contentKey('narrative-project-version-v1',previousRaw);
  const updated=validate({...s,revision:membership.revision,membership,versions:[...s.versions,{revision:s.membership.project.revision,snapshotId}]});
  const raw=encode(updated);const occupied=updated.chapter.fixtures.filter((f,i)=>f&&!settledException(unpackChapter(updated),i)).length;ok(bytes(raw)+occupied*4096+128<=MAX,'Spazio insufficiente per gli annullamenti');
  await immutable(actor,snapshotId,previousRaw);await verified(actor);try{await db.put(id_,raw,etag)}catch(e){if((await db.get(id_)).raw!==raw)throw e}return view(updated,actor);
 }
 async function advance(actor,id_,expected){
  const {s,etag}=await state(actor,id_);ok(int(expected,1,MAX_REV-1),'Revisione non valida');
  // A retry can only acknowledge a transition of this exact revision, not
  // select a new branch or accidentally move into a subsequent chapter.
  if(s.history.at(-1)?.closedRevision===expected){await verified(actor);return view(s,actor)}
  ok(s.revision===expected,'Campagna aggiornata: ricarica');
  const {transition,updated,parentRaw}=await planJourneyAdvance(s);
  await stageNarrativeArchive({db,transition,assertOpen:()=>verified(actor)});
  await verified(actor);try{await db.put(id_,parentRaw,etag)}catch(e){if((await db.get(id_)).raw!==parentRaw)throw e}
  return view(updated,actor);
 }
 // Read one archive and, at most, its immutable late-receipt page, using
 // only pointers verified in the parent. Never scan all historical chapters.
 async function archived(actor,id_,nodeId,number,reservationId){
  const row=await state(actor,id_),s=row.s,i=s.history.findIndex(e=>e.from===nodeId),event=s.history[i];
  ok(event&&id(reservationId)&&int(number,1,event.summary.required),'Battaglia storica non disponibile');
  const raw=(await db.get(event.archiveId)).raw,t=await verifyNarrativeArchive({raw,events:s.history.slice(0,i),event,campaignId:id_});
  const path=chapterHistory(s.history.slice(0,i)),chapter=parseNarrativeChapter(t.archiveRaw,path);
  ok(chapter.fixtures[number-1]?.id===reservationId&&chapter.battles[number-1]?.result&&!settledException(chapter,number-1),'Risultato storico non disponibile');
  const b=battleBinding(chapter,number-1),side=battleSides.find(k=>b[k].uid===actor.uid);ok(side,'Giocatore estraneo alla battaglia');
  const pageRef=s.receiptPages.find(x=>x.archiveId===event.archiveId);
  let page={schema:1,kind:'narrative-archived-receipts',archiveId:event.archiveId,receipts:[]};
  if(pageRef){const rawPage=(await db.get(pageRef.receiptId)).raw;ok(typeof rawPage==='string'&&await contentKey('narrative-archived-receipts-v1',rawPage)===pageRef.receiptId,'Pagina ricevute non verificata');page=decode(rawPage);
   ok(exact(page,['schema','kind','archiveId','receipts'])&&page.schema===1&&page.kind==='narrative-archived-receipts'&&page.archiveId===event.archiveId&&Array.isArray(page.receipts)&&page.receipts.length<=t.pending.length,'Pagina ricevute non valida');
  }
  const seen=new Set(),merged=copy(chapter);for(const q of page.receipts){
   ok(exact(q,['number','side','receipt'])&&rec(q.receipt)&&int(q.number,1,event.summary.required)&&t.pending.some(p=>p.number===q.number&&p.side===q.side)&&!seen.has(q.number+'|'+q.side),'Ricevuta tardiva non valida');
   seen.add(q.number+'|'+q.side);merged.battles[q.number-1].receipts[q.side]=q.receipt;validateBattleMeta(merged,q.number-1);
  }
  const pending=t.pending.filter(p=>!seen.has(p.number+'|'+p.side)),indexed=s.pending.filter(p=>p.archiveId===event.archiveId);
  ok(same(pending,indexed),'Indice dopobattaglia non corrispondente');
  const meta=merged.battles[number-1],receipt=meta.receipts[side];
  return {...row,event,path,chapter,b,side,meta,receipt,page,pending};
 }
 function archivedDetail(x){return {binding:copy(x.b),revision:x.s.revision,status:x.receipt?'recorded':'postbattle',confirmations:copy(x.meta.confirmations),result:copy(x.meta.result),ownReceipt:copy(x.receipt),opponentRecorded:!!x.meta.receipts[otherSide(x.side)]}}
 async function listArchived(actor,id_,nodeId){
  const {s}=await state(actor,id_),i=s.history.findIndex(e=>e.from===nodeId),event=s.history[i];ok(event,'Nodo non raggiunto');
  const raw=(await db.get(event.archiveId)).raw,t=await verifyNarrativeArchive({raw,events:s.history.slice(0,i),event,campaignId:id_});
  const chapter=parseNarrativeChapter(t.archiveRaw,chapterHistory(s.history.slice(0,i))),items=[];
  for(let n=0;n<chapter.battles.length;n++){if(!chapter.battles[n]?.result||settledException(chapter,n))continue;const b=battleBinding(chapter,n),side=battleSides.find(k=>b[k].uid===actor.uid);if(side)items.push({nodeId,number:n+1,reservationId:b.reservationId,matchId:b.matchId,side});}
  await verified(actor);return {nodeId,items};
 }
 async function readArchived(actor,id_,nodeId,number,reservationId){
  const x=await archived(actor,id_,nodeId,number,reservationId);await verified(actor);return archivedDetail(x);
 }
 async function pendingBattle(actor,id_,nodeId,number,reservationId){
  const x=await archived(actor,id_,nodeId,number,reservationId);ok(!x.receipt,'Dopobattaglia non disponibile');
  const latest=await state(actor,id_);ok(latest.s.pending.some(p=>p.uid===actor.uid&&p.archiveId===x.event.archiveId&&p.number===number&&p.reservationId===reservationId),'Dopobattaglia aggiornato: ricarica');await verified(actor);
  return {binding:x.b,result:copy(x.meta.result),revision:latest.s.revision};
 }
 async function readArchivedSetup(actor,id_,nodeId,number,reservationId){
  const x=await archived(actor,id_,nodeId,number,reservationId);ok(!x.receipt,'Dopobattaglia già registrato');
  const own=await verifyNarrativeBattleRoster(x.b,x.side,(await db.get(x.b[x.side].snapshotId)).raw),opponent=await verifyNarrativeBattleRoster(x.b,otherSide(x.side),(await db.get(x.b[otherSide(x.side)].snapshotId)).raw);
  const latest=await state(actor,id_);ok(latest.s.pending.some(p=>p.uid===actor.uid&&p.archiveId===x.event.archiveId&&p.number===number),'Dopobattaglia aggiornato: ricarica');await verified(actor);
  // Same detached labeled roster projection as the current battle engine.
  return {...archivedDetail(x),revision:latest.s.revision,own:labelNarrativeRoster(own),opponent,reservedAt:x.chapter.fixtures[number-1].reservedAt};
 }
 async function immutable(actor,key,raw){
  const row=await db.get(key);if(row.raw===raw)return;
  ok(row.raw===null,'Collisione archivio immutabile');await verified(actor);
  try{await db.put(key,raw,row.etag)}catch(e){if((await db.get(key)).raw!==raw)throw e}
 }
 async function commitArchivedPost(actor,id_,expected,nodeId,number,reservationId,post,source=null){
  const x=await archived(actor,id_,nodeId,number,reservationId),{s,b,side,meta,event}=x,p=await prepareNarrativePostMaterial(b,side,post,k=>db.get(k));
  ok(source===null||source===b.source,'Modalità battaglia non corrispondente');
  ok(p.row.score[0]===meta.result[side+'Points']&&p.row.score[1]===meta.result[otherSide(side)+'Points'],'Punteggio non corrispondente');
  if(x.receipt){
   const q=x.receipt;ok(q.snapshotId===p.snapshotId&&q.historyId===p.historyId&&(await db.get(q.snapshotId)).raw===p.nextRaw&&(await db.get(q.historyId)).raw===p.historyRaw,'Dopobattaglia già registrato con dati differenti');
   await verified(actor);return archivedDetail(x);
  }
  ok(int(expected,1,MAX_REV-1)&&s.revision===expected,'Campagna aggiornata: ricarica');
  ok(typeof validatePost==='function'&&await validatePost({actor,binding:copy(b),side,base:copy(p.old.roster),post:copy(p.d),result:copy(meta.result)})===true,'Dopobattaglia non verificato');
  const at=clock();ok(int(at,meta.result.at,Number.MAX_SAFE_INTEGER),'Data non valida');
  const receipt={matchId:b.matchId,uid:actor.uid,previousSnapshotId:b[side].snapshotId,snapshotId:p.snapshotId,revision:b[side].revision+1,scoreFor:p.row.score[0],scoreAgainst:p.row.score[1],at};
  await verifyNarrativePostReceipt(serializeNarrativeChapter(x.chapter,x.path),b,frozenNarrativeProof(b,meta),actor,receipt,p.nextRaw,x.path);
  const own=member(s,actor);ok(own.company?.snapshotId===b[side].snapshotId&&own.company.revision===b[side].revision&&!s.membership.proposals.some(p=>p.uid===actor.uid),'Copia aggiornata');
  const pending=s.pending.find(p=>p.uid===actor.uid&&p.archiveId===event.archiveId&&p.number===number&&p.side===side);ok(pending,'Lock storico non disponibile');
  own.company={...own.company,revision:receipt.revision,snapshotId:receipt.snapshotId};
  s.pending=s.pending.filter(q=>q!==pending);
  const complete={...receipt,historyId:p.historyId};
  x.page.receipts.push({number,side,receipt:complete});
  const pageRaw=encode(x.page),receiptId=await contentKey('narrative-archived-receipts-v1',pageRaw);
  s.receiptPages=s.receiptPages.filter(q=>q.archiveId!==event.archiveId);s.receiptPages.push({archiveId:event.archiveId,receiptId});
  if(s.chapter){const current=unpackChapter(s);invalidateOtherProposals(current,actor.uid,at);s.chapter=compactChapter(current);s.revision=current.revision;}
  ok(s.revision<MAX_REV);s.revision++;s.membership.revision=s.revision;
  const parentRaw=serializeNarrativeJourney(s); // verify before staging immutable data
  await immutable(actor,p.snapshotId,p.nextRaw);await immutable(actor,p.historyId,p.historyRaw);await immutable(actor,receiptId,pageRaw);await verified(actor);
  try{await db.put(id_,parentRaw,x.etag)}catch(e){if((await db.get(id_)).raw!==parentRaw)throw e}
  x.receipt=complete;x.meta.receipts[side]=complete;return archivedDetail(x);
 }
 async function readArchivedHistory(actor,id_,nodeId,number,reservationId){
  const x=await archived(actor,id_,nodeId,number,reservationId),r=x.receipt,b=x.b;
  ok(r,'Dopobattaglia non registrato');const raw=(await db.get(r.historyId)).raw;ok(typeof raw==='string'&&await contentKey('narrative-battle-history-v1',raw)===r.historyId,'Storico non verificato');
  const h=decode(raw);ok(h.schema===1&&h.kind==='narrative-battle-history'&&h.campaignId===id_&&h.uid===actor.uid&&h.matchId===b.matchId&&h.snapshotId===r.snapshotId&&h.previousSnapshotId===r.previousSnapshotId,'Storico non corrispondente');
  validateCampaignData({campaignHistory:[h.battle],campaignEvents:h.events});ok(h.battle.id===b.source+'-'+b.matchId&&same(h.battle.score,[r.scoreFor,r.scoreAgainst]),'Storico non corrispondente');
  const v=await candidateRecord((await db.get(r.snapshotId)).raw,r.snapshotId);ok(v.uid===actor.uid&&v.campaignId===id_&&v.previous===r.previousSnapshotId&&v.revision===r.revision&&v.roster.data.bc===b[x.side].faction,'Copia non verificata');
  await verified(actor);return {battle:copy(h.battle),events:copy(h.events),receipt:copy(r)};
 }

 return Object.freeze({read,close,revise,advance,scopeCurrent,routeBattle,pendingBattle,listArchived,readArchived,readArchivedSetup,commitArchivedPost,readArchivedHistory});
}
