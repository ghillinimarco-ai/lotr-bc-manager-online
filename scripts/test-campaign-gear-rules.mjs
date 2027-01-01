/* End-to-end validator protocol with remote test rules on loopback only.
 * Real Firebase SDK accounts and RTDB REST PATCH; no hosted credentials. */
import assert from 'node:assert/strict';
import {initializeApp,deleteApp} from 'firebase/app';
import {getAuth,connectAuthEmulator,createUserWithEmailAndPassword,sendEmailVerification,applyActionCode,reload} from 'firebase/auth';
import {getDatabase,connectDatabaseEmulator,ref,get,set,goOffline,onValue} from 'firebase/database';
import {createCampaignCloud} from '../src/campaign-cloud.mjs';
import company from '../www/js/campaign-company.js';
import {createHandler,HttpError} from '../workers/campaign-validator/handler.mjs';
import build from './build-campaign-validator.cjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const h=process.env.FIREBASE_DATABASE_EMULATOR_HOST,a=process.env.FIREBASE_AUTH_EMULATOR_HOST;
if(!/^127\.0\.0\.1:\d+$/.test(h)||!/^127\.0\.0\.1:\d+$/.test(a))throw Error('Loopback only');
for(const n of ['HTTP_PROXY','http_proxy','HTTPS_PROXY','https_proxy'])delete process.env[n];
const ns='demo-bc-campaign-default-rtdb',cfg={apiKey:'fake-api-key',projectId:'demo-bc-campaign',databaseURL:'http://'+h+'/?ns='+ns};
const apps=[],clients=[];
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'bc-gear-rules-')),file=path.join(temp,'engine.mjs');fs.writeFileSync(file,build.build());const engine=await import(pathToFileURL(file));
let checks=0;const ok=(value,message)=>{assert.ok(value,message);checks++;},eq=(x,y)=>{assert.deepEqual(x,y);checks++;};
async function user(name){
 const app=initializeApp(cfg,name);apps.push(app);const auth=getAuth(app);
 connectAuthEmulator(auth,'http://'+a,{disableWarnings:true});const email=name+'@example.test';
 const {user}=await createUserWithEmailAndPassword(auth,email,'test-only-password');
 await sendEmailVerification(user);
 const codes=await (await fetch('http://'+a+'/emulator/v1/projects/demo-bc-campaign/oobCodes')).json();
 await applyActionCode(auth,codes.oobCodes.find(c=>c.email===email).oobCode);await reload(user);const token=await user.getIdToken(true);
 const db=getDatabase(app);connectDatabaseEmulator(db,'127.0.0.1',Number(h.split(':')[1]));
 const cloud=createCampaignCloud(db,auth,user.uid);clients.push(cloud);
 await new Promise(resolve=>{const off=onValue(ref(db,'.info/connected'),s=>{if(s.val()){off();resolve();}})});
 return {db,cloud,email,uid:user.uid,token};
}
async function rest(p,token,method='GET',body){
 const url='http://'+h+'/'+p+'.json?ns='+ns+(token==='owner'?'':'&auth='+encodeURIComponent(token));
 return fetch(url,{method,headers:{'Content-Type':'application/json',...(token==='owner'?{Authorization:'Bearer owner'}:{})},body:body===undefined?undefined:JSON.stringify(body)});
}
const read=async(p,t)=>{const r=await rest(p,t);if(!r.ok)throw new HttpError(409,'RELOAD','Denied');return r.json();};
const put=async(p,b)=>ok((await rest(p,'owner','PUT',b)).ok);
const deny=async(p,t,b,method='PATCH')=>{const r=await rest(p,t,method,b);ok(!r.ok,'Expected rejection: '+p);};
const origin='https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site';
try{
 const A=await user('gear-allowed-a'),B=await user('gear-allowed-b'),S=await user('gear-service'),X=await user('gear-outsider');
 await put('testAccess',{a:A.email,b:B.email,g:S.uid});
 const cid=await A.cloud.create({name:'Gear isolated',founderPlayer:true,companyApproval:false},'A');
 const invite=await A.cloud.issueInvite(cid);await B.cloud.join(invite,'B');
 const army=company.starter('Sentinelle','Minas_Tirith',true),summary={name:army.name,faction:'Minas Tirith',rating:engine.rate(army.data),hasWanderer:false};
 await A.cloud.submitCompany(cid,army,summary,'existing');await B.cloud.submitCompany(cid,army,summary,'existing');await A.cloud.setAdmin(cid,B.uid,true);await B.cloud.reviewCompany(cid,A.uid,'approved');await A.cloud.reviewCompany(cid,B.uid,'approved');await A.cloud.setAdmin(cid,B.uid,false);await A.cloud.changeStatus(cid,'active');
 const cp='campaignCloudV1/'+cid,ap='rosters/'+A.uid,bp='rosters/'+B.uid,co='companies/'+A.uid;
 const old=await read(cp+'/'+ap,A.token),oldB=await read(cp+'/'+bp,B.token),record=await read(cp+'/'+co,A.token);
 const op={kind:'h',index:0,slot:'aw',position:0,expected:'',item:'Spear',currency:'oro'};
 const patch=(raw,rec,operation=op)=>{
  const r=JSON.parse(raw),next=engine.apply(r.data,operation),revision=rec.revision+1;
  return {[ap]:JSON.stringify({...r,data:next.data}),[co]:{...rec,revision,summary:{...rec.summary,rating:next.rating}},['meta/gear/'+A.uid+'/'+revision]:{'.sv':'timestamp'}};
 };
 const changes=patch(old,record);
 await deny(cp,A.token,changes);await deny(cp,B.token,changes);await deny(cp,X.token,changes);
 await deny(cp,S.token,{[ap]:changes[ap]});await deny(cp,S.token,{[co]:changes[co]});
 await deny(cp,S.token,{['meta/gear/'+A.uid+'/2']:{'.sv':'timestamp'}});
 await deny(cp,S.token,{[ap]:changes[ap],[co]:changes[co]}); // audit mandatory
 await deny(cp,S.token,{...changes,[co]:{...changes[co],revision:3}});
 await deny(cp,S.token,{...changes,[co]:{...changes[co],summary:{...changes[co].summary,name:'Altered'}}});
 await deny(cp,S.token,{...changes,[co]:{...changes[co],origin:'new'}});
 await deny(cp,S.token,{...changes,['middle/'+A.uid]:'[]'});
 await deny(cp,S.token,{...changes,['meta/status']:'archived'});
 await deny('testAccess/g',A.token,'evil','PUT');
 eq((await rest(cp+'/'+ap,S.token)).ok,false);
 eq((await rest('testAccess',S.token)).ok,false);
 // Actual worker handler; lookup and REST use only loopback test service.
 const handler=createHandler({origin,engine,identity:{verify:async token=>{
  const resp=await fetch('http://'+a+'/identitytoolkit.googleapis.com/v1/accounts:lookup?key=fake-api-key',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token})});
  if(!resp.ok)throw new HttpError(401,'AUTH','Denied');const u=(await resp.json()).users?.[0];
  if(!u||!u.emailVerified||u.localId===S.uid)throw new HttpError(401,'AUTH','Denied');return {uid:u.localId};
 }},db:{read,commit:async(p,b)=>{const r=await rest(p,S.token,'PATCH',b);if(!r.ok)throw new HttpError(409,'RELOAD','Denied');}}});
 const request=(token,revision,operation=op)=>new Request('https://worker.example/v1/equipment',{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({campaignId:cid,revision,operation})});
 const response=await handler(request(A.token,1));eq(response.status,200);eq((await response.json()).revision,2);
 eq((await A.cloud.getRoster(cid)).data.oro,army.data.oro-1);eq((await B.cloud.getCompany(cid,A.uid)).revision,2);
 eq(await read(cp+'/'+bp,B.token),oldB);eq(await read(cp+'/'+ap,A.token),changes[ap]);
 ok(Number.isFinite(await read(cp+'/meta/gear/'+A.uid+'/2',A.token)));
 await deny(cp,S.token,changes); // stale replay
 await deny(cp+'/meta/gear/'+A.uid+'/2',S.token,null,'PUT');
 await deny(cp+'/meta/gear/'+A.uid+'/2',S.token,{'.sv':'timestamp'},'PUT');
 // Another genuine operation, two requests on same base. One succeeds only.
 const purchase={...op,slot:'eq',item:'Backpack',currency:'infl'};
 const pair=await Promise.all([handler(request(A.token,2,purchase)),handler(request(A.token,2,purchase))]);
 eq(pair.map(r=>r.status).sort(),[200,409]);eq((await A.cloud.getCompany(cid)).revision,3);
 eq((await A.cloud.getRoster(cid)).data.infl,army.data.infl-1);
 const latest=await read(cp+'/'+ap,A.token),latestRec=await read(cp+'/'+co,A.token);
 const removal={...op,expected:'Spear',item:'',currency:'none'},pending=patch(latest,latestRec,removal);
 const appointment=await A.cloud.requestOfficial(cid,B.uid);await B.cloud.respondOfficial(appointment,'accepted');await A.cloud.reserveOfficial(appointment);
 eq((await handler(request(A.token,3,removal))).status,409);await deny(cp,S.token,pending);
 await B.cloud.cancelReservation(appointment);await A.cloud.cancelReservation(appointment);
 await A.cloud.changeStatus(cid,'suspended');
 await deny(cp,S.token,pending);
 eq((await handler(request(A.token,3,removal))).status,409);
 await A.cloud.changeStatus(cid,'active');
 await deny(cp,X.token,pending);
 // Revoking the configured technical UID disables the grant immediately.
 await put('testAccess/g',null);await deny(cp,S.token,pending);
 await put('testAccess/g',S.uid);
 await put('accountBackups/'+A.uid,{closed:true});await deny(cp,S.token,pending);
 eq((await handler(request(A.token,3,removal))).status,409);
 eq(await read(cp+'/'+bp,B.token),oldB);
 console.log('CAMPAIGN GEAR VALIDATOR REMOTE RULES: '+checks+' passed');
}finally{clients.forEach(c=>c.dispose());for(const app of apps){goOffline(getDatabase(app));await deleteApp(app);}fs.rmSync(temp,{recursive:true,force:true});}
process.exit(0);
