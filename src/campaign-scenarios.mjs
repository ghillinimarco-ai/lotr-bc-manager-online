// Shared catalogue definitions are data only. No battle engine changes.
import C from '../www/js/custom-scenarios.js';
// Stable IDs correspond to the existing online engine’s indices (1–18).
export const STANDARD_SCENARIOS=Object.freeze(["Chance Encounter", "Show of Strength", "The Wolves Attack", "Fog of War", "Tame the Beast", "Rescue", "Relic of Ages Past", "Seize Ground", "Sites of Power", "Plunder the Supplies", "Hoard of Treasures", "Scavenge the Battlefield", "Secure the Area", "Stand Your Ground", "Hold the Line", "Defend the Gate", "Seize the Outpost", "Baggage Train"]);
// Draw uniformly from the existing 18 standard indices. Rejection sampling
// avoids modulo bias; no Math.random fallback if secure entropy is unavailable.
export function drawStandardScenario(readByte=()=>crypto.getRandomValues(new Uint8Array(1))[0]){
 const count=STANDARD_SCENARIOS.length,limit=256-256%count;
 for(let attempt=0;attempt<128;attempt++){
  const byte=readByte();
  if(!Number.isInteger(byte)||byte<0||byte>255)throw Error('Sorteggio non disponibile.');
  if(byte<limit)return byte%count+1;
 }
 throw Error('Sorteggio non disponibile. Riprova.');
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
