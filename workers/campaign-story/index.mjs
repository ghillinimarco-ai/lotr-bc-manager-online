import {createStoryHandler} from './handler.mjs';
import {createMembershipHandler} from './membership-handler.mjs';
import {storyFirebaseAdapter} from './firebase.mjs';
const origin='https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site';
let handle,membership,previous;
export default {async fetch(request,env){
 try{if(!handle||previous!==env){const adapter=storyFirebaseAdapter(env);handle=createStoryHandler({...adapter,origin});membership=createMembershipHandler({...adapter,origin,activeEnabled:env.STORY_ACTIVE_ENABLED==='true',offlineBattleEnabled:env.STORY_OFFLINE_BATTLE_ENABLED==='true',onlineBattleEnabled:env.STORY_ONLINE_BATTLE_ENABLED==='true',resolutionEnabled:env.STORY_RESOLUTION_ENABLED==='true',progressionEnabled:env.STORY_PROGRESSION_ENABLED==='true'});previous=env}if(new URL(request.url).pathname==='/v2/narrative'){if(env.STORY_MEMBERSHIP_ENABLED!=='true')return new Response(null,{status:404});return await membership(request)}return await handle(request)}
 catch{return new Response(JSON.stringify({code:'VERIFY',message:'Servizio narrativo isolato non configurato.'}),{status:503,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}})}
}};
