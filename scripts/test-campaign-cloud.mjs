// Integration: two independent Firebase Auth + RTDB SDK clients against loopback.
// Only synthetic campaigns and armies, real emulator account sign-in and verification.
import assert from 'node:assert/strict';
import {initializeApp,deleteApp} from 'firebase/app';
import {getAuth,connectAuthEmulator,createUserWithEmailAndPassword,sendEmailVerification,applyActionCode,reload,signOut,signInAnonymously,signInWithEmailAndPassword} from 'firebase/auth';
import {getDatabase,connectDatabaseEmulator,ref,get,set,onValue,goOffline,goOnline} from 'firebase/database';
import {createFriendlyCloudTransport} from '../src/campaign-friendly-transport.mjs';
import {createCampaignCloud,decodeCampaignInvite} from '../src/campaign-cloud.mjs';
import companyUtils from '../www/js/campaign-company.js';
import onlineUnits from '../www/js/online-units.js';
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
async function ownerRead(path){
    const response=await fetch('http://'+dbHost+'/'+path+'.json?ns='+namespace,{headers:{Authorization:'Bearer owner'},signal:AbortSignal.timeout(10000)});
    assert.ok(response.ok);return response.json();
}
async function client(label,verified=true,recoverEmail=null){
    const app=initializeApp(config,label);apps.push(app);
    const auth=getAuth(app);connectAuthEmulator(auth,'http://'+authHost,{disableWarnings:true});
    const email=recoverEmail||label+'@example.test';
    const {user}=recoverEmail?await signInWithEmailAndPassword(auth,email,'test-only-password'):await createUserWithEmailAndPassword(auth,email,'test-only-password');
    if(verified&&!recoverEmail){
        await sendEmailVerification(user);
        const codes=await (await fetch('http://'+authHost+'/emulator/v1/projects/'+project+'/oobCodes')).json();
        const code=codes.oobCodes.find(c=>c.email===email&&c.requestType==='VERIFY_EMAIL');
        assert.ok(code);await applyActionCode(auth,code.oobCode);await reload(user);await user.getIdToken(true);
        assert.equal(user.emailVerified,true);
    }
    const db=getDatabase(app),[host,port]=dbHost.split(':');connectDatabaseEmulator(db,host,Number(port));
    let connected=false;stops.push(onValue(ref(db,'.info/connected'),s=>connected=s.val()===true));
    await wait(label+' connected',()=>connected);
    const cloud=createCampaignCloud(db,auth,user.uid),api=createFriendlyCloudTransport(db,auth,user.uid);transports.push(api,cloud);
    return {auth,db,user,uid:user.uid,api,cloud,connected:()=>connected};
}
// No owner/admin seeding or service credentials used for any campaign writes.
try{
    const F=await client('cloud-founder'),A=await client('cloud-alice'),B=await client('cloud-bob'),
        X=await client('cloud-outsider'),O=await client('cloud-observer'),U=await client('cloud-unverified',false);
    ok('six independent accounts, five verified',new Set([F.uid,A.uid,B.uid,X.uid,O.uid,U.uid]).size===6);
    await denied('unverified cannot create campaign',()=>U.cloud.create({name:'Forbidden'}));
    const cid=await F.cloud.create({name:'Campagna SDK',limit:2,spectators:true,companyApproval:true,visibility:'summary'},'Fondatore');
    const p='campaignCloudV1/'+cid;
    ok('real campaign created by authenticated founder',(await F.cloud.getMeta(cid)).owner===F.uid);
    assert.deepEqual((await F.cloud.list()).map(x=>x.id),[cid]);ok('founder index automatically created');
    await denied('outsider cannot read campaign',()=>X.cloud.getMeta(cid));
    await denied('outsider cannot enumerate campaigns',()=>get(ref(X.db,'campaignCloudV1')));
    await denied('outsider cannot forge index',()=>set(ref(X.db,'campaignIndexV1/'+X.uid+'/'+cid),true));
    await denied('founder cannot add arbitrary roster on root write',()=>set(ref(F.db,p+'/rosters/'+F.uid),'{}'));
    const code=await F.cloud.issueInvite(cid,{maxUses:20});
    const {token}=decodeCampaignInvite(code);
    await denied('outsider cannot enumerate invite codes',()=>get(ref(X.db,p+'/invites')));
    await denied('unverified cannot redeem code',()=>U.cloud.join(code,'U'));
    await A.cloud.join(code,'Alice');
    ok('direct shared-code admission without approval',(await A.cloud.getMembers(cid))[A.uid].state==='active');
    assert.deepEqual((await A.cloud.list()).map(x=>x.id),[cid]);ok('participant index automatically created');
    await denied('duplicate participant cannot consume another use',()=>A.cloud.join(code,'Alice'));
    const seats=await Promise.allSettled([B.cloud.join(code,'Bob'),X.cloud.join(code,'Outside')]);
    assert.equal(seats.filter(r=>r.status==='fulfilled').length,1);ok('concurrent last seat admits exactly one player');
    const G=seats[0].status==='fulfilled'?B:X, L=G===B?X:B;
    ok('capacity and claimed invite usage match',(await F.cloud.getAdmission(cid)).players===2);
    assert.equal((await get(ref(F.db,p+'/invites/'+token))).val().uses,2);
    await denied('losing applicant cannot read campaign',()=>L.cloud.getMeta(cid));
    await denied('cannot join by writing membership alone',()=>set(ref(L.db,p+'/members/'+L.uid),{kind:'player',admin:false,state:'active',name:'fake',joinedAt:{'.sv':'timestamp'},reason:''}));
    const observerCode=await F.cloud.issueInvite(cid,{kind:'observer',maxUses:2});
    await O.cloud.join(observerCode,'Observer');ok('observer registration is separate from player capacity',(await F.cloud.getAdmission(cid)).observers===1);
    await denied('player cannot self-promote',()=>A.cloud.setAdmin(cid,A.uid,true));
    await F.cloud.setAdmin(cid,A.uid,true);ok('founder appoints another administrator',(await F.cloud.getMembers(cid))[A.uid].admin);
    const armyA=companyUtils.starter('Sentinelle','Minas_Tirith',false),armyG=companyUtils.starter('Custodi','Minas_Tirith',false);
    armyA.data.h[0].img='data:image/png;base64,abc';armyA.data.notes='private';armyG.data.infl=2;
    const sumA={name:armyA.name,faction:'Minas Tirith',rating:44,hasWanderer:false},sumG={name:armyG.name,faction:'Minas Tirith',rating:44,hasWanderer:false};
    await denied('observer cannot submit roster',()=>O.cloud.submitCompany(cid,armyA,sumA,'new'));
    await A.cloud.submitCompany(cid,armyA,sumA,'new');
    await G.cloud.submitCompany(cid,armyG,sumG,'existing');
    ok('companies submitted for approval by their own accounts',(await A.cloud.getCompany(cid)).state==='pending');
    await denied('administrator cannot self-approve own company',()=>A.cloud.reviewCompany(cid,A.uid,'approved'));
    await denied('pending opponent roster summary private',()=>G.cloud.getCompany(cid,A.uid));
    await denied('pending company cannot create friendly challenge',()=>A.api.request(cid,G.uid));
    await denied('ordinary player cannot approve own company',()=>G.cloud.reviewCompany(cid,G.uid,'approved'));
    await F.cloud.reviewCompany(cid,G.uid,'rejected','Rivedere la lista');
    ok('rejection preserved with reason',(await G.cloud.getCompany(cid)).reason==='Rivedere la lista');
    await G.cloud.submitCompany(cid,armyG,sumG,'existing');
    ok('resubmission increments revision',(await G.cloud.getCompany(cid)).revision===2);
    await F.cloud.reviewCompany(cid,G.uid,'approved');
    await F.cloud.reviewCompany(cid,A.uid,'approved');
    ok('both companies approved and opponent summary visible',(await G.cloud.getCompany(cid,A.uid)).summary.rating===44);
    const rosterA=await A.cloud.getRoster(cid);
    assert.equal(rosterA.data.h[0].img,undefined);assert.equal(rosterA.data.notes,undefined);ok('private photograph and notes removed from cloud copy');
    await denied('opponent full roster denied at summary visibility',()=>G.cloud.getRoster(cid,A.uid));
    await denied('observer full roster denied at summary visibility',()=>O.cloud.getRoster(cid,A.uid));
    await denied('opponent intermediate roster denied at summary visibility',()=>G.cloud.getMiddle(cid,A.uid));
    await denied('approved roster cannot be replaced by owner',()=>A.cloud.submitCompany(cid,armyG,sumG,'new'));
    await denied('approved roster cannot be overwritten directly',()=>set(ref(A.db,p+'/rosters/'+A.uid),'{}'));
    await denied('other player cannot overwrite roster',()=>set(ref(G.db,p+'/rosters/'+A.uid),'{}'));
    const copy=await A.cloud.friendlyCopy(cid);assert.equal(copy.roster.name,armyA.name);assert.equal(copy.sourceRevision,1);ok('independent playable temporary copy recovered');
    await F.cloud.changeStatus(cid,'active');
    await denied('late admission denied even with valid code',()=>L.cloud.join(code,'Late'));
    await denied('non-admin cannot suspend campaign',()=>G.cloud.changeStatus(cid,'suspended'));
    const scheduled=Date.now()+86400000;
    const official=await A.cloud.requestOfficial(cid,G.uid,scheduled);
    const officialPath='campaignOfficialInvitesV1/'+[cid,A.uid,G.uid,official.id].join('/');
    const initial=await G.cloud.getOfficial(official);
    ok('official invitation saved with scheduled instant and roster revisions',initial.scheduledAt===scheduled&&initial.hostRevision===1&&initial.guestRevision===2);
    await denied('observer cannot read private invitation',()=>get(ref(O.db,officialPath)));
    await denied('outsider cannot read private invitation',()=>get(ref(L.db,officialPath)));
    await denied('sender cannot approve own invitation',()=>set(ref(A.db,officialPath),{...initial,state:'accepted'}));
    await denied('recipient cannot alter scheduled time',()=>set(ref(G.db,officialPath),{...initial,state:'accepted',scheduledAt:scheduled+1}));
    await denied('recipient cannot alter roster revision',()=>set(ref(G.db,officialPath),{...initial,state:'accepted',guestRevision:1}));
    await denied('past date rejected',()=>A.cloud.requestOfficial(cid,G.uid,Date.now()-1));
    await G.cloud.respondOfficial(official,'accepted');
    ok('recipient accepts scheduled official invitation',(await A.cloud.getOfficial(official)).state==='accepted');
    await denied('accepted invitation cannot be rewritten',()=>set(ref(A.db,officialPath),{...initial,state:'cancelled'}));
    const decline=await G.cloud.requestOfficial(cid,A.uid);
    ok('unscheduled invitation allowed',(await A.cloud.getOfficial(decline)).scheduledAt===0);
    await A.cloud.respondOfficial(decline,'declined');
    ok('recipient declines invitation',(await G.cloud.getOfficial(decline)).state==='declined');
    const cancel=await A.cloud.requestOfficial(cid,G.uid);
    await A.cloud.respondOfficial(cancel,'cancelled');
    ok('sender cancels pending invitation',(await G.cloud.getOfficial(cancel)).state==='cancelled');
    await F.cloud.changeStatus(cid,'suspended');
    await denied('suspended campaign cannot invite',()=>A.cloud.requestOfficial(cid,G.uid));
    await F.cloud.changeStatus(cid,'active');
    assert.deepEqual(await A.cloud.getRoster(cid),rosterA);
    ok('official agreement does not mutate company or start a room');
        const challenge=await A.api.request(cid,G.uid);
    await G.api.respond(challenge,'accepted');
    const a=await A.api.open(challenge,'create'),b=await G.api.open(challenge);rooms.push(a,b);
    let sa,sb,errors=[];a.subscribe(s=>sa=s,e=>errors.push(e));b.subscribe(s=>sb=s,e=>errors.push(e));
    await wait('cloud two connected players',()=>sa?.connected&&sb?.connected&&sa.guestOnline&&sb.hostOnline);
    ok('canonical cloud campaign creates its own real friendly room',a.temporary&&b.temporary&&sa.hostCompany.name===armyA.name);
    await a.startSetup();await wait('setup received',()=>sb?.setup?.id);const sid=sa.setup.id;
    await a.selectAdvantage(sid,'none');await wait('advantage received',()=>sb.setup?.advantage);
    await a.selectScenario(sid,'manual',1);await wait('scenario received',()=>sb.setup?.scenario);
    await a.confirmSetup(sid);await wait('host ready',()=>sb.setup?.hostReady);
    await b.confirmSetup(sid);await wait('both ready',()=>sa.setup?.locked);
    await a.startMatch(sid,'up',0);await wait('game started',()=>sb?.match);
    await a.scoreCriterion(0,5);await wait('score received',()=>sb.match?.hostScore?.points===5);
    await b.scoreCriterion(0,3);await wait('score received',()=>sa.match?.guestScore?.points===3);
    await a.confirmFinish();await wait('host finishes',()=>sb.match?.finish?.host);
    await b.confirmFinish();await wait('both finish',()=>sa.match?.finish?.guest);
    const result=await a.verifiedResult();
    ok('real repository friendly result confirmed',result.temporary&&result.id.startsWith('friendly-')&&result.score[0]===5&&result.score[1]===3);
    await a.markApplied();await wait('host applied',()=>sb.match?.applied?.host);
    await b.markApplied();await wait('both applied',()=>sa.match?.applied?.guest);
    await a.close();await wait('closed',()=>sb.closed);await a.leave();await b.leave();
    assert.deepEqual(await A.cloud.getRoster(cid),rosterA);
    ok('official roster unchanged after the full network battle');
    assert.equal(errors.length,0);
    // New SDK instance for same authenticated user: data comes from cloud, no local profile switch.
    const recovered=await client('cloud-alice-second-device',true,A.user.email);
    assert.equal(recovered.uid,A.uid);assert.notEqual(recovered.db,A.db);
    assert.deepEqual((await recovered.cloud.list()).map(x=>x.id),[cid]);assert.deepEqual(await recovered.cloud.getRoster(cid),rosterA);ok('campaign and roster recovered by a separate signed-in SDK client');
    ok('official agreement recovered by separate device',(await recovered.cloud.getOfficial(official)).state==='accepted');
    await F.cloud.leave(cid,G.uid,'Ritiro amministrativo');
    await denied('expelled participant cannot read campaign',()=>G.cloud.getMeta(cid));
    await denied('expelled participant cannot read own roster',()=>G.cloud.getRoster(cid));
    await denied('expelled participant cannot read official invitation',()=>G.cloud.getOfficial(official));
    ok('expulsion releases player slot',(await F.cloud.getAdmission(cid)).players===1);
    await A.cloud.leave(cid);
    ok('withdrawal releases player slot',(await F.cloud.getAdmission(cid)).players===0);
    await denied('withdrawn participant cannot create new challenge',()=>A.api.request(cid,G.uid));
    // Founder can revoke code in active campaign even though late entry disabled.
    await F.cloud.revokeInvite(code);
    await denied('revoked invite cannot be read by outsider',()=>get(ref(L.db,p+'/invites/'+token)));
    // Verify alternative configured visibility and approval modes using real client-created campaigns.
    const full=await F.cloud.create({name:'Full visibility',founderPlayer:true,companyApproval:false,visibility:'full',companies:'new',lateJoin:true,limit:2},'Founder');
    await F.cloud.changeStatus(full,'active');
    await A.cloud.join(await F.cloud.issueInvite(full,{maxUses:1}),'Alice');
    ok('late entry when explicitly enabled',(await F.cloud.getAdmission(full)).players===2);
    await denied('existing company forbidden by new-only rules',()=>A.cloud.submitCompany(full,armyA,sumA,'existing'));
    await A.cloud.submitCompany(full,armyA,sumA,'new');
    ok('optional approval bypass works under explicit regulation',(await A.cloud.getCompany(full)).state==='approved');
    assert.equal((await F.cloud.getRoster(full,A.uid)).name,armyA.name);ok('founder player counts as a participant');
    await F.cloud.submitCompany(full,armyG,sumG,'new');
    assert.equal((await A.cloud.getRoster(full,F.uid)).name,armyG.name);ok('full visibility allows opponent full roster');
    const middle=await F.cloud.create({name:'Middle visibility',founderPlayer:true,companyApproval:false,visibility:'middle',limit:2},'Founder');
    await A.cloud.join(await F.cloud.issueInvite(middle,{maxUses:1}),'Alice');
    await F.cloud.submitCompany(middle,armyG,sumG,'new');
    assert.ok(Array.isArray(await A.cloud.getMiddle(middle,F.uid)));ok('intermediate visibility allows only projected units');
    await denied('intermediate visibility blocks full roster',()=>A.cloud.getRoster(middle,F.uid));
    const fake={meta:{...(await F.cloud.getMeta(middle)),createdAt:{'.sv':'timestamp'},owner:F.uid},admission:{players:1,observers:0,revision:0,lastUid:F.uid},members:{[F.uid]:{name:'Founder',kind:'player',state:'active',admin:true,reason:'',joinedAt:{'.sv':'timestamp'}},[L.uid]:{name:'Fake',kind:'player',state:'active',admin:true,reason:'',joinedAt:{'.sv':'timestamp'}}}};
    await denied('root creation cannot mint extra member or admin',()=>set(ref(F.db,'campaignCloudV1/'+'f'.repeat(32)),fake));
    assert.equal(await ownerRead('accountBackups'),null);ok('no personal backup created or changed');
    console.log('CAMPAIGN CLOUD SDK INTEGRATION: '+passed+' passed');
}finally{
    for(const stop of stops)stop();for(const transport of transports)transport.dispose();for(const room of rooms)await room.leave();
    for(const app of apps){try{goOffline(getDatabase(app));await deleteApp(app);}catch(_){}}
}
process.exit(0);
