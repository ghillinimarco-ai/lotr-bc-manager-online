const test=require('node:test'),assert=require('node:assert/strict');
const F=require('../tests/campaign/narrative-fixtures.js');
const {execFileSync}=require('node:child_process');
const origin='https://test.invalid';
const settings={limit:20,founderPlayer:false,spectators:false,lateJoin:false,companyApproval:false,companies:'both',replacementAllowed:true};
const now=1800000000000;
const command=[0,1,2].map((index,i)=>({index,path:['Combat','Channeling','March'][i],name:'Eroe '+i}));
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
 const a=await call('player',{action:'stageNew',id,revision:3,name:'Test',faction:'Minas_Tirith',command});assert.equal(a.status,200);assert.equal(a.result.status,'approved');assert.equal(a.result.side,'good');
 const roster=await call('player',{action:'ownRoster',id});assert.equal(roster.result.roster.data.oro,4);
 assert.equal((await call('owner',{action:'ownRoster',id})).status,409);
 assert.equal((await call('player',{action:'stageNew',id,revision:4,name:'Cambio',faction:'Mordor',command})).status,409);
 assert.equal((await call('player',{action:'stageNew',id,revision:3,name:'Replay',faction:'Minas_Tirith',command})).status,409);
});
test('manual approval, distinct role, pending visibility and revocation',async()=>{
 const {call,id,invite}=await setup({companyApproval:true});
 const a=await call('player',{action:'stageNew',id,revision:3,name:'Test',faction:'Mordor',command});assert.equal(a.result.status,'pending');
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
 assert.equal((await call('player',{action:'stageNew',id,revision:3,name:'Test',faction:'Minas_Tirith',command,oro:900})).status,400);
 assert.equal((await call('player',{action:'stageExisting',id,revision:3,army:{}})).status,400);
 assert.equal((await call('player',{action:'read',id},{headers:{Origin:'https://foreign.invalid'}})).status,404);
 closed.add('player');assert.equal((await call('player',{action:'read',id})).status,403);
 assert.equal((await handle(new Request('https://worker.invalid/v2/narrative',{method:'OPTIONS',headers:{Origin:origin}}))).status,204);
});

test('foundation uses three distinct eligible troops and real paths in every faction',async()=>{
 const {foundationOptions,foundedStarter,validateFounded}=await import('../src/campaign-story-starters.mjs');
 const {default:sides}=await import('../src/campaign-story-sides.mjs');
 for(const f of Object.keys(sides)){
  const opts=foundationOptions(f),choices=opts.troops.filter(u=>u.eligible).slice(0,3).map((u,i)=>({...command[i],index:u.index}));
  const r=foundedStarter('Prova',f,choices);
  assert.equal(r.data.t.length+3,opts.troops.length);assert.deepEqual(r.data.h.map(u=>u.rank),['Leader','Sargente','Sargente']);
  assert.ok(r.data.h.every(u=>JSON.stringify(u.mfw)==='[1,1,1]'&&u.advPending===0&&u.xp===''));
  assert.ok(r.data.h[1].g.ha.includes('Heroic Channeling'));assert.ok(r.data.h[1].g.spl.some(x=>x.startsWith('Wither (')));
  assert.equal(validateFounded({origin:'new',roster:r},choices),true);r.data.h[0].mfw[0]=10;assert.equal(validateFounded({origin:'new',roster:r},choices),false);
 }
 const dup=[...command.slice(0,2),command[0]];
 assert.throws(()=>foundedStarter('Test','Minas_Tirith',dup));assert.throws(()=>foundedStarter('Test','Minas_Tirith',[{...command[0],path:'Fake'},...command.slice(1)]));
 assert.throws(()=>foundedStarter('Test','Minas_Tirith',[{...command[0],xp:50},...command.slice(1)]));
});
test('portable import keeps resources and separate historical records, requires independent review',async()=>{
 const {foundedStarter}=await import('../src/campaign-story-starters.mjs');
 const {call,id}=await setup({companyApproval:true});
 const army=foundedStarter('Veterani','Minas_Tirith',command);army.data.infl=7;army.data.h[0].xp=5;army.data.campaignHistory=[{id:'prior-1',date:'2026-12-29T12:00:00Z',scenario:'Chance Encounter',duration:1000,rating:45,score:[3,1],result:'w',influence:2,xp:5,units:[]}];
 const file={app:'lotr-bc-roster',version:1,armies:[army]};
 const a=await call('player',{action:'stageExisting',id,revision:3,file});assert.equal(a.status,200,JSON.stringify(a));assert.equal(a.result.status,'pending');
 const p=await call('owner',{action:'pendingRoster',id,snapshotId:a.result.snapshotId});assert.equal(p.result.roster.data.infl,7);assert.equal(p.result.roster.data.previousCampaignRecords.battles[0].id,'prior-1');
 assert.equal(p.result.roster.data.campaignHistory,undefined);
 assert.equal((await call('player',{action:'ownRoster',id})).status,409);
 const review={action:'review',id,revision:4,snapshotId:a.result.snapshotId,decision:'approved',reason:''};
 assert.equal((await call('player',review)).status,409);assert.equal((await call('owner',review)).status,200);
 const r=await call('player',{action:'ownRoster',id});assert.equal(r.result.roster.data.h[0].xp,5);
 assert.equal(army.data.campaignHistory.length,1);
});
test('portable imports with forged or unsupported fields and automatic approval rejected',async()=>{
 const {foundedStarter}=await import('../src/campaign-story-starters.mjs');
 const {call,id}=await setup({companyApproval:true});
 const valid=()=>({app:'lotr-bc-roster',version:1,armies:[foundedStarter('Test','Minas_Tirith',command)]});
 for(const mutate of [f=>f.armies[0].data.t[0].model='Nazgûl',f=>f.armies[0].data.h[0].g.bw.push('Unknown'),f=>f.armies[0].data.h[0].mfw[0]=-1,f=>f.armies[0].data.h[0].advPending=1,f=>f.armies[0].data.t[0].g.tk.push('Kit'),f=>f.armies.push(f.armies[0]),f=>f.app='bc-campaign-archive']){
  const file=valid();mutate(file);assert.notEqual((await call('player',{action:'stageExisting',id,revision:3,file})).status,200);
 }
 const other=await setup();
 assert.equal((await other.call('player',{action:'stageExisting',id:other.id,revision:3,file:valid()})).status,409);
 assert.equal((await other.call('player',{action:'read',id:other.id})).result.revision,3);
});
test('server foundation matches the actual offline promotion engine for all faction presets',async()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
 const {foundationOptions,foundedStarter,starter}=await import('../src/campaign-story-starters.mjs');
 const {default:sides}=await import('../src/campaign-story-sides.mjs');
 const C=require('../www/js/campaign-company.js');
 const dir=path.join(__dirname,'../www/js');
 const read=n=>fs.readFileSync(path.join(dir,n+'.js'),'utf8');
 const errors=[],sandbox={S:{bc:'',h:[],t:[]},render(){},save(){return true},document:{addEventListener(){},querySelector(){return null}},console:{error(...a){errors.push(a.map(String).join(' '))}},setTimeout(){},setInterval(){},requestAnimationFrame(){},MutationObserver:class{observe(){}},addEventListener(){},BCRingInscription:{circle:()=>'<svg />',strip:()=>''},emp:x=>!x.model&&!x.name,OP:{},tab:'',scrollTo(){},toast(){}};
 sandbox.window=sandbox;const ctx=vm.createContext(sandbox);
 // Read the original newH/newT/HS/TS and promotion code, not a second test implementation.
 vm.runInContext(read('state-storage').split(/\r?\n/).slice(1,7).join('\n'),ctx);
 for(const n of ['database','advancement-promotions','company-init','advancement'])vm.runInContext(read(n),ctx,{filename:n,timeout:5000});
 // Company-init intercepts save for UI; the test's memory save always succeeds.
 sandbox.save=()=>true;
 assert.deepEqual(errors,[]);
 for(const faction of Object.keys(sides)){
  const opt=foundationOptions(faction);
  const c=opt.troops.filter(u=>u.eligible).slice(0,3).map((u,i)=>({...command[i],index:u.index}));
  const base=starter('Test',faction);
  const d=base.data;d.customCompanyDraft=true;
  sandbox.S=d;
  const originals=c.map(v=>d.t[v.index]);
  for(let i=0;i<3;i++){
   assert.equal(sandbox.BCAdvancement.promoteToHero(originals[i],c[i].path,false,i===0?'Leader':'Sargente'),true,faction);
   d.h[i].name=c[i].name;
  }
  delete d.customCompanyDraft;
  const snap=C.snapshot(base),candidate=foundedStarter('Test',faction,c);
  assert.deepEqual(JSON.parse(JSON.stringify(snap.data)),candidate.data,faction);
 }
});
