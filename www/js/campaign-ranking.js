/* Campaign ranking domain. Only consume results from an authoritative final-result
 * ledger; this module does not authenticate, persist, or finalise battles. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.BCCampaignRanking=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const outcomes=['majorLoss','loss','draw','win','majorWin'];
 const ties=['wins','difference','scored','played'];
 const int=(v,min,max)=>{if(!Number.isSafeInteger(v)||v<min||v>max)throw Error('Valore numerico non valido.');return v;};
 const id=v=>{if(typeof v!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(v))throw Error('Identificativo non valido.');return v;};
 const opt=(v,allowed)=>{if(!allowed.includes(v))throw Error('Opzione non valida.');return v;};
 function normalizeTable(input){
  if(!input||typeof input!=='object')throw Error('Tabella punti mancante.');
  const scale=opt(input.scale,[3,5]),p=input.points;
  if(!p||typeof p!=='object')throw Error('Punti mancanti.');
  const points={loss:int(p.loss,-99,99),draw:int(p.draw,-99,99),win:int(p.win,-99,99)};
  if(scale===5){points.majorLoss=int(p.majorLoss,-99,99);points.majorWin=int(p.majorWin,-99,99);}
  const ordered=scale===5?outcomes:['loss','draw','win'];
  if(ordered.some((key,i)=>i>0&&points[key]<points[ordered[i-1]]))throw Error('I punti devono essere non decrescenti dalla sconfitta alla vittoria.');
  return {scale,majorThreshold:scale===5?int(input.majorThreshold,1,999):null,points};
 }
 function normalizeOrdering(input){
  if(!input||typeof input!=='object'||!Array.isArray(input.tieBreakers))throw Error('Criteri classifica mancanti.');
  const tieBreakers=input.tieBreakers.map(v=>opt(v,ties));
  if(new Set(tieBreakers).size!==tieBreakers.length)throw Error('Spareggi duplicati.');
  const method=opt(input.method,['total','average','best']);
  return {method,bestN:method==='best'?int(input.bestN,1,100):null,minPlayed:int(input.minPlayed,0,100),tieBreakers,replacement:opt(input.replacement,['retain','reset'])};
 }
 // Flat, bounded storage contract shared with the Firebase rules. The
 // engine ignores disabled fields; canonicalise them for consistent versions.
 function normalizeSettings(input){
  if(!input||typeof input!=='object')throw Error('Regolamento non valido.');
  const table=normalizeTable(input.table),order=normalizeOrdering(input.ordering);
  const tie=order.tieBreakers;
  if(input.honorRoll!==undefined&&typeof input.honorRoll!=='boolean')throw Error('Impostazione albo d’onore non valida.');
  return {scale:table.scale,threshold:table.majorThreshold??1,
   majorLoss:table.points.majorLoss??table.points.loss,loss:table.points.loss,draw:table.points.draw,win:table.points.win,majorWin:table.points.majorWin??table.points.win,
   method:order.method,bestN:order.bestN??1,minPlayed:order.minPlayed,replacement:order.replacement,
   tie1:tie[0]??'none',tie2:tie[1]??'none',tie3:tie[2]??'none',tie4:tie[3]??'none',honorRoll:input.honorRoll??false};
 }
 function settingsFromVersion(v){
  if(!v||typeof v!=='object')throw Error('Versione regolamento non valida.');
  const table={scale:v.scale,majorThreshold:v.threshold,points:{majorLoss:v.majorLoss,loss:v.loss,draw:v.draw,win:v.win,majorWin:v.majorWin}};
  const ordering={method:v.method,bestN:v.bestN,minPlayed:v.minPlayed,replacement:v.replacement,tieBreakers:[v.tie1,v.tie2,v.tie3,v.tie4].filter(x=>x!=='none')};
  const {honorRoll}=normalizeSettings({table,ordering,honorRoll:v.honorRoll});
  return {table,ordering,honorRoll};
 }
 function score(table,forScore,againstScore){
  const t=normalizeTable(table),d=int(forScore,0,999)-int(againstScore,0,999);
  const outcome=d===0?'draw':t.scale===5&&Math.abs(d)>=t.majorThreshold?(d>0?'majorWin':'majorLoss'):(d>0?'win':'loss');
  return {outcome,points:t.points[outcome]};
 }
 const compareId=(a,b)=>a<b?-1:a>b?1:0;
 // An ID is unique within each immutable ledger. Exact repeats are harmless;
 // a conflicting repeat is an integrity error, never a second award.
 function unique(rows,normalize){
  const seen=new Map();
  for(const raw of rows){const row=normalize(raw),old=seen.get(row.id);
   if(old&&JSON.stringify(old)!==JSON.stringify(row))throw Error('Registrazione duplicata incoerente.');
   seen.set(row.id,row);
  }
  return [...seen.values()];
 }
 // Canonical composite key avoids collisions even if a malicious client
 // reuses a reservation ID for a different pair. Company identity is
 // the participant slot until the replacement workflow is introduced.
 function flattenLedger(tree){
  const results=[];
  for(const [from,targets] of Object.entries(tree||{}))for(const [to,encounters] of Object.entries(targets))for(const [match,r] of Object.entries(encounters)){
   id(from);id(to);id(match);if(from===to||!r||!['online','offline'].includes(r.source))throw Error('Registro risultati incoerente.');
   results.push({id:from+'/'+to+'/'+match,kind:'official',state:'final',from,to,fromCompany:from,toCompany:to,version:id(r.version),
    scoreFrom:int(r.scoreFrom,0,999),scoreTo:int(r.scoreTo,0,999),source:r.source,matchId:id(r.matchId),at:int(r.at,1,Number.MAX_SAFE_INTEGER)});
  }
  return results;
 }
 // The server record is authoritative; only the immutable decision grants points.
 function flattenAdjustments(tree){
  return Object.entries(tree||{}).map(([op,a])=>{
   const player=id(a.player),author=id(a.by),companyId=id(a.companyId),version=id(a.version);
   const reason=typeof a.reason==='string'?a.reason.trim():'',points=int(a.points,-999,999);
   if(companyId!==player||!points||!reason||reason.length>240)throw Error('Movimento amministrativo non valido.');
   const at=int(a.at,1,Number.MAX_SAFE_INTEGER),d=a.decision;
   let decision=null;
   if(d){
    const by=id(d.by),state=opt(d.state,['approved','rejected']),why=typeof d.reason==='string'?d.reason.trim():'';
    if(!why||why.length>240||(author===player?by===author:by!==author||state!=='approved'))throw Error('Decisione amministrativa incoerente.');
    decision={by,state,reason:why,at:int(d.at,at,Number.MAX_SAFE_INTEGER)};
   }else if(author!==player)throw Error('Movimento diretto senza decisione.');
   return {id:id(op),player,companyId,by:author,at,version,points,reason,state:decision?.state??'pending',decision};
  });
 }
 const resultId=v=>typeof v==='string'&&v.includes('/')?v.split('/').length===3?v.split('/').map(id).join('/'):(()=>{throw Error('Identificativo incontro non valido.');})():id(v);
 function calculate({players,results,adjustments=[],versions,ordering}){
  if(!Array.isArray(players)||!Array.isArray(results)||!Array.isArray(adjustments)||!versions||typeof versions!=='object')throw Error('Registro non valido.');
  const cfg=normalizeOrdering(ordering),tables=new Map();
  for(const [v,t] of Object.entries(versions))tables.set(id(v),normalizeTable(t));
  const rows=new Map();
  for(const p of players){
   const key=id(p.id);if(rows.has(key))throw Error('Giocatore duplicato.');
   const state=opt(p.state,['active','withdrawn','expelled']);
   rows.set(key,{id:key,state,companyId:id(p.companyId),played:0,wins:0,draws:0,losses:0,scored:0,against:0,difference:0,battlePoints:0,adjustment:0,values:[]});
  }
  const finals=unique(results.filter(r=>r?.kind==='official'&&r?.state==='final'),r=>{
   const from=id(r.from),to=id(r.to),version=id(r.version);
   if(from===to||!rows.has(from)||!rows.has(to)||!tables.has(version))throw Error('Risultato definitivo incoerente.');
   return {id:resultId(r.id),from,to,fromCompany:id(r.fromCompany),toCompany:id(r.toCompany),version,scoreFrom:int(r.scoreFrom,0,999),scoreTo:int(r.scoreTo,0,999)};
  });
  const selected=(row,companyId)=>cfg.replacement==='retain'||row.companyId===companyId;
  function award(key,companyId,f,a,t){
   const row=rows.get(key);if(!selected(row,companyId))return;
   const value=score(t,f,a);row.played++;row.wins+=Number(f>a);row.draws+=Number(f===a);row.losses+=Number(f<a);
   row.scored+=f;row.against+=a;row.difference+=f-a;row.battlePoints+=value.points;row.values.push(value.points);
  }
  for(const r of finals){const table=tables.get(r.version);award(r.from,r.fromCompany,r.scoreFrom,r.scoreTo,table);award(r.to,r.toCompany,r.scoreTo,r.scoreFrom,table);}
  for(const a of unique(adjustments.filter(a=>a?.state==='approved'),a=>{
   const player=id(a.player),reason=typeof a.reason==='string'?a.reason.trim():'';
   if(!rows.has(player)||!reason||reason.length>240)throw Error('Rettifica non valida.');
   return {id:id(a.id),player,companyId:id(a.companyId),points:int(a.points,-999,999),reason};
  })){const row=rows.get(a.player);if(selected(row,a.companyId))row.adjustment+=a.points;}
  function fraction(row){
   const base=cfg.method==='best'?row.values.slice().sort((a,b)=>b-a).slice(0,cfg.bestN).reduce((a,b)=>a+b,0):row.battlePoints;
   const denominator=cfg.method==='average'?Math.max(1,row.played):1;
   return {numerator:base+row.adjustment*denominator,denominator};
  }
  for(const row of rows.values()){row.value=fraction(row);row.eligible=row.state==='active'&&row.played>0&&row.played>=cfg.minPlayed;delete row.values;row.rank=null;}
  const criteria=(a,b)=>{
   // Compare fractions exactly; no rounding before ranking.
   const delta=BigInt(b.value.numerator)*BigInt(a.value.denominator)-BigInt(a.value.numerator)*BigInt(b.value.denominator);
   if(delta!==0n)return delta>0n?1:-1;
   for(const tie of cfg.tieBreakers){const d=b[tie]-a[tie];if(d)return Math.sign(d);}return 0;
  };
  const ranked=[...rows.values()].filter(r=>r.eligible).sort((a,b)=>criteria(a,b)||compareId(a.id,b.id));
  ranked.forEach((r,i)=>{r.rank=i&&criteria(ranked[i-1],r)===0?ranked[i-1].rank:i+1;});
  const unranked=[...rows.values()].filter(r=>!r.eligible).sort((a,b)=>compareId(a.id,b.id));
  return {ranked,unranked};
 }
 // Public statistics are a projection of the SAME verified score ledger.
 // No private roster, MVP, dice, or progression data is loaded for this view.
 function statistics({players,results,versions,ordering}){
  const ranked=calculate({players,results,versions,ordering});
  const rows=[...ranked.ranked,...ranked.unranked].map(r=>({...r,online:0,offline:0,majorWins:0,majorLosses:0}));
  const byId=new Map(rows.map(r=>[r.id,r]));
  const seen=new Map();
  for(const g of results){
   if(g?.kind!=='official'||g?.state!=='final')continue;
   if(!['online','offline'].includes(g.source))throw Error('Fonte risultato non valida.');
   if(seen.has(g.id)){if(seen.get(g.id)!==g.source)throw Error('Fonte risultato incoerente.');continue;}
   seen.set(g.id,g.source);
   for(const [who,company,f,a] of [[g.from,g.fromCompany,g.scoreFrom,g.scoreTo],[g.to,g.toCompany,g.scoreTo,g.scoreFrom]]){
    const row=byId.get(who);
    if(ordering.replacement==='reset'&&row.companyId!==company)continue;
    if(g.source==='online'||g.source==='offline')row[g.source]++;
    const outcome=score(versions[g.version],f,a).outcome;
    if(outcome==='majorWin')row.majorWins++;
    if(outcome==='majorLoss')row.majorLosses++;
   }
  }
  return rows.map(r=>({...r,winRate:r.played?r.wins/r.played:null,averagePoints:r.played?r.battlePoints/r.played:null,averageScored:r.played?r.scored/r.played:null}));
 }
 // Ties are shared; zero or negative records never receive a celebratory award.
 function honors(rows){
  const eligible=rows.filter(r=>r.state==='active'&&r.played>0);
  return [['wins','Più vittorie'],['majorWins','Più vittorie maggiori'],['scored','Più punti vittoria segnati'],['difference','Migliore differenza PV']].flatMap(([key,label])=>{
   const value=Math.max(0,...eligible.map(r=>r[key]));
   return value>0?[{key,label,value,players:eligible.filter(r=>r[key]===value).map(r=>r.id).sort(compareId)}]:[];
  });
 }
 // Fixed fictional fixtures for the administrator's local simulator only.
 function sample(){
  const players=['A','B','C','D','E'].map(id=>({id,companyId:'c'+id,state:id==='E'?'withdrawn':'active'}));
  const pairs=[['A','B',7,2],['B','C',3,2],['C','A',4,4],['E','A',2,1]];
  return {players,results:pairs.map(([from,to,scoreFrom,scoreTo],i)=>({id:'m'+i,kind:'official',state:'final',version:'v1',from,to,fromCompany:'c'+from,toCompany:'c'+to,scoreFrom,scoreTo}))};
 }
 return Object.freeze({normalizeTable,normalizeOrdering,normalizeSettings,settingsFromVersion,score,calculate,flattenLedger,flattenAdjustments,statistics,honors,sample});
});
