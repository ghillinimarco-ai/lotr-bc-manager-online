/* Scheduled official offline preparation, candidate only. No Firebase, writes
 * to the main roster, or result submission. Authorized account scope is local. */
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./campaign-company.js'):root.BCCampaignCompany,()=>typeof module==='object'&&module.exports?require('./campaign-ranking.js'):root.BCCampaignRanking);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.BCCampaignOffline=api;
})(typeof globalThis==='object'?globalThis:this,function(company,getRanking){
 'use strict';
 const ID=/^[a-f0-9]{32}$/,UID=/^[A-Za-z0-9_-]{1,128}$/,PREFIX='bc.campaign.offline.prep.v1/',MAX=350*1024;
 const closedMemory=new Set(),closedKey=uid=>'bc.campaign.closed.v1/'+identity(uid);
 function isClosed(storage,uid){return closedMemory.has(identity(uid))||storage.getItem(closedKey(uid))==='true';}
 function markClosed(storage,uid){closedMemory.add(identity(uid));try{storage.setItem(closedKey(uid),'true');}catch(_){}if(activeUid===uid)close();}
 const revokedMemory=new Set(),revokedKey=(uid,cid)=>{identity(uid);if(!ID.test(cid))throw Error('Campagna non valida.');return 'bc.campaign.revoked.v1/'+uid+'/'+cid;};
 function isRevoked(storage,uid,cid){const k=revokedKey(uid,cid);return revokedMemory.has(k)||storage.getItem(k)==='true';}
 function markRevoked(storage,uid,cid){const k=revokedKey(uid,cid);revokedMemory.add(k);try{storage.setItem(k,'true');}catch(_){}if(activeUid===uid)close();}
 const int=v=>Number.isSafeInteger(v)&&v>0;
 const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
 function identity(uid){if(typeof uid!=='string'||!UID.test(uid))throw Error('Account non valido.');return uid;}
 function match(p,uid){
  if(!p||p.uid!==uid||!ID.test(p.campaignId)||!ID.test(p.id)||typeof p.from!=='string'||typeof p.to!=='string'||!UID.test(p.from)||!UID.test(p.to)||p.from===p.to||![p.from,p.to].includes(uid))throw Error('Prenotazione non valida.');
  return [p.campaignId,p.from,p.to,p.id].join('/');
 }
 function summary(s){
  if(!s||typeof s.hasWanderer!=='boolean'||!Number.isSafeInteger(s.rating)||s.rating<0||s.rating>1000000)throw Error('Riepilogo non valido.');
  return {name:company.text(s.name,80),faction:company.text(s.faction,80),rating:s.rating,hasWanderer:s.hasWanderer};
 }
 function normalize(p,uid){
  match(p,uid);
  if(p.schema!==1||![p.scheduledAt,p.hostRevision,p.guestRevision,p.rulesVersion,p.reservedAt].every(int)||![1,2].includes(p.rulesVersion)||p.copy?.temporary!==true)throw Error('Versione prenotazione non supportata.');
  const rev=uid===p.from?p.hostRevision:p.guestRevision;
  if(p.copy.sourceRevision!==rev)throw Error('Revisione non corrispondente.');
  const snap=company.snapshot(p.copy.roster),own=summary(p.own),opponent=summary(p.opponent);
  if(snap.name!==own.name)throw Error('Compagnia non corrispondente.');
  const value={schema:1,uid,campaignId:p.campaignId,from:p.from,to:p.to,id:p.id,campaignName:company.text(p.campaignName,80),scheduledAt:p.scheduledAt,
   hostRevision:p.hostRevision,guestRevision:p.guestRevision,rulesVersion:p.rulesVersion,reservedAt:p.reservedAt,own,opponent,
   copy:{temporary:true,sourceRevision:rev,roster:{name:snap.name,data:snap.data}}};
  if(Object.hasOwn(p,'mode')){
   if(p.mode!=='narrative'||!Number.isInteger(p.number)||p.number<1||p.number>40)throw Error('Pacchetto narrativo non valido.');
   value.mode='narrative';value.number=p.number;
  }
  if(Object.hasOwn(p,'scenarioIndex')||Object.hasOwn(p,'scenarioName')){
   if(!Number.isInteger(p.scenarioIndex)||p.scenarioIndex<1||p.scenarioIndex>18||typeof p.scenarioName!=='string'||!p.scenarioName.trim()||p.scenarioName.length>120)throw Error('Scenario concordato non valido.');
   value.scenarioIndex=p.scenarioIndex;value.scenarioName=p.scenarioName;
  }
  if(p.rulesVersion===2){
   const C=typeof module==='object'&&module.exports?require('./custom-scenarios.js'):window.BCCustomScenarios;
   if(p.scenarioIndex!==undefined||typeof p.customScenarioSlot!=='string'||!/^s(?:[1-9]|[1-3][0-9]|40)$/.test(p.customScenarioSlot)||typeof p.customScenarioPayload!=='string'||new TextEncoder().encode(p.customScenarioPayload).length>32768)throw Error('Scenario concordato non valido.');
   const d=C.normalize(JSON.parse(p.customScenarioPayload));if(JSON.stringify(d)!==p.customScenarioPayload||Object.values(C.maxima(d)).some(n=>n>999))throw Error('Definizione non valida.');
   value.customScenarioSlot=p.customScenarioSlot;value.customScenarioPayload=p.customScenarioPayload;
  }else if(p.customScenarioSlot!==undefined||p.customScenarioPayload!==undefined)throw Error('Versione scenario non valida.');
  if(Object.hasOwn(p,'regulation')){
   if(!p.regulation||Object.keys(p.regulation).length!==3||!['id','seq','narrativeRules'].every(k=>Object.hasOwn(p.regulation,k)))throw Error('Istantanea regolamento non valida.');
   value.regulation=getRanking().regulationSnapshot(p.regulation.id,p.regulation);
  }
  if(new TextEncoder().encode(JSON.stringify(value)).length>MAX)throw Error('Pacchetto offline troppo grande.');
  return value;
 }
 function createStore(storage,uid){
  if(isClosed(storage,uid))throw Error('Account chiuso: le bozze campagna non sono più accessibili.');
  const prefix=PREFIX+identity(uid)+'/',key=p=>{const suffix=match(p,uid);if(isClosed(storage,uid)||isRevoked(storage,uid,p.campaignId))throw Error('Accesso alla campagna revocato.');return prefix+suffix;};
  function read(k){const raw=storage.getItem(k);if(raw===null)return null;const p=normalize(JSON.parse(raw),uid);if(key(p)!==k)throw Error('Pacchetto offline non corrispondente.');return p;}
  function list(){
   const keys=[];for(let i=0;i<storage.length;i++){const k=storage.key(i);if(k?.startsWith(prefix)){const cid=k.slice(prefix.length).split('/')[0];if(!ID.test(cid)||!isRevoked(storage,uid,cid))keys.push(k);}}
   const rows=[],invalid=[];for(const k of keys){try{const p=read(k);if(p)rows.push(p);}catch(_){invalid.push(k);}}
   return {rows:rows.sort((a,b)=>a.scheduledAt-b.scheduledAt),invalid:invalid.length};
  }
  function save(raw){
   const p=normalize(raw,uid),k=key(p),text=JSON.stringify(p),existing=storage.getItem(k);
   if(existing!==null){if(JSON.stringify(read(k))!==text)throw Error('Copia offline già presente e diversa. Conservata la versione originale.');return read(k);}
   const current=list();if(current.rows.length+current.invalid>=20)throw Error('Archivio offline pieno. Nessun pacchetto sovrascritto.');
   storage.setItem(k,text);
   if(storage.getItem(k)!==text)throw Error('Salvataggio offline non confermato.');
   return p;
  }
  function draftKey(p){return 'bc.campaign.offline.draft.v1/'+uid+'/'+match(p,uid);}
  function validateDraft(p,raw){
   const original=read(key(p));if(!original)throw Error('Pacchetto assente.');
   if(typeof raw!=='string'||new TextEncoder().encode(raw).length>512*1024)throw Error('Bozza troppo grande.');
   const v=JSON.parse(raw,(k,val)=>{if(['__proto__','constructor','prototype'].includes(k))throw Error('Bozza non valida.');return val;}),d=v?.db?.list?.[0]?.data;
   if(v.schema!==1||v.revision!==original.copy.sourceRevision||v.match!==original.id||
      v.db.cur!=='friendly-session'||v.db.list.length!==1||v.db.list[0].id!=='friendly-session'||
      v.db.list[0].name!==original.copy.roster.name||!d||d.bc!==original.copy.roster.data.bc||
      !Array.isArray(d.h)||!Array.isArray(d.t)||d.h.length+d.t.length>200||
      !Array.isArray(d.campaignHistory)||d.campaignHistory.length>1||
      d.campaignHistory.some(h=>h.id!=='offline-'+original.id))throw Error('Bozza non corrispondente alla prenotazione.');
   if(original.scenarioIndex&&(d.adv?.scenarioChosen&&(d.adv.scenario!==original.scenarioName||d.adv.customScenario!=null)||d.campaignHistory.some(h=>h.scenario!==original.scenarioName||h.customScenario!=null)))throw Error('Bozza diversa dallo scenario concordato.');
   if(original.rulesVersion===2){
    const definition=original.customScenarioPayload,role=uid===original.from?'attacker':'defender';
    const valid=b=>b?.role===role&&JSON.stringify(b.definition)===definition;
    if(d.adv?.scenarioChosen&&(!valid(d.adv.customScenario)||d.adv.scenario!=='Scenario personalizzato')||d.campaignHistory.some(h=>!valid(h.customScenario)||h.scenario!==JSON.parse(definition).name))throw Error('Definizione o ruolo diverso dalla prenotazione.');
   }
   if(v.progress!=null&&(!Number.isSafeInteger(v.progress.rating)||v.progress.rating<0||v.progress.rating>1000000||typeof v.progress.ready!=='boolean'||d.campaignHistory.length!==1))throw Error('Stato del dopobattaglia non valido.');
   return v;
  }
  function draft(p){const raw=storage.getItem(draftKey(p));return raw===null?null:validateDraft(p,raw);}
  function writer(p){
   let expected=storage.getItem(draftKey(p));if(expected!==null)validateDraft(p,expected);
   return (db,progress=null)=>{
    const k=draftKey(p),raw=JSON.stringify({schema:1,revision:p.copy.sourceRevision,match:p.id,db,progress});
    const v=validateDraft(p,raw);
    if(storage.getItem(k)!==expected)throw Error('Bozza modificata in un’altra sessione.');
    if(expected!==null&&validateDraft(p,expected).db.list[0].data.campaignHistory.length&&!v.db.list[0].data.campaignHistory.length)throw Error('Risultato locale già conservato.');
    storage.setItem(k,raw);if(storage.getItem(k)!==raw)throw Error('Bozza non salvata.');expected=raw;
   };
  }
  // Preserve the original completed draft before a restart. Never destroy it
  // if backup creation fails; a stale writer will fail its usual CAS.
  function restart(p){
   const k=draftKey(p),raw=storage.getItem(k);if(raw===null)throw Error('Bozza non trovata.');
   const v=validateDraft(p,raw);if(v.db.list[0].data.campaignHistory.length!==1)throw Error('Battaglia non conclusa.');
   const backup='bc.campaign.offline.backup.v1/'+uid+'/'+match(p,uid)+'/'+Date.now();
   if(storage.getItem(backup)!==null)throw Error('Archivio già presente.');
   storage.setItem(backup,raw);if(storage.getItem(backup)!==raw||storage.getItem(k)!==raw)throw Error('Archivio non confermato.');
   storage.removeItem(k);if(storage.getItem(k)!==null)throw Error('Ripristino non confermato.');
  }
  return Object.freeze({save,list,get:p=>read(key(p)),draft,writer,restart});
 }
 let workspace=null,activeUid=null,previousFocus=null,previousScroll=0,mounted=null;
 function close(){
  if(!workspace)return;mounted?.dispose();mounted=null;workspace.remove();workspace=null;activeUid=null;document.documentElement.classList.remove('bc-campaign-mode');
  window.scrollTo?.(0,previousScroll);previousFocus?.isConnected&&previousFocus.focus({preventScroll:true});
 }
 function onIdentity(user){if(workspace&&(!user?.verified||user.uid!==activeUid))close();}
 function open(user){
  if(!user?.verified)throw Error('Accedi con un account personale verificato.');
  if(isClosed(window.localStorage,user.uid))throw Error('Account chiuso: archivio offline non disponibile.');
  close();activeUid=identity(user.uid);
  const store=createStore(window.localStorage,activeUid);previousFocus=document.activeElement;previousScroll=window.scrollY||0;
  const box=document.createElement('section');workspace=box;box.className='cp-workspace';box.id='bcCampaignOffline';box.setAttribute('aria-label','Incontri offline preparati');
  document.body.append(box);document.documentElement.classList.add('bc-campaign-mode');window.scrollTo?.(0,0);
  const header='<header><div class="cp-heading"><h1>Incontri offline preparati</h1><small>Account: '+esc(user.displayName||'Giocatore')+'</small></div><button data-offline-close>Torna alle armate</button></header>';
  const list=()=>{const {rows,invalid}=store.list();box.innerHTML=header+'<main><h2>Pacchetti locali</h2><p>Copie scaricate prima della disconnessione. Lo stato attuale del server non è verificato; i risultati e gli avanzamenti restano bozze locali non convalidate.</p>'+
    (invalid?'<p role="alert">'+invalid+' pacchetti non leggibili. Nessun dato eliminato.</p>':'')+
    (rows.length?rows.map((p,i)=>'<article class="cp-member"><strong>'+esc(p.campaignName)+(p.mode==='narrative'?' · Narrativa':'')+'</strong><p>'+esc(p.own.name)+' – '+esc(p.opponent.name)+'</p><p>'+esc(new Date(p.scheduledAt).toLocaleString('it-IT'))+' · Revisione '+p.copy.sourceRevision+'</p><button class="cp-primary" data-offline-row="'+i+'">Consulta copia</button></article>').join(''):'<p>Nessun incontro scaricato. Quando sei online, concorda un incontro con data e ora, prenotalo e seleziona Prepara per offline.</p>')+'</main>';
    for(const b of box.querySelectorAll('[data-offline-row]'))b.onclick=()=>detail(rows[Number(b.dataset.offlineRow)]);box.querySelector('[data-offline-close]').onclick=close;};
  const detail=p=>{const current=store.get(p);if(!current)return list();const data=current.copy.roster.data,units=[...data.h,...data.t].filter(u=>u.model);
    box.innerHTML=header+'<main><button data-offline-back>Torna ai pacchetti</button><h2>'+esc(current.campaignName)+'</h2><p class="cp-state">Copia prenotata · Non convalidata online</p><p>'+esc(new Date(current.scheduledAt).toLocaleString('it-IT'))+'</p>'+
    (current.rulesVersion===2?'<p data-offline-scenario>Scenario concordato: <strong>'+esc(JSON.parse(current.customScenarioPayload).name)+'</strong> · '+(current.uid===current.from?'Attaccante':'Difensore')+'</p>':current.scenarioIndex?'<p data-offline-scenario>Scenario concordato: <strong>'+esc(current.scenarioName)+'</strong></p>':'')+
    (current.regulation?'<article class="cp-member"><h3>Regolamento campagna · Versione '+current.regulation.seq+'</h3><p>Regole narrative della prenotazione (copia locale).</p><p style="white-space:pre-wrap;overflow-wrap:anywhere" data-offline-regulation>'+esc(current.regulation.narrativeRules||'Nessuna regola narrativa.')+'</p></article>':'<p>Versione del regolamento non inclusa in questa copia offline.</p>')+
    '<article class="cp-member"><h3>La tua compagnia</h3><strong>'+esc(current.own.name)+'</strong><p>'+esc(current.own.faction)+' · '+current.own.rating+' pt · Revisione '+current.copy.sourceRevision+'</p><ul>'+units.map(u=>'<li>'+esc(u.name)+' — '+esc(u.model)+'</li>').join('')+'</ul></article>'+
    '<article class="cp-member"><h3>Avversario</h3><strong>'+esc(current.opponent.name)+'</strong><p>'+esc(current.opponent.faction)+' · '+current.opponent.rating+' pt</p></article><p>La battaglia e il dopobattaglia rimangono su questo dispositivo fino alla registrazione. Quando sei online, torna all’incontro della campagna e convalida la bozza offline.</p><button class="cp-primary" data-offline-play>Apri battaglia offline / Riprendi bozza</button><p role="alert" data-offline-error></p></main>';
    box.querySelector('[data-offline-back]').onclick=list;box.querySelector('[data-offline-close]').onclick=close;
    box.querySelector('[data-offline-play]').onclick=async()=>{
     try{
      const checkpoint=store.draft(current),write=store.writer(current);
      box.dataset.view='game';
      box.innerHTML='<main><div class="cp-game-toolbar"><div><strong>Bozza ufficiale offline</strong><small>Non convalidata online</small></div><button data-offline-exit>Esci e salva</button></div><div role="status" data-offline-error></div><iframe class="cp-friendly-frame" title="Battaglia ufficiale offline" sandbox="allow-scripts" hidden></iframe></main>';
      const error=box.querySelector('[data-offline-error]'),exit=box.querySelector('[data-offline-exit]'),frame=box.querySelector('iframe');
      exit.disabled=true;
      try{
       const handle=await window.BCCampaignFriendlyMount.mountScheduled(frame,current.copy,{checkpoint:checkpoint?.db||null,id:current.id,opponent:current.opponent,scenarioIndex:current.scenarioIndex,scenarioName:current.scenarioName,customScenarioPayload:current.customScenarioPayload,customRole:current.uid===current.from?'attacker':'defender',write:(db,progress)=>{if(workspace!==box||activeUid!==current.uid)throw Error('Account cambiato.');write(db,progress);}});
       if(workspace!==box){handle.dispose();return;}mounted=handle;
       exit.onclick=async()=>{exit.disabled=true;try{if(!handle.failed()&&!await handle.flush())throw Error('Salvataggio non confermato. Riprova prima di uscire.');await handle.dispose();mounted=null;delete box.dataset.view;detail(current);}catch(e){error.textContent=e.message;exit.disabled=false;}};
      }catch(e){delete box.dataset.view;detail(current);box.querySelector('[data-offline-error]').textContent=e.message;return;}
      exit.disabled=false;
     }catch(e){const error=box.querySelector('[data-offline-error]');if(error)error.textContent=e.message;}
    };};
  list();box.querySelector('[data-offline-close]').focus();
 }
 return Object.freeze({normalize,createStore,open,close,onIdentity,isClosed,markClosed,isRevoked,markRevoked});
});

