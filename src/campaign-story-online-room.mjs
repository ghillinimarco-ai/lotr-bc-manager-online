/* Privileged narrative room. Same engine protocol, private CAS records, no
 * ordinary Firebase rooms or client-supplied result evidence. */
import setup from '../www/js/online-setup.js';
import match from '../www/js/online-match.js';
import custom from '../www/js/custom-scenarios.js';
import {narrativeSummary} from './campaign-story-rating.mjs';
const ok=(v,m='Stanza narrativa non disponibile')=>{if(!v)throw Error(m)};
const copy=v=>JSON.parse(JSON.stringify(v));
const canonical=v=>JSON.stringify(v,(_k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
const same=(a,b)=>canonical(a)===canonical(b);
const ID=/^[a-f0-9]{32}$/;
const roleOf=(b,uid)=>b[b.hostSide].uid===uid?'host':b[b.hostSide==='good'?'evil':'good'].uid===uid?'guest':null;
const roles=['host','guest'];
const index=b=>b.scenario.mode==='standard'?b.scenario.index:0;
const definition=b=>b.scenario.mode==='custom'?b.scenario.definition:null;
const parsed=(r)=>match.read(r.battle,r.binding.matchId,index(r.binding),definition(r.binding),custom);
const setupState=r=>setup.readSetup(r.setup,'host','guest');
const active=(r,role,now)=>Number.isSafeInteger(r.presence[role])&&now-r.presence[role]<90000;
const roomKey=async id=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('narrative-room-v1:'+id))),x=>x.toString(16).padStart(2,'0')).join('').slice(0,32);
function policy(r){
 const a=r.companies.host,b=r.companies.guest,d=Math.abs(a.rating-b.rating),low=a.rating<b.rating?'host':'guest',role=d<15?'host':low;
 const opts=['none',...(d>=15?['infl','rr']:[]),...(d>=30?['xp','tk','amb']:[]),...(d>=70&&!r.companies[low].hasWanderer?['wd']:[])];
 return {role,opts,low:d<15?null:low};
}
const arity={startSetup:0,selectAdvantage:3,selectScenario:5,confirmSetup:1,resetSetup:1,startMatch:3,clockAction:1,scoreCriterion:2,rollDice:1,confirmFinish:0,cancelFinish:0};
function validateCommand(action,args){
 ok(Object.hasOwn(arity,action)&&Array.isArray(args)&&(args.length===arity[action]||action==='selectScenario'&&args.length===3)&&args.every(x=>typeof x==='string'&&x.length<=120||Number.isSafeInteger(x)));
}
function projection(r,role,now){
 return {roomId:r.binding.matchId,revision:r.revision,serverTime:now,state:{closed:false,role,guestJoined:true,hostOnline:active(r,'host',now),guestOnline:active(r,'guest',now),
  hostCompany:r.companies.host,guestCompany:r.companies.guest,setup:setupState(r),match:parsed(r),offset:0,connected:true,pending:false,identityLost:false,invalidCustomMatch:false,
  scenarioIndex:index(r.binding)||null,customScenario:definition(r.binding)}};
}
function transition(r,role,action,args,now,random){
 validateCommand(action,args);
 const b=r.binding,id=b.matchId,s=setupState(r),m=parsed(r),p=policy(r);
 if(action==='startSetup'){ok(role==='host'&&!r.setup&&!r.battle);r.setup={version:2,id};return}
 ok(s&&(!['selectAdvantage','selectScenario','confirmSetup','resetSetup','startMatch'].includes(action)||args[0]===id));
 if(action==='selectAdvantage'){
  ok(!r.battle&&!s.hostReady&&!s.guestReady&&!s.advantage&&role===p.role);
  const value=setup.advantage(...args);ok(setup.validateChoice(value,s.version,r.companies.host,r.companies.guest,role,true));r.setup.advantage=value;return;
 }
 if(action==='selectScenario'){
  ok(!r.battle&&s.advantage&&!s.scenario&&!s.hostReady&&!s.guestReady&&role===(setup.counts(s.advantage).amb===1?p.low:'host'));
  const v=setup.scenario(args[0],args[1],args[2],args[3]??0,args[4]??0);
  ok(definition(b)?v.mode==='none':v.mode==='manual'&&v.index===index(b));
  r.setup.scenario=v;return;
 }
 if(action==='confirmSetup'){ok(!r.battle&&s.scenario);r.setup.ready={...r.setup.ready,[role]:id};return}
 if(action==='resetSetup'){ok(role==='host'&&!r.battle&&!s.locked);r.setup=null;return}
 if(action==='startMatch'){ok(role==='host'&&s.locked&&!r.battle);r.battle=match.initial(...args);return}
 ok(m&&s.locked);
 if(action==='confirmFinish'){
  const c=match.confirmation(m);r.battle.finish={...r.battle.finish,[role]:c};return;
 }
 if(action==='cancelFinish'){ok(match.locked(m)&&!match.final(m));delete r.battle.finish;return}
 ok(!match.locked(m));
 if(action==='clockAction'){ok(role==='host');r.battle.clock=match.nextClock(m.clock,args[0],now);return}
 if(action==='scoreCriterion'){
  const k=role+'Score',d=definition(b);
  r.battle[k]=d?match.nextCustomCriterion(m[k],d,role==='host'?'attacker':'defender',...args,custom):match.nextCriterion(m[k],index(b),...args);return;
 }
 if(action==='rollDice'){
  const k=match.nextRollKey(m.dice,role);ok(m.dice.length<800,'Registro dadi pieno');
  const faces=match.rollFaces(args[0],random);
  r.battle.dice??={};r.battle.dice[role]??={};r.battle.dice[role][k]={faces,at:now};return {key:k,faces};
 }
 throw Error('Azione non disponibile');
}
export function createNarrativeRoomRepository({db,battle,assertOpen,readClosed,clock=()=>Date.now(),random=b=>crypto.getRandomValues(b)}){
 async function actor(a){ok(a?.verified===true&&a.allowlisted===true&&a.accountClosed===false&&typeof a.uid==='string');await assertOpen(a);ok(await readClosed(a.uid)===false);return a.uid}
 async function get(id){
  ok(typeof id==='string'&&ID.test(id));const key=await roomKey(id),v=await db.get(key);
  if(v.raw===null)return {key,...v,r:null};
  const r=JSON.parse(v.raw);
  if(r.kind==='narrative-room-sealed-v1'){ok(r.binding?.source==='online'&&r.binding.matchId===id&&r.revision===1&&r.seal&&typeof r.seal.by==='string'&&typeof r.seal.reason==='string'&&Number.isSafeInteger(r.seal.at));return {key,...v,r};}
  ok(r.kind==='narrative-room-v1'&&r.binding?.source==='online'&&r.binding.matchId===id&&Number.isSafeInteger(r.revision)&&r.revision>=1&&r.companies&&r.presence&&(!r.battle||parsed(r)));
  return {key,...v,r};
 }
 async function put(v,r,a){
  const raw=JSON.stringify(r);ok(new TextEncoder().encode(raw).length<=64*1024);await actor(a);
  await db.put(v.key,raw,v.etag);
 }
 async function access(a,scope,requireCampaign=false){
  const uid=await actor(a),v=await get(scope.roomId),b=v.r?.binding;
  ok(b&&b.campaignId===scope.id&&b.number===scope.number&&b.reservationId===scope.matchId&&(!scope.nodeId||scope.nodeId===b.nodeId));
  const role=roleOf(b,uid);ok(role&&!v.r.seal,'Stanza annullata dall’amministrazione');
  if(requireCampaign){const d=await battle.read(a,scope.id,scope.number,scope.matchId);ok(same(d.binding,b)&&!d.ownReceipt)}
  return {...v,role};
 }
 async function open(a,id,number,reservationId){
  const uid=await actor(a),d=await battle.readSetup(a,id,number,reservationId),b=d.binding;
  ok(b.source==='online');const role=roleOf(b,uid);ok(role);
  let v=await get(b.matchId);
  if(v.r){ok(same(v.r.binding,b)&&!v.r.seal,'Stanza annullata dall’amministrazione');return {...projection(v.r,role,clock()),own:d.own,binding:b}}
  const own=narrativeSummary(d.own),opponent=narrativeSummary(d.opponent);
  const r={kind:'narrative-room-v1',binding:b,revision:1,companies:{[role]:own,[role==='host'?'guest':'host']:opponent},presence:{[role]:clock()},setup:null,battle:null};
  try{await put(v,r,a);v={...v,r}}catch(e){v=await get(b.matchId);if(!v.r||!same(v.r.binding,b)||v.r.seal)throw e}
  return {...projection(v.r,role,clock()),own:d.own,binding:b};
 }
 async function sync(a,scope){
  const v=await access(a,scope),now=clock();
  // Refresh presence at most once per 45 seconds. A heartbeat never changes
  // the gameplay revision, and a CAS race is resolved by a fresh read.
  if(!match.final(parsed(v.r))&&(!v.r.presence[v.role]||now-v.r.presence[v.role]>=45000)){
   const r=copy(v.r);r.presence[v.role]=now;try{await put(v,r,a);v.r=r}catch{const fresh=await access(a,scope);v.r=fresh.r}
  }
  return projection(v.r,v.role,now);
 }
 async function command(a,scope,revision,action,args){
  const v=await access(a,scope,true),r=copy(v.r),now=clock();
  ok(revision===r.revision&&!match.final(parsed(r)),'Stanza aggiornata o conclusa');
  const other=v.role==='host'?'guest':'host';ok(await readClosed(r.binding[r.binding.hostSide].uid)===false&&await readClosed(r.binding[r.binding.hostSide==='good'?'evil':'good'].uid)===false);
  // No phantom play against a never-connected opponent. Recovery stays possible.
  ok(active(r,other,now)||action==='cancelFinish'||action==='clockAction'&&args?.[0]==='pause','Avversario non connesso');
  const roll=transition(r,v.role,action,args,now,random);
  ok(!r.battle||parsed(r),'Stato battaglia non valido');
  r.revision++;r.presence[v.role]=now;await put(v,r,a);
  return {...projection(r,v.role,now),...(roll?{roll}:{})};
 }
 async function proof(b){
  const v=await get(b.matchId),r=v.r;ok(r&&same(r.binding,b)&&!r.seal);
  const m=parsed(r),s=setupState(r);
  ok(s?.locked&&match.final(m)&&(definition(b)?s.scenario.mode==='none':s.scenario.mode==='manual'&&s.scenario.index===index(b)));
  return {binding:b,from:b[b.hostSide].uid,to:b[b.hostSide==='good'?'evil':'good'].uid,battle:{id:b.matchId,scenario:b.scenario,finish:{host:true,guest:true},hostScore:m.hostScore.points,guestScore:m.guestScore.points}};
 }
 // Trusted postbattle allowance from the final, private room. Not an HTTP command.
 async function ratingAllowance(b,side){
  const v=await get(b.matchId),r=v.r;ok(r&&same(r.binding,b)&&!r.seal);
  const s=setupState(r),m=parsed(r);ok(s?.locked&&match.final(m)&&['good','evil'].includes(side));
  if(s.version===1)return null; // preserve the previously accepted legacy post policy
  const p=policy(r),role=side===b.hostSide?'host':'guest';
  ok(setup.validateChoice(s.advantage,s.version,r.companies.host,r.companies.guest,p.role,true));
  const q=role===p.low?setup.counts(s.advantage):{infl:0,xp:0};
  return {infl:q.infl,xp:q.xp,exact:true};
 }
 // Trusted N4D adapter only, never a room command. The room CAS wins
 // against a concurrent final confirmation or loses without discarding it.
 async function seal(context,b,why){
  const uid=await actor(context);ok(context.member?.uid===uid&&context.member.state==='active'&&context.member.admin===true&&b?.source==='online'&&typeof why==='string'&&why===why.trim()&&why.length>0&&why.length<=240,'Amministratore richiesto');
  const v=await get(b.matchId);if(v.r){ok(same(v.r.binding,b));if(v.r.seal)return copy(v.r.seal);ok(!match.final(parsed(v.r)),'Risultato online già confermato: recuperarlo prima di intervenire');}
  const seal={by:uid,reason:why,at:clock()};ok(Number.isSafeInteger(seal.at)&&seal.at>=0);
  const r=v.r?{...copy(v.r),seal,revision:v.r.revision+1}:{kind:'narrative-room-sealed-v1',binding:copy(b),revision:1,seal};
  try{await put(v,r,context)}catch(e){const fresh=await get(b.matchId);if(!fresh.r||!same(fresh.r.binding,b)||!fresh.r.seal)throw e;return copy(fresh.r.seal)}return copy(seal);
 }
 return Object.freeze({open,sync,command,proof,ratingAllowance,seal});
}
