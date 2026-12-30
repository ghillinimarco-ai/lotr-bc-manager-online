const ORIGIN='https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site';
const DB='https://lotr-bc-campaign-test-default-rtdb.europe-west1.firebasedatabase.app';
const ENDPOINT='https://lotr-bc-campaign-story-test.ghillini-marco.workers.dev/v1/story';
export function makeStoryClient({config,origin,auth,uid,identityValid,fetcher=fetch}){
 if(origin!==ORIGIN||config?.projectId!=='lotr-bc-campaign-test'||config?.databaseURL!==DB||config?.authDomain!=='lotr-bc-campaign-test.firebaseapp.com')return null;
 return async data=>{
  if(!identityValid()||auth.currentUser?.uid!==uid)throw Error('Account cambiato.');
  const token=await auth.currentUser.getIdToken();
  if(!identityValid()||auth.currentUser?.uid!==uid)throw Error('Account cambiato.');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),25000);
  let response;try{response=await fetcher(ENDPOINT,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(data),credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal})}catch{throw Error('Operazione non verificata. Non ripetere automaticamente: ricarica il progetto.')}finally{clearTimeout(timer)}
  if(!identityValid()||auth.currentUser?.uid!==uid)throw Error('Account cambiato.');
  let v;try{v=await response.json()}catch{throw Error('Risposta non verificata.')}
  if(!response.ok)throw Object.assign(Error(v?.message||'Operazione non disponibile.'),{status:response.status,code:v?.code});
  return v;
 };
}
