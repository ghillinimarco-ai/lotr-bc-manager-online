/* Local ranking rule presets: no campaign IDs, members, cloud writes or executable rules. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./campaign-ranking.js'));
 else root.BCCampaignRulePresets=factory(root.BCCampaignRanking);
})(typeof globalThis!=='undefined'?globalThis:this,function(R){
 'use strict';
 const FORMAT='bc-campaign-ranking-preset',FULL='bc-campaign-regulation-preset',VERSION=1,MAX=40,MAX_BYTES=32768;
 const fields=['scale','threshold','majorLoss','loss','draw','win','majorWin','method','bestN','minPlayed','replacement','tie1','tie2','tie3','tie4','honorRoll'];
 function exact(obj,keys){
  if(!obj||typeof obj!=='object'||Array.isArray(obj)||Object.getPrototypeOf(obj)!==Object.prototype||Object.keys(obj).length!==keys.length||keys.some(k=>!Object.hasOwn(obj,k)))throw Error('Struttura modello non valida.');
 }
 function name(value){
  if(typeof value!=='string')throw Error('Nome modello non valido.');
  const s=value.trim();
  if(!s||s.length>80||/[<>\x00-\x1f\x7f]/.test(s))throw Error('Nome modello non valido (massimo 80 caratteri, solo testo).');
  return s;
 }
 function create(title,settings,narrativeRules,scenarioPreference){
  const p={format:narrativeRules===undefined?FORMAT:FULL,version:VERSION,name:name(title),settings:R.normalizeSettings(settings)};
  if(narrativeRules!==undefined)p.narrativeRules=R.normalizeNarrativeRules(narrativeRules);
  if(narrativeRules!==undefined&&scenarioPreference!==undefined)p.scenarioPreference=R.normalizeScenarioPreference(scenarioPreference);
  return p;
 }
 function normalize(value){
  const full=value?.format===FULL;
  exact(value,full?['format','version','name','settings','narrativeRules',...(Object.hasOwn(value,'scenarioPreference')?['scenarioPreference']:[])]:['format','version','name','settings']);
  if(![FORMAT,FULL].includes(value.format)||value.version!==VERSION)throw Error('Formato o versione del modello non supportati.');
  exact(value.settings,fields);
  const preset=create(value.name,R.settingsFromVersion(value.settings),full?value.narrativeRules:undefined,full?value.scenarioPreference:undefined);
  if((full&&value.narrativeRules!==preset.narrativeRules)||fields.some(k=>value.settings[k]!==preset.settings[k]))throw Error('Impostazioni del modello non canoniche.');
  return preset;
 }
 function parse(text){
  if(typeof text!=='string'||new TextEncoder().encode(text).length>MAX_BYTES)throw Error('File modello non valido o troppo grande.');
  let value;try{value=JSON.parse(text);}catch{throw Error('Il file non contiene JSON valido.');}
  if(value?.format===FORMAT&&new TextEncoder().encode(text).length>16384)throw Error('File modello classifica troppo grande.');
  return normalize(value);
 }
 const serialize=p=>JSON.stringify(normalize(p),null,2)+'\n';
 function archive(storage,uid){
  if(typeof uid!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(uid))throw Error('Account non valido.');
  const key='bc.campaign.ranking.presets.v1.'+uid;
  const folded=s=>s.toLocaleLowerCase('it-IT');
  function list(){
   const raw=storage.getItem(key);if(raw===null)return [];
   if(typeof raw!=='string'||raw.length>MAX*MAX_BYTES)throw Error('Archivio modelli non valido.');
   let rows;try{rows=JSON.parse(raw);}catch{throw Error('Archivio modelli non valido.');}
   if(!Array.isArray(rows)||rows.length>MAX)throw Error('Archivio modelli non valido.');
   const seen=new Set();return rows.map(p=>{const s=normalize(p),id=folded(s.name);if(seen.has(id))throw Error('Modelli duplicati nell’archivio.');seen.add(id);return s;});
  }
  function save(p){
   const next=normalize(p),rows=list();
   if(rows.some(x=>folded(x.name)===folded(next.name)))throw Error('Esiste già un modello con questo nome. Nessun dato sovrascritto.');
   if(rows.length>=MAX)throw Error('Archivio pieno: massimo '+MAX+' modelli.');
   storage.setItem(key,JSON.stringify([...rows,next]));return next;
  }
  function remove(title){
   const rows=list(),next=rows.filter(x=>x.name!==title);
   if(rows.length===next.length)throw Error('Modello non trovato.');
   storage.setItem(key,JSON.stringify(next));
  }
  return Object.freeze({list,save,remove,get:title=>list().find(p=>p.name===title)||null});
 }
 return Object.freeze({MAX_BYTES,create,normalize,parse,serialize,archive});
});
