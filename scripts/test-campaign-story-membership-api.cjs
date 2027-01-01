const test=require('node:test'),assert=require('node:assert/strict');
const F=require('../tests/campaign/narrative-fixtures.js');
const {execFileSync}=require('node:child_process');
const origin='https://test.invalid';
const settings={limit:20,founderPlayer:false,spectators:false,lateJoin:false,companyApproval:false,companies:'both',replacementAllowed:true};
const now=1800000000000;
const command=[0,1,2].map((index,i)=>({index,path:['Combat','Channeling','March'][i],name:'Eroe '+i}));
async function setup(extra={},activeEnabled=false,offlineBattleEnabled=false,onlineBattleEnabled=false,resolutionEnabled=false,progressionEnabled=false,project=F.sample()){
 const {createMembershipHandler}=await import('../workers/campaign-story/membership-handler.mjs');
 const {StoryError}=await import('../workers/campaign-story/handler.mjs');
 const store=new Map(),closed=new Set();let serial=0;
 const db={get:async k=>store.get(k)||{raw:null,etag:'0'},put:async(k,raw,etag)=>{if((store.get(k)?.etag||'0')!==etag)throw new StoryError(409,'RELOAD','conflict');store.set(k,{raw,etag:String(++serial)})}};
 const identity={verify:async token=>{if(!['owner','player','other','admin'].includes(token))throw new StoryError(401,'AUTH','private');return {uid:token}},assertOpen:async uid=>{if(closed.has(uid))throw new StoryError(403,'ACCESS','private')}};
 identity.readClosed=async uid=>closed.has(uid);
 const handle=createMembershipHandler({identity,db,origin,clock:()=>now,activeEnabled,offlineBattleEnabled,onlineBattleEnabled,resolutionEnabled,progressionEnabled});
 const call=async(token,body,over={})=>{const r=await handle(new Request('https://worker.invalid/v2/narrative',{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body),...over}));return {status:r.status,...await r.json()}};
 const create=await call('owner',{action:'create',requestId:'a'.repeat(32),settings:{...settings,...extra},project});assert.equal(create.status,200,JSON.stringify(create));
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
test('portable imports with forged or unsupported fields rejected; manual review even if auto setting off',async()=>{
 const {foundedStarter}=await import('../src/campaign-story-starters.mjs');
 const {call,id}=await setup({companyApproval:true});
 const valid=()=>({app:'lotr-bc-roster',version:1,armies:[foundedStarter('Test','Minas_Tirith',command)]});
 for(const mutate of [f=>f.armies[0].data.t[0].model='Nazgûl',f=>f.armies[0].data.h[0].g.bw.push('Unknown'),f=>f.armies[0].data.h[0].mfw[0]=-1,f=>f.armies[0].data.h[0].advPending=1,f=>f.armies[0].data.t[0].g.tk.push('Kit'),f=>f.armies.push(f.armies[0]),f=>f.app='bc-campaign-archive']){
  const file=valid();mutate(file);assert.notEqual((await call('player',{action:'stageExisting',id,revision:3,file})).status,200);
 }
 const other=await setup();
 const imported=await other.call('player',{action:'stageExisting',id:other.id,revision:3,file:valid()});assert.equal(imported.status,200);assert.equal(imported.result.status,'pending');
 assert.equal((await other.call('player',{action:'ownRoster',id:other.id})).status,409);
 assert.equal((await other.call('owner',{action:'review',id:other.id,revision:4,snapshotId:imported.result.snapshotId,decision:'approved',reason:''})).status,200);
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

test('withdrawal and expulsion revoke discovery, invitations, pending approval and roster access',async()=>{
 const {call,id,invite}=await setup({companyApproval:true});
 const x=await call('player',{action:'stageNew',id,revision:3,name:'Test',faction:'Minas_Tirith',command});assert.equal(x.result.status,'pending');
 const reject={action:'leave',id,revision:4,target:'owner',reason:'No'};
 assert.equal((await call('player',reject)).status,409);
 assert.equal((await call('owner',{action:'leave',id,revision:4,target:'player',reason:''})).status,409);
 const e=await call('owner',{action:'leave',id,revision:4,target:'player',reason:'Provvedimento'});assert.equal(e.status,200);
 assert.equal(e.result.members.find(x=>x.uid==='player').state,'expelled');assert.equal(e.result.proposals.length,0);assert.equal(e.result.audit.at(-1).snapshotId,x.result.snapshotId);
 assert.equal((await call('player',{action:'read',id})).status,409);assert.equal((await call('player',{action:'list',offset:0})).result.items.length,0);
 assert.equal((await call('player',{action:'join',code:invite.result.code})).status,409);
 assert.equal((await call('owner',{action:'review',id,revision:5,snapshotId:x.result.snapshotId,decision:'approved',reason:''})).status,409);
});
test('ownership transfer requires target acceptance, current revision and active admin; former organizer can leave',async()=>{
 const {call,id}=await setup();
 const offer={action:'offerOwnership',id,revision:3,target:'player',reason:'Passaggio'};
 assert.equal((await call('owner',offer)).status,409);
 assert.equal((await call('owner',{action:'setAdmin',id,revision:3,target:'player',enabled:true})).status,200);
 const o=await call('owner',{...offer,revision:4});assert.equal(o.status,200);assert.equal(o.result.isOwner,true);assert.deepEqual(o.result.ownershipOffer,{target:'player',expires:now+86400000});assert.equal((await call('player',{action:'read',id})).result.ownershipOffer.target,'player');
 assert.equal((await call('owner',{action:'acceptOwnership',id,revision:5})).status,409);
 assert.equal((await call('player',{action:'acceptOwnership',id,revision:4})).status,409);
 assert.equal((await call('owner',{action:'revokeOwnership',id,revision:5})).status,200);
 assert.equal((await call('player',{action:'acceptOwnership',id,revision:6})).status,409);
 assert.equal((await call('owner',{...offer,revision:6})).status,200);
 const a=await call('player',{action:'acceptOwnership',id,revision:7});assert.equal(a.status,200);assert.equal(a.result.isOwner,true);assert.equal(a.result.isPlayer,true);
 assert.equal((await call('owner',{action:'read',id})).result.isOwner,false);
 assert.equal((await call('owner',{action:'setAdmin',id,revision:8,target:'player',enabled:false})).status,409);
 const left=await call('owner',{action:'leave',id,revision:8,target:'owner',reason:''});assert.equal(left.result.left,true);
 assert.equal((await call('owner',{action:'read',id})).status,409);
});
test('account closure requires verified durable marker; recovery only active admin; closed accounts lose access',async()=>{
 const {call,id,closed,invite}=await setup();
 assert.equal((await call('player',{action:'recoverOwnership',id,revision:3,reason:'Recupero'})).status,409);
 const g=await call('owner',{action:'setAdmin',id,revision:3,target:'player',enabled:true});assert.equal(g.status,200);
 assert.equal((await call('player',{action:'recoverOwnership',id,revision:4,reason:'Recupero'})).status,409);
 assert.equal((await call('player',{action:'closedMember',id,revision:4,target:'owner'})).status,409);
 const other=await call('other',{action:'join',code:invite.result.code});assert.equal(other.status,200);
 assert.equal((await call('player',{action:'closedMember',id,revision:5,target:'other'})).status,409);
 closed.add('other');
 const removed=await call('player',{action:'closedMember',id,revision:5,target:'other'});assert.equal(removed.status,200);assert.equal(removed.result.members.find(x=>x.uid==='other').state,'closed');
 closed.add('owner');
 const recovered=await call('player',{action:'recoverOwnership',id,revision:6,reason:'Fondatore cancellato'});assert.equal(recovered.status,200);assert.equal(recovered.result.isOwner,true);assert.equal(recovered.result.members.find(x=>x.uid==='owner').state,'closed');
 assert.equal((await call('owner',{action:'read',id})).status,403);
 assert.equal((await call('player',{action:'recoverOwnership',id,revision:7,reason:'Replay'})).status,409);
});
test('closed applicant cannot be approved and pending record is preserved until admin reconciles',async()=>{
 const {call,id,closed}=await setup({companyApproval:true});
 const a=await call('player',{action:'stageNew',id,revision:3,name:'Test',faction:'Minas_Tirith',command});assert.equal(a.result.status,'pending');
 closed.add('player');
 assert.equal((await call('owner',{action:'review',id,revision:4,snapshotId:a.result.snapshotId,decision:'approved',reason:''})).status,409);
 const r=await call('owner',{action:'closedMember',id,revision:4,target:'player'});assert.equal(r.status,200);assert.equal(r.result.proposals.length,0);assert.equal(r.result.audit.at(-1).snapshotId,a.result.snapshotId);
});
test('point delegation only for new replacement; revocation, exact candidate and no imported approval bypass',async()=>{
 const {call,id,invite}=await setup();
 const first=await call('player',{action:'stageNew',id,revision:3,name:'First',faction:'Minas_Tirith',command});assert.equal(first.result.status,'approved');
 const j=await call('other',{action:'join',code:invite.result.code});assert.equal(j.status,200);
 const p=await call('player',{action:'stageNew',id,revision:5,name:'New replacement',faction:'Minas_Tirith',command});assert.equal(p.result.status,'pending');
 const snapshotId=p.result.snapshotId,g={action:'delegateReview',id,revision:6,snapshotId,target:'other'};
 assert.equal((await call('player',g)).status,409);
 const delegated=await call('owner',g);assert.equal(delegated.status,200);assert.deepEqual(delegated.result.delegations,[{snapshotId,target:'other'}]);
 const v=await call('other',{action:'read',id});assert.equal(v.result.role,'player');assert.equal(v.result.delegatedProposals[0].snapshotId,snapshotId);assert.ok(!('audit' in v.result));
 assert.equal((await call('other',{action:'pendingRoster',id,snapshotId})).status,200);
 const r=await call('owner',{action:'revokeReview',id,revision:7,snapshotId});assert.equal(r.status,200);assert.deepEqual(r.result.delegations,[]);
 assert.equal((await call('other',{action:'pendingRoster',id,snapshotId})).status,409);
 assert.equal((await call('other',{action:'review',id,revision:8,snapshotId,decision:'approved',reason:''})).status,409);
 assert.equal((await call('owner',{...g,revision:8})).status,200);
 assert.equal((await call('other',{action:'review',id,revision:9,snapshotId,decision:'approved',reason:''})).status,200);
 const {foundedStarter}=await import('../src/campaign-story-starters.mjs');
 const imp=await call('player',{action:'stageExisting',id,revision:10,file:{app:'lotr-bc-roster',version:1,armies:[foundedStarter('JSON','Minas_Tirith',command)]}});assert.equal(imp.result.status,'pending');
 assert.equal((await call('owner',{...g,revision:11,snapshotId:imp.result.snapshotId})).status,409);
 assert.equal((await call('other',{action:'review',id,revision:11,snapshotId:imp.result.snapshotId,decision:'approved',reason:''})).status,409);
 assert.equal((await call('owner',{action:'review',id,revision:11,snapshotId:imp.result.snapshotId,decision:'approved',reason:''})).status,200);
});
test('foundation catalog and private enrollment capabilities, rejection reason and blocked origins',async()=>{
 const {call,id}=await setup({companies:'existing'});const {default:sides}=await import('../src/campaign-story-sides.mjs');const {foundedStarter}=await import('../src/campaign-story-starters.mjs');
 const cat=await call('player',{action:'foundationCatalog'});assert.equal(cat.status,200);assert.deepEqual(cat.result.factions,Object.entries(sides).map(([id,side])=>({id,side})));assert.equal((await call('other',{action:'foundationCatalog',id})).status,400);
 let v=(await call('player',{action:'read',id})).result;assert.deepEqual(v.enrollment,{origins:['existing'],side:null,newRequiresReview:false});assert.equal(v.ownDecision,null);assert.ok(!('ownerUid' in v)&&!('audit' in v)&&!('members' in v));
 const staged=await call('player',{action:'stageExisting',id,revision:3,file:{app:'lotr-bc-roster',version:1,armies:[foundedStarter('JSON','Minas_Tirith',command)]}});assert.equal(staged.result.status,'pending');
 v=(await call('player',{action:'read',id})).result;assert.deepEqual(v.enrollment.origins,[]);assert.equal(v.ownDecision.action,'submitted');
 const rejected=await call('owner',{action:'review',id,revision:4,snapshotId:staged.result.snapshotId,decision:'rejected',reason:'Controllare equipaggiamento'});assert.equal(rejected.status,200);assert.equal(rejected.result.ownerUid,'owner');
 v=(await call('player',{action:'read',id})).result;assert.deepEqual(v.enrollment.origins,['existing']);assert.equal(v.ownDecision.reason,'Controllare equipaggiamento');assert.ok(!('by' in v.ownDecision));
 const again=await call('player',{action:'stageExisting',id,revision:5,file:{app:'lotr-bc-roster',version:1,armies:[foundedStarter('JSON','Minas_Tirith',command)]}});assert.equal(again.result.status,'pending');assert.equal((await call('owner',{action:'review',id,revision:6,snapshotId:again.result.snapshotId,decision:'approved',reason:''})).status,200);
 v=(await call('player',{action:'read',id})).result;assert.deepEqual(v.enrollment,{origins:['existing'],side:'good',newRequiresReview:true});assert.equal(v.ownDecision.action,'approved');
});
test('persistent weighted quota, concurrent reservation and lifetime staging cap fail closed',async()=>{
 const {call,id,store}=await setup();
 const quota=uid=>[...store.entries()].find(([k,r])=>{const x=JSON.parse(r.raw);return x.kind==='narrative-test-quota-v1'&&x.uid===uid});
 const set=(uid,delta)=>{const [key,r]=quota(uid);store.set(key,{...r,raw:JSON.stringify({...JSON.parse(r.raw),...delta})})};
 // Existing records at the previous ceiling must resume today, without reset.
 set('player',{units:120});
 assert.equal((await call('player',{action:'read',id})).status,200);
 assert.equal(JSON.parse(quota('player')[1].raw).units,123);
 set('player',{units:232});
 assert.equal((await call('player',{action:'list',offset:0})).status,200);
 assert.equal(JSON.parse(quota('player')[1].raw).units,240);
 set('player',{units:237});
 const pair=await Promise.all([call('player',{action:'read',id}),call('player',{action:'read',id})]);assert.equal(pair.filter(x=>x.status===200).length,1);assert.equal(JSON.parse(quota('player')[1].raw).units,240);
 const deny=await call('player',{action:'list',offset:0});assert.equal(deny.status,429);assert.equal(deny.code,'DAILY_LIMIT');
 assert.equal((await call('owner',{action:'read',id})).status,200);
 set('player',{day:Math.floor(now/86400000)-1,stage:80});
 const cap=await call('player',{action:'stageNew',id,revision:3,name:'Test',faction:'Minas_Tirith',command});assert.equal(cap.status,429);assert.equal(cap.code,'STORAGE_LIMIT');
 assert.equal((await call('player',{action:'read',id})).status,200);assert.equal(JSON.parse(quota('player')[1].raw).units,3);
 set('owner',{create:16});assert.equal((await call('owner',{action:'create',requestId:'b'.repeat(32),settings,project:F.sample()})).code,'STORAGE_LIMIT');
});

test('N4B2B isolated active gate off rejects activation; on supports authenticated lifecycle',async()=>{
 const old=await setup();assert.equal((await old.call('owner',{action:'activate',id:old.id,revision:3})).status,400);
 const {call,id,invite,store}=await setup({},true);
 const a=await call('player',{action:'stageNew',id,revision:3,name:'Bene',faction:'Minas_Tirith',command});assert.equal(a.status,200);
 let v=(await call('other',{action:'join',code:invite.result.code})).result;
 const b=await call('other',{action:'stageNew',id,revision:v.revision,name:'Male',faction:'Mordor',command});assert.equal(b.status,200);
 assert.equal((await call('player',{action:'activate',id,revision:b.result.campaignRevision})).status,409);
 v=(await call('owner',{action:'activate',id,revision:b.result.campaignRevision})).result;assert.equal(v.status,'active');assert.equal(v.activeEnabled,true);assert.equal(v.slots.length,3);assert.equal(v.canPropose,false);
 v=(await call('player',{action:'read',id})).result;assert.equal(v.canPropose,true);assert.deepEqual(v.pairOptions,[{good:{uid:'player',faction:'Minas_Tirith'},evil:{uid:'other',faction:'Mordor'}}]);
 const data={action:'proposeFixture',id,revision:v.revision,number:1,choice:{goodUid:'player',evilUid:'other'},scenario:{mode:'default'}};
 assert.equal((await call('player',{...data,scenario:{mode:'custom',definition:{}}})).status,400);
 assert.equal((await call('owner',data)).status,409);
 v=(await call('player',data)).result;assert.equal(v.slots[0].status,'proposed');assert.equal(v.ownLock,null);
 const mid=v.slots[0].id;const consent={action:'consentFixture',id,revision:v.revision,number:1,matchId:mid};
 assert.equal((await call('owner',consent)).status,409);
 v=(await call('player',consent)).result;assert.equal(v.slots[0].status,'proposed');
 assert.equal((await call('other',consent)).status,409);
 v=(await call('other',{...consent,revision:v.revision})).result;assert.equal(v.slots[0].status,'reserved');assert.equal(v.ownLock,mid);
 assert.equal((await call('player',{action:'stageNew',id,revision:v.revision,name:'Nuova',faction:'Minas_Tirith',command})).status,409);
 const first=await call('other',{action:'cancelFixture',id,revision:v.revision,number:1,matchId:mid,reason:''});assert.equal(first.result.ownLock,mid);
 const end=await call('player',{action:'cancelFixture',id,revision:first.result.revision,number:1,matchId:mid,reason:''});assert.equal(end.result.ownLock,null);assert.equal(end.result.slots[0].status,'open');
 const state=JSON.parse(store.get(id).raw);assert.equal(state.cancelled.length,1);assert.equal(state.schema,2);assert.equal((await call('owner',{action:'list',offset:0})).result.items[0].status,'active');
});

test('N4C3A offline gate explicit, authenticated two-player API lifecycle and structural validation',async()=>{
 const off=await setup({},true);
 assert.equal((await off.call('player',{action:'startOfflineBattle',id:off.id,revision:3,number:1,matchId:'a'.repeat(32)})).status,400);
 const mixed=await setup({},false,true);assert.equal((await mixed.call('player',{action:'readBattle',id:mixed.id,number:1,matchId:'a'.repeat(32)})).status,400);
 const {call,id,invite,store}=await setup({},true,true);
 const a=await call('player',{action:'stageNew',id,revision:3,name:'Bene',faction:'Minas_Tirith',command});assert.equal(a.status,200);
 let v=(await call('other',{action:'join',code:invite.result.code})).result;
 const b=await call('other',{action:'stageNew',id,revision:v.revision,name:'Male',faction:'Mordor',command});assert.equal(b.status,200);
 v=(await call('owner',{action:'activate',id,revision:b.result.campaignRevision})).result;assert.equal(v.offlineBattleEnabled,true);
 v=(await call('player',{action:'proposeFixture',id,revision:v.revision,number:1,choice:{goodUid:'player',evilUid:'other'},scenario:{mode:'default'}})).result;
 const args={id,number:1,matchId:v.slots[0].id};
 v=(await call('player',{action:'consentFixture',revision:v.revision,...args})).result;
 v=(await call('other',{action:'consentFixture',revision:v.revision,...args})).result;
 assert.equal((await call('owner',{action:'startOfflineBattle',revision:v.revision,...args})).status,409);
 const start=(await call('player',{action:'startOfflineBattle',revision:v.revision,...args})).result;
 assert.equal(start.binding.source,'offline');assert.equal(JSON.parse(store.get(id).raw).schema,3);
 assert.equal((await call('owner',{action:'prepareBattleOffline',...args})).status,409);
 const g=(await call('player',{action:'prepareBattleOffline',...args})).result,e=(await call('other',{action:'prepareBattleOffline',...args})).result;
 assert.equal(g.own.data.bc,'Minas_Tirith');assert.equal(e.own.data.bc,'Mordor');
 const post=(p,score,mutate=()=>{})=>{const d=JSON.parse(JSON.stringify(p.own.data));const units=['h','t'].flatMap(kind=>d[kind].filter(u=>u.model&&!u.miss).map(u=>{u.xp=1;return {kind,name:u.name||u.model,model:u.model,xp:1,advances:0,mvp:false,out:false}}));const influence=score[0]>score[1]?4:2;d.infl+=influence;d.campaignHistory=[{id:'offline-'+args.matchId,date:'2026-12-31T12:00:00Z',scenario:'Chance Encounter',duration:15,rating:100,score,result:score[0]>score[1]?'w':'l',influence,xp:units.length,units}];d.campaignEvents=[];mutate(d);return {id:args.matchId,revision:1,text:JSON.stringify(d)}};
 const gp=post(g,[7,2]),ep=post(e,[2,7]);
 assert.equal((await call('player',{action:'confirmOnline',...args,revision:start.revision})).status,400);
 const first=(await call('player',{action:'declareBattleOffline',...args,revision:start.revision,post:gp})).result;assert.equal(first.result,null);
 const final=(await call('other',{action:'declareBattleOffline',...args,revision:first.revision,post:ep})).result;assert.equal(final.result.goodPoints,7);
 const bad=post(g,[7,2],d=>d.h[0].model='Unknown model');
 assert.equal((await call('player',{action:'commitBattleOffline',...args,revision:final.revision,post:bad})).status,409);
 const corrupted=post(g,[7,2],d=>d.previousCampaignRecords={battles:[],events:[]});
 assert.equal((await call('player',{action:'commitBattleOffline',...args,revision:final.revision,post:corrupted})).status,409);
 for(const forge of [d=>d.infl+=1000,d=>d.oro+=100,d=>d.h[0].xp+=100,d=>d.h[0].mod[3]+=20,d=>d.h[0].mod[3]-=20,d=>d.h[0].g.sp.push('Arbitrary special rule'),d=>d.h[0].path='March',d=>d.h[0].model='Knight of Minas Tirith']){
  assert.equal((await call('player',{action:'commitBattleOffline',...args,revision:final.revision,post:post(g,[7,2],forge)})).status,409);
 }
 const {verifyNarrativeTransition}=await import('../src/campaign-story-roster-transition.mjs');
 const gearPost=JSON.parse(post(g,[7,2],d=>{d.h[0].g.eq.push('Company Standard');d.h[1].g.eq.push('Company Standard');d.h[2].g.eq.push('Company Standard')}).text);
 assert.equal(verifyNarrativeTransition({binding:g.binding,side:'good',base:g.own,post:gearPost,result:final.result}),false);
 const one=await call('player',{action:'commitBattleOffline',...args,revision:final.revision,post:gp});assert.equal(one.status,200,JSON.stringify(one));assert.equal(one.result.ownReceipt.revision,2);
 const two=await call('other',{action:'commitBattleOffline',...args,revision:one.result.revision,post:ep});assert.equal(two.status,200,JSON.stringify(two));
 const latest=(await call('player',{action:'read',id})).result;assert.equal(latest.slots[0].status,'completed');assert.equal(latest.ownLock,null);
 assert.equal((await call('player',{action:'battleHistory',...args})).result.battle.id,'offline-'+args.matchId);
 assert.equal((await call('owner',{action:'battleHistory',...args})).status,409);
});

test('N4C3B private narrative multiplayer room: fixed setup, CAS, dice, scores and final server proof',async()=>{
 const off=await setup({},true,true);
 assert.equal((await off.call('player',{action:'startOnlineBattle',id:off.id,revision:3,number:1,matchId:'a'.repeat(32)})).status,400);
 const {call,id,invite,store,closed}=await setup({},true,true,true);
 const get=async(uid,body,status=200)=>{const r=await call(uid,body);assert.equal(r.status,status,JSON.stringify({body,r}));return r.result};
 await get('player',{action:'stageNew',id,revision:3,name:'Bene',faction:'Minas_Tirith',command});
 let v=await get('other',{action:'join',code:invite.result.code});
 const b=await get('other',{action:'stageNew',id,revision:v.revision,name:'Male',faction:'Mordor',command});
 v=await get('owner',{action:'activate',id,revision:b.campaignRevision});assert.equal(v.onlineBattleEnabled,true);
 v=await get('player',{action:'proposeFixture',id,revision:v.revision,number:1,choice:{goodUid:'player',evilUid:'other'},scenario:{mode:'default'}});
 const args={id,number:1,matchId:v.slots[0].id};
 v=await get('player',{action:'consentFixture',revision:v.revision,...args});
 v=await get('other',{action:'consentFixture',revision:v.revision,...args});
 const started=await get('player',{action:'startOnlineBattle',revision:v.revision,...args});
 assert.notEqual(started.binding.matchId,args.matchId);
 await get('other',{action:'startOfflineBattle',revision:v.revision,...args},409);
 await get('owner',{action:'openBattleRoom',...args},409);
 const h=await get('player',{action:'openBattleRoom',...args});
 const g=await get('other',{action:'openBattleRoom',...args});
 assert.equal(h.roomId,g.roomId);assert.equal(h.state.role,'host');assert.equal(g.state.role,'guest');assert.equal(h.own.data.bc,'Minas_Tirith');assert.equal(g.own.data.bc,'Mordor');assert.equal(h.state.hostCompany.faction,'Minas Tirith');
 const scope={...args,roomId:h.roomId};
 const sync=uid=>get(uid,{action:'roomSync',...scope});
 await sync('other');let r=await sync('player');assert.equal(r.state.guestOnline,true);
 const cmd=(uid,command,args=[],status=200,rev=r.revision)=>get(uid,{action:'roomCommand',...scope,roomRevision:rev,command,args},status);
 await get('owner',{action:'roomSync',...scope},409);
 await get('player',{action:'roomSync',...scope,roomId:'a'.repeat(32)},409);
 await cmd('other','startSetup',[],409);r=await cmd('player','startSetup');
 const key=r.state.setup.id;assert.equal(key,h.roomId);
 const ratings=r.state.hostCompany.rating-r.state.guestCompany.rating,chooser=Math.abs(ratings)<15?'player':ratings<0?'player':'other',adv=Math.abs(ratings)<15?'none':'infl';
 await cmd(chooser==='player'?'other':'player','selectAdvantage',[key,adv,''],409);
 r=await cmd(chooser,'selectAdvantage',[key,adv,'']);
 await cmd('player','selectScenario',[key,'manual',2],409);
 r=await cmd('player','selectScenario',[key,'manual',1]);
 await cmd('player','startMatch',[key,'up',0],409);
 r=await cmd('player','confirmSetup',[key]);r=await cmd('other','confirmSetup',[key]);
 r=await cmd('player','startMatch',[key,'up',0]);
 const rev=r.revision;r=await cmd('player','clockAction',['play']);await cmd('other','scoreCriterion',[0,3],409,rev);
 await cmd('other','clockAction',['pause'],409);await cmd('player','confirmFinish',[],409);
 r=await cmd('player','rollDice',[2]);assert.match(r.roll.faces,/^[1-6]{2}$/);
 r=await cmd('player','scoreCriterion',[0,3]);r=await cmd('other','scoreCriterion',[2,2]);r=await cmd('player','clockAction',['pause']);
 r=await cmd('player','confirmFinish');await get('player',{action:'confirmBattleOnline',revision:started.revision,...args},409);
 await cmd('other','scoreCriterion',[1,3],409);
 r=await cmd('other','confirmFinish');assert.ok(r.state.match.finish.host&&r.state.match.finish.guest);
 await cmd('player','cancelFinish',[],409);await cmd('other','rollDice',[1],409);
 const result=await get('other',{action:'confirmBattleOnline',revision:started.revision,...args});
 assert.equal(result.result.goodPoints,3);assert.equal(result.result.evilPoints,2);
 const same=await get('player',{action:'confirmBattleOnline',revision:started.revision,...args});assert.deepEqual(same.result,result.result);
 // Caller cannot forge room evidence or issue a raw database write.
 await get('player',{action:'confirmBattleOnline',revision:started.revision,...args,proof:{}},400);
 const rooms=[...store.values()].map(v=>JSON.parse(v.raw)).filter(x=>x.kind==='narrative-room-v1');assert.equal(rooms.length,1);assert.equal(rooms[0].binding.matchId,h.roomId);
 // The real game engine, not a preconstructed history row, produces each
 // postbattle. This catches API routing errors in the online commit itself.
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
 function actualPost(original,score,uid){
  const d=JSON.parse(JSON.stringify(original.own.data)),noop=()=>{};
  const context=vm.createContext({console,document:{addEventListener:noop,createElement:()=>({}),head:{appendChild:noop},querySelector:()=>null,getElementById:()=>null},addEventListener:noop,render:noop,extras:()=>({h:[],t:[]}),scoreSec:()=>'',heroCard:()=>'',troopCard:()=>'',save:()=>true,toast:noop,infoBox:noop,tab:'bat',OP:{},S:d,DB:{list:[{data:d}]},uid:()=>String(Math.random()),setTimeout:noop,setInterval:noop,requestAnimationFrame:noop,MutationObserver:class{observe(){}},BCRingInscription:{circle:()=>'',strip:()=>''}});
  context.window=context;context.army=()=>context.DB.list[0];
  for(const name of ['database','advancement-data','advancement-promotions','company-init','advancement','rating','battle','battle-extensions','post-battle','online-units'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../www/js',name+'.js'),'utf8'),context,{filename:name+'.js'});
  const side=original.binding.good.uid===uid?'good':'evil';
  Object.assign(context,{score,matchId:original.roomId,advantage:adv,mineLow:adv!=='none'&&chooser===uid});
  assert.equal(vm.runInContext(`(()=>{const draft=BCOnlineUnits.initial('friendly-session',S);draft.h[0].bx=[false,false,false,true];const candidate=BCOnlineUnits.forCommit(S,draft,{kind:advantage,mine:rH()+rT()+rW(),opp:100,diff:0,mineLow,scenario:'Chance Encounter',scenarioChosen:true},{id:'online-'+matchId,score,duration:0});return BCCommitOnlineBattle(candidate)})()`,context),true);
  return {id:original.roomId,revision:original.binding[side].revision,text:JSON.stringify(context.S)};
 }
 const hostPost=actualPost(h,[3,2],'player'),guestPost=actualPost(g,[2,3],'other');
 const fresh=await get('player',{action:'readBattle',...args});
 const forged=JSON.parse(hostPost.text);forged.h[0].xp+=100;
 await get('player',{action:'commitBattleOnline',...args,revision:fresh.revision,post:{...hostPost,text:JSON.stringify(forged)}},409);
 const one=await get('player',{action:'commitBattleOnline',...args,revision:fresh.revision,post:hostPost});assert.equal(one.ownReceipt.revision,2);assert.equal(one.opponentRecorded,false);
 const retry=await get('player',{action:'commitBattleOnline',...args,revision:fresh.revision,post:hostPost});assert.deepEqual(retry.ownReceipt,one.ownReceipt);
 const two=await get('other',{action:'commitBattleOnline',...args,revision:one.revision,post:guestPost});assert.equal(two.ownReceipt.revision,2);assert.equal(two.opponentRecorded,true);
 const finished=await get('player',{action:'read',id});assert.equal(finished.slots[0].status,'completed');assert.equal(finished.ownLock,null);
 assert.equal((await get('player',{action:'battleHistory',...args})).battle.id,'online-'+h.roomId);
 closed.add('other');await get('other',{action:'roomSync',...scope},403);
});
test('N4C3B authoritative rating generated from actual app',async()=>{
 execFileSync(process.execPath,[require('node:path').join(__dirname,'build-campaign-story-rating.cjs'),'--check']);
 execFileSync(process.execPath,[require('node:path').join(__dirname,'build-campaign-story-transition.cjs'),'--check']);
 const {narrativeSummary}=await import('../src/campaign-story-rating.mjs');
 const {foundationOptions,foundedStarter}=await import('../src/campaign-story-starters.mjs');
 const {default:sides}=await import('../src/campaign-story-sides.mjs');
 for(const faction of Object.keys(sides)){
  const opts=foundationOptions(faction),choice=opts.troops.filter(u=>u.eligible).slice(0,3).map((u,i)=>({...command[i],index:u.index}));
  const r=narrativeSummary(foundedStarter('Test',faction,choice));assert.ok(r.rating>0&&r.faction&&r.name==='Test');
 }
});

test('N4D guarded HTTP administrative actions with explicit gate, role, binding and no reward',async()=>{const off=await setup({},true,true,true);assert.equal((await off.call('owner',{action:'openExtraFixture',id:off.id,revision:3})).status,400);const {call,id,invite,store}=await setup({},true,true,true,true);const get=async(uid,body,status=200)=>{const a=await call(uid,body);assert.equal(a.status,status,JSON.stringify({body,a}));return a.result};await get('player',{action:'stageNew',id,revision:3,name:'Bene',faction:'Minas_Tirith',command});let v=await get('other',{action:'join',code:invite.result.code});const b=await get('other',{action:'stageNew',id,revision:v.revision,name:'Male',faction:'Mordor',command});v=await get('owner',{action:'activate',id,revision:b.campaignRevision});assert.equal(v.resolutionEnabled,true);assert.equal(v.resolution.status,'playing');v=await get('player',{action:'proposeFixture',id,revision:v.revision,number:1,choice:{goodUid:'player',evilUid:'other'},scenario:{mode:'default'}});const mid=v.slots[0].id;v=await get('player',{action:'consentFixture',id,revision:v.revision,number:1,matchId:mid});v=await get('other',{action:'consentFixture',id,revision:v.revision,number:1,matchId:mid});const action={action:'resolveFixture',id,revision:v.revision,number:1,matchId:mid,kind:'excluded',reason:'Impossibile',goodPoints:null,evilPoints:null};await get('player',action,409);await get('owner',{...action,goodPoints:1},400);await get('owner',{...action,reason:' '},400);await get('owner',{...action,matchId:'f'.repeat(32)},409);v=await get('owner',action);assert.equal(v.resolution.excluded,1);assert.equal(v.slots[0].status,'excluded');assert.equal((await get('player',{action:'read',id})).ownLock,null);assert.equal((await get('player',{action:'ownRoster',id})).revision,1);for(const n of [2,3])v=await get('owner',{...action,revision:v.revision,number:n,matchId:null});assert.equal(v.resolution.status,'admin');v=await get('owner',{action:'decideNarrativeNode',id,revision:v.revision,outcome:'evil',reason:'Decisione motivata'});assert.equal(v.resolution.outcome,'evil');assert.equal(v.resolution.status,'closed');assert.equal(JSON.parse(store.get(id).raw).battles.filter(Boolean).length,0);});

test('N5 progression HTTP final official offline result, historical postbattle and access',async()=>{
 const project=F.sample();F.node(project,'passo').battles=1;F.node(project,'passo').perPlayer=1;
 const {call,id,invite,store}=await setup({},true,true,true,true,true,project);
 const a=await call('player',{action:'stageNew',id,revision:3,name:'Bene',faction:'Minas_Tirith',command});assert.equal(a.status,200);
 let v=(await call('other',{action:'join',code:invite.result.code})).result;
 const b=await call('other',{action:'stageNew',id,revision:v.revision,name:'Male',faction:'Mordor',command});assert.equal(b.status,200);
 v=(await call('owner',{action:'activate',id,revision:b.result.campaignRevision})).result;assert.equal(v.offlineBattleEnabled,true);
 v=(await call('player',{action:'proposeFixture',id,revision:v.revision,number:1,choice:{goodUid:'player',evilUid:'other'},scenario:{mode:'default'}})).result;
 const args={id,number:1,matchId:v.slots[0].id};
 v=(await call('player',{action:'consentFixture',revision:v.revision,...args})).result;
 v=(await call('other',{action:'consentFixture',revision:v.revision,...args})).result;
 assert.equal((await call('owner',{action:'startOfflineBattle',revision:v.revision,...args})).status,409);
 const start=(await call('player',{action:'startOfflineBattle',revision:v.revision,...args})).result;
 assert.equal(start.binding.source,'offline');assert.equal(JSON.parse(store.get(id).raw).schema,4);
 assert.equal((await call('owner',{action:'prepareBattleOffline',...args})).status,409);
 const g=(await call('player',{action:'prepareBattleOffline',...args})).result,e=(await call('other',{action:'prepareBattleOffline',...args})).result;
 assert.equal(g.own.data.bc,'Minas_Tirith');assert.equal(e.own.data.bc,'Mordor');
 const post=(p,score,mutate=()=>{})=>{const d=JSON.parse(JSON.stringify(p.own.data));const units=['h','t'].flatMap(kind=>d[kind].filter(u=>u.model&&!u.miss).map(u=>{u.xp=1;return {kind,name:u.name||u.model,model:u.model,xp:1,advances:0,mvp:false,out:false}}));const influence=score[0]>score[1]?4:2;d.infl+=influence;d.campaignHistory=[{id:'offline-'+args.matchId,date:'2026-12-31T12:00:00Z',scenario:'Chance Encounter',duration:15,rating:100,score,result:score[0]>score[1]?'w':'l',influence,xp:units.length,units}];d.campaignEvents=[];mutate(d);return {id:args.matchId,revision:1,text:JSON.stringify(d)}};
 const gp=post(g,[7,2]),ep=post(e,[2,7]);
 const revision=F.copy(project);revision.revision=2;F.node(revision,'ponte').title='Ponte aggiornato';
 assert.equal((await call('player',{action:'revise',id,revision:start.revision,project:revision})).status,409);
 const forbidden=F.copy(revision);F.node(forbidden,'passo').title='Nodo già raggiunto';
 assert.equal((await call('owner',{action:'revise',id,revision:start.revision,project:forbidden})).status,409);
 const changed=await call('owner',{action:'revise',id,revision:start.revision,project:revision});assert.equal(changed.status,200,JSON.stringify(changed));assert.equal(changed.result.projectRevision,1);assert.equal(changed.result.view.project.revision,2);
 const parent=JSON.parse(store.get(id).raw);assert.equal(parent.versions[0].revision,1);assert.equal(JSON.parse(store.get(parent.versions[0].snapshotId).raw).project.revision,1);
 start.revision=changed.result.revision;
 assert.equal((await call('player',{action:'confirmOnline',...args,revision:start.revision})).status,400);
 const first=(await call('player',{action:'declareBattleOffline',...args,revision:start.revision,post:gp})).result;assert.equal(first.result,null);
 const final=(await call('other',{action:'declareBattleOffline',...args,revision:first.revision,post:ep})).result;assert.equal(final.result.goodPoints,7);
 const advanced=(await call('player',{action:'read',id})).result;
 assert.equal(advanced.view.current,'ponte');assert.equal(advanced.projectRevision,2);assert.equal(advanced.view.nodes.at(-1).title,'Ponte aggiornato');const ui=require('../www/js/campaign-narrative-online.js');assert.match(ui.renderDetail(advanced,'player',false,'battles'),/Dopobattaglia dei nodi precedenti/);assert.match(ui.renderDetail(advanced,'player',false,'chronicle'),/Cronaca narrativa/);assert.equal(advanced.pendingCount,2);assert.equal(advanced.ownPending[0].reservationId,args.matchId);
 assert.equal(JSON.parse(store.get(id).raw).schema,5);
 args.nodeId='passo';
 const old=await call('player',{action:'readBattle',...args});assert.equal(old.status,200,JSON.stringify(old));assert.equal(old.result.result.goodPoints,7);
 assert.equal((await call('owner',{action:'readBattle',...args})).status,409);
 assert.equal((await call('player',{action:'readBattle',...args,nodeId:'torre'})).status,409);
 assert.equal((await call('player',{action:'withdrawBattleOffline',...args,revision:advanced.revision})).status,400);
 assert.equal(final.revision,advanced.revision);

 const one=await call('player',{action:'commitBattleOffline',...args,revision:final.revision,post:gp});assert.equal(one.status,200,JSON.stringify(one));assert.equal(one.result.ownReceipt.revision,2);
 const two=await call('other',{action:'commitBattleOffline',...args,revision:one.result.revision,post:ep});assert.equal(two.status,200,JSON.stringify(two));
 const latest=(await call('player',{action:'read',id})).result;assert.equal(latest.view.current,'ponte');assert.equal(latest.pendingCount,0);assert.equal(latest.ownLock,null);
 const archivedList=(await call('player',{action:'archivedBattles',id,nodeId:'passo'})).result;assert.equal(archivedList.items[0].reservationId,args.matchId);assert.equal((await call('owner',{action:'archivedBattles',id,nodeId:'passo'})).result.items.length,0);assert.equal((await call('player',{action:'archivedBattles',id,nodeId:'torre'})).status,409);
 assert.equal((await call('player',{action:'battleHistory',...args})).result.battle.id,'offline-'+args.matchId);
 assert.equal((await call('owner',{action:'battleHistory',...args})).status,409);
});


test('N5 progression online room and both historical postbattles',async()=>{
 const project=F.sample();F.node(project,'passo').battles=1;F.node(project,'passo').perPlayer=1;
 const {call,id,invite,store,closed}=await setup({},true,true,true,true,true,project);
 const get=async(uid,body,status=200)=>{const r=await call(uid,body);assert.equal(r.status,status,JSON.stringify({body,r}));return r.result};
 await get('player',{action:'stageNew',id,revision:3,name:'Bene',faction:'Minas_Tirith',command});
 let v=await get('other',{action:'join',code:invite.result.code});
 const b=await get('other',{action:'stageNew',id,revision:v.revision,name:'Male',faction:'Mordor',command});
 v=await get('owner',{action:'activate',id,revision:b.campaignRevision});assert.equal(v.onlineBattleEnabled,true);
 v=await get('player',{action:'proposeFixture',id,revision:v.revision,number:1,choice:{goodUid:'player',evilUid:'other'},scenario:{mode:'default'}});
 const args={id,number:1,matchId:v.slots[0].id};
 v=await get('player',{action:'consentFixture',revision:v.revision,...args});
 v=await get('other',{action:'consentFixture',revision:v.revision,...args});
 args.nodeId='passo';
 const started=await get('player',{action:'startOnlineBattle',revision:v.revision,...args});
 assert.notEqual(started.binding.matchId,args.matchId);
 await get('other',{action:'startOfflineBattle',revision:v.revision,...args},409);
 await get('owner',{action:'openBattleRoom',...args},409);
 const h=await get('player',{action:'openBattleRoom',...args});
 const g=await get('other',{action:'openBattleRoom',...args});
 assert.equal(h.roomId,g.roomId);assert.equal(h.state.role,'host');assert.equal(g.state.role,'guest');assert.equal(h.own.data.bc,'Minas_Tirith');assert.equal(g.own.data.bc,'Mordor');assert.equal(h.state.hostCompany.faction,'Minas Tirith');
 const scope={...args,roomId:h.roomId};
 const sync=uid=>get(uid,{action:'roomSync',...scope});
 await sync('other');let r=await sync('player');assert.equal(r.state.guestOnline,true);
 const cmd=(uid,command,args=[],status=200,rev=r.revision)=>get(uid,{action:'roomCommand',...scope,roomRevision:rev,command,args},status);
 await get('owner',{action:'roomSync',...scope},409);
 await get('player',{action:'roomSync',...scope,roomId:'a'.repeat(32)},409);
 await cmd('other','startSetup',[],409);r=await cmd('player','startSetup');
 const key=r.state.setup.id;assert.equal(key,h.roomId);
 const ratings=r.state.hostCompany.rating-r.state.guestCompany.rating,chooser=Math.abs(ratings)<15?'player':ratings<0?'player':'other',adv=Math.abs(ratings)<15?'none':'infl';
 await cmd(chooser==='player'?'other':'player','selectAdvantage',[key,adv,''],409);
 r=await cmd(chooser,'selectAdvantage',[key,adv,'']);
 await cmd('player','selectScenario',[key,'manual',2],409);
 r=await cmd('player','selectScenario',[key,'manual',1]);
 await cmd('player','startMatch',[key,'up',0],409);
 r=await cmd('player','confirmSetup',[key]);r=await cmd('other','confirmSetup',[key]);
 r=await cmd('player','startMatch',[key,'up',0]);
 const rev=r.revision;r=await cmd('player','clockAction',['play']);await cmd('other','scoreCriterion',[0,3],409,rev);
 await cmd('other','clockAction',['pause'],409);await cmd('player','confirmFinish',[],409);
 r=await cmd('player','rollDice',[2]);assert.match(r.roll.faces,/^[1-6]{2}$/);
 r=await cmd('player','scoreCriterion',[0,3]);r=await cmd('other','scoreCriterion',[2,2]);r=await cmd('player','clockAction',['pause']);
 r=await cmd('player','confirmFinish');await get('player',{action:'confirmBattleOnline',revision:started.revision,...args},409);
 await cmd('other','scoreCriterion',[1,3],409);
 r=await cmd('other','confirmFinish');assert.ok(r.state.match.finish.host&&r.state.match.finish.guest);
 await cmd('player','cancelFinish',[],400);await cmd('other','rollDice',[1],400);
 const advanced=await get('player',{action:'read',id});assert.equal(advanced.view.current,'ponte');assert.equal(advanced.pendingCount,2);
 const restored=await get('player',{action:'openBattleRoom',...args});assert.equal(restored.roomId,h.roomId);assert.ok(restored.state.match.finish.host&&restored.state.match.finish.guest);
 const result=await get('other',{action:'confirmBattleOnline',revision:started.revision,...args});
 assert.equal(result.result.goodPoints,3);assert.equal(result.result.evilPoints,2);
 const same=await get('player',{action:'confirmBattleOnline',revision:started.revision,...args});assert.deepEqual(same.result,result.result);
 // Caller cannot forge room evidence or issue a raw database write.
 await get('player',{action:'confirmBattleOnline',revision:started.revision,...args,proof:{}},400);
 const rooms=[...store.values()].map(v=>JSON.parse(v.raw)).filter(x=>x.kind==='narrative-room-v1');assert.equal(rooms.length,1);assert.equal(rooms[0].binding.matchId,h.roomId);
 // The real game engine, not a preconstructed history row, produces each
 // postbattle. This catches API routing errors in the online commit itself.
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
 function actualPost(original,score,uid){
  const d=JSON.parse(JSON.stringify(original.own.data)),noop=()=>{};
  const context=vm.createContext({console,document:{addEventListener:noop,createElement:()=>({}),head:{appendChild:noop},querySelector:()=>null,getElementById:()=>null},addEventListener:noop,render:noop,extras:()=>({h:[],t:[]}),scoreSec:()=>'',heroCard:()=>'',troopCard:()=>'',save:()=>true,toast:noop,infoBox:noop,tab:'bat',OP:{},S:d,DB:{list:[{data:d}]},uid:()=>String(Math.random()),setTimeout:noop,setInterval:noop,requestAnimationFrame:noop,MutationObserver:class{observe(){}},BCRingInscription:{circle:()=>'',strip:()=>''}});
  context.window=context;context.army=()=>context.DB.list[0];
  for(const name of ['database','advancement-data','advancement-promotions','company-init','advancement','rating','battle','battle-extensions','post-battle','online-units'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../www/js',name+'.js'),'utf8'),context,{filename:name+'.js'});
  const side=original.binding.good.uid===uid?'good':'evil';
  Object.assign(context,{score,matchId:original.roomId,advantage:adv,mineLow:adv!=='none'&&chooser===uid});
  assert.equal(vm.runInContext(`(()=>{const draft=BCOnlineUnits.initial('friendly-session',S);draft.h[0].bx=[false,false,false,true];const candidate=BCOnlineUnits.forCommit(S,draft,{kind:advantage,mine:rH()+rT()+rW(),opp:100,diff:0,mineLow,scenario:'Chance Encounter',scenarioChosen:true},{id:'online-'+matchId,score,duration:0});return BCCommitOnlineBattle(candidate)})()`,context),true);
  return {id:original.roomId,revision:original.binding[side].revision,text:JSON.stringify(context.S)};
 }
 const hostPost=actualPost(h,[3,2],'player'),guestPost=actualPost(g,[2,3],'other');
 const fresh=await get('player',{action:'readBattle',...args});
 const forged=JSON.parse(hostPost.text);forged.h[0].xp+=100;
 await get('player',{action:'commitBattleOnline',...args,revision:fresh.revision,post:{...hostPost,text:JSON.stringify(forged)}},409);
 const one=await get('player',{action:'commitBattleOnline',...args,revision:fresh.revision,post:hostPost});assert.equal(one.ownReceipt.revision,2);assert.equal(one.opponentRecorded,false);
 const retry=await get('player',{action:'commitBattleOnline',...args,revision:fresh.revision,post:hostPost});assert.deepEqual(retry.ownReceipt,one.ownReceipt);
 const two=await get('other',{action:'commitBattleOnline',...args,revision:one.revision,post:guestPost});assert.equal(two.ownReceipt.revision,2);assert.equal(two.opponentRecorded,true);
 const finished=await get('player',{action:'read',id});assert.equal(finished.view.current,'ponte');assert.equal(finished.pendingCount,0);assert.equal(finished.ownLock,null);
 assert.equal((await get('player',{action:'battleHistory',...args})).battle.id,'online-'+h.roomId);
 closed.add('other');await get('other',{action:'roomSync',...scope},403);
});
test('N5 HTTP gated administrative resolution, progressive visibility and finale',async()=>{
 const off=await setup({},true,true,true,true);
 assert.equal((await off.call('player',{action:'advanceJourney',id:off.id,revision:3})).status,400);
 const project=F.sample();for(const n of project.nodes.filter(n=>n.type==='encounter')){n.battles=1;n.perPlayer=1}
 const {call,id,invite}=await setup({},true,true,true,true,true,project);
 const get=async(uid,body,status=200)=>{const a=await call(uid,body);assert.equal(a.status,status,JSON.stringify({body,a}));return a.result};
 await get('player',{action:'stageNew',id,revision:3,name:'Bene',faction:'Minas_Tirith',command});
 let v=await get('other',{action:'join',code:invite.result.code});
 const b=await get('other',{action:'stageNew',id,revision:v.revision,name:'Male',faction:'Mordor',command});
 v=await get('owner',{action:'activate',id,revision:b.campaignRevision});
 const exclude={action:'resolveFixture',id,number:1,matchId:null,kind:'excluded',reason:'Impossibile',goodPoints:null,evilPoints:null};
 v=await get('owner',{...exclude,revision:v.revision});
 v=await get('owner',{action:'decideNarrativeNode',id,revision:v.revision,outcome:'evil',reason:'Decisione motivata'});
 assert.equal(v.view.current,'torre');assert.equal(v.chronicle.length,1);
 let player=await get('player',{action:'read',id});assert.deepEqual(player.view.nodes.map(n=>n.id),['passo','torre']);
 await get('player',{action:'advanceJourney',id,revision:player.revision},409);
 v=await get('owner',{...exclude,revision:v.revision});
 v=await get('owner',{action:'decideNarrativeNode',id,revision:v.revision,outcome:'draw',reason:'Decisione motivata'});
 assert.equal(v.view.current,'tregua');assert.equal(v.finale.winner,'neutral');assert.equal(v.slots.length,0);assert.equal(v.pendingCount,0);
 player=await get('player',{action:'read',id});assert.equal(player.chronicle.length,2);assert.deepEqual(player.view.nodes.map(n=>n.id),['passo','torre','tregua']);
 await get('owner',{...exclude,revision:v.revision},409);
 const ui=require('../www/js/campaign-narrative-online.js');assert.match(ui.renderDetail(v,'owner',false,'manage'),/Concludi campagna/);assert.doesNotMatch(ui.renderDetail(player,'player',false,'manage'),/Concludi campagna/);
 const close={action:'closeJourney',id,revision:v.revision,reason:'Percorso terminato'};
 await get('player',close,409);await get('owner',{...close,reason:' '},409);await get('owner',{...close,revision:v.revision-1},409);
 const complete=await get('owner',close);assert.equal(complete.status,'completed');assert.equal(complete.conclusion.reason,close.reason);assert.equal((await get('owner',close)).revision,complete.revision);
 assert.equal((await get('player',{action:'list',offset:0})).items[0].status,'completed');assert.match(ui.renderDetail(complete,'owner'),/Campagna conclusa/);assert.doesNotMatch(ui.renderDetail(complete,'owner',false,'manage'),/Concludi campagna/);
});
test('N5 finale does not permit closure while official historical posts are outstanding',async()=>{
 const p=F.sample();F.node(p,'passo').battles=1;F.node(p,'passo').perPlayer=1;
 const n=F.node(p,'passo');n.next={good:'luce',evil:'ombra',draw:'tregua'};p.nodes=p.nodes.filter(x=>!['ponte','torre'].includes(x.id));
 const {call,id,invite}=await setup({},true,true,true,true,true,p);
 const get=async(uid,body,status=200)=>{const a=await call(uid,body);assert.equal(a.status,status,JSON.stringify({body,a}));return a.result};
 await get('player',{action:'stageNew',id,revision:3,name:'Bene',faction:'Minas_Tirith',command});let v=await get('other',{action:'join',code:invite.result.code});
 const b=await get('other',{action:'stageNew',id,revision:v.revision,name:'Male',faction:'Mordor',command});v=await get('owner',{action:'activate',id,revision:b.campaignRevision});
 v=await get('player',{action:'proposeFixture',id,revision:v.revision,number:1,choice:{goodUid:'player',evilUid:'other'},scenario:{mode:'default'}});
 const args={id,number:1,matchId:v.slots[0].id};v=await get('player',{action:'consentFixture',revision:v.revision,...args});v=await get('other',{action:'consentFixture',revision:v.revision,...args});
 const start=await get('player',{action:'startOfflineBattle',revision:v.revision,...args});
 const g=await get('player',{action:'prepareBattleOffline',...args}),e=await get('other',{action:'prepareBattleOffline',...args});
 const post=(p,score)=>{const d=JSON.parse(JSON.stringify(p.own.data));const units=['h','t'].flatMap(kind=>d[kind].filter(u=>u.model&&!u.miss).map(u=>{u.xp=1;return {kind,name:u.name||u.model,model:u.model,xp:1,advances:0,mvp:false,out:false}}));const influence=score[0]>score[1]?4:2;d.infl+=influence;d.campaignHistory=[{id:'offline-'+args.matchId,date:'2026-12-31T12:00:00Z',scenario:'Chance Encounter',duration:15,rating:100,score,result:score[0]>score[1]?'w':'l',influence,xp:units.length,units}];d.campaignEvents=[];return {id:args.matchId,revision:1,text:JSON.stringify(d)}};
 const gp=post(g,[7,2]),ep=post(e,[2,7]);const first=await get('player',{action:'declareBattleOffline',...args,revision:start.revision,post:gp});
 const last=await get('other',{action:'declareBattleOffline',...args,revision:first.revision,post:ep});v=await get('owner',{action:'read',id});assert.equal(v.finale.id,'luce');assert.equal(v.pendingCount,2);assert.equal(v.revision,last.revision);
 await get('owner',{action:'closeJourney',id,revision:v.revision,reason:'Chiusura'},409);
 const one=await get('player',{action:'commitBattleOffline',...args,revision:v.revision,post:gp});await get('owner',{action:'closeJourney',id,revision:one.revision,reason:'Chiusura'},409);
 const two=await get('other',{action:'commitBattleOffline',...args,revision:one.revision,post:ep});v=await get('owner',{action:'closeJourney',id,revision:two.revision,reason:'Chiusura'});assert.equal(v.status,'completed');
});

test('founder first server-generated narrative company auto-approved with review on',async()=>{const {call,id}=await setup({companyApproval:true,founderPlayer:true});const v=(await call('owner',{action:'read',id})).result;assert.equal(v.enrollment.newRequiresReview,false);const a=await call('owner',{action:'stageNew',id,revision:3,name:'Founder',faction:'Minas_Tirith',command});assert.equal(a.status,200,JSON.stringify(a));assert.equal(a.result.status,'approved');});
