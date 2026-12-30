/* N3C2A — private narrative repository. All actors are server-verified,
 * and db is the existing service-only get/put ETag adapter. No endpoint.
 * Immutable roster candidates and write-ahead per-account discovery index
 * share the private string namespace, without expanding database rules. */
import * as M from './campaign-story-membership.mjs';
import company from '../www/js/campaign-company.js';
import {sideForFaction} from './campaign-story-domain.mjs';
const ID=/^[a-f0-9]{32}$/,UID=/^[A-Za-z0-9_-]{1,128}$/;
const ok=(v,m='Operazione non consentita')=>{if(!v)throw Error(m)};
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const exact=(v,ks)=>record(v)&&Object.keys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k));
const valid=(v,re)=>typeof v==='string'&&re.test(v)&&!['__proto__','constructor','prototype'].includes(v);
const uidOf=a=>{ok(record(a)&&valid(a.uid,UID)&&a.verified===true&&a.allowlisted===true&&a.accountClosed===false,'Account non autorizzato');return a.uid};
const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const MAX=320*1024;
const encode=v=>{const s=JSON.stringify(v);ok(new TextEncoder().encode(s).length<=MAX,'Archivio troppo grande');return s};
const decode=s=>{ok(typeof s==='string'&&s.length<=MAX&&new TextEncoder().encode(s).length<=MAX,'Archivio non valido');return JSON.parse(s)};
const sha=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),n=>n.toString(16).padStart(2,'0')).join('');
const key=async(...parts)=>(await sha(JSON.stringify(parts))).slice(0,32);
function member(s,uid){const m=s.members.find(x=>x.uid===uid);ok(m?.state==='active','Campagna non disponibile');return m}
function player(s,uid){const m=member(s,uid);ok(m.kind==='player','Giocatore richiesto');return m}
function indexRecord(raw,uid){
 if(raw===null)return {schema:1,kind:'narrative-index',uid,ids:[]};
 const v=decode(raw);ok(exact(v,['schema','kind','uid','ids'])&&v.schema===1&&v.kind==='narrative-index'&&v.uid===uid&&Array.isArray(v.ids)&&v.ids.every(i=>valid(i,ID))&&new Set(v.ids).size===v.ids.length,'Indice non valido');return v;
}
async function candidateRecord(raw,id){
 const v=decode(raw);
 ok(exact(v,['schema','kind','campaignId','uid','revision','origin','previous','roster'])&&v.schema===1&&v.kind==='narrative-roster-candidate'&&valid(v.campaignId,ID)&&valid(v.uid,UID)&&int(v.revision,1,2147483647)&&['new','existing'].includes(v.origin)&&(v.revision===1?v.previous===null:valid(v.previous,ID)),'Copia non valida');
 const snap=company.snapshot(v.roster);
 ok(exact(v.roster,['name','data'])&&JSON.stringify({name:snap.name,data:snap.data})===JSON.stringify(v.roster),'Copia non canonica');
 sideForFaction(snap.data.bc);ok(await key('narrative-roster-v1',raw)===id,'Integrità copia non verificata');
 return v;
}
export function createNarrativeRepository({db,assertOpen,clock=()=>Date.now()}){
 ok(typeof db?.get==='function'&&typeof db?.put==='function'&&typeof assertOpen==='function','Adapter non valido');
 async function verified(actor){const uid=uidOf(actor);await assertOpen(actor);return uid}
 async function get(id){ok(valid(id,ID),'ID non valido');const r=await db.get(id);ok(record(r)&&typeof r.etag==='string'&&(r.raw===null||typeof r.raw==='string'),'Archivio non disponibile');return r}
 async function state(id){const r=await get(id);ok(r.raw!==null,'Campagna non disponibile');const s=M.parseNarrativeMembership(r.raw);ok(s.id===id,'Campagna non disponibile');return {s,etag:r.etag}}
 async function write(id,raw,etag,actor){await verified(actor);await db.put(id,raw,etag)}
 // Index is discovery, NEVER authorization. Write before membership CAS so
 // a successful membership cannot become undiscoverable after a timeout.
 // A failed operation may leave a harmless unresolved index entry.
 async function addIndex(uid,id,actor){
  const k=await key('narrative-index-v1',uid);
  for(let n=0;n<4;n++){
   const r=await get(k),v=indexRecord(r.raw,uid);if(v.ids.includes(id))return;
   v.ids.push(id);
   try{await write(k,encode(v),r.etag,actor);return}catch(e){if(e?.status!==409)throw e}
  }
  throw Error('Indice aggiornato: riprova');
 }
 async function create(actor,requestId,config,project){
  const uid=await verified(actor);ok(valid(requestId,ID),'Richiesta non valida');
  const id=await key('narrative-campaign-v1',uid,requestId),r=await get(id);
  if(r.raw!==null){const s=M.parseNarrativeMembership(r.raw);ok(s.id===id&&s.owner===uid,'Campagna non disponibile');await addIndex(uid,id,actor);return M.narrativeMembershipView(s,actor)}
  const s=M.createNarrativeMembership(id,actor,config,project);
  await addIndex(uid,id,actor);await write(id,M.serializeNarrativeMembership(s),r.etag,actor);
  return M.narrativeMembershipView(s,actor);
 }
 async function read(actor,id){const uid=await verified(actor),{s}=await state(id);member(s,uid);await verified(actor);return M.narrativeMembershipView(s,actor)}
 async function list(actor,offset=0){
  const uid=await verified(actor);ok(int(offset,0,MAX),'Pagina non valida');
  const r=await get(await key('narrative-index-v1',uid)),v=indexRecord(r.raw,uid),items=[];
  // Bound requests per page. Missing entries from failed CAS are skipped.
  for(const id of v.ids.slice(offset,offset+20)){
   const r=await get(id);if(r.raw===null)continue;
   const s=M.parseNarrativeMembership(r.raw);ok(s.id===id,'Indice non valido');
   if(!s.members.some(m=>m.uid===uid&&m.state==='active'))continue;
   const view=M.narrativeMembershipView(s,actor);
   items.push({id,title:s.project.title,mode:'narrative',status:s.status,role:view.role,revision:s.revision});
  }
  await verified(actor);return {items,next:offset+20<v.ids.length?offset+20:null};
 }
 async function issue(actor,id,revision,cap){await verified(actor);const {s,etag}=await state(id);const next=M.issueNarrativeInvite(s,revision,actor,cap,clock());await write(id,M.serializeNarrativeMembership(next),etag,actor);return M.narrativeMembershipView(next,actor)}
 async function join(actor,id,revision,hash){
  const uid=await verified(actor),{s,etag}=await state(id);
  const old=s.members.find(m=>m.uid===uid);
  if(old?.state==='active'){await addIndex(uid,id,actor);return M.narrativeMembershipView(s,actor)}
  const next=M.joinNarrativeMembership(s,revision,actor,hash,clock());
  await addIndex(uid,id,actor);await write(id,M.serializeNarrativeMembership(next),etag,actor);
  return M.narrativeMembershipView(next,actor);
 }
 async function stage(actor,id,revision,army,origin){
  const uid=await verified(actor),{s}=await state(id),m=player(s,uid);
  ok(s.revision===revision&&['new','existing'].includes(origin)&&(s.settings.companies==='both'||s.settings.companies===origin),'Revisione o origine non consentita');
  ok(!m.company||s.settings.replacementAllowed,'Sostituzione non consentita');
  const snap=company.snapshot(army),side=sideForFaction(snap.data.bc);
  ok(!m.company||m.company.side===side,'Schieramento fisso');
  const candidate={schema:1,kind:'narrative-roster-candidate',campaignId:id,uid,revision:(m.company?.revision||0)+1,origin,previous:m.company?.snapshotId??null,roster:{name:snap.name,data:snap.data}};
  const raw=encode(candidate),snapshotId=await key('narrative-roster-v1',raw),r=await get(snapshotId);
  await candidateRecord(raw,snapshotId);
  if(r.raw===null)await write(snapshotId,raw,r.etag,actor);else ok(r.raw===raw,'Conflitto identificativo copia');
  return {snapshotId,revision:candidate.revision,faction:snap.data.bc,side};
 }
 // Candidate becomes authoritative only when a distinct administrator binds
 // its exact content-addressed ID in the CAS-protected campaign aggregate.
 // No self-approval, auto-approval or delegated approval in this gate.
 async function approve(actor,id,revision,snapshotId){
  const uid=await verified(actor),{s,etag}=await state(id);
  ok(member(s,uid).admin&&s.settings.companyApproval,'Approvazione amministrativa richiesta');
  const r=await get(snapshotId),v=await candidateRecord(r.raw,snapshotId);
  ok(v.campaignId===id&&v.uid!==uid,'Copia non disponibile o auto-approvazione');
  const m=player(s,v.uid);
  ok(v.previous===(m.company?.snapshotId??null),'Copia superata');
  const next=M.bindApprovedNarrativeRoster(s,revision,actor,{campaignId:id,uid:v.uid,state:'approved',revision:v.revision,origin:v.origin,roster:v.roster,snapshotId});
  await write(id,M.serializeNarrativeMembership(next),etag,actor);
  return M.narrativeMembershipView(next,actor);
 }
 async function ownRoster(actor,id){
  const uid=await verified(actor),{s}=await state(id),m=player(s,uid);
  ok(m.company,'Compagnia non approvata');
  const r=await get(m.company.snapshotId),v=await candidateRecord(r.raw,m.company.snapshotId);
  ok(v.campaignId===id&&v.uid===uid&&v.revision===m.company.revision&&v.roster.data.bc===m.company.faction&&sideForFaction(v.roster.data.bc)===m.company.side,'Copia non verificata');
  const latest=await state(id);ok(player(latest.s,uid).company?.snapshotId===m.company.snapshotId,'Compagnia aggiornata');
  await verified(actor);return {revision:v.revision,side:m.company.side,roster:v.roster};
 }
 return Object.freeze({create,read,list,issue,join,stage,approve,ownRoster});
}
