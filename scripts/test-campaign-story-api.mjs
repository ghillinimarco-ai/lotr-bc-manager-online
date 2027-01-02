import ratingSetup from '../www/js/online-setup.js';
/* N3A emulator only — privilege boundary, REST ETag, denial checks.
 * No production credentials, no remote calls. */
import assert from 'node:assert/strict';
import {initializeApp,deleteApp} from 'firebase/app';
import {getAuth,connectAuthEmulator,createUserWithEmailAndPassword,sendEmailVerification,applyActionCode,reload} from 'firebase/auth';
import F from '../tests/campaign/narrative-fixtures.js';
import {createMembershipHandler} from '../workers/campaign-story/membership-handler.mjs';
import {createStoryHandler,StoryError} from '../workers/campaign-story/handler.mjs';
import {createNarrativeRepository} from '../src/campaign-story-repository.mjs';
import {createNarrativeReservationRepository,narrativeActiveMembershipSupport,narrativeBattleMembershipSupport} from '../src/campaign-story-reservations.mjs';
import {createNarrativeBattleRepository} from '../src/campaign-story-battle-repository.mjs';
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
  put:async(id,raw,etag)=>{if(consentBarrier&&(!consentBarrier.key||consentBarrier.key===id)){const b=consentBarrier;if(++b.count===2)b.release();await b.ready;}const r=await rest('campaignStoryV1/'+id,S.token,{method:'PUT',body:raw,etag});if(r.status===412)throw new StoryError(409,'RELOAD','Conflict');if(!r.ok)throw new StoryError(503,'VERIFY','Denied')}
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
 // N4C2: internal battle repository on real isolated Firebase CAS.
 // The validator below is a synthetic fixture only, NOT an HTTP policy.
 const battle=createNarrativeBattleRepository({...opts,validatePost:async()=>true});
 const battlePrep=createNarrativeRepository({...opts,activeSupport:narrativeBattleMembershipSupport});
 const battleRes=createNarrativeReservationRepository({...opts,battleEnabled:true});
 let bv=await res.propose(ca,cid,av.revision,1,{goodUid:ca.uid,evilUid:cb.uid},{mode:'default'}),bid=bv.slots[0].id;
 bv=await res.consent(ca,cid,bv.revision,1,bid);bv=await res.consent(cb,cid,bv.revision,1,bid);
 const started=await battle.start(ca,cid,bv.revision,1,bid,'offline'),binding=started.binding;
 ok(JSON.parse((await db.get(cid)).raw).schema===3,'N4C2 opt-in schema3 same key');
 await assert.rejects(res.read(ca,cid));await assert.rejects(integrated.read(ca,cid));ok(true,'N4C2 legacy paths fail closed');
 const makePost=(copy,score)=>({id:bid,revision:1,text:JSON.stringify({...copy.data,infl:copy.data.infl+1,campaignHistory:[{id:'offline-'+bid,date:'2026-12-31T12:00:00Z',scenario:'Chance Encounter',duration:15,rating:100,score,result:score[0]>score[1]?'w':'l',influence:1,xp:2,units:[]}],campaignEvents:[]})});
 const as=await battle.readSetup(ca,cid,1,bid),bs=await battle.readSetup(cb,cid,1,bid);
 const ap=makePost(as.own,[7,2]),bp=makePost(bs.own,[2,7]);
 ok(as.binding.good.snapshotId===ga.snapshotId&&bs.binding.evil.snapshotId===ev.snapshotId,'N4C2 verified frozen setup copies');
 let rd;const readyD=new Promise(r=>{rd=r});consentBarrier={key:cid,count:0,ready:readyD,release:rd};const td=setTimeout(rd,5000);
 const dr=await Promise.allSettled([battle.declareOffline(ca,cid,started.revision,1,bid,ap),battle.declareOffline(cb,cid,started.revision,1,bid,bp)]);clearTimeout(td);consentBarrier=null;
 ok(dr.filter(x=>x.status==='fulfilled').length===1&&dr.some(x=>x.status==='rejected'&&x.reason?.status===409),'N4C2 actual ETag declaration race');
 let final=await battle.read(ca,cid,1,bid);
 final=await battle.declareOffline(final.confirmations.good===null?ca:cb,cid,final.revision,1,bid,final.confirmations.good===null?ap:bp);
 ok(final.result.goodPoints===7&&final.result.evilPoints===2&&(await battle.readCampaign(ca,cid)).results.confirmed===1,'N4C2 frozen official result');
 let rp;const readyP=new Promise(r=>{rp=r});consentBarrier={key:cid,count:0,ready:readyP,release:rp};const tp=setTimeout(rp,5000);
 const pr=await Promise.allSettled([battle.commitPost(ca,cid,final.revision,1,bid,ap),battle.commitPost(cb,cid,final.revision,1,bid,bp)]);clearTimeout(tp);consentBarrier=null;
 ok(pr.filter(x=>x.status==='fulfilled').length===1&&pr.some(x=>x.status==='rejected'&&x.reason?.status===409),'N4C2 actual ETag independent receipt race');
 const ac=await battle.read(ca,cid,1,bid),bc=await battle.read(cb,cid,1,bid);
 ok(Number(!!ac.ownReceipt)+Number(!!bc.ownReceipt)===1,'N4C2 only one receipt committed');
 ok((await battleRes.read(ca,cid)).ownLock===(ac.ownReceipt?null:bid)&&(await battleRes.read(cb,cid)).ownLock===(bc.ownReceipt?null:bid),'N4C2 release only own lock');
 await battle.commitPost(ac.ownReceipt?cb:ca,cid,ac.revision,1,bid,ac.ownReceipt?bp:ap);
 ok((await battlePrep.read(ca,cid)).ownCompany.revision===2&&(await battlePrep.read(cb,cid)).ownCompany.revision===2&&(await battleRes.read(ca,cid)).slots[0].status==='completed','N4C2 both revisions and completion');
 const ah=await battle.readOwnHistory(ca,cid,1,bid);
 ok(ah.battle.id==='offline-'+bid&&(await battle.commitPost(ca,cid,final.revision,1,bid,ap)).ownReceipt.historyId===ah.receipt.historyId,'N4C2 verified history, exact replay');
 ok((await db.get(ga.snapshotId)).raw===rawA.raw&&(await db.get(ev.snapshotId)).raw===rawB.raw,'N4C2 previous copies unchanged');
 for(const k of [cid,ah.receipt.snapshotId,ah.receipt.historyId]){
  const rr=await rest('campaignStoryV1/'+k,A.token),wr=await rest('campaignStoryV1/'+k,A.token,{method:'PUT',body:(await db.get(k)).raw});
  ok([401,403].includes(rr.status)&&[401,403].includes(wr.status),'N4C2 private campaign/copy/history protected by existing rules');
 }
 // N4C3A gated HTTP reader on the same real schema3 record.
 const offlineHttp=createMembershipHandler({origin,db,activeEnabled:true,offlineBattleEnabled:true,onlineBattleEnabled:true,identity:{
  verify:async token=>{const u=actors.get(token);if(!u||u===S)throw new StoryError(401,'AUTH','Invalid');return {uid:u.uid}},
  assertOpen:async(uid,token)=>{const u=actors.get(token);if(u?.uid!==uid)throw new StoryError(403,'ACCESS','Denied');const r=await rest('accountBackups/'+uid+'/closed',token);if(!r.ok||await r.json()!==null)throw new StoryError(403,'ACCESS','Denied')},
  readClosed:opts.readClosed
 }});
 const sendOffline=async(u,payload)=>offlineHttp(new Request('https://isolated.invalid/v2/narrative',{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+u.token,'Content-Type':'application/json'},body:JSON.stringify(payload)}));
 const httpHistory=await sendOffline(A,{action:'battleHistory',id:cid,number:1,matchId:bid});
 ok(httpHistory.status===200&&(await httpHistory.json()).result.receipt.historyId===ah.receipt.historyId,'N4C3A gated HTTP authenticated history');
 const httpRead=await sendOffline(B,{action:'read',id:cid});
 ok(httpRead.status===200&&(await httpRead.json()).result.offlineBattleEnabled===true,'N4C3A gated schema3 campaign read');
 ok((await sendOffline(B,{action:'prepareBattleOffline',id:cid,number:1,matchId:bid})).status===409,'N4C3A cannot reprepare completed post');
 ok((await sendOffline(X,{action:'readBattle',id:cid,number:1,matchId:bid})).status===403,'N4C3A outsider refused');
 // N4C3B — private online room with real database ETag, using two
 // authenticated clients and the immutable booking of the second slot.
 let ov=await battleRes.read(ca,cid);
 ov=await battleRes.propose(ca,cid,ov.revision,2,{goodUid:ca.uid,evilUid:cb.uid},{mode:'default'});const omid=ov.slots[1].id;
 ov=await battleRes.consent(ca,cid,ov.revision,2,omid);ov=await battleRes.consent(cb,cid,ov.revision,2,omid);
 const oa={id:cid,number:2,matchId:omid};
 const online=async(u,payload,status=200)=>{const r=await sendOffline(u,payload);ok(r.status===status,'N4C3B '+payload.action+' HTTP '+r.status);return (await r.json()).result};
 const ost=await online(A,{action:'startOnlineBattle',...oa,revision:ov.revision});
 const oh=await online(A,{action:'openBattleRoom',...oa}),og=await online(B,{action:'openBattleRoom',...oa});
 const os={...oa,roomId:oh.roomId};
 ok(oh.roomId===og.roomId&&oh.roomId!==omid&&oh.binding.good.revision===2,'N4C3B room fixed to advanced copies');
 await online(B,{action:'roomSync',...os});
 let o=await online(A,{action:'roomSync',...os});ok(o.state.guestOnline,'N4C3B presence');
 const oc=async(u,command,args=[],status=200)=>online(u,{action:'roomCommand',...os,roomRevision:o.revision,command,args},status);
 o=await oc(A,'startSetup');const oid=o.state.setup.id;
 const delta=o.state.hostCompany.rating-o.state.guestCompany.rating,chooser=Math.abs(delta)<15?A:delta<0?A:B;
 const gap=Math.abs(delta),low=delta<0?o.state.hostCompany:o.state.guestCompany;
 if(gap<15)o=await oc(chooser,'selectAdvantage',[oid,'none','']);
 else{
  const useWd=!low.hasWanderer&&gap>=70&&(gap-70)%15<gap%15;
  const count={infl:Math.floor((gap-(useWd?70:0))/15),wd:useWd?1:0};
  const wire=ratingSetup.encode(gap,count,'',useWd?ratingSetup.wanderers[0]:'');
  await oc(chooser,'selectAdvantage',[oid,'infl',''],409);
  await oc(chooser,'selectAdvantage',[oid,'multi',JSON.stringify([gap,0,0,0,0,0,0])],409);
  await oc(chooser===A?B:A,'selectAdvantage',[oid,'multi',wire],409);
  o=await oc(chooser,'selectAdvantage',[oid,'multi',wire]);
  ok(o.state.setup.advantage.c===ratingSetup.plan(gap,low.hasWanderer,count,true).target,'N4C3B maximal rating budget');
 }
 await oc(A,'selectScenario',[oid,'manual',2],409);o=await oc(A,'selectScenario',[oid,'manual',1]);
 o=await oc(A,'confirmSetup',[oid]);o=await oc(B,'confirmSetup',[oid]);o=await oc(A,'startMatch',[oid,'up',0]);
 const raceRoom=await Promise.all([sendOffline(A,{action:'roomCommand',...os,roomRevision:o.revision,command:'scoreCriterion',args:[0,3]}),sendOffline(B,{action:'roomCommand',...os,roomRevision:o.revision,command:'scoreCriterion',args:[2,2]})]);
 ok(raceRoom.map(x=>x.status).sort().join(',')==='200,409','N4C3B concurrent scores CAS one winner');
 o=await online(A,{action:'roomSync',...os});
 if(o.state.match.hostScore.points!==3)o=await oc(A,'scoreCriterion',[0,3]);
 if(o.state.match.guestScore.points!==2)o=await oc(B,'scoreCriterion',[2,2]);
 o=await oc(A,'confirmFinish');await online(A,{action:'confirmBattleOnline',...oa,revision:ost.revision},409);
 o=await oc(B,'confirmFinish');const rr=await online(B,{action:'readBattle',...oa});
 ok(rr.result.goodPoints===3&&rr.result.evilPoints===2,'N4C3B actual room final score persisted');
 const keyRoom=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('narrative-room-v1:'+os.roomId))),x=>x.toString(16).padStart(2,'0')).join('').slice(0,32);
 for(const u of [A,B,X]){const rd=await rest('campaignStoryV1/'+keyRoom,u.token),wr=await rest('campaignStoryV1/'+keyRoom,u.token,{method:'PUT',body:(await db.get(keyRoom)).raw});ok([401,403].includes(rd.status)&&[401,403].includes(wr.status),'N4C3B private room direct access denied')}
 // N5: use the actual Firebase ETag and already concluded online room.
 const journeyHttp=createMembershipHandler({origin,db,activeEnabled:true,offlineBattleEnabled:true,onlineBattleEnabled:true,resolutionEnabled:true,progressionEnabled:true,identity:{
  verify:async token=>{const u=actors.get(token);if(!u||u===S)throw new StoryError(401,'AUTH','Invalid');return {uid:u.uid}},
  assertOpen:async(uid,token)=>{const u=actors.get(token);if(u?.uid!==uid)throw new StoryError(403,'ACCESS','Denied');const r=await rest('accountBackups/'+uid+'/closed',token);if(!r.ok||await r.json()!==null)throw new StoryError(403,'ACCESS','Denied')},
  readClosed:opts.readClosed
 }});
 const travel=async(u,payload,status=200)=>{const r=await journeyHttp(new Request('https://isolated.invalid/v2/narrative',{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+u.token,'Content-Type':'application/json'},body:JSON.stringify(payload)}));ok(r.status===status,'N5 '+payload.action+' HTTP '+r.status);return (await r.json()).result};
 let journey=await travel(A,{action:'read',id:cid});
 journey=await travel(A,{action:'resolveFixture',id:cid,revision:journey.revision,number:3,matchId:null,kind:'excluded',reason:'Impossibile',goodPoints:null,evilPoints:null});
 ok(journey.view.current==='ponte'&&journey.pendingCount===2&&journey.chronicle[0].outcome==='good','N5 automatic transition via actual parent ETag');
 const historic=await travel(B,{action:'readBattle',...oa,nodeId:'passo'});ok(historic.result.goodPoints===3&&historic.revision===journey.revision,'N5 historical result');
 const reopened=await travel(B,{action:'openBattleRoom',...oa,nodeId:'passo'});ok(reopened.roomId===oh.roomId&&reopened.state.match.finish.host&&reopened.state.match.finish.guest,'N5 historical room recovery');
 const parent=JSON.parse((await db.get(cid)).raw),archive=parent.history[0].archiveId;
 ok(typeof (await db.get(archive)).raw==='string','N5 immutable archive staged before transition');
 for(const u of [A,B,X]){const rd=await rest('campaignStoryV1/'+archive,u.token),wr=await rest('campaignStoryV1/'+archive,u.token,{method:'PUT',body:(await db.get(archive)).raw});ok([401,403].includes(rd.status)&&[401,403].includes(wr.status),'N5 archive direct access denied')}
 const edit=F.copy(journey.view.project);edit.revision++;F.node(edit,'luce').title='Un nuovo giorno di pace';
 journey=await travel(A,{action:'revise',id:cid,revision:journey.revision,project:edit});ok(journey.projectRevision===1&&journey.view.project.revision===2,'N5 reached chapter stays frozen after future revision');
 ok((await rest('testAccess','owner',{method:'PUT',body:{a:A.email,b:B.email,g:G.uid}})).ok,'Revoke narrative service grant');
 await send(A,{action:'read',id:a.id},503);
 console.log('NARRATIVE WORKER EMULATOR API: '+checks.length+' passed');
}catch(e){console.error('NARRATIVE WORKER TEST FAILED after '+checks.length,e);process.exitCode=1}
finally{await Promise.all(apps.map(deleteApp))}


