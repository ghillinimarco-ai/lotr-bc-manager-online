/* Fixed test project only; no admin credentials, no unrestricted RTDB paths. */
import {StoryError} from './handler.mjs';
export const TEST_PROJECT='lotr-bc-campaign-test';
export const TEST_DB='https://lotr-bc-campaign-test-default-rtdb.europe-west1.firebasedatabase.app';
const AUTH='https://identitytoolkit.googleapis.com/v1/',UID=/^[A-Za-z0-9_-]{1,128}$/,ID=/^[a-f0-9]{32}$/;
const authError=()=>new StoryError(401,'AUTH','Accedi di nuovo.');
const denied=()=>new StoryError(403,'ACCESS','Account di test non autorizzato o chiuso.');
const unavailable=()=>new StoryError(503,'VERIFY','Operazione non verificata. Ricarica prima di riprovare.');
const conflict=()=>new StoryError(409,'RELOAD','Progetto aggiornato. Ricarica.');
function claims(token,uid){
 try{
  const parts=token.split('.');if(parts.length!==3)throw Error();
  const c=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(parts[1].replace(/-/g,'+').replace(/_/g,'/')),x=>x.charCodeAt(0))));
  const now=Math.floor(Date.now()/1000);
  if(c.aud!==TEST_PROJECT||c.iss!=='https://securetoken.google.com/'+TEST_PROJECT||c.sub!==uid||!Number.isSafeInteger(c.exp)||c.exp<=now||!Number.isSafeInteger(c.iat)||c.iat>now+60||!Number.isSafeInteger(c.auth_time)||c.auth_time>now+60||c.firebase?.sign_in_provider!=='password')throw Error();
  return c;
 }catch{throw authError()}
}
export function storyFirebaseAdapter(env,{fetcher=fetch}={}){
 const key=env.FIREBASE_API_KEY,service=env.STORY_SERVICE_UID,email=env.STORY_SERVICE_EMAIL,password=env.STORY_SERVICE_PASSWORD;
 if(typeof key!=='string'||!key||typeof service!=='string'||!UID.test(service)||typeof email!=='string'||email!=='campaign-story-test@lotr-bc-campaign-test.invalid'||typeof password!=='string'||!password)throw unavailable();
 let cached=null;
 const google=async(action,body)=>{
  const response=await fetcher(AUTH+action+'?key='+encodeURIComponent(key),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(12000)});
  if(!response.ok){if([400,401,403].includes(response.status))throw authError();throw unavailable()}
  return response.json();
 };
 async function verify(token){
  const v=await google('accounts:lookup',{idToken:token}),u=v?.users?.length===1?v.users[0]:null;
  if(!u||typeof u.localId!=='string'||!UID.test(u.localId)||u.localId===service||u.emailVerified!==true||u.disabled===true)throw authError();
  const c=claims(token,u.localId);
  if(u.validSince!=null&&(!Number.isSafeInteger(Number(u.validSince))||c.auth_time<Number(u.validSince)))throw authError();
  return {uid:u.localId};
 }
 async function serviceToken(){
  if(cached&&cached.until>Date.now())return cached.token;
  try{
   const r=await google('accounts:signInWithPassword',{email,password,returnSecureToken:true});
   if(r.localId!==service||typeof r.idToken!=='string')throw Error();
   const c=claims(r.idToken,service);cached={token:r.idToken,until:Math.min(Date.now()+300000,c.exp*1000-60000)};return cached.token;
  }catch{cached=null;throw unavailable()}
 }
 const rest=(path,token,options={})=>fetcher(TEST_DB+'/'+path+'.json?auth='+encodeURIComponent(token),{...options,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(12000)});
 async function assertOpen(uid,token){
  if(!UID.test(uid)||uid===service)throw denied();
  // Existing rules grant this one marker only to verified allowlisted
  // password accounts. Never read the rest of the personal backup.
  const r=await rest('accountBackups/'+encodeURIComponent(uid)+'/closed',token);
  if([401,403].includes(r.status))throw denied();if(!r.ok)throw unavailable();
  if(await r.json()!==null)throw denied();
 }
 async function readClosed(uid){
  if(typeof uid!=='string'||!UID.test(uid)||uid===service)throw denied();
  const r=await rest('accountBackups/'+encodeURIComponent(uid)+'/closed',await serviceToken());
  if(!r.ok)throw unavailable();const v=await r.json();
  if(v!==true&&v!==null)throw unavailable();return v===true;
 }
 function path(id){if(typeof id!=='string'||!ID.test(id))throw unavailable();return 'campaignStoryV1/'+id}
 async function get(id){
  const r=await rest(path(id),await serviceToken(),{headers:{'X-Firebase-ETag':'true'}});
  if(!r.ok)throw unavailable();const etag=r.headers.get('etag');if(!etag)throw unavailable();
  return {raw:await r.json(),etag};
 }
 async function put(id,raw,etag){
  if(typeof raw!=='string'||typeof etag!=='string'||!etag)throw unavailable();
  const r=await rest(path(id),await serviceToken(),{method:'PUT',headers:{'Content-Type':'application/json','if-match':etag},body:JSON.stringify(raw)});
  if(r.status===412)throw conflict();if(!r.ok)throw unavailable();
 }
 return {identity:{verify,assertOpen,readClosed},db:{get,put}};
}
