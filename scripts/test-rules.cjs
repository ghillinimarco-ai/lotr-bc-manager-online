'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const noop=()=>{};
const errors=[];
const ctx=vm.createContext({console:{...console,error:(...args)=>{errors.push(args);console.error(...args)}},document:{addEventListener:noop,createElement:()=>({}),head:{appendChild:noop}},addEventListener:noop,render:noop,extras:()=>({h:[],t:[]}),scoreSec:()=>'',endBattle:noop,hero:noop});
ctx.window=ctx;
function load(file){vm.runInContext(fs.readFileSync(file,'utf8'),ctx,{filename:file});}
load('www/js/database.js');
load('www/js/advancement-data.js');
// Load the real declarative recruitment tables; avoid unrelated browser initialization.
const company=fs.readFileSync('www/js/company-init.js','utf8');
const start=company.indexOf('window.BCRecruitmentData = {');
if(start<0)throw Error('Recruitment data not found');
let end=start,depth=0,quote=false,escaped=false,opened=false;
for(;end<company.length;end++){
 const c=company[end];
 if(quote){if(escaped)escaped=false;else if(c==='\\')escaped=true;else if(c==='"')quote=false;continue}
 if(c==='"'){quote=true;continue}
 if(c==='{'){depth++;opened=true}
 if(c==='}'&&--depth===0&&opened){end++;break}
 // Only closing braces decrease depth.
 if(c==='}'&&depth<0)throw Error('Invalid recruitment data');
}
vm.runInContext(company.slice(start,end)+';',ctx);
load('www/js/advancement.js');
load('www/js/online-setup.js');
load('www/js/post-battle.js');
assert.equal(errors.length,0,'Browser module initialization errors');
const A=ctx.BCAdvancement,R=ctx.BCRecruitment,C=ctx.BCScenarios;
assert.ok(A&&R&&C,'Production APIs missing');
let passed=0,failed=0;
function test(name,fn){try{fn();passed++;console.log('[OK] '+name)}catch(e){failed++;console.error('[FAIL] '+name+' — '+e.message)}}
const unit=(xp=0,model='Warrior of Minas Tirith')=>({xp,model,g:{bw:[],aw:[]}});
const army=(bc='Minas_Tirith',t=[])=>({bc,h:[],t,infl:10});
const eq=(a,b)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),b);
test('XP below threshold',()=>{let u=unit(2);assert.equal(A.addXP(u,2),0);assert.equal(A.pending(u),0);assert.equal(u.xp,4)});
test('XP threshold 5',()=>{let u=unit(4);assert.equal(A.addXP(u,1),1);assert.equal(A.pending(u),1)});
test('Multiple XP thresholds',()=>{let u=unit(4);assert.equal(A.addXP(u,12),3);assert.equal(A.pending(u),3)});
test('Bonus without XP',()=>{let u=unit(3);assert.equal(A.addBonus(u,1),1);assert.equal(u.xp,3);assert.equal(A.pending(u),1)});
test('Bonus plus ordinary advancement',()=>{let u=unit(3);A.addBonus(u,1);A.addXP(u,2);assert.equal(A.pending(u),2);assert.equal(u.xp,5)});
test('XP reduction preserves bonus',()=>{let u=unit(5);A.setPending(u,1);A.addBonus(u,1);A.updateXP(u,0);assert.equal(A.pending(u),1)});
test('Complete pending advancements once',()=>{let u=unit();A.addBonus(u,2);assert.equal(A.completeOne(u),true);assert.equal(A.completeOne(u),true);assert.equal(A.completeOne(u),false);assert.equal(u.lvUp,false)});
test('Legacy pending flag',()=>{let u=unit();u.lvUp=true;assert.equal(A.pending(u),1)});
test('Own Path excludes XP and bonus',()=>{let u=unit(0,'Cave Troll');assert.equal(A.addXP(u,5),0);assert.equal(A.addBonus(u,1),0);assert.equal(A.pending(u),0)});
test('Invalid XP value',()=>{let u=unit();A.addXP(u,-1);assert.equal(u.xp,0)});
const expected=[['Chance Encounter','Show of Strength','The Wolves Attack','Fog of War','Tame the Beast','Rescue'],['Relic of Ages Past','Seize Ground','Sites of Power','Plunder the Supplies','Hoard of Treasures','Scavenge the Battlefield'],['Secure the Area','Stand Your Ground','Hold the Line','Defend the Gate','Seize the Outpost','Baggage Train']];
for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)test('Scenario D6 '+a+','+b,()=>assert.equal(C.fromDice(a,b),expected[Math.floor((a-1)/2)][b-1]));
for(const [a,b] of [[0,1],[7,1],[1,0],[1,7],[1.5,2],[1,NaN]])test('Invalid scenario dice '+a+','+b,()=>assert.equal(C.fromDice(a,b),''));
test('Chance Encounter points',()=>eq(C.totals('Chance Encounter',{0:[5,1],1:[5,0],2:[2,0],3:[2,1],4:[3,0],5:[3,1]}),[20,3]));
test('Invalid point values ignored',()=>eq(C.totals('Chance Encounter',{0:[4,99],1:[-1,2],100:[10,10]}),[0,0]));
test('Custom scenario has no scoring table',()=>eq(C.totals('Scenario personalizzato',{0:[5,5]}),[0,0]));
for(const name of expected.flat())test('Empty scenario score '+name,()=>eq(C.totals(name,{}),[0,0]));
test('Recruitment natural 1',()=>assert.equal(R.chart(army(),'main',1),''));
test('Recruitment natural 6',()=>assert.equal(R.chart(army(),'main',6),'!'));
test('Recruitment special chart index',()=>assert.equal(R.chart(army(),'special',1),'@Citadel Guard'));
test('Recruitment base plus boost',()=>assert.equal(R.costFor(army(),{phase:'main',base:3,roll:4},6),5));
test('Recruitment failure is free',()=>assert.equal(R.costFor(army(),{phase:'main',base:3,roll:1},1),0));
test('Helms Deep failure costs base',()=>assert.equal(R.costFor(army('Helms_Deep'),{phase:'main',base:3,roll:1},1),3));
test('Special boost cost',()=>assert.equal(R.costFor(army(),{phase:'special',base:0,roll:2},5),3));
test('Warg Marauder occupies three slots',()=>assert.equal(R.count(army('Moria',[unit(0,'Warg Marauder')])),3));
test('Company maximum rejects excess',()=>assert.ok(R.legal(army('Minas_Tirith',Array.from({length:15},()=>unit())),['Warrior of Minas Tirith'])));
test('Vault Warden Rare 2',()=>assert.ok(R.legal(army('Durins_Folk',[unit(0,'Iron Shield Bearer'),unit(0,'Iron Shield Bearer')]),['Iron Shield Bearer'])));
test('Dale dwarf ratio',()=>assert.ok(R.legal(army('Defenders_of_the_North'),['Iron Hills Dwarf'])));
// Execute the actual portable-backup validator without starting the browser database.
const storage=fs.readFileSync('www/js/state-storage.js','utf8');
const va=storage.indexOf('function validateCampaignData(d){'),vb=storage.indexOf('function importText(txt){',va);
assert.ok(va>=0&&vb>va);
vm.runInContext(storage.slice(va,vb),ctx);
const V=ctx.validateCampaignData;
const match={id:'b1',date:'2026-12-11T12:00:00Z',scenario:'Rescue',duration:1000,rating:150,opponentRating:150,score:[3,2],result:'w',influence:4,xp:2,units:[{name:'Hero',model:'Warrior',kind:'h',xp:2,advances:1,mvp:true,out:false}]};
test('Legacy backup without campaign data',()=>assert.equal(V({}),true));
test('Campaign backup round trip',()=>assert.equal(V(JSON.parse(JSON.stringify({campaignHistory:[match],scenarioRewards:{bc:'Minas_Tirith',equipment:1,vantage:true}}))),true));
test('Duplicate battle ID rejected',()=>assert.throws(()=>V({campaignHistory:[match,match]})));
test('Malformed history unit rejected',()=>assert.throws(()=>V({campaignHistory:[{...match,units:[null]}]})));
test('Inconsistent score rejected',()=>assert.throws(()=>V({campaignHistory:[{...match,result:'l'}]})));
test('Negative reward rejected',()=>assert.throws(()=>V({scenarioRewards:{bc:'Minas_Tirith',equipment:-1}})));
test('Malformed scenario points rejected',()=>assert.throws(()=>V({adv:{scenarioPoints:{0:[1]}}})));
test('Valid active scenario data',()=>assert.equal(V({adv:{scenario:'Rescue',scenarioChosen:true,scenarioPoints:{0:[1,3]},scenarioBonus:{abc:1},rewardFacts:{survived:true}}}),true));
test('Unknown inherited scenario name',()=>eq(C.totals('constructor',{}),[0,0]));
// Load the production composition rule module, independently of browser initialization.
const compositionStart=company.indexOf('/* Step 15B — company composition.');
assert.ok(compositionStart>=0);
ctx.BCLegality={elf:m=>/Elf|Galadhrim/i.test(m)};
vm.runInContext(company.slice(compositionStart),ctx);
const L=ctx.BCLegality;
const equipped=(model,gear=[])=>({model,g:{bw:gear,aw:[]}});
const row=(a,key)=>L.report(a).find(v=>v.key===key);
for(const bc of ['Harad','Osgiliath_Ithilien'])test(bc+' 50% bow limit',()=>assert.equal(row(army(bc,Array.from({length:6},()=>equipped('Warrior'))),'bow').max,3));
test('Rohan riders exempt from bow and cavalry',()=>{let a=army('Rohan',[equipped('Rider of Rohan',['Bow','Horse'])]);assert.equal(row(a,'bow').n,0);assert.equal(row(a,'cavalry').n,0)});
test('Wolves of Isengard cavalry allowance',()=>assert.equal(row(army('Wolves_of_Isengard',Array.from({length:6},()=>equipped('Isengard Warg'))),'cavalry').max,4));
for(const bc of ['Wolves_of_Isengard','Durins_Folk','Muster_of_Isengard','Lothorien','Easterlings','Rivendell','Iron_Hills','Halls_of_Thranduil'])test(bc+' elite size limit',()=>assert.equal(row(army(bc),'size').max,12));
test('Warg Marauder slot and bow counts',()=>{let a=army('Moria',[equipped('Warg Marauder',['Orc Bow'])]);assert.equal(row(a,'size').n,3);assert.equal(row(a,'bow').n,1);assert.equal(row(a,'bow').max,1)});
test('Blowpipe excluded from bow count',()=>assert.equal(row(army('Moria',[equipped('Warrior',['Blowpipe'])]),'bow').n,0));
test('Unknown prototype scenario name',()=>eq(C.totals('__proto__',{}),[0,0]));
const H=ctx.BCHistory;
test('History page size and total',()=>{let p=H.page(Array.from({length:31},(_,i)=>i),0);assert.equal(p.rows.length,12);assert.equal(p.count,3);assert.equal(p.total,31)});
test('History last page clamped',()=>{let p=H.page(Array.from({length:31},(_,i)=>i),99);assert.equal(p.index,2);assert.equal(p.rows.length,7)});
test('History empty page',()=>{let p=H.page([],-1);assert.equal(p.index,0);assert.equal(p.count,1);assert.equal(p.rows.length,0)});
test('Rating chart keeps endpoints and extrema',()=>{let values=Array.from({length:1000},(_,i)=>i===512?9999:i===513?-9:i);let s=H.sampleRating(values);assert.ok(s.length<=120);assert.equal(s[0].i,0);assert.equal(s.at(-1).i,999);assert.ok(s.some(x=>x.v===9999));assert.ok(s.some(x=>x.v===-9))});
test('Short rating chart retains all points',()=>eq(H.sampleRating([5,2,7]),[{v:5,i:0},{v:2,i:1},{v:7,i:2}]));
load('www/js/tutorial-sandbox.js');
const makeSandbox=ctx.BCTutorialSandboxFactory;
function demoHarness(ok=true){
 const real={list:[{name:'Real',data:{xp:7}}]},state={db:real},writes=[];
 const sandbox=makeSandbox({save:()=>{writes.push(state.db);return ok},make:()=>({list:[{name:'Demo',data:{xp:0}}]}),capture:()=>state.db,install:d=>{state.db=d},restore:d=>{state.db=d}});
 return {real,state,writes,sandbox};
}
test('Tutorial isolates real database',()=>{let h=demoHarness();assert.equal(h.sandbox.enter(),true);h.state.db.list[0].data.xp=100;assert.equal(h.real.list[0].data.xp,7);assert.equal(h.sandbox.exit(),true);assert.equal(h.state.db,h.real)});
test('Tutorial cannot nest sandboxes',()=>{let h=demoHarness();assert.equal(h.sandbox.enter(),true);assert.equal(h.sandbox.enter(),false);assert.equal(h.writes.length,1);h.sandbox.exit()});
test('Tutorial blocked if initial save fails',()=>{let h=demoHarness(false);assert.equal(h.sandbox.enter(),false);assert.equal(h.state.db,h.real);assert.equal(h.sandbox.active,false)});
test('Tutorial repeated session starts fresh',()=>{let h=demoHarness();h.sandbox.enter();h.state.db.list[0].data.xp=42;h.sandbox.exit();h.sandbox.enter();assert.equal(h.state.db.list[0].data.xp,0);h.sandbox.exit()});
load('www/js/tutorial-chapters.js');
const chapters=ctx.BCTutorialChapters;
test('Tutorial catalogue contains eleven distinct chapters',()=>{assert.equal(chapters.length,11);assert.equal(new Set(chapters.map(c=>c.id)).size,11)});
test('Tutorial chapter numbering and version',()=>{chapters.forEach((c,i)=>{assert.equal(c.number,i+1);assert.equal(c.version,({"company":8,"characters":5,"battle":3,"aftermath":5,"advancement":3,"recruitment":4,"campaign":2,"online":2})[c.id]||1);assert.ok(c.title&&c.description)})});
test('Only migrated chapters can be started',()=>eq(chapters.filter(c=>c.ready).map(c=>c.id),['company','characters','battle','aftermath','advancement','recruitment','campaign','online','account']));
load('www/js/tutorial-fixtures.js');
const fixtureUnit=()=>({model:'',name:'',g:{bw:Array(6).fill(''),aw:[]},xp:0});
const fixtures=ctx.BCTutorialFixturesFactory({fresh:()=>({bc:'',h:[],t:[],infl:0}),newH:fixtureUnit,newT:fixtureUnit,gear:()=>['Shield'],pending:(u,n)=>{u.advPending=n},theme:noop});
test('Fixture catalogue matches chapters',()=>eq(fixtures.ids,Array.from(chapters,c=>c.id)));
test('Creation fixture starts empty',()=>assert.equal(fixtures.create('company').bc,''));
test('Character fixture has leader and two sergeants',()=>{let a=fixtures.create('characters');assert.equal(a.h.length,3);assert.equal(a.t.length,3);eq(a.h.map(u=>u.rank),['Leader','Sargente','Sargente'])});
test('Aftermath fixture has injured hero and troop',()=>{let a=fixtures.create('aftermath');assert.equal(a.h[1].inj,1);assert.equal(a.t[0].inj,1);assert.equal(a.scenarioRewards.equipment,1)});
test('Advancement fixture has two pending advances',()=>{let a=fixtures.create('advancement');assert.equal(a.h[0].advPending,1);assert.equal(a.t[0].advPending,1)});
test('Recruitment fixture is unlocked and funded',()=>{let a=fixtures.create('recruitment');assert.equal(a.recruitLocked,false);assert.equal(a.infl,15)});
test('Campaign fixture passes backup validation',()=>assert.equal(V(fixtures.create('campaign')),true));
test('Fixture repeated creation is independent',()=>{let a=fixtures.create('characters');a.h[0].g.bw[0]='changed';assert.equal(fixtures.create('characters').h[0].g.bw[0],'Shield')});
test('Unknown fixture rejected',()=>assert.throws(()=>fixtures.create('constructor')));
load('www/js/tutorial-progress.js');
const makeProgress=ctx.BCTutorialProgressFactory;
function progressHarness(){
 const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},catalogue=[{id:'one',version:1,ready:true},{id:'two',version:1,ready:true},{id:'locked',version:1,ready:false}];
 return {data,storage,catalogue,p:makeProgress(storage,catalogue)};
}
test('Tutorial progress starts empty',()=>{let h=progressHarness();eq(h.p.summary(),{completed:0,updated:0,total:3});assert.equal(h.p.status('one'),'new')});
test('Tutorial completion persists separately',()=>{let h=progressHarness();assert.equal(h.p.complete('one'),true);assert.equal(makeProgress(h.storage,h.catalogue).status('one'),'completed');assert.equal(h.data.size,1)});
test('Chapter version update affects only changed chapter',()=>{let h=progressHarness();h.p.complete('one');h.p.complete('two');let p=makeProgress(h.storage,h.catalogue.map(c=>c.id==='one'?{...c,version:2}:c));assert.equal(p.status('one'),'updated');assert.equal(p.status('two'),'completed');eq(p.summary(),{completed:1,updated:1,total:3})});
test('Updated chapter can be completed again',()=>{let h=progressHarness();h.p.complete('one');let p=makeProgress(h.storage,h.catalogue.map(c=>c.id==='one'?{...c,version:2}:c));assert.equal(p.complete('one'),true);assert.equal(p.status('one'),'completed')});
test('Locked and unknown chapters cannot be completed',()=>{let h=progressHarness();assert.equal(h.p.complete('locked'),false);assert.equal(h.p.complete('constructor'),false);assert.equal(h.data.size,0)});
test('Corrupt tutorial progress is safely ignored',()=>{let h=progressHarness();h.data.set('bc.online.tutorial.progress.v1','{invalid');assert.equal(h.p.status('one'),'new');assert.equal(h.p.complete('one'),true)});
test('Unavailable storage does not crash tutorial progress',()=>{let p=makeProgress({getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}},[{id:'one',version:1,ready:true}]);assert.equal(p.status('one'),'new');assert.equal(p.complete('one'),false)});
test('Ready tutorial chapters have lessons',()=>{for(const c of chapters.filter(c=>c.ready)){const l=ctx.BCTutorialLessons[c.id];assert.ok(l.length>=5);assert.equal(l[0].mode,'modal');assert.equal(l.at(-1).mode,'modal');assert.ok(l.some(s=>s.task));}});
test('Company lesson includes real foundation task',()=>assert.ok(ctx.BCTutorialLessons.company.some(s=>s.task==='command'&&s.sel==='[data-command-open="found"]')));
test('Characters lesson includes interactive rename',()=>assert.ok(ctx.BCTutorialLessons.characters.some(s=>s.task==='rename')));
test('Founder options exclude other assigned candidates',()=>eq(A.founderChoices(['0','','2'],5,1),['1','3','4']));
test('Founder keeps its own selected candidate',()=>eq(A.founderChoices(['0','1','2'],4,0),['0','3']));
test('Founder released candidate becomes available again',()=>eq(A.founderChoices(['','1','2'],4,1),['0','1','3']));
test('Founder options initially include all candidates',()=>eq(A.founderChoices(['','',''],3,2),['0','1','2']));
test('Founder dropdown refresh preserves choices and restores released options',()=>{
 const option=v=>({value:v,cloneNode(){return option(v)}});
 const catalogue=['','0','1','2','3'].map(option);
 const selects=['0','1',''].map(value=>({value,options:[],replaceChildren(...opts){this.options=opts;this.value=''}}));
 A.syncFounderChoices(selects,catalogue);
 eq(selects.map(s=>s.value),['0','1','']);
 eq(selects[2].options.map(o=>o.value),['','2','3']);
 selects[0].value='3';A.syncFounderChoices(selects,catalogue);
 eq(selects[2].options.map(o=>o.value),['','0','2']);
 eq(selects.map(s=>s.value),['3','1','']);
});
load('www/js/tutorial-guard.js');
const guard=ctx.BCTutorialGuard;
const target=(...selectors)=>({closest:s=>selectors.includes(s)?{}:null});
const nameSel='[data-p="t.0.name"]',taskStep={mode:'spot',advance:'action',task:'rename',sel:nameSel};
const state={open:true,step:taskStep,armed:true,legacy:false};
test('Tutorial guard allows only armed task target',()=>{assert.equal(guard.allowed(state,target(nameSel)),true);assert.equal(guard.allowed(state,target('#other')),false);assert.equal(guard.allowed({...state,armed:false},target(nameSel)),false)});
test('Tutorial explanation blocks application edits',()=>assert.equal(guard.allowed({...state,step:{mode:'spot',advance:'next',sel:nameSel}},target(nameSel)),false));
test('Tutorial guard permits its own controls',()=>assert.equal(guard.allowed(state,target('.tut-scene,.tut-ov,.tut-pop-scene')),true));
test('Tutorial dialog permits only configured controls',()=>{const inside=target('select'),outside=target('select'),s={...state,step:{...taskStep,dialogAllow:'select'},dialog:{contains:t=>t===inside}};assert.equal(guard.allowed(s,inside),true);assert.equal(guard.allowed(s,outside),false);assert.equal(guard.allowed(s,target('#other')),false)});
test('Tutorial guard restores normal interaction outside tutorial',()=>assert.equal(guard.allowed({open:false},target('#other')),true));
test('Tutorial unconfigured action is denied',()=>{let s={open:true,step:{mode:'spot',advance:'action',sel:'#button'}};assert.equal(guard.allowed(s,target('#button')),false);assert.equal(guard.allowed(s,target('#other')),false)});
test('Tutorial allows internal faction picker change after dialog closes',()=>{const s={open:true,step:{mode:'spot',advance:'action',task:'faction',sel:'.bcui-btn'},armed:true,eventType:'change',factionPick:true};assert.equal(guard.allowed(s,target('select[data-p="bc"]')),true);assert.equal(guard.allowed({...s,factionPick:false},target('select[data-p="bc"]')),false);assert.equal(guard.allowed({...s,armed:false},target('select[data-p="bc"]')),false);assert.equal(guard.allowed({...s,eventType:'click'},target('select[data-p="bc"]')),false);assert.equal(guard.allowed({...s,step:taskStep},target('select[data-p="bc"]')),false)});
test('Unguided internal faction picker change is denied',()=>assert.equal(guard.allowed({open:true,step:{mode:'spot',advance:'action',sel:'.bcui-btn'},eventType:'change',factionPick:true},target('select[data-p="bc"]')),false));
const companyLockSource=storage.slice(storage.indexOf('const companyInitializing=new WeakSet();'),storage.indexOf('function companyBlockedNotice(){'));
vm.runInContext(companyLockSource,ctx);
const lockArmy=()=>{const a={bc:'Minas_Tirith',h:[],t:[{name:'',model:'Warrior'}],infl:0};a.companyBaseline=ctx.companyFingerprint(a);return a};
test('Unselected company is unlocked',()=>assert.equal(ctx.companyIsLocked({bc:''}),false));
test('Pristine company can be changed',()=>assert.equal(ctx.companyIsLocked(lockArmy()),false));
test('Renamed character locks company',()=>{let a=lockArmy();a.t[0].name='Bereg';assert.equal(ctx.protectCompany(a),true);assert.equal(a.companyLocked,true);assert.equal(ctx.companyIsLocked(JSON.parse(JSON.stringify(a))),true)});
test('Existing company without baseline is protected',()=>assert.equal(ctx.companyIsLocked({bc:'Rohan'}),true));
test('Company lock remains after reverting edit',()=>{let a=lockArmy();a.infl=1;ctx.protectCompany(a);a.infl=0;assert.equal(ctx.companyIsLocked(a),true)});
test('Company remains unlocked throughout automatic setup',()=>{let a=lockArmy();ctx.demoSetup=a;vm.runInContext('companyInitializing.add(demoSetup)',ctx);a.h=[];a.oro=4;assert.equal(ctx.companyIsLocked(a),false);assert.equal(ctx.protectCompany(a),false);assert.equal(ctx.finishCompanyInitialization(a),true);assert.equal(ctx.companyIsLocked(a),false);a.t[0].name='Changed';assert.equal(ctx.protectCompany(a),true)});
test('Pristine company baseline finalized only after automatic roster changes',()=>{let a=lockArmy();ctx.demoSetup=a;vm.runInContext('companyInitializing.add(demoSetup)',ctx);a.t=[];a.h=[{model:'Warrior'}];ctx.finishCompanyInitialization(a);assert.equal(ctx.companyIsLocked(a),false);assert.equal(ctx.finishCompanyInitialization(a),false)});
test('Battle tutorial includes scenario selection and score transfer',()=>{let l=ctx.BCTutorialLessons.battle;assert.ok(l.some(s=>s.task==='battleStart'&&s.dialogAllow.includes('#bcDiceModal')));assert.ok(l.some(s=>s.task==='scoreApply'));assert.ok(l.some(s=>s.task==='battleEnd'))});
test('Tutorial Might task recognizes spent temporary Might including zero',()=>{
 const source=fs.readFileSync('www/js/tutorial.js','utf8');
 const match=source.match(/st\.task==='might'\?([^\n]+):/);
 assert.ok(match);
 const check=new Function('S','return '+match[1].trim());
 assert.equal(check({h:[{mfw:[1,1,1],bt:[0]}]}),true);
 assert.equal(check({h:[{mfw:[1,1,1],bt:[1]}]}),false);
 assert.equal(check({h:[{mfw:[1,1,1]}]}),false);
});
test('Battle tutorial highlights start battle button and separates scoring from confirmation',()=>{
 const l=ctx.BCTutorialLessons.battle;
 assert.equal(l.find(s=>s.task==='battleStart').sel,'#endb');
 const i=l.findIndex(s=>s.task==='scoreSelect');
 assert.ok(i>=0);assert.equal(l[i].sel,'[data-scenario-point]');assert.equal(l[i+1].task,'scoreApply');assert.equal(l[i+1].sel,'[data-scenario-score-apply]');
});
test('Chapter task controls are enabled immediately on entry',()=>{
 const source=fs.readFileSync('www/js/tutorial.js','utf8');
 assert.ok(source.includes('taskArmed=!!(activeChapter&&STEPS[i]?.task)'));
});
test('Battle tutorial sequences rating, advantage, virtual dice and confirmation',()=>{const l=ctx.BCTutorialLessons.battle;const i=l.findIndex(s=>s.task==='battleStart');eq(Array.from(l.slice(i).filter(s=>s.task).slice(0,5),s=>s.task),['battleStart','battleRating','battleAdvantage','battleDice','battleConfirm']);assert.ok(l.find(s=>s.task==='battleDice').dialogAllow.includes('.bc-dice-trigger'));assert.equal(l.find(s=>s.task==='might').highlightParent,'.ctr,.cc')});
test('Battle dice exercise permits only virtual dice and internal result transfer',()=>{const st=ctx.BCTutorialLessons.battle.find(s=>s.task==='battleDice');const el=target('[data-a="dice"]');const dialog={id:'advMdl',dataset:{tutorialDiceReady:'1'},contains:()=>true};assert.equal(guard.allowed({open:true,step:st,dialog,eventType:'click'},el),true);assert.equal(guard.allowed({open:true,step:st,dialog:{...dialog,dataset:{}},eventType:'click'},el),false)});
test('Short offscreen tutorial targets are not treated as visible',()=>{const source=fs.readFileSync('www/js/tutorial.js','utf8');assert.ok(source.includes('vis>=Math.max(1,h-8)&&minT>=band.top-4&&maxB<=band.bottom+4'));assert.ok(!source.includes('vis>=h-26'))});
test('Scenario selection shows selected name only in dropdown',()=>{const src=fs.readFileSync('www/js/post-battle.js','utf8');const dialog=src.slice(src.indexOf('function scenarioDialog(draft){'),src.indexOf('function scenarioHTML(){'));assert.ok(dialog.includes('usedDice=true;sel.value=name;syncScenarioButton(el);return;'));assert.ok(!dialog.includes('bcScenarioPreview'));assert.ok(!dialog.includes('scenarioGuide('));});
test('Scenario virtual dice launcher follows manual dice confirmation',()=>{const src=fs.readFileSync('www/js/graphics-effects.js','utf8');assert.ok(src.includes("parent.id==='advMdl'&&confirm.dataset.a==='dice'&&anchor"));assert.ok(src.includes('box.insertBefore(wrap,anchor.nextSibling)'));});
load('www/js/custom-scenarios.js');
const CS=ctx.BCCustomScenarios;
const customSample=()=>({format:CS.FORMAT,version:1,id:'bridge-1',name:'La difesa del ponte',description:'Due compagnie',ending:{type:'turns',turns:8},criteria:[{label:'Ponte',type:'progressive',side:'both',levels:[{label:'Maggioranza',points:4},{label:'Doppio',points:8}]},{label:'Leader',type:'fixed',side:'both',points:3},{label:'Obiettivi',type:'cumulative',side:'attacker',points:2,limit:3},{label:'Turni',type:'perTurn',side:'defender',points:1,limit:6}],rules:'',influence:{mode:'standard',table:{loss:2,draw:3,win:4}}});
test('Custom scenario round trip',()=>eq(CS.parse(CS.serialize(customSample())),customSample()));
test('Custom scenario allowed points for all criterion types',()=>{let s=customSample();eq(s.criteria.map(CS.allowedPoints),[[0,4,8],[0,3],[0,2,4,6],[0,1,2,3,4,5,6]])});
test('Custom scenario maxima per role',()=>eq(CS.maxima(customSample()),{attacker:17,defender:17}));
test('Custom scenario totals respect player role',()=>{eq(CS.totals(customSample(),[[8,4],[3,0],[4,0],[0,5]],'attacker'),[15,9]);eq(CS.totals(customSample(),[[4,8],[0,3],[0,4],[5,0]],'defender'),[9,15])});
test('Custom scenario rejects points for wrong role',()=>assert.throws(()=>CS.totals(customSample(),[[0,0],[0,0],[0,2],[0,0]],'attacker')));
test('Custom scenario rejects unsupported points',()=>assert.throws(()=>CS.totals(customSample(),[[5,0],[0,0],[0,0],[0,0]],'attacker')));
test('Custom scenario rejects malformed version and id',()=>{assert.throws(()=>CS.normalize({...customSample(),version:2}));assert.throws(()=>CS.normalize({...customSample(),id:'../bad'}))});
test('Custom scenario rejects empty names and criteria',()=>{assert.throws(()=>CS.normalize({...customSample(),name:' '}));assert.throws(()=>CS.normalize({...customSample(),criteria:[]}))});
test('Custom scenario validates ending variants',()=>{for(const e of [{type:'quarter'},{type:'broken',d6:2},{type:'objective',text:'Ponte conquistato'},{type:'custom',text:'Condizione libera'}])eq(CS.normalize({...customSample(),ending:e}).ending,e);assert.throws(()=>CS.normalize({...customSample(),ending:{type:'turns',turns:0}}))});
test('Custom scenario rejects invalid progressive thresholds',()=>{let s=customSample();s.criteria[0].levels[1].points=4;assert.throws(()=>CS.normalize(s))});
test('Custom scenario rejects negative and fractional values',()=>{for(const n of [-1,1.5,NaN]){let s=customSample();s.criteria[1].points=n;assert.throws(()=>CS.normalize(s))}});
test('Custom scenario normalization produces independent copies',()=>{let s=customSample(),n=CS.normalize(s);n.criteria[0].levels[0].label='changed';assert.equal(s.criteria[0].levels[0].label,'Maggioranza')});
test('Custom scenario rejects malformed JSON',()=>assert.throws(()=>CS.parse('{bad')));
test('Custom scenario drops unrecognized data fields',()=>{let s=customSample();s.untrusted='extra';assert.equal(CS.normalize(s).untrusted,undefined)});
load('www/js/custom-scenario-editor.js');
test('Scenario editor blank draft is independent and uses supported format',()=>{let a=ctx.BCScenarioEditor.blank(),b=ctx.BCScenarioEditor.blank();assert.equal(a.format,CS.FORMAT);assert.equal(a.version,CS.VERSION);a.criteria[0].label='changed';assert.equal(b.criteria[0].label,'')});
test('Scenario editor draft validates once required fields are filled',()=>{let a=ctx.BCScenarioEditor.blank();a.name='Bridge';a.criteria[0].label='Control bridge';assert.equal(CS.normalize(a).name,'Bridge')});
test('Scenario picker routes custom choice to draft editor',()=>{const src=fs.readFileSync('www/js/post-battle.js','utf8');assert.ok(src.includes("custom?'Personalizza scenario':'Inizia battaglia'"));assert.ok(src.includes('BCScenarioLibraryUI.open({draft,onBack:'))});
test('Custom scenario progressive options show threshold descriptions',()=>eq(CS.scoreOptions(customSample().criteria[0],'attacker'),[{value:0,label:'0 PV — non raggiunto'},{value:4,label:'4 PV — Maggioranza'},{value:8,label:'8 PV — Doppio'}]));
test('Custom scenario exclusive role has only zero available',()=>eq(CS.scoreOptions(customSample().criteria[2],'defender'),[{value:0,label:'0 PV — non raggiunto'}]));
test('Custom scenario score options match validation for eligible roles',()=>{for(const c of customSample().criteria)for(const role of ['attacker','defender'])eq(CS.scoreOptions(c,role).map(o=>o.value),c.side==='both'||c.side===role?Array.from(CS.allowedPoints(c)):[0])});
test('Custom scenario simulation rejects invalid roles',()=>assert.throws(()=>CS.scoreOptions(customSample().criteria[0],'other')));
load('www/js/custom-scenario-library.js');
function libraryHarness(){const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};return {data,storage,L:ctx.BCScenarioLibraryFactory(storage)}}
test('Scenario library persists across instances',()=>{const h=libraryHarness();h.L.save(customSample());eq(ctx.BCScenarioLibraryFactory(h.storage).list(),[customSample()])});
test('Scenario library refuses accidental overwrite',()=>{const h=libraryHarness();h.L.save(customSample());assert.throws(()=>h.L.save({...customSample(),name:'Changed'}));assert.equal(h.L.get('bridge-1').name,customSample().name)});
test('Scenario library supports explicit edit',()=>{const h=libraryHarness();h.L.save(customSample());h.L.save({...customSample(),name:'Changed'},{replace:true});assert.equal(h.L.list().length,1);assert.equal(h.L.get('bridge-1').name,'Changed')});
test('Scenario library duplication is independent',()=>{const h=libraryHarness();h.L.save(customSample());const c=h.L.duplicate('bridge-1');assert.notEqual(c.id,'bridge-1');assert.equal(h.L.list().length,2);c.criteria[0].label='changed';assert.equal(h.L.get('bridge-1').criteria[0].label,'Ponte')});
test('Scenario library removal is explicit',()=>{const h=libraryHarness();h.L.save(customSample());assert.equal(h.L.remove('missing'),false);assert.equal(h.L.remove('bridge-1'),true);assert.equal(h.L.list().length,0)});
test('Scenario library protects corrupted storage',()=>{const h=libraryHarness();h.data.set('bc.online.custom.scenarios.v1','{bad');assert.throws(()=>h.L.save(customSample()));assert.equal(h.data.get('bc.online.custom.scenarios.v1'),'{bad')});
test('Scenario library reports failed storage writes',()=>{const L=ctx.BCScenarioLibraryFactory({getItem:()=>null,setItem:()=>{throw Error('quota')}});assert.throws(()=>L.save(customSample()))});
test('Scenario library cannot mutate during tutorial',()=>{const h=libraryHarness();ctx.__tutOpen=true;try{assert.throws(()=>h.L.save(customSample()))}finally{ctx.__tutOpen=false}assert.equal(h.L.list().length,0)});
test('Scenario library imports a single JSON scenario',()=>{const h=libraryHarness();eq(h.L.importText(CS.serialize(customSample())),{added:1,copies:0,skipped:0});eq(h.L.list(),[customSample()])});
test('Scenario archive export round trips multiple entries',()=>{const h=libraryHarness(),k=libraryHarness();h.L.save(customSample());h.L.duplicate('bridge-1');eq(k.L.importText(h.L.exportAll()),{added:2,copies:0,skipped:0});eq(k.L.list(),JSON.parse(JSON.stringify(h.L.list())))});
test('Scenario imports skip identical IDs and content',()=>{const h=libraryHarness();h.L.save(customSample());eq(h.L.importText(CS.serialize(customSample())),{added:0,copies:0,skipped:1});assert.equal(h.L.list().length,1)});
test('Conflicting imported scenario gets independent ID',()=>{const h=libraryHarness();h.L.save(customSample());eq(h.L.importText(CS.serialize({...customSample(),name:'Changed'})),{added:1,copies:1,skipped:0});assert.equal(h.L.get('bridge-1').name,customSample().name);assert.notEqual(h.L.list()[1].id,'bridge-1')});
test('Invalid scenario in archive prevents all writes',()=>{const h=libraryHarness();assert.throws(()=>h.L.importText(JSON.stringify({format:'bc-custom-scenario-library',version:1,scenarios:[customSample(),{bad:true}]})));assert.equal(h.L.list().length,0)});
test('Duplicate IDs inside imported archive rejected',()=>{const h=libraryHarness();assert.throws(()=>h.L.importText(JSON.stringify({format:'bc-custom-scenario-library',version:1,scenarios:[customSample(),customSample()]})));assert.equal(h.L.list().length,0)});
test('Scenario import rejects unknown archive version',()=>{const h=libraryHarness();assert.throws(()=>h.L.importText(JSON.stringify({format:'bc-custom-scenario-library',version:2,scenarios:[customSample()]})))});
test('Scenario import rejects malformed JSON',()=>{const h=libraryHarness();assert.throws(()=>h.L.importText('{bad'));assert.equal(h.L.list().length,0)});
test('Custom battle snapshot survives edits to original scenario',()=>{const s=customSample(),b=CS.battleSnapshot(s,'attacker');s.name='Changed';s.criteria[0].levels[0].points=99;assert.equal(b.definition.name,'La difesa del ponte');assert.equal(b.definition.criteria[0].levels[0].points,4)});
test('Custom battle totals use player role and default missing criteria to zero',()=>{const b=CS.battleSnapshot(customSample(),'defender');eq(CS.battleTotals(b,{0:[4,8],2:[0,4],3:[5,0]}),[9,12]);eq(CS.battleTotals(b),[0,0])});
test('Custom battle rejects forbidden role scores and unknown criteria',()=>{const b=CS.battleSnapshot(customSample(),'defender');assert.throws(()=>CS.battleTotals(b,{2:[2,0]}));assert.throws(()=>CS.battleTotals(b,{99:[0,0]}))});
test('Custom battle rejects invalid role',()=>assert.throws(()=>CS.battleSnapshot(customSample(),'other')));
const ext={mode:'extended',table:{majorLoss:0,loss:1,draw:2,win:3,majorWin:5}};
test('Legacy custom scenarios retain official base influence',()=>{let s=customSample();delete s.influence;eq(CS.normalize(s).influence,{mode:'standard',table:{loss:2,draw:3,win:4}})});
test('Extended influence distinguishes five outcomes',()=>{for(const [m,o,k,n] of [[2,5,'majorLoss',0],[2,3,'loss',1],[3,3,'draw',2],[3,2,'win',3],[5,2,'majorWin',5]]){const r=CS.resolveInfluence(ext,m,o);assert.equal(r.key,k);assert.equal(r.influence,n)}});
test('Exactly double is ordinary and zero scores handled',()=>{for(const [m,o,k] of [[4,2,'win'],[2,4,'loss'],[0,0,'draw'],[1,0,'majorWin'],[0,1,'majorLoss']])assert.equal(CS.resolveInfluence(ext,m,o).key,k)});
test('Standard custom influence never uses major outcomes',()=>assert.equal(CS.resolveInfluence({mode:'standard',table:{loss:0,draw:1,win:9}},9,1).influence,9));
test('Influence validates missing negative fractional and unsupported fields',()=>{for(const v of [{mode:'bad',table:{}},{mode:'extended',table:{loss:1,draw:2,win:3}},{...ext,table:{...ext.table,win:-1}},{...ext,table:{...ext.table,win:1.5}}])assert.throws(()=>CS.normalizeInfluence(v))});
test('Influence survives archive and battle snapshot',()=>{const h=libraryHarness(),s={...customSample(),influence:ext};h.L.importText(CS.serialize(s));eq(CS.battleSnapshot(h.L.get(s.id),'attacker').definition.influence,ext)});
test('Custom selector hides full dice controls and restores them',()=>{const src=fs.readFileSync('www/js/post-battle.js','utf8');assert.ok(src.includes("node.style.display=custom?'none':''"));assert.ok(src.includes("el.querySelector('.bc-dice-launcher')"));assert.ok(src.includes("field.disabled=custom"))});
test('Battle preview and award use the same influence resolver',()=>{const src=fs.readFileSync('www/js/battle-extensions.js','utf8');assert.ok(src.includes('gain=outcome.influence'));assert.ok(src.includes('BCCustomScenarios.resolveInfluence'));assert.ok(src.includes('window.BCBattleInfluence(m,a,S.adv)'))});
test('Scenario dice launcher respects hidden state despite display override',()=>{const css=fs.readFileSync('www/css/effects.css','utf8'),src=fs.readFileSync('www/js/post-battle.js','utf8');assert.ok(css.includes('.bc-dice-launcher[hidden]{display:none!important}'));assert.ok(src.includes('node.hidden=custom'))});
test('Troop and hero advancement no longer offer manual completion',()=>{const src=fs.readFileSync('www/js/advancement.js','utf8');assert.ok(!/button\(\s*'manual',\s*'Gestione manuale'/.test(src));assert.ok(!src.includes('Concludere un avanzamento senza modifiche automatiche?'));assert.ok(!src.includes('Concludere questo avanzamento senza applicare modifiche automatiche?'))});
test('Battle chapter includes custom scenario archive, editor and influence explanations',()=>{const l=ctx.BCTutorialLessons.battle;for(const title of ['I tuoi scenari personalizzati','Configura uno scenario','Influenza e storico'])assert.ok(l.some(s=>s.title===title&&s.mode==='modal'));assert.equal(ctx.BCTutorialChapters.find(c=>c.id==='battle').version,3)});
test('Tutorial cannot import even identical scenarios',()=>{const h=libraryHarness();h.L.save(customSample());ctx.__tutOpen=true;try{assert.throws(()=>h.L.importText(CS.serialize(customSample())))}finally{ctx.__tutOpen=false}assert.equal(h.L.list().length,1)});
test('Custom scenario is disabled in guided official scenario picker',()=>{const src=fs.readFileSync('www/js/post-battle.js','utf8');assert.ok(src.includes("if(custom)custom.disabled=true"));assert.ok(src.includes("if(draft&&!window.__tutOpen)"))});
test('Custom scenario explanations precede virtual dice and block picker interaction',()=>{const l=ctx.BCTutorialLessons.battle,i=l.findIndex(s=>s.task==='battleDice'),steps=l.slice(i-6,i);eq(Array.from(steps,s=>s.title),['I tuoi scenari personalizzati','I miei scenari','Configura uno scenario','Punti vittoria','Influenza e storico','Gioca il tuo scenario']);for(const st of steps){assert.equal(st.dialogExplanation,true);assert.equal(guard.allowed({open:true,step:st,dialog:{contains:()=>true},eventType:'click'},target('#bcScenarioSelect')),false)}});
test('Direct manual troop promotion removed; automatic promotion remains',()=>{const cards=fs.readFileSync('www/js/cards.js','utf8'),app=fs.readFileSync('www/js/app.js','utf8'),adv=fs.readFileSync('www/js/advancement.js','utf8');assert.ok(!cards.includes('data-pro='));assert.ok(!app.includes("closest('[data-pro]')"));assert.ok(adv.includes('openHeroPromotion(unit, true)'))});
test('Aftermath tutorial orders injury, treatment and hero injury tasks',()=>{const l=ctx.BCTutorialLessons.aftermath;eq(Array.from(l.filter(s=>s.task),s=>s.task),['troopInjury','troopInjuryRoll','troopInjuryNotice','troopCare','troopCareApply','troopCareNotice','heroInjury','heroInjuryRoll','heroInjuryNotice']);assert.equal(l.find(s=>s.task==='troopCareApply').dialogAllow,'#injMdl [data-a="heal"]')});
test('Aftermath tutorial permits only guided injury roll fields',()=>{const st=ctx.BCTutorialLessons.aftermath.find(s=>s.task==='troopInjuryRoll');const dialog={contains:()=>true};assert.equal(guard.allowed({open:true,step:st,dialog},target(st.dialogAllow)),true);assert.equal(guard.allowed({open:true,step:st,dialog},target('[data-a="no"]')),false)});
test('Advancement chapter guides troop promotion and hero advancement',()=>{const l=ctx.BCTutorialLessons.advancement;eq(Array.from(l.filter(s=>s.task),s=>s.task),['advTroopOpen','advTroopRoll','advPromote','advPath','advHeroOpen','advHeroRoll','advHeroApply']);assert.ok(l.find(s=>s.task==='advHeroRoll').dialogAllow.includes('#bcHeroRoll1'))});
test('Advancement chapter permits only the promotion path controls',()=>{const st=ctx.BCTutorialLessons.advancement.find(s=>s.task==='advPath'),dialog={contains:()=>true};assert.equal(guard.allowed({open:true,step:st,dialog},target(st.dialogAllow)),true);assert.equal(guard.allowed({open:true,step:st,dialog},target('[data-path-action="cancel"]')),false)});
test('Recruitment tutorial guides boosted result into special chart and final recruitment',()=>{const l=ctx.BCTutorialLessons.recruitment;eq(Array.from(l.filter(s=>s.task),s=>s.task),['recOpen','recRoll','recBoost','recSpecial','recSpecialRoll','recPick','recApply','recNotice']);assert.equal(R.chart(army(),'main',6),'!');assert.equal(R.chart(army(),'special',3),'Knight of Minas Tirith');assert.equal(R.costFor(army(),{phase:'main',base:3,roll:4},6),5)});
test('Recruitment tutorial locks unrelated result rows',()=>{const st=ctx.BCTutorialLessons.recruitment.find(s=>s.task==='recBoost'),dialog={contains:()=>true};assert.equal(guard.allowed({open:true,step:st,dialog},target(st.dialogAllow)),true);assert.equal(guard.allowed({open:true,step:st,dialog},target('[data-a="result-5"]')),false)});
test('Campaign tutorial guides history navigation, details, pagination and filtering',()=>{const l=ctx.BCTutorialLessons.campaign;eq(Array.from(l.filter(s=>s.task),s=>s.task),['histOpen','histDetails','histNext','histFilter']);assert.ok(l.some(s=>s.sel==='[data-history-export]'&&!s.task))});
test('Campaign tutorial does not permit actual diary export',()=>{const st=ctx.BCTutorialLessons.campaign.find(s=>s.sel==='[data-history-export]');assert.equal(guard.allowed({open:true,step:st,armed:true},target('[data-history-export]')),false)});
test('Full tutorial retains all lesson definitions and inserts real casualty tasks',()=>{for(const c of chapters){const l=ctx.BCTutorialFullLesson(c.id);assert.ok(l.length);assert.notEqual(l,ctx.BCTutorialLessons[c.id])}const b=ctx.BCTutorialFullLesson('battle');assert.ok(b.some(s=>s.task==='fullTroopOut'));assert.ok(b.some(s=>s.task==='fullHeroOut'));assert.ok(!ctx.BCTutorialLessons.battle.some(s=>s.task==='fullTroopOut'))});
test('Full campaign uses a fresh rich sandbox fixture and retains real pagination',()=>{const l=ctx.BCTutorialFullLesson('campaign');assert.equal(l[0].dialogueId,'07.INTRO-C');assert.equal(l[1].prepareFixture,'campaign');assert.ok(l.some(s=>s.task==='histNext'));assert.equal(fixtures.create('campaign').campaignHistory.length,14);assert.equal(fixtures.create('campaign').campaignEvents.length,2)});
test('Tutorial recruitment completion uses relative company size, not standalone fixture troop count',()=>{const src=fs.readFileSync('www/js/tutorial.js','utf8');const expr=src.match(/st\.task==='recApply'\?([^\r\n]+):/)[1];const done=new Function('taskBase','BCRecruitment','S','document','return '+expr);const document={querySelector:()=>null};for(const [h,t] of [[3,3],[4,2],[5,4]]){const a={h:Array.from({length:h},()=>({model:'Warrior'})),t:Array.from({length:t},()=>({model:'Warrior'}))};const base=R.count(a);assert.equal(done(base,R,a,document),false);a.t.push({model:'Knight of Minas Tirith'});assert.equal(done(base,R,a,document),true);a.recruitment={phase:'main'};assert.equal(done(base,R,a,document),false)}});
test('Tutorial rewind checkpoints group live dialogs and dependent tasks',()=>{const ok=ctx.BCTutorialIsCheckpoint;for(const c of chapters){const l=ctx.BCTutorialLessons[c.id];assert.equal(ok(l[0]),true);for(const s of l.filter(s=>s.dialogStep||s.dialogExplanation))assert.equal(ok(s),false)}for(const task of ['mvp','scoreSelect','scoreApply','histNext','histFilter'])assert.equal(ok({task}),false);for(const task of ['battleStart','troopInjury','advTroopOpen','recOpen','histDetails'])assert.equal(ok({task}),true)});
test('Chapter rewind isolates nested snapshots and discards future checkpoints',()=>{const c=ctx.BCTutorialCheckpointFactory(),data={t:[{xp:5}],infl:12};c.remember(0,data);data.t[0].xp=8;c.remember(2,data);data.infl=7;c.remember(5,data);let p=c.previous(5);assert.equal(p.index,2);assert.equal(p.value.infl,12);p.value.t[0].xp=99;assert.equal(c.previous(5).value.t[0].xp,8);c.truncate(2);assert.equal(c.previous(99).index,2);c.reset();assert.equal(c.previous(99),null)});
test('Sandbox checkpoint rewind never restores real data or shares mutable snapshots',()=>{let state={xp:7,infl:15,t:['Warrior']};const real=state;const box=makeSandbox({save:()=>true,make:()=>({xp:0,infl:15,t:['Demo']}),capture:()=>state,install:d=>state=d,restore:d=>state=d,checkpoint:()=>state,rewind:d=>state=d});assert.equal(box.checkpoint(),null);assert.equal(box.rewind({}),false);box.enter();const p=box.checkpoint();state.infl=10;state.t.push('Knight');assert.equal(box.rewind(p),true);assert.equal(state.infl,15);assert.equal(state.t.length,1);state.t.push('Other');assert.equal(p.t.length,1);box.exit();assert.equal(state,real);assert.equal(real.xp,7)});
test('Tutorial navigation labels and chapter boundary reset',()=>{const src=fs.readFileSync('www/js/tutorial.js','utf8');assert.ok(src.includes("skip.textContent='Esci'"));assert.ok(src.includes("ok.textContent='Avanti'"));assert.ok(src.includes("b.textContent='Indietro'"));assert.ok(src.includes('chapterCheckpoints.reset()'));assert.ok(src.includes('window.__tutStep<=0'));assert.ok(src.includes('chapterCheckpoints.truncate(point.index)'))});
test('Showing a hidden dialog tutorial scene recreates it even when its target is unchanged',()=>{
 const src=fs.readFileSync('www/js/tutorial.js','utf8'),start=src.indexOf('    function syncChapterDialog(){'),end=src.indexOf('    function tutTick(){',start);
 assert.ok(start>=0&&end>start);
 let builds=0,adds=0,removes=0,nav=true;
 const target={classList:{add:noop},scrollIntoView:noop},top={id:'advMdl',closest:()=>null,querySelector:s=>s==='.mb'?{querySelector:()=>target}:s==='.tut-dialog-nav'&&nav?{remove:()=>{nav=false;removes++}}:null};
 const document={querySelectorAll:s=>s==='.mdl'?[top]:[],getElementById:()=>null};
 const run=new Function('document','target','top','position','addNav','noop',`let activeChapter='battle',chapterDialogOpen=true,popHidden=false,spotEls={scene:null,tgts:[target]},STEPS=[{dialogStep:true,sel:'#advOpp'}],window={__tutStep:0},visible=()=>true,raiseOverlay=noop,removeSpot=noop,removeModal=noop,renderModal=noop,clearRaised=noop,Z_SPOT=1,Z_MODAL=2;
 function positionSpot(t,s,w){spotEls=position(t,s,w)}
 function addTutorialNavigation(t,s){addNav(t,s)}
 `+src.slice(start,end)+`return {sync:syncChapterDialog,hide(){popHidden=true;spotEls.scene=null},show(){popHidden=false}};`);
 const api=run(document,target,top,t=>{builds++;return {scene:{isConnected:true,style:{}},tgts:t}},()=>{adds++;nav=true},noop);
 api.sync();api.sync();assert.equal(builds,1);assert.equal(removes,1);assert.equal(adds,0);
 api.hide();api.sync();assert.equal(builds,1);assert.equal(adds,1);
 api.show();api.sync();api.sync();assert.equal(builds,2);assert.equal(removes,2);assert.equal(adds,1);
});
test('Fallback dialog navigation is not removed when the scene cannot be positioned',()=>{
 const src=fs.readFileSync('www/js/tutorial.js','utf8'),start=src.indexOf('    function syncChapterDialog(){'),end=src.indexOf('    function tutTick(){',start);
 let removes=0,adds=0;
 const target={classList:{add:noop},scrollIntoView:noop},top={id:'advMdl',closest:()=>null,querySelector:s=>s==='.mb'?{querySelector:()=>target}:{remove:()=>removes++}};
 const document={querySelectorAll:()=>[top]};
 const run=new Function('document','target','noop','addNav',`let activeChapter='battle',chapterDialogOpen=true,popHidden=false,spotEls={scene:null,tgts:[target]},STEPS=[{dialogStep:true,sel:'#advOpp'}],window={__tutStep:0},visible=()=>true,raiseOverlay=noop,positionSpot=noop,removeSpot=noop,removeModal=noop,Z_SPOT=1,Z_MODAL=2;function addTutorialNavigation(t,s){addNav(s)}`+src.slice(start,end)+`return syncChapterDialog;`);
 const sync=run(document,target,noop,show=>{assert.equal(show,true);adds++});sync();sync();assert.equal(removes,0);assert.equal(adds,2);
});
test('Tutorial runtime no longer contains legacy lesson or event paths',()=>{const src=fs.readFileSync('www/js/tutorial.js','utf8');for(const marker of ['legacySteps','__tutDone1','IX.start','legacyAllowed:allowedTarget','__tut4v43blk'])assert.ok(!src.includes(marker),marker);assert.ok(src.includes('BCTutorialFullLesson(chapter)'));assert.ok(src.includes('BCTutorialSandbox.rewind(point.value)'))});
test('Battle transaction commits exactly one complete snapshot',()=>{let a={xp:0,infl:5,inj:0,history:[]},writes=[],busy=false;const result=ctx.BCBattleTransaction({snapshot:()=>JSON.parse(JSON.stringify(a)),begin:()=>busy=true,apply:()=>{a.xp+=2;a.infl+=4;a.inj=1;a.history.push('battle');return 9},commit:()=>{writes.push(JSON.parse(JSON.stringify(a)));return true},rollback:b=>a=b,end:()=>busy=false});assert.equal(result.ok,true);assert.equal(result.value,9);assert.equal(writes.length,1);eq(writes[0],{xp:2,infl:9,inj:1,history:['battle']});assert.equal(busy,false)});
test('Battle transaction restores state on failed write and allows retry without duplicate rewards',()=>{let a={xp:0,infl:5,history:[],adv:{scenario:'Rescue'}},writes=[],busy=false,fail=true;const adapter={snapshot:()=>JSON.parse(JSON.stringify(a)),begin:()=>busy=true,apply:()=>{a.xp+=2;a.infl+=4;a.history.push('battle');a.adv=null},commit:()=>{if(fail)return false;writes.push(JSON.parse(JSON.stringify(a)));return true},rollback:b=>a=b,end:()=>busy=false};assert.equal(ctx.BCBattleTransaction(adapter).ok,false);eq(a,{xp:0,infl:5,history:[],adv:{scenario:'Rescue'}});assert.equal(busy,false);fail=false;assert.equal(ctx.BCBattleTransaction(adapter).ok,true);eq(a,{xp:2,infl:9,history:['battle'],adv:null});assert.equal(writes.length,1)});
test('Battle calculation failure rolls back before any persistence',()=>{let a={xp:5},commits=0,ended=0;const r=ctx.BCBattleTransaction({snapshot:()=>({...a}),begin:()=>{},apply:()=>{a.xp=8;throw Error('calculation failed')},commit:()=>{commits++;return true},rollback:b=>a=b,end:()=>ended++});assert.equal(r.ok,false);assert.equal(a.xp,5);assert.equal(commits,0);assert.equal(ended,1)});
test('Real battle pipeline defers saves, propagates calculation errors and queues level notices',()=>{const storage=fs.readFileSync('www/js/state-storage.js','utf8'),post=fs.readFileSync('www/js/post-battle.js','utf8'),adv=fs.readFileSync('www/js/advancement.js','utf8');assert.ok(storage.includes('if(window.BCBattleTransactionActive?.deferSave)return true'));assert.ok(post.includes('commit:()=>{tx.deferSave=false;return save()}'));assert.ok(post.includes('rollback:before=>{army().data=S=before}'));assert.ok(post.includes('if(window.BCBattleTransactionActive)throw e'));assert.ok(adv.includes('window.BCBattleTransactionActive.notices.add(u)'))});
test('Campaign events collapse by default with a visible count',()=>{const original=ctx.esc;let html;try{ctx.esc=value=>String(value);html=H.eventHTML({campaignEvents:[{id:'one',type:'recruit',units:[],rating:0}]});}finally{if(original===undefined)delete ctx.esc;else ctx.esc=original;}assert.ok(html.includes('<details class="card bc-history-events" id="bcHistoryEvents">'));assert.ok(html.includes('1 evento'));assert.ok(html.includes('Reclutamento'));assert.ok(html.includes('</summary>'))});
test('Campaign tutorial opens the events accordion automatically',()=>{const a={campaignEvents:[]};ctx.__tutOpen=true;ctx.__tutChapter='campaign';try{assert.ok(H.eventHTML(a).includes('id="bcHistoryEvents" open'));}finally{ctx.__tutOpen=false;ctx.__tutChapter=null}assert.ok(H.eventHTML(a).includes('id="bcHistoryEvents">'));assert.ok(H.eventHTML(a).includes('0 eventi'))});
test('Personal company assigns historical XP without pending advancements',()=>{let u=unit(0),a={h:[],t:[u],customCompanyDraft:true};assert.equal(A.setInitialXP(a,u,24),true);assert.equal(u.xp,24);assert.equal(A.pending(u),0);assert.equal(u.lvUp,false);});
test('Initial XP is not editable through draft API after confirmation',()=>{let u=unit(4),a={h:[],t:[u]};assert.equal(A.setInitialXP(a,u,22),false);assert.equal(u.xp,4);});
test('Personal company resumes normal advancement at next XP threshold',()=>{let u=unit(24),a={bc:'Minas_Tirith',h:[],t:[u],customCompanyDraft:true};assert.equal(A.confirmInitialCompany(a,()=>true),true);assert.equal(a.customCompanyDraft,undefined);assert.equal(A.addXP(u,1),1);assert.equal(A.pending(u),1);});
test('Failed personal company confirmation preserves draft and XP',()=>{let u=unit(24),a={bc:'Minas_Tirith',h:[],t:[u],customCompanyDraft:true};assert.equal(A.confirmInitialCompany(a,()=>false),false);assert.equal(a.customCompanyDraft,true);assert.equal(u.xp,24);});
test('Personal company draft persists per army without activating another army',()=>{let a={bc:'Minas_Tirith',h:[],t:[unit(14)],customCompanyDraft:true},b={bc:'Mordor',h:[],t:[unit(4)]};let [x,y]=JSON.parse(JSON.stringify([a,b]));assert.equal(A.setInitialXP(x,x.t[0],20),true);assert.equal(A.setInitialXP(y,y.t[0],20),false);assert.equal(y.t[0].xp,4);});
test('Company tutorial explains personal roster reconstruction',()=>{assert.ok(ctx.BCTutorialLessons.company.some(s=>s.title==='Battle company già avviata'&&s.mode==='modal'));assert.ok(ctx.BCTutorialFullLesson('company').some(s=>s.title==='Battle company già avviata'));});
test('Personal company appears after all faction groups and spans the responsive grid',()=>{const src=fs.readFileSync('www/js/company-init.js','utf8'),css=fs.readFileSync('www/css/company.css','utf8'),start=src.indexOf('var G=SIDES[view];'),end=src.indexOf('box.appendChild(body);panel.appendChild(box);',start),list=src.slice(start,end);assert.ok(start>=0&&end>start);assert.ok(list.indexOf('body.appendChild(wrap);')<list.indexOf('body.appendChild(custom);'));assert.ok(list.includes("bcui-company bcui-personal"));assert.match(css,/\.bcui-company\.bcui-personal\s*\{[^}]*grid-column\s*:\s*1\s*\/\s*-1/);});
test('Manual add cards are rendered exclusively during personal company preparation',()=>{const src=fs.readFileSync('www/js/render.js','utf8'),start=src.indexOf('S.customCompanyDraft===true?`<div class="card add"'),end=src.indexOf('</div>`:\'\'}',start);assert.ok(start>=0&&end>start);const expr=src.slice(start,end+'</div>`:\'\''.length),html=new Function('S','tab','SILH','SILT','return '+expr);for(const tab of ['h','t']){assert.equal(html({},tab,'H','T'),'');assert.equal(html({customCompanyDraft:false},tab,'H','T'),'');assert.ok(html({customCompanyDraft:true},tab,'H','T').includes(tab==='h'?'data-act="addh"':'data-act="addt"'));}});
test('Manual character addition action rejects standard and confirmed companies',()=>{const src=fs.readFileSync('www/js/app.js','utf8'),start=src.indexOf("if(a==='addh'||a==='addt')"),end=src.indexOf("if(a==='del'",start);assert.ok(start>=0&&end>start);const action=new Function('a','S','newH','newT','render',src.slice(start,end));for(const flag of [undefined,false,true]){let s={customCompanyDraft:flag,h:[],t:[]};action('addh',s,()=>({}),()=>({}),()=>{});action('addt',s,()=>({}),()=>({}),()=>{});assert.equal(s.h.length,flag===true?1:0);assert.equal(s.t.length,flag===true?1:0);}});
test('Permanent roster fields are protected outside an unconfirmed reconstruction',()=>{
 const src=fs.readFileSync('www/js/cards.js','utf8'),end=src.indexOf('const delb='),locked=new Function(src.slice(0,end)+'return rosterFieldLocked;')();
 const a={h:[{model:'Warrior',path:'Combat'}],t:[{model:'Warrior'}]};
 for(const p of ['h.0.mod.1','h.0.mfw.0','h.0.xp','t.0.xp','t.0.mod.8','h.0.g.mn.0','h.0.g.sp.0','h.0.g.cu.0','h.0.g.spl.0','h.0.g.ha.0','h.0.g.inj.0','t.0.g.inj.0','t.0.g.tk.0','h.0.path']){
  assert.equal(locked(a,p),true,p);assert.equal(locked({...a,customCompanyDraft:false},p),true,p);assert.equal(locked({...a,customCompanyDraft:true},p),false,p);
 }
 for(const p of ['h.0.name','h.0.g.aw.0','t.0.g.eq.0','bc'])assert.equal(locked(a,p),false,p);
 assert.equal(locked({h:[{model:'Warrior',path:''}]},'h.0.path'),false);
});
test('Normal hero and troop cards display XP and automatic upgrades without input controls',()=>{
 const src=fs.readFileSync('www/js/cards.js','utf8'),D={paths:{Combat:['Skill']},bcs:[],wg:{},eq:{heroHi:{},troop:{}},minor:[],heroic:[],injuries:[]},S={h:[{model:'Warrior',path:'Combat',xp:24,g:{sp:['Skill']}}],t:[{model:'Warrior',xp:14}]};
 const api=new Function('S','D','BCAdvancement','OP','window',src+'return {xpBar,slots};')(S,D,{pending:()=>1,ownPath:()=>false},{},{});
 assert.ok(api.xpBar('h.0',24).includes('data-lv="h.0"'));assert.ok(!api.xpBar('h.0',24).includes('data-xp='));
 assert.ok(!api.xpBar('t.0',14).includes('data-xp='));
 const html=api.slots('h.0',S.h[0].g,{sp:['Regole speciali',1]},{sp:['Skill']},[]);
 assert.ok(html.includes('Skill'));assert.ok(!html.includes('data-p="h.0.g.sp.0"'));
 S.customCompanyDraft=true;assert.ok(api.xpBar('h.0',24).includes('data-p="h.0.xp"'));assert.ok(api.slots('h.0',S.h[0].g,{sp:['Regole speciali',1]},{sp:['Skill']},[]).includes('data-p="h.0.g.sp.0"'));
});
test('Permanent Might Will Fate controls are available only in the reconstruction draft',()=>{
 const src=fs.readFileSync('www/js/app.js','utf8'),start=src.indexOf('function mfwStep('),code=src.slice(start),S={},mfw=new Function('S',code+'return mfwStep;')(S);
 assert.ok(mfw(0,0,2).includes('<b>2</b>'));assert.ok(!mfw(0,0,2).includes('data-mfw'));
 S.customCompanyDraft=true;assert.ok(mfw(0,0,2).includes('data-mfw="0.0.1"'));
 S.customCompanyDraft=false;assert.ok(!mfw(0,0,2).includes('data-mfw'));
});
test('Character tutorial explains read-only progression and locates the new modifiers legend',()=>{assert.ok(ctx.BCTutorialLessons.characters.some(s=>s.title==='Eroi e modificatori'&&s.body.includes('Si aggiornano da soli')));assert.ok(fs.readFileSync('www/js/tutorial.js','utf8').includes('Riga superiore: modificatori automatici'));});
test('Company protection locks profile rank base gear balances wanderer and skip flag',()=>{
 const src=fs.readFileSync('www/js/cards.js','utf8'),end=src.indexOf('const delb='),locked=new Function(src.slice(0,end)+'return rosterFieldLocked;')();
 const a={h:[{model:'Warrior',path:'Combat'}],t:[{model:'Warrior'}]};
 for(const p of ['h.0.model','t.0.model','h.0.rank','h.0.g.bw.0','t.0.g.bw.0','infl','oro','wand','h.0.miss','t.0.miss']){
  assert.equal(locked(a,p),true,p);assert.equal(locked({...a,customCompanyDraft:false},p),true,p);assert.equal(locked({...a,customCompanyDraft:true},p),false,p);
 }
 for(const p of ['h.0.name','t.0.name','h.0.g.aw.0','t.0.g.eq.0','notes'])assert.equal(locked(a,p),false,p);
});
test('Removal and skip controls are draft-only and normal status is read-only',()=>{
 const src=fs.readFileSync('www/js/cards.js','utf8'),S={},f=new Function('S','pend',src+'return delb;')(S,'');
 for(const id of ['h.0','t.0']){assert.equal(f(id,{miss:false}),'');const notice=f(id,{miss:true});assert.ok(notice.includes('bc-skip-notice'));assert.ok(notice.includes('Salta la prossima partita'));assert.ok(!notice.includes('input'));assert.ok(!notice.includes('data-del='));}
 S.customCompanyDraft=true;assert.ok(f('h.0',{miss:false}).includes('data-del="h.0"'));assert.ok(f('h.0',{miss:false}).includes('data-p="h.0.miss"'));
});
test('Direct roster removal reset balance and audit actions reject standard companies',()=>{
 const src=fs.readFileSync('www/js/app.js','utf8');
 for(const marker of ["if(dl){if(S.customCompanyDraft!==true)return;","if(e.target.id==='rs'){if(S.customCompanyDraft!==true)return;","if(inf){if(S.customCompanyDraft!==true)return;","if(e.target.id==='afix'){if(S.customCompanyDraft!==true)return;"])assert.ok(src.includes(marker),marker);
 assert.ok(src.includes('if(rosterFieldLocked(S,e.target?.dataset?.p))'));
 const ci=fs.readFileSync('www/js/company-init.js','utf8');assert.ok(ci.includes('if(!b||S.customCompanyDraft!==true)return;S.oro='));
 assert.ok(!ci.includes('window.__og'));
});
test('Only temporary wanderer and skip status expire after a completed battle',()=>{
 const src=fs.readFileSync('www/js/post-battle.js','utf8');
 assert.ok(src.includes("if(S.ex)delete S.ex.aw;"));assert.ok(!src.includes("S.wand='';\nS.adv=null;"));
 assert.ok(src.includes('availableRatingOptions(diff,!!(own&&S.wand))'));
 assert.ok(ctx.BCBattleRating.available(70,false).some(o=>o.k==='wd'));
 assert.ok(!ctx.BCBattleRating.available(70,true).some(o=>o.k==='wd'));
 assert.ok(src.includes('if(u.injSkip||u.miss){u.miss=false;u.injSkip=false}'));
});
test('Company tutorial highlights the protected influence balance',()=>{for(const id of ['company','aftermath','recruitment'])assert.ok(ctx.BCTutorialLessons[id].some(s=>s.sel==='.bc-balance-infl'));});
test('Base wargear slot count is visible only during reconstruction',()=>{
 const src=fs.readFileSync('www/js/cards.js','utf8'),S={h:[{}],t:[{}]},f=new Function('S','OP','window',src+'return slots;')(S,{},{});
 const g={bw:['Shield','',''],aw:['Sword','']},defs={bw:['Wargear base',3],aw:['Wargear aggiuntivo',2]},opt={bw:['Shield'],aw:['Sword']};
 for(const id of ['h.0','t.0']){
  const html=f(id,g,defs,opt,[]);assert.ok(html.includes('<summary>Wargear base</summary>'));assert.ok(!html.includes('Wargear base (1/3)'));assert.ok(html.includes('Wargear aggiuntivo (1/2)'));assert.ok(html.includes('Shield'));
  S.customCompanyDraft=true;assert.ok(f(id,g,defs,opt,[]).includes('Wargear base (1/3)'));delete S.customCompanyDraft;
 }
});
test('Character tutorial explains conditional absence without targeting missing controls',()=>{const lesson=ctx.BCTutorialLessons.characters.find(s=>s.title==='Salta la prossima partita');assert.equal(lesson.mode,'modal');assert.ok(lesson.body.includes('grande avviso rosso'));assert.ok(!lesson.find);});
test('Vault Warden Team label is directly below the troop name and appears only for team members',()=>{
 const src=fs.readFileSync('www/js/cards.js','utf8'),card=src.slice(src.indexOf('function troopCard(')),name=card.indexOf('placeholder="Nome"'),label=card.indexOf('bc-vault-team-label'),profile=card.indexOf('Profilo base');
 assert.ok(name>=0&&name<label&&label<profile);
 assert.ok(card.includes("t.vaultTeam?'<div class=\"bc-vault-team-label\">Vault Warden Team</div>':''"));
 assert.equal(card.split('Vault Warden Team').length,2);
});
test('Background music playlist contains all five bundled tracks',()=>{const html=fs.readFileSync('www/index.html','utf8'),match=html.match(/var NAMES=(\[[^\r\n]+\]);/);assert.ok(match);const tracks=new Function('return '+match[1])();assert.deepEqual(tracks,Array.from({length:5},(_,i)=>'Brano ('+(i+1)+').mp3'));for(const name of tracks)assert.ok(fs.statSync('www/music/'+name).size>0,name);assert.ok(html.includes("load(Math.floor(Math.random()*NAMES.length))"));assert.ok(html.includes("load(i+1);tick();"));});
test('Overview balances preserve draft controls and protected standard values',()=>{
 const src=fs.readFileSync('www/js/render.js','utf8'),start=src.indexOf('function overviewBalance('),end=src.indexOf('function summary()',start),f=new Function('esc',src.slice(start,end)+'return overviewBalance;')(String);
 for(const key of ['infl','oro']){const a={[key]:12},html=f(a,key,key);assert.ok(html.includes('data-balance="'+key+'" readonly'));assert.ok(!html.includes('data-p='));assert.ok(!html.includes('bc-balance-controls'));const draft=f({...a,customCompanyDraft:true},key,key);assert.ok(draft.includes('data-p="'+key+'"'));assert.ok(draft.includes('data-'+(key==='infl'?'inf':'oro')+'="1"'));assert.ok(!draft.includes('readonly'));}
});
test('Overview renders numeric tiles before full-width actions and keeps tutorial targets',()=>{
 const src=fs.readFileSync('www/js/render.js','utf8'),style=fs.readFileSync('www/css/company.css','utf8'),ci=fs.readFileSync('www/js/company-init.js','utf8');
 const top=src.indexOf('tiles bc-overview-balances'),actions=src.indexOf('class="bc-overview-actions"',top);assert.ok(top>=0&&actions>top);assert.ok(src.indexOf("overviewBalance(S,'infl'",top)<actions);assert.ok(src.indexOf("overviewBalance(S,'oro'",top)<actions);assert.ok(!ci.includes('function injectOro()'));assert.ok(style.includes('.bc-overview-actions .bc-summary-tile .btn{display:block;width:100%'));assert.ok(ctx.BCTutorialLessons.company.some(s=>s.sel==='.bc-balance-oro'));assert.ok(ctx.BCTutorialLessons.recruitment.some(s=>s.sel==='.bc-overview-actions .bc-summary-tile:has([data-bc-recruit="1"])'));
});
test('Draft spell casting controls preserve spell identity and legal thresholds',()=>{
 const src=fs.readFileSync('www/js/cards.js','utf8'),S={h:[{}],t:[],customCompanyDraft:true};
 const f=new Function('S','OP','window',src+'return {spellCastingVariants,draftSpellSlot,slots};')(S,{},{});
 const list=['Wither (12”, 5+)','Fury (X) (Self, 4+)'];
 eq(f.spellCastingVariants(list,list[0]),[2,3,4,5].map(n=>'Wither (12”, '+n+'+)'));
 eq(f.spellCastingVariants(list,list[1]),[2,3,4].map(n=>'Fury (X) (Self, '+n+'+)'));
 assert.equal(f.spellCastingVariants(list,'Fake (Self, 5+)').length,0);
 const value='Wither (12”, 3+)',g={spl:[value]},defs={spl:['Incantesimi',6]},opt={spl:list};
 assert.ok(f.slots('h.0',g,defs,opt,[]).includes('bc-spell-cast'));
 assert.ok(f.draftSpellSlot('h.0.g.spl.0',list,value).includes('selected>3+</option>'));
 assert.ok(!f.draftSpellSlot('h.0.g.spl.0',list,'').includes('bc-spell-cast'));
 assert.ok(!f.spellCastingVariants(list,value).includes('Wither (12”, 1+)'));
 assert.ok(!f.spellCastingVariants(list,value).includes('Wither (12”, 6+)'));
 S.customCompanyDraft=false;const html=f.slots('h.0',g,defs,opt,[]);assert.ok(!html.includes('bc-spell-cast'));assert.ok(html.includes(value));
});
test('All 18 published scenarios omit unsupported free advancement controls',()=>{
 const oldS=ctx.S,oldEsc=ctx.esc;
 try{
  ctx.esc=String;
  for(const name of expected.flat()){
   ctx.S={h:[],t:[],adv:{scenario:name,scenarioChosen:true,scenarioBonus:{legacy:1},rewardFacts:{}}};
   const html=C.html();assert.ok(html.includes(name));assert.ok(!html.includes('data-scenario-bonus'));assert.ok(!html.includes('Avanzamenti bonus'));
   if(name==='Rescue')assert.ok(html.includes('data-scenario-fact="survived"'));
  }
  ctx.S={h:[],t:[],adv:{scenario:'Scenario personalizzato',scenarioChosen:true}};assert.ok(!C.html().includes('data-scenario-bonus'));
 }finally{if(oldS===undefined)delete ctx.S;else ctx.S=oldS;if(oldEsc===undefined)delete ctx.esc;else ctx.esc=oldEsc;}
});
test('End battle ignores legacy scenario bonus flags but keeps Rescue extra XP',()=>{
 const src=fs.readFileSync('www/js/battle.js','utf8'),start=src.indexOf('function endBattle()'),end=src.indexOf('const CIR=',start);
 const u=Object.assign(unit(0),{id:'legacy',rank:'Leader'}),S={h:[u],t:[],adv:{scenario:'Rescue',scenarioBonus:{legacy:1},rewardFacts:{survived:true}},tm:{}};
 const f=new Function('S','BCAdvancement','render','toast',src.slice(start,end)+'return endBattle;')(S,A,()=>{},()=>{});
 f();assert.equal(u.xp,2);assert.equal(A.pending(u),0);
});
test('Permanent Wanderer purchase validates funds, single hire, active battle and rollback',()=>{
 const src=fs.readFileSync('www/js/render.js','utf8'),start=src.indexOf('const BCWanderers='),end=src.indexOf('function overviewWanderers',start);
 const f=new Function('D','window',src.slice(start,end)+'return BCWanderers;')({wanderers:['Wandering Sage','Wandering Marksman']},{});
 const a={bc:'Minas_Tirith',h:[],t:[],infl:9,oro:70,wand:''};
 assert.equal(f.purchase(a,'Wandering Sage','infl',()=>false),false);assert.equal(a.infl,9);assert.equal(a.wand,'');
 assert.equal(f.purchase(a,'Wandering Sage','infl',()=>true),true);assert.equal(a.infl,0);assert.equal(a.wand,'Wandering Sage');
 assert.equal(f.purchase(a,'Wandering Marksman','oro',()=>true),false);assert.equal(a.oro,70);
 const b={bc:'Minas_Tirith',infl:8,oro:70,wand:''};assert.equal(f.purchase(b,'Wandering Marksman','infl',()=>true),false);
 assert.equal(f.purchase({...b,adv:{}},'Wandering Marksman','oro',()=>true),false);
 assert.equal(f.purchase(b,'Wandering Marksman','oro',()=>true),true);assert.equal(b.oro,0);
});
test('Permanent Wanderer counts toward company capacity and temporary one does not',()=>{
 const a={bc:'Minas_Tirith',h:[],t:[unit()],wand:'Wandering Marksman'};assert.equal(R.count(a),2);assert.equal(L.report(a).find(x=>x.key==='size').n,2);assert.equal(R.count({...a,wand:'',adv:{wd:'Wandering Marksman'}}),1);
});
test('Wanderer injury state is not discarded by battle completion',()=>{
 const src=fs.readFileSync('www/js/post-battle.js','utf8');assert.ok(src.includes('if(S.ex)delete S.ex.aw;'));assert.ok(src.includes('if(wandererOut)'));assert.ok(src.includes('data-injx="w.0"'));
});
test('Tutorial mascot mouth anchor accounts for contain letterboxing and mirroring',()=>{
 const src=fs.readFileSync('www/js/tutorial.js','utf8'),start=src.indexOf('    function mouthAnchor('),end=src.indexOf('    function alignTail(',start);
 const f=new Function('MOUTH_X','MOUTH_Y',src.slice(start,end)+'return {mouthAnchor,tailPath};')(0.58,0.425);
 for(const width of [80,100,140,200]){
  const r={left:10,top:25,width,height:width*1.286},a=f.mouthAnchor(r,1080,847,false),b=f.mouthAnchor(r,1080,847,true);
  assert.ok(Math.abs((a.x+b.x)/2-(r.left+width/2))<1e-8);assert.equal(a.y,b.y);assert.ok(a.y>r.top+r.height*.33);assert.ok(a.x>b.x);
  const p=f.tailPath(1,a.x,a.y,200,false);assert.ok(p.includes(' '+a.x+' '+a.y+' Q '));
 }
});
test('Tutorial chapter picker is bounded by the visual viewport with accessible initial focus',()=>{
 const src=fs.readFileSync('www/js/tutorial-menu.js','utf8'),css=fs.readFileSync('www/css/tutorial.css','utf8');
 assert.ok(src.includes('window.visualViewport'));assert.ok(src.includes("root.querySelector('[data-tutorial-close]').focus({preventScroll:true})"));assert.ok(src.includes("root.querySelector('.bc-tutorial-panel').scrollTop=0"));
 assert.ok(!src.includes('<header class="bc-tutorial-heading">'));
 assert.ok(css.includes('#bcTutorialMenu .bc-tutorial-panel{box-sizing:border-box;min-height:0;min-width:0;max-height:100%'));
 assert.ok(css.includes('height:100dvh'));assert.ok(!css.includes('.tut-balloon::before'));assert.ok(css.includes('.tut-mouth-tail'));
});
test('Revised tutorial splits preserve each guided action exactly once',()=>{
 const l=ctx.BCTutorialLessons.company,first=l.find(s=>s.dialogueId==='01.04.1'),second=l.find(s=>s.dialogueId==='01.04.2');
 assert.equal(first.task,undefined);assert.equal(first.advance,'next');assert.equal(second.task,'command');assert.equal(second.advance,'action');assert.equal(first.sel,second.sel);
 assert.equal(l.filter(s=>s.dialogueId.startsWith('01.10.')).length,3);
 for(const c of chapters){for(const list of [ctx.BCTutorialLessons[c.id],ctx.BCTutorialFullLesson(c.id)]){assert.equal(new Set(list.map(s=>s.dialogueId)).size,list.length);assert.equal(new Set(list.filter(s=>s.task).map(s=>s.task)).size,list.filter(s=>s.task).length);assert.ok(list.every(s=>s.title&&s.body&&!s.body.includes('[NUOVO FUMETTO]')&&!s.body.includes('N.B.')));}}
});
test('Full tutorial preserves revised variants and uses all 11 paths without Combat lock',()=>{
 const l=ctx.BCTutorialFullLesson('advancement');assert.equal(l.find(s=>s.task==='advHeroOpen').dialogueId,'05.07-C');assert.ok(!l.find(s=>s.task==='advHeroOpen').body.includes('Combat'));
 const src=fs.readFileSync('www/js/advancement.js','utf8');assert.ok(!src.includes("paths.some(p=>p!=='Combat')"));
 for(const path of Object.keys(ctx.BCAdvancementData.paths)){
  const u={model:'Warrior of Minas Tirith',path,mod:Array(9).fill(0),mfw:[1,1,1],g:{bw:['Shield'],mn:[],sp:[],cu:[],ha:[],spl:[]}};
  for(const roll of [6,9])assert.ok(A.heroOptions(u,roll).length,path+' '+roll);
 }
});
test('Active tutorial step guards no longer index the standalone lesson by runtime index',()=>{
 const src=fs.readFileSync('www/js/tutorial.js','utf8');assert.ok(src.includes('window.BCTutorialCurrentStep='));
 for(const p of ['www/js/advancement.js','www/js/post-battle.js']){const s=fs.readFileSync(p,'utf8');assert.ok(s.includes('window.BCTutorialCurrentStep?.()'));assert.ok(!/BCTutorialLessons\.\w+\[window\.__tutStep\]/.test(s));}
 assert.ok(src.includes("if(chapter==='recruitment')S.infl=15;"));
 assert.ok(src.includes('BCTutorialSandbox.rewind({data:BCTutorialFixtures.create(st.prepareFixture)'));
});
test('Themed operational dialogs preserve tutorial dialogue isolation',()=>{
 const css=fs.readFileSync('www/css/tablet.css','utf8');
 assert.ok(css.includes(':is(.mdl:not(:where(#bcTutorialMenu,#tutOverlay,.tut-ov,.tut-scene,.tut-pop-scene)),.bc-pwa-dialog) > .mb'));
 assert.ok(css.includes('--bc-modal-ac:var(--ac'));assert.ok(css.includes('100dvh'));assert.ok(css.includes('.bc-roll-key[aria-pressed="true"]'));
 const adv=fs.readFileSync('www/js/advancement.js','utf8');for(const selector of ['bcTroopRoll','bcHeroRoll','data-hero-advance="cancel"','data-troop-advance="cancel"'])assert.ok(adv.includes(selector));
});
test('Manual roll tiles use the existing result fields and tutorial permissions',()=>{
 const fx=fs.readFileSync('www/js/graphics-effects.js','utf8'),src=fs.readFileSync('www/js/tutorial.js','utf8');
 assert.ok(fx.includes('inputs.forEach(f=>manualRollPicker(f.input,f.count))'));assert.ok(fx.includes("?'⚄ Lancia i dadi':'⚄ Dadi virtuali'"));
 assert.ok(fx.includes("input.value=String(n);sync();input.dispatchEvent"));
 assert.ok(src.includes("target=target.closest?.('.bc-roll-picker')||target"));
 const original={matches:s=>s==='#bcHeroRoll0'},picker={querySelector:()=>original};
 const tile={closest:s=>s==='.bc-roll-picker'?picker:null};
 const state={open:true,step:{task:'advHeroRoll',dialogAllow:'#bcHeroRoll0'},dialog:{contains:x=>x===tile||x===original},eventType:'click'};
 assert.equal(guard.allowed(state,tile),true);
 assert.equal(guard.allowed({...state,step:{task:'advHeroRoll',dialogAllow:'#bcHeroRoll1'}},tile),false);
 assert.equal(guard.allowed({...state,step:{mode:'modal'}},tile),false);
});
// Exercise production troop progression code against the real composition validator.
function troopLimitHarness({gear=['Shield'],companions=[],roll=4,failSave=false,extraRule=false,bowGrant=false}={}){
 const src=fs.readFileSync('www/js/advancement.js','utf8');
 const code=src.slice(src.indexOf('    function troopGear('),src.indexOf('    /* HERO CHARACTERISTIC LIMITS'));
 const u=equipped('Warrior of Minas Tirith',gear);u.xp=10;u.mod=Array(9).fill(0);A.setPending(u,2);u.advTroopRoll=roll;
 const S=army('Minas_Tirith',[u,...companions]);
 const D={bcs:[{id:S.bc,models:['Warrior of Minas Tirith','Knight of Minas Tirith','Citadel Guard with Longbow','Guard of the Fountain Court']}],profiles:{'Warrior of Minas Tirith':[6,4,4,3,4,1,1,7,7],'Knight of Minas Tirith':[6,4,4,3,5,1,1,7,7],'Citadel Guard with Longbow':[6,4,4,3,4,1,1,7,7],'Guard of the Fountain Court':[6,4,4,3,5,1,1,7,7]},bwbase:{'Warrior of Minas Tirith':['Shield'],'Knight of Minas Tirith':['Horse','Shield'],'Citadel Guard with Longbow':['Longbow'],'Guard of the Fountain Court':['Shield','Spear']}};
 const rules=[['Warrior of Minas Tirith',['Shield'],'Knight of Minas Tirith'],['Warrior of Minas Tirith',bowGrant?[]:['Bow'],'Citadel Guard with Longbow']];
 if(extraRule)rules.push(['Warrior of Minas Tirith',[],'Guard of the Fountain Court']);
 const dom={last:null,body:{appendChild(o){dom.last=o}},getElementById(){return dom.last},createElement(){return {innerHTML:'',addEventListener(_,fn){this.click=fn},remove(){if(dom.last===this)dom.last=null}}}};
 const api=new Function('S','D','TS','BCPromotionData','window','pending','completeOne','save','render','toast','infoBox','document','esc','celebrateAdvancement','openHeroPromotion',code+'return {troopPromotionAvailability,troopImprovementAvailable,improveTroop,openTroopAdvancement};')(S,D,{bw:[null,6],aw:[null,6]},{[S.bc]:rules},{BCLegality:L},A.pending,A.completeOne,()=>!failSave,noop,noop,noop,dom,String,noop,noop);
 return {u,S,api,dom};
}
test('Cavalry-limited roll 4 offers stat improvement and consumes exactly one saved advancement',()=>{
 const h=troopLimitHarness({companions:[equipped('Knight of Minas Tirith',['Horse']),equipped('Warrior of Minas Tirith')]});
 const r=h.api.troopPromotionAvailability(h.u);assert.equal(r.options.length,0);assert.equal(r.blocked[0].violations[0].key,'cavalry');
 h.api.openTroopAdvancement(h.u);assert.ok(h.dom.last.innerHTML.includes('data-troop-advance="improve"'));assert.ok(!h.dom.last.innerHTML.includes('data-troop-advance="promotion:'));assert.ok(!h.dom.last.innerHTML.includes('id="bcTroopRoll"'));
 h.dom.last.click({stopPropagation:noop,target:{closest:()=>({dataset:{troopAdvance:'improve'}})}});
 assert.equal(h.u.model,'Warrior of Minas Tirith');assert.equal(h.u.mod[7],1);assert.equal(h.u.mod[8],1);assert.equal(h.u.xp,10);assert.equal(A.pending(h.u),1);assert.equal(h.u.advTroopRoll,undefined);
});
test('Bow-limited roll 5 uses the same fallback with no new roll',()=>{
 const h=troopLimitHarness({gear:[],bowGrant:true,roll:5,companions:[equipped('Warrior of Minas Tirith',['Bow']),equipped('Warrior of Minas Tirith')]});
 const r=h.api.troopPromotionAvailability(h.u);assert.equal(r.options.length,0);assert.equal(r.blocked[0].violations[0].key,'bow');assert.equal(h.api.improveTroop(h.u),true);assert.equal(A.pending(h.u),1);
});
test('Alternative legal promotion prevents stat fallback and blocked option is omitted',()=>{
 const h=troopLimitHarness({extraRule:true,companions:[equipped('Knight of Minas Tirith',['Horse']),equipped('Warrior of Minas Tirith')]});
 const r=h.api.troopPromotionAvailability(h.u);assert.equal(r.options.length,1);assert.equal(r.blocked.length,1);assert.equal(h.api.improveTroop(h.u),false);h.api.openTroopAdvancement(h.u);assert.ok(h.dom.last.innerHTML.includes('data-troop-advance="promotion:0"'));assert.ok(!h.dom.last.innerHTML.includes('data-troop-advance="improve"'));
});
test('Roll 6 retains hero promotion when all profile promotions exceed limits',()=>{
 const h=troopLimitHarness({roll:6,companions:[equipped('Knight of Minas Tirith',['Horse']),equipped('Warrior of Minas Tirith')]});
 h.api.openTroopAdvancement(h.u);assert.ok(h.dom.last.innerHTML.includes('data-troop-advance="hero"'));assert.ok(!h.dom.last.innerHTML.includes('data-troop-advance="improve"'));assert.equal(h.api.improveTroop(h.u),false);
});
test('Failed fallback save restores pending roll and characteristics; capped stats still consume advance',()=>{
 const companions=[equipped('Knight of Minas Tirith',['Horse']),equipped('Warrior of Minas Tirith')];
 const fail=troopLimitHarness({companions,failSave:true});assert.equal(fail.api.improveTroop(fail.u),false);assert.equal(fail.u.advTroopRoll,4);assert.equal(A.pending(fail.u),2);assert.equal(fail.u.mod[7],0);
 const cap=troopLimitHarness({companions});cap.u.mod[7]=4;cap.u.mod[8]=4;assert.equal(cap.api.improveTroop(cap.u),true);assert.equal(cap.u.mod[7],4);assert.equal(cap.u.mod[8],4);assert.equal(A.pending(cap.u),1);
});
// Native dice visuals must not alter results or shorten the confirmation delay.
function nativeDiceHarness(){
 const src=fs.readFileSync('www/js/graphics-effects.js','utf8');
 const block=src.slice(src.indexOf('    const DICE_ROLL_MS=3000;'),src.indexOf('    // Retain original selects'));
 return new Function('pips','randomD6',block+'return {DICE_ROLL_MS,diceFaceValues,cubeMarkup,rollValues,scheduleDiceFinish};')([[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]],()=>1);
}
test('Native D6 has six distinct faces, correct opposites and the actual result on top',()=>{
 const f=nativeDiceHarness();
 for(let n=1;n<=6;n++){
  const v=f.diceFaceValues(n);assert.equal(v.top,n);assert.equal(new Set(Object.values(v)).size,6);
  assert.equal(v.top+v.bottom,7);assert.equal(v.front+v.back,7);assert.equal(v.right+v.left,7);
  const html=f.cubeMarkup(n);assert.equal((html.match(/data-face=/g)||[]).length,6);
  assert.ok(html.includes('bc-dice-top" data-face="'+n+'"'));assert.equal((html.match(/<circle /g)||[]).length,21);
 }
});
test('Native roll uses one outcome per input and preserves it when reopening',()=>{
 const f=nativeDiceHarness();let calls=0;const rand=()=>++calls,inputs=[{count:2},{count:1},{count:2}];
 const first=f.rollValues(inputs,null,rand);eq(first,[[1,2],[3],[4,5]]);assert.equal(calls,5);
 assert.equal(f.rollValues(inputs,first,rand),first);assert.equal(calls,5);
});
test('Native roll schedules confirmation after 3000 ms, including reduced motion',()=>{
 const f=nativeDiceHarness();let finish=null,delay=0,ready=false;
 const token=f.scheduleDiceFinish({setTimeout(fn,ms){finish=fn;delay=ms;return 7}},()=>{ready=true});
 assert.equal(token,7);assert.equal(delay,3000);assert.equal(ready,false);finish();assert.equal(ready,true);
 const src=fs.readFileSync('www/js/graphics-effects.js','utf8'),css=fs.readFileSync('www/css/effects.css','utf8');
 assert.ok(src.includes('use.hidden=true;use.disabled=true'));assert.ok(src.includes('timer=scheduleDiceFinish(window,finish)'));assert.ok(src.includes('busy=false;use.hidden=false;use.disabled=false'));
 assert.ok(src.includes('window.clearTimeout(timer)'));assert.ok(src.includes('window.cancelAnimationFrame(frame)'));assert.ok(!src.includes('cell.innerHTML=face(randomD6())'));
 assert.ok(css.includes('transform-style:preserve-3d'));assert.ok(css.includes('bcDiceSpin3d var(--bc-dice-duration,3000ms)'));assert.ok(css.includes('.is-rolling.is-reduced .bc-dice-flight'));
});
function heroChoiceHarness(){
 const src=fs.readFileSync('www/js/advancement.js','utf8'),start=src.indexOf('    function heroChoiceCategory('),end=src.indexOf('    function bindHeroChoiceMenus(',start);
 return new Function('esc',src.slice(start,end)+'return {heroChoiceMarkup,heroChoiceCategory};')(String);
}
test('Hero choices remain inline up to four and open a separate searchable menu above four',()=>{
 const f=heroChoiceHarness(),options=Array.from({length:5},(_,i)=>({type:'slot',field:'spl',label:'Incantesimo '+i}));
 for(let n=1;n<=4;n++){const h=f.heroChoiceMarkup(options.slice(0,n),0,true);assert.equal(h.menu,'');assert.equal((h.main.match(/type="radio"/g)||[]).length,n);}
 const h=f.heroChoiceMarkup(options,1,true);assert.ok(h.main.includes('5 opzioni'));assert.ok(h.main.includes('id="bcHeroChoice1"'));assert.ok(!h.main.includes('type="radio"'));assert.ok(h.menu.includes('id="bcHeroMenu1"'));assert.ok(h.menu.includes('data-hero-menu-search="1"'));assert.equal((h.menu.match(/type="radio"/g)||[]).length,5);
});
test('Mixed submenu keeps original indices and other-roll labels',()=>{
 const f=heroChoiceHarness(),opts=[{type:'stat',label:'Might',keep:true},{type:'slot',field:'mn',label:'Minor 1'},{type:'slot',field:'spl',label:'Spell'},{type:'slot',field:'mn',label:'Minor 2'},{type:'spellImprove',label:'Spell 5+ → 4+'}];
 const h=f.heroChoiceMarkup(opts,0,true);assert.ok(h.menu.includes('Regole minori'));assert.ok(h.menu.includes('Miglioramento incantesimi'));assert.ok(h.menu.includes('value="3"><span>Minor 2'));assert.ok(h.menu.includes('value="0"><span>Might (+ altro tiro)'));assert.ok(h.menu.includes('value="4"><span>Spell 5+ → 4+'));assert.ok(!f.heroChoiceMarkup(opts,0,false).menu.includes('altro tiro'));
});
test('Hero submenu selection is confirmed separately and allowed only during hero choice tutorial step',()=>{
 const src=fs.readFileSync('www/js/advancement.js','utf8');assert.ok(src.includes("if(!e.target.closest('.bc-hero-choice-view'))"));assert.ok(src.includes('choice.value=selected.value;'));assert.ok(src.includes('heroOptions(unit,state.values[i])[Number(raw)]'));
 const st=ctx.BCTutorialLessons.advancement.find(s=>s.task==='advHeroApply');
 assert.ok(st.dialogAllow.includes('[data-hero-menu]'));assert.ok(st.dialogAllow.includes('[data-hero-menu-search]'));
 const tutorial=fs.readFileSync('www/js/tutorial.js','utf8');assert.ok(tutorial.includes('.bc-hero-choice-view:not([hidden]) .bc-hero-options'));
});
test('Online uses separate Android and PWA identities',()=>{
 const html=fs.readFileSync('www/index.html','utf8'),manifest=JSON.parse(fs.readFileSync('www/manifest.webmanifest','utf8')),cap=JSON.parse(fs.readFileSync('capacitor.config.json','utf8'));
 assert.ok(html.includes('<title>LOTR Battle Company Manager Online</title>'));assert.ok(html.includes('<span>Battle Company Manager Online</span></h1>'));
 assert.equal(cap.appName,'Battle Company Manager Online');assert.equal(cap.appId,'it.ghillinimarco.bcmanager.online');assert.equal(cap.webDir,'www');
 assert.equal(manifest.id,'/lotr-bc-manager-online/');assert.equal(manifest.name,'LOTR Battle Company Manager Online');assert.equal(manifest.short_name,'BC Online');assert.equal(manifest.start_url,'./');assert.equal(manifest.scope,'./');
 for(const file of ['MainActivity','SaveDocumentPlugin']){
  assert.ok(fs.readFileSync('native-android/'+file+'.java','utf8').startsWith('package '+cap.appId+';'));
 }
 const workflow=fs.readFileSync('.github/workflows/build-apk.yml','utf8');assert.ok(workflow.includes('JAVA_DIR=android/app/src/main/java/'+cap.appId.replaceAll('.','/')));
 assert.ok(workflow.includes('EXPECTED_APP_ID="'+cap.appId+'"'));
 assert.ok(workflow.includes('name: LOTR Battle Company Manager Online v'));assert.ok(workflow.includes('dist/LOTR-BC-Online.apk'));
});
test('Online storage never addresses stable browser keys or databases',()=>{
 for(const file of fs.readdirSync('www/js').filter(f=>f.endsWith('.js'))){
  assert.doesNotMatch(fs.readFileSync('www/js/'+file,'utf8'),/['"](?:lotr_bc_v[123]|lotr-bc-images|roster-fs|bc\.(?:audio|tutorial|custom)\.)/,file);
 }
});
test('Online worker has an independent cache prefix',()=>{
 const sw=fs.readFileSync('www/sw.js','utf8');
 assert.ok(sw.includes("const PREFIX='lotr-bc-manager-online-shell-'"));
 assert.doesNotMatch(sw,/lotr-roster-v3|lotr-bc-manager2-shell-/);
});
test('Fantasy masthead is scoped to the app and preserves navigation and tutorial anchors',()=>{
 const html=fs.readFileSync('www/index.html','utf8'),css=fs.readFileSync('www/css/tablet.css','utf8'),render=fs.readFileSync('www/js/render.js','utf8');
 assert.ok(html.includes('<header id="bcAppHeader">'));for(const id of ['nav','tot','ar'])assert.ok(html.includes('id="'+id+'"'));
 for(const id of ['asel','aname','mbtn'])assert.ok(render.includes('id="'+id+'"'));
 const block=css.slice(css.indexOf('/* Main campaign masthead:'));
 assert.ok(block.includes('--bc-header-ac:var(--ac'));assert.ok(block.includes('#bcAppHeader #nav button.on'));assert.ok(block.includes('#bcAppHeader #ar .mn>.pop'));assert.ok(block.includes('@media(max-width:420px)'));assert.ok(block.includes('overflow:visible'));
 assert.ok(!block.includes('.tut-balloon'));assert.ok(!block.includes('.tut-scene'));
});
test('Navigation nameplates are integrated and remain above overlapping emblems',()=>{
 const css=fs.readFileSync('www/css/tablet.css','utf8'),js=fs.readFileSync('www/js/faction-icons.js','utf8');
 assert.ok(css.includes('grid-template-rows:minmax(var(--bc-nav-icon-height),1fr) auto'));
 assert.ok(css.includes('position:absolute;inset:3px 5px 9px'));
 assert.ok(css.includes('grid-row:2;grid-column:1;position:relative;inset:auto;z-index:2'));
 assert.ok(css.includes('var(--bc-nav-band) 27%,var(--bc-nav-band-deep) 100%'));
 assert.ok(css.includes('text-shadow:0 1px 2px #000,0 1px 4px #000'));
 assert.ok(css.includes('--bc-nav-band:color-mix(in srgb,var(--bc-header-ac)'));
 assert.ok(css.includes('#bcAppHeader #nav>button>span:not(.bat-lupo)::before'));
 assert.ok(css.includes('#bcAppHeader #nav>button>i>.bat-lupo'));
 assert.ok(css.includes('background-size:contain'));
 assert.ok(css.includes('#bcAppHeader #nav>button>span:not(.bat-lupo)'));
 assert.ok(js.includes("var slot=btn.querySelector('i')"));
 assert.ok(js.includes('slot.appendChild(sp)'));
 assert.ok(!js.includes('z-index:2147483647'));assert.ok(!js.includes('var S=58'));
});
test('Fantasy battle board is scoped to the battle screen and preserves gameplay controls',()=>{
 const css=fs.readFileSync('www/css/tablet.css','utf8'),battle=fs.readFileSync('www/js/battle.js','utf8'),ext=fs.readFileSync('www/js/battle-extensions.js','utf8');
 const block=css.slice(css.indexOf('/* Battle command board'));
 assert.ok(block.includes('--bc-bat-ac:var(--ac'));assert.ok(block.includes('--bc-bat-secondary:var(--s'));
 assert.ok(block.includes('main#app:has(:is(.tm2,[data-bc-lobby-panel])) #endb.bigstart.running'));
 assert.ok(block.includes(':is(.tm2,.bc-match-clock) .rg.ov{stroke:#f34a56}'));
 assert.ok(block.includes('.card :is(.ctr,.cc)>b'));assert.ok(block.includes('.card .bc-scenario-guide'));
 assert.ok(!block.includes('.tut-balloon'));assert.ok(!block.includes('.tut-scene'));
 for(const id of ['tgo','trs','tv','rg','endb'])assert.ok(battle.includes('id="'+id+'"'));
 assert.ok(!battle.includes('id="bres"'));assert.ok(!battle.includes('Ripristina contatori'));
 assert.ok(!fs.readFileSync('www/js/app.js','utf8').includes("e.target.id==='bres'"));
 assert.ok(battle.includes('all.forEach(u=>{delete u.bt;u.bx=[];u.kl=0})'));
 for(const attr of ['data-bt','data-tm','data-vw','data-bx','data-kl'])assert.ok(battle.includes(attr));
 assert.ok(ext.includes('data-sc="0.-1"'));assert.ok(ext.includes('data-p="sc.1"'));
});
test('Fantasy roster styling distinguishes heroes and troops without changing controls',()=>{
 const render=fs.readFileSync('www/js/render.js','utf8'),css=fs.readFileSync('www/css/tablet.css','utf8'),cards=fs.readFileSync('www/js/cards.js','utf8');
 assert.ok(render.includes('grid bc-roster-grid'));assert.ok(render.includes("'bc-roster-heroes':'bc-roster-troops'"));
 assert.ok(render.includes('S.customCompanyDraft===true?`<div class="card add"'));
 const block=css.slice(css.indexOf('/* Campaign character sheets:'));
 assert.ok(block.includes('--bc-roster-ac:var(--ac'));assert.ok(block.includes('--bc-roster-secondary:var(--s'));
 assert.ok(block.includes('.bc-roster-heroes > .card:not(.add)'));assert.ok(block.includes('border:3px double var(--bc-roster-gold)'));
 assert.ok(block.includes('.bc-roster-troops > .card:not(.add){border-top:3px solid var(--bc-roster-steel)}'));
 assert.ok(block.includes('grid-template-columns:repeat(9,minmax(0,1fr))'));assert.ok(block.includes('input[readonly]'));
 assert.ok(block.includes('.bc-skip-notice{background:#a13228'));assert.ok(block.includes('.lvl:not(.blink)'));
 assert.ok(!block.includes('.tut-balloon'));assert.ok(!block.includes('.tm2'));assert.ok(!block.includes('.mdl'));
 for(const marker of ['function heroCard','function troopCard','data-lv=','data-img=','rosterFieldLocked','data-custom-promote'])assert.ok(cards.includes(marker));
});
test('Approved illustrated navigation assets are cached and keep labels, state and warnings',()=>{
 const css=fs.readFileSync('www/css/tablet.css','utf8'),sw=fs.readFileSync('www/sw.js','utf8'),render=fs.readFileSync('www/js/render.js','utf8'),nav=fs.readFileSync('www/js/navigation.js','utf8');
 const block=css.slice(css.indexOf('/* Approved illustrated navigation artwork.'));
 for(const name of ['panoramica-generale','gestione-bc','battaglia','storico']){
  const path='assets/images/navigation/'+name+'.webp',bytes=fs.readFileSync('www/'+path);
  assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');
  assert.ok(block.includes('../'+path));assert.ok(sw.includes("'"+path+"'"));
 }
 assert.ok(block.includes('background-size:100% 100%'));assert.ok(block.includes('aspect-ratio:1.425'));assert.ok(block.includes('clip-path:inset(50%)'));
 assert.ok(block.includes('var(--bc-header-ac)'));assert.ok(block.includes('data-nav-warning="1"'));assert.ok(render.includes('data-nav-warning="1"'));
 assert.ok(render.includes('aria-label="${esc(l)}"'));assert.ok(nav.includes("gc.setAttribute('aria-label','Gestione BC')"));
 assert.ok(block.includes('grid-template-columns:repeat(2,minmax(0,1fr))'));
});
test('Fantasy overview and chronicle styling preserve existing data and tutorial targets',()=>{
 const css=fs.readFileSync('www/css/tablet.css','utf8'),render=fs.readFileSync('www/js/render.js','utf8'),history=fs.readFileSync('www/js/post-battle.js','utf8');
 const block=css.slice(css.indexOf('/* Campaign overview and chronicle:'));
 assert.ok(render.includes('class="bc-overview-layout"'));assert.ok(render.includes('class="bc-history-layout"'));
 assert.ok(block.includes('--bc-page-ac:var(--ac'));assert.ok(block.includes('--bc-page-secondary:var(--s'));
 assert.ok(block.includes('.bc-overview-balances>.tile.big'));assert.ok(block.includes('.bc-balance-value[readonly]'));
 assert.ok(block.includes('.bc-history-chart polyline'));assert.ok(block.includes('.bc-history-result.win'));assert.ok(block.includes('.bc-history-result.draw'));assert.ok(block.includes('.bc-history-result.loss'));
 assert.ok(block.includes('.bc-history-events-heading'));assert.ok(block.includes('.bc-history-pager .btn'));
 for(const marker of ['bc-overview-balances','bc-overview-actions','bc-overview-wanderers','data-balance','data-p="notes"'])assert.ok(render.includes(marker));
 for(const marker of ['bc-history-stats','bc-history-chart','bcHistoryEvents','bcHistoryFilter','data-history-page','data-history-export'])assert.ok(history.includes(marker));
 assert.ok(!block.includes('.tut-balloon'));assert.ok(!block.includes('.tut-scene'));assert.ok(!block.includes('.mdl'));
});
test('Battle Timer label preserves countdown mode and tutorial control detection',()=>{
 const battle=fs.readFileSync('www/js/battle.js','utf8'),tutorial=fs.readFileSync('www/js/tutorial.js','utf8');
 assert.ok(battle.includes('data-tm="mode:down">⏳ Timer</button>'));
 assert.ok(battle.includes('data-tm="mode:up">⏱ Cronometro</button>'));
 assert.ok(!battle.includes('>⏳ Rovescia</button>'));
 const line=tutorial.split('\n').find(l=>l.includes('var MODE_RE='));
 const mode=new Function(line+'return MODE_RE;')();
 assert.ok(mode.test('timer mode:down pl'));assert.ok(!mode.test('inizio battaglia btn'));assert.ok(!mode.test('play timer-start'));
});
test('Tutorial navigation artwork activates after loading and is required in the offline shell',()=>{
 const js=fs.readFileSync('www/js/tutorial.js','utf8'),css=fs.readFileSync('www/css/tablet.css','utf8'),sw=fs.readFileSync('www/sw.js','utf8');
 const block=js.slice(js.indexOf('function injectPanoramaTutorialBtn()'),js.indexOf('function keepButtons()'));
 assert.ok(block.includes('b.id=\'tutPanoramaBtn\''));
 assert.ok(block.includes("b.setAttribute('aria-label','Tutorial')"));
 assert.ok(block.includes('if(window.__tutOpen||bc)'));
 assert.ok(block.includes('openTut()'));
 assert.ok(block.includes('art.onload=function()'));
 assert.ok(block.includes("b.classList.add('bc-tutorial-art-ready')"));
 assert.ok(block.includes("art.src='assets/images/navigation/tutorial.webp'"));
 assert.ok(css.includes('#tutPanoramaBtn.bc-tutorial-art-ready'));
 assert.ok(sw.includes("'assets/images/navigation/tutorial.webp',"));
 assert.ok(sw.includes('SHELL.map(path=>'));
 assert.ok(!sw.includes('TUTORIAL_ART_URL'));
 const bytes=fs.readFileSync('www/assets/images/navigation/tutorial.webp');
 assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');
});
test('PWA update notice reuses the fantasy dialog skin and preserves update safeguards',()=>{
 const js=fs.readFileSync('www/js/pwa-update.js','utf8'),css=fs.readFileSync('www/css/tablet.css','utf8');
 assert.ok(js.includes("box.className='bc-pwa-dialog'"));
 assert.ok(js.includes('<div class="mb">'));
 assert.ok(js.includes('id="bc-pwa-title"'));
 assert.ok(js.includes('id="bc-pwa-message" role="status" aria-live="polite"'));
 assert.ok(css.includes('.bc-pwa-dialog) > .mb{'));
 assert.ok(css.includes('#bc-pwa-update .bc-pwa-actions'));
 assert.ok(js.includes('dismissed=registration.waiting'));
 assert.ok(js.includes('await verifyStorage()'));
 assert.ok(js.includes('await requestActivation(waiting)'));
 assert.ok(js.includes('if(updating&&!reloading)'));
});
test('Fantasy tutorial chapter picker remains isolated from lesson balloons',()=>{
 const css=fs.readFileSync('www/css/tutorial.css','utf8'),js=fs.readFileSync('www/js/tutorial-menu.js','utf8');
 const block=css.slice(css.indexOf('/* Fantasy chapter picker only'));
 assert.ok(block.includes('#bcTutorialMenu .bc-tutorial-panel{'));
 assert.ok(block.includes('--bc-tutorial-gold:#d6b66a'));
 assert.ok(block.includes('#bcTutorialMenu .bc-tutorial-full{'));
 assert.ok(block.includes('#bcTutorialMenu .bc-tutorial-chapter{'));
 assert.ok(block.includes('#bcTutorialMenu .bc-tutorial-status.completed'));
 assert.ok(block.includes('#bcTutorialMenu button:focus-visible'));
 assert.ok(!block.includes('.tut-balloon'));
 assert.ok(css.includes('@media(max-width:540px){.bc-tutorial-chapters{grid-template-columns:1fr}}'));
 assert.ok(js.includes('onStart(id)'));assert.ok(js.includes('BCTutorialProgress.summary()'));
});
test('Dialog spotlight uses the visible dice control and holds its placement across layout changes',()=>{
 const src=fs.readFileSync('www/js/tutorial.js','utf8');
 const start=src.indexOf('    function popPos('),end=src.indexOf('    function positionSpot(',start);
 const window={innerWidth:1000,innerHeight:800};
 const f=new Function('window','tutorialGeometry','measurePop','avoidRects',src.slice(start,end)+'return popPos;')(window,()=>({mw:160,pw:440}),()=>200,()=>[]);
 const scene={},st={dialogStep:true},rect=(left,top)=>({left,top,right:left+300,bottom:top+100});
 const first=f([rect(350,200)],st,true,scene);
 const moved=f([rect(350,610)],st,true,scene);
 assert.equal(first.index,moved.index);
 window.innerHeight=500;f([rect(350,220)],st,true,scene);assert.equal(scene._tutPlacement.key,'1000x500');
 assert.ok(src.includes('st.dialogStep?spotEls.tgts.filter'));
 assert.ok(src.includes("spotEls.tgts=[target]"));
 assert.ok(src.includes("!st.dialogStep&&spotEls&&(st.scroll||st.half)"));
});
test('Mascot tail stacks over the artwork and compact D6 keys keep their six outcomes',()=>{
 const css=fs.readFileSync('www/css/tutorial.css','utf8'),tablet=fs.readFileSync('www/css/tablet.css','utf8'),src=fs.readFileSync('www/js/tutorial.js','utf8');
 assert.ok(css.includes('.tut-scene>.tut-balloon{position:relative;z-index:2'));
 assert.ok(css.includes('.tut-scene>.tut-mascot-wrap{position:relative;z-index:1}'));
 assert.ok(src.includes('var seam=x>balloon.clientWidth/2'));
 assert.ok(tablet.includes('repeat(6,minmax(0,64px))'));
 assert.ok(tablet.includes('repeat(3,minmax(0,64px))'));
 assert.ok(tablet.includes('aspect-ratio:1;min-height:0'));
 assert.ok(fs.readFileSync('www/js/graphics-effects.js','utf8').includes('input.value=String(n);sync();input.dispatchEvent'));
});
test('Tutorial shield and injury cross spotlight ignores pulse scale but follows real movement',()=>{
 const src=fs.readFileSync('www/js/tutorial.js','utf8');
 const start=src.indexOf('    function spotlightRect('),end=src.indexOf('    function paintCanvas(',start);
 assert.ok(start>=0&&end>start);
 const api=new Function(src.slice(start,end)+'return {computeRects,rectsEqual};')();
 const make=(selector,width,height,cx,cy,scale)=>({
  matches:s=>s.split(',').includes(selector),offsetWidth:width,offsetHeight:height,
  getBoundingClientRect:()=>({left:cx-width*scale/2,top:cy-height*scale/2,right:cx+width*scale/2,bottom:cy+height*scale/2,width:width*scale,height:height*scale})
 });
 for(const [selector,w,h] of [['.lvl.blink',48,58],['.injx',34,34]]){
  const first=api.computeRects([make(selector,w,h,100,200,1)],{});
  assert.equal(first[0].width,w*1.14);assert.equal(first[0].height,h*1.14);
  for(const scale of [1.01,1.05,1.1,1.14,1.07,1]){
   const next=api.computeRects([make(selector,w,h,100,200,scale)],{});
   assert.ok(api.rectsEqual(first,next));
  }
  assert.ok(!api.rectsEqual(first,api.computeRects([make(selector,w,h,100,160,1.08)],{})));
  assert.ok(!api.rectsEqual(first,api.computeRects([make(selector,w+8,h,100,200,1.08)],{})));
 }
 const plain=api.computeRects([make('.btn',80,40,100,200,1.1)],{});
 assert.equal(plain[0].width,80*1.1);
});
test('MVP is unique across heroes and troops and cancellation preserves the current holder',()=>{
 const src=fs.readFileSync('www/js/app.js','utf8');
 const start=src.indexOf('function battleMvpHolders('),end=src.indexOf('function updateBattleExperience(',start);
 assert.ok(start>=0&&end>start);
 let pending=null,renders=0,notices=0;
 const hero={name:'Aldor',model:'Hero',bx:[true,false,false,false,true]},troop={name:'Doran',model:'Warrior',bx:[false,true,false,false]},other={model:'Warrior',bx:[false,false,true,false]};
 const state={h:[hero],t:[troop,other]};
 const api=new Function('S','confirmBox','render','scrollTo','updateBattleExperience','infoBox','scrollY',src.slice(start,end)+'return {battleMvpHolders,applyBattleMvp,handleBattleMvp};')(state,(msg,ok)=>{pending={msg,ok}},()=>renders++,noop,()=>false,()=>notices++,0);
 const first={checked:true};api.handleBattleMvp(first,'h',0,hero);assert.equal(hero.bx[3],true);assert.equal(pending,null);
 const transfer={checked:true};api.handleBattleMvp(transfer,'t',0,troop);
 assert.equal(transfer.checked,false);assert.equal(hero.bx[3],true);assert.equal(troop.bx[3],false);assert.ok(pending.msg.includes('Aldor')&&pending.msg.includes('Doran'));
 pending=null; // Cancelling the modal performs no callback.
 assert.equal(api.battleMvpHolders(state).length,1);assert.equal(hero.bx[3],true);
 transfer.checked=true;api.handleBattleMvp(transfer,'t',0,troop);pending.ok();
 assert.equal(hero.bx[3],false);assert.equal(troop.bx[3],true);assert.equal(api.battleMvpHolders(state).length,1);
 assert.equal(hero.bx[0],true);assert.equal(hero.bx[4],true);assert.equal(troop.bx[1],true);assert.equal(other.bx[2],true);
 // Repair legacy multiple flags by explicitly confirming a new assignment.
 hero.bx[3]=true;const third={checked:true};api.handleBattleMvp(third,'t',1,other);pending.ok();
 assert.equal(api.battleMvpHolders(state).length,1);assert.equal(other.bx[3],true);
 api.handleBattleMvp({checked:false},'t',1,other);assert.equal(api.battleMvpHolders(state).length,0);
 assert.equal(api.applyBattleMvp(state,{model:'Missing',miss:true},true),false);
 assert.ok(src.includes('if(+j===3){handleBattleMvp'));
 assert.ok(src.includes('if(battleMvpHolders(S).length!==1)'));
});
test('Operational modal field pairs are centered and labels retain their associations',()=>{
 const css=fs.readFileSync('www/css/tablet.css','utf8'),post=fs.readFileSync('www/js/post-battle.js','utf8');
 assert.ok(css.includes('.mdl > .mb .two{'));
 assert.ok(css.includes('grid-template-columns:repeat(2,minmax(0,1fr))'));
 assert.ok(css.includes('flex-direction:column;justify-content:flex-start;align-items:stretch'));
 assert.ok(css.includes('.bc-dialog-dice-pair{max-width:320px;margin:12px auto 0'));
 assert.ok(post.includes('class="two bc-dialog-dice-pair"'));
 assert.ok(post.includes('for="bcScenarioTable"')&&post.includes('for="bcScenarioRoll"'));
});
test('Standalone advancement and dialog actions remain horizontally centered',()=>{
 const css=fs.readFileSync('www/css/tablet.css','utf8'),adv=fs.readFileSync('www/js/advancement.js','utf8');
 assert.ok(css.includes('.mdl > .mb > .btn:is(.pri,:only-of-type):not(.advo):not([hidden])'));
 assert.ok(css.includes('#bcTroopModal > .mb > .bc-troop-option > .btn:not([hidden])'));
 assert.ok(css.includes('display:block;margin-inline:auto;max-width:100%'));
 assert.ok(css.includes('width:fit-content;min-height:44px;text-align:center;white-space:normal'));
 assert.ok(adv.includes('Migliora Courage e Intelligence'));
});
// Load the real promotion mapping and equipment validator in an isolated context.
test('Mounted promotion loadouts are derived from faction rules without duplicating profiles',()=>{
 const source=fs.readFileSync('www/js/company-init.js','utf8');
 const start=source.indexOf('/* Step 15A — profile-based Wargear options'),end=source.indexOf('/* Step 15B — company composition.',start);
 assert.ok(start>=0&&end>start);
 const sourceBW=JSON.parse(source.match(/var BW=(\{[^\r\n]*\});?/)[1]);
 const x=vm.createContext({});x.window=x;
 vm.runInContext(fs.readFileSync('www/js/database.js','utf8')+';window.D=D;',x);
 x.D.bwbase=Object.fromEntries(Object.entries(sourceBW).map(([m,g])=>[m,g.split('|').filter(Boolean)]));
 vm.runInContext(fs.readFileSync('www/js/advancement-promotions.js','utf8'),x);
 vm.runInContext(source.slice(start,end),x);
 const legal=x.BCLegality,advSrc=fs.readFileSync('www/js/advancement.js','utf8');
 const advCode=advSrc.slice(advSrc.indexOf('    function troopGear('),advSrc.indexOf('    function finishTroop('))+advSrc.slice(advSrc.indexOf('    function troopPromotionPreview('),advSrc.indexOf('    // No reroll:'));
 const profiles=Object.keys(x.D.profiles).length;
 for(const [bc,model,mount] of [['Fiefdoms','Knight of Dol Amroth','Armoured Horse'],['Rohan','Rohan Royal Guard','Horse'],['Rohan','Rohan Outrider','Horse'],['Paths_of_the_Druadan','Rohan Outrider','Horse']]){
  const base=x.D.bwbase[model].slice(),foot={model,g:{bw:base.slice(),aw:[]}},state={bc,h:[],t:[foot]};
  const api=new Function('S','D','TS','BCPromotionData',advCode+'return {getTroopPromotions,troopPromotionPreview};')(state,x.D,{bw:[null,6],aw:[null,6]},x.BCPromotionData);
  const promotion=api.getTroopPromotions(foot).options.find(p=>p.granted.includes(mount));
  assert.ok(promotion,bc+' '+model);const mounted=api.troopPromotionPreview(foot,promotion);
  assert.equal(mounted.model,model);assert.ok(mounted.g.bw.includes(mount));assert.equal(mounted.g.aw.includes(mount),false);
  assert.equal(legal.warnings(state,mounted,false).length,0);assert.equal(legal.warnings(state,foot,false).length,0);
  assert.equal(legal.warnings(state,mounted,true).length,0);
  assert.equal(legal.profileLabel(state,foot),model);assert.equal(legal.profileLabel(state,mounted),model+' on '+mount);
  assert.equal(api.getTroopPromotions(mounted).options.some(p=>p.granted.includes(mount)),false);
  const restored=JSON.parse(JSON.stringify(mounted));assert.equal(legal.profileLabel(state,restored),model+' on '+mount);
  const rebuilt={model,g:{bw:base,aw:[mount]}};assert.equal(legal.warnings(state,rebuilt,false).length,0);
  assert.equal(legal.isPromotionMount(state,rebuilt,mount),true);assert.equal(legal.profileLabel(state,rebuilt),model+' on '+mount);
  assert.ok(legal.options(state,foot,false,'aw',0).includes(mount));
  assert.ok(legal.warnings(state,{model,g:{bw:base,aw:[mount,mount]}},false).length>0);
  assert.ok(legal.warnings(state,{model,g:{bw:base,aw:[mount,'War Camel']}},false).length>0);
  assert.equal(legal.isPromotionMount({bc:'Minas_Tirith'},foot,mount),false);
  assert.equal(L.isCavalry(foot),false);assert.equal(L.isCavalry(mounted),true);
  assert.ok(L.replacement({bc,h:[],t:[foot]},foot,mounted).some(v=>v.key==='cavalry'));
  const r=new Function('D','S','window',fs.readFileSync('www/js/rating.js','utf8')+';return troop;')(x.D,state,x);
  foot.g.eq=[];mounted.g.eq=[];rebuilt.g.eq=[];
  assert.equal(r(mounted).c.rating-r(foot).c.rating,x.D.wg.base[mount]);
  assert.equal(r(rebuilt).c.rating,r(mounted).c.rating);
 }
 assert.equal(Object.keys(x.D.profiles).length,profiles);
 assert.equal(legal.profileLabel({bc:'Minas_Tirith'},{model:'Knight of Minas Tirith',g:{bw:['Horse'],aw:[]}}),'Knight of Minas Tirith');
 assert.equal(legal.isPromotionMount({bc:'Fiefdoms'},{model:'Clansman of Lamedon'},'Armoured Horse'),false);
});
test('Mounted display names never replace canonical saved profile IDs',()=>{
 const cards=fs.readFileSync('www/js/cards.js','utf8'),battle=fs.readFileSync('www/js/battle.js','utf8'),pdf=fs.readFileSync('www/js/pdf.js','utf8'),adv=fs.readFileSync('www/js/advancement.js','utf8');
 assert.ok(cards.includes('bcProfileSelect('));assert.ok(cards.includes('esc(bcProfileLabel(t)'));assert.ok(cards.includes('esc(bcProfileLabel(h)'));
 assert.ok(battle.includes('type:bcProfileLabel(u)'));assert.ok(pdf.includes('bcProfileLabel(u)!==name(u)'));
 assert.ok(adv.includes('hero.g[key] = values;'));assert.ok(adv.includes('unit.model = option.model;'));
});
test('Illustrated navigation mutes inactive page tabs but always keeps Tutorial in full color',()=>{
 const css=fs.readFileSync('www/css/tablet.css','utf8'),nav=fs.readFileSync('www/js/navigation.js','utf8');
 const selector="#bcAppHeader #nav>button:is([data-tab=\"sum\"],#gcbtn,[data-tab=\"bat\"],[data-tab=\"hist\"])";
 assert.ok(css.includes(selector+':not(.on)::before{filter:saturate(.32) brightness(.98)}'));
 assert.ok(css.includes(selector+'.on::before{filter:none}'));
 assert.ok(css.includes("#bcAppHeader #nav>button#tutPanoramaBtn.bc-tutorial-art-ready::before{filter:none}"));
 assert.ok(!css.includes("#bcAppHeader #nav>button:is([data-tab=\"sum\"],#gcbtn,[data-tab=\"bat\"],[data-tab=\"hist\"],#tutPanoramaBtn.bc-tutorial-art-ready):not(.on)::before"));
 assert.ok(!css.includes("body:has(#bcTutorialMenu) #bcAppHeader #nav>button#tutPanoramaBtn.bc-tutorial-art-ready::before{filter:none}"));
 assert.ok(nav.includes("gc.classList.toggle('on',!!on)"));
});
test('Chapter one guides the real army name field immediately after faction selection in both modes',()=>{
 for(const steps of [ctx.BCTutorialLessons.company,ctx.BCTutorialFullLesson('company')]){
  const i=steps.findIndex(s=>s.task==='renameArmy'),s=steps[i];
  assert.ok(i>0);assert.equal(steps[i-1].task,'faction');assert.equal(steps[i+1].title,'Rating totale');
  assert.equal(s.sel,'#aname');assert.equal(s.advance,'action');assert.equal(ctx.BCTutorialIsCheckpoint(s),true);
  const state={open:true,step:s,armed:true};
  for(const eventType of ['focusin','input','change','keydown'])assert.equal(guard.allowed({...state,eventType},target('#aname')),true);
  assert.equal(guard.allowed(state,target('#asel')),false);assert.equal(guard.allowed(state,target('[data-act="new"]')),false);
  assert.equal(guard.allowed({...state,armed:false},target('#aname')),false);
 }
 const src=fs.readFileSync('www/js/tutorial.js','utf8');
 assert.ok(src.includes("if(activeChapter&&st.task==='renameArmy')taskBase=army().name;"));
 assert.ok(src.includes("st.task==='renameArmy'?!!army().name.trim()&&army().name!==taskBase:"));
 assert.ok(src.includes("e.target.value=army().name;"));
 assert.ok(src.includes("e.preventDefault();e.stopImmediatePropagation();e.target.blur();return;"));
});
test('Production tutorial sandbox restores the demonstration army name on rewind and protects the real name',()=>{
 const source=fs.readFileSync('www/js/tutorial-sandbox.js','utf8');
 const real={cur:'real',list:[{id:'real',name:'Armata reale',data:{bc:'Minas_Tirith'}}]};
 const x=vm.createContext({DB:real,S:real.list[0].data,tab:'sum',pend:'',mo:false,mc:false,mb:false,OP:{},BX:new Set(),save:()=>true,uid:()=>'demo',fresh:()=>({bc:''})});
 x.window=x;vm.runInContext('function army(){return DB.list[0]}',x);vm.runInContext(source,x);
 const box=x.BCTutorialSandbox;assert.equal(box.enter(),true);
 const snap=box.checkpoint();assert.equal(snap.armyName,'Armata dimostrativa');
 x.DB.list[0].name='Guardia di Ithilien';assert.equal(box.checkpoint().armyName,'Guardia di Ithilien');
 assert.equal(box.rewind(snap),true);assert.equal(x.DB.list[0].name,'Armata dimostrativa');
 x.DB.list[0].name='Nuovo nome';box.rewind({data:{bc:'Fiefdoms'},tab:'sum',op:{},bx:[]});
 assert.equal(x.DB.list[0].name,'Nuovo nome');
 assert.equal(box.exit(),true);assert.equal(x.DB,real);assert.equal(real.list[0].name,'Armata reale');
});
test('Ring inscription uses licensed local vector artwork in all three original decorations',()=>{
 const source=fs.readFileSync('www/js/ring-inscription.js','utf8'),window={};
 new Function('window',source)(window);
 const art=window.BCRingInscription;
 for(const svg of [art.strip(),art.circle('#ffd24a',false),art.circle('#e8b53a',true)]){
  assert.equal((svg.match(/<path /g)||[]).length,57);
  assert.ok(svg.includes('fill-rule="evenodd"')&&svg.includes('Ssolbergj')&&svg.includes('CC BY-SA 4.0'));
  assert.ok(!/NaN|Infinity|<text|<image|<script/.test(svg));
 }
 assert.ok(art.strip().includes('viewBox="0 0 852 68"'));
 assert.ok(art.circle('#e8b53a',true).includes('stdDeviation="3"'));
 assert.ok(company.includes("ring('#e8b53a',true)")&&company.includes("ring('#ffd24a',false)")&&company.includes('BCRingInscription.strip()'));
 assert.ok(fs.readFileSync('www/js/storage-bootstrap.js','utf8').includes("'ring-inscription','company-init'"));
 assert.ok(fs.readFileSync('www/sw.js','utf8').includes("'js/ring-inscription.js'"));
});
test('Ring inscription retains the original empty-company and custom-logo guards and animation hooks',()=>{
 const begin=company.indexOf('function injectTeng()'),end=company.indexOf('var _r=window.render;',begin),S={bc:''};
 assert.ok(begin>=0&&end>begin);
 let el=null,ban={style:{},classList:{contains:k=>k==='t-on'},querySelector:()=>el,insertBefore:e=>{el=e;e.remove=()=>{el=null}}};
 const document={querySelector:()=>ban,createElement:()=>({style:{}})};
 const run=new Function('document','S','URI',company.slice(begin,end)+'return injectTeng;')(document,S,'data:image/svg+xml,test');
 run();assert.equal(el.className,'tengrow');assert.equal(ban.style.paddingTop,'86px');assert.ok(el.style.cssText.includes('repeat-x center/auto 100%'));
 const first=el;run();assert.equal(el,first);
 S.bc='Mordor';run();assert.equal(el,null);assert.equal(ban.style.paddingTop,'');
 assert.ok(company.includes('if(!S.bc&&!S.logo)'));
 const fx=fs.readFileSync('www/css/effects.css','utf8'),js=fs.readFileSync('www/js/graphics-effects.js','utf8');
 assert.ok(fx.includes('.f52teng,.f53teng{animation:f53teng 10s ease-in-out infinite alternate}'));
 assert.ok(js.includes("document.querySelector('[class*=\"teng\"]')"));
});

function pdfBuild(data,extrasFn=()=>({h:[],t:[]}),opts={}){
 const source=fs.readFileSync('www/js/pdf.js','utf8'),keys=['bw','aw','eq','mn','sp','cu','spl','ha','inj','tk'],labels=['Wargear base','Wargear aggiuntivo','Equipaggiamento / Creature','Regole minori','Regole speciali','Upgrade di compagnia','Incantesimi (Channeling)','Azioni eroiche','Infortuni','Kit (temporaneo)'],SL=Object.fromEntries(keys.map((k,i)=>[k,[labels[i],5]]));
 const ufn=u=>({c:{rating:u.rating},tot:[6,4,3,3,5,1,1,6,7],p:[6,4,3,3,5,1,1,6,7],d:5});
 const fn=new Function('S','D','army','bc','bcProfileLabel','hero','troop','rH','rT','rW','HS','TS','LBL','extras','window','document','atob','Image','isSafeImageData',source+';return {buildPdf,preparePdfAssets};');
 return fn(data,{ver:{v:'1.21'},themes:opts.themes||{}},()=>({name:'Armata 2'}),()=>({name:'Fiefdoms',race:'Uomini'}),u=>u.display||u.model,ufn,ufn,()=>data.h.reduce((s,u)=>s+u.rating,0),()=>data.t.reduce((s,u)=>s+u.rating,0),()=>0,SL,SL,['Mv','Fv','Sv','S','D','A','W','C','I'],extrasFn,{BCAdvancement:{pending:u=>u.pending||0,ownPath:u=>!!u.own}},opts.document||{},atob,opts.Image,src=>/^data:image\/(?:jpeg|png|webp);base64,/.test(src));
}
function pdfCheck(bytes){
 const pdf=Array.from(bytes,b=>String.fromCharCode(b)).join(''),n=Number(pdf.match(/\/Count (\d+)/)[1]),off=Number(pdf.match(/startxref\n(\d+)/)[1]);
 assert.ok(pdf.startsWith('%PDF-1.4')&&pdf.slice(off,off+4)==='xref'&&!/NaN|Infinity/.test(pdf));
 const xref=pdf.slice(off).split('\n'),count=+xref[1].split(' ')[1];for(let i=1;i<count;i++){const o=+xref[2+i].slice(0,10);assert.ok(pdf.startsWith(i+' 0 obj\n',o),'xref '+i)}
 return {pdf,n,bytes:bytes.length};
}
const pdfFixture=()=>({"bc":"Fiefdoms","c1":"#1d5a8f","infl":13,"oro":7,"h":[{"name":"Blackroot Vale Archer","model":"Blackroot Vale Archer","rank":"Leader","path":"Combat","xp":6,"rating":33,"mfw":[1,1,1],"g":{"bw":["Armour","1H Weapon","Bow"]}},{"name":"Axeman of Lossarnach","model":"Axeman of Lossarnach","rank":"Sargente","path":"Channeling","xp":20,"rating":34,"mfw":[1,1,1],"g":{"bw":["Heavy Armour","1H Weapon","Axe of Lossarnach"],"spl":["Wither (12”, 5+)","Aura of Command (Self, 5+)","Enrage Beast (6”, 5+)","Panic Steed (12”, 5+)"],"ha":["Heroic Channeling"]}},{"name":"Clansman of Lamedon","model":"Clansman of Lamedon","rank":"Sargente","path":"Strength","xp":5,"rating":23,"mfw":[1,1,1],"g":{"bw":["Armour","2H Weapon"],"ha":["Heroic Strength"]}},{"name":"Blackroot Vale Archer","model":"Blackroot Vale Archer","rank":"","path":"Combat","xp":11,"rating":23,"mfw":[1,1,1],"g":{"bw":["Armour","Bow"]}}],"t":[{"name":"Knight of Dol Amroth on Armoured Horse","model":"Knight of Dol Amroth on Armoured Horse","rank":"","path":"","xp":5,"rating":21,"mfw":[1,1,1],"g":{"bw":["Heavy Armour","1H Weapon","Shield","Armoured Horse"]}},{"name":"Clansman of Lamedon","model":"Clansman of Lamedon","rank":"","path":"","xp":5,"rating":8,"mfw":[1,1,1],"g":{"bw":["Armour","2H Weapon"]}},{"name":"Clansman of Lamedon","model":"Clansman of Lamedon","rank":"","path":"","xp":5,"rating":8,"mfw":[1,1,1],"g":{"bw":["Armour","2H Weapon"]}},{"name":"Knight of Dol Amroth","model":"Knight of Dol Amroth","rank":"","path":"","xp":3,"rating":11,"mfw":[1,1,1],"g":{"bw":["Heavy Armour","1H Weapon","Shield"]}}],"notes":"","ex":{}});
const PDF_JPEG="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAYABADASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCuArpoAD//2Q==";
test('PDF fantasy export uses current balances, rank labels and compact pagination',()=>{
 const d=pdfFixture(),r=pdfCheck(pdfBuild(d).buildPdf());
 assert.equal(r.n,3);assert.ok(r.pdf.includes('(ORO)')&&r.pdf.includes('(7)')&&r.pdf.includes('(161)')&&r.pdf.includes('(Gerarchia della compagnia)'));
 assert.ok(!r.pdf.includes('(70%)')&&!r.pdf.includes('(30%)')&&!r.pdf.includes('(Eroi)'));
 assert.ok(r.pdf.includes('Times-Bold')&&r.pdf.includes('Armoured Horse'));
 assert.ok(r.bytes<150000);
});
test('PDF long rules, pending advancements and empty company are handled',()=>{
 const d=pdfFixture();d.h[0].g.sp=Array.from({length:200},(_,i)=>'Regola speciale molto lunga numero '+i+' con dettagli e descrizione');d.h[0].pending=2;d.t=Array.from({length:25},()=>d.t[0]);
 const large=pdfCheck(pdfBuild(d).buildPdf());assert.ok(large.n>=6&&large.pdf.includes('numero 199')&&large.pdf.includes('2 in attesa')&&large.pdf.includes('DETTAGLI')&&large.pdf.includes('NESSUNA FOTO'));
 const empty=pdfCheck(pdfBuild({...d,h:[],t:[]}).buildPdf());assert.equal(empty.n,1);assert.ok(empty.pdf.includes('Nessun modello inserito'));
});
test('PDF embeds a shared JPEG once, preserves mounted display names and exports extras',()=>{
 const d=pdfFixture();d.logo=PDF_JPEG;d.h[0].img=PDF_JPEG;d.t[0].img=PDF_JPEG;d.t[0].model='Knight of Dol Amroth';d.t[0].display='Knight of Dol Amroth on Armoured Horse';d.h[0].own=true;d.h[1].inj=1;d.wand='Wandering Sage';d.ex.w={img:PDF_JPEG,miss:true};
 const before=JSON.stringify(d),r=pdfCheck(pdfBuild(d,()=>({h:[{key:'w',kind:'Wanderer',name:d.wand,miss:true,stats:[6,3,3,3,4,1,1,6,7],mfw:[1,1,1],info:[['Regole speciali','Test']]}],t:[]})).buildPdf({photos:new Map([[PDF_JPEG,PDF_JPEG]])}));
 assert.equal((r.pdf.match(/\/Subtype \/Image/g)||[]).length,1);assert.ok(r.pdf.includes('/Width 16 /Height 24')&&(r.pdf.match(/\/Im1 Do/g)||[]).length>=4);
 assert.ok(r.pdf.includes('Armoured Horse')&&r.pdf.includes('On Their Own Path')&&r.pdf.includes('Da risolvere')&&r.pdf.includes('Wandering Sage')&&r.pdf.includes('(0 pt)'));
 assert.equal(JSON.stringify(d),before);
});
async function pdfAsyncChecks(){
 const d=pdfFixture(),api=pdfBuild(d),raw=pdfCheck(api.buildPdf()),packed=pdfCheck(await api.buildPdf({photos:new Map(),compress:true}));
 assert.equal(packed.n,raw.n);assert.ok(packed.bytes<raw.bytes*.5&&packed.pdf.includes('/FlateDecode'));
 const re=/<< \/Filter \/FlateDecode \/Length (\d+) >>\nstream\n/g;let m,n=0;
 while((m=re.exec(packed.pdf))){const offset=m.index+m[0].length,z=Buffer.from(packed.pdf.slice(offset,offset+Number(m[1])),'latin1'),decoded=require('node:zlib').inflateSync(z).toString('latin1');assert.ok(decoded.includes('BATTLE COMPANY MANAGER'));n++}
 assert.equal(n,raw.n);
 const png='data:image/png;base64,AAAA',webp='data:image/webp;base64,BBBB';d.h[0].img=png;d.h[1].img=png;d.t[0].img=webp;
 const before=JSON.stringify(d),seen=[],sizes=[];
 class MockImage{set src(s){seen.push(s);this.naturalWidth=960;this.naturalHeight=480;this.onload()}}
 const doc={createElement:()=>({getContext:()=>({fillRect(){},drawImage(){}}),toDataURL(){sizes.push([this.width,this.height]);return PDF_JPEG}})};
 const assets=await pdfBuild(d,undefined,{Image:MockImage,document:doc}).preparePdfAssets(d);
 assert.equal(assets.photos.size,2);assert.equal(seen.length,2);assert.deepEqual(sizes,[[480,240],[480,240]]);assert.equal(JSON.stringify(d),before);
}
test('PDF native Flate streams and export-only photo normalization',()=>{
 const run=require('node:child_process').execFileSync;
 const code="const fs=require('node:fs'),assert=require('node:assert/strict');\n"+pdfBuild.toString()+"\n"+pdfCheck.toString()+"\nconst pdfFixture="+pdfFixture.toString()+";\nconst PDF_JPEG="+JSON.stringify(PDF_JPEG)+";\n"+pdfAsyncChecks.toString()+"\npdfAsyncChecks().catch(e=>{console.error(e);process.exitCode=1});";
 run(process.execPath,['-e',code],{cwd:process.cwd(),timeout:30000});
});
test('Header action menu sizes to its longest label without shrinking touch targets',()=>{
 const css=fs.readFileSync('www/css/tablet.css','utf8');
 const block=css.slice(css.indexOf('#bcAppHeader #ar .mn,#bcAppHeader #ar .mn36{'),css.indexOf('#bcAppHeader #nav{flex:1 1 100%;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(5px,1vw,10px)}'));
 assert.ok(block.includes('width:max-content;max-width:min(100%,calc(100vw - 28px))'));
 assert.ok(block.includes('min-width:0;width:auto;max-width:100%'));
 assert.ok(block.includes('scrollbar-gutter:stable'));
 assert.ok(block.includes('min-height:40px')&&block.includes('font:700 13px/1.35 system-ui,sans-serif'));
 assert.ok(block.includes('white-space:normal;overflow-wrap:anywhere'));
 assert.ok(block.includes('img.bgp{max-width:100%;object-fit:contain;contain:inline-size}'));
 assert.ok(block.includes('.pop .hint{contain:inline-size;overflow-wrap:anywhere}'));
 assert.ok(!block.includes('width:min(330px'));
});

load('www/js/tutorial-online.js');
test('Online chapter has an introduction, guided actions and completion',()=>{
 const l=ctx.BCTutorialLessons.online;
 assert.equal(l.length,32);
 assert.equal(l.filter(s=>s.task).length,21);
 assert.equal(l[0].mode,'modal');assert.equal(l.at(-1).mode,'modal');
 assert.equal(chapters[7].id,'online');assert.equal(chapters[8].id,'account');
 assert.equal(fixtures.create('online').bc,'Minas_Tirith');
});
test('Every online tutorial spotlight and action is represented exactly once',()=>{
 for(const s of ctx.BCTutorialLessons.online){
  const html=ctx.BCTutorialOnline.html(s.onlineView);
  assert.ok(html.includes('Tutorial online · simulazione locale'),s.dialogueId);
  if(s.mode==='spot')assert.equal((html.match(/ data-tut-online-target/g)||[]).length,1,s.dialogueId);
  if(s.task)assert.equal((html.match(/ data-tut-online-action/g)||[]).length,1,s.dialogueId);
  else if(s.mode==='spot')assert.equal((html.match(/ data-tut-online-action/g)||[]).length,0,s.dialogueId);
 }
});
test('Online demo contains no live room controls or external QR link',()=>{
 for(const st of ctx.BCTutorialLessons.online){
  const html=ctx.BCTutorialOnline.html(st.onlineView);
  assert.doesNotMatch(html,/data-bc-lobby[= :]|data-bc-online-units|https?:|<a |<img |data-act=|data-bt=/);
 }
 const source=fs.readFileSync('www/js/tutorial-online.js','utf8');
 assert.doesNotMatch(source,/(fetch|localStorage|sessionStorage|mediaDevices|clipboard|BCLobby|BCOnline)\s*[.(]/);
});
test('Online tutorial navigation uses only its rehearsal actions and preserves normal battle rendering',()=>{
 const source=fs.readFileSync('www/js/tutorial.js','utf8'),battle=fs.readFileSync('www/js/battle.js','utf8');
 assert.ok(source.includes("(activeChapter==='online'||activeChapter==='account')&&taskArmed&&st?.onlineAction===type"));
 assert.ok(source.includes("#bcTutorialOnlineDemo [data-tut-online-action]"));
 assert.ok(source.includes('e.stopImmediatePropagation();taskArmed=false;nextStep();return;'));
 assert.ok(battle.includes('window.__tutOpen&&(window.__tutChapter==="online"||window.__tutChapter==="account")'));
 assert.ok(battle.includes('if(window.BCLobby?.isActive())return BCLobby.html();return battleCards();'));
});
test('Online tutorial uses deterministic snapshots, restores on back, and completes after campaign',()=>{
 const full=ctx.BCTutorialFullLesson('online');
 assert.equal(full[0].prepareFixture,'online');
 assert.equal(full.at(-1).title,'Battaglia online completata!');
 assert.equal(ctx.BCTutorialFullLesson('account').at(-1).title,'Tutorial completo!');
 assert.ok(ctx.BCTutorialFullLesson('account').at(-1).body.includes('nove capitoli'));
 assert.ok(!ctx.BCTutorialFullLesson('campaign').some(s=>s.title==='Tutorial completo!'));
 for(const step of full)assert.equal(ctx.BCTutorialOnline.html(step.onlineView),ctx.BCTutorialOnline.html(step.onlineView));
});
test('Online rehearsal includes joining, recovery, confirmation and recording in sequence',()=>{
 const l=ctx.BCTutorialLessons.online.map(s=>s.onlineView);
 for(const [a,b] of [['company','join'],['join','scan'],['invite','connected'],['scenario','ready'],['points','dice'],['disconnect','recover'],['mvp','finish'],['finish','waiting'],['waiting','apply'],['apply','applied'],['applied','done']])assert.ok(l.indexOf(a)<l.indexOf(b),a+' -> '+b);
 assert.equal(C.fromDice(1,1),'Chance Encounter');
 assert.ok(ctx.BCTutorialOnline.html('applied').includes('In attesa della registrazione'));
});
test('Tutorial online module is included in bootstrap and offline precache',()=>{
 assert.ok(fs.readFileSync('www/js/storage-bootstrap.js','utf8').includes("'tutorial-chapters','tutorial-online','tutorial-progress'"));
 assert.ok(fs.readFileSync('www/sw.js','utf8').includes("'js/tutorial-online.js'"));
});

test('Account tutorial is a deterministic ninth lesson with no real account controls',()=>{
 const lesson=ctx.BCTutorialLessons.account;
 assert.equal(lesson.length,13);assert.equal(lesson.filter(s=>s.task).length,8);
 assert.equal(ctx.BCTutorialFullLesson('account')[0].prepareFixture,'account');
 for(const st of lesson){
  const html=ctx.BCTutorialOnline.html(st.onlineView);
  assert.match(html,/simulazione locale/);
  assert.doesNotMatch(html,/id="bcAccount|data-bc-lobby[=: ]|https?:|<form|<a |data-act=|data-bt=/);
  if(st.mode==='spot')assert.equal((html.match(/ data-tut-online-target/g)||[]).length,1,st.dialogueId);
  if(st.task)assert.equal((html.match(/ data-tut-online-action/g)||[]).length,1,st.dialogueId);
  else if(st.mode==='spot')assert.equal((html.match(/ data-tut-online-action/g)||[]).length,0,st.dialogueId);
  assert.equal(html,ctx.BCTutorialOnline.html(st.onlineView));
 }
 assert.ok(lesson.find(s=>s.onlineView==='account-security').body.includes('non elimineremo nulla'));
});
test('Account lesson covers safe backup and conflict without automatic overwrites',()=>{
 const steps=ctx.BCTutorialLessons.account.map(s=>s.onlineView);
 for(const [a,b] of [['account-register','account-verify'],['account-select','account-backup'],['account-backup','account-restore'],['account-sync','account-conflict'],['account-conflict','account-security']])assert.ok(steps.indexOf(a)<steps.indexOf(b));
 assert.ok(ctx.BCTutorialLessons.online.some(s=>s.onlineView==='identity'));
 assert.ok(ctx.BCTutorialLessons.online.find(s=>s.onlineView==='recover').body.includes('stessa identità'));
});
test('Compact account menu preserves five sections and stable control IDs',()=>{
 const html=fs.readFileSync('www/index.html','utf8'),css=fs.readFileSync('www/css/account.css','utf8');
 for(const id of ['bcAccountForm','bcAccountProfilePanel','bcAccountSelectionSave','bcAccountCloud','bcAccountCloudWrite','bcAccountCloudRestore','bcAccountSyncEnable','bcAccountSecurity','bcAccountDeletePanel','bcAccountLogout','bcAccountClose'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
 assert.equal((html.match(/<details class="bc-account-section/g)||[]).length,5);
 assert.equal((html.match(/<\/details>/g)||[]).length,5);
 assert.match(css,/bc-side-group/);
 assert.match(css,/min-height:44px/);
});
test('Side menu has a single account entry and preserves the army and settings actions',()=>{
 const html=fs.readFileSync('www/index.html','utf8'),render=fs.readFileSync('www/js/render.js','utf8'),account=fs.readFileSync('www/js/account.js','utf8'),app=fs.readFileSync('www/js/app.js','utf8'),tutorial=fs.readFileSync('www/js/tutorial.js','utf8');
 assert.doesNotMatch(html,/id="bcAccountOpen"/);
 assert.equal((render.match(/id="bcAccountOpen"/g)||[]).length,1);
 const army=render.slice(render.indexOf("sideMenuGroup('bcSideArmies'"),render.indexOf("sideMenuGroup('bcSideSettings'"));
 for(const action of ['dup','del','pdf','exp1','expall','storage'])assert.ok(army.includes('data-act="'+action+'"'),action);
 assert.ok(army.includes('id="imp"'));
 const settings=render.slice(render.indexOf("sideMenuGroup('bcSideSettings'"));
 for(const id of ['mbb','mcb','bgo','bgb','bgt','c1','c2','cr'])assert.ok(settings.includes('id="'+id+'"'),id);
 assert.match(render,/getElementById\('bcSideArmies'\)\?\.open/);
 assert.match(render,/getElementById\('bcSideSettings'\)\?\.open/);
 assert.match(account,/const entry=\$\('bcAccountOpen'\);if\(entry\)/);
 assert.match(app,/mo=false;render\(\);document\.getElementById\('mbtn'\)\?\.focus\(\);window\.BCAccountUI\?\.open\(\)/);
 assert.match(tutorial,/var side=document\.querySelector\('#bcSideMenu'\);if\(side\)return side/);
 assert.ok(ctx.BCTutorialLessons.account.find(s=>s.task==='account-open').body.includes('tre puntini'));
});
test('Audio controls target settings even when collapsed, never army management',()=>{
 const source=fs.readFileSync('www/js/interface-guards.js','utf8');
 const start=source.indexOf('function menuBox(){'), end=source.indexOf('/* BC_AUDIO_FULLWIDTH',start);
 assert.ok(start>=0&&end>start);
 const settings={id:'settings'}, side={querySelector(selector){assert.equal(selector,'#bcSideSettings > .bc-side-actions');return settings;}};
 const doc={getElementById(id){assert.equal(id,'bcSideMenu');return side;},querySelectorAll(){throw Error('Legacy army search must not run');}};
 const select=vm.runInNewContext('('+source.slice(start,end).trim()+')',{document:doc});
 assert.equal(select(),settings);
 side.querySelector=()=>null;
 assert.equal(select(),null,'do not inject elsewhere if settings group is missing');
 assert.ok(source.includes("if(box.closest('#bcSideSettings')){sl.style.setProperty('width','100%','important');return;}"));
 assert.ok(source.includes('volume della musica in Personalizzazione e impostazioni'));
});
test('Hero advance labels are full English names without changing characteristic IDs',()=>{
 const expected={Mv:'Movement',Fv:'Fight Value',Sv:'Shoot Value',S:'Strength',D:'Defence',A:'Attack',W:'Wound',C:'Courage',I:'Intelligence',Might:'Might',Will:'Will',Fate:'Fate'};
 for(const [k,v] of Object.entries(expected))assert.equal(A.heroStatName(k),v);
 let total=0;const prior=ctx.S;ctx.S={bc:'Minas_Tirith'};
 for(const path of Object.keys(ctx.BCAdvancementData.paths)){
  const u={model:'Warrior of Minas Tirith',path,mod:Array(9).fill(0),mfw:[1,1,1],g:{bw:['Shield'],mn:[],sp:[],cu:[],ha:[],spl:[]}};
  for(let roll=2;roll<=12;roll++)for(const opt of A.heroOptions(u,roll)){
   if(opt.type==='stat'){assert.ok(opt.label.startsWith(expected[opt.stat]+': '));total++}
   if(opt.type==='multiStat')for(const q of opt.options)assert.ok(opt.label.includes(expected[q.stat]));
  }
 }
 ctx.S=prior;assert.ok(total>10);
});
test('Hero double rolls reject duplicates, invalid totals and consumed outcomes',()=>{
 for(let first=2;first<=12;first++)for(let second=2;second<=12;second++)assert.equal(A.distinctHeroRolls([first,second]),first!==second);
 assert.equal(A.distinctHeroRolls([5], [5]),false);
 assert.equal(A.distinctHeroRolls([9],[5]),true);
 for(const bad of [[1,7],[7,13],[null,5],[5,6,7],[],['5',6]])assert.equal(A.distinctHeroRolls(bad),false);
});
test('Legacy duplicate rolls retain first total; saved consumed result stays unavailable',()=>{
 const u={path:'Combat',advHeroRolls:{path:'Combat',values:[5,5]}};
 eq(A.heroRollState(u),{path:'Combat',values:[5,null]});eq(u.advHeroRolls.values,[5,5]);
 u.advHeroRolls={path:'Combat',values:[5],used:5};eq(A.heroRollState(u),{path:'Combat',values:[null],used:5});
 u.advHeroRolls={path:'Combat',values:[9],used:5};eq(A.heroRollState(u),{path:'Combat',values:[9],used:5});
});
test('Manual hero roll keys follow the other selected or previously accepted total',()=>{
 const select=value=>({value,options:['',...Array.from({length:11},(_,i)=>String(i+2))].map(value=>({value,disabled:false})),_bcSyncRoll(){this.synced=true}});
 const a=select('5'),b=select(''),host={querySelector:s=>s.endsWith('0')?a:b};
 A.syncHeroRollChoices(host,{values:[null,null]});assert.ok(b.options.find(o=>o.value==='5').disabled);assert.ok(b.synced);
 b.value='9';A.syncHeroRollChoices(host,{values:[null,null]});assert.ok(a.options.find(o=>o.value==='9').disabled);
 a.value='6';A.syncHeroRollChoices(host,{values:[null,null]});assert.equal(b.options.find(o=>o.value==='5').disabled,false);assert.ok(b.options.find(o=>o.value==='6').disabled);
 A.syncHeroRollChoices({querySelector:s=>s.endsWith('1')?b:null},{values:[5,null]});assert.ok(b.options.find(o=>o.value==='5').disabled);
 A.syncHeroRollChoices({querySelector:()=>a},{values:[null],used:5});assert.ok(a.options.find(o=>o.value==='5').disabled);
});
test('Virtual hero double rolls reroll only the duplicate and cache their final faces',()=>{
 const f=nativeDiceHarness(),seq=[2,3,1,4,4,5],calls=[],repeats=[],rand=()=>{const v=seq.shift();calls.push(v);return v};
 const inputs=[{count:2,index:0},{count:2,index:1}],options={distinct:true,onRepeat:(i,n)=>repeats.push([i,n])};
 const result=f.rollValues(inputs,null,rand,options);eq(result,[[2,3],[4,5]]);eq(repeats,[[1,5]]);assert.equal(calls.length,6);
 assert.equal(f.rollValues(inputs,result,rand,options),result);assert.equal(calls.length,6);
 const replacement=[3,2,6,6];eq(f.rollValues([{count:2,index:1}],null,()=>replacement.shift(),{distinct:true,excluded:[5]}),[[6,6]]);
 assert.throws(()=>f.rollValues([{count:2,index:1}],null,()=>1,{distinct:true,excluded:[2]}),/risultato diverso/);
});
const rating=ctx.BCBattleRating;
test('Rating budget chooses mathematically maximal spend for every gap including Wanderer',()=>{
 for(let diff=0;diff<=400;diff++)for(const has of [false,true]){
  const reachable=new Set([0]);for(let n=15;n<=diff;n+=15)reachable.add(n);
  if(!has)for(let n=70;n<=diff;n+=15)reachable.add(n);
  const target=Math.max(...reachable),p=rating.plan(diff,has,{});
  assert.equal(p.target,target);assert.equal(p.complete,target===0);
 }
});
test('Rating combinations can repeat inflation XP and rerolls without exceeding the budget',()=>{
 eq(rating.plan(80,false,{infl:1,rr:2,xp:1}),{cost:75,remaining:5,target:75,complete:true});
 eq(rating.plan(100,false,{wd:1,rr:2}),{cost:100,remaining:0,target:100,complete:true});
 assert.equal(rating.plan(80,false,{rr:6}),null);
 assert.equal(rating.plan(100,false,{rr:6}).complete,false);
 assert.equal(rating.plan(70,false,{rr:4}).complete,false);
});
test('Rating unique options and restricted scenario / permanent Wanderer cannot be bypassed',()=>{
 for(const bad of [{tk:2},{amb:2},{wd:2},{rr:-1},{rr:1.5},{rr:'2'},{fake:1}])assert.equal(rating.plan(400,false,bad),null);
 assert.equal(rating.plan(100,true,{wd:1}),null);
 assert.equal(rating.plan(100,false,{amb:1},true),null);
 assert.equal(rating.plan(100,false,{tk:1,amb:1,rr:2}).cost,90);
 assert.equal(rating.plan(1000001,false,{}),null);
});
test('Rating cumulative counts preserve legacy battle records and exclude unique duplicates',()=>{
 assert.equal(rating.count({kind:'rr'},'rr'),1);
 assert.equal(rating.count({kind:'none'},'rr'),0);
 assert.equal(rating.count({kind:'multi',counts:{rr:3,xp:2,infl:4}},'rr'),3);
 assert.equal(rating.count({kind:'multi',counts:{rr:3,xp:2,infl:4}},'xp'),2);
 assert.equal(rating.count({kind:'multi',counts:{wd:2}},'wd'),0);
 assert.equal(rating.count({kind:'multi',counts:{rr:-2}},'rr'),0);
});
test('Actual rating settlement applies cumulative bonuses once and does not change legacy behavior',()=>{
 const source=fs.readFileSync('www/js/post-battle.js','utf8').split(';/* ----- [38/38]')[0];
 for(const [score,factor] of [[[5,2],2],[[2,2],1],[[1,4],1]]){
  const c=vm.createContext({console,document:{createElement:()=>({}),head:{appendChild:noop}},addEventListener:noop,render:noop,extras:()=>({h:[],t:[]}),scoreSec:()=>'',endBattle:noop,toast:noop,save:()=>true,BCAdvancement:{addXP:(u,n)=>(u.xp+=n,0)}});
  c.window=c;vm.runInContext(source,c);
  const h={model:'Hero',xp:0,g:{tk:['item']}},t={model:'Troop',xp:0},miss={model:'Miss',xp:0,miss:true};
  c.S={h:[h],t:[t,miss],infl:10,wand:'Permanent',ex:{aw:{},w:{}},sc:score,adv:{kind:'multi',mineLow:true,counts:{infl:3,xp:2,rr:2}}};
  c.endBattle();assert.equal(c.S.infl,10+3*factor);assert.equal(h.xp,2*factor);assert.equal(t.xp,2*factor);assert.equal(miss.xp,0);assert.equal(c.S.adv,null);assert.equal(c.S.wand,'Permanent');assert.ok(!c.S.ex.aw);
  c.endBattle();assert.equal(c.S.infl,10+3*factor);assert.equal(h.xp,2*factor);
  c.S.adv={kind:'infl',mineLow:true};c.endBattle();assert.equal(c.S.infl,10+4*factor);
 }
});
console.log('RULE TESTS: '+passed+' passed, '+failed+' failed');
if(failed)process.exitCode=1;
