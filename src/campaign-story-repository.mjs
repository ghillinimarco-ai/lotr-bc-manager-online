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
const MAX=320*1024,INDEX_MAX=32,PAGE_SIZE=5;
const encode=v=>{const s=JSON.stringify(v);ok(new TextEncoder().encode(s).length<=MAX,'Archivio troppo grande');return s};
const decode=s=>{ok(typeof s==='string'&&s.length<=MAX&&new TextEncoder().encode(s).length<=MAX,'Archivio non valido');return JSON.parse(s)};
const sha=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),n=>n.toString(16).padStart(2,'0')).join('');
const key=async(...parts)=>(await sha(JSON.stringify(parts))).slice(0,32);
function member(s,uid){const m=s.members.find(x=>x.uid===uid);ok(m?.state==='active','Campagna non disponibile');return m}
function player(s,uid){const m=member(s,uid);ok(m.kind==='player','Giocatore richiesto');return m}
function indexRecord(raw,uid){
 if(raw===null)return {schema:1,kind:'narrative-index',uid,ids:[]};
 const v=decode(raw);ok(exact(v,['schema','kind','uid','ids'])&&v.schema===1&&v.kind==='narrative-index'&&v.uid===uid&&Array.isArray(v.ids)&&v.ids.length<=INDEX_MAX&&v.ids.every(i=>valid(i,ID))&&new Set(v.ids).size===v.ids.length,'Indice non valido');return v;
}
export async function candidateRecord(raw,id){
 const v=decode(raw);
 ok(exact(v,['schema','kind','campaignId','uid','revision','origin','previous','roster'])&&v.schema===1&&v.kind==='narrative-roster-candidate'&&valid(v.campaignId,ID)&&valid(v.uid,UID)&&int(v.revision,1,2147483647)&&['new','existing'].includes(v.origin)&&(v.revision===1?v.previous===null:valid(v.previous,ID)),'Copia non valida');
 const snap=company.snapshot(v.roster);
 ok(exact(v.roster,['name','data'])&&JSON.stringify({name:snap.name,data:snap.data})===JSON.stringify(v.roster),'Copia non canonica');
 sideForFaction(snap.data.bc);ok(await key('narrative-roster-v1',raw)===id,'Integrità copia non verificata');
 return v;
}
export function createNarrativeRepository({db,assertOpen,clock=()=>Date.now(),validateInitial=null,readClosed=null,activeSupport=null}){
 ok(typeof db?.get==='function'&&typeof db?.put==='function'&&typeof assertOpen==='function','Adapter non valido');
 async function verified(actor){const uid=uidOf(actor);await assertOpen(actor);return uid}
 async function get(id){ok(valid(id,ID),'ID non valido');const r=await db.get(id);ok(record(r)&&typeof r.etag==='string'&&(r.raw===null||typeof r.raw==='string'),'Archivio non disponibile');return r}
 function unpack(raw,id){
  ok(raw!==null,'Campagna non disponibile');
  let active=null,s;const schema=activeSupport?decode(raw).schema:null;
  if(activeSupport&&([2,3,4].includes(schema)||activeSupport.supportsSchema?.(schema))){active=activeSupport.parse(raw);s=activeSupport.membership(active)}else s=M.parseNarrativeMembership(raw);
  ok(s.id===id,'Campagna non disponibile');return {s,active};
 }
 async function state(id){const r=await get(id);return {...unpack(r.raw,id),etag:r.etag}}
 function view(s,actor,active=null){return active?activeSupport.view(active,actor):M.narrativeMembershipView(s,actor)}
 function guardUninvolved(active,uid){ok(!active||!activeSupport.involved(active,uid),'Compagnia coinvolta in un incontro: risolvi prima la proposta o prenotazione')}
 async function saveMembership(id,next,etag,actor,active){
  const updated=active?activeSupport.replaceMembership(active,next):null;
  await write(id,updated?activeSupport.serialize(updated):M.serializeNarrativeMembership(next),etag,actor);return updated;
 }
 async function write(id,raw,etag,actor){await verified(actor);await db.put(id,raw,etag)}
 // Index is discovery, NEVER authorization. Write before membership CAS so
 // a successful membership cannot become undiscoverable after a timeout.
 // A failed operation may leave a harmless unresolved index entry.
 async function addIndex(uid,id,actor){
  const k=await key('narrative-index-v1',uid);
  for(let n=0;n<4;n++){
   const r=await get(k),v=indexRecord(r.raw,uid);if(v.ids.includes(id))return;
   ok(v.ids.length<INDEX_MAX,'Limite temporaneo indice isolato raggiunto');v.ids.push(id);
   try{await write(k,encode(v),r.etag,actor);return}catch(e){if(e?.status!==409)throw e}
  }
  throw Error('Indice aggiornato: riprova');
 }
 async function create(actor,requestId,config,project){
  const uid=await verified(actor);ok(valid(requestId,ID),'Richiesta non valida');
  const id=await key('narrative-campaign-v1',uid,requestId),r=await get(id);
  if(r.raw!==null){const {s,active}=unpack(r.raw,id);ok(s.members[0]?.uid===uid,'Campagna non disponibile');member(s,uid);await addIndex(uid,id,actor);return view(s,actor,active)}
  const s=M.createNarrativeMembership(id,actor,config,project);
  await addIndex(uid,id,actor);await write(id,M.serializeNarrativeMembership(s),r.etag,actor);
  return M.narrativeMembershipView(s,actor);
 }
 async function read(actor,id){const uid=await verified(actor),{s,active}=await state(id);member(s,uid);await verified(actor);return view(s,actor,active)}
 async function list(actor,offset=0){
  const uid=await verified(actor);ok(int(offset,0,MAX),'Pagina non valida');
  const r=await get(await key('narrative-index-v1',uid)),v=indexRecord(r.raw,uid),items=[];
  // Bound requests per page. Missing entries from failed CAS are skipped.
  for(const id of v.ids.slice(offset,offset+PAGE_SIZE)){
   const r=await get(id);if(r.raw===null)continue;
   const {s,active}=unpack(r.raw,id);
   if(!s.members.some(m=>m.uid===uid&&m.state==='active'))continue;
   const dto=view(s,actor,active);
   items.push({id,title:s.project.title,mode:'narrative',status:dto.status,role:dto.role,revision:s.revision});
  }
  await verified(actor);return {items,next:offset+PAGE_SIZE<v.ids.length?offset+PAGE_SIZE:null};
 }
 async function issue(actor,id,revision,cap){await verified(actor);const {s,etag,active}=await state(id);ok(!active||s.settings.lateJoin&&activeSupport.allowEnrollment?.(active)!==false,'Ingressi tardivi non consentiti');const next=M.issueNarrativeInvite(s,revision,actor,cap,clock());const updated=await saveMembership(id,next,etag,actor,active);return view(next,actor,updated)}
 async function join(actor,id,revision,hash){
  const uid=await verified(actor),{s,etag,active}=await state(id);
  const old=s.members.find(m=>m.uid===uid);
  if(old?.state==='active'){await addIndex(uid,id,actor);return view(s,actor,active)}
  ok(!active||s.settings.lateJoin&&activeSupport.allowEnrollment?.(active)!==false,'Ingressi tardivi non consentiti');
  const next=M.joinNarrativeMembership(s,revision===null?s.revision:revision,actor,hash,clock());
  await addIndex(uid,id,actor);const updated=await saveMembership(id,next,etag,actor,active);
  return view(next,actor,updated);
 }
 async function stage(actor,id,revision,army,origin){
  const uid=await verified(actor),{s,etag,active}=await state(id),m=player(s,uid);
  ok(s.revision===revision&&['new','existing'].includes(origin)&&(s.settings.companies==='both'||s.settings.companies===origin),'Revisione o origine non consentita');
  ok((!active||activeSupport.allowEnrollment?.(active)!==false)&&(!m.company||s.settings.replacementAllowed),'Sostituzione non consentita');guardUninvolved(active,uid);
  ok(!s.proposals.some(p=>p.uid===uid),'Esiste già una proposta in attesa');
  const snap=company.snapshot(army),side=sideForFaction(snap.data.bc);
  ok(!m.company||m.company.side===side,'Schieramento fisso');
  const candidate={schema:1,kind:'narrative-roster-candidate',campaignId:id,uid,revision:(m.company?.revision||0)+1,origin,previous:m.company?.snapshotId??null,roster:{name:snap.name,data:snap.data}};
  const raw=encode(candidate),snapshotId=await key('narrative-roster-v1',raw),r=await get(snapshotId);
  await candidateRecord(raw,snapshotId);
  const automatic=origin==='new'&&!m.company&&(!s.settings.companyApproval||uid===s.owner);
  if(automatic)ok(typeof validateInitial==='function'&&await validateInitial({actor,campaignId:id,origin,roster:JSON.parse(JSON.stringify(candidate.roster))})===true,'Validazione automatica non disponibile');
  const next=M.submitNarrativeProposal(s,revision,actor,evidence(candidate,snapshotId),automatic,clock());
  if(r.raw===null)await write(snapshotId,raw,r.etag,actor);else ok(r.raw===raw,'Conflitto identificativo copia');
  await saveMembership(id,next,etag,actor,active);
  return {snapshotId,revision:candidate.revision,faction:snap.data.bc,side,campaignRevision:next.revision,status:automatic?'approved':'pending'};
 }
 function evidence(v,snapshotId){return {campaignId:v.campaignId,uid:v.uid,revision:v.revision,origin:v.origin,previous:v.previous,roster:v.roster,snapshotId}}
 async function review(actor,id,revision,snapshotId,decision,reason=''){
  const uid=await verified(actor),{s,etag,active}=await state(id);
  ok(M.canReviewNarrativeProposal(s,actor,snapshotId),'Approvazione amministrativa richiesta');
  const p=s.proposals.find(x=>x.snapshotId===snapshotId);
  ok(p&&p.uid!==uid,'Proposta non disponibile o auto-approvazione');
  const r=await get(snapshotId),v=await candidateRecord(r.raw,snapshotId);
  ok(v.campaignId===id&&v.uid===p.uid,'Copia non disponibile');
  if(decision==='approved'){ok(!active||activeSupport.allowEnrollment?.(active)!==false,'Iscrizione non disponibile');guardUninvolved(active,p.uid)}
  if(decision==='approved'&&readClosed)ok(await readClosed(p.uid)===false,'Account chiuso o non verificato');
  const next=M.decideNarrativeProposal(s,revision,actor,evidence(v,snapshotId),decision,reason,clock());
  const updated=await saveMembership(id,next,etag,actor,active);
  return view(next,actor,updated);
 }
 async function approve(actor,id,revision,snapshotId){return review(actor,id,revision,snapshotId,'approved')}
 async function withdraw(actor,id,revision,snapshotId){
  await verified(actor);const {s,etag,active}=await state(id);
  const next=M.withdrawNarrativeProposal(s,revision,actor,snapshotId,clock());const updated=await saveMembership(id,next,etag,actor,active);return view(next,actor,updated);
 }
 async function setAdmin(actor,id,revision,target,enabled){
  await verified(actor);const {s,etag,active}=await state(id);
  if(enabled&&readClosed){ok(member(s,actor.uid).admin&&s.owner===actor.uid&&s.members.some(x=>x.uid===target&&x.state==='active'),'Ruolo non modificabile');ok(await readClosed(target)===false,'Account chiuso o non verificato')}
  const next=M.setNarrativeAdmin(s,revision,actor,target,enabled,clock());const updated=await saveMembership(id,next,etag,actor,active);return view(next,actor,updated);
 }
 async function pendingRoster(actor,id,snapshotId){
  const uid=await verified(actor),{s}=await state(id),m=member(s,uid);
  const p=s.proposals.find(x=>x.snapshotId===snapshotId);
  ok(p&&(m.admin||p.uid===uid||M.canReviewNarrativeProposal(s,actor,snapshotId)),'Proposta non disponibile');
  const r=await get(snapshotId),v=await candidateRecord(r.raw,snapshotId);
  ok(v.campaignId===id&&v.uid===p.uid&&v.revision===p.revision,'Proposta non verificata');
  const latest=await state(id),current=member(latest.s,uid);
  ok(latest.s.proposals.some(x=>x.snapshotId===snapshotId&&x.uid===p.uid)&&(current.admin||p.uid===uid||M.canReviewNarrativeProposal(latest.s,actor,snapshotId)),'Proposta aggiornata');
  await verified(actor);return {snapshotId,origin:v.origin,roster:v.roster};
 }
 async function revokeInvite(actor,id,revision,hash){await verified(actor);const {s,etag,active}=await state(id);const next=M.revokeNarrativeInvite(s,revision,actor,hash);const updated=await saveMembership(id,next,etag,actor,active);return view(next,actor,updated)}
 async function reviseProject(actor,id,revision,project){await verified(actor);const {s,etag,active}=await state(id);ok(!active,'Revisione del progetto attivo non ancora disponibile');const next=M.reviseNarrativeMembershipProject(s,revision,actor,project);const updated=await saveMembership(id,next,etag,actor,active);return view(next,actor,updated)}

 async function delegateReview(actor,id,revision,snapshotId,target){
  await verified(actor);const {s,etag,active}=await state(id);
  const next=M.delegateNarrativeReview(s,revision,actor,snapshotId,target,clock());
  if(readClosed)ok(await readClosed(target)===false,'Account chiuso o non verificato');
  const updated=await saveMembership(id,next,etag,actor,active);return view(next,actor,updated);
 }
 async function revokeReview(actor,id,revision,snapshotId){
  await verified(actor);const {s,etag,active}=await state(id);
  const next=M.revokeNarrativeReview(s,revision,actor,snapshotId,clock());
  const updated=await saveMembership(id,next,etag,actor,active);return view(next,actor,updated);
 }
 async function leave(actor,id,revision,target,reason=''){
  const uid=await verified(actor),{s,etag,active}=await state(id);
  const next=M.leaveNarrativeMembership(s,revision,actor,target,reason,clock());guardUninvolved(active,target);
  const updated=await saveMembership(id,next,etag,actor,active);
  return uid===target?{left:true,id,revision:next.revision}:view(next,actor,updated);
 }
 async function closedMember(actor,id,revision,target){
  const uid=await verified(actor),{s,etag,active}=await state(id);
  ok(member(s,uid).admin&&s.revision===revision&&target!==s.owner&&target!==uid&&member(s,target),'Operazione non consentita');
  ok(typeof readClosed==='function'&&await readClosed(target)===true,'Chiusura account non verificata');
  guardUninvolved(active,target);const next=M.closeNarrativeMember(s,revision,actor,target,true,clock());
  const updated=await saveMembership(id,next,etag,actor,active);return view(next,actor,updated);
 }
 async function offerOwnership(actor,id,revision,target,reason){
  const uid=await verified(actor),{s,etag,active}=await state(id);
  const next=M.offerNarrativeOwnership(s,revision,actor,target,reason,clock());
  if(readClosed)ok(await readClosed(target)===false,'Account chiuso o non verificato');
  const updated=await saveMembership(id,next,etag,actor,active);return view(next,actor,updated);
 }
 async function revokeOwnership(actor,id,revision){
  await verified(actor);const {s,etag,active}=await state(id);
  const next=M.revokeNarrativeOwnership(s,revision,actor,clock());
  const updated=await saveMembership(id,next,etag,actor,active);return view(next,actor,updated);
 }
 async function acceptOwnership(actor,id,revision){
  await verified(actor);const {s,etag,active}=await state(id);
  const next=M.acceptNarrativeOwnership(s,revision,actor,clock());
  // The target has a newly verified token; a closed founder must use recovery.
  if(readClosed)ok(await readClosed(s.owner)===false,'Fondatore chiuso: usa recupero');
  const updated=await saveMembership(id,next,etag,actor,active);return view(next,actor,updated);
 }
 async function recoverOwnership(actor,id,revision,reason){
  const uid=await verified(actor),{s,etag,active}=await state(id);
  ok(member(s,uid).admin&&uid!==s.owner&&s.revision===revision,'Operazione non consentita');
  ok(typeof readClosed==='function'&&await readClosed(s.owner)===true,'Chiusura fondatore non verificata');
  guardUninvolved(active,s.owner);const next=M.recoverNarrativeOwnership(s,revision,actor,true,reason,clock());
  const updated=await saveMembership(id,next,etag,actor,active);return view(next,actor,updated);
 }
 async function ownRoster(actor,id){
  const uid=await verified(actor),{s}=await state(id),m=player(s,uid);
  ok(m.company,'Compagnia non approvata');
  const r=await get(m.company.snapshotId),v=await candidateRecord(r.raw,m.company.snapshotId);
  ok(v.campaignId===id&&v.uid===uid&&v.revision===m.company.revision&&v.roster.data.bc===m.company.faction&&sideForFaction(v.roster.data.bc)===m.company.side,'Copia non verificata');
  const latest=await state(id);ok(player(latest.s,uid).company?.snapshotId===m.company.snapshotId,'Compagnia aggiornata');
  await verified(actor);return {revision:v.revision,side:m.company.side,roster:v.roster};
 }
 return Object.freeze({create,read,list,issue,join,stage,approve,review,withdraw,setAdmin,pendingRoster,revokeInvite,reviseProject,ownRoster,leave,closedMember,offerOwnership,revokeOwnership,acceptOwnership,recoverOwnership,delegateReview,revokeReview});
}
