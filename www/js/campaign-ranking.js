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
 // Optional written rules share the immutable ranking version. They are text,
 // not an engine hook: no evaluation, HTML rendering or game-state changes.
 function normalizeNarrativeRules(value){
  if(typeof value!=='string')throw Error('Regole narrative non valide.');
  const text=value.replace(/\r\n?/g,'\n').trim();
  if(text.length>4000||/[\x00-\x08\x0B-\x1F\x7F]/.test(text))throw Error('Regole narrative non valide: massimo 4000 caratteri di testo.');
  return text;
 }
 // RTDB rules use a smaller regex dialect. Server validates string type/size;
 // clients never interpret text as markup. Render unexpected direct-write controls visibly.
 function displayNarrativeRules(value){
  if(typeof value!=='string'||value.length>4000)throw Error('Regole narrative non valide.');
  return value.replace(/\r\n?/g,'\n').replace(/[\x00-\x08\x0B-\x1F\x7F]/g,'\uFFFD');
 }
 // Optional shared draw defaults, limited to the 18 existing standard scenarios.
 const ALL_SCENARIOS=262143;
 function normalizeScenarioPreference(value){
  if(!value||typeof value!=='object'||Array.isArray(value)||(Object.keys(value).length!==2&&Object.keys(value).length!==3)||!Object.hasOwn(value,'mode')||!Object.hasOwn(value,'mask'))throw Error('Preferenza scenari non valida.');
  const mode=opt(value.mode,['off','random','random-unique','assigned']),mask=int(value.mask,1,mode==='assigned'?58:ALL_SCENARIOS);
  if(mode==='assigned'&&mask===19){if(typeof value.slot!=='string'||!/^s(?:[1-9]|[1-3][0-9]|40)$/.test(value.slot)||Object.keys(value).length!==3)throw Error('Pubblicazione assegnata non valida.');return {mode,mask,slot:value.slot};}
  if(Object.keys(value).length!==2||mode==='assigned'&&mask>18)throw Error('Preferenza scenari non valida.');
  if(mode==='off'&&mask!==ALL_SCENARIOS)throw Error('Preferenza disattivata non canonica.');
  return {mode,mask};
 }
 function scenarioPreference(version){
  return Object.hasOwn(version||{},'scenarioPreference')?normalizeScenarioPreference(version.scenarioPreference):{mode:'off',mask:ALL_SCENARIOS};
 }
 function assignedScenario(value){const p=normalizeScenarioPreference(value);return p.mode==='assigned'?(p.slot?'custom:'+p.slot:p.mask):null;}
 function scenarioPreferenceIndices(value){
  const {mode,mask}=normalizeScenarioPreference(value);if(mode==='assigned')return mask<=18?[mask]:[];
  return Array.from({length:18},(_,i)=>i+1).filter(i=>Boolean(mask&(1<<(i-1))));
 }
 function regulationSnapshot(versionId,version){
  if(typeof versionId!=='string'||!/^[a-f0-9]{32}$/.test(versionId)||!version||typeof version!=='object')throw Error('Versione regolamento non valida.');
  const seq=int(version.seq,1,1000),narrativeRules=displayNarrativeRules(Object.hasOwn(version,'narrativeRules')?version.narrativeRules:'');
  return {id:versionId,seq,narrativeRules};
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
   results.push({id:from+'/'+to+'/'+match,kind:'official',state:'final',from,to,fromCompany:id(r.fromCompany||from),toCompany:id(r.toCompany||to),version:id(r.version),
    scoreFrom:int(r.scoreFrom,0,999),scoreTo:int(r.scoreTo,0,999),source:r.source,matchId:id(r.matchId),at:int(r.at,1,Number.MAX_SAFE_INTEGER)});
  }
  return results;
 }
 // Append-only narratives are separate from scores and private company data.
 function narrativeText(value){
  if(typeof value!=='string')throw Error('Resoconto non valido.');
  const text=value.trim().replace(/\s+/g,' ');
  if(text.length>1500||!/[A-Za-z0-9]/.test(text))throw Error('Inserisci un resoconto di 1–1500 caratteri con almeno una lettera A-Z o una cifra.');
  return text;
 }
 function flattenNarratives(tree){
  const rows=[];
  for(const [from,targets] of Object.entries(tree||{}))for(const [to,encounters] of Object.entries(targets))for(const [match,authors] of Object.entries(encounters))for(const [by,n] of Object.entries(authors)){
   id(from);id(to);id(match);id(by);
   if(from===to||![from,to].includes(by)||!n||Object.keys(n).length!==2||typeof n.text!=='string'||n.text.length>1500||!/^.*[A-Za-z0-9].*$/.test(n.text))throw Error('Resoconto storico incoerente.');
   const resultId=from+'/'+to+'/'+match;
   rows.push({id:resultId+'/'+by,resultId,from,to,by,text:n.text,at:int(n.at,1,8640000000000000)});
  }
  return rows;
 }
 // Administrative stories have no scoring authority; optional references point to approved adjustments only.
 function flattenStoryEvents(tree){
  return Object.entries(tree||{}).map(([key,row])=>{
   if(!/^[a-f0-9]{32}$/.test(key)||!row||Object.keys(row).some(k=>!['by','at','text','adjustment'].includes(k))||typeof row.text!=='string'||row.text.length>1500||!/^.*[A-Za-z0-9].*$/.test(row.text)||row.adjustment!==undefined&&!/^[a-f0-9]{32}$/.test(row.adjustment))throw Error('Evento narrativo incoerente.');
   return {id:key,by:id(row.by),at:int(row.at,1,8640000000000000),text:row.text,adjustment:row.adjustment||null};
  });
 }
 // The server record is authoritative; only the immutable decision grants points.
 function flattenAdjustments(tree){
  return Object.entries(tree||{}).map(([op,a])=>{
   const player=id(a.player),author=id(a.by),companyId=id(a.companyId),version=id(a.version);
   const reason=typeof a.reason==='string'?a.reason.trim():'',points=int(a.points,-999,999);
   if(companyId!==player&&!/^[a-f0-9]{32}$/.test(companyId)||!points||!reason||reason.length>240)throw Error('Movimento amministrativo non valido.');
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
 // 24.8A: read-only projection of already-shared, server-dated records.
 // Do not infer missing dates, expose private roster fields or create events.
 function chronicle({meta,members,results,versions,adjustments,narratives=[],storyEvents=[],turnEvents=[]}){
  const events=[];
  const time=v=>int(v,1,8640000000000000);
  const known=u=>{id(u);if(!Object.hasOwn(members,u))throw Error('Partecipante storico non disponibile.');return u;};
  const rev=v=>{id(v);if(!Object.hasOwn(versions,v))throw Error('Versione storica non disponibile.');return int(versions[v].seq,1,1000);};
  const add=(key,view,type,at,people,details={})=>events.push({id:key,view,type,at:time(at),people:[...new Set(people.map(known))],...details});
  const transfers=Object.entries(meta.ownerHistory||{});
  const original=transfers.find(([,e])=>e.previous==='')?.[1].from||meta.owner;
  add('game:created','game','created',meta.createdAt,[original]);
  for(const [u,m] of Object.entries(members))add('game:joined:'+u,'game','joined',m.joinedAt,[u],{role:opt(m.kind,['player','observer','organizer'])});
  for(const r of results){
   if(r?.kind!=='official'||r?.state!=='final')continue;
   const version=rev(r.version),table=settingsFromVersion(versions[r.version]).table;
   if(r.from===r.to)throw Error('Risultato storico incoerente.');
   add('game:result:'+resultId(r.id),'game','result',r.at,[r.from,r.to],{source:opt(r.source,['online','offline']),version,scoreFrom:int(r.scoreFrom,0,999),scoreTo:int(r.scoreTo,0,999),pointsFrom:score(table,r.scoreFrom,r.scoreTo).points,pointsTo:score(table,r.scoreTo,r.scoreFrom).points});
  }
  const finalResults=new Map(events.filter(e=>e.type==='result').map(e=>[e.id.slice('game:result:'.length),e]));
  for(const n of narratives){
   const parts=n.resultId.split('/'),r=finalResults.get(n.resultId);
   if(parts.length!==3||!r||parts[0]!==n.from||parts[1]!==n.to||r.people[0]!==n.from||r.people[1]!==n.to||![n.from,n.to].includes(n.by)||n.id!==n.resultId+'/'+n.by||n.at<r.at||typeof n.text!=='string'||n.text.length>1500||!/^.*[A-Za-z0-9].*$/.test(n.text))throw Error('Resoconto senza risultato storico coerente.');
   add('game:narrative:'+n.id,'game','narrative',n.at,r.people,{author:n.by,text:n.text,resultId:n.resultId,version:r.version,scoreFrom:r.scoreFrom,scoreTo:r.scoreTo,battleAt:r.at,source:r.source});
  }
  for(const [v,r] of Object.entries(versions))add('audit:version:'+id(v),'audit','version',r.at,[r.by],{version:rev(v)});
  const reason=v=>{if(typeof v!=='string'||!v.trim()||v.length>240)throw Error('Motivazione storica incoerente.');return v;};
  for(const [id,e] of transfers)add('audit:ownership:'+id,'audit','ownershipTransfer',e.at,[e.from,e.to],{author:e.recovered===true?e.to:e.from,target:e.to,previousOwner:e.from,recovered:e.recovered===true,reason:reason(e.reason)});
  for(const [op,e] of Object.entries(meta.changes||{})){
   const kind=opt(e.kind,['correction','replacement']),revFrom=int(e.rev,1,2147483646);
   add('audit:company:proposal:'+id(op),'audit','companyProposal',e.at,[e.by,e.target,...(e.delegate?[e.delegate]:[])],{author:e.by,target:e.target,delegate:e.delegate,kind,revFrom,reason:reason(e.reason)});
   if(e.delegateRevoked)add('audit:company:revoked:'+op,'audit','companyDelegationRevoked',e.delegateRevoked,[e.by,e.target,e.delegate],{target:e.target,delegate:e.delegate,kind,revFrom});
   if(e.decision)add('audit:company:decision:'+op,'audit',e.decision.state==='approved'?'companyApproved':'companyRejected',e.decision.at,[e.by,e.target,e.decision.by],{author:e.by,target:e.target,decider:e.decision.by,kind,revFrom,reason:reason(e.decision.reason)});
  }
  for(const [u,m] of Object.entries(members))if(m.departure){
   const type=opt(m.state,['withdrawn','expelled']);
   add('audit:'+type+':'+u,'audit',type,m.departure.at,[u,m.departure.by],{target:u,author:m.departure.by,...(type==='expelled'?{reason:reason(m.reason)}:{})});
  }
  for(const a of adjustments){
   const version=rev(a.version),points=int(a.points,-999,999),key=id(a.id);
   if(!points)throw Error('Movimento storico incoerente.');
   const direct=a.by!==a.player,decision=a.decision;
   if(direct&&(!decision||decision.state!=='approved'||decision.by!==a.by)||!direct&&decision?.by===a.by)throw Error('Decisione storica incoerente.');
   if(!direct)add('audit:proposal:'+key,'audit','proposal',a.at,[a.player,a.by],{points,version,reason:reason(a.reason),target:a.player,author:a.by});
   if(decision){
    const type=opt(decision.state,['approved','rejected']);
    if(decision.at<a.at)throw Error('Data decisione incoerente.');
    add('audit:decision:'+key,'audit',type,decision.at,[a.player,a.by,decision.by],{points,version,reason:reason(decision.reason),direct,target:a.player,author:a.by,decider:decision.by});
    if(type==='approved')add('game:adjustment:'+key,'game','adjustment',decision.at,[a.player],{points,version});
   }
  }
  for(const story of storyEvents){
   const linked=story.adjustment?adjustments.find(a=>a.id===story.adjustment&&a.decision?.state==='approved'):null;
   if(story.adjustment&&(!linked||linked.decision.at>story.at))throw Error('Rettifica narrativa incoerente.');
   add('game:story:'+id(story.id),'game','story',story.at,[story.by,...(linked?[linked.player]:[])],{author:story.by,text:story.text,linked:linked?{id:linked.id,target:linked.player,points:linked.points,version:rev(linked.version),at:linked.decision.at}:null});
  }
  for(const e of turnEvents){
   const type=opt(e.type,['turnOpened','turnClosed','turnDate','turnDecision']);
   add('audit:'+type+':'+id(e.id),'audit',type,e.at,e.people,{seq:int(e.seq,1,1000),author:e.by,...(e.reason?{reason:reason(e.reason)}:{}),...(type==='turnDate'?{from:int(e.from,0,Number.MAX_SAFE_INTEGER),to:int(e.to,0,Number.MAX_SAFE_INTEGER)}:{})});
  }
  if(meta.closure)add('audit:closure','audit','closure',meta.closure.at,[meta.closure.by],{reason:reason(meta.closure.reason)});
  return unique(events,e=>e).sort((a,b)=>b.at-a.at||compareId(a.id,b.id));
 }
 function chronicleFiltered(events,{view='game',type='',person=''}={}){
  opt(view,['game','audit']);
  const allowed=view==='game'?['created','joined','result','narrative','story','adjustment']:['version','proposal','approved','rejected','closure','turnOpened','turnClosed','turnDate','turnDecision','withdrawn','expelled','ownershipTransfer','companyProposal','companyApproved','companyRejected','companyDelegationRevoked'];
  if(type)opt(type,allowed);if(person)id(person);
  return events.filter(e=>e.view===view&&(!type||e.type===type)&&(!person||e.people.includes(person)));
 }
 function chroniclePage(events,{view='game',type='',person='',page=1}={}){
  int(page,1,Number.MAX_SAFE_INTEGER);
  const rows=chronicleFiltered(events,{view,type,person});
  const pages=Math.max(1,Math.ceil(rows.length/10)),current=Math.min(page,pages);
  return {rows:rows.slice((current-1)*10,current*10),total:rows.length,page:current,pages};
 }
 // 24.8D: portable read-only reports, explicit allowlist of public fields.
 const chronicleTypes=Object.freeze({created:'Creazione campagna',joined:'Ingresso partecipante',result:'Risultato ufficiale',narrative:'Resoconto narrativo',story:'Evento narrativo',adjustment:'Bonus o penalità approvati',version:'Regolamento pubblicato',proposal:'Rettifica proposta',approved:'Rettifica approvata',rejected:'Rettifica rifiutata',closure:'Chiusura forzata',turnOpened:'Apertura turno',turnClosed:'Chiusura turno',turnDate:'Proroga incontro',turnDecision:'Incontro non disputato',withdrawn:'Ritiro partecipante',expelled:'Espulsione partecipante',ownershipTransfer:'Trasferimento proprietà',companyProposal:'Modifica compagnia proposta',companyApproved:'Modifica compagnia approvata',companyRejected:'Modifica compagnia rifiutata',companyDelegationRevoked:'Delega revocata'});
 const displayName=(members,u)=>members[u]?.name||'Partecipante storico';
 const signed=n=>(n>0?'+':'')+n;
 const fmt=n=>new Intl.NumberFormat('it-IT',{maximumFractionDigits:2}).format(n);
 const date=at=>new Date(at).toLocaleString('it-IT');
 function chronicleText(e,members){
  const name=u=>displayName(members,u);let text='',extra='',battle='';
  if(e.type==='created')text='Fondata da '+name(e.people[0]);
  else if(e.type==='joined')text=name(e.people[0])+' · '+({player:'Giocatore',observer:'Osservatore',organizer:'Organizzatore'}[e.role]);
  else if(e.type==='result'){text=name(e.people[0])+' – '+name(e.people[1]);extra='PV '+e.scoreFrom+' – '+e.scoreTo+' · Punti campagna '+e.pointsFrom+' – '+e.pointsTo+' · '+(e.source==='online'?'Online':'Offline');}
  else if(e.type==='narrative'){text='Scritto da '+name(e.author)+' · '+name(e.people[0])+' – '+name(e.people[1]);extra=e.text;battle='Incontro del '+date(e.battleAt)+' · PV '+e.scoreFrom+' – '+e.scoreTo+' · '+(e.source==='online'?'Online':'Offline');}
  else if(e.type==='story'){text='Pubblicato da '+name(e.author);extra=e.text;if(e.linked)battle='Rettifica già approvata · '+name(e.linked.target)+' · '+signed(e.linked.points)+' punti classifica · V'+e.linked.version+' · '+date(e.linked.at);}
  else if(e.type==='adjustment')text=name(e.people[0])+' · '+signed(e.points)+' punti classifica';
  else if(e.type==='version')text='Pubblicato da '+name(e.people[0]);
  else if(['turnOpened','turnClosed','turnDate','turnDecision'].includes(e.type)){text='Turno '+e.seq+' · '+name(e.author)+(e.people.length>1?' · '+e.people.filter(u=>u!==e.author).map(name).join(' – '):'');extra=(e.type==='turnDate'?(e.from?date(e.from):'Da concordare')+' → '+(e.to?date(e.to):'Da concordare')+' · ':'')+(e.reason||'');}
  else if(['companyProposal','companyApproved','companyRejected','companyDelegationRevoked'].includes(e.type)){text=(e.kind==='replacement'?'Sostituzione':'Rettifica')+' · '+name(e.target)+' · revisione '+e.revFrom+(e.type==='companyApproved'?' → '+(e.revFrom+1):'')+(e.author?' · Proposta da '+name(e.author):'')+(e.decider?' · Decisa da '+name(e.decider):'')+(e.delegate?' · Delegato '+name(e.delegate):'');extra=e.reason||'';}
  else if(e.type==='ownershipTransfer'){text=e.recovered?'Recupero proprietà: '+name(e.previousOwner)+' → '+name(e.target):name(e.author)+' → '+name(e.target);extra=e.reason;}
  else if(['withdrawn','expelled'].includes(e.type)){text=name(e.target)+(e.type==='expelled'?' · Espulso da '+name(e.author):' · Ritiro volontario');extra=e.reason||'';}
  else if(e.type==='closure'){text='Disposta da '+name(e.people[0]);extra=e.reason;}
  else if(['proposal','approved','rejected'].includes(e.type)){text=name(e.target)+' · '+signed(e.points)+' punti · Proposto da '+name(e.author)+(e.decider?' · '+(e.type==='approved'?'Approvato da ':'Rifiutato da ')+name(e.decider):'');extra=e.reason;}
  else throw Error('Evento non riconosciuto.');
  return {title:chronicleTypes[e.type],text,extra,battle,date:date(e.at)+(e.version?' · V'+e.version:'')};
 }
 const statusText=s=>({preparation:'Preparazione',active:'Attiva',suspended:'Sospesa',concluded:'Conclusa',archived:'Archiviata'}[s]||'Stato non disponibile');
 function chronicleReport({meta,members,events,filters,at}){
  const {view='game',type='',person=''}=filters||{};
  const selected=chronicleFiltered(events,{view,type,person});
  const label=view==='game'?'Diario di gioco':'Audit condiviso';
  return {title:'Cronache - '+label,campaign:meta.name,subtitle:statusText(meta.status)+' · Esportato '+date(at),sections:[
   {title:'Filtri e contenuto',rows:[{title:selected.length+' eventi',lines:['Tipo: '+(type?chronicleTypes[type]:'Tutti'),'Partecipante: '+(person?displayName(members,person):'Tutti'),'Tutte le pagine del filtro selezionato. Solo informazioni condivise della campagna.']}]},
   {title:label,rows:selected.map(e=>{const x=chronicleText(e,members);return {title:x.title,lines:[x.text,x.extra,x.date,x.battle].filter(Boolean)};})}
  ]};
 }
 function rankingReport({meta,members,config,results,adjustments,at}){
  const current=config.versions?.[config.head?.id];
  const base={title:'Classifica campagna',campaign:meta.name,subtitle:statusText(meta.status)+' · Esportato '+date(at)};
  if(!current)return {...base,sections:[{title:'Classifica',rows:[{title:'Nessun regolamento classifica pubblicato',lines:['Gli incontri senza versione restano storici non classificati.']}]}]};
  const {ordering}=settingsFromVersion(current),versions=Object.fromEntries(Object.entries(config.versions).map(([k,v])=>[k,settingsFromVersion(v).table]));
  const players=Object.entries(members).filter(([,m])=>m.kind==='player').map(([id,m])=>({id,companyId:meta.identities?.[id]||id,state:m.state}));
  const rank=calculate({players,results,adjustments,versions,ordering}),stats=statistics({players,results,versions,ordering});
  const name=u=>displayName(members,u),state=r=>r.state==='withdrawn'?'Ritirato':r.state==='expelled'?'Espulso':'Non classificato';
  const row=r=>({title:(r.rank===null?state(r):'Posizione '+r.rank)+' · '+name(r.id),lines:[fmt(r.value.numerator/r.value.denominator)+' punti classifica · '+r.played+' partite',r.wins+' V · '+r.draws+' P · '+r.losses+' S · Differenza PV '+r.difference,'Totale punti campagna '+r.battlePoints+' · Bonus/penalità '+signed(r.adjustment)]});
  const sections=[{title:'Regolamento classifica',rows:[{title:'Versione corrente V'+current.seq,lines:[({total:'Totale',average:'Media',best:'Migliori N'}[ordering.method])+(ordering.method==='best'?' '+ordering.bestN:'')+' · Minimo partite '+ordering.minPlayed,'Solo risultati ufficiali definitivi e movimenti approvati. Nessuna bozza o amichevole.']}]},
   {title:'Classifica attiva',rows:rank.ranked.map(row)},{title:'Fuori classifica',rows:rank.unranked.map(row)},
   {title:'Statistiche individuali',rows:stats.map(r=>({title:name(r.id),lines:[r.played+' partite ('+r.online+' online / '+r.offline+' offline) · '+r.wins+' V / '+r.draws+' P / '+r.losses+' S','PV segnati '+r.scored+' · PV subiti '+r.against+' · Differenza '+r.difference,'Vittorie maggiori '+r.majorWins+' · Sconfitte maggiori '+r.majorLosses,'Media punti campagna '+(r.averagePoints===null?'—':fmt(r.averagePoints))+' · Media PV '+(r.averageScored===null?'—':fmt(r.averageScored))]}))}];
  if(current.honorRoll===true)sections.push({title:'Albo d’onore',rows:honors(stats).map(h=>({title:h.label,lines:[h.players.map(name).join(', ')+' · '+h.value]}))});
  return {...base,sections};
 }
 // One immutable published version, never draft data or private records.
 function regulationReport({meta,members,config,versionId,at,scenarioNames=[]}){
  const v=config.versions?.[versionId],snap=regulationSnapshot(versionId,v),{table,ordering,honorRoll}=settingsFromVersion(v),p=table.points;
  const labels={wins:'Vittorie',difference:'Differenza punti vittoria',scored:'Punti vittoria segnati',played:'Partite giocate'};
  const points=table.scale===5?['Sconfitta maggiore: '+p.majorLoss,'Sconfitta: '+p.loss,'Pareggio: '+p.draw,'Vittoria: '+p.win,'Vittoria maggiore: '+p.majorWin]:['Sconfitta: '+p.loss,'Pareggio: '+p.draw,'Vittoria: '+p.win];
  return {title:'Regolamento campagna',campaign:meta.name,subtitle:statusText(meta.status)+' · Esportato '+date(at),sections:[
   {title:'Versione pubblicata',rows:[{title:'Versione '+snap.seq+(config.head?.id===versionId?' · Corrente':' · Storica'),lines:['Pubblicata '+date(v.at),'Autore: '+displayName(members,v.by),'La versione non modifica le prenotazioni precedenti.']}]},
   {title:'Regole narrative',rows:[{title:'Testo condiviso',lines:[snap.narrativeRules||'Nessuna regola narrativa.']}]},
   {title:'Preferenze scenari standard',rows:[{title:'Nuove proposte ufficiali',lines:[scenarioPreference(v).mode==='assigned'?'Assegnazione obbligatoria: '+(scenarioPreference(v).mask<=18?(scenarioNames[scenarioPreference(v).mask-1]||'#'+scenarioPreference(v).mask):'Personalizzato · pubblicazione '+scenarioPreference(v).slot.slice(1)):scenarioPreference(v).mode==='off'?'Nessuna preferenza condivisa.':(scenarioPreference(v).mode==='random-unique'?'Sorteggio anti-ripetizione':'Sorteggio standard')+' · Scenari: '+scenarioPreferenceIndices(scenarioPreference(v)).map(i=>scenarioNames[i-1]||'#'+i).join(', '),scenarioPreference(v).mode==='assigned'?'Obbligatoria per le nuove proposte; non modifica gli incontri concordati.':'Preferenza modificabile dai giocatori; non modifica gli incontri concordati.']}]},
   {title:'Impostazioni automatiche',rows:[{title:'Sistema a '+table.scale+' risultati',lines:[...(table.scale===5?['Soglia risultato maggiore: '+table.majorThreshold]:[]),...points]},{title:'Classifica',lines:[({total:'Totale',average:'Media',best:'Migliori N'}[ordering.method])+(ordering.method==='best'?' '+ordering.bestN:''),'Minimo partite: '+ordering.minPlayed,'Spareggi: '+(ordering.tieBreakers.map(t=>labels[t]).join(', ')||'Nessuno'),'Sostituzione compagnia: '+(ordering.replacement==='retain'?'Mantieni punti':'Azzera punti'),'Albo d’onore: '+(honorRoll?'Attivo':'Disattivato')]}]}
  ]};
 }
 // Minimal vector PDF, no network/fonts/dependencies. PDF commands contain ASCII
 // only; WinAnsi characters are octal escaped, other codepoints are visibly identified.
 const special={'€':128,'‘':145,'’':146,'“':147,'”':148,'•':149,'–':150,'—':151,'…':133,'Œ':140,'œ':156,'Š':138,'š':154,'Ž':142,'ž':158,'Ÿ':159,'™':153};
 const portable=s=>Array.from(String(s??'').normalize('NFC'),ch=>{const n=ch.codePointAt(0);return ch==='\n'?'\n':n===9||n===13?' ':n>=32&&n<=126||n>=160&&n<=255||Object.hasOwn(special,ch)?ch:n<32?' ':'[U+'+n.toString(16).toUpperCase()+']';}).join('');
 const pdfLiteral=s=>Array.from(s,ch=>{const n=special[ch]??ch.charCodeAt(0);return n<32||n>126||'()\\'.includes(ch)?'\\'+n.toString(8).padStart(3,'0'):ch;}).join('');
 function reportPdf(report){
  const W=595,H=842,M=39,limit=785,pages=[];let cmds,y;
  const rect=(x,t,w,h,c)=>cmds.push(c+' rg '+x+' '+(H-t-h)+' '+w+' '+h+' re f');
  const text=(x,t,s,sz,bold=false,c='0.11 0.17 0.15')=>cmds.push('BT /'+(bold?'F2':'F1')+' '+sz+' Tf '+c+' rg '+x+' '+(H-t)+' Td ('+pdfLiteral(s)+') Tj ET');
  // Conservative Helvetica glyph estimates in em; leave margin for bold and accents.
  const glyph=ch=> /[ilI.,:;! '|]/.test(ch)?.40:/[mwMW@%]/.test(ch)?1.05:/[A-Z0-9]/.test(ch)?.80:/[a-z]/.test(ch)?.65:.95;
  function wrap(s,max){const lines=[];for(const p of portable(s).split('\n')){let rest=p;while(rest){let width=0,end=0,space=-1;for(;end<rest.length;end++){const w=glyph(rest[end]);if(width+w>max)break;width+=w;if(rest[end]===' ')space=end;}if(end===rest.length){lines.push(rest);break;}const cut=space>0?space:Math.max(1,end);lines.push(rest.slice(0,cut));rest=rest.slice(cut).replace(/^ +/,'');}if(!p)lines.push('');}return lines;}
  function page(){cmds=[];pages.push(cmds);rect(0,0,W,H,'0.98 0.97 0.94');rect(22,22,W-44,64,'0.09 0.16 0.13');rect(22,84,W-44,2,'0.72 0.58 0.32');
   text(M,43,'BATTLE COMPANY MANAGER ONLINE',9,true,'0.91 0.79 0.48');
   text(M,67,portable(report.title),17,true,'1 0.98 0.89');y=100;
   for(const line of wrap(report.campaign,44)){text(M,y,line,11,true);y+=14;}
   for(const line of wrap(report.subtitle,68)){text(M,y,line,9);y+=13;}y+=8;
   rect(M,802,W-2*M,1,'0.72 0.58 0.32');text(M,817,'Campagne online · Pagina '+pages.length,9);}
  function ensure(h){if(y+h>limit)page();}
  function section(title){ensure(45);rect(M,y,W-2*M,25,'0.14 0.25 0.19');text(M+8,y+17,title,12,true,'1 0.98 0.89');y+=34;}
  page();
  for(const s of report.sections){section(s.title);if(!s.rows.length){ensure(17);text(M+8,y+10,'Nessun elemento.',10);y+=23;continue;}
   for(const row of s.rows){const lines=[...wrap(row.title,45).map(v=>({v,b:true})),...row.lines.flatMap(v=>wrap(v,49).map(v=>({v,b:false})))];
    ensure(Math.min(45,lines.length*14+10));for(let i=0;i<lines.length;i++){
     if(y+16>limit){page();section(s.title+' (segue)');text(M+8,y,'(continua)',9,true);y+=14;}
     text(M+8,y+12,lines[i].v,10,lines[i].b);y+=14;
    }y+=8;
   }
  }
  const objs=['','<< /Type /Catalog /Pages 2 0 R >>','', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'],kids=[];
  for(const p of pages){const pn=objs.length,stream=p.join('\n')+'\n';kids.push(pn+' 0 R');
   objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents '+(pn+1)+' 0 R >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream');}
  objs[2]='<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+pages.length+' >>';
  let out='%PDF-1.4\n',offsets=[];for(let i=1;i<objs.length;i++){offsets.push(out.length);out+=i+' 0 obj\n'+objs[i]+'\nendobj\n';}
  const xref=out.length;out+='xref\n0 '+objs.length+'\n0000000000 65535 f \n'+offsets.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+objs.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
  return Uint8Array.from(out,c=>c.charCodeAt(0));
 }
 // 24.8C: notifications are projections, never authority or private copies.
 const noticeKey=v=>{if(typeof v!=='string'||!/^[A-Za-z0-9_~-]{1,450}$/.test(v))throw Error('Notifica non valida.');return v;};
 function notificationRows({uid,meta,members,companies={},invites=[],events=[],adjustments=[],read={}}){
  id(uid);const actor=members[uid];if(actor?.state!=='active')throw Error('Accesso non disponibile.');
  const rows=[],active=['preparation','active'].includes(meta.status),isAdmin=actor.admin===true;
  const add=(key,type,at,person,destination,detail={})=>{if(at!==null)int(at,1,8640000000000000);rows.push({id:noticeKey(key),type,at,person,destination,...detail,read:read[key]===true});};
  for(const e of events){
   const key=e.id.replace(/[:/]/g,'~'),mine=e.people.includes(uid);
   if(e.type==='version'&&e.people[0]!==uid)add(key,'version',e.at,e.people[0],'ranking',{version:e.version});
   else if(e.type==='result'&&mine)add(key,'result',e.at,e.people.find(x=>x!==uid),'chronicle',{scoreFrom:e.scoreFrom,scoreTo:e.scoreTo,version:e.version});
   else if(e.type==='narrative'&&mine&&e.author!==uid)add(key,'narrative',e.at,e.author,'chronicle');
   else if(e.type==='story'&&e.author!==uid)add(key,'story',e.at,e.author,'chronicle');
   else if(e.type==='adjustment'&&mine)add(key,'adjustment',e.at,uid,'ranking',{points:e.points});
   else if(e.type==='closure'&&e.people[0]!==uid)add(key,'closure',e.at,e.people[0],'manage');
   else if(['turnOpened','turnClosed','turnDate','turnDecision'].includes(e.type)&&e.author!==uid&&(['turnOpened','turnClosed'].includes(e.type)||mine||isAdmin))add(key,e.type,e.at,e.author,'manage',{seq:e.seq});
   else if(e.type==='joined'&&isAdmin&&e.people[0]!==uid)add(key,'joined',e.at,e.people[0],'manage');
  }
  for(const a of adjustments){
   if(meta.status==='active'&&isAdmin&&a.state==='pending'&&a.by!==uid)add('adjustment~pending~'+id(a.id),'proposal',a.at,a.by,'ranking');
   if(a.state==='rejected'&&a.player===uid)add('adjustment~rejected~'+id(a.id),'rejectedMovement',a.decision.at,a.decision.by,'ranking');
  }
  for(const [u,c] of Object.entries(companies)){
   if(!c||!Object.hasOwn(members,u))continue;
   id(u);const revision=int(c.revision,1,2147483647);
   if(active&&isAdmin&&u!==uid&&members[u].state==='active'&&c.state==='pending')add('company~pending~'+u+'~'+revision,'companyPending',null,u,'manage');
   if(u===uid&&meta.companyApproval&&c.state==='approved')add('company~approved~'+uid,'companyApproved',null,uid,'overview');
   if(u===uid&&c.state==='rejected')add('company~rejected~'+uid+'~'+revision,'companyRejected',null,uid,'overview');
  }
  for(const c of invites){
   if(!active||!['official','friendly'].includes(c.kind)||c.from===c.to||![c.from,c.to].includes(uid))continue;
   const other=c.from===uid?c.to:c.from;if(members[other]?.state!=='active')continue;
   if(c.kind==='official'&&meta.status!=='active')continue;
   const incoming=c.to===uid,kind=id(c.kind),state=opt(c.state,['requested','accepted','declined','cancelled']);
   if((incoming&&state==='requested')||(!incoming&&['accepted','declined'].includes(state))){
    add('invite~'+kind+'~'+id(c.from)+'~'+id(c.to)+'~'+id(c.id)+'~'+state,'invite',c.createdAt,other,'battles',{kind,state,incoming,inviteDate:true});
   }
  }
  return unique(rows,x=>x).sort((a,b)=>Number(a.read)-Number(b.read)||(b.at??-1)-(a.at??-1)||compareId(a.id,b.id));
 }
 function notificationPage(rows,{unreadOnly=false,page=1}={}){
  int(page,1,Number.MAX_SAFE_INTEGER);
  const unread=rows.filter(r=>!r.read).length,filtered=unreadOnly?rows.filter(r=>!r.read):rows;
  const pages=Math.max(1,Math.ceil(filtered.length/10)),current=Math.min(page,pages);
  return {unread,total:filtered.length,pages,page:current,rows:filtered.slice((current-1)*10,current*10)};
 }
 // Fixed fictional fixtures for the administrator's local simulator only.
 function sample(){
  const players=['A','B','C','D','E'].map(id=>({id,companyId:'c'+id,state:id==='E'?'withdrawn':'active'}));
  const pairs=[['A','B',7,2],['B','C',3,2],['C','A',4,4],['E','A',2,1]];
  return {players,results:pairs.map(([from,to,scoreFrom,scoreTo],i)=>({id:'m'+i,kind:'official',state:'final',version:'v1',from,to,fromCompany:'c'+from,toCompany:'c'+to,scoreFrom,scoreTo}))};
 }
 return Object.freeze({normalizeTable,normalizeOrdering,normalizeSettings,settingsFromVersion,normalizeScenarioPreference,scenarioPreference,assignedScenario,scenarioPreferenceIndices,normalizeNarrativeRules,displayNarrativeRules,regulationSnapshot,score,calculate,flattenLedger,flattenAdjustments,flattenNarratives,flattenStoryEvents,narrativeText,statistics,honors,chronicle,chroniclePage,chronicleTypes,chronicleText,chronicleReport,rankingReport,regulationReport,reportPdf,noticeKey,notificationRows,notificationPage,sample});
});
