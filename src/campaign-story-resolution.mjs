/* N4D1: pure resolution of one narrative node. Inputs are authoritative
 * projections only: no caller-provided results, no DB writes, no progression.
 * Administrative records are NOT battles and never produce roster rewards.
 */
import {remoteProject,authorize,sideForFaction} from './campaign-story-domain.mjs';
import {checkFixturePlan,aggregateFixtureResults} from './campaign-story-fixtures.mjs';
const UID=/^[A-Za-z0-9_-]{1,128}$/, ID=/^[a-f0-9]{32}$/;
const ok=(v,m='Risoluzione narrativa non valida')=>{if(!v)throw Error(m)};
const rec=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const exact=(v,k)=>rec(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const valid=(v,re)=>typeof v==='string'&&re.test(v)&&!['__proto__','constructor','prototype'].includes(v);
const int=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b;
const copy=v=>JSON.parse(JSON.stringify(v));
const pairKeys=['good','evil'],outcomes=['good','evil','draw'];
const auditKeys=['by','reason','at','revision'];
function reason(v){ok(typeof v==='string'&&v.trim().length>0&&v.trim().length<=240&&!/[\x00-\x1f\x7f]/.test(v),'Motivazione obbligatoria');return v.trim()}
function audit(v,extra){ok(exact(v,[...auditKeys,...extra])&&valid(v.by,UID)&&v.reason===reason(v.reason)&&int(v.at,0,Number.MAX_SAFE_INTEGER)&&int(v.revision,1,2147483647),'Audit non valido');}
function bound(v,plan){ok(v.campaignId===plan.campaignId&&v.nodeId===plan.nodeId&&v.projectRevision===plan.projectRevision,'Eccezione estranea al nodo');}
const bindingKeys=['campaignId','nodeId','projectRevision'];
function ref(v,side){ok(exact(v,['uid','side','faction','revision','snapshotId'])&&valid(v.uid,UID)&&v.side===side&&sideForFaction(v.faction)===side&&int(v.revision,1,2147483647)&&valid(v.snapshotId,ID),'Copia spareggio non valida');}
function pair(v){ok(exact(v,pairKeys),'Coppia spareggio non valida');for(const k of pairKeys)ref(v[k],k);ok(v.good.uid!==v.evil.uid&&v.good.snapshotId!==v.evil.snapshotId,'Compagnie distinte richieste');}
function score(a,b,t){if(t.mode==='wins')return [Number(a>b),Number(b>a)];if(t.mode==='victoryPoints')return [a,b];if(a===b)return [t.points.draw,t.points.draw];const major=t.scale===5&&Math.abs(a-b)>=t.threshold;const win=t.points[major?'majorWin':'win'],loss=t.points[major?'majorLoss':'loss'];return a>b?[win,loss]:[loss,win]}
function checkResult(r,plan,number,p){ok(exact(r,[...bindingKeys,'number','matchId','source','goodUid','evilUid','goodSnapshotId','evilSnapshotId','goodPoints','evilPoints']),'Prova spareggio non valida');bound(r,plan);ok(r.number===number&&valid(r.matchId,UID)&&['online','offline'].includes(r.source)&&p&&r.goodUid===p.good.uid&&r.evilUid===p.evil.uid&&r.goodSnapshotId===p.good.snapshotId&&r.evilSnapshotId===p.evil.snapshotId&&int(r.goodPoints,0,999)&&int(r.evilPoints,0,999),'Prova spareggio non corrispondente');}
function exception(v,plan,p){audit(v,[...bindingKeys,'number','kind','goodPoints','evilPoints']);bound(v,plan);ok(['excluded','administrative'].includes(v.kind),'Eccezione non valida');if(v.kind==='excluded')ok(v.goodPoints===null&&v.evilPoints===null,'Esclusione senza punteggio');else ok(p&&int(v.goodPoints,0,999)&&int(v.evilPoints,0,999),'Esito amministrativo non valido');}
// All base slots must be settled. Extra slots are admitted one at a time
// only while tied; the same participation limits also apply to extra games.
// A skipped extra consumes one attempt, allowing configured fallback even
// when no legal pair is available. An empty node always requires a decision.
export function resolveNarrativeNode({project,source,evidence=[],exceptions=[],extras=[],decision=null}){
 const p=remoteProject(project),plan=checkFixturePlan(p,source),n=p.nodes.find(x=>x.id===plan.nodeId);
 ok(Array.isArray(evidence)&&Array.isArray(exceptions)&&Array.isArray(extras),'Archivio non valido');
 const base=aggregateFixtureResults(p,plan,evidence),totals={...base.totals},seen=new Set(evidence.map(r=>r.number)),matches=new Set(evidence.map(r=>r.matchId)),revs=new Set(),counts=new Map(),pairs=new Set(),sideByUid=new Map(),uidBySnapshot=new Map();
 let official=evidence.length,administrative=0,excluded=0,settled=seen.size;
 function usePair(p){if(p===null)return;pair(p);const key=p.good.uid+'|'+p.evil.uid;for(const x of Object.values(p)){ok((!sideByUid.has(x.uid)||sideByUid.get(x.uid)===x.side)&&(!uidBySnapshot.has(x.snapshotId)||uidBySnapshot.get(x.snapshotId)===x.uid),'Copia o lato incoerente');sideByUid.set(x.uid,x.side);uidBySnapshot.set(x.snapshotId,x.uid);const c=(counts.get(x.uid)||0)+1;ok(c<=n.perPlayer,'Limite giocatore superato');counts.set(x.uid,c)}ok(n.repeatPairs||!pairs.has(key),'Coppia ripetuta');pairs.add(key);}
 function checkedException(e,num,p){exception(e,plan,p);ok(e.number===num&&!revs.has(e.revision),'Eccezione duplicata');revs.add(e.revision);if(e.kind==='excluded')excluded++;else{administrative++;const [a,b]=score(e.goodPoints,e.evilPoints,n.aggregation);totals.good+=a;totals.evil+=b;}}
 const exceptionByNumber=new Map();for(const e of exceptions){ok(int(e?.number,1,n.battles)&&!seen.has(e.number)&&!exceptionByNumber.has(e.number),'Slot già definito');checkedException(e,e.number,plan.slots[e.number-1].pair);exceptionByNumber.set(e.number,e);settled++;}
 for(const s of plan.slots)if(exceptionByNumber.get(s.number)?.kind!=='excluded')usePair(s.pair);
 const outcome=()=>totals.good>totals.evil?'good':totals.evil>totals.good?'evil':'draw';
 let status=settled===n.battles?'pending':'playing',winner=null,required=n.battles;
 if(status==='pending'){
  if(official+administrative===0)status='admin';
  else if(outcome()!=='draw'){status='closed';winner=outcome();}
  else if(n.tie.mode==='branch'){status='closed';winner='draw';}
  else if(n.tie.mode==='admin')status='admin';
  else status='extra';
 }
 ok(extras.length<=(n.tie.mode==='extraBattle'?n.tie.maxExtra:0),'Limite spareggi superato');
 for(let i=0;i<extras.length;i++){
  const x=extras[i],number=n.battles+i+1;ok(status==='extra'&&exact(x,['number','pair','result','exception'])&&x.number===number&&(x.result===null||rec(x.result))&&(x.exception===null||rec(x.exception))&&!(x.result&&x.exception),'Spareggio non richiesto');required++;
  if(x.exception?.kind!=='excluded')usePair(x.pair);
  else if(x.pair!==null)pair(x.pair);
  if(x.result){checkResult(x.result,plan,number,x.pair);ok(!matches.has(x.result.matchId),'Risultato duplicato');matches.add(x.result.matchId);official++;settled++;const [a,b]=score(x.result.goodPoints,x.result.evilPoints,n.aggregation);totals.good+=a;totals.evil+=b;}
  else if(x.exception){checkedException(x.exception,number,x.pair);settled++;}
  else{status='extraPlaying';continue;}
  if(outcome()!=='draw'){status='closed';winner=outcome();}
  else if(i+1===n.tie.maxExtra){if(n.tie.fallback==='branch'){status='closed';winner='draw';}else status='admin';}
 }
 if(decision!==null){ok(status==='admin','Decisione amministrativa non disponibile');audit(decision,[...bindingKeys,'outcome']);bound(decision,plan);ok([...revs].every(r=>r<decision.revision)&&outcomes.includes(decision.outcome)&&Object.hasOwn(n.next,decision.outcome),'Ramo amministrativo non valido');status='closed';winner=decision.outcome;}
 return {status,mode:n.aggregation.mode,official,administrative,excluded,settled,required,totals,outcome:winner,next:winner===null?null:n.next[winner],extraAttempts:extras.length};
}
// Trusted repository still must check live slot state, locks, reservation ID,
// account status and CAS. These constructors take an authoritative actor and
// revision/time from that repository; they cannot modify a campaign or roster.
export function makeNarrativeException({context,project,source,evidence=[],exceptions=[],extras=[],number,kind,goodPoints=null,evilPoints=null,why,at,revision}){
 const member=authorize(context,true);ok(member.uid===context.uid,'Identità amministratore incoerente');const plan=checkFixturePlan(project,source);
 const record={campaignId:plan.campaignId,nodeId:plan.nodeId,projectRevision:plan.projectRevision,number,kind,goodPoints,evilPoints,by:context.uid,reason:reason(why),at,revision};
 if(number<=plan.slots.length){resolveNarrativeNode({project,source,evidence,exceptions:[...exceptions,record],extras});}
 else{const i=number-plan.slots.length-1,old=extras[i];ok(old&&!old.result&&!old.exception,'Spareggio già definito');const next=extras.map((x,j)=>j===i?{...x,exception:record}:x);resolveNarrativeNode({project,source,evidence,exceptions,extras:next});}
 return record;
}
export function makeNarrativeDecision({context,project,source,evidence=[],exceptions=[],extras=[],outcome,why,at,revision}){
 const member=authorize(context,true);ok(member.uid===context.uid,'Identità amministratore incoerente');const plan=checkFixturePlan(project,source);
 const decision={campaignId:plan.campaignId,nodeId:plan.nodeId,projectRevision:plan.projectRevision,outcome,by:context.uid,reason:reason(why),at,revision};
 resolveNarrativeNode({project,source,evidence,exceptions,extras,decision});return decision;
}
