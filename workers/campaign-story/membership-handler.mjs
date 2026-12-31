/* Preparation API: internal candidate, disabled unless explicitly enabled.
 * No official battle, no arbitrary Firebase access, no raw approval evidence. */
import {createNarrativeReservationRepository,narrativeActiveMembershipSupport,narrativeBattleMembershipSupport,narrativeResolutionMembershipSupport,createNarrativeResolutionRepository} from '../../src/campaign-story-reservations.mjs';
import {createNarrativeBattleRepository} from '../../src/campaign-story-battle-repository.mjs';
import {createNarrativeRoomRepository} from '../../src/campaign-story-online-room.mjs';
import {validateNarrativeOfflinePost,validateNarrativeOnlinePost} from '../../src/campaign-story-post-validation.mjs';
import {createNarrativeJourneyRepository,narrativeJourneyMembershipSupport} from '../../src/campaign-story-journey-repository.mjs';
import {createNarrativeRepository} from '../../src/campaign-story-repository.mjs';
import {foundationOptions,foundedStarter,validateFounded} from '../../src/campaign-story-starters.mjs';
import {portableCandidate} from '../../src/campaign-story-import.mjs';
import {StoryError} from './handler.mjs';
import sides from '../../src/campaign-story-sides.mjs';
const ID=/^[a-f0-9]{32}$/,CODE=/^[a-f0-9]{32}\.[a-f0-9]{32}$/,UID=/^[A-Za-z0-9_-]{1,128}$/;
const MAX=320*1024;
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const int=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b;
const match=(v,r)=>typeof v==='string'&&r.test(v);
const hex=b=>Array.from(b,v=>v.toString(16).padStart(2,'0')).join('');
const hash=async(code)=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('narrative-invite-v2:'+code))));
const schema={create:['requestId','settings','project'],read:['id'],list:['offset'],invite:['id','revision','kind','maxUses','hours'],join:['code'],revokeInvite:['id','revision','code'],revise:['id','revision','project'],foundationCatalog:[],foundationOptions:['faction'],stageNew:['id','revision','name','faction','command'],stageExisting:['id','revision','file'],pendingRoster:['id','snapshotId'],review:['id','revision','snapshotId','decision','reason'],withdraw:['id','revision','snapshotId'],setAdmin:['id','revision','target','enabled'],ownRoster:['id'],leave:['id','revision','target','reason'],closedMember:['id','revision','target'],offerOwnership:['id','revision','target','reason'],revokeOwnership:['id','revision'],acceptOwnership:['id','revision'],recoverOwnership:['id','revision','reason'],delegateReview:['id','revision','snapshotId','target'],revokeReview:['id','revision','snapshotId']};
const activeActions={activate:['id','revision'],proposeFixture:['id','revision','number','choice','scenario'],consentFixture:['id','revision','number','matchId'],cancelFixture:['id','revision','number','matchId','reason']};
const offlineActions={startOfflineBattle:['id','revision','number','matchId'],readBattle:['id','number','matchId'],prepareBattleOffline:['id','number','matchId'],declareBattleOffline:['id','revision','number','matchId','post'],withdrawBattleOffline:['id','revision','number','matchId'],commitBattleOffline:['id','revision','number','matchId','post'],battleHistory:['id','number','matchId']};
const onlineActions={startOnlineBattle:['id','revision','number','matchId'],openBattleRoom:['id','number','matchId'],roomSync:['id','number','matchId','roomId'],roomCommand:['id','number','matchId','roomId','roomRevision','command','args'],confirmBattleOnline:['id','revision','number','matchId'],commitBattleOnline:['id','revision','number','matchId','post']};
const resolutionActions={resolveFixture:['id','revision','number','matchId','kind','reason','goodPoints','evilPoints'],replanFixture:['id','revision','number','matchId','kind','reason'],openExtraFixture:['id','revision'],decideNarrativeNode:['id','revision','outcome','reason']};
const journeyActions={advanceJourney:['id','revision'],closeJourney:['id','revision','reason'],archivedBattles:['id','nodeId']};
const invalid=()=>{throw new StoryError(400,'INVALID','Richiesta non valida.')};
async function input(req,activeEnabled,offlineBattleEnabled,onlineBattleEnabled,resolutionEnabled,progressionEnabled){
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||'')||!req.body)invalid();
 const l=Number(req.headers.get('content-length')||0);if(!int(l,0,MAX))invalid();
 const reader=req.body.getReader(),chunks=[];let total=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>MAX){await reader.cancel();invalid()}chunks.push(value)}}finally{reader.releaseLock()}
 const buf=new Uint8Array(total);let at=0;for(const c of chunks){buf.set(c,at);at+=c.length}
 let v;try{v=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buf))}catch{invalid()}
 const allowed=activeEnabled?{...schema,...activeActions,...(offlineBattleEnabled?offlineActions:{}),...(onlineBattleEnabled?onlineActions:{}),...(resolutionEnabled?resolutionActions:{}),...(progressionEnabled?journeyActions:{})}:schema;
 const routed=progressionEnabled&&record(v)&&(Object.hasOwn(offlineActions,v.action)||Object.hasOwn(onlineActions,v.action))&&Object.hasOwn(v,'nodeId');
 if((routed||v?.action==='archivedBattles')&&!match(v.nodeId,/^[A-Za-z0-9_-]{1,64}$/))invalid();
 if(!record(v)||typeof v.action!=='string'||!Object.hasOwn(allowed,v.action)||Object.keys(v).length!==allowed[v.action].length+1+Number(routed)||!allowed[v.action].every(k=>Object.hasOwn(v,k)))invalid();
 for(const k of ['id','requestId','snapshotId','matchId','roomId'])if(Object.hasOwn(v,k)&&!(k==='matchId'&&v.action==='resolveFixture'&&v[k]===null)&&!match(v[k],ID))invalid();
 if(Object.hasOwn(v,'revision')&&!int(v.revision,1,2147483646))invalid();
 if(Object.hasOwn(v,'code')&&!match(v.code,CODE))invalid();
 if(v.action==='list'&&!int(v.offset,0,MAX))invalid();
 if(v.action==='invite'&&(!['player','observer'].includes(v.kind)||!int(v.maxUses,1,20)||!int(v.hours,1,720)))invalid();
 if(v.action==='revokeInvite'&&!v.code.startsWith(v.id+'.'))invalid();
 if(v.action==='stageNew'&&(typeof v.name!=='string'||typeof v.faction!=='string'||!Array.isArray(v.command)))invalid();
 if(v.action==='foundationOptions'&&typeof v.faction!=='string')invalid();
 if(v.action==='stageExisting'&&!record(v.file))invalid();
 if(v.action==='review'&&(!['approved','rejected'].includes(v.decision)||typeof v.reason!=='string'||v.reason.length>240))invalid();
 if(Object.hasOwn(v,'target')&&!match(v.target,UID))invalid();
 if(Object.hasOwn(v,'reason')&&(typeof v.reason!=='string'||v.reason.length>240))invalid();
 if(v.action==='setAdmin'&&(!match(v.target,UID)||typeof v.enabled!=='boolean'))invalid();
 if(Object.hasOwn(v,'number')&&!int(v.number,1,resolutionEnabled?45:40))invalid();
 if(v.action==='resolveFixture'&&(!['excluded','administrative'].includes(v.kind)||(v.kind==='excluded'?(v.goodPoints!==null||v.evilPoints!==null):(!int(v.goodPoints,0,999)||!int(v.evilPoints,0,999)))))invalid();
 if(v.action==='replanFixture'&&!['reschedule','replace'].includes(v.kind))invalid();
 if(v.action==='decideNarrativeNode'&&!['good','evil','draw'].includes(v.outcome))invalid();
 if(Object.hasOwn(resolutionActions,v.action)&&v.action!=='openExtraFixture'&&!v.reason.trim())invalid();
 if(Object.hasOwn(v,'post')&&(!record(v.post)||Object.keys(v.post).length!==3||!match(v.post.id,ID)||!int(v.post.revision,1,2147483647)||typeof v.post.text!=='string'))invalid();
 if(v.action==='roomCommand'&&(!int(v.roomRevision,1,1000000)||typeof v.command!=='string'||v.command.length>40||!Array.isArray(v.args)||v.args.length>5))invalid();
 if(v.action==='proposeFixture'){
  const c=v.choice,s=v.scenario;
  if(!record(c)||!(Object.keys(c).length===0||Object.keys(c).length===2&&match(c.goodUid,UID)&&match(c.evilUid,UID)))invalid();
  // Custom definitions may only come from the already published node. No
  // arbitrary browser-supplied custom scenario or result evidence.
  if(!record(s)||!(s.mode==='default'&&Object.keys(s).length===1||s.mode==='standard'&&Object.keys(s).length===2&&int(s.index,1,18)))invalid();
 }
 return v;
}
// Isolated test ceilings, not business limits for the future release.
// N4B2B-R1: two allowlisted test accounts, retain already consumed units.
const QUOTA={daily:240,stage:80,create:16};
const quotaError=code=>new StoryError(429,code,'Limite temporaneo di collaudo raggiunto.');
async function reserve(db,uid,action,now,assertOpen,progressionEnabled=false){
 const id=(await hash('quota:'+uid)).slice(0,32),day=Math.floor(now/86400000);
 const r=await db.get(id);
 let q={kind:'narrative-test-quota-v1',uid,day,units:0,stage:0,create:0};
 if(r.raw!==null){
  q=JSON.parse(r.raw);
  if(!record(q)||Object.keys(q).length!==6||q.kind!=='narrative-test-quota-v1'||q.uid!==uid||!int(q.day,0,day)||!int(q.units,0,QUOTA.daily)||!int(q.stage,0,QUOTA.stage)||!int(q.create,0,QUOTA.create))throw new StoryError(503,'VERIFY','Quota non verificata.');
  if(q.day!==day){q.day=day;q.units=0;}
 }
 // Weight by maximum number of large RTDB reads; reserve before all writes,
 // including failed/stale requests. Never refund uncertain writes.
 const cost=Object.hasOwn(journeyActions,action)?({advanceJourney:16,closeJourney:8,archivedBattles:8})[action]:progressionEnabled&&action==='revise'?10:Object.hasOwn(resolutionActions,action)?15:Object.hasOwn(offlineActions,action)?({startOfflineBattle:10,readBattle:5,prepareBattleOffline:12,declareBattleOffline:8,withdrawBattleOffline:6,commitBattleOffline:15,battleHistory:8})[action]:action==='list'?8:Object.hasOwn(activeActions,action)?7:['create','join','stageNew','stageExisting'].includes(action)?5:3;
 if(q.units+cost>QUOTA.daily)throw quotaError('DAILY_LIMIT');
 const stage=['stageNew','stageExisting'].includes(action);
 if(stage&&q.stage>=QUOTA.stage||action==='create'&&q.create>=QUOTA.create)throw quotaError('STORAGE_LIMIT');
 q.units+=cost;if(stage)q.stage++;if(action==='create')q.create++;
 await assertOpen();await db.put(id,JSON.stringify(q),r.etag);
}
// A distinct capped gameplay allowance avoids exhausting campaign administration
// through heartbeats. No automatic retries of failed writes or quota refunds.
async function reserveRoom(db,uid,action,now,assertOpen){
 const id=(await hash('room-quota:'+uid)).slice(0,32),day=Math.floor(now/86400000),r=await db.get(id);
 let q=r.raw===null?{kind:'narrative-room-quota-v1',uid,day,units:0}:JSON.parse(r.raw);
 if(q.kind!=='narrative-room-quota-v1'||q.uid!==uid||!int(q.day,0,day)||!int(q.units,0,1800))throw new StoryError(503,'VERIFY','Quota non verificata.');
 if(q.day!==day)q={...q,day,units:0};
 const cost=action==='roomSync'?1:action==='roomCommand'?3:10;
 if(q.units+cost>1800)throw quotaError('ROOM_LIMIT');
 q.units+=cost;await assertOpen();await db.put(id,JSON.stringify(q),r.etag);
}
export function createMembershipHandler({identity,db,origin,clock=()=>Date.now(),activeEnabled=false,offlineBattleEnabled=false,onlineBattleEnabled=false,resolutionEnabled=false,progressionEnabled=false}){
 offlineBattleEnabled=activeEnabled===true&&offlineBattleEnabled===true;onlineBattleEnabled=offlineBattleEnabled&&onlineBattleEnabled===true;resolutionEnabled=onlineBattleEnabled&&resolutionEnabled===true;progressionEnabled=resolutionEnabled&&progressionEnabled===true;
 return async req=>{
  const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Vary':'Origin'};
  const respond=(status,value)=>new Response(JSON.stringify(value),{status,headers});
  const url=new URL(req.url);
  if(url.pathname!=='/v2/narrative'||url.search||req.headers.get('Origin')!==origin)return respond(404,{code:'NOT_FOUND'});
  Object.assign(headers,{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type'});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method!=='POST')return respond(405,{code:'METHOD'});
  const auth=req.headers.get('Authorization')||'';
  if(!/^Bearer [A-Za-z0-9_.-]{1,8192}$/.test(auth))return respond(401,{code:'AUTH'});
  try{
   const v=await input(req,activeEnabled,offlineBattleEnabled,onlineBattleEnabled,resolutionEnabled,progressionEnabled),token=auth.slice(7),verified=await identity.verify(token);
   if(!match(verified?.uid,UID))return respond(401,{code:'AUTH'});
   const actor={uid:verified.uid,verified:true,allowlisted:true,accountClosed:false};
   await identity.assertOpen(actor.uid,token);
   await (Object.hasOwn(onlineActions,v.action)?reserveRoom:reserve)(db,actor.uid,v.action,clock(),()=>identity.assertOpen(actor.uid,token),progressionEnabled);
   const opts={db,clock,resolutionEnabled,assertOpen:async a=>{if(a.uid!==actor.uid)throw Error('Actor mismatch');await identity.assertOpen(a.uid,token)},validateInitial:x=>validateFounded(x,v.command),readClosed:uid=>identity.readClosed(uid)};
   const repo=createNarrativeRepository({...opts,activeSupport:progressionEnabled?narrativeJourneyMembershipSupport:resolutionEnabled?narrativeResolutionMembershipSupport:offlineBattleEnabled?narrativeBattleMembershipSupport:activeEnabled?narrativeActiveMembershipSupport:null});
   const journey=progressionEnabled?createNarrativeJourneyRepository({...opts,validatePost:x=>x.binding.source==='online'?validateNarrativeOnlinePost(x):validateNarrativeOfflinePost(x)}):null;
   const scoped=async()=>journey?{...opts,...await journey.scopeCurrent(actor,v.id)}:opts;
   let result;
   // Historical requests have a reached-node hint; the parent and archive
   // verify it, including the actual binding, UID and reservation.
   let route=null;
   if(journey&&(Object.hasOwn(offlineActions,v.action)||Object.hasOwn(onlineActions,v.action))&&v.action!=='roomSync')route=await journey.routeBattle(actor,v.id,v.nodeId,v.number,v.matchId);
   if(journey&&v.action==='archivedBattles')result=await journey.listArchived(actor,v.id,v.nodeId);
   else if(journey&&v.action==='closeJourney'){await journey.close(actor,v.id,v.revision,v.reason);result=await repo.read(actor,v.id);}
   else if(journey&&v.action==='advanceJourney'){await journey.advance(actor,v.id,v.revision);result=await repo.read(actor,v.id);}
   else if(route&&!route.current){
    const {id,number,matchId,revision,post}=v,n=route.nodeId;
    switch(v.action){
     case 'readBattle':case 'confirmBattleOnline':result=await journey.readArchived(actor,id,n,number,matchId);if(v.action==='confirmBattleOnline'&&result.binding.source!=='online')invalid();break;
     case 'prepareBattleOffline':result=await journey.readArchivedSetup(actor,id,n,number,matchId);if(result.binding.source!=='offline')invalid();break;
     case 'battleHistory':result=await journey.readArchivedHistory(actor,id,n,number,matchId);break;
     case 'commitBattleOffline':case 'commitBattleOnline':result=await journey.commitArchivedPost(actor,id,revision,n,number,matchId,post,v.action==='commitBattleOnline'?'online':'offline');break;
     case 'openBattleRoom':{const battle={readSetup:(a,i,num,m)=>journey.readArchivedSetup(a,i,n,num,m)};result=await createNarrativeRoomRepository({...opts,battle}).open(actor,id,number,matchId);break;}
     default:invalid();
    }
   }else if(resolutionEnabled&&Object.hasOwn(resolutionActions,v.action)){
    const room=createNarrativeRoomRepository(opts),resolution=createNarrativeResolutionRepository({...await scoped(),allowStarted:true,sealOnline:room.seal});
    const {id,revision,number,matchId,kind,reason,goodPoints,evilPoints,outcome}=v;
    if(v.action==='resolveFixture')await resolution.exclude(actor,id,revision,number,matchId,kind,reason,goodPoints,evilPoints);
    else if(v.action==='replanFixture')await resolution.replan(actor,id,revision,number,matchId,kind,reason);
    else if(v.action==='openExtraFixture')await resolution.openExtra(actor,id,revision);
    else await resolution.decide(actor,id,revision,outcome,reason);
    result=await repo.read(actor,id);
   }else if(onlineBattleEnabled&&Object.hasOwn(onlineActions,v.action)){
    let room;const battle=createNarrativeBattleRepository({...opts,...(route?.current??{}),readOnlineProof:b=>room.proof(b),validatePost:validateNarrativeOnlinePost});
    room=createNarrativeRoomRepository({...opts,battle});
    const {id,revision,number,matchId,roomId,roomRevision,command,args,post}=v,scope={id,number,matchId,roomId,...(v.nodeId?{nodeId:v.nodeId}:{})};
    switch(v.action){
     case 'startOnlineBattle':result=await battle.start(actor,id,revision,number,matchId,'online');break;
     case 'openBattleRoom':result=await room.open(actor,id,number,matchId);break;
     case 'roomSync':result=await room.sync(actor,scope);break;
     case 'roomCommand':{
      result=await room.command(actor,scope,roomRevision,command,args);
      // Persist the official score as soon as the second durable finish is
      // visible. If a distinct campaign CAS races, the final room stays
      // immutable and confirmBattleOnline safely reconciles it on resume.
      if(result.state.match?.finish?.host&&result.state.match.finish.guest){
       const fresh=await battle.read(actor,id,number,matchId);
       if(!fresh.result)await battle.confirmOnline(actor,id,fresh.revision,number,matchId);
      }
      break;
     }
     case 'confirmBattleOnline':result=await battle.confirmOnline(actor,id,revision,number,matchId);if(journey&&result.result)result={...result,revision:(await repo.read(actor,id)).revision};break;
     case 'commitBattleOnline':result=await battle.commitPost(actor,id,revision,number,matchId,post);break;
    }
   }else if(offlineBattleEnabled&&Object.hasOwn(offlineActions,v.action)){
    const battle=createNarrativeBattleRepository({...opts,...(route?.current??{}),validatePost:validateNarrativeOfflinePost});
    const {id,revision,number,matchId,post}=v;
    switch(v.action){
     case 'startOfflineBattle':result=await battle.start(actor,id,revision,number,matchId,'offline');break;
     case 'readBattle':result=await battle.read(actor,id,number,matchId);break;
     case 'prepareBattleOffline':result=await battle.readSetup(actor,id,number,matchId);break;
     case 'declareBattleOffline':result=await battle.declareOffline(actor,id,revision,number,matchId,post);if(journey&&result.result)result={...result,revision:(await repo.read(actor,id)).revision};break;
     case 'withdrawBattleOffline':result=await battle.withdrawOffline(actor,id,revision,number,matchId);break;
     case 'commitBattleOffline':result=await battle.commitPost(actor,id,revision,number,matchId,post);break;
     case 'battleHistory':result=await battle.readOwnHistory(actor,id,number,matchId);break;
    }
   }else if(activeEnabled&&Object.hasOwn(activeActions,v.action)){
    const fixture=createNarrativeReservationRepository({...(v.action==='activate'?opts:await scoped()),activeMembershipEnabled:true,returnMembershipView:true,battleEnabled:offlineBattleEnabled});
    switch(v.action){
     case 'activate':result=await fixture.activate(actor,v.id,v.revision);break;
     case 'proposeFixture':result=await fixture.propose(actor,v.id,v.revision,v.number,v.choice,v.scenario);break;
     case 'consentFixture':result=await fixture.consent(actor,v.id,v.revision,v.number,v.matchId);break;
     case 'cancelFixture':result=await fixture.cancel(actor,v.id,v.revision,v.number,v.matchId,v.reason);break;
    }
    if(journey)result=await repo.read(actor,v.id);
   }else switch(v.action){
    case 'create':result=await repo.create(actor,v.requestId,v.settings,v.project);break;
    case 'read':result=await repo.read(actor,v.id);break;
    case 'list':result=await repo.list(actor,v.offset);break;
    case 'invite':{
     const code=v.id+'.'+hex(crypto.getRandomValues(new Uint8Array(16)));
     const view=await repo.issue(actor,v.id,v.revision,{hash:await hash(code),kind:v.kind,maxUses:v.maxUses,expires:clock()+v.hours*3600000});
     result={code,view};break;
    }
    case 'join':result=await repo.join(actor,v.code.split('.')[0],null,await hash(v.code));break;
    case 'revokeInvite':result=await repo.revokeInvite(actor,v.id,v.revision,await hash(v.code));break;
    case 'revise':{const d=await repo.read(actor,v.id);if(journey&&d.status==='active'){await journey.revise(actor,v.id,v.revision,v.project);result=await repo.read(actor,v.id)}else result=await repo.reviseProject(actor,v.id,v.revision,v.project);break;}
    case 'foundationCatalog':result={factions:Object.entries(sides).map(([id,side])=>({id,side}))};break;
    case 'foundationOptions':result=foundationOptions(v.faction);break;
    case 'stageNew':result=await repo.stage(actor,v.id,v.revision,foundedStarter(v.name,v.faction,v.command),'new');break;
    case 'stageExisting':result=await repo.stage(actor,v.id,v.revision,portableCandidate(v.file),'existing');break;
    case 'pendingRoster':result=await repo.pendingRoster(actor,v.id,v.snapshotId);break;
    case 'review':result=await repo.review(actor,v.id,v.revision,v.snapshotId,v.decision,v.reason);break;
    case 'withdraw':result=await repo.withdraw(actor,v.id,v.revision,v.snapshotId);break;
    case 'setAdmin':result=await repo.setAdmin(actor,v.id,v.revision,v.target,v.enabled);break;
    case 'ownRoster':result=await repo.ownRoster(actor,v.id);break;
    case 'leave':result=await repo.leave(actor,v.id,v.revision,v.target,v.reason);break;
    case 'closedMember':result=await repo.closedMember(actor,v.id,v.revision,v.target);break;
    case 'offerOwnership':result=await repo.offerOwnership(actor,v.id,v.revision,v.target,v.reason);break;
    case 'revokeOwnership':result=await repo.revokeOwnership(actor,v.id,v.revision);break;
    case 'acceptOwnership':result=await repo.acceptOwnership(actor,v.id,v.revision);break;
    case 'recoverOwnership':result=await repo.recoverOwnership(actor,v.id,v.revision,v.reason);break;
    case 'delegateReview':result=await repo.delegateReview(actor,v.id,v.revision,v.snapshotId,v.target);break;
    case 'revokeReview':result=await repo.revokeReview(actor,v.id,v.revision,v.snapshotId);break;
   }
   if(activeEnabled){
    if(result?.mode==='narrative')result={...result,activeEnabled:true,...(offlineBattleEnabled?{offlineBattleEnabled:true}:{}),...(onlineBattleEnabled?{onlineBattleEnabled:true}:{}),...(resolutionEnabled?{resolutionEnabled:true}:{}),...(progressionEnabled?{progressionEnabled:true}:{})};
    else if(result?.view?.mode==='narrative')result={...result,view:{...result.view,activeEnabled:true,...(offlineBattleEnabled?{offlineBattleEnabled:true}:{}),...(onlineBattleEnabled?{onlineBattleEnabled:true}:{}),...(resolutionEnabled?{resolutionEnabled:true}:{}),...(progressionEnabled?{progressionEnabled:true}:{})}};
   }
   return respond(200,{result});
  }catch(e){
   if(e instanceof StoryError)return respond(e.status,{code:e.code});
   // No internal error, identifiers, private record or credential leaked.
   return respond(409,{code:'NOT_AVAILABLE'});
  }
 };
}
