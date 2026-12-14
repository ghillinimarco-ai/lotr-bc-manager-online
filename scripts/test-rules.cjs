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
test('Tutorial catalogue contains seven distinct chapters',()=>{assert.equal(chapters.length,7);assert.equal(new Set(chapters.map(c=>c.id)).size,7)});
test('Tutorial chapter numbering and version',()=>{chapters.forEach((c,i)=>{assert.equal(c.number,i+1);assert.equal(c.version,1);assert.ok(c.title&&c.description)})});
test('Only migrated chapters can be started',()=>eq(chapters.filter(c=>c.ready).map(c=>c.id),['company','characters','battle']));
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
test('Corrupt tutorial progress is safely ignored',()=>{let h=progressHarness();h.data.set('bc.tutorial.progress.v1','{invalid');assert.equal(h.p.status('one'),'new');assert.equal(h.p.complete('one'),true)});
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
test('Tutorial legacy action is restricted to its target',()=>{let s={open:true,step:{mode:'spot',advance:'action',sel:'#button'},legacy:true};assert.equal(guard.allowed(s,target('#button')),true);assert.equal(guard.allowed(s,target('#other')),false)});
test('Tutorial allows internal faction picker change after dialog closes',()=>{const s={open:true,step:{mode:'spot',advance:'action',task:'faction',sel:'.bcui-btn'},armed:true,eventType:'change',factionPick:true};assert.equal(guard.allowed(s,target('select[data-p="bc"]')),true);assert.equal(guard.allowed({...s,factionPick:false},target('select[data-p="bc"]')),false);assert.equal(guard.allowed({...s,armed:false},target('select[data-p="bc"]')),false);assert.equal(guard.allowed({...s,eventType:'click'},target('select[data-p="bc"]')),false);assert.equal(guard.allowed({...s,step:taskStep},target('select[data-p="bc"]')),false)});
test('Legacy tutorial allows internal faction picker change',()=>assert.equal(guard.allowed({open:true,step:{mode:'spot',advance:'action',sel:'.bcui-btn'},legacy:true,eventType:'change',factionPick:true},target('select[data-p="bc"]')),true));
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
test('Battle tutorial sequences rating, advantage, virtual dice and confirmation',()=>{const l=ctx.BCTutorialLessons.battle;const i=l.findIndex(s=>s.task==='battleStart');eq(Array.from(l.slice(i,i+5),s=>s.task),['battleStart','battleRating','battleAdvantage','battleDice','battleConfirm']);assert.ok(l[i+3].dialogAllow.includes('.bc-dice-trigger'));assert.equal(l.find(s=>s.task==='might').highlightParent,'.ctr,.cc')});
test('Battle dice exercise permits only virtual dice and internal result transfer',()=>{const st=ctx.BCTutorialLessons.battle.find(s=>s.task==='battleDice');const el=target('[data-a="dice"]');const dialog={id:'advMdl',dataset:{tutorialDiceReady:'1'},contains:()=>true};assert.equal(guard.allowed({open:true,step:st,dialog,eventType:'click'},el),true);assert.equal(guard.allowed({open:true,step:st,dialog:{...dialog,dataset:{}},eventType:'click'},el),false)});
test('Short offscreen tutorial targets are not treated as visible',()=>{const source=fs.readFileSync('www/js/tutorial.js','utf8');assert.ok(source.includes('vis>=Math.max(1,h-8)&&minT>=band.top-4&&maxB<=band.bottom+4'));assert.ok(!source.includes('vis>=h-26'))});
test('Scenario selection shows selected name only in dropdown',()=>{const src=fs.readFileSync('www/js/post-battle.js','utf8');const dialog=src.slice(src.indexOf('function scenarioDialog(){'),src.indexOf('function scenarioHTML(){'));assert.ok(dialog.includes('usedDice=true;sel.value=name;return;'));assert.ok(!dialog.includes('bcScenarioPreview'));assert.ok(!dialog.includes('scenarioGuide('));});
test('Scenario virtual dice launcher follows manual dice confirmation',()=>{const src=fs.readFileSync('www/js/graphics-effects.js','utf8');assert.ok(src.includes("parent.id==='advMdl'&&confirm.dataset.a==='dice'&&anchor"));assert.ok(src.includes('box.insertBefore(wrap,anchor.nextSibling)'));});
console.log('RULE TESTS: '+passed+' passed, '+failed+' failed');
if(failed)process.exitCode=1;
