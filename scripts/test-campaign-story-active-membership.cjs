const {test}=require('node:test'),assert=require('node:assert/strict');
const F=require('../tests/campaign/narrative-fixtures.js'),C=require('../www/js/campaign-company.js'),CS=require('../www/js/custom-scenarios.js');
const modules=Promise.all([import('../src/campaign-story-repository.mjs'),import('../src/campaign-story-reservations.mjs')]);
const actor=(uid='owner',extra={})=>({uid,verified:true,allowlisted:true,accountClosed:false,...extra}),owner=actor(),g=actor('g'),e=actor('e'),e2=actor('e2'),observer=actor('observer');
const settings={limit:20,founderPlayer:false,spectators:true,lateJoin:true,companyApproval:true,companies:'both',replacementAllowed:true};
const root=p=>F.node(p,'passo'),choice={goodUid:'g',evilUid:'e'},defaultScenario={mode:'default'};
function memory(){
 const data=new Map(),versions=new Map(),blocked=new Set(),closed=new Set();let failBefore=false,failAfter=false;
 return {data,blocked,closed,failBefore:()=>failBefore=true,failAfter:()=>failAfter=true,db:{async get(id){return {raw:data.get(id)??null,etag:String(versions.get(id)||0)}},async put(id,raw,etag){if(failBefore){failBefore=false;throw Error('interruzione prima del commit')}if(etag!==String(versions.get(id)||0))throw Object.assign(Error('CAS'),{status:409});data.set(id,raw);versions.set(id,(versions.get(id)||0)+1);if(failAfter){failAfter=false;throw Error('ricevuta persa')}}},assertOpen:async a=>{if(blocked.has(a.uid)||closed.has(a.uid))throw Error('revocato')},readClosed:async uid=>closed.has(uid)};
}
async function setup(p=F.sample(),players=[g,e,e2],pending=false,config=settings){
 const [P,R]=await modules,m=memory();let n=0,t=100000;
 const opts={db:m.db,assertOpen:m.assertOpen,readClosed:m.readClosed,clock:()=>++t},prep=P.createNarrativeRepository(opts),repo=R.createNarrativeReservationRepository({...opts,activeMembershipEnabled:true,random:()=>0.5,randomId:()=> (++n).toString(16).padStart(32,'0')});
 let v=await prep.create(owner,'a'.repeat(32),config,p);const id=v.id;
 const join=async(a,kind)=>{const hash=(++n).toString(16).padStart(64,'0');v=await prep.issue(owner,id,v.revision,{hash,kind,maxUses:1,expires:t+100000});v=await prep.join(a,id,v.revision,hash)};
 for(const a of players){await join(a,'player');const x=await prep.stage(a,id,v.revision,C.starter('Test '+a.uid,a===g?'Minas_Tirith':'Mordor'),'existing');if(pending&&a===players.at(-1))v=await prep.read(owner,id);else v=await prep.approve(owner,id,x.campaignRevision,x.snapshotId);}
 await join(observer,'observer');return {P,R,m,opts,prep,repo,id,revision:v.revision,project:p,integrated:P.createNarrativeRepository({...opts,activeSupport:R.narrativeActiveMembershipSupport})};
}
async function active(p,players){const s=await setup(p,players);s.v=await s.repo.activate(owner,s.id,s.revision);return s}
const propose=(s,v=s.v,a=g,number=1,pair=choice,sc=defaultScenario)=>s.repo.propose(a,s.id,v.revision,number,pair,sc);
const consent=(s,v,a,number=1)=>s.repo.consent(a,s.id,v.revision,number,v.slots[number-1].id);
const cancel=(s,v,a,number=1,reason='')=>s.repo.cancel(a,s.id,v.revision,number,v.slots[number-1].id,reason);
async function reserve(s){const a=await propose(s),b=await consent(s,a,g);return consent(s,b,e)}
const read=s=>s.integrated.read(owner,s.id);
const invite=(s,v,hash)=>s.integrated.issue(owner,s.id,v.revision,{hash,kind:'player',maxUses:1,expires:999999});
const roster=(a,faction='Minas_Tirith')=>C.starter('Revision '+a.uid,faction);
test('active discovery and preparation coexist; retry create cannot overwrite active fixtures',async()=>{
 const s=await active(),v=await reserve(s),other=await s.integrated.create(owner,'b'.repeat(32),settings,F.sample());
 const before=s.m.data.get(s.id),list=await s.integrated.list(owner);assert.equal(list.items.length,2);
 assert.equal(list.items.find(x=>x.id===s.id).status,'active');assert.equal(list.items.find(x=>x.id===other.id).status,'preparation');
 assert.equal((await s.integrated.create(owner,'a'.repeat(32),settings,F.sample())).revision,v.revision);
 assert.equal(s.m.data.get(s.id),before);await assert.rejects(s.prep.read(owner,s.id));await assert.rejects(s.integrated.read(actor('outsider'),s.id));
 assert.deepEqual((await s.integrated.list(actor('outsider'))).items,[]);
 const player=await s.integrated.read(g,s.id),spectator=await s.integrated.read(observer,s.id);
 assert.equal(player.ownLock,v.ownLock);assert.deepEqual(player.enrollment.origins,[]);assert.ok(player.ownCompany);assert.ok(!player.members&&!player.cancelled);
 assert.deepEqual(spectator.slots[0],{number:1,status:'reserved'});assert.ok(!spectator.members&&!JSON.stringify(spectator).includes(v.ownLock));
 assert.equal((await s.integrated.ownRoster(g,s.id)).side,'good');
});
test('pending admission survives activation; late invite and imported roster require distinct admin',async()=>{
 const s=await setup(F.sample(),[g,e,e2],true);await s.repo.activate(owner,s.id,s.revision);let v=await read(s);
 assert.equal(v.proposals.length,1);v=await s.integrated.approve(owner,s.id,v.revision,v.proposals[0].snapshotId);assert.equal(v.counts.evil,2);
 const a=actor('new'),hash='a'.repeat(64);v=await invite(s,v,hash);v=await s.integrated.join(a,s.id,v.revision,hash);
 const staged=await s.integrated.stage(a,s.id,v.revision,roster(a),'existing');assert.equal(staged.status,'pending');
 await assert.rejects(s.integrated.approve(a,s.id,staged.campaignRevision,staged.snapshotId));v=await s.integrated.approve(owner,s.id,staged.campaignRevision,staged.snapshotId);
 assert.equal(v.counts.good,2);assert.equal(v.status,'active');
});
test('closed late enrollment blocks new and pre-issued invitations but existing member retry works',async()=>{
 const s=await setup(F.sample(),[g,e],false,{...settings,lateJoin:false}),hash='b'.repeat(64);
 const p=await s.prep.issue(owner,s.id,s.revision,{hash,kind:'player',maxUses:1,expires:999999});const v=await s.repo.activate(owner,s.id,p.revision);
 await assert.rejects(invite(s,v,'c'.repeat(64)));await assert.rejects(s.integrated.join(actor('new'),s.id,v.revision,hash));
 assert.equal((await s.integrated.join(g,s.id,v.revision,hash)).status,'active');
});
test('role changes preserve reservation and revoke admin rights immediately',async()=>{
 const s=await active();let v=await reserve(s);v=await s.integrated.setAdmin(owner,s.id,v.revision,e2.uid,true);
 assert.equal(v.slots[0].status,'reserved');assert.equal((await s.integrated.read(e2,s.id)).role,'admin');
 const a=await s.integrated.setAdmin(owner,s.id,v.revision,e2.uid,false);assert.deepEqual(a.slots,v.slots);
 const former=await s.integrated.read(e2,s.id);assert.equal(former.role,'player');assert.ok(!former.members&&!former.cancelled);
 await assert.rejects(s.integrated.issue(e2,s.id,a.revision,{hash:'d'.repeat(64),kind:'player',maxUses:1,expires:999999}));
});
test('proposed and reserved participants cannot replace, leave, be expelled or closed; historical cancellation survives later replacement',async()=>{
 const s=await active();let v=await propose(s);
 for(const a of [g,e]){await assert.rejects(s.integrated.stage(a,s.id,v.revision,roster(a,a===g?'Minas_Tirith':'Mordor'),'existing'));await assert.rejects(s.integrated.leave(a,s.id,v.revision,a.uid));await assert.rejects(s.integrated.leave(owner,s.id,v.revision,a.uid,'Test'));}
 v=await consent(s,v,g);v=await consent(s,v,e);s.m.closed.add(e.uid);await assert.rejects(s.integrated.closedMember(owner,s.id,v.revision,e.uid));s.m.closed.delete(e.uid);
 v=await cancel(s,v,g);v=await cancel(s,v,e);
 await assert.rejects(s.integrated.stage(g,s.id,v.revision,roster(g,'Mordor'),'existing'));
 const x=await s.integrated.stage(g,s.id,v.revision,roster(g),'existing');const a=await s.integrated.approve(owner,s.id,x.campaignRevision,x.snapshotId);
 assert.equal(a.cancelled.length,1);assert.equal(a.cancelled[0].reserved,true);assert.equal((await s.integrated.ownRoster(g,s.id)).revision,2);assert.equal(a.slots[0].status,'open');
});
test('pending replacement prevents selection until withdrawn; no pending snapshot becomes a fixture',async()=>{
 const s=await active(),x=await s.integrated.stage(g,s.id,s.v.revision,roster(g),'existing'),v=await read(s);
 await assert.rejects(propose(s,v));const next=await s.integrated.withdraw(g,s.id,x.campaignRevision,x.snapshotId);
 assert.equal((await propose(s,next)).slots[0].status,'proposed');
});
test('membership and fixture changes use the same CAS; no lost state',async()=>{
 const s=await active(),r=await Promise.allSettled([propose(s),s.integrated.setAdmin(owner,s.id,s.v.revision,e2.uid,true)]);
 assert.equal(r.filter(x=>x.status==='fulfilled').length,1);let v=await read(s);
 if(v.slots[0].status==='open')v=await propose(s,v);else v=await s.integrated.setAdmin(owner,s.id,v.revision,e2.uid,true);
 const last=await read(s);assert.equal(last.slots[0].status,'proposed');assert.equal(last.members.find(x=>x.uid===e2.uid).admin,true);
});
test('ownership transfer preserves active fixture while project changes remain frozen',async()=>{
 const s=await active();let v=await reserve(s);v=await s.integrated.setAdmin(owner,s.id,v.revision,e2.uid,true);
 v=await s.integrated.offerOwnership(owner,s.id,v.revision,e2.uid,'Trasferimento');v=await s.integrated.acceptOwnership(e2,s.id,v.revision);
 assert.equal(v.isOwner,true);assert.equal(v.slots[0].status,'reserved');await assert.rejects(s.integrated.reviseProject(e2,s.id,v.revision,F.cases.revisionFuture()));
});
