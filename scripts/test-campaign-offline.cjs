const assert=require('node:assert/strict');
const {test}=require('node:test');
const offline=require('../www/js/campaign-offline.js');
const company=require('../www/js/campaign-company.js');
const storage=()=>{const m=new Map();return {get length(){return m.size},key:i=>[...m.keys()][i]??null,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
const pkg=()=>({schema:1,uid:'alice',campaignId:'a'.repeat(32),from:'alice',to:'bob',id:'b'.repeat(32),campaignName:'Campagna',scheduledAt:1000,hostRevision:2,guestRevision:3,rulesVersion:1,reservedAt:500,own:{name:'Compagnia',faction:'Minas Tirith',rating:100,hasWanderer:false},opponent:{name:'Avversario',faction:'Rohan',rating:110,hasWanderer:false},copy:{temporary:true,sourceRevision:2,roster:company.starter('Compagnia','Minas_Tirith')}});
test('offline preparation persisted and restored without network',()=>{const m=storage(),p=pkg(),a=offline.createStore(m,'alice');const stored=a.save(p);assert.deepEqual(offline.createStore(m,'alice').get(p),stored);assert.equal(a.list().rows.length,1);assert.deepEqual(a.save(p),stored);});
test('isolated accounts and canonical scope',()=>{const m=storage(),a=offline.createStore(m,'alice');a.save(pkg());const b=offline.createStore(m,'bob');assert.equal(b.list().rows.length,0);assert.throws(()=>b.save(pkg()));assert.throws(()=>b.get(pkg()));});
test('requires known scheduled reservation and exact revision',()=>{const a=offline.createStore(storage(),'alice');for(const patch of [{scheduledAt:0},{rulesVersion:9},{uid:'bob'},{from:'charlie'},{hostRevision:3},{id:'../../other'}])assert.throws(()=>a.save({...pkg(),...patch}));assert.equal(a.list().rows.length,0);});
test('does not overwrite different original package',()=>{const a=offline.createStore(storage(),'alice'),p=pkg(),original=a.save(p);assert.throws(()=>a.save({...p,scheduledAt:2000}));assert.deepEqual(a.get(p),original);});
test('private roster fields and unexpected opponent roster are removed',()=>{const a=offline.createStore(storage(),'alice'),p=pkg();p.copy.roster.data.notes='private';p.copy.roster.data.h[0].img='private';p.opponent.roster=p.copy.roster;const v=a.save(p);assert.equal(v.copy.roster.data.notes,undefined);assert.equal(v.copy.roster.data.h[0].img,undefined);assert.equal(v.opponent.roster,undefined);});
test('storage failure not reported as persisted',()=>{const m=storage();m.setItem=()=>{throw Error('quota')};assert.throws(()=>offline.createStore(m,'alice').save(pkg()));assert.equal(m.length,0);});
test('corrupt package remains preserved and is reported',()=>{const m=storage(),a=offline.createStore(m,'alice');a.save(pkg());const k=m.key(0);m.setItem(k,'bad');assert.equal(a.list().invalid,1);assert.throws(()=>a.save(pkg()));assert.equal(m.getItem(k),'bad');});

const db=p=>({cur:'friendly-session',list:[{id:'friendly-session',name:p.own.name,data:{...p.copy.roster.data,campaignHistory:[]}}]});
test('checkpoint restores separately from immutable reservation',()=>{const m=storage(),p=pkg(),a=offline.createStore(m,'alice');a.save(p);const d=db(p);d.list[0].data.sc=[2,3];a.writer(p)(d);assert.deepEqual(offline.createStore(m,'alice').draft(p).db,d);assert.equal(a.get(p).copy.roster.data.sc,undefined);});
test('concurrent writer cannot overwrite latest draft',()=>{const p=pkg(),a=offline.createStore(storage(),'alice');a.save(p);const w1=a.writer(p),w2=a.writer(p),d=db(p);w1(d);assert.throws(()=>w2(d));});
test('draft rejects foreign roster and duplicated battle history',()=>{const p=pkg(),a=offline.createStore(storage(),'alice');a.save(p);const w=a.writer(p),d=db(p);d.cur='another';assert.throws(()=>w(d));d.cur='friendly-session';d.list[0].data.campaignHistory=[{id:'wrong'}];assert.throws(()=>w(d));d.list[0].data.campaignHistory=[{id:'offline-'+p.id},{id:'offline-'+p.id}];assert.throws(()=>w(d));});
test('completed checkpoint cannot regress to pre-battle',()=>{const p=pkg(),a=offline.createStore(storage(),'alice');a.save(p);const w=a.writer(p),d=db(p);d.list[0].data.campaignHistory=[{id:'offline-'+p.id}];w(d);assert.throws(()=>w(db(p)));assert.equal(a.draft(p).db.list[0].data.campaignHistory.length,1);});
test('failed draft write leaves prior checkpoint untouched',()=>{const p=pkg(),m=storage(),a=offline.createStore(m,'alice');a.save(p);const w=a.writer(p),d=db(p);w(d);m.setItem=()=>{throw Error('quota')};d.list[0].data.sc=[1,2];assert.throws(()=>w(d));assert.equal(a.draft(p).db.list[0].data.sc,undefined);});

test('offline narrative snapshot preserved without server changes',()=>{const p={...pkg(),regulation:{id:'c'.repeat(32),seq:2,narrativeRules:'Prima riga\nSeconda riga'}},m=storage(),a=offline.createStore(m,'alice');a.save(p);assert.deepEqual(offline.createStore(m,'alice').get(p).regulation,p.regulation);assert.throws(()=>a.save({...p,regulation:{...p.regulation,seq:3}}));assert.deepEqual(a.get(p).regulation,p.regulation);});
test('legacy offline package remains readable and is not overwritten by later snapshot',()=>{const p=pkg(),a=offline.createStore(storage(),'alice');a.save(p);assert.equal(a.get(p).regulation,undefined);assert.throws(()=>a.save({...p,regulation:{id:'c'.repeat(32),seq:1,narrativeRules:''}}));assert.equal(a.get(p).regulation,undefined);});
test('offline snapshot rejects invalid identifiers, fields, size and revisions',()=>{const a=offline.createStore(storage(),'alice'),r={id:'c'.repeat(32),seq:1,narrativeRules:'Regola A'};for(const x of [{...r,id:'bad'},{...r,seq:0},{...r,seq:1001},{...r,narrativeRules:'x'.repeat(4001)},{...r,narrativeRules:42},{...r,uid:'private'},null])assert.throws(()=>a.save({...pkg(),regulation:x}));assert.equal(a.list().rows.length,0);});

test('assigned offline package snapshot persists and is immutable',()=>{
 const p={...pkg(),scenarioIndex:1,scenarioName:'Chance Encounter'},a=offline.createStore(storage(),'alice');
 a.save(p);assert.equal(a.get(p).scenarioIndex,1);assert.equal(a.get(p).scenarioName,p.scenarioName);
 assert.throws(()=>a.save({...p,scenarioIndex:2,scenarioName:'Show of Strength'}));
 assert.equal(a.get(p).scenarioName,p.scenarioName);
});
test('offline assigned package rejects incomplete or malformed assignment',()=>{
 const a=offline.createStore(storage(),'alice');
 for(const patch of [{scenarioIndex:1},{scenarioName:'Test'},{scenarioIndex:19,scenarioName:'Test'},{scenarioIndex:1,scenarioName:''}])assert.throws(()=>a.save({...pkg(),...patch}));
});
test('assigned local checkpoint refuses wrong scenario and custom substitution',()=>{
 const p={...pkg(),scenarioIndex:1,scenarioName:'Chance Encounter'},a=offline.createStore(storage(),'alice');a.save(p);
 const d=db(p),w=a.writer(p);w(d);
 d.list[0].data.adv={scenarioChosen:true,scenario:'Show of Strength'};assert.throws(()=>w(d));
 d.list[0].data.adv.scenario=p.scenarioName;w(d);
 d.list[0].data.campaignHistory=[{id:'offline-'+p.id,scenario:'Senza scenario'}];assert.throws(()=>w(d));
 d.list[0].data.campaignHistory[0].scenario=p.scenarioName;d.list[0].data.campaignHistory[0].customScenario={};assert.throws(()=>w(d));
 delete d.list[0].data.campaignHistory[0].customScenario;w(d);
 assert.equal(a.draft(p).db.list[0].data.campaignHistory[0].scenario,p.scenarioName);
});
test('standard scenario names have consistent indices in catalogue, invitation and engine',async()=>{
 const fs=require('node:fs'),path=require('node:path');
 const {STANDARD_SCENARIOS}=await import('../src/campaign-scenarios.mjs');
 const ui=fs.readFileSync(path.join(__dirname,'../www/js/campaign-cloud-ui.js'),'utf8');
 const engine=fs.readFileSync(path.join(__dirname,'../www/js/post-battle.js'),'utf8');
 const existing=engine.match(/var SCENARIOS=(\[[\s\S]*?\]);/)[1];
 assert.deepEqual(STANDARD_SCENARIOS,[...existing.matchAll(/'([^']+)'/g)].map(m=>m[1]));
 assert.deepEqual(STANDARD_SCENARIOS,JSON.parse(ui.match(/const standardNames=Object.freeze\((\[[^\n]+?\])\);/)[1]));
});
test('custom package version 2 recovers exact definition and rejects changed role',()=>{
 const C=require('../www/js/custom-scenarios.js'),definition=C.normalize({format:'bc-custom-scenario',version:1,id:'sample',name:'Custom',description:'',ending:{type:'quarter'},criteria:[{label:'Goal',side:'attacker',type:'fixed',points:4}],rules:''});
 const p={...pkg(),rulesVersion:2,customScenarioSlot:'s1',customScenarioPayload:JSON.stringify(definition)},a=offline.createStore(storage(),'alice');
 assert.deepEqual(a.save(p).customScenarioPayload,p.customScenarioPayload);
 const d=db(p);d.list[0].data.campaignHistory=[{id:'offline-'+p.id,scenario:'Custom',customScenario:{definition,role:'defender'}}];
 assert.throws(()=>a.writer(p)(d));
 d.list[0].data.campaignHistory[0].customScenario.role='attacker';a.writer(p)(d);
 assert.equal(a.draft(p).db.list[0].data.campaignHistory[0].customScenario.role,'attacker');
});
