import {foundationOptions,foundedStarter} from '../../../src/campaign-story-starters.mjs';
import {initializeApp} from 'firebase/app';
import {getAuth,connectAuthEmulator,createUserWithEmailAndPassword,sendEmailVerification,applyActionCode,reload} from 'firebase/auth';
import {getDatabase,connectDatabaseEmulator,ref,onValue} from 'firebase/database';
import {createCampaignCloud} from '../../../src/campaign-cloud.mjs';
import {createFriendlyCloudTransport} from '../../../src/campaign-friendly-transport.mjs';
import company from '../../../www/js/campaign-company.js';
const app=initializeApp({projectId:'demo-bc-campaign',apiKey:'fake-api-key',databaseURL:'http://127.0.0.1:9051/?ns=demo-bc-campaign-default-rtdb'});
const auth=getAuth(app);connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
const db=getDatabase(app);connectDatabaseEmulator(db,'127.0.0.1',9051);
let cloud,transport,active,connection=false,gearCalls=0;
onValue(ref(db,'.info/connected'),s=>connection=s.val()===true);
window.test={
 async signUp(email){const {user}=await createUserWithEmailAndPassword(auth,email,'test-only-password');await sendEmailVerification(user);return user.uid;},
 async verify(code){await applyActionCode(auth,code);await reload(auth.currentUser);await auth.currentUser.getIdToken(true);cloud=createCampaignCloud(db,auth,auth.currentUser.uid);transport=createFriendlyCloudTransport(db,auth,auth.currentUser.uid);const testUid=auth.currentUser.uid;const name=auth.currentUser.email.includes('alice')?'Sentinelle':'Custodi';
 const source=()=>{const army=company.starter(name,'Minas_Tirith',false);let faction='Minas Tirith';if(name==='Custodi'){army.data.bc='Burning_of_the_Westfold';faction='Burning of the Westfold';for(const u of [...army.data.h,...army.data.t]){u.model='Isengard Orc Warrior With Shield';u.g.bw=['Armour','1H Weapon','Shield'];}}return {army,summary:{name,faction,rating:name==='Custodi'?81:101,hasWanderer:false}};};
 window.BCCampaignCloudSession=window.BCCampaignCloudUI.create({cloud:{...cloud,async openOfficial(...args){const result=await cloud.openOfficial(...args);active=result.session;return result;}},transport:{...transport,async open(...args){active=await transport.open(...args);return active;}},editEquipment:name==='Sentinelle'?async(cid,rev,op)=>{gearCalls++;const current=await cloud.getCompany(cid),r=await cloud.getRoster(cid);if(gearCalls!==1||current.revision!==rev||op.kind!=='h'||op.index!==0||op.slot!=='aw'||op.position!==0||op.expected!==''||op.item!=='Spear'||op.currency!=='oro')throw Error('Conflitto simulato.');r.data.h[0].g.aw[0]='Spear';r.data.oro--;return {copy:{temporary:true,sourceRevision:rev+1,roster:{name:r.name,data:r.data},prior:r.prior},rating:current.summary.rating+1,payment:{currency:'oro',cost:1}};}:null,uid:auth.currentUser.uid,label:name,identityValid:()=>auth.currentUser?.uid===testUid&&!!auth.currentUser.emailVerified,rosterSource:source,foundation:{catalog:()=>[{id:'Minas_Tirith',name:'Minas Tirith'}],options:foundationOptions,build:(name,faction,command)=>({army:foundedStarter(name,faction,command),summary:{name,faction:'Minas Tirith',rating:101,hasWanderer:false}})},dataVersion:1,importSource:txt=>{const army=company.parsePortable(txt);return {army,summary:{name:army.name,faction:'Minas Tirith',rating:101,hasWanderer:false}};}});return auth.currentUser.uid;},
 ready:()=>connection,
 create:()=>cloud.create({name:'Browser battle',founderPlayer:true,companyApproval:false},'Founder'),
 invite:cid=>cloud.issueInvite(cid),
 join:(cid)=>cloud.join(cid,'Guest'),
 submit:(cid,name)=>cloud.submitCompany(cid,company.starter(name,'Minas_Tirith',false),{name,faction:'Minas Tirith',rating:101,hasWanderer:false},'new'),
 request:(cid,uid)=>transport.request(cid,uid),
 accept:c=>transport.respond(c,'accepted'),
 async mount(c,action){const copy=await cloud.friendlyCopy(c.campaignId);active=await transport.open(c,action);return !!await window.BCCampaignFriendlyMount.mount(document.getElementById('game'),copy,active);},
 gearCalls:()=>gearCalls,campaigns:()=>cloud.list(),roster:cid=>cloud.getRoster(cid),state:()=>active?.snapshot()
};
