const test=require('node:test'),assert=require('node:assert/strict');
const company=require('../www/js/campaign-company.js');
const uid='player_A',cid='a'.repeat(32),origin='https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site',config={projectId:'lotr-bc-campaign-test',databaseURL:'https://lotr-bc-campaign-test-default-rtdb.europe-west1.firebasedatabase.app',authDomain:'lotr-bc-campaign-test.firebaseapp.com'};
const operation={kind:'h',index:0,slot:'aw',position:0,expected:'',item:'Spear',currency:'oro'};
const mock=({status=200,wrongRevision=false,readFail=false}={})=>{
 let calls=[];const a=company.starter('Sentinelle','Minas_Tirith',true);a.data.h[0].g.aw[0]='Spear';a.data.oro=1;
 const record={state:'approved',revision:2,summary:{name:a.name,rating:102}};
 const auth={currentUser:{uid,getIdToken:async()=> 'test-token'}};
 const fetcher=async(url,opts)=>{calls.push({url,opts});if(opts.method==='POST')return {status,json:async()=>({changed:true,revision:wrongRevision?3:2,rating:102,payment:{currency:'oro',cost:1}})};
 return {status:readFail?503:200,json:async()=>url.includes('/companies/')?record:url.includes('/rosters/')?JSON.stringify(a):12345};};
 return {calls,args:{config,origin,auth,uid,identityValid:()=>true,fetcher}};
};
test('client only on exact candidate origin/project and strict slot command',async()=>{const p=await import('../src/campaign-gear-client.mjs'),m=mock();assert.equal(p.makeGearClient({...m.args,origin:'https://else.invalid'}),null);assert.equal(p.makeGearClient({...m.args,config:{...config,projectId:'production'}}),null);assert.equal(p.validGearOperation({...operation,uid}),false);assert.equal(p.validGearOperation({...operation,expected:'Spear'}),false);assert.equal(p.validGearOperation(operation),true);});
test('one POST then freshly verified canonical roster and revision',async()=>{const p=await import('../src/campaign-gear-client.mjs'),m=mock(),r=await p.makeGearClient(m.args)(cid,1,operation);assert.deepEqual(JSON.parse(m.calls[0].opts.body),{campaignId:cid,revision:1,operation});assert.equal(m.calls[0].opts.headers.Authorization,'Bearer test-token');assert.equal(m.calls.filter(x=>x.opts.method==='POST').length,1);assert.equal(m.calls.length,5);assert.equal(r.copy.sourceRevision,2);assert.equal(r.copy.roster.data.oro,1);assert.equal(r.copy.roster.data.h[0].g.aw[0],'Spear');assert.equal(r.rating,102);assert(!JSON.stringify(r).includes('test-token'));});
test('conflict, refusal and ambiguous write do not retry',async()=>{const p=await import('../src/campaign-gear-client.mjs');for(const opts of [{status:409},{status:422},{status:503},{wrongRevision:true},{readFail:true}]){const m=mock(opts);await assert.rejects(p.makeGearClient(m.args)(cid,1,operation));assert.equal(m.calls.filter(x=>x.opts.method==='POST').length,1);}});
test('rejects invalid operation and revoked identity before transport',async()=>{const p=await import('../src/campaign-gear-client.mjs'),m=mock();await assert.rejects(p.makeGearClient(m.args)(cid,1,{...operation,price:0}));await assert.rejects(p.makeGearClient({...m.args,identityValid:()=>false})(cid,1,operation));assert.equal(m.calls.length,0);});
