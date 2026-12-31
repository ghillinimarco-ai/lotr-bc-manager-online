/* N4C2: compact persisted metadata, shared by the opt-in schema 3 parser
 * and the private repository. No network or authorization from client input. */
import custom from '../www/js/custom-scenarios.js';
export const battleSides=['good','evil'];
const ID=/^[a-f0-9]{32}$/;
const ok=(v,m='Stato battaglia non valido')=>{if(!v)throw Error(m)};
const rec=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const exact=(v,k)=>rec(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const int=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b;
const time=v=>int(v,0,Number.MAX_SAFE_INTEGER);
const id=v=>typeof v==='string'&&ID.test(v);
const copy=v=>JSON.parse(JSON.stringify(v));
export const otherSide=k=>k==='good'?'evil':'good';
export function battleScenario(s,i){
 const f=s.fixtures[i],n=s.membership.project.nodes.find(x=>x.id===s.plan.nodeId);
 const {allowFixtureOverride,...fixed}=n.scenario;
 return copy(f.scenario.mode==='node'?fixed:f.scenario);
}
export function battleBinding(s,i){
 const b=s.battles[i],f=s.fixtures[i],pair=s.plan.slots[i].pair;
 return {campaignId:s.membership.id,nodeId:s.plan.nodeId,projectRevision:s.plan.projectRevision,number:i+1,
  reservationId:f.id,source:b.source,matchId:b.matchId,hostSide:b.hostSide,good:copy(pair.good),evil:copy(pair.evil),scenario:battleScenario(s,i)};
}
export function battlePoints(binding,side,scoreFor,scoreAgainst){
 const max=binding.scenario.mode==='custom'?custom.maxima(binding.scenario.definition):{attacker:999,defender:999};
 const host=side===binding.hostSide,cap=host?max.attacker:max.defender,opp=host?max.defender:max.attacker;
 ok(int(scoreFor,0,Math.min(999,cap))&&int(scoreAgainst,0,Math.min(999,opp)),'Punteggio non valido');
}
export function battleEvidence(s,i){
 const b=s.battles[i];if(!b?.result)return null;
 const x=battleBinding(s,i);return {campaignId:x.campaignId,nodeId:x.nodeId,projectRevision:x.projectRevision,number:x.number,matchId:x.matchId,source:x.source,
  goodUid:x.good.uid,evilUid:x.evil.uid,goodSnapshotId:x.good.snapshotId,evilSnapshotId:x.evil.snapshotId,goodPoints:b.result.goodPoints,evilPoints:b.result.evilPoints};
}
export function validateBattleMeta(s,i){
 const b=s.battles[i];if(b===null)return null;
 const f=s.fixtures[i],pair=s.plan.slots[i].pair;
 ok(f&&pair&&f.reservedAt!==null&&battleSides.every(k=>f.cancel[k]===null));
 ok(exact(b,['source','matchId','hostSide','startedAt','confirmations','result','receipts'])&&['online','offline'].includes(b.source)&&id(b.matchId)&&battleSides.includes(b.hostSide)&&time(b.startedAt)&&b.startedAt>=f.reservedAt);
 ok(b.source==='offline'?b.matchId===f.id:b.matchId!==f.id);
 ok(exact(b.confirmations,battleSides)&&exact(b.receipts,battleSides));
 const binding=battleBinding(s,i);
 for(const k of battleSides){
  const c=b.confirmations[k];if(c===null)continue;
  ok(exact(c,['scoreFor','scoreAgainst','at'])&&time(c.at)&&c.at>=b.startedAt);
  battlePoints(binding,k,c.scoreFor,c.scoreAgainst);
 }
 const g=b.confirmations.good,e=b.confirmations.evil,agreed=!!g&&!!e&&g.scoreFor===e.scoreAgainst&&g.scoreAgainst===e.scoreFor;
 if(b.source==='online')ok(b.result===null?g===null&&e===null:agreed,'Prova online incompleta');
 ok(agreed===(b.result!==null),'Risultato e consensi incoerenti');
 if(b.result!==null)ok(exact(b.result,['goodPoints','evilPoints','at'])&&b.result.goodPoints===g.scoreFor&&b.result.evilPoints===e.scoreFor&&time(b.result.at)&&b.result.at>=Math.max(g.at,e.at));
 for(const k of battleSides){
  const r=b.receipts[k],p=pair[k];if(r===null)continue;
  const other=otherSide(k);
  ok(b.result&&exact(r,['matchId','uid','previousSnapshotId','snapshotId','revision','scoreFor','scoreAgainst','at','historyId'])&&r.matchId===b.matchId&&r.uid===p.uid&&r.previousSnapshotId===p.snapshotId&&id(r.snapshotId)&&r.snapshotId!==p.snapshotId&&id(r.historyId)&&int(r.revision,2,2147483647)&&r.revision===p.revision+1&&r.scoreFor===b.result[k+'Points']&&r.scoreAgainst===b.result[other+'Points']&&time(r.at)&&r.at>=b.result.at,'Ricevuta incoerente');
 }
 return copy(b);
}
