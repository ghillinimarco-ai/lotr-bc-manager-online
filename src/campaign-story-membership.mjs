/* N3C1: isolated server-side membership aggregate, not a network route.
 * All actors, invite hashes and approved roster evidence must come from
 * verified server adapters. The caller must commit with an ETag CAS.
 * No writes to ordinary campaigns, personal companies, or N3B probes. */
import {remoteProject,projectView,fixedSide,sideForFaction} from './campaign-story-domain.mjs';
import company from '../www/js/campaign-company.js';
const ID=/^[a-f0-9]{32}$/,UID=/^[A-Za-z0-9_-]{1,128}$/,HASH=/^[a-f0-9]{64}$/;
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const exact=(v,ks)=>record(v)&&Object.keys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k));
const assert=(ok,message)=>{if(!ok)throw Error(message)};
const clone=v=>JSON.parse(JSON.stringify(v));
const int=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const identifier=(v,re)=>typeof v==='string'&&re.test(v)&&!['__proto__','constructor','prototype'].includes(v);
const actorUid=a=>{
 assert(record(a)&&identifier(a.uid,UID)&&a.verified===true&&a.allowlisted===true&&a.accountClosed===false,'Account non autorizzato');
 return a.uid;
};
const nowValid=v=>int(v,0,Number.MAX_SAFE_INTEGER-30*86400000);
const configKeys=['limit','founderPlayer','spectators','lateJoin','companyApproval','companies','replacementAllowed'];
function settings(s){
 assert(exact(s,configKeys)&&int(s.limit,1,20)&&['founderPlayer','spectators','lateJoin','companyApproval','replacementAllowed'].every(k=>typeof s[k]==='boolean')&&['new','existing','both'].includes(s.companies),'Impostazioni narrative non valide');
 return clone(s);
}
function member(uid,kind,admin){return {uid,kind,admin,state:'active',company:null}}
function rosterRef(v){
 assert(exact(v,['revision','faction','side','snapshotId'])&&identifier(v.snapshotId,ID)&&int(v.revision,1,2147483647)&&sideForFaction(v.faction)===v.side,'Riferimento compagnia non valido');
 return clone(v);
}
function checked(s){
 assert(exact(s,['schema','mode','id','revision','status','owner','settings','members','invites','project','proposals','audit'])&&s.schema===1&&s.mode==='narrative'&&identifier(s.id,ID)&&int(s.revision,1,2147483647)&&s.status==='preparation'&&identifier(s.owner,UID),'Campagna narrativa non valida');
 const cfg=settings(s.settings),project=remoteProject(s.project);
 assert(Array.isArray(s.members)&&s.members.length>=1&&Array.isArray(s.invites)&&s.invites.length<=40,'Archivio iscrizioni non valido');
 const uids=new Set(),hashes=new Set();
 const members=s.members.map(m=>{
  assert(exact(m,['uid','kind','admin','state','company'])&&identifier(m.uid,UID)&&!uids.has(m.uid)&&['player','observer','organizer'].includes(m.kind)&&typeof m.admin==='boolean'&&['active','withdrawn','expelled','closed'].includes(m.state),'Partecipante non valido');
  uids.add(m.uid);
  assert((m.uid!==s.owner||m.admin&&m.state==='active')&&(!m.admin||m.state==='active'&&m.kind!=='observer')&&(m.kind==='organizer')===(m.uid===s.members[0]?.uid&&!cfg.founderPlayer)&&!(m.uid===s.members[0]?.uid&&cfg.founderPlayer&&m.kind!=='player'),'Ruolo non valido');
  assert(m.kind!=='observer'||cfg.spectators,'Osservatori non ammessi');
  assert(m.company===null||m.kind==='player','Compagnia non ammessa');
  return {...m,company:m.company===null?null:rosterRef(m.company)};
 });
 assert(members.some(m=>m.uid===s.owner)&&members.filter(m=>m.kind==='player'&&m.state==='active').length<=cfg.limit&&members.filter(m=>m.kind==='observer'&&m.state==='active').length<=20,'Limite partecipanti non valido');
 const invites=s.invites.map(i=>{
  assert(exact(i,['hash','kind','maxUses','uses','expires','enabled'])&&identifier(i.hash,HASH)&&!hashes.has(i.hash)&&['player','observer'].includes(i.kind)&&int(i.maxUses,1,20)&&int(i.uses,0,i.maxUses)&&int(i.expires,1,Number.MAX_SAFE_INTEGER)&&typeof i.enabled==='boolean'&&(i.kind!=='observer'||cfg.spectators),'Invito non valido');
  hashes.add(i.hash);return {...i};
 });
 assert(Array.isArray(s.proposals)&&Array.isArray(s.audit),'Archivio approvazioni non valido');
 const pending=new Set(),proposals=s.proposals.map(p=>{
  const m=members.find(x=>x.uid===p?.uid);
  assert(exact(p,['uid','snapshotId','previous','revision','side','faction','origin'])&&m?.state==='active'&&m.kind==='player'&&!pending.has(p.uid)&&identifier(p.snapshotId,ID)&&p.previous===(m.company?.snapshotId??null)&&p.revision===(m.company?.revision||0)+1&&sideForFaction(p.faction)===p.side&&(!m.company||m.company.side===p.side)&&['new','existing'].includes(p.origin),'Proposta non valida');
  pending.add(p.uid);return {...p};
 });
 let last=0;
 const audit=s.audit.map(e=>{
  assert(exact(e,['action','by','target','snapshotId','reason','revision','at'])&&['submitted','approved','rejected','withdrawn','autoApproved','adminGranted','adminRevoked','memberWithdrawn','memberExpelled','memberClosed','ownershipOffered','ownershipRevoked','ownershipTransferred','ownershipRecovered','reviewDelegated','reviewDelegateRevoked'].includes(e.action)&&uids.has(e.by)&&uids.has(e.target)&&(e.snapshotId===null||identifier(e.snapshotId,ID))&&typeof e.reason==='string'&&e.reason.length<=240&&int(e.revision,last+1,s.revision)&&nowValid(e.at),'Audit non valido');
  last=e.revision;return {...e};
 });
 return {...s,settings:cfg,members,invites,project,proposals,audit};
}
function active(s,uid,admin=false){
 const m=s.members.find(x=>x.uid===uid);
 assert(m?.state==='active'&&(!admin||m.admin),'Partecipante non autorizzato');
 return m;
}
function context(uid,m){return {uid,verified:true,allowlisted:true,accountClosed:false,member:{kind:m.kind,state:m.state,admin:m.admin}}}
function change(source,expected,actor,fn){
 const s=checked(source),uid=actorUid(actor);
 assert(int(expected,1,2147483646)&&s.revision===expected,'Campagna aggiornata: ricarica');
 fn(s,uid);s.revision++;
 return checked(s);
}
export function createNarrativeMembership(id,actor,config,source){
 const uid=actorUid(actor),cfg=settings(config),project=remoteProject(source);
 assert(project.revision===1,'Usa una nuova copia del progetto');
 return checked({schema:1,mode:'narrative',id,revision:1,status:'preparation',owner:uid,settings:cfg,members:[member(uid,cfg.founderPlayer?'player':'organizer',true)],invites:[],project,proposals:[],audit:[]});
}
// The hash is generated by a server adapter from a random secret; the raw
// invitation is never persisted or returned by membershipView.
export function issueNarrativeInvite(source,expected,actor,capability,now){
 return change(source,expected,actor,(s,uid)=>{
  active(s,uid,true);
  assert(nowValid(now)&&exact(capability,['hash','kind','maxUses','expires'])&&identifier(capability.hash,HASH)&&['player','observer'].includes(capability.kind)&&int(capability.maxUses,1,20)&&int(capability.expires,now+1,now+30*86400000)&&(!s.invites.some(i=>i.hash===capability.hash)),'Invito non valido');
  assert(capability.kind!=='observer'||s.settings.spectators,'Osservatori non ammessi');
  s.invites=s.invites.filter(i=>i.enabled&&i.expires>now&&i.uses<i.maxUses);
  assert(s.invites.length<40,'Troppi inviti attivi');
  s.invites.push({...capability,uses:0,enabled:true});
 });
}
export function revokeNarrativeInvite(source,expected,actor,hash){
 return change(source,expected,actor,(s,uid)=>{
  active(s,uid,true);const i=s.invites.find(v=>v.hash===hash);
  assert(i?.enabled,'Invito non disponibile');i.enabled=false;
 });
}
export function joinNarrativeMembership(source,expected,actor,hash,now){
 return change(source,expected,actor,(s,uid)=>{
  assert(nowValid(now)&&identifier(hash,HASH),'Invito non valido');
  const i=s.invites.find(v=>v.hash===hash);
  assert(i?.enabled&&i.expires>now&&i.uses<i.maxUses&&!s.members.some(m=>m.uid===uid),'Invito non disponibile');
  assert(s.members.filter(m=>m.kind===i.kind&&m.state==='active').length<(i.kind==='player'?s.settings.limit:20),'Limite partecipanti raggiunto');
  i.uses++;s.members.push(member(uid,i.kind,false));
 });
}
// Evidence is a private, approved, revisioned snapshot loaded from the
// *same narrative campaign's* authoritative store. It is not a request DTO.
// Initial approval fixes the side. Replacement requires an explicitly
// approved revision and must never change side. Snapshot mutation/storage,
// delegated approval, lock verification and historical archival belong to
// the later adapter, which is intentionally not exposed in N3C1.
function bindRoster(s,evidence){
  assert(exact(evidence,['campaignId','uid','state','revision','origin','roster','snapshotId'])&&evidence.campaignId===s.id&&identifier(evidence.snapshotId,ID)&&identifier(evidence.uid,UID)&&evidence.state==='approved'&&int(evidence.revision,1,2147483647)&&['new','existing'].includes(evidence.origin),'Copia approvata non disponibile');
  assert(s.settings.companies==='both'||s.settings.companies===evidence.origin,'Origine compagnia non ammessa');
  const target=active(s,evidence.uid);assert(target.kind==='player','Giocatore richiesto');
  const previous=target.company;
  assert(previous===null?evidence.revision===1:s.settings.replacementAllowed&&evidence.revision===previous.revision+1,'Revisione compagnia non consentita');
  const snapshot=company.snapshot(evidence.roster);
  const side=fixedSide(context(target.uid,target),{state:'approved',roster:snapshot},previous?.side??null);
  target.company={revision:evidence.revision,faction:snapshot.data.bc,side,snapshotId:evidence.snapshotId};
}
export function bindApprovedNarrativeRoster(source,expected,actor,evidence){
 return change(source,expected,actor,(s,uid)=>{active(s,uid,true);bindRoster(s,evidence)});
}
function event(s,action,by,target,snapshotId,reason,at){
 assert(nowValid(at),'Data non valida');
 s.audit.push({action,by,target,snapshotId,reason,revision:s.revision+1,at});
}
function proposal(evidence){
 const snap=company.snapshot(evidence.roster);
 return {uid:evidence.uid,snapshotId:evidence.snapshotId,previous:evidence.previous,revision:evidence.revision,side:sideForFaction(snap.data.bc),faction:snap.data.bc,origin:evidence.origin};
}
function binding(e){const {previous,...v}=e;return {...v,state:'approved'}}
export function setNarrativeAdmin(source,expected,actor,target,enabled,at){
 return change(source,expected,actor,(s,uid)=>{
  active(s,uid,true);assert(uid===s.owner&&target!==uid&&typeof enabled==='boolean','Riservato al fondatore');
  const m=active(s,target);assert(m.kind!=='observer'&&m.admin!==enabled,'Ruolo non modificabile');
  m.admin=enabled;event(s,enabled?'adminGranted':'adminRevoked',uid,target,null,'',at);
 });
}
// Evidence is the content-addressed, privately stored candidate, not request JSON.
// Automatic approval is initial only, and the trusted adapter must have verified
// eligibility explicitly. Replacements always require a separate reviewer.
export function submitNarrativeProposal(source,expected,actor,evidence,automatic,at){
 return change(source,expected,actor,(s,uid)=>{
  const m=active(s,uid);assert(m.kind==='player'&&evidence.uid===uid&&evidence.campaignId===s.id&&evidence.previous===(m.company?.snapshotId??null),'Copia non disponibile');
  assert(!s.proposals.some(p=>p.uid===uid),'Esiste già una proposta in attesa');
  const p=proposal(evidence);
  // Validate all binding invariants on a disposable copy before recording intent.
  bindRoster(clone(s),binding(evidence));
  if(!m.company&&(!s.settings.companyApproval||uid===s.owner)&&evidence.origin==='new'){
   assert(automatic===true,'Validazione automatica non disponibile');
   bindRoster(s,binding(evidence));event(s,'autoApproved',uid,uid,p.snapshotId,'',at);
  }else{
   assert(automatic===false,'Approvazione distinta richiesta');
   s.proposals.push(p);event(s,'submitted',uid,uid,p.snapshotId,'',at);
  }
 });
}
// A point delegation is available only for replacement with a server-
 // generated new company. JSON imports ALWAYS require a real admin/founder.
function reviewDelegate(s,p){
 if(!p||p.origin!=='new'||p.previous===null)return null;
 for(let i=s.audit.length-1;i>=0;i--){
  const e=s.audit[i];
  if(['ownershipTransferred','ownershipRecovered'].includes(e.action))return null;
  if(e.snapshotId!==p.snapshotId)continue;
  if(['reviewDelegateRevoked','submitted','withdrawn','approved','rejected'].includes(e.action))return null;
  if(e.action==='reviewDelegated'){
   const m=s.members.find(x=>x.uid===e.target);
   return e.by===s.owner&&m?.state==='active'&&m.kind==='player'&&m.uid!==p.uid?m.uid:null;
  }
 }
 return null;
}
export function canReviewNarrativeProposal(source,actor,snapshotId){
 const s=checked(source),uid=actorUid(actor),m=active(s,uid),p=s.proposals.find(x=>x.snapshotId===snapshotId);
 return !!p&&p.uid!==uid&&(m.admin||reviewDelegate(s,p)===uid);
}
export function delegateNarrativeReview(source,expected,actor,snapshotId,target,at){
 return change(source,expected,actor,(s,uid)=>{
  active(s,uid,true);const p=s.proposals.find(x=>x.snapshotId===snapshotId),m=active(s,target);
  assert(uid===s.owner&&p?.origin==='new'&&p.previous!==null&&target!==uid&&target!==p.uid&&m.kind==='player'&&!m.admin&&!reviewDelegate(s,p),'Delega non consentita');
  event(s,'reviewDelegated',uid,target,snapshotId,'',at);
 });
}
export function revokeNarrativeReview(source,expected,actor,snapshotId,at){
 return change(source,expected,actor,(s,uid)=>{
  active(s,uid,true);const p=s.proposals.find(x=>x.snapshotId===snapshotId),delegate=reviewDelegate(s,p);
  assert(uid===s.owner&&delegate,'Delega non disponibile');
  event(s,'reviewDelegateRevoked',uid,delegate,snapshotId,'',at);
 });
}
export function decideNarrativeProposal(source,expected,actor,evidence,decision,reason,at){
 return change(source,expected,actor,(s,uid)=>{
  const m=active(s,uid);
  assert(evidence.campaignId===s.id&&uid!==evidence.uid&&['approved','rejected'].includes(decision),'Approvazione distinta richiesta');
  const p=s.proposals.find(p=>p.uid===evidence.uid);
  assert(m.admin||reviewDelegate(s,p)===uid,'Approvazione non autorizzata');
  assert(p&&JSON.stringify(p)===JSON.stringify(proposal(evidence)),'Proposta superata');
  const why=typeof reason==='string'?reason.trim():'';
  assert(why.length<=240&&!/[\u0000-\u001f\u007f]/.test(why)&&(decision!=='rejected'||why.length>0),'Motivazione richiesta o non valida');
  if(decision==='approved')bindRoster(s,binding(evidence));
  s.proposals=s.proposals.filter(x=>x.uid!==p.uid);
  event(s,decision,uid,p.uid,p.snapshotId,why,at);
 });
}
export function withdrawNarrativeProposal(source,expected,actor,snapshotId,at){
 return change(source,expected,actor,(s,uid)=>{
  active(s,uid);const p=s.proposals.find(x=>x.uid===uid&&x.snapshotId===snapshotId);
  assert(p,'Proposta non disponibile');s.proposals=s.proposals.filter(x=>x!==p);
  event(s,'withdrawn',uid,uid,p.snapshotId,'',at);
 });
}

function reasonText(reason,required=false){
 const why=typeof reason==='string'?reason.trim():'';
 assert(why.length<=240&&!/[\u0000-\u001f\u007f]/.test(why)&&(!required||why.length>0),'Motivazione richiesta o non valida');
 return why;
}
// The caller may only set 'closed' after authoritative terminal marker
// verification in the repository. No DTO can assert that marker itself.
function deactivate(s,target,state,by,reason,at){
 const pending=s.proposals.find(p=>p.uid===target.uid);
 s.proposals=s.proposals.filter(p=>p.uid!==target.uid);
 target.state=state;target.admin=false;
 event(s,state==='withdrawn'?'memberWithdrawn':state==='expelled'?'memberExpelled':'memberClosed',by,target.uid,pending?.snapshotId??target.company?.snapshotId??null,reason,at);
}
export function leaveNarrativeMembership(source,expected,actor,target,reason,at){
 return change(source,expected,actor,(s,uid)=>{
  const by=active(s,uid),m=active(s,target);
  assert(target!==s.owner,'Trasferisci prima la proprietà');
  if(uid===target)deactivate(s,m,'withdrawn',uid,reasonText(reason),at);
  else{
   assert(by.admin&&(!m.admin||uid===s.owner),'Espulsione non autorizzata');
   deactivate(s,m,'expelled',uid,reasonText(reason,true),at);
  }
 });
}
export function closeNarrativeMember(source,expected,actor,target,closedEvidence,at){
 return change(source,expected,actor,(s,uid)=>{
  active(s,uid,true);const m=active(s,target);
  assert(target!==s.owner&&target!==uid&&closedEvidence===true,'Chiusura account non verificata');
  deactivate(s,m,'closed',uid,'Account definitivamente chiuso',at);
 });
}
export function offerNarrativeOwnership(source,expected,actor,target,reason,at){
 return change(source,expected,actor,(s,uid)=>{
  active(s,uid,true);const m=active(s,target,true);
  assert(uid===s.owner&&target!==uid&&m.kind!=='observer','Trasferimento non autorizzato');
  event(s,'ownershipOffered',uid,target,null,reasonText(reason,true),at);
 });
}
// An offer is valid only on its exact revision, for at most 24 hours.
// Any concurrent mutation invalidates it, so revocation/re-grant cannot
// resurrect an old authorization.
function liveOffer(s,at){
 const e=s.audit.at(-1);
 return e?.action==='ownershipOffered'&&e.by===s.owner&&e.revision===s.revision&&nowValid(at)&&at>=e.at&&at-e.at<=86400000?e:null;
}
export function revokeNarrativeOwnership(source,expected,actor,at){
 return change(source,expected,actor,(s,uid)=>{
  active(s,uid,true);const offer=liveOffer(s,at);
  assert(uid===s.owner&&offer,'Nessuna offerta attiva');
  event(s,'ownershipRevoked',uid,offer.target,null,'',at);
 });
}
export function acceptNarrativeOwnership(source,expected,actor,at){
 return change(source,expected,actor,(s,uid)=>{
  active(s,uid,true);const offer=liveOffer(s,at);
  assert(offer&&offer.target===uid&&uid!==s.owner,'Trasferimento non disponibile');
  const former=s.owner;s.owner=uid;
  event(s,'ownershipTransferred',uid,former,null,offer.reason,at);
 });
}
export function recoverNarrativeOwnership(source,expected,actor,closedEvidence,reason,at){
 return change(source,expected,actor,(s,uid)=>{
  active(s,uid,true);const former=active(s,s.owner,true);
  assert(uid!==s.owner&&closedEvidence===true,'Chiusura fondatore non verificata');
  const why=reasonText(reason,true),pending=s.proposals.find(p=>p.uid===former.uid);
  s.proposals=s.proposals.filter(p=>p.uid!==former.uid);
  s.owner=uid;former.state='closed';former.admin=false;
  event(s,'ownershipRecovered',uid,former.uid,pending?.snapshotId??former.company?.snapshotId??null,why,at);
 });
}

export function reviseNarrativeMembershipProject(source,expected,actor,project){
 return change(source,expected,actor,(s,uid)=>{
  active(s,uid,true);const next=remoteProject(project);
  assert(next.revision===s.project.revision+1,'Revisione progetto non valida');s.project=next;
 });
}
export function narrativeMembershipView(source,actor){
 const s=checked(source),uid=actorUid(actor),m=active(s,uid);
 const activePlayers=s.members.filter(x=>x.state==='active'&&x.kind==='player');
 const ownProposal=s.proposals.find(p=>p.uid===uid)??null;
 const origins=m.kind==='player'&&!ownProposal&&(!m.company||s.settings.replacementAllowed)?['new','existing'].filter(x=>s.settings.companies==='both'||s.settings.companies===x):[];
 const lastDecision=s.audit.findLast(e=>e.target===uid&&['submitted','approved','autoApproved','rejected','withdrawn'].includes(e.action));
 const offer=s.audit.at(-1),ownershipOffer=offer?.action==='ownershipOffered'&&offer.revision===s.revision&&offer.by===s.owner?{target:offer.target,expires:offer.at+86400000}:null;
 // Only own enrollment capabilities and decision are visible to non-admins.
 // No roster, invitation hashes or additional third-party identifiers are exposed.
 return {id:s.id,mode:s.mode,revision:s.revision,status:s.status,role:m.admin?'admin':m.kind,isOwner:uid===s.owner,isPlayer:m.kind==='player',
  ownCompany:m.company?clone(m.company):null,
  counts:{players:activePlayers.length,good:activePlayers.filter(x=>x.company?.side==='good').length,evil:activePlayers.filter(x=>x.company?.side==='evil').length},
  ownProposal:clone(ownProposal),enrollment:{origins,side:m.company?.side??null,newRequiresReview:!!m.company||s.settings.companyApproval&&uid!==s.owner},
  ownDecision:lastDecision?{action:lastDecision.action,reason:lastDecision.reason,at:lastDecision.at}:null,
  ...(!m.admin?{delegatedProposals:clone(s.proposals.filter(p=>reviewDelegate(s,p)===uid))}:{}),
  ...(m.admin?{ownerUid:s.owner,ownershipOffer,settings:clone(s.settings),members:clone(s.members),proposals:clone(s.proposals),audit:clone(s.audit),delegations:s.proposals.flatMap(p=>{const target=reviewDelegate(s,p);return target?[{snapshotId:p.snapshotId,target}]:[]})}:{}),
  view:projectView(context(uid,m),s.project,[])};
}
// Gate for the future official fixture adapter; never starts a battle.
export function narrativePairSideGate(source,first,second){
 const s=checked(source);assert(first!==second,'Giocatori distinti richiesti');
 const a=active(s,first),b=active(s,second);
 assert(a.kind==='player'&&b.kind==='player'&&a.company&&b.company&&a.company.side!==b.company.side,'Incontri ufficiali soltanto Bene contro Male');
 return {first:a.company.side,second:b.company.side};
}
// Canonical envelope for the existing private, ETag-guarded namespace.
// This is only the bounded membership aggregate: complete roster payloads
// need a separate design, never truncate them to make them fit.
const MAX_BYTES=320*1024;
export function serializeNarrativeMembership(source){
 const raw=JSON.stringify(checked(source));
 assert(new TextEncoder().encode(raw).length<=MAX_BYTES,'Archivio iscrizioni troppo grande');
 return raw;
}
export function parseNarrativeMembership(raw){
 assert(typeof raw==='string'&&raw.length<=MAX_BYTES&&new TextEncoder().encode(raw).length<=MAX_BYTES,'Archivio iscrizioni non valido');
 let v;try{v=JSON.parse(raw)}catch{throw Error('Archivio iscrizioni non valido')}
 return checked(v);
}
