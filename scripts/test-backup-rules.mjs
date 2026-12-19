// Run ONLY against a local Firebase emulator, never production.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createMockUserToken } from '@firebase/util';
const project='demo-bc-backup',host=process.env.FIREBASE_DATABASE_EMULATOR_HOST;
if(!host||!/^127\.0\.0\.1:\d+$|^localhost:\d+$/.test(host))throw Error('Local database emulator required');
const base='http://'+host;
const url=(path,token)=>{
    const u=new URL(path+'.json',base);u.searchParams.set('ns',project);
    if(token)u.searchParams.set('auth',token);return u;
};
const token=(sub,verified=true,provider='password')=>createMockUserToken({sub,email_verified:verified,firebase:{sign_in_provider:provider,identities:{}}},project);
const call=(path,auth,method='GET',body)=>fetch(url(path,auth),{method,body:body===undefined?undefined:JSON.stringify(body),headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(10000)});
const ruleResponse=await fetch(url('/.settings/rules'),{method:'PUT',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:fs.readFileSync('database.rules.json','utf8'),signal:AbortSignal.timeout(10000)});
assert.equal(ruleResponse.ok,true,await ruleResponse.text());
const alice=token('alice'),bob=token('bob'),unverified=token('alice',false),anon=token('alice',true,'anonymous'),path='/accountBackups/alice';
let passed=0;
async function check(label,path,auth,method,body,allow){
    const res=await call(path,auth,method,body);
    assert.equal(res.ok,allow,label+' HTTP '+res.status+' '+(await res.text()).slice(0,200));
    console.log('[OK] '+label);passed++;
}
const backup=(revision,payload='{}')=>({version:1,revision,updatedAt:{'.sv':'timestamp'},payload});
await check('Verified owner can create snapshot',path,alice,'PUT',backup(1),true);
await check('Verified owner can read snapshot',path,alice,'GET',undefined,true);
await check('Other account cannot read',path,bob,'GET',undefined,false);
await check('Other account cannot write',path,bob,'PUT',backup(2),false);
await check('Anonymous identity cannot read',path,anon,'GET',undefined,false);
await check('Anonymous identity cannot write',path,anon,'PUT',backup(2),false);
await check('Unverified identity cannot read',path,unverified,'GET',undefined,false);
await check('Unverified identity cannot write',path,unverified,'PUT',backup(2),false);
await check('Signed-out user cannot read',path,null,'GET',undefined,false);
await check('Signed-out user cannot write',path,null,'PUT',backup(2),false);
await check('Account collection cannot be listed','/accountBackups',alice,'GET',undefined,false);
await check('Stale revision cannot overwrite',path,alice,'PUT',backup(1),false);
await check('Unknown field rejected',path,alice,'PUT',{...backup(2),unexpected:true},false);
await check('Oversized payload rejected',path,alice,'PUT',backup(2,'x'.repeat(262145)),false);
await check('Invalid schema rejected',path,alice,'PUT',{...backup(2),version:2},false);
await check('Child write without revision rejected',path+'/payload',alice,'PUT','new',false);
await check('Verified owner can update revision',path,alice,'PUT',backup(2),true);
await check('Verified owner can clear backup payload',path,alice,'PUT',backup(3,''),true);
await check('Other verified owner has independent path','/accountBackups/bob',bob,'PUT',backup(1),true);
const end=await call(path,alice);assert.equal((await end.json()).payload,'');
console.log('BACKUP SECURITY RULES: '+passed+' passed');
