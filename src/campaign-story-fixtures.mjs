/* N4A: pure planning/aggregation, NEVER an authorization or storage endpoint.
 * Membership, history, locks and result evidence must be verified by the future
 * server adapter. A planned pair is not an official reservation or consent.
 * No I/O, no writes, no progression, no branch transition. */
import {remoteProject,projectView,sideForFaction} from './campaign-story-domain.mjs';
const UID=/^[A-Za-z0-9_-]{1,128}$/, ID=/^[a-f0-9]{32}$/;
const ok=(v,m)=>{if(!v)throw Error(m)};
const rec=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const exact=(v,k)=>rec(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const valid=(v,re)=>typeof v==='string'&&re.test(v)&&!['__proto__','constructor','prototype'].includes(v);
const int=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b;
const clone=v=>JSON.parse(JSON.stringify(v));
const pairKeys=['good','evil'],companyKeys=['uid','side','faction','revision','snapshotId'];
function companyRef(v,side){
 ok(exact(v,companyKeys)&&valid(v.uid,UID)&&v.side===side&&sideForFaction(v.faction)===side&&int(v.revision,1,2147483647)&&valid(v.snapshotId,ID),'Copia compagnia non valida');return clone(v);
}
function actorMember(members,actor){
 ok(rec(actor)&&valid(actor.uid,UID)&&actor.verified===true&&actor.allowlisted===true&&actor.accountClosed===false,'Account non autorizzato');
 const m=members.find(x=>x.uid===actor.uid);ok(m?.state==='active','Partecipante non attivo');return m;
}
function eligible(members){
 ok(Array.isArray(members),'Membri non disponibili');const ids=new Set(),snapshots=new Set(),players=[];
 for(const m of members){
  ok(rec(m)&&valid(m.uid,UID)&&!ids.has(m.uid)&&['player','observer','organizer'].includes(m.kind)&&['active','withdrawn','expelled','closed'].includes(m.state)&&typeof m.admin==='boolean','Membro non valido');ids.add(m.uid);
  if(m.state!=='active'||m.kind!=='player'||m.company===null)continue;
  const c=companyRef({uid:m.uid,...m.company},m.company?.side);ok(c.uid===m.uid&&!snapshots.has(c.snapshotId),'Copia compagnia duplicata');snapshots.add(c.snapshotId);players.push(c);
 }
 ok(players.length<=20,'Limite giocatori attivi superato');return players.sort((a,b)=>a.uid<b.uid?-1:a.uid>b.uid?1:0);
}
function encounter(project,plan){
 const p=remoteProject(project),n=p.nodes.find(x=>x.id===plan.nodeId);
 ok(n?.type==='encounter'&&plan.projectRevision===p.revision,'Nodo o revisione progetto non disponibile');return n;
}
function counts(slots){
 const players=new Map(),pairs=new Map();
 for(const s of slots){if(!s.pair)continue;const {good,evil}=s.pair;for(const x of [good,evil])players.set(x.uid,(players.get(x.uid)||0)+1);const key=good.uid+'|'+evil.uid;pairs.set(key,(pairs.get(key)||0)+1);}
 return {players,pairs};
}
export function checkFixturePlan(project,source,extended=false){
 ok(exact(source,['campaignId','nodeId','projectRevision','revision','slots'])&&valid(source.campaignId,ID)&&int(source.revision,1,2147483647),'Piano non valido');
 const n=encounter(project,source);ok(Array.isArray(source.slots)&&source.slots.length>=n.battles&&source.slots.length<=n.battles+(extended&&n.tie.mode==='extraBattle'?n.tie.maxExtra:0),'Numero slot non valido');
 const slots=source.slots.map((s,i)=>{
  ok(exact(s,['number','pair'])&&s.number===i+1,'Slot non valido');if(s.pair===null)return {number:s.number,pair:null};
  ok(exact(s.pair,pairKeys),'Abbinamento non valido');const good=companyRef(s.pair.good,'good'),evil=companyRef(s.pair.evil,'evil');ok(good.uid!==evil.uid&&good.snapshotId!==evil.snapshotId,'Compagnie distinte richieste');return {number:s.number,pair:{good,evil}};
 });
 const sideByUid=new Map(),uidBySnapshot=new Map();for(const s of slots){if(!s.pair)continue;for(const x of Object.values(s.pair)){ok((!sideByUid.has(x.uid)||sideByUid.get(x.uid)===x.side)&&(!uidBySnapshot.has(x.snapshotId)||uidBySnapshot.get(x.snapshotId)===x.uid),'Schieramento o copia storica incoerente');sideByUid.set(x.uid,x.side);uidBySnapshot.set(x.snapshotId,x.uid);}}
 const c=counts(slots);ok([...c.players.values()].every(x=>x<=n.perPlayer)&&(n.repeatPairs||[...c.pairs.values()].every(x=>x===1)),'Limiti abbinamenti superati');
 return {...source,slots};
}
// Start from the trusted shared path only; the caller cannot supply an arbitrary node.
export function openFixturePlan({campaignId,project,history,members,actor}){
 const players=eligible(members),m=actorMember(members,actor);ok(m.admin===true,'Amministratore richiesto');
 const p=remoteProject(project),view=projectView({...actor,member:m},p,history),n=p.nodes.find(x=>x.id===view.current);
 ok(n?.type==='encounter','Il percorso ha raggiunto un finale');ok(players.some(x=>x.side==='good')&&players.some(x=>x.side==='evil'),'Serve almeno una compagnia approvata per schieramento');
 return checkFixturePlan(p,{campaignId,nodeId:n.id,projectRevision:p.revision,revision:1,slots:Array.from({length:n.battles},(_,i)=>({number:i+1,pair:null}))});
}
function candidates(n,plan,players,unavailable){
 ok(Array.isArray(unavailable)&&unavailable.every(x=>valid(x,UID)),'Disponibilità non valida');const blocked=new Set(unavailable),c=counts(plan.slots),pairs=[];
 for(const good of players.filter(x=>x.side==='good'))for(const evil of players.filter(x=>x.side==='evil')){
  const a=c.players.get(good.uid)||0,b=c.players.get(evil.uid)||0,repeats=c.pairs.get(good.uid+'|'+evil.uid)||0;
  if(blocked.has(good.uid)||blocked.has(evil.uid)||a>=n.perPlayer||b>=n.perPlayer||(!n.repeatPairs&&repeats))continue;
  pairs.push({good,evil,rank:[Math.max(a,b),a+b,repeats]});
 }
 return pairs.sort((a,b)=>a.rank[0]-b.rank[0]||a.rank[1]-b.rank[1]||a.rank[2]-b.rank[2]);
}
export function eligibleFixturePairs(project,source,members,unavailable=[],extended=false){
 const plan=checkFixturePlan(project,source,extended),n=encounter(project,plan);if(plan.slots.every(s=>s.pair!==null))return [];
 return candidates(n,plan,eligible(members),unavailable).map(({good,evil})=>({good,evil}));
}
// Feasibility diagnostic for a *snapshot* of available players. Max flow with
// integral residual capacities, bounded by 40 slots (not a greedy estimate).
// A shortfall is informational: future availability or an authorized N4D
// exception may change it. This never creates, reserves or excludes a slot.
export function fixtureCapacity(project,source,members,unavailable=[]){
 const plan=checkFixturePlan(project,source),n=encounter(project,plan),players=eligible(members),list=candidates(n,plan,players,unavailable),c=counts(plan.slots);
 const assigned=plan.slots.filter(s=>s.pair!==null).length,remaining=n.battles-assigned;
 const edges=Array.from({length:players.length+2},()=>[]),index=new Map(players.map((p,i)=>[p.uid,i+1])),sink=edges.length-1;
 function link(a,b,cap){const f={to:b,cap,back:edges[b].length},r={to:a,cap:0,back:edges[a].length};edges[a].push(f);edges[b].push(r);}
 for(const p of players){const cap=n.perPlayer-(c.players.get(p.uid)||0);if(cap>0){const id=index.get(p.uid);if(p.side==='good')link(0,id,cap);else link(id,sink,cap);}}
 for(const {good,evil} of list)link(index.get(good.uid),index.get(evil.uid),n.repeatPairs?remaining:1);
 let additional=0;
 while(additional<remaining){
  const prev=Array(edges.length).fill(null),q=[0];prev[0]=[-1,-1];
  for(let i=0;i<q.length&&!prev[sink];i++)for(let j=0;j<edges[q[i]].length;j++){const e=edges[q[i]][j];if(e.cap>0&&!prev[e.to]){prev[e.to]=[q[i],j];q.push(e.to);}}
  if(!prev[sink])break;
  let amount=remaining-additional;for(let v=sink;v!==0;){const [u,j]=prev[v];amount=Math.min(amount,edges[u][j].cap);v=u;}
  for(let v=sink;v!==0;){const [u,j]=prev[v],e=edges[u][j];e.cap-=amount;edges[v][e.back].cap+=amount;v=u;}additional+=amount;
 }
 return {assigned,remaining,additional,shortfall:remaining-additional};
}
// Optimistic domain guard only: persistence must use CAS and recheck actual locks.
export function planFixturePair({project,source,expected,members,actor,number,goodUid,evilUid,unavailable=[],random,extended=false}){
 const plan=checkFixturePlan(project,source,extended),n=encounter(project,plan),players=eligible(members),m=actorMember(members,actor);
 ok(int(expected,1,2147483646)&&expected===plan.revision,'Piano aggiornato: ricarica');ok(int(number,1,plan.slots.length)&&plan.slots[number-1].pair===null,'Slot occupato o non valido');
 const list=candidates(n,plan,players,unavailable);let chosen;
 if(n.pairing==='random'){
  ok(m.admin===true&&goodUid===undefined&&evilUid===undefined&&typeof random==='function','Sorteggio riservato all’amministrazione');ok(list.length>0,'Nessuna coppia disponibile');
  const best=list.filter(x=>x.rank.every((k,i)=>k===list[0].rank[i])),r=random();ok(typeof r==='number'&&Number.isFinite(r)&&r>=0&&r<1,'Entropia non valida');chosen=best[Math.floor(r*best.length)];
 }else{
  if(n.pairing==='manual')ok(m.admin===true,'Abbinamento manuale riservato all’amministrazione');
  else ok(m.kind==='player'&&(m.uid===goodUid||m.uid===evilUid),'Solo un giocatore coinvolto può proporre la coppia');
  chosen=list.find(x=>x.good.uid===goodUid&&x.evil.uid===evilUid);ok(chosen,'Coppia Bene/Male non disponibile');
 }
 plan.slots[number-1].pair={good:clone(chosen.good),evil:clone(chosen.evil)};plan.revision++;return checkFixturePlan(project,plan,extended);
}
// Only removes a planning proposal; it cannot cancel an official reservation.
export function removePlannedPair({project,source,expected,members,actor,number}){
 const plan=checkFixturePlan(project,source),n=encounter(project,plan);eligible(members);const m=actorMember(members,actor);
 ok(int(expected,1,2147483646)&&expected===plan.revision,'Piano aggiornato: ricarica');ok(int(number,1,n.battles),'Slot non valido');const s=plan.slots[number-1];
 ok(s.pair&&(m.admin===true||n.pairing==='free'&&[s.pair.good.uid,s.pair.evil.uid].includes(m.uid)),'Rimozione proposta non consentita');s.pair=null;plan.revision++;return checkFixturePlan(project,plan);
}
const resultKeys=['campaignId','nodeId','projectRevision','number','matchId','source','goodUid','evilUid','goodSnapshotId','evilSnapshotId','goodPoints','evilPoints'];
function points(a,b,t){
 const d=a-b;if(d===0)return t.points.draw;
 if(t.scale===5&&Math.abs(d)>=t.threshold)return t.points[d>0?'majorWin':'majorLoss'];return t.points[d>0?'win':'loss'];
}
// Evidence is a projection of a uniquely finalized official ledger entry, NEVER
// a user request. This function checks binding/deduplication, not double confirmation.
// This first milestone accepts actual official results only; N4D adds separately
// typed administrative exceptions and extra battles. No result or branch written.
export function aggregateFixtureResults(project,source,evidence){
 const plan=checkFixturePlan(project,source),n=encounter(project,plan);ok(Array.isArray(evidence)&&evidence.length<=n.battles,'Troppi risultati');
 const seenSlots=new Set(),seenMatches=new Set(),totals={good:0,evil:0};
 for(const r of evidence){
  ok(exact(r,resultKeys)&&r.campaignId===plan.campaignId&&r.nodeId===plan.nodeId&&r.projectRevision===plan.projectRevision&&int(r.number,1,n.battles)&&valid(r.matchId,UID)&&['online','offline'].includes(r.source)&&int(r.goodPoints,0,999)&&int(r.evilPoints,0,999),'Risultato non valido');
  ok(!seenSlots.has(r.number)&&!seenMatches.has(r.matchId),'Risultato duplicato');const pair=plan.slots[r.number-1].pair;
  ok(pair&&pair.good.uid===r.goodUid&&pair.evil.uid===r.evilUid&&pair.good.snapshotId===r.goodSnapshotId&&pair.evil.snapshotId===r.evilSnapshotId,'Risultato estraneo allo slot');
  seenSlots.add(r.number);seenMatches.add(r.matchId);
  const a=r.goodPoints,b=r.evilPoints,t=n.aggregation;
  if(t.mode==='wins'){totals.good+=Number(a>b);totals.evil+=Number(b>a)}
  else if(t.mode==='victoryPoints'){totals.good+=a;totals.evil+=b}
  else{totals.good+=points(a,b,t);totals.evil+=points(b,a,t)}
 }
 const complete=seenSlots.size===n.battles, outcome=!complete?null:totals.good>totals.evil?'good':totals.evil>totals.good?'evil':'draw';
 return {mode:n.aggregation.mode,confirmed:seenSlots.size,required:n.battles,totals,complete,outcome,tieAction:outcome==='draw'?clone(n.tie):null};
}
