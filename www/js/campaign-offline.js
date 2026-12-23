/* Scheduled official offline preparation, candidate only. No Firebase, writes
 * to the main roster, or result submission. Authorized account scope is local. */
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./campaign-company.js'):root.BCCampaignCompany);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.BCCampaignOffline=api;
})(typeof globalThis==='object'?globalThis:this,function(company){
 'use strict';
 const ID=/^[a-f0-9]{32}$/,UID=/^[A-Za-z0-9_-]{1,128}$/,PREFIX='bc.campaign.offline.prep.v1/',MAX=350*1024;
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
  if(p.schema!==1||![p.scheduledAt,p.hostRevision,p.guestRevision,p.rulesVersion,p.reservedAt].every(int)||p.rulesVersion!==1||p.copy?.temporary!==true)throw Error('Versione prenotazione non supportata.');
  const rev=uid===p.from?p.hostRevision:p.guestRevision;
  if(p.copy.sourceRevision!==rev)throw Error('Revisione non corrispondente.');
  const snap=company.snapshot(p.copy.roster),own=summary(p.own),opponent=summary(p.opponent);
  if(snap.name!==own.name)throw Error('Compagnia non corrispondente.');
  const value={schema:1,uid,campaignId:p.campaignId,from:p.from,to:p.to,id:p.id,campaignName:company.text(p.campaignName,80),scheduledAt:p.scheduledAt,
   hostRevision:p.hostRevision,guestRevision:p.guestRevision,rulesVersion:p.rulesVersion,reservedAt:p.reservedAt,own,opponent,
   copy:{temporary:true,sourceRevision:rev,roster:{name:snap.name,data:snap.data}}};
  if(new TextEncoder().encode(JSON.stringify(value)).length>MAX)throw Error('Pacchetto offline troppo grande.');
  return value;
 }
 function createStore(storage,uid){
  const prefix=PREFIX+identity(uid)+'/',key=p=>prefix+match(p,uid);
  function read(k){const raw=storage.getItem(k);if(raw===null)return null;const p=normalize(JSON.parse(raw),uid);if(key(p)!==k)throw Error('Pacchetto offline non corrispondente.');return p;}
  function list(){
   const keys=[];for(let i=0;i<storage.length;i++){const k=storage.key(i);if(k?.startsWith(prefix))keys.push(k);}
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
  return Object.freeze({save,list,get:p=>read(key(p))});
 }
 let workspace=null,activeUid=null,previousFocus=null,previousScroll=0;
 function close(){
  if(!workspace)return;workspace.remove();workspace=null;activeUid=null;document.documentElement.classList.remove('bc-campaign-mode');
  window.scrollTo?.(0,previousScroll);previousFocus?.isConnected&&previousFocus.focus({preventScroll:true});
 }
 function onIdentity(user){if(workspace&&(!user?.verified||user.uid!==activeUid))close();}
 function open(user){
  if(!user?.verified)throw Error('Accedi con un account personale verificato.');
  close();activeUid=identity(user.uid);
  const store=createStore(window.localStorage,activeUid);previousFocus=document.activeElement;previousScroll=window.scrollY||0;
  const box=document.createElement('section');workspace=box;box.className='cp-workspace';box.id='bcCampaignOffline';box.setAttribute('aria-label','Incontri offline preparati');
  document.body.append(box);document.documentElement.classList.add('bc-campaign-mode');window.scrollTo?.(0,0);
  const header='<header><div class="cp-heading"><h1>Incontri offline preparati</h1><small>Account: '+esc(user.displayName||'Giocatore')+'</small></div><button data-offline-close>Torna alle armate</button></header>';
  const list=()=>{const {rows,invalid}=store.list();box.innerHTML=header+'<main><h2>Pacchetti locali</h2><p>Copie scaricate prima della disconnessione. Lo stato attuale del server non è verificato; nessun risultato o avanzamento viene registrato.</p>'+
    (invalid?'<p role="alert">'+invalid+' pacchetti non leggibili. Nessun dato eliminato.</p>':'')+
    (rows.length?rows.map((p,i)=>'<article class="cp-member"><strong>'+esc(p.campaignName)+'</strong><p>'+esc(p.own.name)+' – '+esc(p.opponent.name)+'</p><p>'+esc(new Date(p.scheduledAt).toLocaleString('it-IT'))+' · Revisione '+p.copy.sourceRevision+'</p><button class="cp-primary" data-offline-row="'+i+'">Consulta copia</button></article>').join(''):'<p>Nessun incontro scaricato. Quando sei online, concorda un incontro con data e ora, prenotalo e seleziona Prepara per offline.</p>')+'</main>';
    for(const b of box.querySelectorAll('[data-offline-row]'))b.onclick=()=>detail(rows[Number(b.dataset.offlineRow)]);box.querySelector('[data-offline-close]').onclick=close;};
  const detail=p=>{const current=store.get(p);if(!current)return list();const data=current.copy.roster.data,units=[...data.h,...data.t].filter(u=>u.model);
    box.innerHTML=header+'<main><button data-offline-back>Torna ai pacchetti</button><h2>'+esc(current.campaignName)+'</h2><p class="cp-state">Copia prenotata · Non convalidata online</p><p>'+esc(new Date(current.scheduledAt).toLocaleString('it-IT'))+' · Regolamento v'+current.rulesVersion+'</p>'+
    '<article class="cp-member"><h3>La tua compagnia</h3><strong>'+esc(current.own.name)+'</strong><p>'+esc(current.own.faction)+' · '+current.own.rating+' pt · Revisione '+current.copy.sourceRevision+'</p><ul>'+units.map(u=>'<li>'+esc(u.name)+' — '+esc(u.model)+'</li>').join('')+'</ul></article>'+
    '<article class="cp-member"><h3>Avversario</h3><strong>'+esc(current.opponent.name)+'</strong><p>'+esc(current.opponent.faction)+' · '+current.opponent.rating+' pt</p></article><p>Il motore di gioco offline e la convalida reciproca saranno abilitati negli incrementi successivi. La copia non autorizza una registrazione definitiva.</p></main>';
    box.querySelector('[data-offline-back]').onclick=list;box.querySelector('[data-offline-close]').onclick=close;};
  list();box.querySelector('[data-offline-close]').focus();
 }
 return Object.freeze({normalize,createStore,open,close,onIdentity});
});
