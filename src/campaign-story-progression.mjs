/* N5A. Pure transition & immutable node archive boundary.
 * Only server-validated chapter data reaches these functions. This module has
 * no HTTP route and does not change the active membership/battle repositories.
 * The future parent CAS will publish the archive pointer, history and next plan
 * together; a staged but unreachable archive can never advance a campaign.
 */
import {remoteProject,checkedPath,projectView,authorize,reviseProject} from './campaign-story-domain.mjs';
import {checkFixturePlan} from './campaign-story-fixtures.mjs';
import {parseNarrativeChapter,serializeNarrativeChapter,narrativeNodeResolution,settledException} from './campaign-story-reservations.mjs';
import {battleBinding,battleSides} from './campaign-story-battle-state.mjs';
const ID=/^[a-f0-9]{32}$/,MAX=320*1024;
const ok=(v,m='Progressione narrativa non valida')=>{if(!v)throw Error(m)};
const copy=v=>JSON.parse(JSON.stringify(v));
const rec=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const exact=(v,k)=>rec(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const int=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b;
const id=v=>typeof v==='string'&&ID.test(v);
const canonical=v=>JSON.stringify(v,(_k,x)=>rec(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
const same=(a,b)=>canonical(a)===canonical(b);
const edge=e=>({from:e.from,outcome:e.outcome,to:e.to});
const resultFields=['status','mode','official','administrative','excluded','settled','required','totals','outcome','extraAttempts'];
const eventFields=['from','outcome','to','projectRevision','closedRevision','closedAt','archiveId','summary'];
export const chapterHistory=events=>events.map(edge);
export async function narrativeChapterId(raw){
 ok(typeof raw==='string'&&new TextEncoder().encode(raw).length<=MAX,'Archivio capitolo troppo grande');
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('narrative-closed-chapter-v1\0'+raw))),b=>b.toString(16).padStart(2,'0')).join('').slice(0,32);
}
function summaryOf(r){const {next,...summary}=r;return summary;}
function checkSummary(s,outcome){
 ok(exact(s,resultFields)&&s.status==='closed'&&s.outcome===outcome&&['wins','narrativePoints','victoryPoints'].includes(s.mode),'Riepilogo capitolo non valido');
 ok(['official','administrative','excluded','settled','required','extraAttempts'].every(k=>int(s[k],0,45))&&s.required>=1&&s.settled===s.required&&s.official+s.administrative+s.excluded===s.settled&&s.extraAttempts<=5,'Conteggi capitolo incoerenti');
 ok(exact(s.totals,['good','evil'])&&Number.isSafeInteger(s.totals.good)&&Number.isSafeInteger(s.totals.evil),'Totali capitolo non validi');
}
export function checkNarrativeHistory(source,events){
 const p=remoteProject(source);
 ok(Array.isArray(events)&&events.length<p.nodes.length,'Cronaca non valida');
 const seen=new Set();let revision=0,projectRevision=0,closedAt=0;
 for(const e of events){
  ok(exact(e,eventFields)&&id(e.archiveId)&&!seen.has(e.archiveId)&&int(e.projectRevision,Math.max(1,projectRevision),p.revision)&&int(e.closedRevision,revision+1,2147483647)&&int(e.closedAt,closedAt,Number.MAX_SAFE_INTEGER),'Cronaca fuori sequenza');
  checkSummary(e.summary,e.outcome);const n=p.nodes.find(x=>x.id===e.from);
  ok(n?.type==='encounter'&&e.summary.mode===n.aggregation.mode&&e.summary.required===n.battles+e.summary.extraAttempts&&e.summary.extraAttempts<=(n.tie.mode==='extraBattle'?n.tie.maxExtra:0),'Riepilogo non corrispondente al nodo');
  seen.add(e.archiveId);revision=e.closedRevision;projectRevision=e.projectRevision;closedAt=e.closedAt;
 }
 const reached=checkedPath(p,chapterHistory(events));
 return {project:p,reached,current:p.nodes.find(n=>n.id===reached.at(-1)),events:copy(events)};
}
function pendingFrom(s,archiveId){
 const pending=[];
 for(let i=0;i<s.battles.length;i++){
  const m=s.battles[i];if(!m?.result||settledException(s,i))continue;
  const b=battleBinding(s,i);
  for(const side of battleSides)if(!m.receipts[side])pending.push({archiveId,nodeId:b.nodeId,number:b.number,reservationId:b.reservationId,matchId:b.matchId,side,uid:b[side].uid,snapshotId:b[side].snapshotId,revision:b[side].revision});
 }
 // A player can have one pending official postbattle, never two locks.
 ok(new Set(pending.map(x=>x.uid)).size===pending.length,'Lock storico concorrente');
 return pending;
}
export async function prepareNarrativeTransition(raw,events=[]){
 // Verify all frozen data first. Existing schema 2/3 are intentionally
 // rejected here; upgrade through the trusted N4D adapter before using N5.
 ok(typeof raw==='string'&&raw.length<=MAX&&new TextEncoder().encode(raw).length<=MAX,'Archivio capitolo troppo grande');
 const initial=JSON.parse(raw);
 ok(initial?.schema===4,'Schema risoluzione richiesto');
 const prior=checkNarrativeHistory(initial.membership.project,events),s=parseNarrativeChapter(raw,chapterHistory(events));
 ok(s.plan.nodeId===prior.current.id&&s.revision>(events.at(-1)?.closedRevision??0),'Capitolo superato');
 const r=narrativeNodeResolution(s);
 ok(r.status==='closed'&&r.outcome!==null,'Capitolo non concluso');
 const closedAt=Math.max(0,...s.battles.map(b=>b?.result?.at??0),...s.resolution.exceptions.map(e=>e.at),s.resolution.decision?.at??0);
 ok(closedAt>=(events.at(-1)?.closedAt??0),'Data chiusura incoerente');
 const archiveRaw=serializeNarrativeChapter(s,chapterHistory(events)),archiveId=await narrativeChapterId(archiveRaw);
 const event={from:s.plan.nodeId,outcome:r.outcome,to:r.next,projectRevision:s.plan.projectRevision,closedRevision:s.revision,closedAt,archiveId,summary:summaryOf(r)};
 const checked=checkNarrativeHistory(s.membership.project,[...events,event]),next=checked.current;
 const nextPlan=next.type==='encounter'?checkFixturePlan(checked.project,{campaignId:s.membership.id,nodeId:next.id,projectRevision:checked.project.revision,revision:1,slots:Array.from({length:next.battles},(_,i)=>({number:i+1,pair:null}))}):null;
 const pending=pendingFrom(s,archiveId);
 return {archiveId,archiveRaw,event:copy(event),pending,nextPlan,finale:next.type==='finale'?{id:next.id,winner:next.winner}:null};
}
// Authenticated repositories should obtain archiveId from the parent, never
// a free-form client key. Recompute the exact branch and summary from evidence.
export async function verifyNarrativeArchive({raw,events,event,campaignId}){
 const result=await prepareNarrativeTransition(raw,events);
 ok(id(campaignId)&&JSON.parse(result.archiveRaw).membership.id===campaignId&&same(result.event,event)&&await narrativeChapterId(raw)===event.archiveId,'Archivio capitolo non corrispondente');
 return result;
}
// One immutable put, separate from the authoritative parent CAS. Lost
// acknowledgements are reconciled; no overwrite of a colliding record.
export async function stageNarrativeArchive({db,transition,assertOpen}){
 ok(typeof db?.get==='function'&&typeof db?.put==='function'&&typeof assertOpen==='function','Archivio non disponibile');
 const {archiveId,archiveRaw}=transition;
 ok(id(archiveId)&&await narrativeChapterId(archiveRaw)===archiveId,'Identità archivio non valida');
 await assertOpen();const row=await db.get(archiveId);
 ok(rec(row)&&typeof row.etag==='string','Archivio non disponibile');
 if(row.raw===archiveRaw)return archiveId;
 ok(row.raw===null,'Collisione archivio immutabile');await assertOpen();
 try{await db.put(archiveId,archiveRaw,row.etag)}catch(e){if((await db.get(archiveId)).raw!==archiveRaw)throw e}
 return archiveId;
}
// Projection contains only the reached path / actual outcomes, never raw
// archive IDs, frozen rosters, invite hashes, pending identity or future nodes.
export function narrativeJourneyView(context,source,events){
 authorize(context);const {project,current,events:history}=checkNarrativeHistory(source,events),view=projectView(context,project,chapterHistory(history));
 const chronicle=history.map(e=>({from:e.from,to:e.to,outcome:e.outcome,closedAt:e.closedAt,projectRevision:e.projectRevision,summary:copy(e.summary),text:project.nodes.find(n=>n.id===e.from).outcomes[e.outcome]}));
 return {view,chronicle,finale:current.type==='finale'?{id:current.id,winner:current.winner}:null};
}
export function reviseNarrativeJourney(context,before,after,events){
 const old=checkNarrativeHistory(before,events);
 ok(old.current.type==='encounter','Finale raggiunto: nessuna modifica');
 const revised=reviseProject(context,old.project,after,chapterHistory(events));
 checkNarrativeHistory(revised,events);return revised;
}
