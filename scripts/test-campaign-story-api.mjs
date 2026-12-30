/* N3A emulator only — privilege boundary, REST ETag, denial checks.
 * No production credentials, no remote calls. */
import assert from 'node:assert/strict';
import {initializeApp,deleteApp} from 'firebase/app';
import {getAuth,connectAuthEmulator,createUserWithEmailAndPassword,sendEmailVerification,applyActionCode,reload} from 'firebase/auth';
import F from '../tests/campaign/narrative-fixtures.js';
import {createStoryHandler,StoryError} from '../workers/campaign-story/handler.mjs';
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
 ok((await rest('testAccess','owner',{method:'PUT',body:{a:A.email,b:B.email,g:G.uid}})).ok,'Revoke narrative service grant');
 await send(A,{action:'read',id:a.id},503);
 console.log('NARRATIVE WORKER EMULATOR API: '+checks.length+' passed');
}catch(e){console.error('NARRATIVE WORKER TEST FAILED after '+checks.length,e);process.exitCode=1}
finally{await Promise.all(apps.map(deleteApp))}

