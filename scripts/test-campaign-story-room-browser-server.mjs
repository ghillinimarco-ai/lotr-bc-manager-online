/* JSON-lines test-only transport: real Worker handler, synthetic accounts,
 * private in-memory CAS. No network, credentials, or remote Firebase. */
import readline from 'node:readline';
import F from '../tests/campaign/narrative-fixtures.js';
import {createMembershipHandler} from '../workers/campaign-story/membership-handler.mjs';
import {StoryError} from '../workers/campaign-story/handler.mjs';
import {foundationOptions} from '../src/campaign-story-starters.mjs';
const store=new Map();let serial=0;
const db={get:async k=>store.get(k)||{raw:null,etag:'0'},put:async(k,raw,etag)=>{if((store.get(k)?.etag||'0')!==etag)throw new StoryError(409,'RELOAD','conflict');store.set(k,{raw,etag:String(++serial)})}};
const origin='https://narrative.test';
const identity={verify:async token=>{if(!['owner','player','other'].includes(token))throw new StoryError(401,'AUTH','Invalid');return {uid:token}},assertOpen:async()=>{},readClosed:async()=>false};
const handler=createMembershipHandler({identity,db,origin,activeEnabled:true,offlineBattleEnabled:true,onlineBattleEnabled:true});
const send=async(uid,body)=>{const r=await handler(new Request('https://worker.test/v2/narrative',{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+uid,'Content-Type':'application/json'},body:JSON.stringify(body)}));return {status:r.status,...await r.json()}};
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
console.log(JSON.stringify({id,matchId}));
for await(const line of readline.createInterface({input:process.stdin,crlfDelay:Infinity})){
 try{const {uid,body}=JSON.parse(line);console.log(JSON.stringify(await send(uid,body)))}catch(e){console.log(JSON.stringify({status:500,code:'FAILED'}))}
}
