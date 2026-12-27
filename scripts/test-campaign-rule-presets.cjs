'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../www/js/campaign-rule-presets.js');
const R=require('../www/js/campaign-ranking.js');
const settings={table:{scale:5,majorThreshold:4,points:{majorLoss:0,loss:1,draw:2,win:3,majorWin:4}},ordering:{method:'best',bestN:3,minPlayed:1,tieBreakers:['wins','difference'],replacement:'retain'},honorRoll:true};
const sample=()=>P.create('Torneo',settings);
const mem=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
test('canonical settings match existing ranking engine',()=>assert.deepEqual(sample().settings,R.normalizeSettings(settings)));
test('JSON roundtrip contains only format name and settings',()=>{const p=sample();assert.deepEqual(P.parse(P.serialize(p)),p);assert.deepEqual(Object.keys(p),['format','version','name','settings']);});
test('three results normalize inactive fields',()=>{const p=P.create('Tre',{...settings,table:{scale:3,points:{loss:-1,draw:0,win:1}},ordering:{...settings.ordering,method:'total'}});assert.equal(p.settings.majorLoss,-1);assert.equal(p.settings.threshold,1);assert.equal(p.settings.bestN,1);assert.deepEqual(P.parse(P.serialize(p)),p);});
test('reject invalid format or future schema',()=>{for(const p of [{...sample(),format:'other'},{...sample(),version:2}])assert.throws(()=>P.parse(JSON.stringify(p)));});
test('reject unknown or private fields',()=>{for(const p of [{...sample(),uid:'u'},{...sample(),campaignId:'c'},{...sample(),settings:{...sample().settings,email:'a'}},{...sample(),settings:{...sample().settings,code:'alert(1)'}}])assert.throws(()=>P.normalize(p));});
test('reject prototype pollution keys',()=>assert.throws(()=>P.parse(P.serialize(sample()).replace('"name":','"__proto__":{},"name":'))));
test('reject incomplete and nonnumeric settings',()=>{const p=sample();delete p.settings.loss;assert.throws(()=>P.normalize(p));assert.throws(()=>P.normalize({...sample(),settings:{...sample().settings,win:'3'}}));});
test('reject noncanonical and invalid ties',()=>{for(const settings of [{...sample().settings,tie2:'wins'},{...sample().settings,tie1:'none',tie2:'wins'},{...sample().settings,scale:3},{...sample().settings,honorRoll:'true'}])assert.throws(()=>P.normalize({...sample(),settings}));});
test('reject invalid names and oversized or invalid JSON',()=>{for(const name of ['', 'x'.repeat(81), '<script>', 'x\ny'])assert.throws(()=>P.create(name,settings));for(const raw of ['not json',' '.repeat(P.MAX_BYTES+1)])assert.throws(()=>P.parse(raw));});
test('local archives isolated by account and reload',()=>{const m=mem();P.archive(m,'A').save(sample());assert.deepEqual(P.archive(m,'A').list(),[sample()]);assert.deepEqual(P.archive(m,'B').list(),[]);});
test('duplicates cannot overwrite existing data',()=>{const a=P.archive(mem(),'A');a.save(sample());assert.throws(()=>a.save(P.create('torneo',{...settings,honorRoll:false})));assert.deepEqual(a.list(),[sample()]);});
test('delete only selected model',()=>{const a=P.archive(mem(),'A');a.save(sample());a.save(P.create('Altro',settings));a.remove('Torneo');assert.deepEqual(a.list().map(p=>p.name),['Altro']);assert.throws(()=>a.remove('Torneo'));});
test('corrupt local archive is not replaced',()=>{const m=mem();m.setItem('bc.campaign.ranking.presets.v1.A','bad');const a=P.archive(m,'A');assert.throws(()=>a.save(sample()));assert.equal(m.getItem('bc.campaign.ranking.presets.v1.A'),'bad');});
test('archive capacity bounded without loss',()=>{const a=P.archive(mem(),'A');for(let i=0;i<40;i++)a.save(P.create('Modello '+i,settings));assert.throws(()=>a.save(sample()));assert.equal(a.list().length,40);});

test('complete regulation JSON includes canonical written rules',()=>{const p=P.create('Completo',settings,'  Prima\r\nSeconda  ');assert.equal(p.narrativeRules,'Prima\nSeconda');assert.deepEqual(P.parse(P.serialize(p)),p);assert.deepEqual(Object.keys(p),['format','version','name','settings','narrativeRules']);});
test('explicit empty narrative differs from legacy ranking-only model',()=>{const p=P.create('Completo',settings,'');assert.equal(p.narrativeRules,'');assert(!Object.hasOwn(sample(),'narrativeRules'));assert.notEqual(p.format,sample().format);});
test('complete imports reject malformed narrative and unknown metadata',()=>{const p=P.create('Completo',settings,'test');for(const v of [{...p,narrativeRules:123},{...p,narrativeRules:' x '},{...p,narrativeRules:'x'.repeat(4001)},{...p,narrativeRules:'x\u0000'},{...p,uid:'private'}])assert.throws(()=>P.normalize(v));assert.throws(()=>P.normalize({...sample(),narrativeRules:'text'}));});
test('full archive coexists with existing local legacy files',()=>{const m=mem(),a=P.archive(m,'A');a.save(sample());a.save(P.create('Completo',settings,'<tag>\nTest'));assert.deepEqual(P.archive(m,'A').list().map(p=>p.name),['Torneo','Completo']);assert.equal(a.get('Completo').narrativeRules,'<tag>\nTest');assert.throws(()=>a.save(P.create('Torneo',settings,'different')));assert.equal(a.get('Torneo').format,sample().format);});
test('4000 escaped characters survive complete JSON roundtrip',()=>{const p=P.create('Completo',settings,'\\'.repeat(4000));assert.deepEqual(P.parse(P.serialize(p)),p);});

test('complete preset preserves optional standard scenario preferences; legacy presets remain valid',()=>{
 const pref={mode:'random-unique',mask:65},p=P.create('Con scenari',settings,'Test',pref);
 assert.deepEqual(P.parse(P.serialize(p)),p);
 assert.deepEqual(p.scenarioPreference,pref);
 assert(!Object.hasOwn(P.create('Solo classifica',settings,undefined,pref),'scenarioPreference'));
 assert(!Object.hasOwn(P.create('Vecchio completo',settings,'Test'),'scenarioPreference'));
 assert.throws(()=>P.normalize({...p,scenarioPreference:{mode:'random',mask:0}}));
 assert.throws(()=>P.normalize({...sample(),scenarioPreference:pref}));
});
