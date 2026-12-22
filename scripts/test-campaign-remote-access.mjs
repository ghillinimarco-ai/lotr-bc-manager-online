import assert from 'node:assert/strict';
import {initializeApp,deleteApp} from 'firebase/app';
import {getAuth,connectAuthEmulator,createUserWithEmailAndPassword,sendEmailVerification,applyActionCode,reload} from 'firebase/auth';
import {getDatabase,connectDatabaseEmulator,ref,get,set,goOffline,onValue} from 'firebase/database';
import {createCampaignCloud} from '../src/campaign-cloud.mjs';
const h=process.env.FIREBASE_DATABASE_EMULATOR_HOST,a=process.env.FIREBASE_AUTH_EMULATOR_HOST;
if(!/^127\.0\.0\.1:\d+$/.test(h)||!/^127\.0\.0\.1:\d+$/.test(a))throw Error('Loopback only');
for(const n of ['HTTP_PROXY','http_proxy','HTTPS_PROXY','https_proxy'])delete process.env[n];
const ns='demo-bc-campaign-default-rtdb',cfg={apiKey:'fake-api-key',projectId:'demo-bc-campaign',databaseURL:'http://'+h+'/?ns='+ns};
const apps=[],clients=[];
async function user(name){const app=initializeApp(cfg,name);apps.push(app);const auth=getAuth(app);connectAuthEmulator(auth,'http://'+a,{disableWarnings:true});const email=name+'@example.test';const {user}=await createUserWithEmailAndPassword(auth,email,'test-only-password');await sendEmailVerification(user);const codes=await (await fetch('http://'+a+'/emulator/v1/projects/demo-bc-campaign/oobCodes')).json();await applyActionCode(auth,codes.oobCodes.find(c=>c.email===email).oobCode);await reload(user);await user.getIdToken(true);const db=getDatabase(app);connectDatabaseEmulator(db,'127.0.0.1',Number(h.split(':')[1]));const cloud=createCampaignCloud(db,auth,user.uid);clients.push(cloud);await new Promise(resolve=>{const off=onValue(ref(db,'.info/connected'),s=>{if(s.val()){off();resolve();}})});return {db,cloud,email};}
try{
 const allowed=await user('remote-allowed'),other=await user('remote-other');
 await assert.rejects(allowed.cloud.create({name:'Blocked'},'A'));
 const resp=await fetch('http://'+h+'/testAccess.json?ns='+ns,{method:'PUT',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({a:allowed.email,b:'second@example.test'})});assert.ok(resp.ok);
 await assert.rejects(other.cloud.create({name:'Forbidden'},'B'));
 const cid=await allowed.cloud.create({name:'Allowed'},'A');assert.equal((await allowed.cloud.getMeta(cid)).name,'Allowed');
 await assert.rejects(get(ref(allowed.db,'testAccess')));
 await assert.rejects(set(ref(allowed.db,'testAccess/b'),other.email));
 await assert.rejects(other.cloud.getMeta(cid));
 console.log('REMOTE TEST ALLOWLIST: 6 passed');
}finally{clients.forEach(c=>c.dispose());for(const app of apps){goOffline(getDatabase(app));await deleteApp(app);}}
process.exit(0);
