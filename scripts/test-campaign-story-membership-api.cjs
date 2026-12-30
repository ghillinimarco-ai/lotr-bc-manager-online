const test=require('node:test'),assert=require('node:assert/strict');
const F=require('../tests/campaign/narrative-fixtures.js');
const {execFileSync}=require('node:child_process');
const origin='https://test.invalid';
const settings={limit:20,founderPlayer:false,spectators:false,lateJoin:false,companyApproval:false,companies:'both',replacementAllowed:true};
const now=1800000000000;
async function setup(extra={}){
 const {createMembershipHandler}=await import('../workers/campaign-story/membership-handler.mjs');
 const {StoryError}=await import('../workers/campaign-story/handler.mjs');
 const store=new Map(),closed=new Set();let serial=0;
 const db={get:async k=>store.get(k)||{raw:null,etag:'0'},put:async(k,raw,etag)=>{if((store.get(k)?.etag||'0')!==etag)throw new StoryError(409,'RELOAD','conflict');store.set(k,{raw,etag:String(++serial)})}};
 const identity={verify:async token=>{if(!['owner','player','other','admin'].includes(token))throw new StoryError(401,'AUTH','private');return {uid:token}},assertOpen:async uid=>{if(closed.has(uid))throw new StoryError(403,'ACCESS','private')}};
 const handle=createMembershipHandler({identity,db,origin,clock:()=>now});
 const call=async(token,body,over={})=>{const r=await handle(new Request('https://worker.invalid/v2/narrative',{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body),...over}));return {status:r.status,...await r.json()}};
 const create=await call('owner',{action:'create',requestId:'a'.repeat(32),settings:{...settings,...extra},project:F.sample()});assert.equal(create.status,200,JSON.stringify(create));
 const id=create.result.id;
 const invite=await call('owner',{action:'invite',id,revision:1,kind:'player',maxUses:2,hours:1});assert.equal(invite.status,200);
 const join=await call('player',{action:'join',code:invite.result.code});assert.equal(join.status,200);assert.equal(join.result.revision,3);
 return {call,id,store,closed,invite,join,handle};
}
test('starter catalogue regenerated from app and all factions have independent pristine copies',async()=>{
 execFileSync(process.execPath,[require('node:path').join(__dirname,'build-campaign-story-starters.cjs'),'--check']);
 const {starter,validateStarter}=await import('../src/campaign-story-starters.mjs');
 const {default:sides}=await import('../src/campaign-story-sides.mjs');
 const {default:catalogue}=await import('../src/campaign-story-starter-data.mjs');
 assert.deepEqual(Object.keys(catalogue).sort(),Object.keys(sides).sort());
 for(const faction of Object.keys(sides)){
  const s=starter('Test',faction);assert.equal(s.data.infl,0);assert.equal(s.data.oro,catalogue[faction].gold);assert.equal(s.data.h.length,3);assert.ok(s.data.t.length>0);
  assert.equal(validateStarter({origin:'new',roster:s}),true);assert.equal(validateStarter({origin:'existing',roster:s}),false);
  s.data.infl=100;assert.equal(validateStarter({origin:'new',roster:s}),false);assert.equal(starter('Test',faction).data.infl,0);
 }
});
test('authenticated invite, private list, fixed faction and server-generated roster',async()=>{
 const {call,id,store,invite}=await setup();
 assert.equal((await call('other',{action:'read',id})).status,409);
 assert.equal((await call('other',{action:'list',offset:0})).result.items.length,0);
 assert.equal((await call('player',{action:'list',offset:0})).result.items[0].id,id);
 assert.ok(!JSON.stringify([...store.values()]).includes(invite.result.code));
 const a=await call('player',{action:'stageNew',id,revision:3,name:'Test',faction:'Minas_Tirith'});assert.equal(a.status,200);assert.equal(a.result.status,'approved');assert.equal(a.result.side,'good');
 const roster=await call('player',{action:'ownRoster',id});assert.equal(roster.result.roster.data.oro,4);
 assert.equal((await call('owner',{action:'ownRoster',id})).status,409);
 assert.equal((await call('player',{action:'stageNew',id,revision:4,name:'Cambio',faction:'Mordor'})).status,409);
 assert.equal((await call('player',{action:'stageNew',id,revision:3,name:'Replay',faction:'Minas_Tirith'})).status,409);
});
test('manual approval, distinct role, pending visibility and revocation',async()=>{
 const {call,id,invite}=await setup({companyApproval:true});
 const a=await call('player',{action:'stageNew',id,revision:3,name:'Test',faction:'Mordor'});assert.equal(a.result.status,'pending');
 const snapshotId=a.result.snapshotId;
 assert.equal((await call('other',{action:'pendingRoster',id,snapshotId})).status,409);
 assert.equal((await call('owner',{action:'pendingRoster',id,snapshotId})).status,200);
 const review={action:'review',id,revision:4,snapshotId,decision:'approved',reason:''};
 assert.equal((await call('player',review)).status,409);assert.equal((await call('owner',review)).status,200);
 assert.equal((await call('player',{action:'setAdmin',id,revision:5,target:'player',enabled:true})).status,409);
 assert.equal((await call('owner',{action:'setAdmin',id,revision:5,target:'player',enabled:true})).status,200);
 assert.equal((await call('owner',{action:'setAdmin',id,revision:6,target:'player',enabled:false})).status,200);
 assert.equal((await call('owner',{action:'revokeInvite',id,revision:7,code:invite.result.code})).status,200);
 assert.equal((await call('other',{action:'join',code:invite.result.code})).status,409);
});
test('closed users, foreign origin, forged fields and import fail closed',async()=>{
 const {call,id,closed,handle}=await setup();
 assert.equal((await call('unknown',{action:'read',id})).status,401);
 assert.equal((await call('player',{action:'read',id,actor:'owner'})).status,400);
 assert.equal((await call('player',{action:'stageNew',id,revision:3,name:'Test',faction:'Minas_Tirith',oro:900})).status,400);
 assert.equal((await call('player',{action:'stageExisting',id,revision:3,army:{}})).status,400);
 assert.equal((await call('player',{action:'read',id},{headers:{Origin:'https://foreign.invalid'}})).status,404);
 closed.add('player');assert.equal((await call('player',{action:'read',id})).status,403);
 assert.equal((await handle(new Request('https://worker.invalid/v2/narrative',{method:'OPTIONS',headers:{Origin:origin}}))).status,204);
});
