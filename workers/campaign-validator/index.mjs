import {createHandler} from './handler.mjs';
import {firebaseAdapter} from './firebase.mjs';
import * as engine from './dist/engine.mjs';
const origin='https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site';
let handle,previous;
export default {async fetch(request,env){
 try{
  // Fail closed on missing configuration; never fall back to production.
  if(!handle||previous!==env){handle=createHandler({...firebaseAdapter(env),engine,origin});previous=env;}
  return await handle(request);
 }catch{return new Response(JSON.stringify({code:'VERIFY',message:'Validatore isolato non configurato.'}),{status:503,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});}
}};
