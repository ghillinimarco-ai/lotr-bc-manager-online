const test=require('node:test'),assert=require('node:assert/strict');
const company=require('../www/js/campaign-company.js');
const uid='testPlayer',A='a'.repeat(32),B='b'.repeat(32);
const cfg={projectId:'lotr-bc-campaign-test',databaseURL:'https://lotr-bc-campaign-test-default-rtdb.europe-west1.firebasedatabase.app',authDomain:'lotr-bc-campaign-test.firebaseapp.com'};
const clone=company.clone;
const mock=({allowDirect=false,failWrite=false}={})=>{
 let n=0,sendCount=0;const items=new Map(),reports=[];
 const cloud={async create(settings){const id=[A,B][n++];assert(settings.name.startsWith('TEST C2'));items.set(id,{status:'preparation',audit:{}});return id;},
 async submitCompany(id,army,summary){Object.assign(items.get(id),{raw:JSON.stringify(army),record:{state:'approved',revision:1,origin:'existing',reason:'',summary:clone(summary)}});},
 async changeStatus(id,status){items.get(id).status=status;}};
 const rest=async(path,method='GET',body)=>{const [,id,...parts]=path.split('/'),x=items.get(id);assert(x);if(method==='PATCH'){assert.equal(id,A);assert.equal(Object.keys(body).length,3);return {status:allowDirect?200:401};}
 const key=parts.join('/');return {status:200,value:key==='rosters/'+uid?x.raw:key==='companies/'+uid?clone(x.record):key==='meta/status'?x.status:x.audit[parts.at(-1)]};};
 const send=async({campaignId,revision,operation})=>{
  sendCount++;assert.equal(campaignId,A);const x=items.get(A);
  if(failWrite)return {status:503};
  if(x.status==='suspended'||x.record.revision!==revision)return {status:409};
  if(operation.item==='__BC_INVALID_TEST__')return {status:422};
  const data=JSON.parse(x.raw),slot=operation.slot;data.data.h[0].g[slot][0]=operation.item;data.data[operation.currency]--;
  x.raw=JSON.stringify(data);x.record.revision++;x.record.summary.rating=102;x.audit[x.record.revision]=1234;
  return {status:200,value:{changed:true,revision:x.record.revision,rating:102,payment:{currency:operation.currency,cost:1}}};
 };
 return {args:{cloud,uid,rest,send,identityValid:()=>true,report:e=>reports.push(e)},items,reports,get count(){return sendCount;}};
};
test('live diagnostic restricted to exact candidate config and origin',async()=>{const p=await import('../src/campaign-gear-probe.mjs');assert.equal(p.gearProbeEnabled(cfg,p.GEAR_PROBE_ORIGIN),true);assert.equal(p.gearProbeEnabled(cfg,'https://other.invalid'),false);assert.equal(p.gearProbeEnabled({...cfg,projectId:'production'},p.GEAR_PROBE_ORIGIN),false);assert.equal(p.makeLiveGearProbe({config:cfg,origin:'https://other.invalid'}),null);});
test('synthetic diagnostic verifies writes, replay, audit, concurrency, isolation and archives only its own fixtures',async()=>{const p=await import('../src/campaign-gear-probe.mjs'),m=mock();const r=await p.runGearDiagnostic(m.args);assert.deepEqual(r,{ok:true,checks:16});assert.equal(m.items.get(A).status,'archived');assert.equal(m.items.get(B).status,'archived');assert.equal(JSON.parse(m.items.get(B).raw).data.oro,2);});
test('unexpected direct permission stops all worker operations',async()=>{const p=await import('../src/campaign-gear-probe.mjs'),m=mock({allowDirect:true});const r=await p.runGearDiagnostic(m.args);assert.equal(r.ok,false);assert.equal(m.count,0);assert.equal(m.items.get(A).status,'active');});
test('ambiguous worker response is never retried or archived',async()=>{const p=await import('../src/campaign-gear-probe.mjs'),m=mock({failWrite:true});const r=await p.runGearDiagnostic(m.args);assert.equal(r.ok,false);assert.equal(m.count,1);assert.equal(m.items.get(A).status,'active');});
