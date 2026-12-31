/* N3A: server-side domain boundary for the future narrative service.
 * Context, approved roster and history MUST be loaded by the authenticated
 * Worker from authoritative storage; never accept them from request JSON.
 * This module does not activate a campaign or expose a network endpoint. */
import N from '../www/js/campaign-narrative.js';
import sides from './campaign-story-sides.mjs';
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const exact=(v,ks)=>record(v)&&Object.keys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k));
const assert=(ok,message)=>{if(!ok)throw Error(message)};
const clone=v=>JSON.parse(JSON.stringify(v));
const ID=/^[A-Za-z0-9_-]{1,128}$/;
export function sideForFaction(id){
 assert(typeof id==='string'&&Object.hasOwn(sides,id),'Fazione non riconosciuta');
 return sides[id];
}
export function authorize(ctx,admin=false){
 assert(record(ctx)&&typeof ctx.uid==='string'&&ID.test(ctx.uid)&&ctx.verified===true&&ctx.allowlisted===true&&ctx.accountClosed===false,'Account non autorizzato');
 const m=ctx.member;
 assert(record(m)&&m.state==='active'&&['player','observer','organizer'].includes(m.kind),'Partecipante non attivo');
 if(admin)assert(m.admin===true,'Amministratore richiesto');
 return m;
}
export function fixedSide(ctx,approvedRoster,previous=null){
 const m=authorize(ctx);assert(m.kind==='player'&&record(approvedRoster)&&approvedRoster.state==='approved'&&record(approvedRoster.roster)&&record(approvedRoster.roster.data),'Compagnia approvata richiesta');
 const side=sideForFaction(approvedRoster.roster.data.bc);
 assert(previous===null||previous==='good'||previous==='evil','Schieramento storico non valido');
 assert(previous===null||side===previous,'Schieramento fisso: sostituzione non consentita');
 return side;
}
export function officialOpponents(a,b){
 assert(a?.context?.uid!==b?.context?.uid,'Giocatori distinti richiesti');
 assert(['good','evil'].includes(a?.side)&&['good','evil'].includes(b?.side),'Schieramento non assegnato');
 const first=fixedSide(a.context,a.approved,a.side),second=fixedSide(b.context,b.approved,b.side);
 assert(first!==second,'Incontri ufficiali soltanto Bene contro Male');
 return {first,second};
}
export function remoteProject(source){
 const p=N.normalize(source);
 // No personal image transfer in N3A. Never serialize image bytes or
 // silently promise that a locally stored digest is available to players.
 assert(!p.nodes.some(n=>n.image.kind==='local'),'Sostituire le immagini personali con immagini integrate prima della pubblicazione');
 return p;
}
export function checkedPath(p,history){
 assert(Array.isArray(history)&&history.length<p.nodes.length,'Storico narrativo non valido');
 const map=new Map(p.nodes.map(n=>[n.id,n])),reached=[p.root];
 for(const h of history){
  assert(exact(h,['from','outcome','to'])&&h.from===reached.at(-1)&&['good','evil','draw'].includes(h.outcome),'Evento narrativo non valido');
  const n=map.get(h.from);
  assert(n?.type==='encounter'&&n.next[h.outcome]===h.to&&!reached.includes(h.to),'Transizione narrativa non valida');
  reached.push(h.to);
 }
 return reached;
}
export function projectView(context,source,history){
 const m=authorize(context),p=remoteProject(source),reached=checkedPath(p,history);
 if(m.admin===true||p.visibility==='full')return {project:p,history:clone(history),current:reached.at(-1),visibility:'full'};
 // Build a new DTO, not a redacted copy of a privileged DB object. Only
 // the selected edge and text of completed nodes can leave the service.
 const nodes=reached.map(id=>{
  const n=p.nodes.find(x=>x.id===id),h=history.find(x=>x.from===id);
  if(n.type==='finale')return clone(n);
  const {next,outcomes,...safe}=n;
  return {...safe,...(h?{next:{[h.outcome]:h.to},outcomes:{[h.outcome]:outcomes[h.outcome]}}:{})};
 });
 return {title:p.title,revision:p.revision,root:p.root,nodes,history:clone(history),current:reached.at(-1),visibility:'progressive'};
}
export function reviseProject(context,before,after,history){
 authorize(context,true);const old=remoteProject(before),next=remoteProject(after);
 return N.revise(old,next,checkedPath(old,history));
}
// RTDB removes null properties and empty arrays from structured objects.
// Store this bounded canonical envelope as a JSON string; all writes use
// the whole record, conditional on its ETag. No image bytes or accounts.
const MAX_STORY_BYTES=320*1024;
function checkedStory(value){
 assert(exact(value,['revision','project','history'])&&Number.isSafeInteger(value.revision)&&value.revision>=1&&value.revision<=2147483647,'Revisione archivio non valida');
 const project=remoteProject(value.project);checkedPath(project,value.history);
 return {revision:value.revision,project,history:clone(value.history)};
}
export function serializeStory(value){
 const raw=JSON.stringify(checkedStory(value));
 assert(new TextEncoder().encode(raw).length<=MAX_STORY_BYTES,'Archivio narrativo troppo grande');
 return raw;
}
export function parseStory(raw){
 assert(typeof raw==='string'&&raw.length<=MAX_STORY_BYTES&&new TextEncoder().encode(raw).length<=MAX_STORY_BYTES,'Archivio narrativo non valido');
 let decoded;try{decoded=JSON.parse(raw)}catch{throw Error('Archivio narrativo non valido')}
 return checkedStory(decoded);
}
