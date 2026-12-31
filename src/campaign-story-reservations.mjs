/* N4B1. Internal active campaign envelope, not yet reachable from HTTP/PWA.
 * One campaign key, one ETag, both roster locks derived from reservation state.
 * Schema 1 preparation stays byte-compatible. Schema 2 is intentionally refused
 * by the old preparation API; N4B2A provides an opt-in membership adapter.
 * No room, results, game progression, or privileged arbitrary DB access. */
import * as M from './campaign-story-membership.mjs';
import {remoteProject,projectView,checkedPath} from './campaign-story-domain.mjs';
import {openFixturePlan,checkFixturePlan,planFixturePair,eligibleFixturePairs} from './campaign-story-fixtures.mjs';
import {validateBattleMeta,battleEvidence,battleBinding} from './campaign-story-battle-state.mjs';
import {aggregateFixtureResults} from './campaign-story-fixtures.mjs';
import {resolveNarrativeNode,makeNarrativeException,makeNarrativeDecision} from './campaign-story-resolution.mjs';
import {candidateRecord} from './campaign-story-repository.mjs';
const MAX=320*1024,MAX_CANCELLATIONS=80,CANCEL_HEADROOM=4096,ID=/^[a-f0-9]{32}$/,UID=/^[A-Za-z0-9_-]{1,128}$/;
const ok=(v,m='Operazione non consentita')=>{if(!v)throw Error(m)};
const rec=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const exact=(v,k)=>rec(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const valid=(v,re)=>typeof v==='string'&&re.test(v)&&!['__proto__','constructor','prototype'].includes(v);
const int=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b;
const clone=v=>JSON.parse(JSON.stringify(v));
const time=v=>int(v,0,Number.MAX_SAFE_INTEGER);
const uidOf=a=>{ok(rec(a)&&valid(a.uid,UID)&&a.verified===true&&a.allowlisted===true&&a.accountClosed===false,'Account non autorizzato');return a.uid};
const sideKeys=['good','evil'];
function encode(v){const raw=JSON.stringify(v);ok(new TextEncoder().encode(raw).length<=MAX,'Archivio narrativo troppo grande');return raw}
function decode(raw){ok(typeof raw==='string'&&raw.length<=MAX&&new TextEncoder().encode(raw).length<=MAX,'Archivio non valido');return JSON.parse(raw)}
function member(s,uid,admin=false){const m=s.membership.members.find(x=>x.uid===uid);ok(m?.state==='active'&&(!admin||m.admin===true),'Partecipante non autorizzato');return m}
function sideOf(pair,uid){return sideKeys.find(k=>pair[k].uid===uid)??null}
function refOf(m){return {uid:m.uid,...m.company}}
function sameRef(a,b){return ['uid','side','faction','revision','snapshotId'].every(k=>a?.[k]===b?.[k]);}
function fixtureProject(s){return {...s.membership.project,revision:s.plan.projectRevision}}
function nodeOf(s){return s.membership.project.nodes.find(n=>n.id===s.plan.nodeId)}
function cleanReason(v,required=false){ok(typeof v==='string'&&v.trim().length<=240&&!/[\x00-\x1f\x7f]/.test(v)&&(!required||v.trim()),'Motivazione non valida');return v.trim()}
function scenarioFromNode(n){const {allowFixtureOverride,...v}=n.scenario;return clone(v)}
// A fixed node scenario is referenced, not duplicated up to 40 times. The
// project is frozen in this envelope. For explicit custom selections reuse
// the existing project normalizer, including custom scenario limits.
function canonicalScenario(project,node,choice){
 ok(rec(choice)&&['standard','custom'].includes(choice.mode),'Scenario non valido');
 const keys=choice.mode==='standard'?['mode','index']:['mode','revision','definition'];
 ok(exact(choice,keys),'Scenario non valido');
 if(choice.mode==='standard'){ok(int(choice.index,1,18),'Scenario standard non valido');return {mode:'standard',index:choice.index}}
 const p=clone(project);p.nodes.find(x=>x.id===node.id).scenario={...choice,allowFixtureOverride:false};
 const {allowFixtureOverride,...snap}=remoteProject(p).nodes.find(x=>x.id===node.id).scenario;return snap;
}
function checkedScenario(s,choice){
 const n=nodeOf(s);ok(rec(choice),'Scenario non valido');
 if(exact(choice,['mode'])&&choice.mode==='node'){ok(['standard','custom'].includes(n.scenario.mode),'Scenario del nodo non fisso');return {mode:'node'}}
 ok(n.scenario.allowFixtureOverride||['manual','random'].includes(n.scenario.mode),'Scenario del nodo obbligatorio');
 if(n.scenario.mode==='random'&&!n.scenario.allowFixtureOverride)ok(choice.mode==='standard','Sorteggio standard richiesto');
 return canonicalScenario(s.membership.project,n,choice);
}
function resolveScenario(s,choice,random){
 const n=nodeOf(s);ok(rec(choice),'Scelta scenario non valida');
 if(exact(choice,['mode'])&&choice.mode==='default'){
  if(['standard','custom'].includes(n.scenario.mode))return {mode:'node'};
  if(n.scenario.mode==='random'){const r=random();ok(typeof r==='number'&&Number.isFinite(r)&&r>=0&&r<1,'Entropia non valida');return {mode:'standard',index:1+Math.floor(r*18)}}
  throw Error('Seleziona uno scenario');
 }
 // An explicit choice in random mode is allowed only when the author enabled
 // fixture overrides; the future server API must resolve custom choices from
 // an authorized scenario source, not a browser-supplied definition.
 ok(n.scenario.mode==='manual'||n.scenario.allowFixtureOverride,'Scenario imposto o sorteggiato dal nodo');
 return checkedScenario(s,choice);
}
function accepted(v,created){return exact(v,sideKeys)&&sideKeys.every(k=>v[k]===null||time(v[k])&&v[k]>=created)}
export const settledException=(s,i)=>s.resolution?.exceptions.find(e=>e.number===i+1)??null;
export function upgradeNarrativeResolution(s){if(s.schema!==4){s.schema=4;s.battles??=s.fixtures.map(()=>null);s.resolution={exceptions:[],decision:null,replans:[],abandonments:[]}}return s}
export function narrativeResolutionMaterial(s){const project=fixtureProject(s),n=nodeOf(s),base=n.battles,source={...s.plan,slots:s.plan.slots.slice(0,base)},evidence=s.battles?.slice(0,base).map((_,i)=>battleEvidence(s,i)).filter(Boolean)??[],exceptions=(s.resolution?.exceptions??[]).filter(e=>e.number<=base),extras=s.plan.slots.slice(base).map((slot,i)=>({number:slot.number,pair:slot.pair,result:battleEvidence(s,base+i),exception:settledException(s,base+i)}));return {project,source,evidence,exceptions,extras};}
export function narrativeNodeResolution(s){return resolveNarrativeNode({...narrativeResolutionMaterial(s),decision:s.resolution?.decision??null});}
function locks(s){const result=new Map();for(let i=0;i<s.fixtures.length;i++){const f=s.fixtures[i];if(f?.reservedAt===null||!f||settledException(s,i))continue;const pair=s.plan.slots[i].pair;for(const k of sideKeys){if(s.battles?.[i]?.receipts[k])continue;const uid=pair[k].uid;ok(!result.has(uid),'Lock concorrenti non validi');result.set(uid,f.id)}}return result}
function validateEnvelope(v,battleEnabled=false,resolutionEnabled=false,history=null){
 const resolved=battleEnabled===true&&resolutionEnabled===true&&v?.schema===4;
 const extended=battleEnabled===true&&(v?.schema===3||resolved);
 ok(exact(v,['schema','kind','status','revision','membership','plan','fixtures','cancelled',...(extended?['battles']:[]),...(resolved?['resolution']:[])])&&(v.schema===2||extended)&&v.kind==='narrative-active'&&v.status==='active'&&int(v.revision,1,2147483647),'Campagna attiva non valida');
 const membership=M.parseNarrativeMembership(encode(v.membership));ok(v.revision>=membership.revision,'Revisione campagna non valida');
 const project=history===null?membership.project:{...membership.project,revision:v.plan?.projectRevision};
 ok(int(project.revision,1,membership.project.revision),'Revisione del nodo non valida');
 const plan=checkFixturePlan(project,v.plan,resolved);ok(plan.campaignId===membership.id&&plan.nodeId===checkedPath(membership.project,history??[]).at(-1)&&Array.isArray(v.fixtures)&&v.fixtures.length===plan.slots.length,'Piano non valido');
 if(extended)ok(Array.isArray(v.battles)&&v.battles.length===v.fixtures.length,'Archivio battaglie non valido');
 const ids=new Set(),s={...v,membership,plan,fixtures:[],cancelled:[]};
 if(resolved){ok(exact(v.resolution,['exceptions','decision','replans','abandonments'])&&Array.isArray(v.resolution.exceptions)&&v.resolution.exceptions.length<=plan.slots.length&&Array.isArray(v.resolution.replans)&&v.resolution.replans.length<=MAX_CANCELLATIONS&&Array.isArray(v.resolution.abandonments)&&v.resolution.abandonments.length<=plan.slots.length,'Archivio eccezioni non valido');s.resolution=clone(v.resolution);}
 for(let i=0;i<v.fixtures.length;i++){
  const f=v.fixtures[i],pair=plan.slots[i].pair;ok((f===null)===(pair===null),'Slot e proposta incoerenti');if(f===null){s.fixtures.push(null);continue;}
  ok(exact(f,['id','scenario','createdAt','accept','reservedAt','cancel'])&&valid(f.id,ID)&&!ids.has(f.id)&&time(f.createdAt)&&accepted(f.accept,f.createdAt)&&accepted(f.cancel,f.createdAt),'Prenotazione non valida');ids.add(f.id);
  for(const k of sideKeys){const receipt=extended?v.battles[i]?.receipts?.[k]:null;
   const historical=resolved&&settledException(s,i);const m=receipt||historical?membership.members.find(x=>x.uid===pair[k].uid):member(s,pair[k].uid);
   ok(m?.kind==='player'&&m.company&&(receipt?m.company.side===pair[k].side&&m.company.revision>=receipt.revision&&(m.company.revision!==receipt.revision||m.company.snapshotId===receipt.snapshotId):historical?m.company.side===pair[k].side&&m.company.revision>=pair[k].revision&&(m.company.revision!==pair[k].revision||m.company.snapshotId===pair[k].snapshotId):sameRef(pair[k],refOf(m))),'Copia proposta superata')}
  const both=f.accept.good!==null&&f.accept.evil!==null;ok(both?time(f.reservedAt)&&f.reservedAt===Math.max(f.accept.good,f.accept.evil):f.reservedAt===null,'Consensi incoerenti');
  ok(f.cancel.good===null||f.cancel.evil===null,'Annullamento completo ancora riservato');
  ok(f.reservedAt!==null?sideKeys.every(k=>f.cancel[k]===null||f.cancel[k]>=f.reservedAt):sideKeys.every(k=>f.cancel[k]===null),'Annullamento non valido');
  s.fixtures.push({...f,scenario:checkedScenario(s,f.scenario),accept:clone(f.accept),cancel:clone(f.cancel)});
 }
 ok(Array.isArray(v.cancelled)&&v.cancelled.length<=MAX_CANCELLATIONS,'Storico annullamenti non valido');let last=0;
 for(const c of v.cancelled){
  ok(exact(c,['id','number','good','evil','by','reason','reserved','at','revision','createdAt','accept','cancel','reservedAt','scenario'])&&valid(c.id,ID)&&!ids.has(c.id)&&int(c.number,1,plan.slots.length)&&valid(c.good,UID)&&valid(c.evil,UID)&&c.good!==c.evil&&valid(c.by,UID)&&typeof c.reserved==='boolean'&&time(c.at)&&int(c.revision,last+1,v.revision)&&c.reason===cleanReason(c.reason)&&time(c.createdAt)&&c.at>=c.createdAt&&accepted(c.accept,c.createdAt)&&accepted(c.cancel,c.createdAt),'Annullamento storico non valido');
  const g=membership.members.find(m=>m.uid===c.good),e=membership.members.find(m=>m.uid===c.evil),by=membership.members.find(m=>m.uid===c.by);ok(g?.company?.side==='good'&&e?.company?.side==='evil'&&by&&(!c.reserved||[c.good,c.evil].includes(c.by)),'Storico annullamenti incoerente');
  ok(c.reserved?time(c.reservedAt)&&c.accept.good!==null&&c.accept.evil!==null&&c.reservedAt===Math.max(c.accept.good,c.accept.evil)&&sideKeys.every(k=>c.cancel[k]!==null&&c.cancel[k]>=c.reservedAt&&c.cancel[k]<=c.at):c.reservedAt===null&&(c.accept.good===null||c.accept.evil===null)&&sideKeys.every(k=>c.cancel[k]===null),'Prove annullamento non valide');
  ids.add(c.id);last=c.revision;s.cancelled.push({...clone(c),scenario:checkedScenario(s,c.scenario)});
 }
 ok(s.cancelled.length+(s.resolution?.replans.length??0)+s.fixtures.filter(Boolean).length<=MAX_CANCELLATIONS,'Capacità annullamenti esaurita');
 if(extended){
  s.battles=v.battles.map((_,i)=>validateBattleMeta(s,i));
  const matches=new Set(),receipts=new Map(),history=new Set();
  for(let i=0;i<s.battles.length;i++){const b=s.battles[i];if(!b)continue;
   ok(!matches.has(b.matchId)&&(b.source==='offline'||!ids.has(b.matchId)),'ID battaglia duplicato');matches.add(b.matchId);
   for(const k of sideKeys){const r=b.receipts[k];if(!r)continue;const key=r.uid+'|'+r.revision;ok(!receipts.has(key)&&!history.has(r.historyId),'Ricevuta duplicata');receipts.set(key,r);history.add(r.historyId)}
  }
  for(let i=0;i<plan.slots.length;i++)for(const p of Object.values(plan.slots[i].pair??{})){
   const r=receipts.get(p.uid+'|'+p.revision);ok(!r||p.snapshotId===r.snapshotId,'Catena copie storiche incoerente');
  }
  if(!resolved)aggregateFixtureResults(membership.project,plan,s.battles.map((_,i)=>battleEvidence(s,i)).filter(Boolean));
  if(resolved){
   const revisions=new Set(s.cancelled.map(c=>c.revision));const audit=(a)=>{ok(int(a.revision,1,s.revision)&&!revisions.has(a.revision)&&membership.members.some(m=>m.uid===a.by),'Audit eccezione incoerente');revisions.add(a.revision)};
   const abandoned=new Map();for(const a of s.resolution.abandonments){ok(exact(a,['number','matchId','seal'])&&int(a.number,1,s.fixtures.length)&&!abandoned.has(a.number),'Abbandono non valido');const b=s.battles[a.number-1];ok(b&&!b.result&&b.matchId===a.matchId,'Risultato ufficiale non modificabile');if(b.source==='online')ok(exact(a.seal,['by','reason','at'])&&membership.members.some(m=>m.uid===a.seal.by)&&a.seal.reason===cleanReason(a.seal.reason,true)&&time(a.seal.at)&&a.seal.at>=b.startedAt,'Sigillo online non valido');else ok(a.seal===null,'Sigillo non previsto');abandoned.set(a.number,a);}
   for(const e of s.resolution.exceptions){audit(e);const b=s.battles[e.number-1],a=abandoned.get(e.number);ok(int(e.number,1,s.fixtures.length)&&(!b||a&&!b.result&&e.at>=b.startedAt&&(!a.seal||e.at>=a.seal.at))&&(!s.fixtures[e.number-1]||e.at>=s.fixtures[e.number-1].createdAt),'Eccezione su battaglia iniziata senza sigillo');if(a)abandoned.delete(e.number);}ok(abandoned.size===0,'Abbandono senza audit');
   if(s.resolution.decision)audit(s.resolution.decision);
   let lastReplan=0;for(const e of s.resolution.replans){
    ok(exact(e,['number','kind','by','reason','at','revision','pair','fixture'])&&['reschedule','replace'].includes(e.kind)&&int(e.number,1,plan.slots.length)&&time(e.at)&&e.reason===cleanReason(e.reason,true)&&int(e.revision,lastReplan+1,s.revision),'Riprogrammazione non valida');audit(e);lastReplan=e.revision;
    const historicalPlan={...plan,slots:plan.slots.map(x=>({...x,pair:x.number===e.number?e.pair:null}))};checkFixturePlan(project,historicalPlan,true);ok(e.pair&&sideKeys.every(k=>membership.members.some(m=>m.uid===e.pair[k].uid&&m.company?.side===k)),'Coppia storica non valida');
    const f=e.fixture;ok(exact(f,['id','scenario','createdAt','accept','reservedAt','cancel'])&&valid(f.id,ID)&&!ids.has(f.id)&&!matches.has(f.id)&&time(f.createdAt)&&f.createdAt<=e.at&&accepted(f.accept,f.createdAt)&&accepted(f.cancel,f.createdAt),'Prenotazione storica non valida');
    const both=f.accept.good!==null&&f.accept.evil!==null;ok(both?time(f.reservedAt)&&f.reservedAt===Math.max(f.accept.good,f.accept.evil)&&f.reservedAt<=e.at:f.reservedAt===null,'Consensi storici incoerenti');ok(f.cancel.good===null||f.cancel.evil===null);ok(f.reservedAt!==null?sideKeys.every(k=>f.cancel[k]===null||f.cancel[k]>=f.reservedAt&&f.cancel[k]<=e.at):sideKeys.every(k=>f.cancel[k]===null));ok(sideKeys.every(k=>f.accept[k]===null||f.accept[k]<=e.at));checkedScenario(s,f.scenario);ids.add(f.id);
   }
   narrativeNodeResolution(s);
  }
 }
 locks(s);return s;
}
export function parseActiveNarrative(raw,battleEnabled=false,resolutionEnabled=false){return validateEnvelope(decode(raw),battleEnabled,resolutionEnabled)}
export function serializeActiveNarrative(s,battleEnabled=false,resolutionEnabled=false){return encode(validateEnvelope(s,battleEnabled,resolutionEnabled))}
// N5A internal archive parser only. The existing active API still accepts
// the root alone. Archived later chapters require the verified prior path.
export function parseNarrativeChapter(raw,history){return validateEnvelope(decode(raw),true,true,history)}
export function serializeNarrativeChapter(s,history){return encode(validateEnvelope(s,true,true,history))}

// Reserve storage and cancellation count at admission of each proposal. A
// later marker update or conversion to a cancellation record cannot strand
// the admitted lock merely because another proposal consumed the headroom.
export function checkNarrativeHeadroom(s,history=null){const raw=history!==null?serializeNarrativeChapter(s,history):serializeActiveNarrative(s,s.schema>=3,s.schema===4),occupied=s.fixtures.filter((f,i)=>f&&!settledException(s,i)).length;ok(new TextEncoder().encode(raw).length+occupied*CANCEL_HEADROOM+128<=MAX,'Spazio insufficiente per garantire gli annullamenti');}
function fixture(s,number,id){ok(int(number,1,s.fixtures.length)&&valid(id,ID),'Slot non valido');const f=s.fixtures[number-1];ok(f?.id===id,'Proposta superata');return {f,pair:s.plan.slots[number-1].pair}}
function view(s,actor,history=[],priorLocks=[]){
 const uid=uidOf(actor),m=member(s,uid),current=nodeOf(s),l=locks(s);for(const p of priorLocks){ok(!l.has(p.uid),'Lock precedente concorrente');l.set(p.uid,p.reservationId)}
 return {id:s.membership.id,status:s.status,revision:s.revision,nodeId:current.id,projectRevision:s.plan.projectRevision,role:m.admin?'admin':m.kind,ownLock:l.get(uid)??null,
  slots:s.fixtures.map((f,i)=>{const ex=settledException(s,i);if(ex)return {number:i+1,status:ex.kind,...(ex.kind==='administrative'?{administrativePoints:{good:ex.goodPoints,evil:ex.evilPoints}}:{}),...(m.admin?{exception:clone(ex)}:{})};if(!f)return {number:i+1,status:'open'};const pair=s.plan.slots[i].pair,side=sideOf(pair,uid),b=s.battles?.[i],status=b?(b.result?(sideKeys.every(k=>b.receipts[k])?'completed':'postbattle'):'playing'):f.reservedAt===null?'proposed':'reserved';
   if(!m.admin&&!side)return {number:i+1,status};
   return {number:i+1,status,id:f.id,good:pair.good.uid,evil:pair.evil.uid,scenario:f.scenario.mode==='node'?scenarioFromNode(current):clone(f.scenario),accept:clone(f.accept),cancel:clone(f.cancel),reservedAt:f.reservedAt,...(b?{source:b.source,matchId:b.matchId,result:clone(b.result),ownReceipt:side?clone(b.receipts[side]):null}: {})};}),
  ...(m.admin?{cancelled:clone(s.cancelled),...(s.resolution?{replans:clone(s.resolution.replans),abandonments:clone(s.resolution.abandonments),decision:clone(s.resolution.decision)}:{})}:{}),...(s.resolution?{resolution:(()=>{const {next,...safe}=narrativeNodeResolution(s);return safe})()}:{}),view:projectView({...actor,member:m},s.membership.project,history)};
}
// Opt-in adapter for the preparation repository. Until enabled in the
// future Worker, schema 2 remains unreachable and schema 1 unchanged.
function rebasedMembership(s){return {...s.membership,revision:s.revision}}
function involved(s,uid){return s.plan.slots.some((x,i)=>x.pair&&!settledException(s,i)&&sideOf(x.pair,uid)!==null&&!s.battles?.[i]?.receipts[sideOf(x.pair,uid)])}
function activeMembershipView(s,actor,history=[],priorLocks=[]){
 const m=M.narrativeMembershipView(rebasedMembership(s),actor),r=view(s,actor,history??[],priorLocks),uid=uidOf(actor),n=nodeOf(s);
 const selectable=(!s.resolution||['playing','extraPlaying'].includes(narrativeNodeResolution(s).status)&&s.fixtures.some((f,i)=>!f&&!settledException(s,i)))&&((n.pairing==='free'&&m.isPlayer)||(n.pairing!=='free'&&m.role==='admin'));
 const pairs=selectable?eligibleFixturePairs(fixtureProject(s),s.plan,s.membership.members,[...s.membership.proposals.filter(p=>p.previous!==null).map(p=>p.uid),...priorLocks.map(p=>p.uid)],s.schema===4).filter(p=>n.pairing!=='free'||p.good.uid===uid||p.evil.uid===uid):[];
 // Random assignment exposes no selectable identities. Only approved eligible
 // opponents are revealed in free mode; only admins see manual pair choices.
 const pairOptions=n.pairing==='random'?[]:pairs.map(p=>({good:{uid:p.good.uid,faction:p.good.faction},evil:{uid:p.evil.uid,faction:p.evil.faction}}));
 return {...m,status:'active',nodeId:r.nodeId,projectRevision:r.projectRevision,slots:r.slots,ownLock:r.ownLock,pairing:n.pairing,scenarioPolicy:{mode:n.scenario.mode,allowFixtureOverride:n.scenario.allowFixtureOverride},canPropose:pairs.length>0,pairOptions,
  enrollment:{...m.enrollment,origins:involved(s,uid)||priorLocks.some(p=>p.uid===uid)?[]:m.enrollment.origins},
  ...(Object.hasOwn(r,'cancelled')?{cancelled:r.cancelled,...(r.replans?{replans:r.replans,abandonments:r.abandonments,decision:r.decision}:{})}:{}),...(r.resolution?{resolution:r.resolution}:{})};
}
export const chapterMembershipView=activeMembershipView;
export const chapterInvolved=involved;
function makeActiveSupport(battleEnabled,resolutionEnabled=false){return Object.freeze({
 parse:raw=>parseActiveNarrative(raw,battleEnabled,resolutionEnabled),
 membership:rebasedMembership,
 view:(s,a)=>activeMembershipView(resolutionEnabled?upgradeNarrativeResolution(clone(s)):s,a),
 involved,
 replaceMembership(source,next){
  const s=validateEnvelope(source,battleEnabled,resolutionEnabled);
  ok(next.id===s.membership.id&&next.revision===s.revision+1&&JSON.stringify(next.project)===JSON.stringify(s.membership.project),'Campagna attiva aggiornata o progetto congelato');
  const merged={...s,membership:next,revision:next.revision};
  // Revalidation checks that every occupied slot still has its exact current
  // active roster reference; preserve cancellation capacity on growth.
  checkNarrativeHeadroom(merged);return validateEnvelope(merged,battleEnabled,resolutionEnabled);
 },
 serialize:s=>serializeActiveNarrative(s,battleEnabled,resolutionEnabled)
})}
export const narrativeActiveMembershipSupport=makeActiveSupport(false);
export const narrativeBattleMembershipSupport=makeActiveSupport(true);
export const narrativeResolutionMembershipSupport=makeActiveSupport(true,true);
export function createNarrativeReservationRepository({db,assertOpen,readClosed,clock=()=>Date.now(),random=()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296,randomId=()=>crypto.randomUUID().replace(/-/g,''),activeMembershipEnabled=false,returnMembershipView=false,battleEnabled=false,resolutionEnabled=false,history=null,priorLocks=[]}){
 ok(typeof db?.get==='function'&&typeof db?.put==='function'&&typeof assertOpen==='function'&&typeof readClosed==='function'&&typeof random==='function'&&typeof randomId==='function','Adapter non valido');
 async function verified(actor){const uid=uidOf(actor);await assertOpen(actor);return uid}
 async function get(id){ok(valid(id,ID),'ID non valido');const r=await db.get(id);ok(rec(r)&&typeof r.etag==='string'&&typeof r.raw==='string','Campagna non disponibile');return r}
 async function readState(id){const r=await get(id),s=history!==null?parseNarrativeChapter(r.raw,history):parseActiveNarrative(r.raw,battleEnabled,resolutionEnabled);ok(s.membership.id===id,'Campagna non disponibile');return {s,etag:r.etag}}
 async function commit(id,s,etag,actor,participants=[]){const raw=history!==null?serializeNarrativeChapter(s,history):serializeActiveNarrative(s,battleEnabled,resolutionEnabled);await verified(actor);for(const uid of participants)ok(await readClosed(uid)===false,'Account chiuso o non verificato');await db.put(id,raw,etag);return returnMembershipView?activeMembershipView(s,actor,history??[],priorLocks):view(s,actor,history??[],priorLocks)}
 function now(){const t=clock();ok(time(t),'Data non valida');return t}
 async function verifyPair(s,pair){for(const k of sideKeys){const p=pair[k],m=member(s,p.uid);ok(m.kind==='player'&&m.company&&sameRef(p,refOf(m)),'Copia non disponibile');ok(await readClosed(p.uid)===false,'Account chiuso o non verificato');const candidate=await get(p.snapshotId),c=await candidateRecord(candidate.raw,p.snapshotId);ok(c.campaignId===s.membership.id&&c.uid===p.uid&&c.revision===p.revision&&c.roster.data.bc===p.faction,'Copia non verificata')}}
 function expected(s,rev){ok(int(rev,1,2147483646)&&s.revision===rev,'Campagna aggiornata: ricarica')}
 async function activate(actor,id,revision){
  const uid=await verified(actor),r=await get(id),membership=M.parseNarrativeMembership(r.raw);ok(membership.id===id&&membership.revision===revision&&int(revision,1,2147483646),'Campagna aggiornata');
  const plan=openFixturePlan({campaignId:id,project:membership.project,history:[],members:membership.members,actor});
  // Pending approvals are safe only when the companion active membership adapter is enabled.
  ok(activeMembershipEnabled===true||membership.proposals.length===0,'Completa prima le approvazioni in attesa');
  const s={schema:2,kind:'narrative-active',status:'active',revision:revision+1,membership,plan,fixtures:plan.slots.map(()=>null),cancelled:[]};if(resolutionEnabled)upgradeNarrativeResolution(s);member(s,uid,true);
  // At least one real approved, intact and open roster per side. All other
  // selected pairs are checked again at proposal/consent.
  const pair={};for(const k of sideKeys){const candidates=membership.members.filter(m=>m.state==='active'&&m.kind==='player'&&m.company?.side===k);let found=false;for(const m of candidates){if(await readClosed(m.uid)===false){pair[k]=refOf(m);found=true;break}}ok(found,'Schieramento non disponibile')}
  await verifyPair(s,pair);checkNarrativeHeadroom(s);return commit(id,s,r.etag,actor,sideKeys.map(k=>pair[k].uid));
 }
 async function read(actor,id){const uid=await verified(actor),{s}=await readState(id);member(s,uid);await verified(actor);return view(resolutionEnabled?upgradeNarrativeResolution(s):s,actor,history??[],priorLocks)}
 async function propose(actor,id,revision,number,choice,scenarioChoice){
  const uid=await verified(actor),{s,etag}=await readState(id);member(s,uid);expected(s,revision);if(resolutionEnabled)upgradeNarrativeResolution(s);ok(!settledException(s,number-1)&&(!s.resolution||['playing','extraPlaying'].includes(narrativeNodeResolution(s).status)),'Slot definito o nodo chiuso');ok(exact(choice,[])||exact(choice,['goodUid','evilUid']),'Abbinamento non valido');
  const plan=planFixturePair({project:fixtureProject(s),source:s.plan,expected:s.plan.revision,members:s.membership.members,actor,number,...choice,random,extended:s.schema===4,unavailable:[...s.membership.proposals.filter(p=>p.previous!==null).map(p=>p.uid),...priorLocks.map(p=>p.uid)]});
  const pair=plan.slots[number-1].pair;await verifyPair(s,pair);const matchId=randomId();ok(valid(matchId,ID)&&!s.fixtures.some(f=>f?.id===matchId)&&!s.cancelled.some(c=>c.id===matchId)&&!s.resolution?.replans.some(c=>c.fixture.id===matchId)&&!s.battles?.some(b=>b?.matchId===matchId),'Identificativo incontro non disponibile');
  s.plan=plan;s.fixtures[number-1]={id:matchId,scenario:resolveScenario(s,scenarioChoice,random),createdAt:now(),accept:{good:null,evil:null},reservedAt:null,cancel:{good:null,evil:null}};s.revision++;checkNarrativeHeadroom(s,history);
  return commit(id,s,etag,actor,sideKeys.map(k=>pair[k].uid));
 }
 async function consent(actor,id,revision,number,matchId){
  const uid=await verified(actor),{s,etag}=await readState(id);member(s,uid);expected(s,revision);const {f,pair}=fixture(s,number,matchId),side=sideOf(pair,uid);ok(!settledException(s,number-1)&&side&&f.reservedAt===null&&f.accept[side]===null,'Consenso non disponibile');await verifyPair(s,pair);
  const t=now();ok(t>=f.createdAt&&sideKeys.every(k=>f.accept[k]===null||t>=f.accept[k]),'Data non valida');const l=locks(s);ok(sideKeys.every(k=>!l.has(pair[k].uid)&&!priorLocks.some(p=>p.uid===pair[k].uid)),'Compagnia già prenotata');
  f.accept[side]=t;if(sideKeys.every(k=>f.accept[k]!==null))f.reservedAt=t;s.revision++;
  return commit(id,s,etag,actor,sideKeys.map(k=>pair[k].uid));
 }
 function remove(s,number,f,pair,actor,why){
  ok(s.cancelled.length<MAX_CANCELLATIONS,'Limite temporaneo storico annullamenti raggiunto');
  // Authorization was checked for the real actor above. Remove the planning
  // pair only after the actual cancellation protocol has succeeded.
  ok(s.plan.revision<2147483647,'Revisione piano esaurita');s.plan.slots[number-1].pair=null;s.plan.revision++;s.plan=checkFixturePlan(fixtureProject(s),s.plan,s.schema===4);
  s.cancelled.push({id:f.id,number,good:pair.good.uid,evil:pair.evil.uid,by:actor.uid,reason:why,reserved:f.reservedAt!==null,at:now(),revision:s.revision+1,createdAt:f.createdAt,accept:clone(f.accept),cancel:clone(f.cancel),reservedAt:f.reservedAt,scenario:clone(f.scenario)});s.fixtures[number-1]=null;if(s.battles)s.battles[number-1]=null;
 }
 async function cancel(actor,id,revision,number,matchId,reason=''){
  const uid=await verified(actor),{s,etag}=await readState(id),m=member(s,uid);expected(s,revision);const {f,pair}=fixture(s,number,matchId),side=sideOf(pair,uid);
  ok(!settledException(s,number-1)&&!s.battles?.[number-1],'Battaglia avviata: annullamento non disponibile');
  if(f.reservedAt===null){ok(side||m.admin,'Annullamento non consentito');remove(s,number,f,pair,actor,cleanReason(reason,!!m.admin&&!side))}
  else{ok(side&&f.cancel[side]===null,'Annullamento reciproco richiesto');const t=now();ok(t>=f.reservedAt&&sideKeys.every(k=>f.cancel[k]===null||t>=f.cancel[k]),'Data non valida');f.cancel[side]=t;const why=cleanReason(reason);if(sideKeys.every(k=>f.cancel[k]!==null))remove(s,number,f,pair,actor,why)}
  s.revision++;return commit(id,s,etag,actor);
 }
 return Object.freeze({activate,read,propose,consent,cancel});
}

// N4D2A internal, explicitly opt-in. No Worker route yet. The active N4C
// parser continues to reject schema 4. Never fabricate reciprocal consent.
export function createNarrativeResolutionRepository({db,assertOpen,readClosed,clock=()=>Date.now(),sealOnline=null,allowStarted=false,history=null,priorLocks=[]}){
 ok(typeof db?.get==='function'&&typeof db?.put==='function'&&typeof assertOpen==='function'&&typeof readClosed==='function');
 async function auth(actor){const uid=uidOf(actor);await assertOpen(actor);ok(await readClosed(uid)===false,'Account chiuso o non verificato');return uid}
 async function state(actor,id,admin=true){const uid=await auth(actor);ok(valid(id,ID),'ID non valido');const r=await db.get(id),s=history!==null?parseNarrativeChapter(r.raw,history):parseActiveNarrative(r.raw,true,true);ok(s.membership.id===id);const m=member(s,uid,admin);return {s,etag:r.etag,context:{...actor,member:m}}}
 const upgrade=upgradeNarrativeResolution;
 function rev(s,expected){ok(int(expected,1,2147483646)&&s.revision===expected,'Campagna aggiornata: ricarica')};
 const material=narrativeResolutionMaterial;
 async function commit(actor,id,s,etag){checkNarrativeHeadroom(s,history);const raw=history!==null?serializeNarrativeChapter(s,history):serializeActiveNarrative(s,true,true);await auth(actor);try{await db.put(id,raw,etag)}catch(e){if((await db.get(id)).raw!==raw)throw e}return view(s,actor,history??[],priorLocks)}
 function at(s,i=null){const t=clock();ok(time(t)&&(!s.fixtures[i]||t>=s.fixtures[i].createdAt),'Data non valida');return t}
 function checkSlot(s,number,matchId,started=false){ok(int(number,1,s.fixtures.length)&&!settledException(s,number-1)&&(!s.battles[number-1]||started&&!s.battles[number-1].result)&&((s.fixtures[number-1]?.id??null)===matchId),'Incontro già iniziato, definito o superato');return number-1}
 async function exclude(actor,id,expected,number,matchId,kind,reason,goodPoints=null,evilPoints=null){
  const {s,etag,context}=await state(actor,id);upgrade(s);const why=cleanReason(reason,true),prior=settledException(s,number-1);
  if(prior&&prior.revision===expected+1&&prior.by===actor.uid&&prior.kind===kind&&prior.reason===why&&prior.goodPoints===goodPoints&&prior.evilPoints===evilPoints&&(s.fixtures[number-1]?.id??null)===matchId)return view(s,actor,history??[],priorLocks);
  rev(s,expected);ok(!s.resolution.decision,'Nodo chiuso');const i=checkSlot(s,number,matchId,allowStarted),b=s.battles[i];
  const r=makeNarrativeException({...material(s),context,number,kind,goodPoints,evilPoints,why,at:at(s,i),revision:expected+1});
  if(b){let seal=null;if(b.source==='online'){ok(typeof sealOnline==='function','Sigillo della stanza non disponibile');const projected=clone(s);projected.resolution.exceptions.push(clone(r));projected.resolution.abandonments.push({number,matchId:b.matchId,seal:{by:context.uid,reason:why,at:r.at}});projected.revision++;checkNarrativeHeadroom(projected,history);seal=await sealOnline(context,battleBinding(s,i),why);ok(seal&&time(seal.at),'Sigillo non disponibile');r.at=Math.max(r.at,seal.at);}s.resolution.abandonments.push({number,matchId:b.matchId,seal});}
  s.resolution.exceptions.push(r);s.revision++;return commit(actor,id,s,etag);
 }
 async function replan(actor,id,expected,number,matchId,kind,reason){
  const {s,etag}=await state(actor,id);upgrade(s);const why=cleanReason(reason,true);ok(['reschedule','replace'].includes(kind)&&valid(matchId,ID),'Operazione non valida');
  const prior=s.resolution.replans.find(x=>x.fixture.id===matchId);if(prior&&prior.revision===expected+1&&prior.by===actor.uid&&prior.kind===kind&&prior.reason===why&&prior.number===number)return view(s,actor,history??[],priorLocks);
  rev(s,expected);ok(!s.resolution.decision,'Nodo chiuso');const i=checkSlot(s,number,matchId),f=s.fixtures[i];ok(f&&s.plan.revision<2147483647,'Prenotazione non valida');
  s.resolution.replans.push({number,kind,by:actor.uid,reason:why,at:at(s,i),revision:expected+1,pair:clone(s.plan.slots[i].pair),fixture:clone(f)});s.plan.slots[i].pair=null;s.plan.revision++;s.fixtures[i]=null;s.revision++;return commit(actor,id,s,etag);
 }
 async function decide(actor,id,expected,outcome,reason){
  const {s,etag,context}=await state(actor,id);upgrade(s);const why=cleanReason(reason,true),prior=s.resolution.decision;
  if(prior&&prior.revision===expected+1&&prior.by===actor.uid&&prior.outcome===outcome&&prior.reason===why)return view(s,actor,history??[],priorLocks);
  rev(s,expected);ok(!prior,'Nodo già definito');s.resolution.decision=makeNarrativeDecision({...material(s),context,outcome,why,at:at(s),revision:expected+1});s.revision++;return commit(actor,id,s,etag);
 }
 async function openExtra(actor,id,expected){const {s,etag}=await state(actor,id);upgrade(s);rev(s,expected);ok(narrativeNodeResolution(s).status==='extra'&&s.plan.revision<2147483647,'Spareggio non richiesto');s.plan.slots.push({number:s.plan.slots.length+1,pair:null});s.plan.revision++;s.fixtures.push(null);s.battles.push(null);s.revision++;return commit(actor,id,s,etag);}
 async function read(actor,id){const {s}=await state(actor,id,false);await auth(actor);return view(s,actor,history??[],priorLocks)}
 return Object.freeze({exclude,replan,decide,openExtra,read});
}
