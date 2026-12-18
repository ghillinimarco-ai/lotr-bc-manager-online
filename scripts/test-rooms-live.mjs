// Explicit opt-in integration test against the dedicated Online Firebase project.
// Creates only test rooms and temporary anonymous accounts, then removes them.
import assert from 'node:assert/strict';
import { getApps, getApp, deleteApp } from 'firebase/app';
import { getAuth, deleteUser } from 'firebase/auth';
import { getDatabase, ref, get, set, remove, goOffline, goOnline, serverTimestamp } from 'firebase/database';
import { openRoom, inviteQR } from '../src/online-sdk.mjs';
import { createRequire } from 'node:module';
import { randomBytes } from 'node:crypto';
if(process.env.BC_LIVE_TEST!=='1')throw Error('Set BC_LIVE_TEST=1 to run this explicit integration test.');
const require=createRequire(import.meta.url);
globalThis.window={};
require('../www/js/online-config.js');
const config=window.BCOnlineConfig;
assert.equal(config.projectId,'lotr-bc-manager-online');
const {generateCode,inviteLink}=require('../www/js/online-lobby.js');
const hostCompany={name:'Compagnia test A',faction:'Fazione A',rating:100,hasWanderer:false};
const guestCompany={name:'Compagnia test B',faction:'Fazione B',rating:170,hasWanderer:true};
const code=generateCode(bytes=>crypto.getRandomValues(bytes)), path='rooms/'+code;
const prefix='bc-live-test-'+randomBytes(6).toString('hex');
const name=suffix=>prefix+'-'+suffix;
let host,guest,guestName,hostState,guestState,checks=0,failed=false;
const deadline=(p,ms=25000)=>new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error('Timeout')),ms);
    Promise.resolve(p).then(v=>{clearTimeout(timer);resolve(v)},e=>{clearTimeout(timer);reject(e)});
});
async function waitFor(label,predicate){
    const end=Date.now()+25000;
    while(!predicate()&&Date.now()<end)await new Promise(r=>setTimeout(r,150));
    assert.ok(predicate(),label);pass(label);
}
function pass(label){checks++;console.log('[OK] '+label);}
async function deny(label,action){
    await assert.rejects(()=>deadline(action()),/permission.denied|permission_denied/i);
    pass(label);
}
function db(n){return getDatabase(getApp(n));}
function uid(n){return getAuth(getApp(n)).currentUser.uid;}
try{
    host=await openRoom(config,code,'create',{appName:name('host'),company:hostCompany});
    host.subscribe(next=>{hostState=next;},()=>{});
    await waitFor('Host creates a private room and is present',()=>hostState?.role==='host'&&hostState.connected&&hostState.hostOnline&&!hostState.guestJoined);
    const candidates=[name('guest1'),name('guest2')];
    const race=await Promise.allSettled(candidates.map(appName=>openRoom(config,code,'join',{appName,company:guestCompany})));
    const winners=race.flatMap((result,i)=>result.status==='fulfilled'?[i]:[]);
    assert.equal(winners.length,1);pass('Concurrent guests: exactly one claims the second slot');
    guest=race[winners[0]].value;guestName=candidates[winners[0]];
    const outsiderName=candidates[1-winners[0]],outsiderDb=db(outsiderName);
    guest.subscribe(next=>{guestState=next;},()=>{});
    await waitFor('Both participants see each other online',()=>hostState?.hostOnline&&hostState.guestOnline&&guestState?.hostOnline&&guestState.guestOnline&&guestState.connected);
    await waitFor('Both clients receive exactly the four summary fields of both companies',()=>JSON.stringify(hostState?.hostCompany)===JSON.stringify(hostCompany)&&JSON.stringify(hostState?.guestCompany)===JSON.stringify(guestCompany)&&JSON.stringify(guestState?.hostCompany)===JSON.stringify(hostCompany)&&JSON.stringify(guestState?.guestCompany)===JSON.stringify(guestCompany));
    const hostPath=path+'/companies/'+uid(name('host')),guestPath=path+'/companies/'+uid(guestName);
    await guest.updateCompany({...guestCompany,rating:185});
    await waitFor('A valid own rating update reaches both clients',()=>hostState?.guestCompany?.rating===185&&guestState?.guestCompany?.rating===185);
    await deny('Guest cannot edit host summary',()=>set(ref(db(guestName),hostPath+'/rating'),10));
    await deny('Host cannot edit guest summary',()=>set(ref(db(name('host')),guestPath+'/rating'),10));
    await deny('Negative rating is rejected',()=>set(ref(db(guestName),guestPath+'/rating'),-1));
    await deny('Fractional rating is rejected',()=>set(ref(db(guestName),guestPath+'/rating'),1.5));
    await deny('Unbounded rating is rejected',()=>set(ref(db(guestName),guestPath+'/rating'),1000001));
    await deny('Extra roster field is rejected',()=>set(ref(db(guestName),guestPath+'/roster'),true));
    await deny('Missing required company field is rejected',()=>remove(ref(db(guestName),guestPath+'/name')));
    await deny('Entire summary cannot be deleted while room is open',()=>remove(ref(db(guestName),guestPath)));
    await deny('Oversized company name is rejected',()=>set(ref(db(guestName),guestPath+'/name'),'a'.repeat(121)));
    goOnline(outsiderDb);
    await deny('Third player cannot write a summary',()=>set(ref(outsiderDb,path+'/companies/'+uid(outsiderName)),guestCompany));
    await deny('Third player cannot read private room',()=>get(ref(outsiderDb,path)));
    await deny('Room list is inaccessible',()=>get(ref(db(name('host')),'rooms')));
    await deny('Guest cannot close room',()=>set(ref(db(guestName),path+'/state'),'closed'));
    await deny('Guest cannot impersonate host presence',()=>set(ref(db(guestName),path+'/presence/'+uid(name('host'))+'/0'.repeat(1)+'0'.repeat(31)),true));
    await deny('Host cannot overwrite a live room',()=>set(ref(db(name('host')),path),{version:1,hostUid:uid(name('host')),state:'open',createdAt:serverTimestamp()}));
    await deny('Unknown fields cannot be added',()=>set(ref(db(name('host')),path+'/unapproved'),true));
    assert.match(await inviteQR(inviteLink(code)),/^data:image\/png;base64,/);pass('QR generated locally');
    goOffline(db(guestName));
    await waitFor('Abrupt guest disconnection reflected on host',()=>hostState?.connected&&hostState.guestJoined&&!hostState.guestOnline&&!guestState?.connected);
    goOnline(db(guestName));
    await waitFor('Guest reconnects automatically with same identity',()=>hostState?.guestOnline&&guestState?.connected&&guestState.guestOnline);
    await guest.leave();guest=null;
    await waitFor('Explicit exit clears presence without losing membership',()=>hostState?.guestJoined&&!hostState.guestOnline);
    guest=await openRoom(config,code,'join',{appName:guestName});
    guest.subscribe(next=>{guestState=next;},()=>{});
    await waitFor('Existing guest re-enters using same code',()=>hostState?.guestOnline&&guestState?.connected);
    await host.close();
    await waitFor('Closing the room is visible to both players',()=>hostState?.closed&&guestState?.closed);
    await deny('Closed room summary is immutable',()=>set(ref(db(guestName),guestPath+'/rating'),100));
    await guest.leave();guest=null;
    await assert.rejects(()=>openRoom(config,code,'join',{appName:guestName}),/Stanza/);
    pass('Closed room cannot be rejoined');
    await host.leave();host=null;
}catch(error){failed=true;console.error('[FAIL]',error.code||error.message);}
finally{
    await Promise.allSettled([host?.leave(),guest?.leave()]);
    try{
        const hdb=db(name('host'));
        goOnline(hdb);
        const snapshot=await deadline(get(ref(hdb,path)));
        if(snapshot.exists()){
            if(snapshot.child('state').val()==='open')await deadline(set(ref(hdb,path+'/state'),'closed'));
            await deadline(remove(ref(hdb,path)));
            console.log('[CLEANUP] Temporary room removed');
        }
        goOffline(hdb);
    }catch(error){failed=true;console.error('[CLEANUP FAIL]',error.code||error.message);}
    await Promise.all(getApps().filter(app=>app.name.startsWith(prefix)).map(async app=>{
        try{
            const auth=getAuth(app);
            goOffline(getDatabase(app));
            if(auth.currentUser)await deadline(deleteUser(auth.currentUser));
            await deleteApp(app);
        }catch(error){failed=true;console.error('[CLEANUP FAIL]',error.code||error.message);}
    }));
    console.log('LIVE ROOM TESTS: '+checks+' passed; '+(failed?'FAILED':'OK'));
}
process.exit(failed?1:0);
