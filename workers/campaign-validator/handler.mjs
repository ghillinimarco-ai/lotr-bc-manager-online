/* Isolated C2 validator. Only the authenticated player's UID is used for
 * paths. The caller never supplies a roster, summary, price, UID or rating. */
const ID=/^[a-f0-9]{32}$/,UID=/^[A-Za-z0-9_-]{1,128}$/;
const MAX_BODY=4096,MAX_ROSTER=256*1024;
const allowed=new Set(['active','preparation']);
const isRecord=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const keys=(v,expected)=>isRecord(v)&&Object.keys(v).length===expected.length&&expected.every(k=>Object.hasOwn(v,k));
const revision=n=>Number.isSafeInteger(n)&&n>=1&&n<2147483647;
class HttpError extends Error{constructor(status,code,message){super(message);this.status=status;this.code=code;}}
const fail=(status,code,message)=>{throw new HttpError(status,code,message)};
const invalid=()=>fail(400,'INVALID_REQUEST','Richiesta non valida.');
const conflict=()=>fail(409,'RELOAD','Compagnia aggiornata o non modificabile. Ricarica prima di riprovare.');
const unavailable=()=>fail(503,'VERIFY','Salvataggio non verificato. Ricarica la compagnia prima di riprovare.');
async function body(req){
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))invalid();
 const len=Number(req.headers.get('content-length')||0);if(!Number.isFinite(len)||len>MAX_BODY||len<0)invalid();
 if(!req.body)invalid();
 const reader=req.body.getReader(),chunks=[];let total=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>MAX_BODY){await reader.cancel();invalid();}chunks.push(value);}}
 finally{reader.releaseLock();}
 const bytes=new Uint8Array(total);let at=0;for(const c of chunks){bytes.set(c,at);at+=c.length;}
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{invalid();}
}
function command(v){
 if(!keys(v,['campaignId','revision','operation'])||typeof v.campaignId!=='string'||!ID.test(v.campaignId)||!revision(v.revision))invalid();
 const op=v.operation;
 if(!keys(op,['kind','index','slot','position','expected','item','currency'])||
    !['h','t'].includes(op.kind)||!['aw','eq'].includes(op.slot)||
    !Number.isSafeInteger(op.index)||op.index<0||op.index>=200||
    !Number.isSafeInteger(op.position)||op.position<0||op.position>=(op.kind==='h'&&op.slot==='aw'?5:6)||
    typeof op.expected!=='string'||op.expected.length>160||typeof op.item!=='string'||op.item.length>160||
    !['oro','infl','none'].includes(op.currency))invalid();
 return v;
}
const headers=origin=>({'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff',...(origin?{'Access-Control-Allow-Origin':origin}:{})});
function record(v,rev){return isRecord(v)&&v.state==='approved'&&v.revision===rev&&isRecord(v.summary)&&typeof v.summary.name==='string'&&typeof v.summary.faction==='string'&&Number.isSafeInteger(v.summary.rating)&&typeof v.summary.hasWanderer==='boolean';}
function parseRoster(raw){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>MAX_ROSTER)conflict();
 let v;try{v=JSON.parse(raw);}catch{conflict();}
 if(!keys(v,['name','data'])||typeof v.name!=='string'||!isRecord(v.data))conflict();
 const d=v.data;
 if(!Array.isArray(d.h)||!Array.isArray(d.t)||d.h.length+d.t.length>200||d.recruitment||d.commandSuccession?.pending||[...d.h,...d.t].some(u=>!isRecord(u)||u.inj||u.injTreatment||u.advPending>0||u.lvUp))conflict();
 return v;
}
export function createHandler({identity,db,engine,origin}){
 if(typeof origin!=='string'||!origin.startsWith('https://'))throw Error('Missing test origin');
 return async req=>{
  const requestOrigin=req.headers.get('Origin');
  const cors=requestOrigin===origin?origin:null;
  const json=(status,value)=>new Response(JSON.stringify(value),{status,headers:headers(cors)});
  try{
   if(requestOrigin&&!cors)fail(403,'ORIGIN','Origine non autorizzata.');
   const url=new URL(req.url);
   if(url.pathname!=='/v1/equipment'||url.search)fail(404,'NOT_FOUND','Risorsa non disponibile.');
   if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers(cors),'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Max-Age':'600'}});
   if(req.method!=='POST')fail(405,'METHOD','Metodo non consentito.');
   const auth=req.headers.get('Authorization')||'';
   if(!/^Bearer [A-Za-z0-9_.-]{1,8192}$/.test(auth))fail(401,'AUTH','Accedi di nuovo.');
   const token=auth.slice(7),input=command(await body(req));
   const actor=await identity.verify(token);
   if(!isRecord(actor)||typeof actor.uid!=='string'||!UID.test(actor.uid))fail(401,'AUTH','Accedi di nuovo.');
   const uid=actor.uid,cid=input.campaignId,cp='campaignCloudV1/'+cid;
   const rosterPath=cp+'/rosters/'+uid,companyPath=cp+'/companies/'+uid;
   const read=p=>db.read(p,token);
   const before=await read(companyPath);
   if(!record(before,input.revision))conflict();
   const [raw,status,member,lock]=await Promise.all([read(rosterPath),read(cp+'/meta/status'),read(cp+'/members/'+uid),read('campaignOfficialControlV1/'+cid+'/locks/'+uid)]);
   const after=await read(companyPath);
   if(!record(after,input.revision)||JSON.stringify(before)!==JSON.stringify(after)||!allowed.has(status)||member?.state!=='active'||member?.kind!=='player'||lock!=null)conflict();
   const roster=parseRoster(raw);
   if(before.summary.name!==roster.name||before.summary.hasWanderer!==!!roster.data.wand)conflict();
   let result;
   try{result=engine.apply(roster.data,input.operation);}catch{fail(422,'GEAR','Operazione non consentita dal regolamento o risorse insufficienti.');}
   if(!result.changed)return json(200,{changed:false,revision:before.revision,rating:before.summary.rating,payment:result.payment});
   if(!Number.isSafeInteger(result.rating)||result.rating<0||result.rating>1000000)conflict();
   const payload=JSON.stringify({...roster,data:result.data});
   if(new TextEncoder().encode(payload).length>MAX_ROSTER)fail(422,'SIZE','Archivio compagnia troppo grande.');
   const next=before.revision+1;
   // These three updates must be a single RTDB PATCH. Rules independently
   // check the base revision, member/account status, lock and server timestamp.
   const updates={
    ['rosters/'+uid]:payload,
    ['companies/'+uid]:{...before,revision:next,summary:{...before.summary,rating:result.rating}},
    ['meta/gear/'+uid+'/'+next]:{'.sv':'timestamp'}
   };
   await db.commit(cp,updates);
   // A transport failure never triggers a retry. The client must reload the
   // canonical revision; a replay of this command cannot debit a second time.
   return json(200,{changed:true,revision:next,rating:result.rating,payment:result.payment});
  }catch(e){if(e instanceof HttpError)return json(e.status,{code:e.code,message:e.message});return json(503,{code:'VERIFY',message:'Salvataggio non verificato. Ricarica la compagnia prima di riprovare.'});}
 };
}
export {HttpError,unavailable};
