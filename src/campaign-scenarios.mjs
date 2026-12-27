// Shared catalogue definitions are data only. No battle engine changes.
import C from '../www/js/custom-scenarios.js';
// Stable IDs correspond to the existing online engine’s indices (1–18).
export const STANDARD_SCENARIOS=Object.freeze(["Chance Encounter", "Show of Strength", "The Wolves Attack", "Fog of War", "Tame the Beast", "Rescue", "Relic of Ages Past", "Seize Ground", "Sites of Power", "Plunder the Supplies", "Hoard of Treasures", "Scavenge the Battlefield", "Secure the Area", "Stand Your Ground", "Hold the Line", "Defend the Gate", "Seize the Outpost", "Baggage Train"]);
const allStandardIndices=()=>STANDARD_SCENARIOS.map((_,i)=>i+1);
const validIndex=i=>Number.isInteger(i)&&i>=1&&i<=STANDARD_SCENARIOS.length;
// Only confirmed standard scenarios between the selected opponents count.
// Custom scenarios with a standard name are distinguished by the definition hash.
export async function confirmedStandardIndex(reservation,room){
 if(reservation?.state!=='reserved'||reservation.cancelFrom||reservation.cancelTo)return null;
 if(reservation.offline){
  const a=reservation.offline[reservation.from],b=reservation.offline[reservation.to];
  if(!a||!b||a.scenario!==b.scenario||a.scenarioKey!==b.scenarioKey||a.scoreFor!==b.scoreAgainst||a.scoreAgainst!==b.scoreFor)return null;
  const index=STANDARD_SCENARIOS.indexOf(a.scenario)+1;
  if(!validIndex(index))return null;
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify({definition:null,scenario:a.scenario})));
  const hash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
  return hash===a.scenarioKey?index:null;
 }
 if(!room?.battle?.finish?.host||!room.battle.finish.guest)return null;
 const scenario=room.setup?.scenario;
 return scenario?.mode!=='none'&&validIndex(scenario?.index)?scenario.index:null;
}
// The three six-entry tables match the engine's existing order. A custom
// group is a validated, independent subset of the same stable indices.
export function standardGroupIndices(group='all'){
 if(group==='all')return allStandardIndices();
 if(['table1','table2','table3'].includes(group)){
  const start=(Number(group.slice(-1))-1)*6;
  return allStandardIndices().slice(start,start+6);
 }
 if(!Array.isArray(group)||!group.length||group.length>STANDARD_SCENARIOS.length||new Set(group).size!==group.length||group.some(i=>!validIndex(i)))throw Error('Seleziona almeno uno scenario valido per il gruppo di sorteggio.');
 return [...group].sort((a,b)=>a-b);
}
export function standardDrawPool(played=[],group='all'){
 if(!Array.isArray(played)||played.some(i=>!validIndex(i)))throw Error('Storico scenari non valido.');
 const used=new Set(played),all=standardGroupIndices(group),unused=all.filter(i=>!used.has(i));
 return {pool:unused.length?unused:all,playedCount:all.length-unused.length,fallback:!unused.length};
}
// Rejection sampling for any eligible pool avoids modulo bias; no Math.random.
export function drawFromStandardPool(pool,readByte=()=>crypto.getRandomValues(new Uint8Array(1))[0]){
 if(!Array.isArray(pool)||!pool.length||new Set(pool).size!==pool.length||pool.some(i=>!validIndex(i)))throw Error('Gruppo scenari non valido.');
 const count=pool.length,limit=256-256%count;
 for(let attempt=0;attempt<128;attempt++){
  const byte=readByte();
  if(!Number.isInteger(byte)||byte<0||byte>255)throw Error('Sorteggio non disponibile.');
  if(byte<limit)return pool[byte%count];
 }
 throw Error('Sorteggio non disponibile. Riprova.');
}
export function mixedDrawPool(played=[],group='all',catalogue=[]){
 const slots=catalogue.filter(r=>!r.invalid&&r.definition).map(r=>'custom:'+r.slot);
 const all=group==='mixed'?allStandardIndices().concat(slots):Array.isArray(group)?[...group]:standardGroupIndices(group);
 if(!all.length||all.length>58||new Set(all).size!==all.length||all.some(x=>!validIndex(x)&&!slots.includes(x)))throw Error('Seleziona almeno uno scenario valido per il gruppo di sorteggio.');
 const unused=all.filter(x=>!played.includes(x));
 return {pool:unused.length?unused:all,playedCount:all.length-unused.length,fallback:!unused.length};
}
export function drawMixed(pool,readByte=()=>crypto.getRandomValues(new Uint8Array(1))[0]){
 if(!Array.isArray(pool)||!pool.length||pool.length>58||new Set(pool).size!==pool.length||pool.some(x=>!validIndex(x)&&!(typeof x==='string'&&/^custom:s(?:[1-9]|[1-3][0-9]|40)$/.test(x))))throw Error('Gruppo scenari non valido.');
 const limit=256-256%pool.length;
 for(let i=0;i<128;i++){const b=readByte();if(!Number.isInteger(b)||b<0||b>255)throw Error('Sorteggio non valido.');if(b<limit)return pool[b%pool.length];}
 throw Error('Sorteggio non disponibile.');
}
export function drawStandardScenario(readByte){
 return drawFromStandardPool(allStandardIndices(),readByte);
}
export const MAX_CATALOGUE=40,MAX_SCENARIO_BYTES=32768;
const bytes=s=>new TextEncoder().encode(s).length;
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const exact=(v,keys,optional=[])=>{if(!plain(v)||keys.some(k=>!Object.hasOwn(v,k))||Object.keys(v).some(k=>!keys.includes(k)&&!optional.includes(k)))throw Error('Campi scenario non validi.');};
const textSafe=v=>{if(typeof v==='string'&&/[\x00-\x08\x0B-\x1F\x7F]/.test(v))throw Error('Caratteri di controllo non consentiti.');if(v&&typeof v==='object')for(const x of Object.values(v))textSafe(x);};
export function normalizeCampaignScenario(value){
 exact(value,['format','version','id','name','description','ending','criteria','rules'],['influence']);
 const e=value.ending;
 exact(e,['type',...({turns:['turns'],broken:['d6'],objective:['text'],custom:['text']}[e?.type]||[])]);
 if(!Array.isArray(value.criteria)||value.criteria.length>50)throw Error('Criteri scenario non validi.');
 for(const c of value.criteria){
  const extra={fixed:['points'],progressive:['levels'],cumulative:['points','limit'],perTurn:['points','limit']}[c?.type]||[];
  exact(c,['label','side','type',...extra]);
  if(c.type==='progressive'){
   if(!Array.isArray(c.levels)||c.levels.length>30)throw Error('Livelli non validi.');
   for(const l of c.levels)exact(l,['label','points']);
  }
 }
 if(Object.hasOwn(value,'influence')){
  exact(value.influence,['mode','table']);
  exact(value.influence.table,value.influence.mode==='extended'?['majorLoss','loss','draw','win','majorWin']:['loss','draw','win']);
 }
 textSafe(value);
 const definition=C.normalize(value),maxima=C.maxima(definition);
 if(maxima.attacker>999||maxima.defender>999)throw Error('Massimo 999 PV per ruolo nelle campagne online.');
 if(bytes(JSON.stringify(definition))>MAX_SCENARIO_BYTES)throw Error('Scenario troppo grande (massimo 32 KB).');
 return {definition,maxima};
}
export function parseCampaignScenario(text){
 if(typeof text!=='string'||bytes(text)>MAX_SCENARIO_BYTES)throw Error('File scenario non valido (massimo 32 KB).');
 let raw;try{raw=JSON.parse(text);}catch{throw Error('JSON scenario non valido.');}
 return normalizeCampaignScenario(raw);
}
export function catalogueRows(raw){
 if(raw==null)return [];
 if(!plain(raw)||Object.keys(raw).length>MAX_CATALOGUE)throw Error('Libreria condivisa non valida.');
 return Object.entries(raw).map(([slot,record])=>{
  if(!/^s(?:[1-9]|[1-3][0-9]|40)$/.test(slot))throw Error('Posizione scenario non valida.');
  try{
   exact(record,['by','at','payload']);
   if(typeof record.by!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(record.by)||!Number.isSafeInteger(record.at)||record.at<0)throw Error('Metadati non validi.');
   const {definition,maxima}=parseCampaignScenario(record.payload);
   if(JSON.stringify(definition)!==record.payload)throw Error('Definizione non canonica.');
   return {slot,by:record.by,at:record.at,definition,maxima};
  }catch{return {slot,invalid:true};}
 }).sort((a,b)=>Number(a.slot.slice(1))-Number(b.slot.slice(1)));
}
// Official protocol v2: the immutable published slot AND exact canonical payload.
export function customOfficialScenario(record){
 if(!record||(!Object.hasOwn(record,'customScenarioSlot')&&!Object.hasOwn(record,'customScenarioPayload')))return null;
 const slot=record.customScenarioSlot,payload=record.customScenarioPayload;
 if(typeof slot!=='string'||!/^s(?:[1-9]|[1-3][0-9]|40)$/.test(slot)||record.scenarioIndex!==undefined)throw Error('Scenario concordato non valido.');
 const {definition,maxima}=parseCampaignScenario(payload);
 if(JSON.stringify(definition)!==payload)throw Error('Definizione concordata non canonica.');
 return {slot,definition,maxima};
}
export function nextCatalogueSlot(rows){
 const used=new Set(rows.map(x=>x.slot));for(let i=1;i<=MAX_CATALOGUE;i++)if(!used.has("s"+i))return "s"+i;
 throw Error('Libreria campagna piena: massimo 40 pubblicazioni.');
}

// Proposals reuse the validated immutable definition; review is separate.
export function proposalRows(raw){
 if(raw==null)return [];
 if(!plain(raw)||Object.keys(raw).length>MAX_CATALOGUE)throw Error('Registro proposte non valido.');
 return Object.entries(raw).map(([slot,record])=>{
  if(!/^s(?:[1-9]|[1-3][0-9]|40)$/.test(slot))throw Error('Posizione proposta non valida.');
  try{
   exact(record,['by','at','payload'],['decision']);
   const row=catalogueRows({[slot]:{by:record.by,at:record.at,payload:record.payload}})[0];
   if(row.invalid)throw Error('Definizione non valida.');
   if(!Object.hasOwn(record,'decision'))return {...row,state:'pending'};
   const d=record.decision;exact(d,['state','by','at','slot','reason']);
   if(!['approved','rejected'].includes(d.state)||typeof d.by!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(d.by)||d.by===row.by||!Number.isSafeInteger(d.at)||d.at<row.at||typeof d.reason!=='string'||d.reason.length>240||!d.reason.trim()||(d.state==='approved'?!/^s(?:[1-9]|[1-3][0-9]|40)$/.test(d.slot):d.slot!==''))throw Error('Decisione non valida.');
   textSafe(d.reason);return {...row,state:d.state,decision:{...d}};
  }catch{return {slot,invalid:true};}
 }).sort((a,b)=>Number(a.slot.slice(1))-Number(b.slot.slice(1)));
}
export function normalizeProposalReason(reason){
 if(typeof reason!=='string'||!reason.trim()||reason.trim().length>240)throw Error('Inserisci una motivazione (1–240 caratteri).');
 textSafe(reason);return reason.trim();
}
