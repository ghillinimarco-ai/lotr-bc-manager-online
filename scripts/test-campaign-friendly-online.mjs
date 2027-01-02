// Integration: two independent Firebase Auth + RTDB SDK clients against loopback.
// Only synthetic campaigns and armies, real emulator account sign-in and verification.
import assert from 'node:assert/strict';
import {initializeApp,deleteApp} from 'firebase/app';
import {getAuth,connectAuthEmulator,createUserWithEmailAndPassword,sendEmailVerification,applyActionCode,reload,signOut,signInAnonymously} from 'firebase/auth';
import {getDatabase,connectDatabaseEmulator,ref,get,set,onValue,goOffline,goOnline} from 'firebase/database';
import {createFriendlyEmulatorTransport} from '../src/campaign-friendly-transport.mjs';
import onlineUnits from '../www/js/online-units.js';
import setupUtils from '../www/js/online-setup.js';
import {openRoom} from '../src/online-sdk.mjs';
const project='demo-bc-campaign', dbHost=process.env.FIREBASE_DATABASE_EMULATOR_HOST, authHost=process.env.FIREBASE_AUTH_EMULATOR_HOST;
const loopback=v=>typeof v==='string'&&/^127\.0\.0\.1:\d+$|^localhost:\d+$/.test(v);
if(!loopback(dbHost)||!loopback(authHost))throw Error('Local Auth and Database emulators required');
// The Node Firebase WebSocket transport ignores NO_PROXY. Only after enforcing loopback
// remove its proxy variables, so emulator traffic stays local.
for(const name of ['HTTP_PROXY','http_proxy','HTTPS_PROXY','https_proxy'])delete process.env[name];
const namespace=project+'-default-rtdb';
const apps=[],rooms=[],stops=[],transports=[];
const config={projectId:project,apiKey:'fake-api-key',databaseURL:'http://'+dbHost+'/?ns='+namespace};
let passed=0;
function ok(name,value=true){assert.ok(value,name);console.log('[OK] '+name);passed++;}
async function denied(name,op){await assert.rejects(op);ok(name);}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function wait(name,fn){for(let i=0;i<200;i++){if(fn())return;await sleep(50);}throw Error('Timeout: '+name);}
async function seed(path,obj,method='PUT'){
    const response=await fetch('http://'+dbHost+'/'+path+'.json?ns='+namespace,{method,headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:obj===undefined?undefined:JSON.stringify(obj),signal:AbortSignal.timeout(10000)});
    assert.equal(response.ok,true,await response.text());
}
async function ownerRead(path){
    const response=await fetch('http://'+dbHost+'/'+path+'.json?ns='+namespace,{headers:{Authorization:'Bearer owner'},signal:AbortSignal.timeout(10000)});
    assert.ok(response.ok);return response.json();
}
async function client(label,verified=true){
    const app=initializeApp(config,label);apps.push(app);
    const auth=getAuth(app);connectAuthEmulator(auth,'http://'+authHost,{disableWarnings:true});
    const email=label+'@example.test';
    const {user}=await createUserWithEmailAndPassword(auth,email,'test-only-password');
    if(verified){
        await sendEmailVerification(user);
        const codes=await (await fetch('http://'+authHost+'/emulator/v1/projects/'+project+'/oobCodes')).json();
        const code=codes.oobCodes.find(c=>c.email===email&&c.requestType==='VERIFY_EMAIL');
        assert.ok(code);await applyActionCode(auth,code.oobCode);await reload(user);await user.getIdToken(true);
        assert.equal(user.emailVerified,true);
    }
    const db=getDatabase(app),[host,port]=dbHost.split(':');connectDatabaseEmulator(db,host,Number(port));
    let connected=false;stops.push(onValue(ref(db,'.info/connected'),s=>connected=s.val()===true));
    await wait(label+' connected',()=>connected);
    const api=createFriendlyEmulatorTransport(db,auth,user.uid);transports.push(api);
    return {auth,db,user,uid:user.uid,api,connected:()=>connected};
}
try {
    const A=await client('alice'), B=await client('bob'), X=await client('outsider'), U=await client('unverified',false);
    ok('two independent verified emulator accounts',A.uid!==B.uid&&A.user.emailVerified&&B.user.emailVerified);
    const cid='transport', sumA={name:'Compagnia A',faction:'Test',rating:44,hasWanderer:false},sumB={name:'Compagnia B',faction:'Test',rating:44,hasWanderer:false};
    const originalA={roster:{name:'A',xp:5,influence:2}},originalB={roster:{name:'B',xp:7,influence:3}};
    const members={[A.uid]:'active',[B.uid]:'active',[U.uid]:'active'};
    const approved={[A.uid]:true,[B.uid]:true,[U.uid]:true};
    const battleSummaries={[A.uid]:{revision:3,summary:sumA},[B.uid]:{revision:7,summary:sumB},[U.uid]:{revision:1,summary:sumA}};
    const fixture={status:'active',visibility:'summary',members,players:approved,approved,battleSummaries,full:{[A.uid]:originalA,[B.uid]:originalB},draftCommits:{[A.uid]:{name:'A',revision:3,operationId:'old'},[B.uid]:{name:'B',revision:7,operationId:'old'}}};
    await seed('companyPrototype/'+cid,fixture);
    let incoming={};stops.push(B.api.subscribePair(cid,A.uid,B.uid,value=>incoming=value,e=>{throw e;}));
    const invite=await A.api.request(cid,B.uid);
    await wait('incoming invitation',()=>incoming[invite.id]?.state==='requested');
    ok('asynchronous invitation received by second SDK client');
    await denied('cannot accept own invitation',()=>A.api.respond(invite,'accepted'));
    await denied('cannot open before recipient accepts',()=>A.api.open(invite,'create'));
    await denied('unrelated client cannot read invitation',()=>get(ref(X.db,'friendlySessionsPrototype/'+[cid,A.uid,B.uid,invite.id].join('/'))));
    await denied('unverified account cannot create invitation',()=>U.api.request(cid,A.uid));
    await denied('unverified SDK cannot read summaries directly',()=>get(ref(U.db,'companyPrototype/'+cid+'/battleSummaries')));
    await B.api.respond(invite,'accepted');
    ok('recipient accepts', (await A.api.read(invite)).state==='accepted');
    const roomPath='friendlyRoomsPrototype/'+[cid,A.uid,B.uid,invite.id].join('/');
    const baseRoom={version:1,hostUid:A.uid,guestUid:B.uid,state:'open',createdAt:{'.sv':'timestamp'},companies:{[A.uid]:sumA,[B.uid]:sumB}};
    await denied('recipient cannot create room',()=>set(ref(B.db,roomPath),baseRoom));
    await denied('host cannot substitute opponent',()=>set(ref(A.db,roomPath),{...baseRoom,guestUid:X.uid}));
    await denied('host cannot forge company rating',()=>set(ref(A.db,roomPath),{...baseRoom,companies:{[A.uid]:{...sumA,rating:999},[B.uid]:sumB}}));
    const a=await A.api.open(invite,'create');rooms.push(a);
    const b=await B.api.open(invite);rooms.push(b);
    let sa,sb,errors=[];
    a.subscribe(s=>sa=s,e=>errors.push(e));b.subscribe(s=>sb=s,e=>errors.push(e));
    await wait('presence for both clients',()=>sa?.connected&&sb?.connected&&sa.hostOnline&&sa.guestOnline&&sb.hostOnline&&sb.guestOnline);
    ok('shared live room and presence',a.temporary&&b.temporary&&sa.role==='host'&&sb.role==='guest');
    await denied('ordinary room namespace remains isolated',()=>get(ref(A.db,'rooms/'+invite.id)));
    await denied('outsider cannot read friendly room',()=>get(ref(X.db,roomPath)));
    await denied('friendly rating locked',()=>a.updateCompany({...sumA,rating:99}));
    assert.equal(sa.hostCompany.rating,44);assert.equal(sb.guestCompany.rating,44);ok('authoritative summaries in both clients');
    const settled=async(target,fn)=>{await target();await wait('synchronized state',fn);};
    await settled(()=>a.startSetup(),()=>!!sb?.setup?.id);
    const setup=sa.setup.id;
    await settled(()=>a.selectAdvantage(setup,'none'),()=>sb.setup?.advantage?.kind==='none');
    await settled(()=>a.selectScenario(setup,'manual',1),()=>sb.setup?.scenario?.index===1);
    await settled(()=>a.confirmSetup(setup),()=>sb.setup?.hostReady);
    await settled(()=>b.confirmSetup(setup),()=>sa.setup?.locked&&sb.setup?.locked);
    ok('both clients select and confirm scenario');
    await settled(()=>a.startMatch(setup,'up',0),()=>!!sb?.match);
    await settled(()=>a.clockAction('play'),()=>sb.match?.clock?.start>0);
    await settled(()=>a.clockAction('pause'),()=>sb.match?.clock?.stop>0);
    ok('timer synchronized');
    await settled(()=>a.scoreCriterion(0,5),()=>sb.match?.hostScore?.points===5);
    await settled(()=>b.scoreCriterion(0,3),()=>sa.match?.guestScore?.points===3);
    ok('both scoreboards update remotely');
    await denied('cannot overwrite opponent score',()=>set(ref(A.db,roomPath+'/battle/guestScore'),{rev:2,points:99}));
    await settled(()=>b.rollDice(2),()=>sa.match?.dice?.length===1);
    ok('remote dice synchronized');
    // Disconnect a real SDK connection: presence disappears, then returns.
    goOffline(B.db);
    await wait('guest leaves presence',()=>sa?.guestOnline===false);
    goOnline(B.db);
    await wait('guest reconnects',()=>sb?.connected&&sa?.guestOnline===true);
    ok('disconnect/reconnect retains score',sb.match?.hostScore?.points===5&&sb.match?.guestScore?.points===3);
    await settled(()=>a.confirmFinish(),()=>!!sb.match?.finish?.host);
    await denied('single confirmation cannot finalize',()=>a.verifiedResult());
    await settled(()=>b.confirmFinish(),()=>sa.match?.finish?.guest);
    const ra=await a.verifiedResult(),rb=await b.verifiedResult();
    assert.deepEqual(ra.score,[5,3]);assert.deepEqual(rb.score,[3,5]);
    ok('mutual result marked temporary',ra.temporary&&rb.temporary&&ra.id.startsWith('friendly-')&&ra.id===rb.id);
    assert.throws(()=>onlineUnits.forCommit(null,null,null,ra),/Risultato non valido/);
    ok('ordinary personal battle commit rejects friendly result');
    await settled(()=>a.markApplied(),()=>!!sb.match?.applied?.host);
    await settled(()=>b.markApplied(),()=>!!sa.match?.applied?.guest);
    await a.close();await wait('room closed on second client',()=>sb.closed);
    ok('room closed on both clients');
    for(const stop of stops.splice(0))stop();
    await a.leave();await b.leave();
    // A real roster/all unrelated data remains byte-for-byte unchanged.
    assert.deepEqual(await ownerRead('companyPrototype/'+cid),fixture);
    assert.equal(await ownerRead('accountBackups'),null);
    assert.equal(await ownerRead('rooms'),null);
    ok('official campaign, account backups and ordinary rooms unchanged');
    // Stale revision cannot be accepted, even by bypassing the client helper.
    const stale=await A.api.request(cid,B.uid);
    await seed('companyPrototype/'+cid+'/battleSummaries/'+B.uid+'/revision',8);
    await denied('stale invitation cannot be accepted',()=>B.api.respond(stale,'accepted'));
    const revoked=await A.api.request(cid,B.uid);
    await seed('companyPrototype/'+cid+'/members/'+B.uid,'expelled');
    await denied('expelled participant cannot accept',()=>B.api.respond(revoked,'accepted'));
    await seed('companyPrototype/'+cid+'/members/'+B.uid,'active');
    await signOut(B.auth);
    await denied('signed-out account cannot use transport',()=>B.api.read(invite));
    assert.equal(errors.length,0,errors.map(e=>e.message).join('; '));
    // Ordinary multiplayer coexists with the separate friendly room rules.
    async function guest(label){
        const app=initializeApp(config,label);apps.push(app);
        const auth=getAuth(app);connectAuthEmulator(auth,'http://'+authHost,{disableWarnings:true});
        await signInAnonymously(auth);
        const db=getDatabase(app),[host,port]=dbHost.split(':');connectDatabaseEmulator(db,host,Number(port));
        return label;
    }
    const gh=await guest('regular-host'),gg=await guest('regular-guest');
    const code='0123456789ABCDEF';
    const regularA=await openRoom(config,code,'create',{appName:gh,company:sumA});rooms.push(regularA);
    const regularB=await openRoom(config,code,'join',{appName:gg,company:{...sumB,rating:sumA.rating+80}});rooms.push(regularB);
    let sra,srb;
    regularA.subscribe(s=>sra=s,e=>errors.push(e));regularB.subscribe(s=>srb=s,e=>errors.push(e));
    await wait('ordinary room presence',()=>sra?.connected&&srb?.connected&&sra.guestOnline&&srb.hostOnline);
    ok('ordinary anonymous multiplayer still connects',!regularA.temporary&&!regularB.temporary);
    await regularA.startSetup();await wait('ordinary setup',()=>srb?.setup?.id);
    const rid=sra.setup.id;
    assert.equal(sra.setup.version,2);
    const hostDb=getDatabase(apps.find(x=>x.name===gh)),guestDb=getDatabase(apps.find(x=>x.name===gg)),ap='rooms/'+code+'/setup/advantage';
    const wire=setupUtils.encode(80,{infl:1,rr:2,xp:1}),multi=setupUtils.advantage(rid,'multi',wire);
    await denied('v2 raw legacy choice refused',()=>set(ref(hostDb,ap),setupUtils.advantage(rid,'infl')));
    await denied('v2 raw wrong beneficiary refused',()=>set(ref(guestDb,ap),multi));
    await denied('v2 raw fabricated cost refused',()=>set(ref(hostDb,ap),{...multi,c:80}));
    await denied('v2 raw nonmaximal combination refused',()=>set(ref(hostDb,ap),setupUtils.advantage(rid,'multi',setupUtils.encode(80,{rr:1}))));
    await denied('v2 raw unique option duplicate refused',()=>set(ref(hostDb,ap),{...multi,a:2,c:135}));
    await denied('v2 raw fabricated gap refused',()=>set(ref(hostDb,ap),setupUtils.advantage(rid,'multi',setupUtils.encode(90,{rr:6}))));
    await regularA.selectAdvantage(rid,'multi',wire);await wait('ordinary advantage',()=>srb.setup?.advantage?.c===75);
    assert.deepEqual(setupUtils.counts(srb.setup.advantage),{infl:1,rr:2,xp:1,tk:0,amb:0,wd:0});
    await denied('v2 choice remains immutable',()=>set(ref(hostDb,ap),setupUtils.advantage(rid,'multi',setupUtils.encode(80,{infl:5}))));
    await regularA.selectScenario(rid,'none');await wait('ordinary scenario',()=>srb.setup?.scenario);
    await regularA.confirmSetup(rid);await wait('ordinary host ready',()=>srb.setup?.hostReady);
    await regularB.confirmSetup(rid);await wait('ordinary both ready',()=>sra.setup?.locked);
    await regularA.startMatch(rid,'up',0);await wait('ordinary match',()=>srb?.match);
    await regularA.scoreAction(1);await wait('ordinary score',()=>srb.match?.hostScore?.points===1);
    await regularA.confirmFinish();await wait('ordinary host confirmation',()=>srb.match?.finish?.host);
    await regularB.confirmFinish();await wait('ordinary mutual confirmation',()=>sra.match?.finish?.guest);
    const rr=await regularA.verifiedResult();
    ok('ordinary result preserves production id and score',rr.id.startsWith('online-')&&rr.score[0]===1&&rr.temporary===undefined);
    assert.equal(errors.length,0,errors.map(e=>e.message).join('; '));
    console.log('FRIENDLY ONLINE SDK INTEGRATION: '+passed+' passed');
}finally{
    for(const stop of stops)stop();
    for(const api of transports)api.dispose();
    for(const room of rooms)await room.leave();
    for(const app of apps){try{goOffline(getDatabase(app));await deleteApp(app);}catch(_){}}
}

// Firebase's Node SDK may retain implicit token-refresh timers after deleteApp.
// Exit only after all assertions and cleanup completed; exceptions still fail.
process.exit(0);
