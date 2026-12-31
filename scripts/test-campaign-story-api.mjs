/* N3A emulator only — privilege boundary, REST ETag, denial checks.
 * No production credentials, no remote calls. */
import assert from 'node:assert/strict';
import {initializeApp,deleteApp} from 'firebase/app';
import {getAuth,connectAuthEmulator,createUserWithEmailAndPassword,sendEmailVerification,applyActionCode,reload} from 'firebase/auth';
import F from '../tests/campaign/narrative-fixtures.js';
import {createMembershipHandler} from '../workers/campaign-story/membership-handler.mjs';
import {createStoryHandler,StoryError} from '../workers/campaign-story/handler.mjs';
import {createNarrativeRepository} from '../src/campaign-story-repository.mjs';
import {createNarrativeReservationRepository,narrativeActiveMembershipSupport} from '../src/campaign-story-reservations.mjs';
import C from '../www/js/campaign-company.js';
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

const origin='https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site';
try{
 const [A,B,G,S,X]=await Promise.all(['api-story-admin','api-story-player','api-story-gear','api-story-service','api-story-outsider'].map(user));
 const conf={a:A.email,b:B.email,g:G.uid,n:S.uid};
 ok((await rest('testAccess','owner',{method:'PUT',body:conf})).ok,'Provision emulator identities only');
 const actors=new Map([A,B,X,G,S].map(u=>[u.token,u]));
 const handler=createStoryHandler({origin,identity:{
  verify:async token=>{const u=actors.get(token);if(!u||u===S)throw new StoryError(401,'AUTH','Invalid');return {uid:u.uid}},
  assertOpen:async(uid,token)=>{const r=await rest('accountBackups/'+uid+'/closed',token);if(!r.ok||await r.json()!==null)throw new StoryError(403,'ACCESS','Denied')}
 },db:{
  get:async id=>{const r=await rest('campaignStoryV1/'+id,S.token,{readEtag:true});if(!r.ok)throw new StoryError(503,'VERIFY','Denied');return {raw:await r.json(),etag:r.headers.get('etag')}},
  put:async(id,raw,etag)=>{const r=await rest('campaignStoryV1/'+id,S.token,{method:'PUT',body:raw,etag});if(r.status===412)throw new StoryError(409,'RELOAD','Conflict');if(!r.ok)throw new StoryError(503,'VERIFY','Denied')}
 }});
 const send=async(u,v,expected)=>{const r=await handler(new Request('https://isolated.invalid/v1/story',{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+u.token,'Content-Type':'application/json'},body:JSON.stringify(v)}));ok(r.status===expected,'Expected '+expected+' got '+r.status);return r.json()};
 const a=await send(A,{action:'create',project:F.sample()},201),b=await send(A,{action:'create',project:F.sample()},201);
 ok(a.id!==b.id&&a.view.project.nodes.length===6,'Two projects and full admin view');
 const old=(await (await rest('campaignStoryV1/'+b.id,S.token)).json());
 await send(B,{action:'read',id:a.id},404);await send(X,{action:'read',id:a.id},403);await send(G,{action:'read',id:a.id},403);await send(S,{action:'read',id:a.id},401);
 const i=await send(A,{action:'invite',id:a.id,revision:a.revision},200);
 await send(B,{action:'join',code:a.id+'.'+'f'.repeat(32)},404);
 const j=await send(B,{action:'join',code:i.code},200);ok(j.view.nodes.length===1&&!JSON.stringify(j).includes('Il ponte delle nebbie'),'No future spoilers');
 await send(B,{action:'join',code:i.code},404);
 await send(B,{action:'revise',id:a.id,revision:j.revision,project:F.cases.revisionFuture()},404);
 await send(A,{action:'revise',id:a.id,revision:j.revision,project:F.cases.revisionReached()},422);
 const req={action:'revise',id:a.id,revision:j.revision,project:F.cases.revisionFuture()};
 const raw=()=>handler(new Request('https://isolated.invalid/v1/story',{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+A.token,'Content-Type':'application/json'},body:JSON.stringify(req)}));
 const rs=await Promise.all([raw(),raw()]);ok(rs.map(r=>r.status).sort().join(',')==='200,409','One concurrent commit');
 const latest=await send(A,{action:'read',id:a.id},200);ok(latest.view.project.revision===2,'Persisted revision');
 ok((await (await rest('campaignStoryV1/'+b.id,S.token)).json())===old,'Other project unchanged');
 const player=await send(B,{action:'read',id:a.id},200);ok(player.view.nodes.length===1&&!JSON.stringify(player).includes('Un nuovo giorno di pace'),'Updated graph still private');
 for(const u of [A,B,G,X]){const r=await rest('campaignStoryV1/'+a.id,u.token);ok([401,403].includes(r.status),'Direct full graph refused')}
 ok((await rest('testAccess','owner',{method:'PUT',body:{...conf,b:'revoked@example.test'}})).ok,'Revoke player allowlist');
 await send(B,{action:'read',id:a.id},403);
 ok((await rest('testAccess','owner',{method:'PUT',body:conf})).ok,'Restore player allowlist');
 await send(A,{action:'archive',id:a.id,revision:latest.revision},200);await send(A,{action:'revise',id:a.id,revision:latest.revision+1,project:F.cases.revisionFuture()},409);
 await send(A,{action:'archive',id:b.id,revision:b.revision},200);
 // N4B1 internal repository, no new HTTP route, using the same actual ETag
 // adapter and the already authorized emulator identities. No remote calls.
 let consentBarrier=null;
 const db={
  get:async id=>{const r=await rest('campaignStoryV1/'+id,S.token,{readEtag:true});if(!r.ok)throw new StoryError(503,'VERIFY','Denied');return {raw:await r.json(),etag:r.headers.get('etag')}},
  put:async(id,raw,etag)=>{if(consentBarrier){const b=consentBarrier;if(++b.count===2)b.release();await b.ready;}const r=await rest('campaignStoryV1/'+id,S.token,{method:'PUT',body:raw,etag});if(r.status===412)throw new StoryError(409,'RELOAD','Conflict');if(!r.ok)throw new StoryError(503,'VERIFY','Denied')}
 };
 const actor=u=>({uid:u.uid,verified:true,allowlisted:true,accountClosed:false});
 const ca=actor(A),cb=actor(B);
 const opts={db,assertOpen:async actor=>{const u=[A,B].find(x=>x.uid===actor.uid);if(!u)throw Error('Denied');const r=await rest('accountBackups/'+u.uid+'/closed',u.token);if(!r.ok||await r.json()!==null)throw Error('Denied')},readClosed:async uid=>{const r=await rest('accountBackups/'+uid+'/closed',S.token);if(!r.ok)throw Error('Denied');return (await r.json())===true}};
 const prep=createNarrativeRepository(opts),res=createNarrativeReservationRepository(opts),pp=F.sample();
 F.node(pp,'passo').repeatPairs=true;
 const cfg2={limit:20,founderPlayer:true,spectators:false,lateJoin:false,companyApproval:true,companies:'both',replacementAllowed:true};
 let c=await prep.create(ca,'d'.repeat(32),cfg2,pp),cid=c.id;
 c=await prep.issue(ca,cid,c.revision,{hash:'1'.repeat(64),kind:'player',maxUses:1,expires:Date.now()+3600000});
 c=await prep.join(cb,cid,c.revision,'1'.repeat(64));c=await prep.setAdmin(ca,cid,c.revision,cb.uid,true);
 const ga=await prep.stage(ca,cid,c.revision,C.starter('Bene test','Minas_Tirith'),'existing');c=await prep.approve(cb,cid,ga.campaignRevision,ga.snapshotId);
 const ev=await prep.stage(cb,cid,c.revision,C.starter('Male test','Mordor'),'existing');c=await prep.approve(ca,cid,ev.campaignRevision,ev.snapshotId);
 const rawA=await db.get(ga.snapshotId),rawB=await db.get(ev.snapshotId);
 let v=await res.activate(ca,cid,c.revision);ok(v.status==='active'&&v.slots.length===3,'N4B active same campaign key');
 await assert.rejects(prep.reviseProject(ca,cid,v.revision,F.cases.revisionFuture()));ok(true,'N4B old preparation mutation refused');
 v=await res.propose(ca,cid,v.revision,1,{goodUid:ca.uid,evilUid:cb.uid},{mode:'default'});const mid=v.slots[0].id;
 let release;const ready=new Promise(r=>{release=r});consentBarrier={count:0,ready,release};const timeout=setTimeout(release,5000);
 const race=await Promise.allSettled([res.consent(ca,cid,v.revision,1,mid),res.consent(cb,cid,v.revision,1,mid)]);clearTimeout(timeout);consentBarrier=null;
 ok(race.filter(x=>x.status==='fulfilled').length===1&&race.some(x=>x.status==='rejected'&&x.reason?.status===409),'N4B actual ETag one consent wins');
 v=await res.read(ca,cid);v=await res.consent(v.slots[0].accept.good===null?ca:cb,cid,v.revision,1,mid);
 ok(v.slots[0].status==='reserved'&&(await res.read(ca,cid)).ownLock===mid&&(await res.read(cb,cid)).ownLock===mid,'N4B both locks reserved atomically');
 v=await res.propose(ca,cid,v.revision,2,{goodUid:ca.uid,evilUid:cb.uid},{mode:'default'});
 await assert.rejects(res.consent(ca,cid,v.revision,2,v.slots[1].id));ok(true,'N4B second slot cannot lock same company');
 for(const u of [A,B,X]){const rr=await rest('campaignStoryV1/'+cid,u.token);ok([401,403].includes(rr.status),'N4B active record direct read denied');const wr=await rest('campaignStoryV1/'+cid,u.token,{method:'PUT',body:(await db.get(cid)).raw});ok([401,403].includes(wr.status),'N4B active record direct write denied')}
 v=await res.cancel(ca,cid,v.revision,1,mid);ok(v.ownLock===mid,'N4B first cancellation keeps lock');v=await res.cancel(cb,cid,v.revision,1,mid);ok(v.slots[0].status==='open'&&v.ownLock===null&&(await res.read(ca,cid)).ownLock===null,'N4B mutual cancellation releases both');
 ok((await db.get(ga.snapshotId)).raw===rawA.raw&&(await db.get(ev.snapshotId)).raw===rawB.raw,'N4B immutable approved copies unchanged');
 await assert.rejects(res.consent(ca,cid,v.revision,1,mid));ok(true,'N4B cancelled match cannot replay');

 // N4B2A: same authenticated service adapter, no route changes.
 const integrated=createNarrativeRepository({...opts,activeSupport:narrativeActiveMembershipSupport});
 let joined=await integrated.read(ca,cid);
 ok(joined.status==='active'&&joined.slots[1].status==='proposed'&&(await integrated.list(ca)).items.some(x=>x.id===cid&&x.status==='active'),'N4B2 active discovery and unified read');
 const proposalId=joined.slots[1].id;
 await assert.rejects(integrated.stage(cb,cid,joined.revision,C.starter('Replacement','Mordor'),'existing'));ok(true,'N4B2 replacement blocked while proposed');
 let release2;const ready2=new Promise(r=>{release2=r});consentBarrier={count:0,ready:ready2,release:release2};const timeout2=setTimeout(release2,5000);
 const race2=await Promise.allSettled([integrated.setAdmin(ca,cid,joined.revision,cb.uid,false),res.consent(cb,cid,joined.revision,2,proposalId)]);clearTimeout(timeout2);consentBarrier=null;
 ok(race2.filter(x=>x.status==='fulfilled').length===1&&race2.some(x=>x.status==='rejected'&&x.reason?.status===409),'N4B2 actual ETag role vs consent one winner');
 joined=await integrated.read(ca,cid);
 if(joined.members.find(x=>x.uid===cb.uid).admin)joined=await integrated.setAdmin(ca,cid,joined.revision,cb.uid,false);
 if(joined.slots[1].accept.evil===null)await res.consent(cb,cid,joined.revision,2,proposalId);
 joined=await integrated.read(ca,cid);
 const former=await integrated.read(cb,cid);
 ok(joined.slots[1].id===proposalId&&joined.slots[1].accept.evil!==null&&joined.cancelled[0].id===mid&&former.role==='player'&&!former.members&&!former.cancelled,'N4B2 role and consent persist with historical cancellation and revoked visibility');
 await res.cancel(ca,cid,joined.revision,2,proposalId);
 joined=await integrated.read(ca,cid);
 ok(joined.slots[1].status==='open'&&joined.cancelled.length===2&&(await db.get(ga.snapshotId)).raw===rawA.raw&&(await db.get(ev.snapshotId)).raw===rawB.raw,'N4B2 cancellation and roster integrity after membership changes');
 // N4B2B: HTTP transport against the same real emulator-backed storage.
 const httpActive=createMembershipHandler({origin,db,activeEnabled:true,identity:{
  verify:async token=>{const u=actors.get(token);if(!u||u===S)throw new StoryError(401,'AUTH','Invalid');return {uid:u.uid}},
  assertOpen:async(uid,token)=>{const u=actors.get(token);if(u?.uid!==uid)throw new StoryError(403,'ACCESS','Denied');const r=await rest('accountBackups/'+uid+'/closed',token);if(!r.ok||await r.json()!==null)throw new StoryError(403,'ACCESS','Denied')},
  readClosed:opts.readClosed
 }});
 const sendActive=async(u,payload,expected)=>{const r=await httpActive(new Request('https://isolated.invalid/v2/narrative',{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+u.token,'Content-Type':'application/json'},body:JSON.stringify(payload)}));ok(r.status===expected,'N4B2B HTTP expected '+expected+' got '+r.status);return (await r.json()).result};
 let av=await sendActive(A,{action:'read',id:cid},200);
 ok(av.activeEnabled&&av.status==='active'&&av.pairOptions.length===1,'N4B2B authorized pairing options');
 await sendActive(X,{action:'read',id:cid},403);
 av=await sendActive(A,{action:'proposeFixture',id:cid,revision:av.revision,number:1,choice:{goodUid:ca.uid,evilUid:cb.uid},scenario:{mode:'default'}},200);
 const newMatch=av.slots[0].id;
 av=await sendActive(A,{action:'consentFixture',id:cid,revision:av.revision,number:1,matchId:newMatch},200);
 av=await sendActive(B,{action:'consentFixture',id:cid,revision:av.revision,number:1,matchId:newMatch},200);
 ok(av.ownLock===newMatch&&av.slots[0].status==='reserved'&&!av.members,'N4B2B authenticated player lock and privacy');
 av=await sendActive(B,{action:'cancelFixture',id:cid,revision:av.revision,number:1,matchId:newMatch,reason:''},200);
 av=await sendActive(A,{action:'cancelFixture',id:cid,revision:av.revision,number:1,matchId:newMatch,reason:''},200);
 ok(av.ownLock===null&&av.slots[0].status==='open'&&av.cancelled.length===3,'N4B2B HTTP mutual cancellation');
 ok((await rest('testAccess','owner',{method:'PUT',body:{a:A.email,b:B.email,g:G.uid}})).ok,'Revoke narrative service grant');
 await send(A,{action:'read',id:a.id},503);
 console.log('NARRATIVE WORKER EMULATOR API: '+checks.length+' passed');
}catch(e){console.error('NARRATIVE WORKER TEST FAILED after '+checks.length,e);process.exitCode=1}
finally{await Promise.all(apps.map(deleteApp))}


