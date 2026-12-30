/* N3A emulator only — privilege boundary, REST ETag, denial checks.
 * No production credentials, no remote calls. */
import assert from 'node:assert/strict';
import {initializeApp,deleteApp} from 'firebase/app';
import {getAuth,connectAuthEmulator,createUserWithEmailAndPassword,sendEmailVerification,applyActionCode,reload} from 'firebase/auth';
import F from '../tests/campaign/narrative-fixtures.js';
import {remoteProject,projectView,reviseProject,serializeStory,parseStory} from '../src/campaign-story-domain.mjs';
import {createNarrativeRepository} from '../src/campaign-story-repository.mjs';
import C from '../www/js/campaign-company.js';
import {createNarrativeMembership,issueNarrativeInvite,joinNarrativeMembership,revokeNarrativeInvite,narrativeMembershipView,serializeNarrativeMembership,parseNarrativeMembership} from '../src/campaign-story-membership.mjs';
const h=process.env.FIREBASE_DATABASE_EMULATOR_HOST,a=process.env.FIREBASE_AUTH_EMULATOR_HOST;
if(!/^127\.0\.0\.1:\d+$/.test(h)||!/^127\.0\.0\.1:\d+$/.test(a))throw Error('Loopback only');
for(const n of ['HTTP_PROXY','http_proxy','HTTPS_PROXY','https_proxy'])delete process.env[n];
const ns='demo-bc-campaign-default-rtdb',cfg={apiKey:'fake-api-key',projectId:'demo-bc-campaign',databaseURL:'http://'+h+'/?ns='+ns};
const apps=[],checks=[];
const ok=(v,label)=>{assert.ok(v,label);checks.push(label)};
async function user(name){
 const app=initializeApp(cfg,name);apps.push(app);
 const auth=getAuth(app);connectAuthEmulator(auth,'http://'+a,{disableWarnings:true});
 const email=name+'@example.test';
 const {user}=await createUserWithEmailAndPassword(auth,email,'test-only-password');
 await sendEmailVerification(user);
 const codes=await (await fetch('http://'+a+'/emulator/v1/projects/demo-bc-campaign/oobCodes')).json();
 await applyActionCode(auth,codes.oobCodes.find(c=>c.email===email).oobCode);await reload(user);
 return {email,uid:user.uid,token:await user.getIdToken(true)};
}
async function rest(path,token,{method='GET',body,etag,readEtag=false}={}){
 const url='http://'+h+'/'+path+'.json?ns='+ns+(token==='owner'||!token?'':'&auth='+encodeURIComponent(token));
 return fetch(url,{method,headers:{'Content-Type':'application/json',...(token==='owner'?{Authorization:'Bearer owner'}:{}),...(etag?{'if-match':etag}:{}),...(readEtag?{'X-Firebase-ETag':'true'}:{})},body:body===undefined?undefined:JSON.stringify(body)});
}
const path='campaignStoryV1/'+'e'.repeat(32),other='campaignStoryV1/'+'f'.repeat(32);
const denied=async(p,t,opts,label)=>{const r=await rest(p,t,opts);ok([401,403].includes(r.status),label+' HTTP '+r.status)};
const context=(u,admin=false)=>({uid:u.uid,verified:true,allowlisted:true,accountClosed:false,member:{state:'active',kind:'player',admin}});
try{
 const [A,B,G,S,X]=await Promise.all(['story-admin','story-player','story-gear-service','story-narrative-service','story-outsider'].map(user));
 const conf={a:A.email,b:B.email,g:G.uid}; // n deliberately absent initially
 ok((await rest('testAccess','owner',{method:'PUT',body:conf})).ok,'Owner provisions existing test UID slots');
 await denied(path,S.token,{},'Unprovisioned narrative service cannot read');
 await denied(path,S.token,{method:'PUT',body:{x:1}},'Unprovisioned narrative service cannot write');
 ok((await rest('testAccess','owner',{method:'PUT',body:{...conf,n:S.uid}})).ok,'Separate narrative UID provisioned only in emulator');
 const state={project:remoteProject(F.sample()),history:[],revision:1};
 const payload=serializeStory(state);
 const empty=await rest(path,S.token,{readEtag:true});ok(empty.ok&&await empty.json()===null,'Narrative service reads individual empty path');
 const tag=empty.headers.get('etag');ok(!!tag,'RTDB provides ETag');
 ok((await rest(path,S.token,{method:'PUT',body:payload,etag:tag})).ok,'CAS initial write accepted');
 for(const [name,u] of [['admin',A],['player',B],['gear',G],['outsider',X]]){
  await denied(path,u.token,{},name+' cannot read full graph directly');
  await denied(path+'/project/nodes/0',u.token,{},name+' cannot read child graph directly');
  await denied(path,u.token,{method:'PUT',body:payload},name+' cannot write project');
 }
 await denied(path,null,{},'Unauthenticated read refused');
 await denied('campaignStoryV1',S.token,{},'Service cannot list projects');
 await denied('testAccess',S.token,{},'Narrative service cannot read allowlist');
 await denied('testAccess/n',S.token,{method:'PUT',body:A.uid},'Narrative service cannot reassign its privileges');
 await denied('campaignCloudV1/'+'e'.repeat(32),S.token,{},'Narrative service cannot read ordinary campaign');
 await denied('campaignCloudV1/'+'e'.repeat(32),S.token,{method:'PUT',body:{meta:{status:'active'}}},'Narrative service cannot write ordinary campaign');
 await denied('accountBackups/'+A.uid,S.token,{},'Narrative service cannot read personal backup');
 await denied('accountBackups/'+A.uid,S.token,{method:'PUT',body:{closed:true}},'Narrative service cannot write personal backup');
 const marker=await rest('accountBackups/'+A.uid+'/closed',S.token);
 ok(marker.ok&&await marker.json()===null,'N3C2B4 narrative service reads only terminal marker');
 await denied('accountBackups/'+A.uid+'/payload',S.token,{},'N3C2B4 narrative service cannot read payload');
 await denied('accountBackups/'+A.uid+'/closed',S.token,{method:'PUT',body:true},'N3C2B4 service cannot forge terminal marker');
 await denied('accountBackups/'+A.uid+'/closed',B.token,{},'N3C2B4 ordinary player cannot read another marker');
 await denied('campaignStoryV1/not-a-campaign-id',S.token,{method:'PUT',body:payload},'Invalid campaign ID refused');
 await denied(path,S.token,{method:'DELETE'},'Service cannot delete campaign record');
 await denied(path,S.token,{method:'PUT',body:state},'Service rejects structured object payload');
 await denied(path,S.token,{method:'PUT',body:'x'.repeat(327681)},'Service rejects oversized payload');
 await denied(path+'/project',S.token,{method:'PUT',body:'fake'},'Service cannot patch child of canonical string');
 const before=await rest(path,S.token,{readEtag:true}),stored=parseStory(await before.json()),rev=before.headers.get('etag');
 ok(stored.revision===1&&!!rev,'Stored canonical project read');
 ok(stored.history.length===0&&stored.project.nodes.find(n=>n.id==='ponte').aggregation.threshold===null,'RTDB round-trip preserves empty history and null threshold');
 const player=projectView(context(B),stored.project,stored.history),admin=projectView(context(A,true),stored.project,stored.history);
 ok(player.nodes.length===1&&!JSON.stringify(player).includes('Il ponte delle nebbie'),'Server helper progressive view excludes future');
 ok(admin.project.nodes.length===6,'Server helper admin full graph');
 const next={...stored,revision:2,project:reviseProject(context(A,true),stored.project,F.cases.revisionFuture(),stored.history)};
 const alternative=F.cases.revisionFuture();F.node(alternative,'luce').title='Un nuovo giorno diverso';
 const competing={...next,project:reviseProject(context(A,true),stored.project,alternative,stored.history)};
 const pair=await Promise.all([rest(path,S.token,{method:'PUT',body:serializeStory(next),etag:rev}),rest(path,S.token,{method:'PUT',body:serializeStory(competing),etag:rev})]);
 ok(pair.filter(r=>r.ok).length===1&&pair.filter(r=>r.status===412).length===1,'Concurrent CAS requests: exactly one accepted');
 const latest=parseStory(await (await rest(path,S.token)).json());
 ok(latest.revision===2,'Exactly one revision stored');
 ok(await (await rest(other,S.token)).json()===null,'Second campaign untouched');
 // N3C1 — another record type uses the same restricted namespace.
 const cid='a'.repeat(32),membershipPath='campaignStoryV1/'+cid,now=100000,hash='b'.repeat(64);
 const authA=context(A,true),authB=context(B);
 const membership=createNarrativeMembership(cid,authA,{limit:1,founderPlayer:false,spectators:false,lateJoin:false,companyApproval:true,companies:'both',replacementAllowed:true},F.sample());
 const invitation=issueNarrativeInvite(membership,1,authA,{hash,kind:'player',maxUses:1,expires:now+1000},now);
 const free=await rest(membershipPath,S.token,{readEtag:true});
 ok(free.ok&&await free.json()===null,'N3C1 separate membership path initially empty');
 ok((await rest(membershipPath,S.token,{method:'PUT',body:serializeNarrativeMembership(invitation),etag:free.headers.get('etag')})).ok,'N3C1 canonical record persisted');
 const storedMembership=await rest(membershipPath,S.token,{readEtag:true});
 const source=parseNarrativeMembership(await storedMembership.json()),lease=storedMembership.headers.get('etag');
 ok(source.mode==='narrative'&&source.members[0].company===null&&source.invites[0].uses===0&&!!lease,'N3C1 round-trip, mode and null references preserved');
 const joined=joinNarrativeMembership(source,source.revision,authB,hash,now),revoked=revokeNarrativeInvite(source,source.revision,authA,hash);
 const competingMembership=await Promise.all([rest(membershipPath,S.token,{method:'PUT',body:serializeNarrativeMembership(joined),etag:lease}),rest(membershipPath,S.token,{method:'PUT',body:serializeNarrativeMembership(revoked),etag:lease})]);
 ok(competingMembership.filter(r=>r.ok).length===1&&competingMembership.filter(r=>r.status===412).length===1,'N3C1 join versus revoke CAS: one winner');
 const newMembership=parseNarrativeMembership(await(await rest(membershipPath,S.token)).json());
 ok(newMembership.revision===3,'N3C1 only one revision persisted');
 if(newMembership.members.length===2){
  const view=narrativeMembershipView(newMembership,authB);
  ok(view.view.nodes.length===1&&!JSON.stringify(view).includes(hash)&&newMembership.invites[0].uses===1,'N3C1 granted membership projection restricted');
 } else {
  assert.throws(()=>narrativeMembershipView(newMembership,authB));
  assert.throws(()=>joinNarrativeMembership(newMembership,newMembership.revision,authB,hash,now));
  ok(!newMembership.invites[0].enabled,'N3C1 revoked invite refuses membership');
 }
 await denied(membershipPath,A.token,{},'N3C1 admin cannot read private record directly');
 await denied(membershipPath,B.token,{method:'PUT',body:serializeNarrativeMembership(joined)},'N3C1 player cannot forge membership record');
 ok(parseStory(await(await rest(path,S.token)).json()).revision===2,'N3C1 prior record unchanged');
 // N3C2A — actual adapter on the existing private ETag namespace.
 const privateDb={
  async get(id){const r=await rest('campaignStoryV1/'+id,S.token,{readEtag:true});assert.ok(r.ok);return {raw:await r.json(),etag:r.headers.get('etag')}},
  async put(id,raw,etag){const r=await rest('campaignStoryV1/'+id,S.token,{method:'PUT',body:raw,etag});if(r.status===412)throw Object.assign(Error('CAS'),{status:409});assert.ok(r.ok)}
 };
 const verifyOpen=async actor=>{const u=[A,B].find(x=>x.uid===actor.uid);assert.ok(u);const r=await rest('accountBackups/'+u.uid+'/closed',u.token);assert.ok(r.ok&&await r.json()===null)};
 const repository=createNarrativeRepository({db:privateDb,assertOpen:verifyOpen,clock:()=>now});
 const cfg2={limit:2,founderPlayer:false,spectators:false,lateJoin:false,companyApproval:true,companies:'both',replacementAllowed:true};
 const created=await repository.create(authA,'1'.repeat(32),cfg2,F.sample());
 ok(created.mode==='narrative'&&created.id!==cid,'N3C2A separate campaign persisted');
 const reopened=createNarrativeRepository({db:privateDb,assertOpen:verifyOpen,clock:()=>now});
 ok((await reopened.list(authA)).items.some(x=>x.id===created.id),'N3C2A account index recovered across instances');
 await assert.rejects(reopened.read(authB,created.id));
 ok((await reopened.list(authB)).items.length===0,'N3C2A other account does not discover campaign');
 const invite=await repository.issue(authA,created.id,created.revision,{hash:'2'.repeat(64),kind:'player',maxUses:1,expires:now+1000});
 const enlisted=await repository.join(authB,created.id,invite.revision,'2'.repeat(64));
 ok((await reopened.list(authB)).items.some(x=>x.id===created.id),'N3C2A joined campaign discoverable');
 const army=C.starter('Esercito sintetico','Minas_Tirith');
 const candidate=await repository.stage(authB,created.id,enlisted.revision,army,'existing');
 army.data.infl=999;await assert.rejects(repository.ownRoster(authB,created.id));
 ok(true,'N3C2A candidate not authoritative before approval');
 const applied=await repository.approve(authA,created.id,candidate.campaignRevision,candidate.snapshotId);
 const copy=await reopened.ownRoster(authB,created.id);
 ok(copy.side==='good'&&copy.roster.data.infl!==999&&copy.revision===1,'N3C2A persisted independent approved copy');
 await denied('campaignStoryV1/'+candidate.snapshotId,B.token,{},'N3C2A player cannot read private snapshot directly');
 await denied('campaignStoryV1/'+candidate.snapshotId,A.token,{method:'PUT',body:'forged'},'N3C2A admin cannot overwrite private snapshot directly');
 await assert.rejects(repository.stage(authB,created.id,applied.revision,C.starter('Male','Mordor'),'existing'));
 ok(true,'N3C2A opposite side replacement refused');
 const replacement=await repository.stage(authB,created.id,applied.revision,C.starter('Bene','Rohan'),'existing');
 const beforeCopy=(await privateDb.get(candidate.snapshotId)).raw;
 await repository.approve(authA,created.id,replacement.campaignRevision,replacement.snapshotId);
 ok((await reopened.ownRoster(authB,created.id)).revision===2&&(await privateDb.get(candidate.snapshotId)).raw===beforeCopy,'N3C2A same side replacement and old snapshot intact');
 ok(parseStory(await(await rest(path,S.token)).json()).revision===2,'N3C2A older narrative record unchanged');
 // N3C2B — proposal, audit and role changes on actual private persistence.
 const last=await reopened.read(authA,created.id);
 const grant=await repository.setAdmin(authA,created.id,last.revision,B.uid,true);
 ok((await reopened.read(authB,created.id)).role==='admin','N3C2B founder grants second administrator');
 const pending=await repository.stage(authB,created.id,grant.revision,C.starter('Bene nuova','Rivendell'),'existing');
 ok((await reopened.pendingRoster(authA,created.id,pending.snapshotId)).roster.name==='Bene nuova','N3C2B pending copy review after reconnect');
 await assert.rejects(repository.approve(authB,created.id,pending.campaignRevision,pending.snapshotId));
 ok(true,'N3C2B self-approval denied even for administrator');
 const roleRevoked=await repository.setAdmin(authA,created.id,pending.campaignRevision,B.uid,false);
 ok((await reopened.read(authB,created.id)).role==='player','N3C2B revocation persisted');
 await assert.rejects(repository.approve(authB,created.id,roleRevoked.revision,pending.snapshotId));
 const decisions=await Promise.allSettled([repository.approve(authA,created.id,roleRevoked.revision,pending.snapshotId),repository.review(authA,created.id,roleRevoked.revision,pending.snapshotId,'rejected','Test rifiuto')]);
 ok(decisions.filter(x=>x.status==='fulfilled').length===1,'N3C2B concurrent decisions: one CAS winner');
 const afterDecision=await reopened.read(authA,created.id);
 ok(afterDecision.proposals.length===0&&['approved','rejected'].includes(afterDecision.audit.at(-1).action),'N3C2B decision and audit persisted together');
 ok(!('audit' in await reopened.read(authB,created.id)),'N3C2B audit not exposed to ordinary player');

 // N3C2B2 HTTP transport exercises real emulator ETags and account marker.
 const {createMembershipHandler}=await import('../workers/campaign-story/membership-handler.mjs');
 const apiOrigin='https://test.invalid';
 const api=createMembershipHandler({db:privateDb,origin:apiOrigin,clock:()=>now,identity:{
  verify:async token=>{const u=[A,B].find(x=>x.token===token);assert.ok(u);return {uid:u.uid}},
  assertOpen:async(uid,token)=>{const u=[A,B].find(x=>x.uid===uid&&x.token===token);assert.ok(u);await verifyOpen(u)},
  readClosed:async uid=>{const r=await rest('accountBackups/'+uid+'/closed',S.token);assert.ok(r.ok);const value=await r.json();assert.ok(value===null||value===true);return value===true}
 }});
 const call=async(u,body)=>{const r=await api(new Request('https://worker.invalid/v2/narrative',{method:'POST',headers:{Origin:apiOrigin,Authorization:'Bearer '+u.token,'Content-Type':'application/json'},body:JSON.stringify(body)}));return {status:r.status,...await r.json()}};
 const nc=await call(A,{action:'create',requestId:'9'.repeat(32),settings:{...cfg2,companyApproval:false},project:F.sample()});
 ok(nc.status===200,'N3C2B2 authenticated create via HTTP adapter');
 const nid=nc.result.id;
 ok((await call(B,{action:'read',id:nid})).status===409,'N3C2B2 outsider cannot read');
 const ni=await call(A,{action:'invite',id:nid,revision:1,kind:'player',maxUses:1,hours:1});
 ok(ni.status===200,'N3C2B2 server-generated invitation');
 const nj=await call(B,{action:'join',code:ni.result.code});
 ok(nj.status===200&&nj.result.revision===3,'N3C2B2 join without client-supplied revision');
 const command=[0,1,2].map((index,i)=>({index,path:['Combat','Channeling','March'][i],name:''}));
 const ns=await call(B,{action:'stageNew',id:nid,revision:3,name:'Compagnia nuova',faction:'Minas_Tirith',command});
 ok(ns.status===200&&ns.result.status==='approved'&&ns.result.side==='good','N3C2B2 validated server starter persisted');
 const nr=await call(B,{action:'ownRoster',id:nid});
 ok(nr.status===200&&nr.result.roster.data.oro===4&&nr.result.roster.data.infl===0,'N3C2B2 actual saved starter reloaded');
 ok((await call(B,{action:'stageNew',id:nid,revision:4,name:'Forged',faction:'Minas_Tirith',command,oro:500})).status===400,'N3C2B2 forged resource field rejected');
 ok((await call(B,{action:'stageNew',id:nid,revision:4,name:'Wrong side',faction:'Mordor',command})).status===409,'N3C2B2 opposite faction replacement denied');
 ok((await call(B,{action:'ownRoster',id:nid})).result.roster.data.oro===4,'N3C2B2 original starter remains untouched');
 // N3C2B3: actual founded roster and imported portable review on emulator.
 ok(nr.result.roster.data.h.length===3&&nr.result.roster.data.h[0].rank==='Leader'&&nr.result.roster.data.h[1].g.ha.includes('Heroic Channeling'),'N3C2B3 foundation stored with true ranks and Path');
 const ic=await call(A,{action:'create',requestId:'8'.repeat(32),settings:cfg2,project:F.sample()});
 ok(ic.status===200,'N3C2B3 second narrative campaign for portable import');
 const iid=ic.result.id;
 const ii=await call(A,{action:'invite',id:iid,revision:1,kind:'player',maxUses:1,hours:1});
 ok(ii.status===200,'N3C2B3 import invitation');
 const ij=await call(B,{action:'join',code:ii.result.code});
 ok(ij.status===200,'N3C2B3 import membership');
 const own=JSON.parse(JSON.stringify(nr.result.roster));own.data.infl=7;own.data.h[0].xp=5;own.data.campaignHistory=[{id:'prior',date:'2026-12-29T12:00:00Z',scenario:'Chance Encounter',duration:1000,rating:45,score:[3,1],result:'w',influence:2,xp:5,units:[]}];
 const file={app:'lotr-bc-roster',version:1,armies:[own]};
 const ip=await call(B,{action:'stageExisting',id:iid,revision:3,file});
 ok(ip.status===200&&ip.result.status==='pending','N3C2B3 portable import pending independent review');
 const ir=await call(A,{action:'pendingRoster',id:iid,snapshotId:ip.result.snapshotId});
 ok(ir.status===200&&ir.result.roster.data.previousCampaignRecords.battles[0].id==='prior'&&!ir.result.roster.data.campaignHistory,'N3C2B3 previous history separate');
 const decision={action:'review',id:iid,revision:4,snapshotId:ip.result.snapshotId,decision:'approved',reason:''};
 ok((await call(B,decision)).status===409,'N3C2B3 applicant cannot approve own import');
 ok((await call(A,decision)).status===200,'N3C2B3 independent review persisted');
 const io=await call(B,{action:'ownRoster',id:iid});
 ok(io.status===200&&io.result.roster.data.infl===7&&io.result.roster.data.h[0].xp===5,'N3C2B3 imported roster reloaded');
 ok((await call(B,{action:'ownRoster',id:nid})).result.roster.data.infl===0,'N3C2B3 prior narrative campaign unaffected');
 // N3C2B4: actual rules, ownership, terminal states and independent JSON
 // admission with the ordinary new-company approval setting disabled.
 const third=await call(A,{action:'create',requestId:'7'.repeat(32),settings:{...cfg2,companyApproval:false},project:F.sample()});
 ok(third.status===200,'N3C2B4 campaign with automatic new company approval');
 const tid=third.result.id,tinvite=await call(A,{action:'invite',id:tid,revision:1,kind:'player',maxUses:1,hours:1});
 ok(tinvite.status===200&&(await call(B,{action:'join',code:tinvite.result.code})).status===200,'N3C2B4 third campaign membership');
 const imp=await call(B,{action:'stageExisting',id:tid,revision:3,file});
 ok(imp.status===200&&imp.result.status==='pending','N3C2B4 JSON always pending regardless of configuration');
 const approveImport={action:'review',id:tid,revision:4,snapshotId:imp.result.snapshotId,decision:'approved',reason:''};
 ok((await call(B,approveImport)).status===409&&(await call(A,approveImport)).status===200,'N3C2B4 independent approval enforced');
 const tl=await call(B,{action:'leave',id:tid,revision:5,target:B.uid,reason:''});
 ok(tl.status===200&&tl.result.left===true,'N3C2B4 withdrawal persists');
 ok((await call(B,{action:'read',id:tid})).status===409&&(await call(B,{action:'join',code:tinvite.result.code})).status===409,'N3C2B4 withdrawal revokes access and rejoining');
 const tadmin=await call(A,{action:'setAdmin',id:iid,revision:5,target:B.uid,enabled:true});
 ok(tadmin.status===200,'N3C2B4 target promoted before transfer');
 const offer=await call(A,{action:'offerOwnership',id:iid,revision:6,target:B.uid,reason:'Passaggio'});
 ok(offer.status===200&&offer.result.isOwner,'N3C2B4 current owner makes transfer offer');
 ok((await call(A,{action:'acceptOwnership',id:iid,revision:7})).status===409,'N3C2B4 only target may accept');
 const acceptance=await call(B,{action:'acceptOwnership',id:iid,revision:7});
 ok(acceptance.status===200&&acceptance.result.isOwner,'N3C2B4 confirmed target transfer persists');
 ok((await call(A,{action:'read',id:iid})).result.isOwner===false,'N3C2B4 former organizer no longer owner');
 const otherAdmin=await call(A,{action:'setAdmin',id:nid,revision:4,target:B.uid,enabled:true});
 ok(otherAdmin.status===200,'N3C2B4 recovery candidate administrator');
 ok((await call(B,{action:'recoverOwnership',id:nid,revision:5,reason:'Recupero'})).status===409,'N3C2B4 open founder cannot be recovered');
 // Provision terminal marker as emulator owner (not a service permission).
 ok((await rest('accountBackups/'+A.uid+'/closed','owner',{method:'PUT',body:true})).ok,'N3C2B4 terminal fixture set by emulator owner');
 const closedMark=await rest('accountBackups/'+A.uid+'/closed',S.token);
 ok(closedMark.ok&&await closedMark.json()===true,'N3C2B4 service reads terminal true');
 const recovery=await call(B,{action:'recoverOwnership',id:nid,revision:5,reason:'Fondatore cancellato'});
 ok(recovery.status===200&&recovery.result.isOwner&&recovery.result.members.find(x=>x.uid===A.uid).state==='closed','N3C2B4 verified recovery closes former owner');
 const retired=await call(B,{action:'closedMember',id:iid,revision:8,target:A.uid});
 ok(retired.status===200&&retired.result.members.find(x=>x.uid===A.uid).state==='closed','N3C2B4 closed former organizer reconciled');
 ok((await call(A,{action:'read',id:iid})).status!==200,'N3C2B4 closed actor denied');
 ok((await rest('testAccess','owner',{method:'PUT',body:conf})).ok,'Revoke separate service UID');
 await denied(path,S.token,{},'Revoked service read refused');
 await denied('accountBackups/'+A.uid+'/closed',S.token,{},'N3C2B4 revoked service cannot read terminal marker');
 await denied(path,S.token,{method:'PUT',body:payload},'Revoked service write refused');
 console.log('NARRATIVE PRIVATE STORE RULES: '+checks.length+' passed');
}catch(e){console.error('NARRATIVE PRIVATE STORE FAILED after '+checks.length,e);process.exitCode=1}
finally{await Promise.all(apps.map(deleteApp))}
