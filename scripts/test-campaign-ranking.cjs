'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const R=require('../www/js/campaign-ranking.js');
const t={scale:5,majorThreshold:4,points:{majorLoss:0,loss:1,draw:2,win:3,majorWin:4}};
const order={method:'total',bestN:2,minPlayed:1,tieBreakers:['wins','difference'],replacement:'retain'};
const fixture=()=>({...R.sample(),versions:{v1:t},ordering:order});
const calc=(extra={})=>R.calculate({...fixture(),...extra});
const get=(r,id)=>[...r.ranked,...r.unranked].find(x=>x.id===id);
test('three outcomes ignore the major threshold',()=>{const table={...t,scale:3};assert.deepEqual(R.score(table,9,0),{outcome:'win',points:3});assert.deepEqual(R.score(table,0,9),{outcome:'loss',points:1});});
test('five outcomes are mirrored and include exact threshold',()=>{for(const [a,b,o,p] of [[4,0,'majorWin',4],[3,0,'win',3],[4,4,'draw',2],[0,3,'loss',1],[0,4,'majorLoss',0]])assert.deepEqual(R.score(t,a,b),{outcome:o,points:p});});
test('invalid input and unordered scores rejected',()=>{for(const table of [{...t,scale:4},{...t,majorThreshold:0},{...t,points:{...t.points,loss:5}},{...t,points:{...t.points,win:'3'}}])assert.throws(()=>R.normalizeTable(table));assert.throws(()=>R.score(t,-1,0));});
test('total places active players and preserves retired history',()=>{const r=calc();assert.deepEqual(r.ranked.map(x=>[x.id,x.rank,x.battlePoints]),[['A',1,7],['B',2,3],['C',3,3]]);assert.equal(get(r,'E').rank,null);assert.equal(get(r,'E').played,1);assert.equal(get(r,'D').played,0);});
test('average uses unrounded ratios',()=>{const a=get(calc({ordering:{...order,method:'average'}}),'A');assert.deepEqual(a.value,{numerator:7,denominator:3});});
test('best N takes highest N battle points only',()=>{assert.equal(get(calc({ordering:{...order,method:'best',bestN:2}}),'A').value.numerator,6);});
test('minimum removes ranking but retains history',()=>{const r=calc({ordering:{...order,minPlayed:3}});assert.deepEqual(r.ranked.map(x=>x.id),['A']);assert.equal(get(r,'B').played,2);});
test('zero games never assigned a rank even with minimum zero',()=>{assert.equal(get(calc({ordering:{...order,minPlayed:0}}),'D').rank,null);});
test('complete ties share position with competition gap',()=>{const r=calc({ordering:{...order,tieBreakers:[]}});assert.deepEqual(r.ranked.map(x=>[x.id,x.rank]),[['A',1],['B',2],['C',2]]);});
test('ties use administrator ordering rather than display name',()=>{let r=calc({ordering:{...order,tieBreakers:['scored']}});assert.deepEqual(r.ranked.map(x=>x.id),['A','C','B']);});
test('duplicate tie-breakers rejected',()=>{assert.throws(()=>calc({ordering:{...order,tieBreakers:['wins','wins']}}));});
test('pending, cancelled and friendly results excluded',()=>{const f=fixture(),base=f.results[0];assert.deepEqual(calc({results:[...f.results,{...base,id:'p',state:'pending'},{...base,id:'c',state:'cancelled'},{...base,id:'f',kind:'friendly'}]}),calc());});
test('exact replay does not duplicate points, inconsistent replay rejected',()=>{const f=fixture();assert.deepEqual(calc({results:[...f.results,f.results[0]]}),calc());assert.throws(()=>calc({results:[...f.results,{...f.results[0],scoreFrom:8}]}));});
test('versioned rules: only new match version receives changed table',()=>{const f=fixture();const v2={...t,points:{majorLoss:0,loss:1,draw:2,win:3,majorWin:8}};const extra={...f.results[0],id:'v2match',version:'v2'};assert.equal(get(calc({versions:{v1:t,v2},results:[...f.results,extra]}),'A').battlePoints,15);});
test('unknown version and unknown player fail closed',()=>{const f=fixture();assert.throws(()=>calc({results:[{...f.results[0],version:'missing'}]}));assert.throws(()=>calc({results:[{...f.results[0],from:'Z'}]}));});
test('approved adjustment separate from total and replay-safe',()=>{const a={id:'a',player:'B',companyId:'cB',points:5,state:'approved',reason:'Bonus'};const r=get(calc({adjustments:[a,a,{...a,id:'b',state:'pending'}]}),'B');assert.equal(r.battlePoints,3);assert.equal(r.adjustment,5);assert.equal(r.value.numerator,8);});
test('adjustment added after average and best N, signed values accepted',()=>{const a={id:'x',player:'A',companyId:'cA',points:-2,state:'approved',reason:'Penalità'};assert.deepEqual(get(calc({adjustments:[a],ordering:{...order,method:'average'}}),'A').value,{numerator:1,denominator:3});assert.equal(get(calc({adjustments:[a],ordering:{...order,method:'best'}}),'A').value.numerator,4);});
test('invalid or conflicting adjustment fails closed',()=>{const a={id:'x',player:'A',companyId:'cA',points:3,state:'approved',reason:'Bonus'};assert.throws(()=>calc({adjustments:[a,{...a,points:4}]}));assert.throws(()=>calc({adjustments:[{...a,reason:' '}]}));});
test('replacement may reset own points without altering opponent',()=>{const f=fixture();f.players[0].companyId='newA';const r=calc({players:f.players,ordering:{...order,replacement:'reset'}});assert.equal(get(r,'A').played,0);assert.equal(get(r,'B').played,2);assert.equal(get(calc({players:f.players}),'A').played,3);});
test('expelled players preserved in history but not active rankings',()=>{const f=fixture();f.players[1].state='expelled';const r=calc({players:f.players});assert.equal(get(r,'B').rank,null);assert.equal(get(r,'B').battlePoints,3);});
test('no mutation of inputs and stable independent of ledger order',()=>{const f=fixture(),copy=JSON.stringify(f);R.calculate(f);assert.equal(JSON.stringify(f),copy);assert.deepEqual(R.calculate({...f,results:f.results.slice().reverse()}),R.calculate(f));});
test('malformed player identity and duplicate player rejected',()=>{const f=fixture();assert.throws(()=>calc({players:[...f.players,f.players[0]]}));assert.throws(()=>calc({players:[{id:'a/b',companyId:'c',state:'active'}]}));});
test('ranking settings canonical round-trip through persistence',()=>{const v=R.normalizeSettings({table:t,ordering:order});assert.equal(v.tie3,'none');assert.equal(v.threshold,4);const x=R.settingsFromVersion(v);assert.deepEqual(R.normalizeSettings(x),v);});
test('disabled ranking fields canonicalized without affecting 3-result or total settings',()=>{const v=R.normalizeSettings({table:{...t,scale:3},ordering:{...order,method:'total'}});assert.equal(v.threshold,1);assert.equal(v.majorLoss,v.loss);assert.equal(v.majorWin,v.win);assert.equal(v.bestN,1);});
test('stored invalid settings fail validation',()=>{const v=R.normalizeSettings({table:t,ordering:order});assert.throws(()=>R.settingsFromVersion({...v,tie3:'wins'}));assert.throws(()=>R.settingsFromVersion({...v,win:99}));});

test('flatten authoritative nested keys avoids collisions across participants',()=>{const r={version:'v1',source:'online',matchId:'m',scoreFrom:6,scoreTo:2,at:1};const results=R.flattenLedger({A:{B:{m:r},C:{m:r}}});assert.equal(results.length,2);assert.notEqual(results[0].id,results[1].id);const players=['A','B','C'].map(id=>({id,companyId:id,state:'active'}));const ranked=R.calculate({players,results,versions:{v1:t},ordering:order});assert.equal(get(ranked,'A').battlePoints,8);});
test('malformed public ledger fails closed',()=>assert.throws(()=>R.flattenLedger({A:{A:{m:{}}}})));

test('old settings without honorRoll remain disabled; new versions carry a strict boolean',()=>{
 const old=R.normalizeSettings({table:t,ordering:order});delete old.honorRoll;
 assert.equal(R.settingsFromVersion(old).honorRoll,false);
 assert.equal(R.settingsFromVersion({...old,honorRoll:true}).honorRoll,true);
 assert.throws(()=>R.normalizeSettings({table:t,ordering:order,honorRoll:'true'}));
});
const statFixture=()=>{const f=fixture();return {...f,results:f.results.map((r,i)=>({...r,source:i%2?'offline':'online'}))};};
test('statistics show public outcomes, individual averages, sources, historical participants',()=>{
 const f=statFixture(),rows=R.statistics(f),a=rows.find(r=>r.id==='A'),e=rows.find(r=>r.id==='E'),d=rows.find(r=>r.id==='D');
 assert.equal(a.played,3);assert.equal(a.online,2);assert.equal(a.offline,1);assert.equal(a.majorWins,1);
 assert.equal(a.winRate,1/3);assert.equal(a.averagePoints,7/3);assert.equal(a.scored,12);assert.equal(a.against,8);
 assert.equal(e.state,'withdrawn');assert.equal(e.played,1);assert.equal(d.winRate,null);
});
test('statistics ignore non-final or friendly and exact repeats; conflicting provenance fails closed',()=>{
 const f=statFixture(),r=f.results[0];assert.deepEqual(R.statistics({...f,results:[...f.results,r,{...r,id:'friendly',kind:'friendly'},{...r,id:'pending',state:'pending'}]}),R.statistics(f));
 assert.throws(()=>R.statistics({...f,results:[...f.results,{...r,source:'offline'}]}));
});
test('honors share ties, exclude inactive and zero games and do not award points',()=>{
 const rows=R.statistics(statFixture()),original=JSON.stringify(rows),bad={id:'X',state:'expelled',played:4,wins:99,majorWins:99,scored:99,difference:99};
 const awards=R.honors([...rows,bad]);assert.deepEqual(awards.find(a=>a.key==='wins').players,['A','B']);
 assert.deepEqual(awards.find(a=>a.key==='majorWins').players,['A']);assert.equal(JSON.stringify(rows),original);
 assert.deepEqual(R.honors([{id:'D',state:'active',played:0,wins:0,majorWins:0,scored:0,difference:0}]),[]);
});
test('statistics respect replacement identity and use original version for major outcomes',()=>{
 const f=statFixture();f.players[0].companyId='newA';
 assert.equal(R.statistics({...f,ordering:{...order,replacement:'reset'}}).find(r=>r.id==='A').played,0);
 const v2={...t,majorThreshold:9};const rows=R.statistics({...f,versions:{v1:t,v2},results:f.results.map((r,i)=>i===0?{...r,version:'v2'}:r)});
 assert.equal(rows.find(r=>r.id==='A').majorWins,0);
});

const movement=(player='A',by='B',points=4)=>({player,companyId:player,by,points,reason:'Evento',version:'v1',at:10});
test('direct adjustment is approved only with matching immutable author decision',()=>{
 const a=movement();const r=R.flattenAdjustments({one:{...a,decision:{by:'B',state:'approved',reason:'Evento',at:10}}});
 assert.equal(r[0].state,'approved');assert.equal(get(calc({adjustments:r}),'A').adjustment,4);
 assert.throws(()=>R.flattenAdjustments({one:a}));
 assert.throws(()=>R.flattenAdjustments({one:{...a,decision:{by:'A',state:'approved',reason:'Evento',at:10}}}));
});
test('self proposal remains pending until distinct decision; rejected never counts',()=>{
 const a=movement('A','A',-3);const pending=R.flattenAdjustments({one:a});
 assert.equal(pending[0].state,'pending');assert.equal(get(calc({adjustments:pending}),'A').adjustment,0);
 assert.throws(()=>R.flattenAdjustments({one:{...a,decision:{by:'A',state:'approved',reason:'Evento',at:11}}}));
 const rejected=R.flattenAdjustments({one:{...a,decision:{by:'B',state:'rejected',reason:'No',at:11}}});
 assert.equal(get(calc({adjustments:rejected}),'A').adjustment,0);
 const accepted=R.flattenAdjustments({one:{...a,decision:{by:'B',state:'approved',reason:'Sì',at:11}}});
 assert.equal(get(calc({adjustments:accepted}),'A').adjustment,-3);
});
test('compensating movement preserves results, no new game or rank for zero games',()=>{
 const a=movement('A','B',5),b=movement('A','B',-5),d=movement('D','B',8);
 const approved=x=>({...x,decision:{by:x.by,state:'approved',reason:x.reason,at:x.at}});
 const adj=R.flattenAdjustments({one:approved(a),two:approved(b),three:approved(d)});
 const r=calc({adjustments:adj});assert.deepEqual(get(r,'A'),get(calc(),'A'));assert.equal(get(r,'D').rank,null);assert.equal(get(r,'D').played,0);assert.equal(get(r,'D').adjustment,8);
});
test('invalid movements fail closed and stats/honors remain independent',()=>{
 const a=movement('A','A');for(const bad of [{...a,points:0},{...a,points:1000},{...a,reason:' '},{...a,companyId:'B'}])assert.throws(()=>R.flattenAdjustments({one:bad}));
 const f=statFixture();const before=R.statistics(f);assert.deepEqual(R.statistics({...f,adjustments:[{id:'one',...a,state:'approved'}]}),before);
});

const diaryFixture=()=>{
 const members={A:{kind:'player',joinedAt:10,name:'A',privateEmail:'SECRET'},B:{kind:'player',joinedAt:11,name:'B',state:'withdrawn'},C:{kind:'observer',joinedAt:12}};
 const version={...R.normalizeSettings({table:t,ordering:order}),seq:1,by:'A',at:13};
 const results=R.flattenLedger({A:{B:{m:{version:'v1',source:'online',matchId:'m',scoreFrom:6,scoreTo:2,at:15}}}});
 const adjustments=R.flattenAdjustments({one:{...movement('B','A',2),at:16,decision:{by:'A',state:'approved',reason:'Bonus',at:16}},two:{...movement('A','A',4),at:17},three:{...movement('A','A',-1),at:18,decision:{by:'B',state:'rejected',reason:'No',at:19}}});
 return {meta:{createdAt:9,owner:'A',closure:{by:'A',at:25,reason:'Chiusura'}},members,results,versions:{v1:version},adjustments};
};
test('chronicle separates public game facts from shared audit and omits private fields',()=>{
 const f=diaryFixture(),copy=JSON.stringify(f),events=R.chronicle(f),game=R.chroniclePage(events),audit=R.chroniclePage(events,{view:'audit'});
 assert.equal(game.total,6);assert.equal(audit.total,6);assert.equal(game.rows.filter(r=>r.type==='adjustment').length,1);
 assert.equal(audit.rows.filter(r=>r.type==='proposal').length,2);assert.equal(audit.rows.filter(r=>r.type==='rejected').length,1);
 assert.equal(audit.rows.filter(r=>r.type==='closure').length,1);assert.equal(JSON.stringify(f),copy);assert(!JSON.stringify(events).includes('SECRET'));
 assert(!game.rows.some(r=>r.reason));assert(game.rows.find(r=>r.type==='result').pointsFrom===4);
});
test('chronicle preserves historically versioned scores and ignores pending/friendly results',()=>{
 const f=diaryFixture(),r=f.results[0];f.versions.v2={...f.versions.v1,seq:2,at:21,majorWin:9};
 f.results.push({...r,id:'unconfirmed',state:'pending'},{...r,id:'casual',kind:'friendly'},r);
 const events=R.chronicle(f),games=R.chroniclePage(events,{type:'result'});
 assert.equal(games.total,1);assert.equal(games.rows[0].pointsFrom,4);assert.equal(games.rows[0].version,1);
 assert.equal(R.chroniclePage(events,{person:'B',type:'result'}).total,1);
 assert.equal(R.chroniclePage(events,{person:'C',type:'result'}).total,0);
});
test('chronicle stable paginated ordering, fixed ten cards, exact duplicates removed',()=>{
 const f=diaryFixture(),r=f.results[0];f.results=Array.from({length:22},(_,i)=>({...r,id:'m'+i,at:30+i%3}));
 const x=R.chronicle(f);assert.deepEqual(R.chronicle({...f,results:f.results.slice().reverse()}),x);
 const pages=[1,2,3].map(page=>R.chroniclePage(x,{type:'result',page}));
 assert.deepEqual(pages.map(p=>p.rows.length),[10,10,2]);assert.equal(new Set(pages.flatMap(p=>p.rows.map(e=>e.id))).size,22);
 assert.equal(R.chroniclePage(x,{type:'result',page:99}).page,3);
 assert.throws(()=>R.chroniclePage(x,{view:'game',type:'proposal'}));
});
test('chronicle fails closed on conflicting duplicates, missing historical versions or timestamps',()=>{
 const f=diaryFixture(),r=f.results[0];
 assert.throws(()=>R.chronicle({...f,results:[r,{...r,scoreFrom:7}]}));
 assert.throws(()=>R.chronicle({...f,results:[{...r,version:'missing'}]}));
 assert.throws(()=>R.chronicle({...f,results:[{...r,at:0}]}));
});
test('independent approved self movement is timestamped at decision only in game chronicle',()=>{
 const f=diaryFixture(),a=movement('A','A',4);
 f.adjustments=R.flattenAdjustments({self:{...a,decision:{by:'B',at:20,state:'approved',reason:'Sì'}}});
 const x=R.chronicle(f);assert.equal(R.chroniclePage(x,{type:'adjustment'}).rows[0].at,20);
 const audit=R.chroniclePage(x,{view:'audit',person:'B'});assert.equal(audit.rows.length,1);assert.equal(audit.rows[0].decider,'B');
});

test('narratives are separate public game events tied to the historical result and both participants',()=>{
 const f=diaryFixture(),stories={A:{B:{m:{A:{text:'Il ponte resistette.',at:20},B:{text:'La ritirata.',at:21}}}}};
 f.narratives=R.flattenNarratives(stories);const events=R.chronicle(f),rows=R.chroniclePage(events,{type:'narrative'}).rows;
 assert.equal(rows.length,2);assert.equal(rows[0].author,'B');assert.equal(rows[0].battleAt,15);assert.equal(rows[0].version,1);assert.equal(rows[0].scoreFrom,6);
 assert.equal(R.chroniclePage(events,{type:'narrative',person:'A'}).total,2);
 assert.equal(R.chroniclePage(events,{type:'narrative',person:'C'}).total,0);
 assert.equal(R.chroniclePage(events,{view:'audit'}).total,6);
 assert.deepEqual(R.chronicle({...f,narratives:[...f.narratives,...f.narratives]}),events);
 assert.equal(R.chroniclePage(events,{type:'result'}).total,1);
});
test('narratives reject invalid authors, missing results, pre-result dates and extra fields',()=>{
 const f=diaryFixture(),record={text:'Testo',at:20};
 for(const tree of [{A:{B:{m:{C:record}}}},{A:{A:{m:{A:record}}}},{A:{B:{m:{A:{...record,private:'x'}}}}},{A:{B:{m:{A:{...record,text:' '}}}}}])assert.throws(()=>R.flattenNarratives(tree));
 const n=R.flattenNarratives({A:{B:{m:{A:record}}}})[0];
 for(const invalid of [{...n,resultId:'A/B/missing'},{...n,at:14},{...n,by:'C'},{...n,id:'fake'}])assert.throws(()=>R.chronicle({...f,narratives:[invalid]}));
 assert.throws(()=>R.chronicle({...f,narratives:[n,{...n,text:'Diverso'}]}));
});
test('narrative input is bounded and normalized, markup stays literal text',()=>{
 assert.equal(R.narrativeText('  Il ponte\n  resistette. '),'Il ponte resistette.');
 assert.equal(R.narrativeText('<b>Test</b>'),'<b>Test</b>');
 assert.equal(R.narrativeText('a'.repeat(1500)).length,1500);
 for(const text of [' ','★','a'.repeat(1501),null])assert.throws(()=>R.narrativeText(text));
});

test('notifications project relevant authoritative events without private text',()=>{
 const f=diaryFixture();f.meta.status='active';f.members.A.state='active';f.members.A.admin=true;f.members.B.state='active';f.members.C.state='active';
 f.narratives=R.flattenNarratives({A:{B:{m:{B:{text:'SECRET NARRATIVE',at:20}}}}});
 const events=R.chronicle(f);
 const n=R.notificationRows({...f,events,uid:'A',companies:{B:{state:'pending',revision:1,reason:'SECRET REASON'}},invites:[{kind:'official',from:'B',to:'A',id:'m2',state:'requested',createdAt:30},{kind:'friendly',from:'B',to:'C',id:'alien',state:'requested',createdAt:30}]});
 for(const type of ['result','narrative','companyPending','invite','joined'])assert(n.some(x=>x.type===type),type);
 assert(!n.some(x=>x.id.includes('alien')));assert(!JSON.stringify(n).includes('SECRET'));
 assert.equal(n.find(x=>x.type==='companyPending').at,null);
 const observer=R.notificationRows({...f,events,uid:'C',companies:{B:{state:'pending',revision:1}}});
 assert(observer.some(x=>x.type==='version'));assert(!observer.some(x=>['result','companyPending','narrative','proposal'].includes(x.type)));
});
test('read marks are per projection, stable, paginate and exclude inactive members',()=>{
 const f=diaryFixture();f.meta.status='archived';f.members.A.state='active';f.members.B.state='active';
 const events=R.chronicle(f),base={...f,events,uid:'B'};
 const rows=R.notificationRows(base),marked=R.notificationRows({...base,read:{[rows[0].id]:true}});
 assert.equal(marked.filter(x=>x.read).length,1);assert.equal(R.notificationPage(marked,{unreadOnly:true}).total,rows.length-1);
 assert(!marked.some(x=>x.type==='invite'||x.type==='proposal'));
 assert.throws(()=>R.notificationRows({...base,uid:'C'}));
 const many=Array.from({length:23},(_,i)=>({id:'m'+i,read:i===0}));
 assert.equal(R.notificationPage(many,{page:2}).rows.length,10);
 assert.equal(R.notificationPage(many,{page:8}).page,3);
 assert.throws(()=>R.noticeKey('a/b'));assert.throws(()=>R.noticeKey('a'.repeat(451)));
});
test('company read mark stable after revision increase; invite state transitions have distinct keys',()=>{
 const members={A:{state:'active',kind:'player'},B:{state:'active',kind:'player'}},meta={status:'active',companyApproval:true};
 const base={uid:'A',members,meta,companies:{A:{state:'approved',revision:1}},invites:[{kind:'official',from:'A',to:'B',id:'m',state:'accepted',createdAt:5}]};
 const first=R.notificationRows(base),second=R.notificationRows({...base,companies:{A:{state:'approved',revision:2}},read:{'company~approved~A':true}});
 assert.equal(first.find(x=>x.type==='companyApproved').id,second.find(x=>x.type==='companyApproved').id);
 assert(second.find(x=>x.type==='companyApproved').read);
 assert.notEqual(first.find(x=>x.type==='invite').id,R.notificationRows({...base,invites:[{...base.invites[0],state:'declined'}]}).find(x=>x.type==='invite').id);
});

test('PDF ranking is a public projection with exact ranks, approved points and no private fields',()=>{
 const f=diaryFixture();f.meta.name='Campagna (test)';f.meta.status='archived';f.members.A.state='active';f.members.A.name='Éowyn';
 const input={...f,config:{head:{id:'v1'},versions:f.versions},at:30},copy=JSON.stringify(input);
 const report=R.rankingReport(input),json=JSON.stringify(report);
 assert(json.includes('Posizione 1 · Éowyn'));assert(json.includes('4 punti classifica'));assert(json.includes('Ritirato'));
 for(const secret of ['SECRET','privateEmail','Chiusura','Proposta propria','companyId'])assert(!json.includes(secret));
 assert.equal(JSON.stringify(input),copy);
 const pdf=Buffer.from(R.reportPdf(report)).toString('ascii');assert(pdf.startsWith('%PDF-1.4'));assert(pdf.includes('Classifica attiva'));assert(pdf.includes('Fuori classifica'));assert(pdf.includes('\\311owyn'));
});
test('PDF chronicles export all filtered pages, keep game and audit separate, and never serialize ids',()=>{
 const f=diaryFixture(),r=f.results[0];f.meta.name='Campagna';f.meta.status='active';
 f.results=Array.from({length:25},(_,i)=>({...r,id:'event'+i,at:30+i}));
 const events=R.chronicle(f),base={meta:f.meta,members:f.members,events,at:60};
 const game=R.chronicleReport({...base,filters:{view:'game',type:'result',person:'A',page:2}});
 assert.equal(game.sections[1].rows.length,25);assert(!JSON.stringify(game).includes('event0'));assert(!JSON.stringify(game).includes('Chiusura'));assert.equal(game.sections[0].rows[0].title,'25 eventi');
 const audit=R.chronicleReport({...base,filters:{view:'audit',type:'closure'}});
 assert.equal(audit.sections[1].rows.length,1);assert(audit.sections[1].rows[0].lines.includes('Chiusura'));assert(!JSON.stringify(audit).includes('Punti campagna'));
 const empty=R.chronicleReport({...base,filters:{view:'game',type:'result',person:'C'}});
 assert.equal(empty.sections[1].rows.length,0);assert(Buffer.from(R.reportPdf(empty)).includes('Nessun elemento.'));
});
test('PDF layout paginates long contents, escapes PDF syntax and has valid ASCII stream offsets',()=>{
 const rows=Array.from({length:40},(_,i)=>({title:'Evento '+i,lines:[('Lungo (test) \\ testo ★ ').repeat(65)]}));
 const pdf=Buffer.from(R.reportPdf({title:'Cronache',campaign:'Campagna (test)',subtitle:'Archivio',sections:[{title:'Diario di gioco',rows}]})).toString('ascii');
 assert(pdf.includes('\\050test\\051'));assert(pdf.includes('\\134'));assert(pdf.includes('[U+2605]'));assert(pdf.includes('Evento 39'));
 const start=Number(/startxref\n(\d+)/.exec(pdf)[1]);assert.equal(pdf.slice(start,start+4),'xref');
 const xref=pdf.slice(start).split('\n'),count=Number(xref[1].split(' ')[1]);for(let i=1;i<count;i++){const off=Number(xref[i+2].slice(0,10));assert(pdf.slice(off).startsWith(i+' 0 obj'));}
 for(const match of pdf.matchAll(/<< \/Length (\d+) >>\nstream\n/g)){const begin=match.index+match[0].length;assert.equal(pdf.slice(begin+Number(match[1]),begin+Number(match[1])+9),'endstream');}
 assert(Number(/\/Count (\d+)/.exec(pdf)[1])>5);
});
test('empty ranking PDF remains valid, honor roll remains disabled unless enabled',()=>{
 const f=diaryFixture();f.meta.name='Campagna';f.meta.status='active';f.members.A.state='active';
 const base={...f,at:60};
 const empty=R.rankingReport({...base,config:{head:null,versions:{}}});
 assert(Buffer.from(R.reportPdf(empty)).includes('Nessun regolamento classifica pubblicato'));
 const current={head:{id:'v1'},versions:f.versions};
 assert(!R.rankingReport({...base,config:current}).sections.some(x=>x.title==='Albo d’onore'));
 assert(R.rankingReport({...base,config:{...current,versions:{v1:{...f.versions.v1,honorRoll:true}}}}).sections.some(x=>x.title==='Albo d’onore'));
});

test('written rules preserve multi-line text and safely normalize line endings',()=>{assert.equal(R.normalizeNarrativeRules('  Riga A\r\nRiga B <testo>  '),'Riga A\nRiga B <testo>');assert.equal(R.normalizeNarrativeRules(''),'');assert.equal(R.normalizeNarrativeRules('x'.repeat(4000)).length,4000);});
test('written rules reject nontext, oversized or nonprinting control characters',()=>{for(const x of [null,1,{},'x'.repeat(4001),'x\u0001y'])assert.throws(()=>R.normalizeNarrativeRules(x));});
test('regulation snapshot uses exact referenced version and legacy empty text',()=>{const id='c'.repeat(32);assert.deepEqual(R.regulationSnapshot(id,{seq:1}),{id,seq:1,narrativeRules:''});assert.deepEqual(R.regulationSnapshot(id,{seq:2,narrativeRules:'Test',by:'UID',at:10}),{id,seq:2,narrativeRules:'Test'});for(const v of [null,{seq:0},{seq:1001},{seq:1,narrativeRules:null}])assert.throws(()=>R.regulationSnapshot(id,v));assert.throws(()=>R.regulationSnapshot('bad',{seq:1}));});

test('direct-write control characters are visibly replaced during safe consultation',()=>{assert.equal(R.displayNarrativeRules('A\u0001B\r\nC'),'A\uFFFDB\nC');assert.equal(R.regulationSnapshot('c'.repeat(32),{seq:1,narrativeRules:'A\u0001B'}).narrativeRules,'A\uFFFDB');});
test('regulation PDF report selects published historical version only',()=>{
 const old='a'.repeat(32),current='b'.repeat(32),base={...R.normalizeSettings({table:{scale:3,points:{loss:0,draw:1,win:3}},ordering:{method:'total',minPlayed:1,tieBreakers:['wins'],replacement:'retain'}}),seq:1,by:'owner',at:10,narrativeRules:'Regola storica\nSeconda riga'};
 const input={meta:{name:'Campagna',status:'active'},members:{owner:{name:'Marco',email:'private@example.test'}},config:{head:{id:current,seq:2},versions:{[old]:base,[current]:{...base,seq:2,narrativeRules:'Regola corrente'}}},versionId:old,at:20};
 const report=R.regulationReport(input),json=JSON.stringify(report);assert(json.includes('Versione 1'));assert(json.includes('Storica'));assert(json.includes('Regola storica'));assert(!json.includes('Regola corrente'));assert(!json.includes('private@example'));assert(!json.includes('Sconfitta maggiore'));assert(json.includes('Vittoria: 3'));
 const pdf=Buffer.from(R.reportPdf(report)).toString('ascii');assert(pdf.startsWith('%PDF-1.4'));assert(pdf.includes('Regola storica'));assert(pdf.includes('Seconda riga'));assert.throws(()=>R.regulationReport({...input,versionId:'c'.repeat(32)}));
});
test('regulation report supports legacy empty narrative and long literal text',()=>{
 const id='a'.repeat(32),version={...R.normalizeSettings({table:{scale:5,majorThreshold:4,points:{majorLoss:0,loss:1,draw:2,win:3,majorWin:4}},ordering:{method:'best',bestN:2,minPlayed:0,tieBreakers:[],replacement:'reset'},honorRoll:true}),seq:1,by:'owner',at:10};
 const args={meta:{name:'Campagna',status:'archived'},members:{},config:{head:{id,seq:1},versions:{[id]:version}},versionId:id,at:20};assert(JSON.stringify(R.regulationReport(args)).includes('Nessuna regola narrativa.'));
 version.narrativeRules='(test) <tag>\\\n'+'X'.repeat(3980);const pdf=Buffer.from(R.reportPdf(R.regulationReport(args))).toString('ascii');assert(pdf.includes('\\050test\\051'));assert(pdf.includes('<tag>'));assert(pdf.includes('continua'));assert(pdf.includes('Migliori N 2'));assert(pdf.includes('Soglia risultato maggiore: 4'));
});

test('legacy scenario preference is free and standard group is bounded',()=>{
 assert.deepEqual(R.scenarioPreference({}),{mode:'off',mask:262143});
 assert.deepEqual(R.scenarioPreferenceIndices({mode:'random',mask:65}),[1,7]);
 assert.deepEqual(R.scenarioPreferenceIndices({mode:'random-unique',mask:258048}),[13,14,15,16,17,18]);
});
test('scenario preferences reject ambiguous, invalid and empty groups',()=>{
 for(const value of [null,{},[],{mode:'manual',mask:1},{mode:'random',mask:0},{mode:'random',mask:262144},{mode:'random',mask:1.5},{mode:'random',mask:'1'},{mode:'off',mask:1},{mode:'random',mask:1,extra:true}])assert.throws(()=>R.normalizeScenarioPreference(value));
});
test('administrative assignment canonical and distinct from group mask',()=>{
 assert.equal(R.assignedScenario({mode:'assigned',mask:18}),18);
 assert.equal(R.assignedScenario({mode:'assigned',mask:19,slot:'s40'}),'custom:s40');
 for(const p of [{mode:'assigned',mask:19},{mode:'assigned',mask:20},{mode:'random',mask:19,slot:'s1'},{mode:'assigned',mask:19,slot:'s41'}])assert.throws(()=>R.normalizeScenarioPreference(p));
});

test('admin story and existing approved adjustment appear in diary, PDF and all member notices without changing points',()=>{
 const f=diaryFixture(),op='a'.repeat(32),event='b'.repeat(32);
 f.adjustments[0].id=op;f.meta.status='active';f.members.A.state=f.members.B.state=f.members.C.state='active';
 f.storyEvents=R.flattenStoryEvents({[event]:{by:'A',at:22,text:'<b>Viaggio</b>',adjustment:op}});
 const events=R.chronicle(f),stories=R.chroniclePage(events,{type:'story',person:'B'});
 assert.equal(stories.total,1);assert.equal(stories.rows[0].linked.points,2);assert.equal(R.chroniclePage(events,{type:'adjustment'}).total,1);
 assert.equal(R.chroniclePage(events,{view:'audit'}).total,6);assert.equal(R.chronicleText(stories.rows[0],f.members).extra,'<b>Viaggio</b>');
 const report=R.chronicleReport({...f,events,filters:{view:'game',type:'story'},at:25});assert(JSON.stringify(report).includes('Rettifica già approvata'));
 assert(Buffer.from(R.reportPdf(report)).includes('Viaggio'));
 for(const uid of ['B','C'])assert(R.notificationRows({...f,events,uid}).some(n=>n.type==='story'&&n.person==='A'));
 assert(!R.notificationRows({...f,events,uid:'A'}).some(n=>n.type==='story'));
});
test('story ingestion rejects malformed, forged scoring fields, missing or rejected correction',()=>{
 const f=diaryFixture(),event='b'.repeat(32),row={by:'A',at:22,text:'Viaggio'};
 for(const v of [{...row,points:5},{...row,text:' '},{...row,adjustment:'bad'},{...row,at:0}])assert.throws(()=>R.flattenStoryEvents({[event]:v}));
 assert.equal(R.chroniclePage(R.chronicle({...f,storyEvents:R.flattenStoryEvents({[event]:row})}),{type:'story'}).total,1);
 assert.throws(()=>R.chronicle({...f,storyEvents:R.flattenStoryEvents({[event]:{...row,adjustment:'c'.repeat(32)}})}));
 f.adjustments[2].id='d'.repeat(32);
 assert.throws(()=>R.chronicle({...f,storyEvents:R.flattenStoryEvents({[event]:{...row,adjustment:'d'.repeat(32)}})}));
});
