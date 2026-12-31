/* N4C1: pure privileged-adapter contract. No HTTP, DB writes, or client import.
 * All proofs and actor/account state MUST come from a trusted server adapter.
 * This module does not authenticate evidence, finish a room, or release a lock.
 */
import {parseActiveNarrative,parseNarrativeChapter,settledException} from './campaign-story-reservations.mjs';
import {aggregateFixtureResults} from './campaign-story-fixtures.mjs';
import {candidateRecord} from './campaign-story-repository.mjs';
import custom from '../www/js/custom-scenarios.js';

const sides=['good','evil'],roles=['host','guest'],ID=/^[a-f0-9]{32}$/,MATCH=/^[A-Za-z0-9_-]{1,128}$/;
const ok=(v,m='Prova battaglia non valida')=>{if(!v)throw Error(m)};
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const exact=(v,ks)=>record(v)&&Object.keys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k));
const valid=(v,re)=>typeof v==='string'&&re.test(v)&&!['__proto__','constructor','prototype'].includes(v);
const int=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b;
const canonical=v=>JSON.stringify(v,(_k,x)=>record(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
const same=(a,b)=>canonical(a)===canonical(b);
const copy=v=>JSON.parse(JSON.stringify(v));
const uidOf=a=>{ok(record(a)&&valid(a.uid,MATCH)&&a.verified===true&&a.allowlisted===true&&a.accountClosed===false,'Account non autorizzato');return a.uid};
const actorSide=(b,a)=>{const uid=uidOf(a);const side=sides.find(k=>b[k].uid===uid);ok(side,'Giocatore estraneo alla prenotazione');return side};
const point=(p,max=999)=>int(p,0,Math.min(999,max));

function fromReservation(raw,number,id,source,matchId,hostUid,history=null){
 const s=history===null?parseActiveNarrative(raw,true,true):parseNarrativeChapter(raw,history);
 ok(int(number,1,s.fixtures.length)&&valid(id,ID)&&['online','offline'].includes(source)&&valid(matchId,MATCH));
 const f=s.fixtures[number-1],pair=s.plan.slots[number-1].pair;
 ok(!settledException(s,number-1)&&f?.id===id&&f.reservedAt!==null&&f.cancel.good===null&&f.cancel.evil===null,'Prenotazione non disponibile');
 const hostSide=sides.find(k=>pair[k].uid===hostUid);ok(hostSide,'Segnaposto host estraneo alla prenotazione');
 const node=s.membership.project.nodes.find(n=>n.id===s.plan.nodeId);
 const {allowFixtureOverride,...fixed}=node.scenario;
 const scenario=f.scenario.mode==='node'?fixed:f.scenario;
 // The offline engine uses the reservation ID; the online engine receives a
 // server-assigned distinct ID. Never derive either from a local draft.
 ok(source==='offline'?matchId===id:matchId!==id,'Identificativo battaglia non valido');
 const stored=s.battles?.[number-1];if(stored)ok(stored.source===source&&stored.matchId===matchId&&stored.hostSide===hostSide,'Collegamento già fissato');
 return {campaignId:s.membership.id,nodeId:s.plan.nodeId,projectRevision:s.plan.projectRevision,
  number,reservationId:id,source,matchId,hostSide,good:copy(pair.good),evil:copy(pair.evil),scenario:copy(scenario)};
}
export function bindNarrativeBattle(raw,{number,reservationId,source,matchId},actor,history=null){
 return fromReservation(raw,number,reservationId,source,matchId,uidOf(actor),history);
}
export function verifyNarrativeBinding(raw,b,history=null){
 ok(record(b)&&sides.includes(b.hostSide)&&record(b[b.hostSide]));
 const expected=fromReservation(raw,b.number,b.reservationId,b.source,b.matchId,b[b.hostSide].uid,history);
 ok(same(expected,b),'Collegamento battaglia superato o alterato');
 return expected;
}
export async function verifyNarrativeBattleRoster(binding,side,raw){
 ok(sides.includes(side));const ref=binding[side],v=await candidateRecord(raw,ref.snapshotId);
 ok(v.campaignId===binding.campaignId&&v.uid===ref.uid&&v.revision===ref.revision&&v.roster.data.bc===ref.faction,'Copia non corrispondente alla prenotazione');
 return copy(v.roster);
}
function roleSides(b){return [b.hostSide,b.hostSide==='good'?'evil':'good']}
function scorePair(b,host,guest){
 const max=b.scenario.mode==='custom'?custom.maxima(b.scenario.definition):{attacker:999,defender:999};
 ok(point(host,max.attacker)&&point(guest,max.defender),'Punteggio non valido');
 const [h,g]=roleSides(b),p={[h]:host,[g]:guest};
 return {campaignId:b.campaignId,nodeId:b.nodeId,projectRevision:b.projectRevision,number:b.number,matchId:b.matchId,
  source:b.source,goodUid:b.good.uid,evilUid:b.evil.uid,goodSnapshotId:b.good.snapshotId,evilSnapshotId:b.evil.snapshotId,goodPoints:p.good,evilPoints:p.evil};
}
function verifiedProof(raw,b,source,proof,history=null){
 const binding=verifyNarrativeBinding(raw,b,history);
 ok(binding.source===source&&same(proof?.binding,binding),'Prova estranea alla battaglia');
 return binding;
}
// Input is a server-projected final ONLINE room, not a browser assertion.
// The adapter must independently verify authenticated room membership and
// that both finish flags are durable; map its scenario to the frozen snapshot.
export function projectNarrativeOnlineResult(raw,b,proof,history=null){
 const binding=verifiedProof(raw,b,'online',proof,history);
 ok(exact(proof,['binding','from','to','battle'])&&exact(proof.battle,['id','scenario','finish','hostScore','guestScore']));
 const [h,g]=roleSides(binding),m=proof.battle;
 ok(proof.from===binding[h].uid&&proof.to===binding[g].uid&&m.id===binding.matchId&&same(m.scenario,binding.scenario));
 ok(exact(m.finish,roles)&&roles.every(k=>m.finish[k]===true),'Conferme online mancanti');
 return scorePair(binding,m.hostScore,m.guestScore);
}
// Input is two declarations stored independently by the verified UID.
// Disagreement is NOT a result. N4D handles exceptional resolutions.
export function projectNarrativeOfflineResult(raw,b,proof,history=null){
 const binding=verifiedProof(raw,b,'offline',proof,history);
 ok(exact(proof,['binding','declarations'])&&exact(proof.declarations,sides));
 for(const side of sides){
  const d=proof.declarations[side],ref=binding[side];
  ok(exact(d,['uid','revision','snapshotId','scenario','scoreFor','scoreAgainst'])&&d.uid===ref.uid&&d.revision===ref.revision&&d.snapshotId===ref.snapshotId&&same(d.scenario,binding.scenario));
 }
 const [h,g]=roleSides(binding),a=proof.declarations[h],z=proof.declarations[g];
 ok(a.scoreFor===z.scoreAgainst&&a.scoreAgainst===z.scoreFor,'Dichiarazioni offline discordanti');
 return scorePair(binding,a.scoreFor,z.scoreFor);
}
// Immutable result merge: identical retries return a copy; conflicts are
// rejected, whether for the same slot or another slot with the same match ID.
export function mergeNarrativeResult(raw,b,existing,proof){
 const next=b.source==='online'?projectNarrativeOnlineResult(raw,b,proof):projectNarrativeOfflineResult(raw,b,proof);
 const state=parseActiveNarrative(raw,true,true);aggregateFixtureResults(state.membership.project,state.plan,existing);const collisions=existing.filter(r=>r.number===next.number||r.matchId===next.matchId);
 if(collisions.length){ok(collisions.length===1&&same(collisions[0],next),'Risultato già registrato con dati differenti');return copy(existing)}
 return [...copy(existing),next];
}
// A receipt is only a projection of a verified, already durable roster
// transition. This helper never writes a new roster or unlocks a reservation.
export async function verifyNarrativePostReceipt(raw,b,proof,actor,receipt,nextRaw,history=null){
 const binding=verifyNarrativeBinding(raw,b,history),side=actorSide(binding,actor);
 const result=b.source==='online'?projectNarrativeOnlineResult(raw,b,proof,history):projectNarrativeOfflineResult(raw,b,proof,history);
 const other=side==='good'?'evil':'good',ref=binding[side];
 ok(exact(receipt,['matchId','uid','previousSnapshotId','snapshotId','revision','scoreFor','scoreAgainst','at'])&&receipt.matchId===binding.matchId&&receipt.uid===ref.uid&&receipt.previousSnapshotId===ref.snapshotId&&valid(receipt.snapshotId,ID)&&receipt.revision===ref.revision+1&&receipt.scoreFor===result[side+'Points']&&receipt.scoreAgainst===result[other+'Points']&&int(receipt.at,0,Number.MAX_SAFE_INTEGER));
 const v=await candidateRecord(nextRaw,receipt.snapshotId);
 ok(v.campaignId===binding.campaignId&&v.uid===ref.uid&&v.revision===receipt.revision&&v.previous===ref.snapshotId&&v.roster.data.bc===ref.faction,'Ricevuta e copia non corrispondenti');
 const d=v.roster.data,units=[...(d.h||[]),...(d.t||[]),...(d.wand&&d.ex?.w?[d.ex.w]:[])];
 ok(!d.recruitment&&!d.commandSuccession?.pending&&!units.some(u=>u.inj||u.injTreatment||u.advPending>0||u.lvUp),'Dopobattaglia non concluso');
 return copy(receipt);
}
