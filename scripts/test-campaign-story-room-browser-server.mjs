/* JSON-lines test-only transport: real Worker handler, synthetic accounts,
 * private in-memory CAS. No network, credentials, or remote Firebase. */
import readline from 'node:readline';
import F from '../tests/campaign/narrative-fixtures.js';
import {createMembershipHandler} from '../workers/campaign-story/membership-handler.mjs';
import {StoryError} from '../workers/campaign-story/handler.mjs';
import {foundationOptions} from '../src/campaign-story-starters.mjs';
import {narrativeSummary} from '../src/campaign-story-rating.mjs';
import {validateNarrativeOfflinePost,validateNarrativeOnlinePost} from '../src/campaign-story-post-validation.mjs';
const store=new Map();let serial=0;
const db={get:async k=>store.get(k)||{raw:null,etag:'0'},put:async(k,raw,etag)=>{if((store.get(k)?.etag||'0')!==etag)throw new StoryError(409,'RELOAD','conflict');store.set(k,{raw,etag:String(++serial)})}};
const origin='https://narrative.test';
const identity={verify:async token=>{if(!['owner','player','other'].includes(token))throw new StoryError(401,'AUTH','Invalid');return {uid:token}},assertOpen:async()=>{},readClosed:async()=>false};
const handler=createMembershipHandler({identity,db,origin,activeEnabled:true,offlineBattleEnabled:true,onlineBattleEnabled:true,resolutionEnabled:process.argv.includes('--resolution')||process.argv.includes('--progression'),progressionEnabled:process.argv.includes('--progression')});
const frozen=new Map();
const send=async(uid,body)=>{const r=await handler(new Request('https://worker.test/v2/narrative',{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+uid,'Content-Type':'application/json'},body:JSON.stringify(body)}));const value={status:r.status,...await r.json()};
 if(['openBattleRoom','prepareBattleOffline'].includes(body.action)&&r.ok)frozen.set(uid,value.result);
 if(['commitBattleOffline','commitBattleOnline'].includes(body.action)&&!r.ok){const original=frozen.get(uid);console.error('SYNTHETIC POST REJECTED',uid,r.status,value.code,value.message);if(original){const post=JSON.parse(body.post.text),b=original.binding,side=b.good.uid===uid?'good':'evil',row=post.campaignHistory[0],result=side==='good'?{goodPoints:row.score[0],evilPoints:row.score[1]}:{goodPoints:row.score[1],evilPoints:row.score[0]};const check=body.action==='commitBattleOnline'?validateNarrativeOnlinePost:validateNarrativeOfflinePost;console.error('SYNTHETIC VALIDATOR',check({binding:b,side,base:original.own,post,result},e=>console.error(e.stack)));console.error(JSON.stringify({row,infl:post.infl,oro:post.oro,units:[...post.h,...post.t].map(u=>({key:u.narrativeBattleUnit,model:u.model,name:u.name,xp:u.xp,g:u.g,mod:u.mod,mfw:u.mfw,inj:u.inj,adv:u.advPending}))}));}}
 return value};
const api=async(uid,body)=>{const r=await send(uid,body);if(r.status!==200)throw Error(JSON.stringify({body,r}));return r.result};
const settings={limit:20,founderPlayer:false,spectators:false,lateJoin:false,companyApproval:false,companies:'both',replacementAllowed:true};
let v=await api('owner',{action:'create',requestId:'a'.repeat(32),settings,project:F.sample()});const id=v.id;
const inv=await api('owner',{action:'invite',id,revision:v.revision,kind:'player',maxUses:2,hours:1});
for(const [uid,faction,name] of [['player','Minas_Tirith','Company A'],['other','Mordor','Company B']]){
 v=await api(uid,{action:'join',code:inv.code});
 const opts=foundationOptions(faction),command=opts.troops.filter(u=>u.eligible).slice(0,3).map((u,i)=>({index:u.index,path:['Combat','Channeling','March'][i],name:'Hero '+i}));
 const res=await api(uid,{action:'stageNew',id,revision:v.revision,name,faction,command});v={...v,revision:res.campaignRevision};
}
v=await api('owner',{action:'activate',id,revision:v.revision});
v=await api('player',{action:'proposeFixture',id,revision:v.revision,number:1,choice:{goodUid:'player',evilUid:'other'},scenario:{mode:'default'}});
const matchId=v.slots[0].id,args={id,number:1,matchId};
v=await api('player',{action:'consentFixture',revision:v.revision,...args});v=await api('other',{action:'consentFixture',revision:v.revision,...args});
if(process.argv.includes('--offline')){
 const scheduledAt=v.slots[0].reservedAt, started=await api('player',{action:'startOfflineBattle',revision:v.revision,...args}),packages={};
 for(const uid of ['player','other']){const d=await api(uid,{action:'prepareBattleOffline',...args}),b=d.binding,h=b.hostSide,z=h==='good'?'evil':'good',side=b.good.uid===uid?'good':'evil';
 packages[uid]={schema:1,mode:'narrative',number:1,uid,campaignId:id,from:b[h].uid,to:b[z].uid,id:b.matchId,campaignName:'Test narrativa offline',scheduledAt,reservedAt:scheduledAt,hostRevision:b[h].revision,guestRevision:b[z].revision,rulesVersion:1,scenarioIndex:1,scenarioName:'Chance Encounter',own:narrativeSummary(d.own),opponent:narrativeSummary(d.opponent),copy:{temporary:true,sourceRevision:b[side].revision,roster:d.own}};
 }
 console.log(JSON.stringify({id,matchId,packages}));
}else console.log(JSON.stringify({id,matchId}));
for await(const line of readline.createInterface({input:process.stdin,crlfDelay:Infinity})){
 try{const {uid,body}=JSON.parse(line);console.log(JSON.stringify(await send(uid,body)))}catch(e){console.log(JSON.stringify({status:500,code:'FAILED'}))}
}
