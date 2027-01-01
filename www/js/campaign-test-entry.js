/* Candidate-only adapter. Enabled solely in the dedicated Firebase test build. */
(function(root){
'use strict';
const enabled=()=>root.BCOnlineConfig?.projectId==='lotr-bc-campaign-test'&&root.BCOnlineConfig?.databaseURL==='https://lotr-bc-campaign-test-default-rtdb.europe-west1.firebasedatabase.app'&&root.BCOnlineConfig?.authDomain==='lotr-bc-campaign-test.firebaseapp.com';
let current=null,stopIdentity=null,pending=false;
function dispose(){stopIdentity?.();stopIdentity=null;current?.dispose();current=null;delete root.BCCampaignCloudSession;}
function source(){
 if(root.__tutOpen||root.BCTutorialSandbox?.active||root.BCBattleTransactionActive?.deferSave||root.BCLobby?.isActive())throw Error('Concludi le attività in corso prima di iscrivere una compagnia.');
 const selected=army(),faction=bc();
 if(!selected?.id||!S.bc||S.customCompanyDraft===true||S.adv||S.tm?.run||S.tm?.acc||!faction?.name||save.lastError)throw Error('Seleziona prima un’armata personale confermata e disponibile.');
 const summary=root.BCOnlineCompany.makeSummary({name:String(selected.name||'').trim()||faction.name,faction:faction.name,rating:rH()+rT()+rW(),hasWanderer:!!S.wand});
 return {army:{name:summary.name,data:root.BCCampaignCompany.clone(S)},summary};
}
// Validate a detached roster with the existing engine. Never select or save a personal army.
function importSource(txt){
 return detachedSource(root.BCCampaignCompany.parsePortable(txt));
}
function detachedSource(army){
 const d=normA(army.data);
 validateCampaignData(d);applyAlias(d);
 const faction=D.bcs.find(b=>b.id===d.bc);
 if(!faction||[...d.h,...d.t].some(u=>u.model&&!Object.hasOwn(D.profiles,u.model)||!u.model&&u.name)||d.wand&&!Object.hasOwn(D.profiles,d.wand))throw Error('Fazione o profilo non riconosciuto.');
 const rating=sum(d.h,h=>hero(h,d).c.rating)+sum(d.t,t=>troop(t,d).c.rating)+(d.wand&&!d.ex?.w?.miss?70:0);
 root.BCCampaignCompany.snapshot({name:army.name,data:d});
 return {army:{name:army.name,data:d},summary:root.BCOnlineCompany.makeSummary({name:army.name,faction:faction.name,rating,hasWanderer:!!d.wand})};
}
async function open(){
 if(!enabled()||root.__tutOpen||pending)return;
 if(root.BCLobby?.isActive()){root.infoBox?.(['Esci dalla battaglia online personale prima di accedere alla campagna.']);return;}
 if(root.BCBattleTransactionActive?.deferSave||S.adv||S.tm?.run||S.tm?.acc){root.infoBox?.(['Concludi la battaglia o il dopobattaglia personale prima di entrare nella campagna.']);return;}
 pending=true;
 try{
  const identity=await root.BCAccountMultiplayer.identity();
  if(!identity?.verified){root.BCAccountUI.open();return;}
  if(root.BCCampaignOffline.isClosed(root.localStorage,identity.uid))throw Error('Account chiuso: le campagne non sono più accessibili.');
  if(current&&current.uid!==identity.uid)dispose();
  if(navigator.onLine===false){root.BCCampaignOffline.open(identity);return;}
  if(!current){
   const sdk=await import('./online-sdk.mjs');let session;
   try{session=await sdk.connectCampaignTest(root.BCOnlineConfig,identity.uid);}catch(e){if(e.code==='CAMPAIGN_ACCOUNT_CLOSED'){root.BCCampaignOffline.markClosed(root.localStorage,identity.uid);throw e;}if(/permission.denied|permission_denied/i.test(String(e)))throw e;if(root.BCCampaignOffline.createStore(root.localStorage,identity.uid).list().rows.length){root.BCCampaignOffline.open(identity);return;}throw e;}
   const ui=root.BCCampaignCloudUI.create({...session,uid:identity.uid,label:identity.displayName||'Giocatore',rosterSource:source,importSource,foundation:{catalog:()=>D.bcs.filter(b=>D.presets[b.id]).map(b=>({id:b.id,name:b.name})),options:sdk.foundationOptions,build:(name,faction,command)=>detachedSource(sdk.foundedStarter(name,faction,command))},dataVersion:D.ver.v});
   current={uid:identity.uid,dispose:ui.dispose};root.BCCampaignCloudSession=ui;
   stopIdentity=session.subscribeIdentity((valid,reason)=>{if(reason==='closed')root.BCCampaignOffline.markClosed(root.localStorage,identity.uid);if(!valid)dispose();});
  }
  await root.BCCampaignCloudSession.open();
 }catch(e){dispose();root.infoBox?.([e.message||'Campagna non disponibile.']);}
 finally{pending=false;}
}
// A shared invitation opens the isolated campaign entry, not an automatic
// join. If login is needed the fragment is retained for the next entry.
function openInvite(){
 const code=new URLSearchParams(location.hash.slice(1)).get('campaign-invite')||'';
 if(enabled()&&(/^[a-f0-9]{32}\.[a-f0-9]{32}$/.test(code)||/^CP-[a-f0-9]{32}-[a-f0-9]{32}$/i.test(code)))void open();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',openInvite,{once:true});else setTimeout(openInvite,0);
root.BCCampaignTestEntry=Object.freeze({enabled,open,accountClosed(uid){if(current?.uid===uid)dispose();root.BCCampaignOffline.markClosed(root.localStorage,uid);}});
})(window);

