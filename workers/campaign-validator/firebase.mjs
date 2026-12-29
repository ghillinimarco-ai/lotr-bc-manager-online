/* Fixed isolated project, no Firebase admin credentials. Cloudflare secret
 * contains only a dedicated Auth user's password. Client reads are performed
 * with the actual player's ID token, enforcing existing visibility rules. */
import {HttpError} from './handler.mjs';
export const TEST_PROJECT='lotr-bc-campaign-test';
export const TEST_DB='https://lotr-bc-campaign-test-default-rtdb.europe-west1.firebasedatabase.app';
const AUTH='https://identitytoolkit.googleapis.com/v1/';
const UID=/^[A-Za-z0-9_-]{1,128}$/;
const error=(status,code,message)=>new HttpError(status,code,message);
const authError=()=>error(401,'AUTH','Accedi di nuovo.');
const needReload=()=>error(409,'RELOAD','Compagnia aggiornata o non modificabile. Ricarica prima di riprovare.');
const unavailable=()=>error(503,'VERIFY','Salvataggio non verificato. Ricarica la compagnia prima di riprovare.');
function claims(token,project,uid){
 // Parsing is NOT verification. Only used after Google's Auth REST endpoint
 // successfully verifies the token (or issues it for service sign-in).
 try{
  const parts=token.split('.');if(parts.length!==3)throw Error();
  const raw=parts[1].replace(/-/g,'+').replace(/_/g,'/');const c=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(raw),x=>x.charCodeAt(0))));
  const now=Math.floor(Date.now()/1000);
  if(c.aud!==project||c.iss!=='https://securetoken.google.com/'+project||c.sub!==uid||!Number.isSafeInteger(c.exp)||c.exp<=now||!Number.isSafeInteger(c.iat)||c.iat>now+60||!Number.isSafeInteger(c.auth_time)||c.auth_time>now+60||c.firebase?.sign_in_provider==='anonymous')throw Error();
  return c;
 }catch{throw authError();}
}
export function firebaseAdapter(env,{fetcher=fetch}={}){
 const key=env.FIREBASE_API_KEY,service=env.GEAR_SERVICE_UID,email=env.GEAR_SERVICE_EMAIL,password=env.GEAR_SERVICE_PASSWORD;
 if(typeof key!=='string'||!key||typeof service!=='string'||!UID.test(service)||typeof email!=='string'||!email||typeof password!=='string'||!password)throw unavailable();
 let cached=null;
 const google=async (action,body)=>{
  const response=await fetcher(AUTH+action+'?key='+encodeURIComponent(key),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),redirect:'error',cache:'no-store'});
  if(!response.ok){if(response.status===400||response.status===401||response.status===403)throw authError();throw unavailable();}
  return response.json();
 };
 async function verify(token){
  const v=await google('accounts:lookup',{idToken:token});
  const u=v?.users?.length===1?v.users[0]:null;
  if(!u||typeof u.localId!=='string'||!UID.test(u.localId)||u.localId===service||u.emailVerified!==true||u.disabled===true)throw authError();
  const c=claims(token,TEST_PROJECT,u.localId);
  if(u.validSince!=null&&(!Number.isSafeInteger(Number(u.validSince))||c.auth_time<Number(u.validSince)))throw authError();
  return {uid:u.localId};
 }
 async function serviceToken(){
  if(cached&&cached.until>Date.now())return cached.token;
  try{
   const r=await google('accounts:signInWithPassword',{email,password,returnSecureToken:true});
   if(r.localId!==service||typeof r.idToken!=='string')throw Error();
   const c=claims(r.idToken,TEST_PROJECT,service);
   cached={token:r.idToken,until:Math.min(Date.now()+300000,c.exp*1000-60000)};
   return cached.token;
  }catch{cached=null;throw unavailable();}
 }
 async function rest(path,token,method='GET',updates){
  // RTDB ID tokens use the auth query parameter. No URL/token is logged.
  const url=TEST_DB+'/'+path.split('/').map(encodeURIComponent).join('/')+'.json?auth='+encodeURIComponent(token);
  const r=await fetcher(url,{method,headers:method==='PATCH'?{'Content-Type':'application/json'}:undefined,body:method==='PATCH'?JSON.stringify(updates):undefined,redirect:'error',cache:'no-store'});
  if(!r.ok){if(r.status===401||r.status===403||r.status===412)throw needReload();throw unavailable();}
  return method==='GET'?r.json():undefined;
 }
 return {identity:{verify},db:{read:(p,t)=>rest(p,t),commit:async(p,updates)=>rest(p,await serviceToken(),'PATCH',updates)}};
}
