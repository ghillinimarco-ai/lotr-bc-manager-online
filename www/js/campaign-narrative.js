/* Narrative campaign project schema v1. Pure local data: no authentication,
 * Firebase, storage, battle creation, scoring or progression side effects.
 * N3 must enforce canonical data, visibility and reached path server-side. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./custom-scenarios.js'));
 else root.BCCampaignNarrative=factory(root.BCCustomScenarios);
})(typeof globalThis!=='undefined'?globalThis:this,function(C){
 'use strict';
 const FORMAT='bc-campaign-narrative-project',VERSION=1;
 const LIMITS=Object.freeze({nodes:64,battles:40,extra:5,bytes:262144,scenarioBytes:32768,title:80,description:1500,revision:2147483647});
 const ASSETS=Object.freeze(['cover','overview','battles','chronicle','company','ranking','manage','create','join','offline','notifications','return-campaigns']);
 const fail=(where,msg)=>{throw Error(where+': '+msg);};
 const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
 function exact(v,fields,where){
  if(!plain(v)||Object.keys(v).length!==fields.length||fields.some(k=>!Object.hasOwn(v,k)))fail(where,'campi non validi o non consentiti');
 }
 function option(v,choices,w){if(!choices.includes(v))fail(w,'opzione non valida');return v;}
 function integer(v,min,max,w){if(!Number.isSafeInteger(v)||v<min||v>max)fail(w,'numero non valido ('+min+'–'+max+')');return v;}
 function bool(v,w){if(typeof v!=='boolean')fail(w,'valore non valido');return v;}
 function id(v,w){if(typeof v!=='string'||!/^[a-zA-Z0-9_-]{1,64}$/.test(v)||['__proto__','prototype','constructor'].includes(v))fail(w,'identificativo non valido');return v;}
 function text(v,max,w,required=false){
  if(typeof v!=='string'||v.length>max||/[<>\x00-\x08\x0b-\x1f\x7f]/.test(v)||required&&!v.trim())fail(w,'testo non valido (massimo '+max+' caratteri)');
  return v.trim();
 }
 const bytes=s=>new TextEncoder().encode(s).length;
 // Strict equality for normalized JSON, independent of object key order.
 function equal(a,b){
  if(a===b)return true;
  if(Array.isArray(a))return Array.isArray(b)&&a.length===b.length&&a.every((x,i)=>equal(x,b[i]));
  if(!plain(a)||!plain(b))return false;
  const keys=Object.keys(a);return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]));
 }
 function safeScenario(v,w){
  if(!C)fail(w,'motore scenari non disponibile');
  const definition=C.normalize(v);
  // Only the canonical engine fields, no extensions/account/room IDs.
  // Influence is required in a project snapshot; the editor will normalize it.
  if(!equal(definition,v))fail(w,'definizione scenario non canonica');
  const scan=x=>{if(typeof x==='string'&&/[\x00-\x08\x0b-\x1f\x7f]/.test(x))fail(w,'caratteri di controllo');if(x&&typeof x==='object')Object.values(x).forEach(scan);};
  scan(definition);
  const max=C.maxima(definition);
  if(max.attacker>999||max.defender>999||bytes(JSON.stringify(definition))>LIMITS.scenarioBytes)fail(w,'scenario oltre i limiti delle campagne online');
  return definition;
 }
 function scenario(v,w){
  if(!plain(v))fail(w,'scenario mancante');
  const mode=option(v.mode,['standard','custom','manual','random'],w);
  const base=['mode','allowFixtureOverride'];
  exact(v,mode==='standard'?[...base,'index']:mode==='custom'?[...base,'revision','definition']:base,w);
  const out={mode,allowFixtureOverride:bool(v.allowFixtureOverride,w)};
  if(mode==='standard')out.index=integer(v.index,1,18,w);
  if(mode==='custom'){out.revision=integer(v.revision,1,LIMITS.revision,w);out.definition=safeScenario(v.definition,w);}
  return out;
 }
 function image(v,w){
  if(!plain(v))fail(w,'immagine mancante');
  const kind=option(v.kind,['none','builtIn','local'],w);
  exact(v,kind==='none'?['kind']:kind==='builtIn'?['kind','asset']:['kind','digest'],w);
  if(kind==='none')return {kind};
  if(kind==='builtIn')return {kind,asset:option(v.asset,ASSETS,w)};
  // A local reference only, never a URL, file path, Base64 or cloud upload.
  if(typeof v.digest!=='string'||!/^[a-f0-9]{64}$/.test(v.digest))fail(w,'riferimento immagine locale non valido');
  return {kind,digest:v.digest};
 }
 function aggregation(v,w){
  if(!plain(v))fail(w,'aggregazione mancante');
  const mode=option(v.mode,['wins','narrativePoints','victoryPoints'],w);
  if(mode!=='narrativePoints'){exact(v,['mode'],w);return {mode};}
  exact(v,['mode','scale','threshold','points'],w);
  const scale=option(v.scale,[3,5],w),keys=scale===3?['loss','draw','win']:['majorLoss','loss','draw','win','majorWin'];
  if(scale===3&&v.threshold!==null)fail(w,'soglia non prevista con tre esiti');
  const threshold=scale===5?integer(v.threshold,1,999,w):null;
  exact(v.points,keys,w);
  const points=Object.fromEntries(keys.map(k=>[k,integer(v.points[k],-99,99,w+'.'+k)]));
  if(keys.some((k,i)=>i>0&&points[k]<points[keys[i-1]]))fail(w,'punti non ordinati dalla sconfitta alla vittoria');
  return {mode,scale,threshold,points};
 }
 function tie(v,w){
  if(!plain(v))fail(w,'pareggio mancante');
  const mode=option(v.mode,['branch','extraBattle','admin'],w);
  exact(v,mode==='extraBattle'?['mode','maxExtra','fallback']:['mode'],w);
  return mode==='extraBattle'?{mode,maxExtra:integer(v.maxExtra,1,LIMITS.extra,w),fallback:option(v.fallback,['branch','admin'],w)}:{mode};
 }
 const needsDraw=t=>t.mode==='branch'||t.mode==='extraBattle'&&t.fallback==='branch';
 function normalizeNode(v,i){
  const w='Nodo '+(i+1);
  if(!plain(v))fail(w,'struttura non valida');
  const type=option(v.type,['encounter','finale'],w);
  const base=['id','type','title','intro','image','position'];
  exact(v,type==='finale'?[...base,'winner']:[...base,'battles','pairing','perPlayer','repeatPairs','aggregation','tie','scenario','rulesText','outcomes','next'],w);
  exact(v.position,['x','y'],w+'.posizione');
  const n={id:id(v.id,w),type,title:text(v.title,LIMITS.title,w,true),intro:text(v.intro,LIMITS.description,w),image:image(v.image,w),position:{x:integer(v.position.x,-10000,10000,w),y:integer(v.position.y,-10000,10000,w)}};
  if(type==='finale')return {...n,winner:option(v.winner,['good','evil','neutral'],w)};
  const battles=integer(v.battles,1,LIMITS.battles,w+'.battaglie'),t=tie(v.tie,w+'.pareggio');
  const keys=needsDraw(t)?['good','evil','draw']:['good','evil'];
  exact(v.next,keys,w+'.collegamenti');
  exact(v.outcomes,keys,w+'.testi esito');
  return {...n,battles,pairing:option(v.pairing,['free','manual','random'],w),perPlayer:integer(v.perPlayer,1,battles,w+'.limite giocatore'),repeatPairs:bool(v.repeatPairs,w),aggregation:aggregation(v.aggregation,w+'.aggregazione'),tie:t,scenario:scenario(v.scenario,w+'.scenario'),rulesText:text(v.rulesText,LIMITS.description,w),outcomes:Object.fromEntries(keys.map(k=>[k,text(v.outcomes[k],LIMITS.description,w+'.'+k)])),next:Object.fromEntries(keys.map(k=>[k,id(v.next[k],w+'.'+k)]))};
 }
 function normalize(value){
  exact(value,['format','version','revision','title','visibility','root','nodes'],'Progetto');
  if(value.format!==FORMAT||value.version!==VERSION)fail('Progetto','formato o versione non supportati');
  if(!Array.isArray(value.nodes)||value.nodes.length<2||value.nodes.length>LIMITS.nodes)fail('Progetto','servono 2–'+LIMITS.nodes+' nodi');
  const out={format:FORMAT,version:VERSION,revision:integer(value.revision,1,LIMITS.revision,'Revisione'),title:text(value.title,LIMITS.title,'Titolo',true),visibility:option(value.visibility,['full','progressive'],'Visibilità'),root:id(value.root,'Radice'),nodes:value.nodes.map(normalizeNode).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)};
  const map=new Map(out.nodes.map(n=>[n.id,n]));
  if(map.size!==out.nodes.length)fail('Grafo','ID nodo duplicato');
  if(map.get(out.root)?.type!=='encounter')fail('Grafo','radice unica mancante o non è un incontro');
  for(const n of out.nodes)if(n.type==='encounter')for(const next of Object.values(n.next)){if(!map.has(next))fail('Grafo','collegamento inesistente: '+n.id+' → '+next);}
  const visiting=new Set(),done=new Set();
  function visit(key){
   if(visiting.has(key))fail('Grafo','ciclo rilevato: '+key);
   if(done.has(key))return;
   visiting.add(key);
   const n=map.get(key);if(n.type==='encounter')Object.values(n.next).forEach(visit);
   visiting.delete(key);done.add(key);
  }
  visit(out.root);
  if(done.size!==map.size)fail('Grafo','nodi non raggiungibili dalla radice: '+out.nodes.filter(n=>!done.has(n.id)).map(n=>n.id).join(', '));
  // Acyclic, all encounters have successors and every referenced ID exists:
  // every possible route therefore terminates in a finale.
  if(bytes(JSON.stringify(out))>LIMITS.bytes)fail('Progetto','dimensione massima 256 KiB');
  return out;
 }
 function parse(json){
  if(typeof json!=='string'||json.length>LIMITS.bytes||bytes(json)>LIMITS.bytes)fail('Progetto','JSON troppo grande (256 KiB)');
  let raw;try{raw=JSON.parse(json);}catch{fail('Progetto','JSON non valido');}
  return normalize(raw);
 }
 function serialize(v){return JSON.stringify(normalize(v));}
 function descendants(map,root){
  const seen=new Set(),walk=k=>{const n=map.get(k);if(n.type==='encounter')for(const x of Object.values(n.next)){if(!seen.has(x)){seen.add(x);walk(x);}}};
  walk(root);return seen;
 }
 // Reached is a trusted ordered path in the PREVIOUS active graph (N3).
 // This checks the revision only, not the authority of the caller or path.
 function revise(before,after,reached){
  const old=normalize(before),next=normalize(after),m=new Map(old.nodes.map(n=>[n.id,n])),n=new Map(next.nodes.map(v=>[v.id,v]));
  if(next.revision!==old.revision+1)fail('Revisione','revisione obsoleta o non consecutiva');
  if(next.root!==old.root||next.title!==old.title||next.visibility!==old.visibility)fail('Revisione','metadati del progetto attivo immutabili');
  if(!Array.isArray(reached)||!reached.length||reached.length>LIMITS.nodes||reached[0]!==old.root||new Set(reached).size!==reached.length)fail('Revisione','percorso storico non valido');
  for(let i=0;i<reached.length;i++){
   const k=reached[i],node=m.get(k),prev=m.get(reached[i-1]);
   if(!node||i>0&&(prev?.type!=='encounter'||!Object.values(prev.next).includes(k)))fail('Revisione','percorso storico non valido');
   if(!equal(node,n.get(k)))fail('Revisione','nodo già raggiunto immutabile: '+k);
  }
  const last=reached.at(-1),future=descendants(m,last),newFuture=descendants(n,last);
  for(const [k,v] of m)if(!future.has(k)&&!equal(v,n.get(k)))fail('Revisione','nodo passato/non seguito immutabile: '+k);
  for(const k of n.keys())if(!m.has(k)&&!newFuture.has(k))fail('Revisione','nuovo nodo non futuro: '+k);
  // Prevent a previously bypassed node being resurrected as a future encounter.
  for(const k of newFuture)if(m.has(k)&&!future.has(k))fail('Revisione','nodo passato/non seguito non riattivabile: '+k);
  return next;
 }
 function describe(v){
  const p=normalize(v),map=new Map(p.nodes.map(n=>[n.id,n])),depth=new Map();
  function visit(k,d){if((depth.get(k)??-1)>=d)return;depth.set(k,d);const n=map.get(k);if(n.type==='encounter')Object.values(n.next).forEach(x=>visit(x,d+1));}
  visit(p.root,0);
  return {root:p.root,encounters:p.nodes.filter(n=>n.type==='encounter').length,finales:p.nodes.filter(n=>n.type==='finale').length,edges:p.nodes.reduce((sum,n)=>sum+(n.type==='encounter'?Object.keys(n.next).length:0),0),maxDepth:Math.max(...depth.values()),order:p.nodes.map(n=>({id:n.id,depth:depth.get(n.id)})).sort((a,b)=>a.depth-b.depth||a.id.localeCompare(b.id))};
 }
 return Object.freeze({FORMAT,VERSION,LIMITS,ASSETS,normalize,parse,serialize,revise,describe});
});
