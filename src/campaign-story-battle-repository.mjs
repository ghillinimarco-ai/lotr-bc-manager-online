/* N4C2: private repository, not routed by Worker or PWA.
 * db is the private ETag/CAS adapter. Online room evidence and post policy
 * are injected TRUSTED server functions; never forward client-supplied proofs.
 * All authoritative pointers, receipts, scores and locks use one campaign CAS.
 */
import {parseActiveNarrative,serializeActiveNarrative,parseNarrativeChapter,serializeNarrativeChapter,narrativeBattleMembershipSupport,narrativeResolutionMembershipSupport,settledException,narrativeNodeResolution,upgradeNarrativeResolution} from './campaign-story-reservations.mjs';
import {bindNarrativeBattle,projectNarrativeOnlineResult,projectNarrativeOfflineResult,verifyNarrativeBattleRoster,verifyNarrativePostReceipt} from './campaign-story-battle.mjs';
import {battleSides as sides,otherSide,battleBinding,battlePoints,battleEvidence} from './campaign-story-battle-state.mjs';
import {candidateRecord} from './campaign-story-repository.mjs';
import {aggregateFixtureResults} from './campaign-story-fixtures.mjs';
import {STANDARD_SCENARIOS} from './campaign-scenarios.mjs';
import {labelNarrativeRoster,stripNarrativeLabels} from './campaign-story-roster-transition.mjs';
import {validateCampaignData} from './campaign-story-import-history.mjs';
import company from '../www/js/campaign-company.js';
const ID=/^[a-f0-9]{32}$/,UID=/^[A-Za-z0-9_-]{1,128}$/,MAX=320*1024;
const ok=(v,m='Operazione battaglia non consentita')=>{if(!v)throw Error(m)};
const int=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b;
const rec=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const exact=(v,k)=>rec(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const id=v=>typeof v==='string'&&ID.test(v);
const copy=v=>JSON.parse(JSON.stringify(v));
const canonical=v=>JSON.stringify(v,(_k,x)=>rec(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
const same=(a,b)=>canonical(a)===canonical(b);
const bytes=s=>new TextEncoder().encode(s).length;
const encode=v=>{const s=JSON.stringify(v);ok(bytes(s)<=MAX,'Archivio troppo grande');return s};
const key=async(...parts)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(parts)))),b=>b.toString(16).padStart(2,'0')).join('').slice(0,32);
function uidOf(a){ok(rec(a)&&typeof a.uid==='string'&&UID.test(a.uid)&&!['__proto__','constructor','prototype'].includes(a.uid)&&a.verified===true&&a.allowlisted===true&&a.accountClosed===false,'Account non autorizzato');return a.uid}
function member(s,uid){const m=s.membership.members.find(x=>x.uid===uid);ok(m?.state==='active','Campagna non disponibile');return m}
function sideOf(b,uid){const k=sides.find(k=>b[k].uid===uid);ok(k,'Giocatore estraneo alla battaglia');return k}
function expected(s,rev){ok(int(rev,1,2147483646)&&s.revision===rev,'Campagna aggiornata: ricarica')}
function slot(s,number,reservationId){ok(int(number,1,s.fixtures.length)&&id(reservationId)&&s.fixtures[number-1]?.id===reservationId,'Prenotazione superata');return number-1}
function postData(b,k,post){
 ok(exact(post,['id','revision','text'])&&post.id===b.matchId&&post.revision===b[k].revision&&typeof post.text==='string'&&bytes(post.text)<=MAX,'Bozza non corrispondente alla battaglia');
 const d=JSON.parse(post.text),row=d?.campaignHistory?.[0];
 ok(rec(d)&&d.bc===b[k].faction&&Array.isArray(d.campaignHistory)&&d.campaignHistory.length===1&&row?.id===b.source+'-'+b.matchId&&Array.isArray(row.score)&&row.score.length===2,'Storico non corrispondente alla battaglia');
 validateCampaignData(d);battlePoints(b,k,...row.score);
 if(b.scenario.mode==='standard')ok(row.scenario===STANDARD_SCENARIOS[b.scenario.index-1]&&row.customScenario==null,'Scenario non corrispondente');
 else ok(row.scenario===b.scenario.definition.name&&same(row.customScenario?.definition,b.scenario.definition)&&row.customScenario?.role===(k===b.hostSide?'attacker':'defender'),'Scenario personalizzato non corrispondente');
 return {d,row};
}
function ready(d){
 const units=[...(d.h||[]),...(d.t||[]),...(d.wand&&d.ex?.w?[d.ex.w]:[])];
 ok(!d.adv&&!d.tm?.run&&!d.tm?.acc&&!d.recruitment&&!d.commandSuccession?.pending&&!units.some(u=>u.inj||u.injTreatment||u.advPending>0||u.lvUp),'Dopobattaglia non concluso');
}
export function invalidateOtherProposals(s,uid,at){
 for(let i=0;i<s.fixtures.length;i++){
  const f=s.fixtures[i],p=s.plan.slots[i].pair;
  if(!f||settledException(s,i)||f.reservedAt!==null||!sides.some(k=>p[k].uid===uid))continue;
  // A proposal frozen against a previous copy must not silently carry over
  // its consent to the new revision. Record the invalidation in the same CAS.
  ok(s.plan.revision<2147483647&&at>=f.createdAt);
  s.plan.revision++;ok(s.revision<2147483646);s.revision++;
  s.cancelled.push({id:f.id,number:i+1,good:p.good.uid,evil:p.evil.uid,by:uid,reason:'Copia aggiornata dopo una battaglia ufficiale',reserved:false,at,revision:s.revision,createdAt:f.createdAt,accept:copy(f.accept),cancel:copy(f.cancel),reservedAt:null,scenario:copy(f.scenario)});
  s.plan.slots[i].pair=null;s.fixtures[i]=null;s.battles[i]=null;
 }
}
export function frozenNarrativeProof(b,m){
  if(b.source==='online'){const h=b.hostSide,z=otherSide(h);return {binding:b,from:b[h].uid,to:b[z].uid,battle:{id:b.matchId,scenario:b.scenario,finish:{host:true,guest:true},hostScore:m.result[h+'Points'],guestScore:m.result[z+'Points']}}}
  return {binding:b,declarations:Object.fromEntries(sides.map(k=>[k,{uid:b[k].uid,revision:b[k].revision,snapshotId:b[k].snapshotId,scenario:b.scenario,scoreFor:m.confirmations[k].scoreFor,scoreAgainst:m.confirmations[k].scoreAgainst}]))};
 }
export async function prepareNarrativePostMaterial(b,k,post,get){
  const {d,row}=postData(b,k,post);ready(d);
  const oldRaw=(await get(b[k].snapshotId)).raw,old=await candidateRecord(oldRaw,b[k].snapshotId);ok(old.campaignId===b.campaignId&&old.uid===b[k].uid&&old.revision===b[k].revision&&old.roster.data.bc===b[k].faction,'Copia non corrispondente');
  const snap=company.snapshot({name:old.roster.name,data:stripNarrativeLabels(d)});
  const candidate={...old,revision:old.revision+1,previous:b[k].snapshotId,roster:{name:snap.name,data:snap.data}};
  const nextRaw=encode(candidate),snapshotId=await key('narrative-roster-v1',nextRaw);
  await candidateRecord(nextRaw,snapshotId);
  const history={schema:1,kind:'narrative-battle-history',campaignId:b.campaignId,matchId:b.matchId,uid:b[k].uid,previousSnapshotId:b[k].snapshotId,snapshotId,battle:snap.prior.battles[0],events:snap.prior.events};
  validateCampaignData({campaignHistory:[history.battle],campaignEvents:history.events});
  const historyRaw=encode(history),historyId=await key('narrative-battle-history-v1',historyRaw);
  return {d,row,old,candidate,nextRaw,snapshotId,historyRaw,historyId};
 }

export function createNarrativeBattleRepository({db,assertOpen,readClosed,readOnlineProof,validatePost,clock=()=>Date.now(),randomId=()=>crypto.randomUUID().replace(/-/g,''),resolutionEnabled=false,history=null}){
 ok(typeof db?.get==='function'&&typeof db?.put==='function'&&typeof assertOpen==='function'&&typeof readClosed==='function');
 async function verified(a){const uid=uidOf(a);await assertOpen(a);ok(await readClosed(uid)===false,'Account chiuso o non verificato');return uid}
 async function get(k){ok(id(k));const r=await db.get(k);ok(rec(r)&&typeof r.etag==='string'&&(r.raw===null||typeof r.raw==='string'),'Archivio non disponibile');return r}
 async function state(a,id){const uid=await verified(a),r=await get(id),s=history===null?parseActiveNarrative(r.raw,true,resolutionEnabled):parseNarrativeChapter(r.raw,history);ok(s.membership.id===id);member(s,uid);return {...r,s,uid}}
 function now(min=0){const t=clock();ok(int(t,min,Number.MAX_SAFE_INTEGER),'Data non valida');return t}
 async function checkOpen(b){for(const k of sides)ok(await readClosed(b[k].uid)===false,'Account chiuso o non verificato')}
 async function immutable(k,raw,a){
  const r=await get(k);if(r.raw===raw)return;ok(r.raw===null,'Collisione archivio immutabile');await verified(a);
  try{await db.put(k,raw,r.etag)}catch(e){if((await get(k)).raw!==raw)throw e}
 }
 async function commit(a,id,s,etag,both=null){
  const raw=history===null?serializeActiveNarrative(s,true,resolutionEnabled):serializeNarrativeChapter(s,history);await verified(a);if(both)await checkOpen(both);
  try{await db.put(id,raw,etag)}catch(e){if((await get(id)).raw!==raw)throw e}
 }
 function access(s,uid,i){ok(s.schema>=3&&!settledException(s,i)&&s.battles[i],'Battaglia non avviata');const b=battleBinding(s,i),k=sideOf(b,uid);return {b,k,m:s.battles[i]}}
 function detail(s,uid,i){
  const {b,k,m}=access(s,uid,i);
  return {binding:b,revision:s.revision,status:m.result?(m.receipts[k]?'recorded':'postbattle'):'playing',confirmations:copy(m.confirmations),result:copy(m.result),ownReceipt:copy(m.receipts[k]),opponentRecorded:!!m.receipts[otherSide(k)]};
 }
 async function start(a,id,rev,number,reservationId,source){
  const {s,uid,etag,raw}=await state(a,id),i=slot(s,number,reservationId);ok(['online','offline'].includes(source));
  if(s.battles?.[i]){const v=detail(s,uid,i);ok(v.binding.source===source,'Modalità già fissata');await verified(a);return v}
  expected(s,rev);if(resolutionEnabled)upgradeNarrativeResolution(s);ok(!settledException(s,i)&&(!s.resolution||['playing','extraPlaying'].includes(narrativeNodeResolution(s).status)),'Slot definito o nodo chiuso');
  const matchId=source==='offline'?reservationId:randomId();
  ok(typeof matchId==='string'&&/^[a-f0-9]{32}$/.test(matchId));
  const b=bindNarrativeBattle(raw,{number,reservationId,source,matchId},a,history);
  await checkOpen(b);
  for(const k of sides)await verifyNarrativeBattleRoster(b,k,(await get(b[k].snapshotId)).raw);
  if(s.schema===2){s.schema=3;s.battles=s.fixtures.map(()=>null)}
  s.battles[i]={source,matchId,hostSide:b.hostSide,startedAt:now(s.fixtures[i].reservedAt),confirmations:{good:null,evil:null},result:null,receipts:{good:null,evil:null}};
  s.revision++;await commit(a,id,s,etag,b);return detail(s,uid,i);
 }
 async function read(a,id,number,reservationId){
  const {s,uid}=await state(a,id),i=slot(s,number,reservationId),v=detail(s,uid,i);await verified(a);return v;
 }
 async function readSetup(a,id,number,reservationId){
  const {s,uid}=await state(a,id),i=slot(s,number,reservationId),{b,k,m}=access(s,uid,i);
  ok(!m.receipts[k],'Dopobattaglia già registrato');
  if(!m.result)await checkOpen(b);
  const own=await verifyNarrativeBattleRoster(b,k,(await get(b[k].snapshotId)).raw),opponent=await verifyNarrativeBattleRoster(b,otherSide(k),(await get(b[otherSide(k)].snapshotId)).raw);
  // Re-read to avoid exposing a recovered/expired copy after a concurrent
  // lifecycle transition. No credentials or arbitrary DB reads are returned.
  const latest=await state(a,id),next=access(latest.s,uid,slot(latest.s,number,reservationId));
  ok(same(next.b,b)&&!next.m.receipts[k],'Battaglia aggiornata: ricarica');
  if(!next.m.result)await checkOpen(b);await verified(a);
  return {...detail(latest.s,uid,i),own:labelNarrativeRoster(own),opponent};
 }
 async function readCampaign(a,id){
  const {s}=await state(a,id),v=(resolutionEnabled?narrativeResolutionMembershipSupport:narrativeBattleMembershipSupport).view(s,a),e=s.battles?.map((_,i)=>battleEvidence(s,i)).filter(Boolean)??[];
  await verified(a);return {...v,results:v.resolution?{...v.resolution,confirmed:v.resolution.official,complete:v.resolution.status==='closed'}:aggregateFixtureResults(s.membership.project,s.plan,e)};
 }
 function finalize(m,result,at){m.result={goodPoints:result.goodPoints,evilPoints:result.evilPoints,at}}
 async function confirmOnline(a,id,rev,number,reservationId){
  const {s,uid,etag,raw}=await state(a,id),i=slot(s,number,reservationId),{b,m}=access(s,uid,i);
  ok(b.source==='online','Modalità non corrispondente');if(m.result){await verified(a);return detail(s,uid,i)}
  expected(s,rev);ok(typeof readOnlineProof==='function','Prova online non disponibile');await checkOpen(b);
  // No proof argument accepted from the caller. The adapter must read the
  // actual final authenticated immutable room and map it to the frozen binding.
  const proof=await readOnlineProof(copy(b)),r=projectNarrativeOnlineResult(raw,b,proof,history),t=now(m.startedAt);
  for(const k of sides)m.confirmations[k]={scoreFor:r[k+'Points'],scoreAgainst:r[otherSide(k)+'Points'],at:t};
  finalize(m,r,t);s.revision++;await commit(a,id,s,etag,b);return detail(s,uid,i);
 }
 async function declareOffline(a,id,rev,number,reservationId,post){
  const {s,uid,etag,raw}=await state(a,id),i=slot(s,number,reservationId),{b,k,m}=access(s,uid,i);
  ok(b.source==='offline','Modalità non corrispondente');const {row}=postData(b,k,post);
  const prev=m.confirmations[k],sameScore=prev?.scoreFor===row.score[0]&&prev?.scoreAgainst===row.score[1];
  if(sameScore){await verified(a);return detail(s,uid,i)}
  expected(s,rev);ok(!m.result,'Risultato già confermato');await checkOpen(b);
  const t=now(Math.max(m.startedAt,m.confirmations[otherSide(k)]?.at??0,prev?.at??0));
  m.confirmations[k]={scoreFor:row.score[0],scoreAgainst:row.score[1],at:t};
  const g=m.confirmations.good,e=m.confirmations.evil;
  if(g&&e&&g.scoreFor===e.scoreAgainst&&g.scoreAgainst===e.scoreFor){
   const proof={binding:b,declarations:Object.fromEntries(sides.map(side=>[side,{uid:b[side].uid,revision:b[side].revision,snapshotId:b[side].snapshotId,scenario:b.scenario,scoreFor:m.confirmations[side].scoreFor,scoreAgainst:m.confirmations[side].scoreAgainst}]))};
   finalize(m,projectNarrativeOfflineResult(raw,b,proof,history),t);
  }
  s.revision++;await commit(a,id,s,etag,b);return detail(s,uid,i);
 }
 async function withdrawOffline(a,id,rev,number,reservationId){
  const {s,uid,etag}=await state(a,id),i=slot(s,number,reservationId),{b,k,m}=access(s,uid,i);
  ok(b.source==='offline'&&!m.result,'Risultato non modificabile');
  if(m.confirmations[k]===null){await verified(a);return detail(s,uid,i)}
  expected(s,rev);m.confirmations[k]=null;s.revision++;await commit(a,id,s,etag);return detail(s,uid,i);
 }
 async function commitPost(a,id,rev,number,reservationId,post){
  const {s,uid,etag,raw}=await state(a,id),i=slot(s,number,reservationId),{b,k,m}=access(s,uid,i);
  ok(m.result,'Risultato ufficiale non disponibile');
  const p=await prepareNarrativePostMaterial(b,k,post,get);
  ok(p.row.score[0]===m.result[k+'Points']&&p.row.score[1]===m.result[otherSide(k)+'Points'],'Punteggio non corrispondente');
  if(m.receipts[k]){const r=m.receipts[k];ok(r.snapshotId===p.snapshotId&&r.historyId===p.historyId,'Dopobattaglia già registrato con dati differenti');ok((await get(r.snapshotId)).raw===p.nextRaw&&(await get(r.historyId)).raw===p.historyRaw,'Ricevuta non verificata');await verified(a);return detail(s,uid,i)}
  expected(s,rev);ok(typeof validatePost==='function','Validazione dopobattaglia non disponibile');
  ok(await validatePost({actor:a,binding:copy(b),side:k,base:copy(p.old.roster),post:copy(p.d),result:copy(m.result)})===true,'Dopobattaglia non verificato');
  const t=now(m.result.at),receipt={matchId:b.matchId,uid,previousSnapshotId:b[k].snapshotId,snapshotId:p.snapshotId,revision:b[k].revision+1,scoreFor:p.row.score[0],scoreAgainst:p.row.score[1],at:t};
  await verifyNarrativePostReceipt(raw,b,frozenNarrativeProof(b,m),a,receipt,p.nextRaw,history);
  const own=member(s,uid);ok(own.company?.snapshotId===b[k].snapshotId&&own.company.revision===b[k].revision&&!s.membership.proposals.some(p=>p.uid===uid),'Copia aggiornata');
  // Immutable objects are written first. An interrupted write leaves only
  // unreachable objects; no roster pointer, receipt or lock can change alone.
  own.company={...own.company,revision:receipt.revision,snapshotId:receipt.snapshotId};
  m.receipts[k]={...receipt,historyId:p.historyId};
  invalidateOtherProposals(s,uid,t);
  s.revision++;s.membership.revision=s.revision;
  (history===null?serializeActiveNarrative(s,true,resolutionEnabled):serializeNarrativeChapter(s,history)); // validate complete next state before staging data
  await immutable(p.snapshotId,p.nextRaw,a);await immutable(p.historyId,p.historyRaw,a);
  await commit(a,id,s,etag);return detail(s,uid,i);
 }
 async function readOwnHistory(a,id,number,reservationId){
  const {s,uid}=await state(a,id),i=slot(s,number,reservationId),{b,k,m}=access(s,uid,i),r=m.receipts[k];
  ok(r,'Dopobattaglia non registrato');const raw=(await get(r.historyId)).raw;
  ok(typeof raw==='string'&&await key('narrative-battle-history-v1',raw)===r.historyId,'Storico non verificato');
  const h=JSON.parse(raw);ok(exact(h,['schema','kind','campaignId','matchId','uid','previousSnapshotId','snapshotId','battle','events'])&&h.schema===1&&h.kind==='narrative-battle-history'&&h.campaignId===id&&h.uid===uid&&h.matchId===b.matchId&&h.snapshotId===r.snapshotId&&h.previousSnapshotId===r.previousSnapshotId,'Storico non corrispondente');
  validateCampaignData({campaignHistory:[h.battle],campaignEvents:h.events});ok(h.battle.id===b.source+'-'+b.matchId&&same(h.battle.score,[r.scoreFor,r.scoreAgainst]),'Storico non corrispondente');
  const v=await candidateRecord((await get(r.snapshotId)).raw,r.snapshotId);ok(v.uid===uid&&v.campaignId===id&&v.previous===r.previousSnapshotId&&v.revision===r.revision&&v.roster.data.bc===b[k].faction,'Copia non verificata');
  await verified(a);return {battle:copy(h.battle),events:copy(h.events),receipt:copy(r)};
 }
 return Object.freeze({start,read,readSetup,readCampaign,confirmOnline,declareOffline,withdrawOffline,commitPost,readOwnHistory});
}
