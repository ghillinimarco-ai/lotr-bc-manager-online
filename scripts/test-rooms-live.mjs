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
    const setupPath=path+'/setup',battlePath=path+'/battle',match=require('../www/js/online-match.js'),hdb=db(name('host')),gdb=db(guestName);
    await deny('Guest cannot start preparation',()=>set(ref(gdb,setupPath),{version:1,id:'a'.repeat(32)}));
    await host.startSetup();
    await waitFor('Both see locked preparation ratings',()=>!!hostState?.setup?.id&&guestState?.setup?.id===hostState.setup.id);
    let id=hostState.setup.id;
    await deny('Battle cannot start before both confirmations',()=>set(ref(hdb,battlePath),match.initial(id,'up',0)));
    await deny('Locked rating cannot change',()=>set(ref(gdb,guestPath+'/rating'),50));
    await deny('Outsider cannot set advantage',()=>set(ref(outsiderDb,setupPath+'/advantage'),{id,kind:'rr',detail:''}));
    await deny('Higher rating cannot choose advantage',()=>set(ref(gdb,setupPath+'/advantage'),{id,kind:'rr',detail:''}));
    await deny('Invalid toolkit rejected',()=>set(ref(hdb,setupPath+'/advantage'),{id,kind:'tk',detail:'not a kit'}));
    await deny('Scenario cannot be chosen before advantage',()=>set(ref(hdb,setupPath+'/scenario'),{id,mode:'manual',index:1,table:0,roll:0}));
    await host.selectAdvantage(id,'tk',"Healer's Kit");
    await waitFor('Toolkit selection synchronized',()=>guestState?.setup?.advantage?.detail==="Healer's Kit");
    await deny('Advantage cannot be overwritten',()=>set(ref(hdb,setupPath+'/advantage'),{id,kind:'xp',detail:''}));
    await deny('Guest cannot choose ordinary scenario',()=>set(ref(gdb,setupPath+'/scenario'),{id,mode:'manual',index:3,table:0,roll:0}));
    await deny('Invalid dice/index combination refused',()=>set(ref(hdb,setupPath+'/scenario'),{id,mode:'dice',index:18,table:1,roll:1}));
    await host.selectScenario(id,'manual',3);
    await waitFor('Official scenario synchronized',()=>guestState?.setup?.scenario?.index===3);
    await deny('Guest cannot impersonate host confirmation',()=>set(ref(gdb,setupPath+'/ready/'+uid(name('host'))),id));
    await host.confirmSetup(id);
    await waitFor('Host confirmation visible without guest confirmation',()=>guestState?.setup?.hostReady&&!guestState?.setup?.locked);
    await deny('Guest cannot reset preparation',()=>remove(ref(gdb,setupPath)));
    await host.resetSetup(id);
    await waitFor('Host can reopen unconfirmed preparation',()=>!hostState?.setup&&!guestState?.setup);
    await guest.updateCompany({...guestCompany,rating:70});
    await waitFor('Ratings unlocked after reset',()=>hostState?.guestCompany?.rating===70);
    await host.startSetup();
    await waitFor('New preparation has new identifier',()=>hostState?.setup?.id&&hostState.setup.id!==id&&guestState?.setup?.id===hostState.setup.id);
    const old=id;id=hostState.setup.id;
    await deny('Stale preparation write rejected',()=>set(ref(gdb,setupPath+'/advantage'),{id:old,kind:'rr',detail:''}));
    await deny('Below 70 point threshold cannot select Wanderer',()=>set(ref(gdb,setupPath+'/advantage'),{id,kind:'wd',detail:'Wandering Sage'}));
    await guest.selectAdvantage(id,'amb');
    await waitFor('Lower-rating guest selects Ambush',()=>hostState?.setup?.advantage?.kind==='amb');
    await deny('Ambush prevents host choosing scenario',()=>set(ref(hdb,setupPath+'/scenario'),{id,mode:'manual',index:2,table:0,roll:0}));
    await guest.selectScenario(id,'dice',12,4,6);
    await waitFor('Ambush guest scenario and dice reach host',()=>hostState?.setup?.scenario?.index===12&&hostState.setup.scenario.table===4);
    await Promise.all([host.confirmSetup(id),guest.confirmSetup(id)]);
    await waitFor('Two confirmations lock setup on both clients',()=>hostState?.setup?.locked&&guestState?.setup?.locked);
    await deny('Confirmed setup cannot be reset',()=>remove(ref(hdb,setupPath)));
    await deny('Scenario cannot be overwritten after confirmation',()=>set(ref(gdb,setupPath+'/scenario'),{id,mode:'manual',index:5,table:0,roll:0}));

    await deny('Guest cannot start shared battle',()=>set(ref(gdb,battlePath),match.initial(id,'up',0)));
    await deny('Invalid initial timer rejected',()=>set(ref(hdb,battlePath),{...match.initial(id,'up',0),clock:{...match.initial(id,'up',0).clock,turn:5}}));
    await host.startMatch(id,'down',60000);
    await waitFor('Both see shared battle and timer',()=>hostState?.match?.id===id&&guestState?.match?.clock.duration===60000);
    await deny('Battle cannot be overwritten',()=>set(ref(hdb,battlePath),match.initial(id,'up',0)));
    await deny('Guest cannot control clock',()=>set(ref(gdb,battlePath+'/clock'),match.nextClock(guestState.match.clock,'play',serverTimestamp())));
    await deny('Outsider cannot set scores',()=>set(ref(outsiderDb,battlePath+'/hostScore'),{rev:1,points:1}));
    await host.clockAction('play');
    await waitFor('Clock start synchronized with server timestamp',()=>hostState?.match?.clock.start>0&&guestState?.match?.clock.start===hostState.match.clock.start);
    await new Promise(r=>setTimeout(r,1100));
    await host.clockAction('pause');
    await waitFor('Pause synchronized with server timestamp',()=>guestState?.match?.clock.stop>0&&guestState.match.clock.stop===hostState.match.clock.stop);
    const paused=match.elapsed(hostState.match.clock,Date.now());
    assert.ok(paused>=1000);assert.equal(match.elapsed(guestState.match.clock,Date.now()+10000),paused);pass('Paused elapsed time remains identical');
    await host.clockAction('play');
    await waitFor('Resume preserves elapsed time',()=>guestState?.match?.clock.acc===paused&&guestState.match.clock.stop===0);
    await host.clockAction('next');
    await waitFor('Turn synchronized',()=>guestState?.match?.clock.turn===2);
    await deny('Host cannot change guest points',()=>set(ref(hdb,battlePath+'/guestScore'),{rev:1,points:1}));
    await deny('Guest cannot change host points',()=>set(ref(gdb,battlePath+'/hostScore'),{rev:1,points:1}));
    await Promise.all([host.scoreAction(1),guest.scoreAction(1)]);
    await waitFor('Simultaneous own score changes independent',()=>hostState?.match?.guestScore.points===1&&guestState?.match?.hostScore.points===1);
    await deny('Stale score revision rejected',()=>set(ref(gdb,battlePath+'/guestScore'),{rev:1,points:2}));
    await deny('Score jumps rejected',()=>set(ref(gdb,battlePath+'/guestScore'),{rev:2,points:7}));
    await guest.scoreAction(-1);
    await waitFor('Score correction synchronized',()=>hostState?.match?.guestScore.points===0);
    await deny('Negative scores rejected',()=>set(ref(gdb,battlePath+'/guestScore'),{rev:3,points:-1}));
    await deny('Clock cannot be reset via deletion',()=>remove(ref(hdb,battlePath+'/clock')));
    goOffline(db(guestName));
    await waitFor('Abrupt guest disconnection reflected on host',()=>hostState?.connected&&hostState.guestJoined&&!hostState.guestOnline&&!guestState?.connected);
    goOnline(db(guestName));
    await waitFor('Guest reconnects automatically with same identity',()=>hostState?.guestOnline&&guestState?.connected&&guestState.guestOnline);
    await guest.leave();guest=null;
    await waitFor('Explicit exit clears presence without losing membership',()=>hostState?.guestJoined&&!hostState.guestOnline);
    guest=await openRoom(config,code,'join',{appName:guestName,company:{...guestCompany,rating:999}});
    guest.subscribe(next=>{guestState=next;},()=>{});
    await waitFor('Existing guest re-enters using same code',()=>hostState?.guestOnline&&guestState?.connected);
    await waitFor('Re-entry preserves confirmed choices and locked ratings',()=>guestState?.setup?.locked&&guestState.guestCompany.rating===70);
    await waitFor('Re-entry preserves running clock, scores and turn',()=>guestState?.match?.clock.turn===2&&guestState.match.clock.stop===0&&guestState.match.hostScore.points===1&&guestState.match.guestScore.points===0);
    await deny('Cannot confirm while clock running',()=>set(ref(hdb,battlePath+'/finish/host'),{clockRev:hostState.match.clock.rev,hostRev:hostState.match.hostScore.rev,guestRev:hostState.match.guestScore.rev}));
    await host.clockAction('pause');
    await waitFor('Final pause synchronized',()=>guestState?.match?.clock.stop>0);
    const ack=match.confirmation(hostState.match);
    await deny('Guest cannot confirm for host',()=>set(ref(gdb,battlePath+'/finish/host'),ack));
    await deny('Stale final score revision rejected',()=>set(ref(hdb,battlePath+'/finish/host'),{...ack,guestRev:ack.guestRev-1}));
    await deny('Cannot register before final result',()=>set(ref(hdb,battlePath+'/applied/host'),true));
    await host.confirmFinish();
    await waitFor('First confirmation synchronizes lock',()=>guestState?.match?.finish?.host);
    await deny('First confirmation locks own scores',()=>set(ref(hdb,battlePath+'/hostScore'),match.nextScore(hostState.match.hostScore,1)));
    await deny('First confirmation locks timer',()=>set(ref(hdb,battlePath+'/clock'),match.nextClock(hostState.match.clock,'next',0)));
    await deny('Cannot close pending result',()=>host.close());
    await guest.cancelFinish();
    await waitFor('Cancellation unlocks both players',()=>!match.locked(hostState?.match)&&!match.locked(guestState?.match));
    await guest.confirmFinish();
    await waitFor('Guest can propose result',()=>hostState?.match?.finish?.guest);
    await host.confirmFinish();
    await waitFor('Both sides see final result',()=>match.final(hostState?.match)&&match.final(guestState?.match));
    const hr=await host.verifiedResult(),gr=await guest.verifiedResult();
    assert.deepEqual(hr.score,[1,0]);assert.deepEqual(gr.score,[0,1]);assert.equal(hr.id,gr.id);assert.equal(hr.duration,gr.duration);pass('Mirrored final score and identical duration confirmed by server');
    await deny('Final result cannot be cancelled',()=>remove(ref(gdb,battlePath+'/finish')));
    await deny('Guest cannot register for host',()=>set(ref(gdb,battlePath+'/applied/host'),true));
    await host.markApplied();
    await waitFor('Host registration visible',()=>guestState?.match?.applied?.host);
    await deny('Cannot close until both register',()=>host.close());
    await guest.markApplied();
    await waitFor('Both registration markers visible',()=>hostState?.match?.applied?.guest);
    await host.close();
    await waitFor('Closing the room is visible to both players',()=>hostState?.closed&&guestState?.closed);
    await deny('Closed room summary is immutable',()=>set(ref(db(guestName),guestPath+'/rating'),100));
    await deny('Closed battle scores immutable',()=>set(ref(gdb,battlePath+'/guestScore'),{rev:3,points:1}));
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
