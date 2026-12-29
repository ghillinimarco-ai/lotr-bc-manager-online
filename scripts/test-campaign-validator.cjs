const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {build}=require('./build-campaign-validator.cjs');
const company=require('../www/js/campaign-company.js');
const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'bc-validator-'));
const compiled=path.join(cwd,'engine.mjs');fs.writeFileSync(compiled,build());
let api,engine,fire;
test.before(async()=>{[api,engine,fire]=await Promise.all([import('../workers/campaign-validator/handler.mjs'),import(pathToFileURL(compiled)),import('../workers/campaign-validator/firebase.mjs')]);});
test.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
const origin='https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site',cid='a'.repeat(32),uid='PLAYER_A',other='PLAYER_B';
const cp='campaignCloudV1/'+cid,rawPath=cp+'/rosters/'+uid,recordPath=cp+'/companies/'+uid;
const roster=()=>company.starter('Sentinelle','Minas_Tirith',true);
const cmd=(operation={},extra={})=>({campaignId:cid,revision:1,operation:{kind:'h',index:0,slot:'aw',position:0,expected:'',item:'Spear',currency:'oro',...operation},...extra});
const req=(value=cmd(),headers={},url='https://worker.example/v1/equipment')=>new Request(url,{method:'POST',headers:{Origin:origin,Authorization:'Bearer tok','Content-Type':'application/json',...headers},body:JSON.stringify(value)});
const fixture=()=>{
 const a=roster(),values=new Map([[rawPath,JSON.stringify(a)],[recordPath,{state:'approved',revision:1,origin:'existing',reason:'',summary:{name:a.name,faction:'Minas Tirith',rating:engine.rate(a.data),hasWanderer:false}}],[cp+'/meta/status','active'],[cp+'/members/'+uid,{state:'active',kind:'player'}],['campaignOfficialControlV1/'+cid+'/locks/'+uid,null],[cp+'/rosters/'+other,JSON.stringify(roster())]]);
 const calls=[];
 const clone=v=>v==null?v:JSON.parse(JSON.stringify(v));
 const db={read:async(p,t)=>{assert.equal(t,'tok');calls.push(['read',p]);return clone(values.get(p)??null);},commit:async(p,updates)=>{calls.push(['commit',p,updates]);assert.equal(p,cp);for(const [k,v] of Object.entries(updates))values.set(p+'/'+k,clone(v));}};
 const identity={verify:async t=>{if(t!=='tok')throw new api.HttpError(401,'AUTH','Accedi di nuovo.');return {uid};}};
 return {values,calls,db,identity,handler:api.createHandler({db,identity,engine,origin})};
};
test('static engine matches original price and rating, no browser objects needed',()=>{
 const a=roster().data,r=engine.apply(a,cmd().operation);
 assert.equal(engine.rate(a),101);assert.equal(r.rating,102);assert.equal(r.data.oro,1);assert.equal(a.oro,2);
});
test('successful purchase writes only roster, rating/revision and audit in one commit',async()=>{
 const f=fixture(),oldOther=f.values.get(cp+'/rosters/'+other),old=JSON.parse(f.values.get(rawPath));
 const r=await f.handler(req());assert.equal(r.status,200);assert.deepEqual(await r.json(),{changed:true,revision:2,rating:102,payment:{currency:'oro',cost:1}});
 const commits=f.calls.filter(c=>c[0]==='commit');assert.equal(commits.length,1);
 assert.deepEqual(Object.keys(commits[0][2]).sort(),['companies/'+uid,'meta/gear/'+uid+'/2','rosters/'+uid]);
 const next=JSON.parse(f.values.get(rawPath));old.data.h[0].g.aw[0]='Spear';old.data.oro--;
 assert.deepEqual(next,old);assert.equal(f.values.get(cp+'/rosters/'+other),oldOther);
});
test('rejects caller-supplied UID, price, rating, roster and incorrect path',async()=>{
 const f=fixture();
 for(const x of [cmd({}, {uid:other}),cmd({cost:0}),cmd({}, {rating:1}),cmd({}, {roster:{}}),cmd({}, {campaignId:'../other'}),cmd({index:200}),cmd({slot:'xp'}),cmd({position:8})])
  assert.equal((await f.handler(req(x))).status,400);
 assert.equal((await f.handler(req(cmd(),{},'https://worker.example/admin'))).status,404);
 assert.equal(f.calls.length,0);
});
test('bad origin, credentials, content type, huge request and malformed JSON denied',async()=>{
 const f=fixture();
 for(const [request,status] of [[req(cmd(),{Origin:'https://evil.example'}),403],[req(cmd(),{Authorization:'Bearer bad'}),401],[req(cmd(),{Authorization:''}),401],[req(cmd(),{'Content-Type':'text/plain'}),400],[req(cmd({item:'X'.repeat(5000)})),400],[new Request('https://worker.example/v1/equipment',{method:'POST',headers:{Authorization:'Bearer tok','Content-Type':'application/json'},body:'{'}),400]])
  assert.equal((await f.handler(request)).status,status);
 assert.equal(f.calls.length,0);
});
test('preflight permits only exact candidate origin, no credentials or write',async()=>{
 const f=fixture();
 const r=await f.handler(new Request('https://worker.example/v1/equipment',{method:'OPTIONS',headers:{Origin:origin}}));
 assert.equal(r.status,204);assert.equal(r.headers.get('Access-Control-Allow-Origin'),origin);assert.equal(r.headers.get('Access-Control-Allow-Credentials'),null);assert.equal(f.calls.length,0);
});
test('rejects stale/repeated revisions without a second debit',async()=>{
 const f=fixture();assert.equal((await f.handler(req())).status,200);
 assert.equal((await f.handler(req())).status,409);
 assert.equal(JSON.parse(f.values.get(rawPath)).data.oro,1);
 assert.equal(f.calls.filter(c=>c[0]==='commit').length,1);
});
test('rejects lock, withdrawn member, observer, suspended or archived campaign',async()=>{
 for(const [p,v] of [['campaignOfficialControlV1/'+cid+'/locks/'+uid,'reserved'],[cp+'/members/'+uid,{state:'withdrawn',kind:'player'}],[cp+'/members/'+uid,{state:'active',kind:'observer'}],[cp+'/meta/status','suspended'],[cp+'/meta/status','archived']]){
  const f=fixture();f.values.set(p,v);assert.equal((await f.handler(req())).status,409);assert.equal(f.calls.filter(c=>c[0]==='commit').length,0);
 }
});
test('detects changed revision during parallel reads; malformed snapshots not overwritten',async()=>{
 const f=fixture(),read=f.db.read;
 f.db.read=async(p,t)=>{const v=await read(p,t);if(p===rawPath)f.values.get(recordPath).revision=2;return v;};
 assert.equal((await f.handler(req())).status,409);
 const b=fixture();b.values.set(rawPath,'{}');assert.equal((await b.handler(req())).status,409);
 assert.equal(b.calls.filter(c=>c[0]==='commit').length,0);
});
test('invalid equipment, insufficient funds, no-op and failed write do not falsely succeed',async()=>{
 const f=fixture();assert.equal((await f.handler(req(cmd({item:'Shield'})))).status,422);
 assert.equal((await f.handler(req(cmd({item:'',currency:'none'})))).status,200);
 assert.equal(f.calls.filter(c=>c[0]==='commit').length,0);
 f.db.commit=async()=>{throw Error('network');};const r=await f.handler(req());assert.equal(r.status,503);assert.equal((await r.json()).code,'VERIFY');
});
test('Firebase adapter validates project/identity and never uses service credential for reads',async()=>{
 const now=Math.floor(Date.now()/1000),tokenFor=(sub,aud=fire.TEST_PROJECT)=>'x.'+Buffer.from(JSON.stringify({sub,aud,iss:'https://securetoken.google.com/'+aud,exp:now+3600,iat:now,auth_time:now,firebase:{sign_in_provider:'password'}})).toString('base64url')+'.x';
 const token=tokenFor(uid),tech=tokenFor('TECH'),calls=[];
 const response=v=>new Response(JSON.stringify(v),{status:200,headers:{'Content-Type':'application/json'}});
 const fetcher=async(url,opt)=>{calls.push([url,opt]);if(url.includes('accounts:lookup'))return response({users:[{localId:uid,emailVerified:true,validSince:now}]});if(url.includes('accounts:signInWithPassword'))return response({localId:'TECH',idToken:tech});return response(null);};
 const a=fire.firebaseAdapter({FIREBASE_API_KEY:'fake',GEAR_SERVICE_UID:'TECH',GEAR_SERVICE_EMAIL:'tech@example.invalid',GEAR_SERVICE_PASSWORD:'fake'},{fetcher});
 assert.deepEqual(await a.identity.verify(token),{uid});
 await assert.rejects(a.identity.verify(tokenFor(uid,'lotr-bc-manager-online')),e=>e.status===401);
 await a.db.read(rawPath,token);await a.db.commit(cp,{x:1});
 assert.ok(calls.some(([u,o])=>u.startsWith(fire.TEST_DB)&&u.includes('auth='+encodeURIComponent(token))&&o.method==='GET'));
 assert.ok(calls.some(([u,o])=>u.startsWith(fire.TEST_DB)&&u.includes('auth='+encodeURIComponent(tech))&&o.method==='PATCH'));
 assert.ok(!calls.some(([u])=>u.includes('lotr-bc-manager-online-default-rtdb')));
});

const freeWargear=[
 ['Pavise','City_of_Umbar','Black Númenórean',['Heavy Armour','1H Weapon','Shield'],25,26],
 ['Elven Cloak','Halls_of_Thranduil','Mirkwood Cavalry',['Heavy Armour','1H Weapon','Horse'],31,32],
 ['Twin Blades','Harad','Watcher of Kârna',['Light Armour','1H Weapon'],24,25]
];

for(const [item,bc,model,bw,before,after] of freeWargear)test('Worker persists free '+item+' via canonical revision with no resource deduction',async()=>{
 const f=fixture(),a=roster();a.data.bc=bc;a.data.h=[a.data.h[0]];a.data.t=[];a.data.h[0].model=model;a.data.h[0].g.bw=bw.slice();a.data.oro=a.data.infl=0;
 const record=f.values.get(recordPath);record.summary.rating=before;f.values.set(rawPath,JSON.stringify(a));
 assert.equal(engine.rate(a.data),before);
 const op=cmd({item,currency:'none'});
 const q=engine.quote(a.data,op.operation);assert.deepEqual(q.choices,[{currency:'none',cost:0}]);
 assert.equal((await f.handler(req(cmd({item,currency:'oro'})))).status,422);
 const r=await f.handler(req(op));assert.equal(r.status,200);assert.deepEqual(await r.json(),{changed:true,revision:2,rating:after,payment:{currency:'none',cost:0}});
 const updated=JSON.parse(f.values.get(rawPath));a.data.h[0].g.aw[0]=item;assert.deepEqual(updated,a);
 assert.equal(f.calls.filter(c=>c[0]==='commit').length,1);assert.equal((await f.handler(req(op))).status,409);
});
