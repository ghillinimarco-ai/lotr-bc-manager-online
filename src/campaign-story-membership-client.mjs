// Isolated preparation transport. Never accept a caller-selected URL or use the v1 diagnostic.
const ORIGIN='https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site';
const DB='https://lotr-bc-campaign-test-default-rtdb.europe-west1.firebasedatabase.app';
const ENDPOINT='https://lotr-bc-campaign-story-test.ghillini-marco.workers.dev/v2/narrative';
const MAX=320*1024;
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const error=(message,status,code)=>Object.assign(Error(message),{status,code});
export function makeNarrativeClient({config,origin,auth,uid,identityValid,fetcher=fetch}){
 if(origin!==ORIGIN||config?.projectId!=='lotr-bc-campaign-test'||config?.databaseURL!==DB||config?.authDomain!=='lotr-bc-campaign-test.firebaseapp.com')return null;
 const check=()=>{if(!identityValid()||auth.currentUser?.uid!==uid||auth.currentUser?.isAnonymous||!auth.currentUser?.emailVerified)throw error('Account non più disponibile.',401,'AUTH')};
 return async data=>{
  check();if(!record(data)||typeof data.action!=='string')throw Error('Richiesta non valida.');
  const body=JSON.stringify(data);if(new TextEncoder().encode(body).length>MAX)throw Error('Richiesta oltre il limite di 320 KiB.');
  const token=await auth.currentUser.getIdToken();check();
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),25000);
  try{
   const response=await fetcher(ENDPOINT,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body,credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal});
   check();if(response.status===404)throw error('Servizio narrativo non ancora disponibile.',404,'DISABLED');
   let v;try{v=await response.json()}catch{throw error('Risposta non verificata. Ricarica prima di riprovare.',0,'VERIFY')}
   check();
   if(!response.ok)throw error(response.status===409?'Operazione non confermata: ricarica la campagna e verifica lo stato.':response.status===401?'Account non disponibile.':response.status===429?(v?.code==='STORAGE_LIMIT'?'Limite temporaneo di creazione/copie del collaudo raggiunto.':'Budget giornaliero di collaudo raggiunto. Riprova domani (UTC).'):'Operazione non consentita o non disponibile.',response.status,typeof v?.code==='string'?v.code:'VERIFY');
   if(!record(v)||Object.keys(v).length!==1||!Object.hasOwn(v,'result')||!record(v.result))throw error('Risposta non verificata. Ricarica prima di riprovare.',0,'VERIFY');
   return v.result;
  }catch(e){if(typeof e?.status==='number')throw e;throw error('Operazione non verificata. Non ripetere automaticamente: ricarica la campagna.',0,'VERIFY')}
  finally{clearTimeout(timer)}
 };
}
