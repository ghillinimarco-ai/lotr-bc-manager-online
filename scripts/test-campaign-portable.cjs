const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const C=require('../www/js/campaign-company.js');
const battle=(id)=>({id,date:'2026-12-29T10:00:00.000Z',scenario:'Example',duration:0,rating:101,score:[1,0],result:'w',influence:1,xp:2,units:[]});
const event=(id)=>({id,date:'2026-12-29T10:00:00.000Z',type:'recruit',detail:'Recruit',rating:101,units:[]});
const army=()=>{const a=C.starter('Portable','Minas_Tirith',true);a.data.campaignHistory=[battle('first')];a.data.campaignEvents=[event('event1')];return a;};
const file=a=>JSON.stringify({app:'lotr-bc-roster',version:1,armies:[a]});
test('portable file has original format, history, progression and no private data',()=>{
 const a=army();a.data.notes='private';a.data.owner='hidden';a.data.h[0].img='data:image/png;base64,abc';
 const before=JSON.stringify(a),p=C.portable(C.snapshot(a),3);
 assert.equal(p.app,'lotr-bc-roster');assert.equal(p.version,1);assert.equal(p.dataVersion,3);
 assert.deepEqual(p.armies[0].data.campaignHistory,a.data.campaignHistory);
 assert.equal(p.armies[0].data.h[0].xp,a.data.h[0].xp);assert.equal(p.armies[0].data.infl,a.data.infl);
 assert.equal(p.armies[0].data.notes,undefined);assert.equal(p.armies[0].data.owner,undefined);assert.equal(p.armies[0].data.h[0].img,undefined);
 assert.equal(JSON.stringify(a),before);
});
test('explicit transfer isolates previous history and survives repeated exports',()=>{
 const a=army(),parsed=C.parsePortable(file(a)),snap=C.snapshot(parsed),data=C.transferData(snap);
 assert.equal(data.campaignHistory,undefined);assert.equal(data.campaignEvents,undefined);
 assert.deepEqual(data.previousCampaignRecords.battles,a.data.campaignHistory);
 assert.deepEqual(data.previousCampaignRecords.events,a.data.campaignEvents);
 const destination=C.snapshot({name:a.name,data:{...data,campaignHistory:[battle('second')],campaignEvents:[event('event2')]}});
 const exported=C.portable(destination,1),reimport=C.parsePortable(JSON.stringify(exported));
 assert.deepEqual(reimport.data.campaignHistory.map(x=>x.id),['second','first']);assert.deepEqual(reimport.data.campaignEvents.map(x=>x.id),['event2','event1']);
 assert.equal(reimport.data.previousCampaignRecords,undefined);assert.equal(snap.data.previousCampaignRecords,undefined);
 assert.deepEqual(C.transferData(C.snapshot(reimport)).previousCampaignRecords.battles,reimport.data.campaignHistory);
});
test('campaign archive, multiple rosters, unsupported versions and malformed files rejected',()=>{
 for(const bad of ['{',JSON.stringify({format:'bc-campaign-archive',version:1}),JSON.stringify({app:'lotr-bc-roster',version:2,armies:[army()]}),JSON.stringify({app:'lotr-bc-roster',version:1,armies:[army(),army()]}),' '.repeat(4*C.MAX_BYTES+1)])assert.throws(()=>C.parsePortable(bad));
});
test('unsafe structure, active battles and invalid history rejected',()=>{
 const active=army();active.data.adv={};assert.throws(()=>C.parsePortable(file(active)));
 const bad=army();bad.data.campaignHistory={};assert.throws(()=>C.parsePortable(file(bad)));
 assert.throws(()=>C.parsePortable(file(army()).replace('"name":"Portable"','"__proto__":{},"name":"Portable"')));
 const dup=army();dup.data.previousCampaignRecords={battles:[{...battle('first'),rating:900}],events:[]};assert.throws(()=>C.parsePortable(file(dup)),/duplicato/);
});
test('detached rating uses detached army context for promotion mounts without rewriting personal state',()=>{
 const code=fs.readFileSync('www/js/rating.js','utf8'),personal={bc:'personal'},detached={bc:'campaign'};
 const ctx={S:personal,D:{wg:{base:{Horse:1},heroLo:{Horse:7},heroHi:{Horse:7}},eq:{heroLo:{},heroHi:{},troop:{}},profiles:{X:[6,4,3,3,3,1,1,7,5,10]}},window:{BCLegality:{isPromotionMount:(a)=>a===detached},BCAdvancementData:{ratingThresholds:{}}},detached};
 vm.createContext(ctx);vm.runInContext(code,ctx);
 const u={model:'X',g:{bw:[],aw:['Horse'],eq:[],sp:[],mn:[],cu:[]},mod:Array(9).fill(0),mfw:[0,0,0]};
 ctx.u=u;
 assert.equal(vm.runInContext('hero(u,detached).c.rating',ctx),11);
 assert.equal(vm.runInContext('hero(u).c.rating',ctx),17);
 assert.equal(vm.runInContext('troop(u,detached).c.rating',ctx),11);
 assert.equal(ctx.S,personal);
});
