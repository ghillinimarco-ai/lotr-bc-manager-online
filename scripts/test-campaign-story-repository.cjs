const test=require('node:test'),assert=require('node:assert/strict');
const F=require('../tests/campaign/narrative-fixtures.js'),C=require('../www/js/campaign-company.js');
const modules=Promise.all([import('../src/campaign-story-repository.mjs'),import('../src/campaign-story-membership.mjs')]);
const actor=(uid='owner',extra={})=>({uid,verified:true,allowlisted:true,accountClosed:false,...extra});
const settings=(extra={})=>({limit:20,founderPlayer:false,spectators:false,lateJoin:false,companyApproval:true,companies:'both',replacementAllowed:true,...extra});
const request='a'.repeat(32),hash='b'.repeat(64),now=100000;
function memory(){
 const data=new Map(),versions=new Map(),blocked=new Set();let failKind=null;
 return {data,blocked,setFailure:k=>failKind=k,db:{async get(id){return {raw:data.get(id)??null,etag:String(versions.get(id)||0)}},async put(id,raw,etag){if(failKind===JSON.parse(raw).kind||failKind==='campaign'&&JSON.parse(raw).mode==='narrative'){failKind=null;throw Error('interruzione simulata')}if(etag!==String(versions.get(id)||0))throw Object.assign(Error('CAS'),{status:409});data.set(id,raw);versions.set(id,(versions.get(id)||0)+1)}},assertOpen:async a=>{if(blocked.has(a.uid))throw Error('revocato')}};
}
async function setup(extra={}){
 const [R,M]=await modules,m=memory(),repo=R.createNarrativeRepository({db:m.db,assertOpen:m.assertOpen,clock:()=>now});
 const owner=actor(),p=actor('player'),c=await repo.create(owner,request,settings(extra),F.sample());
 return {R,M,m,repo,owner,p,c};
}
async function join(s){const {repo,owner,p,c}=s;const i=await repo.issue(owner,c.id,c.revision,{hash,kind:'player',maxUses:2,expires:now+1000});const j=await repo.join(p,c.id,i.revision,hash);return {...s,j}}
const army=(f='Minas_Tirith',name='Compagnia')=>C.starter(name,f);
test('idempotent creation and multi-device listing in separate repository instance',async()=>{const {R,m,repo,owner,c}=await setup();const b=await repo.create(owner,request,settings(),F.sample());assert.equal(b.id,c.id);const other=R.createNarrativeRepository({db:m.db,assertOpen:m.assertOpen});assert.deepEqual((await other.list(owner)).items.map(x=>x.id),[c.id]);assert.equal((await other.list(actor('outsider'))).items.length,0);await assert.rejects(other.read(actor('outsider'),c.id))});
test('failed creation after index write is hidden and retry recovers same request',async()=>{const {R,m,repo,owner}=await setup();m.setFailure('campaign');const q='c'.repeat(32);await assert.rejects(repo.create(owner,q,settings(),F.sample()));assert.equal((await repo.list(owner)).items.length,1);const c=await repo.create(owner,q,settings(),F.sample());assert.equal((await repo.list(owner)).items.length,2);assert.equal((await repo.create(owner,q,settings(),F.sample())).id,c.id)});
test('failed join after index write never grants discovery or read; retry uses valid invitation',async()=>{const {repo,owner,p,c,m}=await setup();const i=await repo.issue(owner,c.id,c.revision,{hash,kind:'player',maxUses:1,expires:now+1000});m.setFailure('campaign');await assert.rejects(repo.join(p,c.id,i.revision,hash));assert.equal((await repo.list(p)).items.length,0);await assert.rejects(repo.read(p,c.id));const j=await repo.join(p,c.id,i.revision,hash);assert.equal((await repo.list(p)).items.length,1);assert.equal((await repo.join(p,c.id,i.revision,hash)).id,j.id)});
test('concurrent index additions do not lose successful campaigns',async()=>{const {repo,owner}=await setup();await Promise.all([repo.create(owner,'d'.repeat(32),settings(),F.sample()),repo.create(owner,'e'.repeat(32),settings(),F.sample())]);assert.equal((await repo.list(owner)).items.length,3)});
test('index cannot grant permission even when it contains a forged real campaign ID',async()=>{const {repo,m,owner,c}=await setup();const other=actor('other'),o=await repo.create(other,request,settings(),F.sample());const entry=[...m.data.entries()].find(([k,v])=>JSON.parse(v).kind==='narrative-index'&&JSON.parse(v).uid===other.uid);const v=JSON.parse(entry[1]);v.ids.push(c.id);m.data.set(entry[0],JSON.stringify(v));assert.deepEqual((await repo.list(other)).items.map(x=>x.id),[o.id]);await assert.rejects(repo.read(other,c.id));assert.equal((await repo.list(owner)).items.length,1)});
test('stage copies independent army, approval is explicit and exact reference retrieval works',async()=>{const {repo,owner,p,c,j}=await join(await setup());const a=army();const x=await repo.stage(p,c.id,j.revision,a,'existing');a.data.infl=999;await assert.rejects(repo.ownRoster(p,c.id));const approved=await repo.approve(owner,c.id,x.campaignRevision,x.snapshotId);assert.equal(approved.members.find(m=>m.uid===p.uid).company.snapshotId,x.snapshotId);const own=await repo.ownRoster(p,c.id);assert.equal(own.side,'good');assert.notEqual(own.roster.data.infl,999);await assert.rejects(repo.ownRoster(owner,c.id));await assert.rejects(repo.ownRoster(actor('other'),c.id))});
test('competing submissions CAS; competing approval and rejection one wins',async()=>{const {repo,owner,p,c,j}=await join(await setup());const stages=await Promise.allSettled([repo.stage(p,c.id,j.revision,army('Minas_Tirith','A'),'existing'),repo.stage(p,c.id,j.revision,army('Rohan','B'),'existing')]);assert.equal(stages.filter(x=>x.status==='fulfilled').length,1);const a=stages.find(x=>x.status==='fulfilled').value;const pair=await Promise.allSettled([repo.approve(owner,c.id,a.campaignRevision,a.snapshotId),repo.review(owner,c.id,a.campaignRevision,a.snapshotId,'rejected','Non conforme')]);assert.equal(pair.filter(x=>x.status==='fulfilled').length,1);const latest=await repo.read(owner,c.id);assert.equal(latest.proposals.length,0);assert.equal(latest.audit.length,2);await assert.rejects(repo.approve(owner,c.id,latest.revision,a.snapshotId))});
test('replacement same side retains prior immutable snapshot; opposite rejected',async()=>{const {repo,m,owner,p,c,j}=await join(await setup());const a=await repo.stage(p,c.id,j.revision,army(),'existing'),v=await repo.approve(owner,c.id,a.campaignRevision,a.snapshotId);const old=m.data.get(a.snapshotId);await assert.rejects(repo.stage(p,c.id,v.revision,army('Mordor'),'existing'));const b=await repo.stage(p,c.id,v.revision,army('Rohan'),'existing');await repo.approve(owner,c.id,b.campaignRevision,b.snapshotId);assert.equal((await repo.ownRoster(p,c.id)).revision,2);assert.equal(m.data.get(a.snapshotId),old);assert.equal(JSON.parse(m.data.get(b.snapshotId)).previous,a.snapshotId)});
test('candidate belongs to same campaign and account; other campaign retains own copy',async()=>{const {repo,owner,p,c,j}=await join(await setup());const a=await repo.stage(p,c.id,j.revision,army(),'existing');const other=await repo.create(owner,'d'.repeat(32),settings(),F.sample());await assert.rejects(repo.approve(owner,other.id,other.revision,a.snapshotId));await assert.rejects(repo.approve(p,c.id,j.revision,a.snapshotId));assert.equal((await repo.read(owner,other.id)).counts.players,0)});
test('founder-player self approval denied; automatic approval deferred',async()=>{const {repo,owner,c}=await setup({founderPlayer:true});const v=await repo.stage(owner,c.id,c.revision,army(),'existing');await assert.rejects(repo.approve(owner,c.id,v.campaignRevision,v.snapshotId));const s=await join(await setup({companyApproval:false}));await assert.rejects(s.repo.stage(s.p,s.c.id,s.j.revision,army(),'new'))});
test('wrong origin, stale revision, noncanonical faction and unauthorized player rejected',async()=>{const {repo,owner,p,c,j}=await join(await setup({companies:'new'}));for(const [a,rev,roster,origin] of [[p,j.revision,army(),'existing'],[p,j.revision-1,army(),'new'],[p,j.revision,army('Unknown'),'new'],[owner,j.revision,army(),'new']])await assert.rejects(repo.stage(a,c.id,rev,roster,origin))});
test('revoked actors lose read/list/write and persisted snapshot corruption fails closed',async()=>{const {repo,m,owner,p,c,j}=await join(await setup());const x=await repo.stage(p,c.id,j.revision,army(),'existing');await repo.approve(owner,c.id,x.campaignRevision,x.snapshotId);m.blocked.add(p.uid);await assert.rejects(repo.ownRoster(p,c.id));await assert.rejects(repo.list(p));m.blocked.delete(p.uid);const v=JSON.parse(m.data.get(x.snapshotId));v.roster.name='Manipolata';m.data.set(x.snapshotId,JSON.stringify(v));await assert.rejects(repo.ownRoster(p,c.id));await assert.rejects(repo.list(actor('bad',{verified:false})))});
test('pending review visible to applicant and admin, not other player; audit private',async()=>{
 const {repo,owner,p,c,j}=await join(await setup());const other=actor('other'),otherJoin=await repo.join(other,c.id,j.revision,hash);
 const x=await repo.stage(p,c.id,otherJoin.revision,army(),'existing');
 assert.equal((await repo.pendingRoster(owner,c.id,x.snapshotId)).roster.name,'Compagnia');
 assert.equal((await repo.pendingRoster(p,c.id,x.snapshotId)).roster.name,'Compagnia');
 await assert.rejects(repo.pendingRoster(other,c.id,x.snapshotId));
 const own=await repo.read(p,c.id),foreign=await repo.read(other,c.id);
 assert.equal(own.ownProposal.snapshotId,x.snapshotId);assert.equal(foreign.ownProposal,null);
 assert.ok(!('audit' in own));assert.ok(!JSON.stringify(foreign).includes(x.snapshotId));
});
test('rejection requires reason, leaves official company unchanged and permits resubmission',async()=>{
 const {repo,owner,p,c,j}=await join(await setup());const x=await repo.stage(p,c.id,j.revision,army(),'existing');
 await assert.rejects(repo.review(owner,c.id,x.campaignRevision,x.snapshotId,'rejected','  '));
 const v=await repo.review(owner,c.id,x.campaignRevision,x.snapshotId,'rejected','Profilo da correggere');
 assert.equal(v.proposals.length,0);assert.equal(v.audit.at(-1).reason,'Profilo da correggere');assert.equal(v.audit.at(-1).action,'rejected');
 await assert.rejects(repo.ownRoster(p,c.id));const y=await repo.stage(p,c.id,v.revision,army('Rohan'),'existing');assert.equal(y.status,'pending');
});
test('withdraw only by applicant; review after withdrawal refused; prior snapshot unchanged',async()=>{
 const {repo,owner,p,c,j}=await join(await setup());const x=await repo.stage(p,c.id,j.revision,army(),'existing');
 await assert.rejects(repo.withdraw(owner,c.id,x.campaignRevision,x.snapshotId));
 const v=await repo.withdraw(p,c.id,x.campaignRevision,x.snapshotId);assert.equal(v.ownProposal,null);
 await assert.rejects(repo.approve(owner,c.id,v.revision,x.snapshotId));
 assert.equal((await repo.read(owner,c.id)).audit.at(-1).action,'withdrawn');
});
test('founder-player uses separate promoted admin; admin cannot grant roles or approve own proposal',async()=>{
 const {repo,owner,p,c,j}=await join(await setup({founderPlayer:true}));const grant=await repo.setAdmin(owner,c.id,j.revision,p.uid,true);
 const ownerView=await repo.read(owner,c.id),pView=await repo.read(p,c.id);assert.equal(ownerView.isOwner,true);assert.equal(pView.role,'admin');assert.equal(pView.isPlayer,true);assert.equal(pView.isOwner,false);
 await assert.rejects(repo.setAdmin(p,c.id,grant.revision,p.uid,false));
 const x=await repo.stage(owner,c.id,grant.revision,army(),'existing');await assert.rejects(repo.approve(owner,c.id,x.campaignRevision,x.snapshotId));
 const v=await repo.approve(p,c.id,x.campaignRevision,x.snapshotId);assert.equal((await repo.ownRoster(owner,c.id)).revision,1);
 const y=await repo.stage(p,c.id,v.revision,army('Mordor'),'existing');await assert.rejects(repo.approve(p,c.id,y.campaignRevision,y.snapshotId));await repo.approve(owner,c.id,y.campaignRevision,y.snapshotId);
});
test('revoked admin cannot view or approve another proposal, and cannot retain authority via stale revision',async()=>{
 const {repo,owner,p,c,j}=await join(await setup({founderPlayer:true}));const grant=await repo.setAdmin(owner,c.id,j.revision,p.uid,true);
 const x=await repo.stage(owner,c.id,grant.revision,army(),'existing');const v=await repo.setAdmin(owner,c.id,x.campaignRevision,p.uid,false);
 await assert.rejects(repo.pendingRoster(p,c.id,x.snapshotId));await assert.rejects(repo.approve(p,c.id,x.campaignRevision,x.snapshotId));await assert.rejects(repo.approve(p,c.id,v.revision,x.snapshotId));
 assert.equal((await repo.read(p,c.id)).role,'player');assert.equal(v.audit.at(-1).action,'adminRevoked');
});
test('automatic initial requires trusted validator; replacements still need independent approval',async()=>{
 const s=await join(await setup({companyApproval:false}));let checked=0;
 const repo=s.R.createNarrativeRepository({db:s.m.db,assertOpen:s.m.assertOpen,clock:()=>now,validateInitial:async x=>{checked++;return x.roster.data.bc==='Minas_Tirith'&&x.actor.uid===s.p.uid}});
 await assert.rejects(repo.stage(s.p,s.c.id,s.j.revision,army('Mordor'),'new'));assert.equal((await repo.read(s.owner,s.c.id)).revision,s.j.revision);
 const a=await repo.stage(s.p,s.c.id,s.j.revision,army(),'new');assert.equal(a.status,'approved');assert.equal(checked,2);assert.equal((await repo.ownRoster(s.p,s.c.id)).revision,1);
 const b=await repo.stage(s.p,s.c.id,a.campaignRevision,army('Rohan'),'existing');assert.equal(b.status,'pending');assert.equal(checked,2);
 assert.equal((await repo.ownRoster(s.p,s.c.id)).revision,1);
 await repo.approve(s.owner,s.c.id,b.campaignRevision,b.snapshotId);assert.equal((await repo.ownRoster(s.p,s.c.id)).revision,2);
});
test('repository revokes invite and versions preparation graph under actual CAS',async()=>{
 const {repo,owner,p,c}=await setup();const i=await repo.issue(owner,c.id,c.revision,{hash,kind:'player',maxUses:1,expires:now+1000});const r=await repo.revokeInvite(owner,c.id,i.revision,hash);await assert.rejects(repo.join(p,c.id,r.revision,hash));
 const project=F.sample();project.revision=2;project.title='Titolo nuovo';
 const v=await repo.reviseProject(owner,c.id,r.revision,project);assert.equal(v.view.project.title,'Titolo nuovo');await assert.rejects(repo.reviseProject(owner,c.id,r.revision,project));
});
test('proposal CAS failure never makes unreferenced snapshot reviewable',async()=>{
 const {repo,m,owner,p,c,j}=await join(await setup());m.setFailure('campaign');await assert.rejects(repo.stage(p,c.id,j.revision,army(),'existing'));
 const entry=[...m.data.entries()].find(([k,v])=>JSON.parse(v).kind==='narrative-roster-candidate');assert.ok(entry);
 await assert.rejects(repo.pendingRoster(owner,c.id,entry[0]));await assert.rejects(repo.approve(owner,c.id,j.revision,entry[0]));
 assert.equal((await repo.read(owner,c.id)).proposals.length,0);
});
test('test discovery index is paged at five and bounded without deleting old entries',async()=>{
 const {repo,m,owner,c}=await setup();
 const [id,raw]=[...m.data.entries()].find(([k,v])=>JSON.parse(v).kind==='narrative-index');
 const v=JSON.parse(raw);v.ids.push(...Array.from({length:31},(_,i)=>(i+1).toString(16).padStart(32,'0')));m.data.set(id,JSON.stringify(v));
 const first=await repo.list(owner,0);assert.equal(first.next,5);assert.deepEqual(first.items.map(x=>x.id),[c.id]);
 assert.equal((await repo.list(owner,5)).next,10);assert.equal((await repo.list(owner,30)).next,null);
 await assert.rejects(repo.create(owner,'f'.repeat(32),settings(),F.sample()),/Limite temporaneo/);assert.equal(m.data.get(id),JSON.stringify(v));
});
