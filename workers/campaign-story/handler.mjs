/* N3B isolated narrative project transport. No ordinary campaign paths or
 * official results. Only the authenticated service can access private data. */
import {remoteProject,projectView,reviseProject,serializeStory,parseStory} from '../../src/campaign-story-domain.mjs';
const ID=/^[a-f0-9]{32}$/,UID=/^[A-Za-z0-9_-]{1,128}$/,HASH=/^[a-f0-9]{64}$/,MAX=320*1024;
const rec=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const keys=(v,ks)=>rec(v)&&Object.keys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k));
const rev=v=>Number.isSafeInteger(v)&&v>=1&&v<2147483647;
export class StoryError extends Error{constructor(status,code,message){super(message);this.status=status;this.code=code;}}
const fail=(s,c,m)=>{throw new StoryError(s,c,m)};
const invalid=()=>fail(400,'INVALID','Richiesta non valida.');
const denied=()=>fail(404,'NOT_FOUND','Progetto non disponibile.');
const conflict=()=>fail(409,'RELOAD','Progetto aggiornato o non modificabile. Ricarica.');
const unavailable=()=>fail(503,'VERIFY','Operazione non verificata. Ricarica prima di riprovare.');
const dataError=()=>fail(422,'PROJECT','Progetto narrativo non valido o immagini personali non disponibili.');
const hex=bytes=>Array.from(bytes,v=>v.toString(16).padStart(2,'0')).join('');
const random=()=>hex(crypto.getRandomValues(new Uint8Array(16)));
const digest=async s=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))));
const maxBytes=s=>typeof s==='string'&&s.length<=MAX&&new TextEncoder().encode(s).length<=MAX;
async function input(req){
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))invalid();
 const l=Number(req.headers.get('content-length')||0);if(!Number.isFinite(l)||l<0||l>MAX||!req.body)invalid();
 const reader=req.body.getReader(),chunks=[];let total=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>MAX){await reader.cancel();invalid()}chunks.push(value)}}
 finally{reader.releaseLock()}
 const buf=new Uint8Array(total);let at=0;for(const c of chunks){buf.set(c,at);at+=c.length}
 let v;try{v=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buf))}catch{invalid()}
 const schema={create:['action','project'],read:['action','id'],invite:['action','id','revision'],join:['action','code'],revise:['action','id','revision','project'],archive:['action','id','revision']};
 if(!rec(v)||typeof v.action!=='string'||!Object.hasOwn(schema,v.action)||!keys(v,schema[v.action]))invalid();
 if(Object.hasOwn(v,'id')&&(typeof v.id!=='string'||!ID.test(v.id)))invalid();
 if(Object.hasOwn(v,'revision')&&!rev(v.revision))invalid();
 if(v.action==='join'&&(typeof v.code!=='string'||!/^([a-f0-9]{32})\.([a-f0-9]{32})$/.test(v.code)))invalid();
 return v;
}
// Strict outer record; inner N3A project/history remains canonical. These
// are test-only preparations, not real campaign membership/rosters.
function checked(v){
 if(!keys(v,['schema','kind','owner','member','invite','status','revision','story'])||v.schema!==1||v.kind!=='narrative-test'||typeof v.owner!=='string'||!UID.test(v.owner)||!(v.member===null||typeof v.member==='string'&&UID.test(v.member)&&v.member!==v.owner)||!['preparation','archived'].includes(v.status)||!rev(v.revision))throw Error('Record invalid');
 if(v.invite!==null&&(!keys(v.invite,['hash','expires'])||typeof v.invite.hash!=='string'||!HASH.test(v.invite.hash)||!Number.isSafeInteger(v.invite.expires)||v.invite.expires<=0||v.member!==null||v.status!=='preparation'))throw Error('Invite invalid');
 const story=parseStory(serializeStory(v.story));if(story.history.length!==0)throw Error('Progress not enabled');
 return {...v,story};
}
function encode(v){const raw=JSON.stringify(checked(v));if(!maxBytes(raw))throw Error('Record too large');return raw}
function decode(raw){if(!maxBytes(raw))throw Error('Record invalid');return checked(JSON.parse(raw))}
function context(uid,v){const admin=uid===v.owner;if(!admin&&uid!==v.member)denied();return {uid,verified:true,allowlisted:true,accountClosed:false,member:{state:'active',kind:admin?'organizer':'player',admin}}}
const dto=(id,v,uid)=>({id,revision:v.revision,status:v.status,role:uid===v.owner?'admin':'player',joined:v.member!==null,view:projectView(context(uid,v),v.story.project,v.story.history)});
function headers(origin){return {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff',...(origin?{'Access-Control-Allow-Origin':origin}:{})}}
export function createStoryHandler({identity,db,origin,clock=()=>Date.now(),randomId=random}){
 if(origin!=='https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site')throw Error('Invalid origin');
 return async req=>{
  const requestOrigin=req.headers.get('Origin'),cors=requestOrigin===origin?origin:null;
  const json=(status,v)=>new Response(JSON.stringify(v),{status,headers:headers(cors)});
  try{
   if(requestOrigin&&!cors)fail(403,'ORIGIN','Origine non autorizzata.');
   const url=new URL(req.url);if(url.pathname!=='/v1/story'||url.search)denied();
   if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers(cors),'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Max-Age':'600'}});
   if(req.method!=='POST')fail(405,'METHOD','Metodo non consentito.');
   const auth=req.headers.get('Authorization')||'';if(!/^Bearer [A-Za-z0-9_.-]{1,8192}$/.test(auth))fail(401,'AUTH','Accedi di nuovo.');
   const token=auth.slice(7),actor=await identity.verify(token);if(!rec(actor)||typeof actor.uid!=='string'||!UID.test(actor.uid))fail(401,'AUTH','Accedi di nuovo.');
   const uid=actor.uid;
   await identity.assertOpen(uid,token);
   const v=await input(req);
   const save=async(id,value,etag)=>{
    let raw;try{raw=encode(value)}catch{dataError()}
    await identity.assertOpen(uid,token);await db.put(id,raw,etag);
   };
   if(v.action==='create'){
    let project;try{project=remoteProject(v.project);if(project.revision!==1)throw Error()}catch{dataError()}
    const id=randomId();if(!ID.test(id))unavailable();
    const before=await db.get(id);if(before.raw!==null)conflict();
    const next={schema:1,kind:'narrative-test',owner:uid,member:null,invite:null,status:'preparation',revision:1,story:{revision:1,project,history:[]}};
    await save(id,next,before.etag);return json(201,dto(id,next,uid));
   }
   const id=v.action==='join'?v.code.split('.')[0]:v.id,before=await db.get(id);if(before.raw===null)denied();
   let state;try{state=decode(before.raw)}catch{unavailable()}
   if(v.action==='join'){
    if(state.owner===uid||state.member!==null||state.status!=='preparation'||!state.invite||state.invite.expires<=clock()||state.invite.hash!==await digest(v.code))denied();
    const next={...state,member:uid,invite:null,revision:state.revision+1};
    await save(id,next,before.etag);return json(200,dto(id,next,uid));
   }
   const ctx=context(uid,state);
   if(v.action==='read'){await identity.assertOpen(uid,token);return json(200,dto(id,state,uid))}
   if(!ctx.member.admin)denied();
   if(state.status!=='preparation'||state.revision!==v.revision)conflict();
   let next={...state,revision:state.revision+1},code;
   if(v.action==='invite'){
    if(state.member!==null)conflict();const secret=randomId();if(!ID.test(secret))unavailable();
    code=id+'.'+secret;next.invite={hash:await digest(code),expires:clock()+24*60*60*1000};
   }else if(v.action==='revise'){
    let project;try{project=reviseProject(ctx,state.story.project,v.project,state.story.history)}catch{dataError()}
    next.story={...state.story,revision:state.story.revision+1,project};
   }else if(v.action==='archive'){next.status='archived';next.invite=null}
   else invalid();
   await save(id,next,before.etag);
   return json(200,{...dto(id,next,uid),...(code?{code}:{})});
  }catch(e){if(e instanceof StoryError)return json(e.status,{code:e.code,message:e.message});return json(503,{code:'VERIFY',message:'Operazione non verificata. Ricarica prima di riprovare.'})}
 };
}
