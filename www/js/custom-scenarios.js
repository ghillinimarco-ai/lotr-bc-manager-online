/* Versioned, plain-data custom scenario model. No storage or DOM side effects. */
(function(){
 'use strict';
 const VERSION=1, FORMAT='bc-custom-scenario';
 const fail=msg=>{throw new Error(msg)};
 const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 function str(v,max,label,required=false){
  if(typeof v!=='string')fail(label+': testo non valido');
  const s=v.trim();if(s.length>max||(required&&!s))fail(label+': lunghezza non valida');return s;
 }
 function int(v,min,max,label){
  if(!Number.isSafeInteger(v)||v<min||v>max)fail(label+': numero non valido');return v;
 }
 function choice(v,opts,label){if(!opts.includes(v))fail(label+': valore non valido');return v}
 function ending(v){
  if(!record(v))fail('Fine partita non valida');
  const type=choice(v.type,['turns','quarter','broken','objective','custom'],'Fine partita');
  if(type==='turns')return {type,turns:int(v.turns,1,100,'Turni')};
  if(type==='broken')return {type,d6:int(v.d6,1,6,'Soglia D6')};
  if(type==='objective'||type==='custom')return {type,text:str(v.text,2000,'Condizione',true)};
  return {type};
 }
 function criterion(v){
  if(!record(v))fail('Criterio non valido');
  const label=str(v.label,240,'Criterio',true),side=choice(v.side,['both','attacker','defender'],'Lato');
  const type=choice(v.type,['fixed','progressive','cumulative','perTurn'],'Tipo criterio');
  if(type==='fixed')return {label,side,type,points:int(v.points,1,1000,'PV')};
  if(type==='progressive'){
   if(!Array.isArray(v.levels)||v.levels.length<2||v.levels.length>30)fail('Livelli non validi');
   let last=0;const levels=v.levels.map(l=>{
    if(!record(l))fail('Livello non valido');
    const points=int(l.points,1,1000,'PV livello');if(points<=last)fail('I PV dei livelli devono crescere');last=points;
    return {label:str(l.label,240,'Livello',true),points};
   });return {label,side,type,levels};
  }
  return {label,side,type,points:int(v.points,1,1000,'PV per unità'),limit:int(v.limit,1,100,'Limite')};
 }
 function normalizeInfluence(v){
  if(v===undefined)return {mode:'standard',table:{loss:2,draw:3,win:4}};
  if(!record(v)||!record(v.table))fail('Tabella influenza non valida');
  const mode=choice(v.mode,['standard','extended'],'Modalità influenza');
  const keys=mode==='extended'?['majorLoss','loss','draw','win','majorWin']:['loss','draw','win'];
  const table={};for(const k of keys)table[k]=int(v.table[k],0,1000,'Influenza '+k);
  return {mode,table};
 }
 function resolveInfluence(v,m,o){
  const cfg=normalizeInfluence(v);int(m,0,Number.MAX_SAFE_INTEGER,'PV propri');int(o,0,Number.MAX_SAFE_INTEGER,'PV avversari');
  let key=m===o?'draw':m>o?'win':'loss';
  if(cfg.mode==='extended'){if(m>2*o)key='majorWin';else if(o>2*m)key='majorLoss'}
  const labels={majorLoss:'Sconfitta maggiore',loss:'Sconfitta',draw:'Pareggio',win:'Vittoria',majorWin:'Vittoria maggiore'};
  return {key,label:labels[key],influence:cfg.table[key]};
 }
 function normalize(v){
  if(!record(v)||v.format!==FORMAT||v.version!==VERSION)fail('Formato o versione scenario non supportati');
  const id=str(v.id,100,'ID',true);if(!/^[a-zA-Z0-9_-]+$/.test(id))fail('ID scenario non valido');
  const name=str(v.name,120,'Nome',true);
  if(!Array.isArray(v.criteria)||v.criteria.length<1||v.criteria.length>50)fail('Inserisci da 1 a 50 criteri');
  const criteria=v.criteria.map(criterion);
  return {format:FORMAT,version:VERSION,id,name,description:str(v.description,8000,'Descrizione'),ending:ending(v.ending),criteria,rules:str(v.rules,12000,'Regole speciali'),influence:normalizeInfluence(v.influence)};
 }
 function maxPoints(c){return c.type==='progressive'?c.levels[c.levels.length-1].points:c.type==='fixed'?c.points:c.points*c.limit}
 function maxima(v){
  const s=normalize(v),out={attacker:0,defender:0};
  for(const c of s.criteria){const n=maxPoints(c);if(c.side!=='defender')out.attacker+=n;if(c.side!=='attacker')out.defender+=n}
  return out;
 }
 function allowedPoints(c){
  c=criterion(c);
  if(c.type==='fixed')return [0,c.points];
  if(c.type==='progressive')return [0,...c.levels.map(l=>l.points)];
  return Array.from({length:c.limit+1},(_,i)=>i*c.points);
 }
 function scoreOptions(c,role){
  c=criterion(c);choice(role,['attacker','defender'],'Ruolo');
  const zero={value:0,label:'0 PV — non raggiunto'};
  if(c.side!=='both'&&c.side!==role)return [zero];
  if(c.type==='progressive')return [zero,...c.levels.map(l=>({value:l.points,label:l.points+' PV — '+l.label}))];
  if(c.type==='fixed')return [zero,{value:c.points,label:c.points+' PV — raggiunto'}];
  return [zero,...Array.from({length:c.limit},(_,i)=>({value:(i+1)*c.points,label:(i+1)*c.points+' PV — '+(i+1)+' '+(c.type==='perTurn'?'turni':'obiettivi')}))];
 }
 function totals(v,values,playerRole){
  const s=normalize(v);choice(playerRole,['attacker','defender'],'Ruolo');
  const other=playerRole==='attacker'?'defender':'attacker',out=[0,0];
  if(!Array.isArray(values)||values.length!==s.criteria.length)fail('Punteggi non validi');
  s.criteria.forEach((c,i)=>{
   const row=values[i],allowed=allowedPoints(c);
   if(!Array.isArray(row)||row.length!==2)fail('Punteggio criterio non valido');
   [playerRole,other].forEach((role,j)=>{
    if(!allowed.includes(row[j])||(c.side!=='both'&&c.side!==role&&row[j]!==0))fail('PV non consentiti per criterio o ruolo');
    out[j]+=row[j];
   });
  });return out;
 }
 function battleSnapshot(s,role){
  choice(role,['attacker','defender'],'Ruolo');return {definition:normalize(s),role};
 }
 function battleTotals(snapshot,points={}){
  const b=battleSnapshot(snapshot.definition,snapshot.role);
  if(!points||typeof points!=='object'||Array.isArray(points))fail('Punteggi non validi');
  for(const k of Object.keys(points))if(!/^(0|[1-9]\d*)$/.test(k)||Number(k)>=b.definition.criteria.length)fail('Criterio sconosciuto');
  return totals(b.definition,b.definition.criteria.map((_,i)=>points[i]??[0,0]),b.role);
 }
 function parse(json){
  if(typeof json!=='string'||json.length>2000000)fail('File scenario non valido o troppo grande');
  return normalize(JSON.parse(json));
 }
 function serialize(v){return JSON.stringify(normalize(v),null,2)}
 const api=Object.freeze({VERSION,FORMAT,normalize,allowedPoints,scoreOptions,maxima,totals,battleSnapshot,battleTotals,normalizeInfluence,resolveInfluence,parse,serialize});
 if(typeof module==='object'&&module.exports)module.exports=api;else window.BCCustomScenarios=api;
})();
