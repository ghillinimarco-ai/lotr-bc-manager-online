/* N7A: shared presentation-only navigation. Never authorization.
 * Inputs must be fresh, account-bound projections from the existing clients.
 * No server calls, storage, state mutation or permissions granted here. */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.BCCampaignNavigation=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const uidValid=uid=>typeof uid==='string'&&uid.length>0;
 const ordinaryModes=new Set(['free','turns']);
 const ordinaryStates=new Set(['preparation','active','suspended','concluded','archived']);
 const narrativeStates=new Set(['preparation','active','completed']);
 const kinds=new Set(['player','observer','organizer']);
 const narrativeRoles=new Set(['player','observer','organizer','admin']);
 const catalog=Object.freeze({
  home:Object.freeze({id:'home',label:'Campagne',aria:'Torna alle campagne',art:'return-campaigns'}),
  overview:Object.freeze({id:'overview',label:'Panoramica',aria:'Panoramica campagna',art:'overview'}),
  company:Object.freeze({id:'company',label:'Compagnia',aria:'La mia compagnia',art:'company'}),
  battles:Object.freeze({id:'battles',label:'Incontri',aria:'Incontri',art:'battles'}),
  path:Object.freeze({id:'path',label:'Percorso',aria:'Percorso narrativo',art:'overview'}),
  ranking:Object.freeze({id:'ranking',label:'Classifica',aria:'Classifica',art:'ranking'}),
  chronicle:Object.freeze({id:'chronicle',label:'Cronache',aria:'Cronache',art:'chronicle'}),
  notifications:Object.freeze({id:'notifications',label:'Notifiche',aria:'Notifiche',art:'notifications'}),
  manage:Object.freeze({id:'manage',label:'Gestione',aria:'Gestisci campagna',art:'manage'}),
  delegations:Object.freeze({id:'delegations',label:'Convalide',aria:'Convalide delegate',art:'company'})
 });
 const vacant=()=>Object.freeze({verified:false,mode:null,status:null,role:null,player:false,admin:false,owner:false,delegated:false,open:false,terminal:false,roleLabel:'',entries:Object.freeze([catalog.home])});
 function build({mode,status,role,player,admin,owner,delegated,open,terminal,encounters}){
  const ids=['home'];
  if(admin)ids.push('manage');
  ids.push('overview');
  if(player)ids.push('company');
  if(encounters)ids.push('battles');
  ids.push(mode==='narrative'?'path':'ranking','chronicle');
  if(mode!=='narrative')ids.push('notifications');
  if(!admin&&delegated)ids.push('delegations');
  const label=owner?'Fondatore':admin?'Amministratore':role==='player'?'Giocatore':role==='observer'?'Osservatore':'Organizzatore';
  return Object.freeze({verified:true,mode,status,role,player,admin,owner,delegated,open,terminal,roleLabel:label+(admin&&player?' · Giocatore':''),entries:Object.freeze(ids.map(id=>catalog[id]))});
 }
 function ordinary(meta,member,uid){
  if(!record(meta)||!record(member)||!uidValid(uid)||!ordinaryModes.has(meta.mode)||!ordinaryStates.has(meta.status)||member.state!=='active'||!kinds.has(member.kind))return vacant();
  const player=member.kind==='player',admin=member.admin===true&&member.kind!=='observer',owner=admin&&meta.owner===uid;
  const open=['preparation','active'].includes(meta.status),terminal=['concluded','archived'].includes(meta.status);
  const delegated=player&&!admin&&open&&record(meta.changes)&&Object.values(meta.changes).some(e=>record(e)&&e.delegate===uid&&uidValid(e.target)&&e.target!==uid&&!e.delegateRevoked&&!e.decision);
  return build({mode:meta.mode,status:meta.status,role:member.kind,player,admin,owner,delegated,open,terminal,encounters:true});
 }
 function narrative(v,uid){
  if(!record(v)||!uidValid(uid)||v.mode!=='narrative'||!narrativeStates.has(v.status)||!narrativeRoles.has(v.role)||typeof v.isPlayer!=='boolean'||typeof v.isOwner!=='boolean')return vacant();
  const admin=v.role==='admin',owner=admin&&v.isOwner,player=v.isPlayer;
  if((v.isOwner&&!admin)||(!admin&&player!==(v.role==='player')))return vacant();
  const terminal=v.status==='completed',open=!terminal&&!v.finale;
  const delegated=player&&!admin&&open&&Array.isArray(v.delegatedProposals)&&v.delegatedProposals.some(p=>record(p)&&uidValid(p.uid)&&p.uid!==uid&&uidValid(p.snapshotId)&&p.origin==='new'&&p.previous!=null);
  const encounters=v.status==='preparation'||Array.isArray(v.slots)||record(v.finale)||Array.isArray(v.ownPending)&&v.ownPending.length>0;
  return build({mode:v.mode,status:v.status,role:v.role,player,admin,owner,delegated,open,terminal,encounters});
 }
 const has=(model,id)=>!!model?.entries?.some(e=>e.id===id);
 // Fail closed on old links when the role or state changed. Do not retain privileged tabs.
 function resolve(model,id){
  const target=({incontri:'battles',turns:'battles',rules:'overview',participants:'overview'})[id]||id;
  if(has(model,target))return target;
  return has(model,'overview')?'overview':'home';
 }
 // A notification links to one canonical destination, not an administrative replica.
 function notificationDestination(model,type,preferred){
  if(!model?.verified)return 'home';
  if(['companyApproved','companyRejected'].includes(type))return resolve(model,'company');
  if(type==='companyPending')return resolve(model,model.admin?'manage':'company');
  if(['companyProposal','companyDelegationRevoked'].includes(type))return resolve(model,model.admin?'manage':model.delegated?'delegations':'company');
  if(['version','joined','ownershipTransfer','withdrawn','expelled'].includes(type))return resolve(model,'overview');
  if(['turnOpened','turnClosed','turnDate','turnDecision'].includes(type))return resolve(model,'battles');
  if(type==='closure')return resolve(model,'chronicle');
  return resolve(model,preferred);
 }
 return Object.freeze({ordinary,narrative,has,resolve,notificationDestination,catalog});
});
