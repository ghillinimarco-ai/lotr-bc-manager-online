import {createStoryHandler} from './handler.mjs';
import {storyFirebaseAdapter} from './firebase.mjs';
const origin='https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site';
let handle,previous;
export default {async fetch(request,env){
 try{if(!handle||previous!==env){handle=createStoryHandler({...storyFirebaseAdapter(env),origin});previous=env}return await handle(request)}
 catch{return new Response(JSON.stringify({code:'VERIFY',message:'Servizio narrativo isolato non configurato.'}),{status:503,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}})}
}};
