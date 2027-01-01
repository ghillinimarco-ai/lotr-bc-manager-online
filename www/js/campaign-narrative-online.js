/* N3C3B. Online preparation only: independent from ordinary campaign state.
 * No credentials, roster or invite persisted by this controller; editor drafts are local. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./campaign-narrative.js'),require('./campaign-company.js'),require('./campaign-navigation.js'));else root.BCNarrativeOnline=factory(root.BCCampaignNarrative,root.BCCampaignCompany,root.BCCampaignNavigation);})(typeof globalThis!=='undefined'?globalThis:this,function(N,C,Nav){
'use strict';
const ID=/^[a-f0-9]{32}$/,CODE=/^[a-f0-9]{32}\.[a-f0-9]{32}$/,MAX=320*1024;
const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const validId=v=>typeof v==='string'&&ID.test(v);
// Public invitation link only for the already-authorized isolated workspace.
function narrativeInviteLink(code,href){if(!CODE.test(code))throw Error('Invito non verificato.');const source=new URL(href);if(source.origin!=='https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site')throw Error('Link non disponibile in questo ambiente.');const url=new URL('/',source.origin);url.hash='campaign-invite='+encodeURIComponent(code);return url.href;}

const btn=(a,t,id='',cls='')=>`<button type="button" class="${cls}" data-narrative-action="${a}" data-id="${esc(id)}">${esc(t)}</button>`;
const role=v=>v.isOwner?'Fondatore':({admin:'Amministratore',player:'Giocatore',observer:'Osservatore',organizer:'Organizzatore'})[v.role]||'Partecipante';
function parseProject(text,revision=1,expected=null){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>MAX)throw Error('Modello oltre 320 KiB; riduci il progetto nell’editor.');
 let v=JSON.parse(text);
 if(v?.format==='bc-campaign-narrative-template'){
  if(v.version!==1||!Array.isArray(v.images)||v.images.length||Object.keys(v).length!==4)throw Error('Per ora sono ammesse solo immagini integrate.');
  v=v.project;
 }
 const p=N.normalize(v);if(expected!==null&&p.revision!==expected)throw Error('Modello di una versione diversa: esporta il progetto corrente e riprendi le modifiche.');if(p.nodes.some(n=>n.image.kind==='local'))throw Error('Sostituisci le immagini personali con immagini integrate prima di pubblicare.');
 return N.normalize({...p,revision});
}
function detail(v){
 if(!record(v)||!validId(v.id)||v.mode!=='narrative'||!['preparation','active','completed'].includes(v.status)||!Number.isSafeInteger(v.revision)||v.revision<1||!record(v.view)||!['full','progressive'].includes(v.view.visibility)||!record(v.counts))throw Error('Campagna narrativa non verificata.');
 const finale=v.progressionEnabled===true&&record(v.finale);
 if(v.status==='completed'&&(!finale||!record(v.conclusion)))throw Error('Conclusione non verificata.');
 if(finale&&(!Array.isArray(v.slots)||v.slots.length||v.finale.id!==v.view.current||!['good','evil','neutral'].includes(v.finale.winner)))throw Error('Finale non verificato.');
 if(v.status==='active'&&!finale&&(!Array.isArray(v.slots)||v.slots.length<1||v.slots.length>(v.resolutionEnabled===true?45:40)||v.slots.some((x,i)=>!record(x)||x.number!==i+1||!(v.offlineBattleEnabled===true?['open','proposed','reserved','playing','postbattle','completed',...(v.resolutionEnabled===true?['excluded','administrative']:[])]:['open','proposed','reserved']).includes(x.status)||Object.hasOwn(x,'id')&&(!validId(x.id)||!record(x.accept)||!record(x.cancel)||!record(x.scenario)))||!['free','manual','random'].includes(v.pairing)||!Array.isArray(v.pairOptions)||!record(v.scenarioPolicy)))throw Error('Prenotazioni non verificate.');
 if(v.resolutionEnabled===true&&v.status==='active'&&!finale){const r=v.resolution;if(!record(r)||!['playing','extra','extraPlaying','admin','closed'].includes(r.status)||!['wins','narrativePoints','victoryPoints'].includes(r.mode)||!['official','administrative','excluded','settled','required','extraAttempts'].every(k=>Number.isSafeInteger(r[k])&&r[k]>=0)||!record(r.totals)||!['good','evil'].every(k=>Number.isSafeInteger(r.totals[k]))||![null,'good','evil','draw'].includes(r.outcome))throw Error('Risoluzione non verificata.');}
 const full=v.view.visibility==='full';
 const project=full?N.normalize(v.view.project):null,nodes=full?project.nodes:v.view.nodes;
 if(!Array.isArray(nodes)||!nodes.length||nodes.length>64||!nodes.some(n=>n.id===v.view.current))throw Error('Percorso non verificato.');
 if(v.progressionEnabled===true&&Object.hasOwn(v,'chronicle')){
  if(!Array.isArray(v.chronicle)||v.chronicle.length>=nodes.length||v.chronicle.some(c=>!record(c)||!nodes.some(n=>n.id===c.from)||!nodes.some(n=>n.id===c.to)||!['good','evil','draw'].includes(c.outcome)||typeof c.text!=='string'||!record(c.summary))||!Array.isArray(v.ownPending)||!Number.isSafeInteger(v.pendingCount)||v.pendingCount<v.ownPending.length||v.ownPending.some(p=>!record(p)||!v.chronicle.some(c=>c.from===p.nodeId)||!validId(p.reservationId)||!validId(p.matchId)||!['good','evil'].includes(p.side)||!Number.isSafeInteger(p.number)||p.number<1))throw Error('Cronaca non verificata.');
 }
 return {title:full?project.title:v.view.title,nodes,full,revision:full?project.revision:v.view.revision,root:full?project.root:(v.view.root||v.view.current),current:v.view.current};
}
const factionLabel=x=>String(x??'').replace(/_/g,' ');
const sideLabel=x=>x==='good'?'Bene':x==='evil'?'Male':'Non assegnato';
const originLabel=x=>x==='existing'?'Importata da JSON':'Nuova';
const eventLabel={submitted:'Proposta inviata',approved:'Approvata',autoApproved:'Approvata automaticamente',rejected:'Rifiutata',withdrawn:'Proposta ritirata',adminGranted:'Admin nominato',adminRevoked:'Admin revocato',memberWithdrawn:'Partecipante ritirato',memberExpelled:'Partecipante espulso',memberClosed:'Account definitivamente chiuso',ownershipOffered:'Trasferimento proposto',ownershipRevoked:'Trasferimento revocato',ownershipTransferred:'Proprietà trasferita',ownershipRecovered:'Proprietà recuperata',reviewDelegated:'Revisione delegata',reviewDelegateRevoked:'Delega revocata'};
const memberLabel=(v,id)=>{const index=(v.members||[]).findIndex(m=>m.uid===id);return (index>=0?'Partecipante '+(index+1)+' · ':'')+id;};
function allowedOrigins(v){return v.isPlayer&&!v.ownProposal&&Array.isArray(v.enrollment?.origins)?v.enrollment.origins.filter(x=>['new','existing'].includes(x)):[];}
function visibleProposals(v){return v.role==='admin'?(v.proposals||[]):(v.delegatedProposals||[]).filter(p=>p.origin==='new'&&p.previous!==null);}
function canReview(v,p,uid){return !!p&&p.uid!==uid&&(v.role==='admin'||visibleProposals(v).some(x=>x.snapshotId===p.snapshotId&&x.origin==='new'&&x.previous!==null));}
function parseCompany(text){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>256*1024)throw Error('Seleziona un JSON portabile di una sola compagnia, entro 256 KiB.');
 const raw=JSON.parse(text),source=raw?.armies?.[0]?.data;
 if(!source||source.recruitment||source.adv||source.tm?.run||source.tm?.acc)throw Error('Concludi le attività in corso prima di importare.');
 const army=C.parsePortable(text),file=C.portable(C.snapshot(army),Number.isSafeInteger(raw.dataVersion)?raw.dataVersion:1);return {file,army};
}
function rosterHTML(r){
 if(!record(r)||!record(r.data)||!Array.isArray(r.data.h)||!Array.isArray(r.data.t))throw Error('Copia non disponibile.');
 const d=r.data,labels={bw:'Equipaggiamento base',aw:'Armi e armature',eq:'Equipaggiamento',inj:'Ferite',mn:'Regole minori',sp:'Regole speciali',cu:'Regole compagnia',spl:'Magia',ha:'Azioni eroiche',tk:'Temporaneo'};
 const units=(rows,hero)=>rows.filter(u=>u.model).map(u=>`<article class="cp-member"><strong>${esc(u.name||u.model)}</strong><p>${esc(u.model)}${u.rank?' · '+esc(u.rank):''}${u.miss?' · Assente':''}</p><p>XP: ${esc(u.xp||0)}${hero?' · Path: '+esc(u.path||'—')+' · M/W/F: '+esc((u.mfw||[]).join('/')):''}</p>${Object.entries(u.g||{}).filter(([,a])=>Array.isArray(a)&&a.some(Boolean)).map(([k,a])=>'<p><b>'+esc(labels[k]||k)+':</b> '+esc(a.filter(Boolean).join(', '))+'</p>').join('')}</article>`).join('')||'<p>Nessun modello.</p>';
 return `<section class="cp-admin-panel"><h3>${esc(r.name)}</h3><p>${esc(factionLabel(d.bc))} · Oro ${esc(d.oro??0)} · Influenza ${esc(d.infl??0)}${d.wand?' · Wanderer: '+esc(d.wand):''}</p><h4>Eroi</h4>${units(d.h,true)}<h4>Truppe</h4>${units(d.t,false)}<details><summary>Dati completi della copia e storico precedente (sola lettura)</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:24em;overflow:auto">${esc(JSON.stringify(d,null,2))}</pre></details></section>`;
}
function renderProposals(v,uid,ownOnly=false){
 const rows=visibleProposals(v).filter(p=>ownOnly?v.isOwner&&p.uid===uid&&p.origin==='new'&&p.previous!==null:p.uid!==uid);if((ownOnly||v.role!=='admin')&&!rows.length)return '';
 return `<section class="cp-admin-panel"><h3>${ownOnly?'Delega della propria proposta':v.role==='admin'?'Compagnie da convalidare':'Convalide delegate'}</h3>${rows.map(p=>{const delegate=(v.delegations||[]).find(d=>d.snapshotId===p.snapshotId),eligible=(v.members||[]).filter(m=>m.state==='active'&&m.kind==='player'&&!m.admin&&m.uid!==p.uid);return `<article class="cp-member"><strong>${esc(factionLabel(p.faction))} · ${esc(sideLabel(p.side))}</strong><p>${esc(originLabel(p.origin))} · ${p.previous?'Sostituzione':'Prima iscrizione'} · ${esc(memberLabel(v,p.uid))}</p>${ownOnly?'':btn('inspect','Consulta proposta',p.snapshotId)}${p.uid===uid?'<p>La tua proposta richiede un altro amministratore.</p>':''}${delegate?'<p>Delega: '+esc(memberLabel(v,delegate.target))+'</p>':''}${v.isOwner&&p.origin==='new'&&p.previous!==null?(delegate?btn('revokeReview','Revoca delega',p.snapshotId):eligible.length?`<form data-narrative-form="delegateReview" data-id="${esc(p.snapshotId)}"><label>Delega puntuale<select name="target" required>${eligible.map(m=>'<option value="'+esc(m.uid)+'">'+esc(memberLabel(v,m.uid))+'</option>').join('')}</select></label><button>Conferma delega</button></form>`:''):' '}</article>`}).join('')||'<p>Nessuna proposta in attesa.</p>'}</section>`;
}
function renderAdmin(v,uid){
 if(v.role!=='admin')return '';
 const active=(v.members||[]).filter(m=>m.state==='active'),offer=v.ownershipOffer;
 return `<section class="cp-admin-panel"><h3>Partecipanti e ruoli</h3>${active.map(m=>`<article class="cp-member"><strong>${esc(memberLabel(v,m.uid))}</strong><p>${m.uid===v.ownerUid?'Fondatore':m.admin?'Amministratore':role({role:m.kind})}${m.uid===uid?' · Tu':''} · ${m.company?esc(factionLabel(m.company.faction)+' · '+sideLabel(m.company.side)):'Nessuna compagnia approvata'}</p><div class="cp-toolbar">${v.isOwner&&m.uid!==uid&&m.kind!=='observer'?btn(m.admin?'revokeAdmin':'grantAdmin',m.admin?'Revoca admin':'Nomina admin',m.uid):''}${v.isOwner&&m.admin&&m.uid!==uid?btn('offerOwnership','Proponi trasferimento',m.uid):''}${m.uid!==uid&&m.uid!==v.ownerUid&&!engaged(v,m.uid)&&(!m.admin||v.isOwner)?btn('expel','Espelli',m.uid):''}${m.uid!==uid&&m.uid!==v.ownerUid&&!engaged(v,m.uid)?btn('closedMember','Verifica account cancellato',m.uid):''}</div></article>`).join('')||'<p>Nessun partecipante attivo.</p>'}${offer&&offer.expires>Date.now()?`<p>Trasferimento in attesa verso ${esc(memberLabel(v,offer.target))} · scadenza ${esc(new Date(offer.expires).toLocaleString('it-IT'))}</p>${v.isOwner?btn('revokeOwnership','Revoca trasferimento'):offer.target===uid?btn('acceptOwnership','Accetta proprietà','','cp-primary'):''}`:''}${!v.isOwner?btn('recoverOwnership','Recupera proprietà (fondatore cancellato)'):''}<details><summary>Partecipanti ritirati, espulsi o chiusi</summary>${(v.members||[]).filter(m=>m.state!=='active').map(m=>'<p>'+esc(memberLabel(v,m.uid))+' · '+esc(({withdrawn:'Ritirato',expelled:'Espulso',closed:'Account chiuso'})[m.state]||m.state)+'</p>').join('')||'<p>Nessuno.</p>'}</details><form data-narrative-form="revokeInvite"><label>Revoca codice invito<input name="code" required maxlength="65" autocomplete="off" spellcheck="false"></label><button>Revoca codice</button></form></section>`;
}

const branchLabel={good:'Bene',evil:'Male',draw:'Pareggio'};
const branchColor={good:'#9ad6a3',evil:'#e58c85',draw:'#efd595'};
function graphLayout(p){
 const nodes=p.nodes,byId=new Map(nodes.map(n=>[n.id,n]));
 if(byId.size!==nodes.length||!byId.has(p.current)||!byId.has(p.root))throw Error('Mappa non verificata.');
 const safePos=n=>n.position&&Number.isInteger(n.position.x)&&Number.isInteger(n.position.y)&&Math.abs(n.position.x)<=10000&&Math.abs(n.position.y)<=10000;
 if(!nodes.every(safePos))throw Error('Posizione non verificata.');
 const edges=[];for(const n of nodes){for(const [kind,to] of Object.entries(n.next||{})){if(Object.hasOwn(branchLabel,kind)&&byId.has(to))edges.push({from:n.id,to,kind});}}
 // Preserve the saved layout unless cards overlap. Then draw the visible DAG in columns.
 const overlaps=nodes.some((a,i)=>nodes.slice(i+1).some(b=>Math.abs(a.position.x-b.position.x)<210&&Math.abs(a.position.y-b.position.y)<158));
 let pos=new Map(nodes.map(n=>[n.id,{...n.position}]));
 if(overlaps){
  const depths=new Map(nodes.map(n=>[n.id,0]));
  for(let i=0;i<nodes.length;i++)for(const e of edges)depths.set(e.to,Math.min(nodes.length-1,Math.max(depths.get(e.to),depths.get(e.from)+1)));
  const rows=new Map();pos=new Map();for(const n of [...nodes].sort((a,b)=>a.position.y-b.position.y)){const d=depths.get(n.id),r=rows.get(d)||0;rows.set(d,r+1);pos.set(n.id,{x:d*270,y:r*176});}
 }
 const minX=Math.min(...[...pos.values()].map(q=>q.x)),minY=Math.min(...[...pos.values()].map(q=>q.y));
 for(const q of pos.values()){q.x-=minX-16;q.y-=minY-16}
 return {pos,edges,width:Math.max(...[...pos.values()].map(q=>q.x))+210,height:Math.max(...[...pos.values()].map(q=>q.y))+158};
}
function mapHTML(p){
 const {pos,edges,width,height}=graphLayout(p);
 const groups=new Map();for(const e of edges){const k=JSON.stringify([e.from,e.to]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(e);}
 const lines=[...groups.values()].map(g=>{const a=pos.get(g[0].from),b=pos.get(g[0].to),x=a.x+190,y=a.y+65,ex=b.x,ey=b.y+65,dx=Math.max(35,Math.abs(ex-x)/2);return '<path d="M'+x+' '+y+' C'+(x+dx)+' '+y+' '+(ex-dx)+' '+ey+' '+ex+' '+ey+'" stroke="'+branchColor[g[0].kind]+'" stroke-width="3" fill="none"/><text x="'+((x+ex)/2)+'" y="'+((y+ey)/2-5)+'" text-anchor="middle" fill="#f3e7c7" stroke="#111a24" stroke-width="3" paint-order="stroke" font-size="12">'+g.map(e=>branchLabel[e.kind]).join(' / ')+'</text>';}).join('');
 const cards=p.nodes.map(n=>{const q=pos.get(n.id),asset=n.image?.kind==='builtIn'&&N.ASSETS.includes(n.image.asset)?n.image.asset:null;return '<button type="button" class="cp-story-node'+(n.id===p.current?' cp-story-current':'')+'" data-narrative-action="mapNode" data-id="'+esc(n.id)+'" style="left:'+q.x+'px;top:'+q.y+'px" aria-label="'+esc(n.title)+'" '+(n.id===p.current?'aria-current="true"':'')+'>'+(asset?'<img alt="" draggable="false" src="assets/images/campaign/'+asset+'.jpg">':'<span class="cp-story-empty">✦</span>')+'<strong>'+esc(n.title)+'</strong><small>'+esc(n.id===p.current?'Inizio · ': '')+esc(n.type==='finale'?'Finale':n.battles+' battaglie')+'</small></button>';}).join('');
 return '<p class="cp-story-hint">Scorri la mappa in entrambe le direzioni e tocca un nodo per i dettagli.</p><div class="cp-story-scroll" tabindex="0" role="region" aria-label="Mappa narrativa"><div class="cp-story-board" style="width:'+width+'px;height:'+height+'px"><svg aria-hidden="true" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'">'+lines+'</svg>'+cards+'</div></div><p class="cp-story-hint">Bene · Male · Pareggio: i collegamenti indicano i possibili esiti.</p>';
}
const editorLink='<a class="cp-story-editor-link" href="narrative-editor.html" target="_blank" rel="noopener noreferrer">Apri editor narrativo (nuova scheda)</a>';
function downloadProject(p){const file={format:'bc-campaign-narrative-template',version:1,project:p,images:[]};const url=URL.createObjectURL(new Blob([JSON.stringify(file,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='progetto-narrativo-v'+p.revision+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
const slotSide=(slot,uid)=>slot.good===uid?'good':slot.evil===uid?'evil':null;
const engaged=(v,uid)=>v.status==='active'&&(!!v.ownPending?.length||v.slots.some(x=>slotSide(x,uid)&&!x.ownReceipt));
function renderFixtures(v,uid,scope='battles'){
 const management=scope==='manage';
 if(v.status!=='active'&&v.status!=='completed')return management&&v.activeEnabled&&v.role==='admin'?'<section class="cp-admin-panel"><h3>Avvio campagna</h3><p>Occorre almeno una compagnia approvata per schieramento. Inizia il percorso condiviso; le battaglie non partono automaticamente.</p>'+btn('activate','Avvia campagna','','cp-primary')+'</section>':management?'':'<section class="cp-admin-panel"><h3>Incontri</h3><p>Il calendario sarà disponibile dopo l’avvio della campagna.</p></section>';
 const admin=v.role==='admin'&&management,node=detail(v).nodes.find(n=>n.id===v.nodeId);
 const historical=(v.ownPending||[]).map(p=>'<article class="cp-member"><strong>'+esc(detail(v).nodes.find(n=>n.id===p.nodeId)?.title)+' · Battaglia '+p.number+'</strong><p>Dopobattaglia da registrare</p>'+btn('battleDetail','Battaglia e dopobattaglia',p.reservationId,'cp-primary')+'</article>').join('');
 const pending=!management&&historical?'<section class="cp-admin-panel"><h3>Dopobattaglia dei nodi precedenti</h3>'+historical+'</section>':'';
 if(v.progressionEnabled===true&&v.finale)return '<section class="cp-admin-panel"><h3>Finale raggiunto · '+esc(detail(v).nodes.find(n=>n.id===v.finale.id)?.title)+'</h3><p>'+esc(({good:'Vittoria del Bene',evil:'Vittoria del Male',neutral:'Finale neutrale'})[v.finale.winner])+'</p><p>Dopobattaglia ancora da registrare: '+esc(v.pendingCount)+'</p>'+(v.conclusion?'<p>Campagna conclusa · '+esc(v.conclusion.reason)+'</p>':admin&&v.pendingCount===0?btn('closeJourney','Concludi campagna','','cp-primary'):'')+'</section>'+pending;

 const r=v.resolutionEnabled===true?v.resolution:null;
 const states={excluded:'Esclusa',administrative:'Esito amministrativo',open:'Disponibile',proposed:'Proposta in attesa',reserved:'Prenotata',playing:'In corso',postbattle:'Dopobattaglia',completed:'Conclusa'};
 return pending+'<section class="cp-admin-panel"><h3>Incontri · '+esc(node?.title||'Nodo corrente')+'</h3><p>'+esc(({free:'Abbinamenti liberi',manual:'Abbinamenti manuali',random:'Abbinamenti casuali'})[v.pairing])+' · '+v.slots.filter(x=>x.status==='reserved').length+'/'+v.slots.length+' prenotati</p>'+(r?'<p>'+r.settled+'/'+r.required+' definiti · Ufficiali: '+r.official+' · Amministrativi: '+r.administrative+' · Esclusi: '+r.excluded+'</p><p>'+esc(({wins:'Vittorie',narrativePoints:'Punti narrativi',victoryPoints:'Punti vittoria'})[r.mode])+' · Bene: '+r.totals.good+' · Male: '+r.totals.evil+'</p><p>'+esc(({playing:'Incontri da definire',extra:'Spareggio necessario',extraPlaying:'Spareggio in corso',admin:'Decisione amministrativa necessaria',closed:'Nodo concluso'})[r.status])+(r.outcome?' · '+esc(({good:'Bene',evil:'Male',draw:'Pareggio'})[r.outcome]):'')+'</p>'+(admin&&r.status==='extra'?btn('openExtraFixture','Apri spareggio','','cp-primary'):'')+(admin&&r.status==='admin'?btn('decideNarrativeNode','Decisione motivata sul nodo','','cp-primary'):''):'')+(admin&&v.decision?'<p>Motivazione decisione: '+esc(v.decision.reason)+'</p>':'')+(!management&&v.ownLock?'<p>La tua compagnia ha una prenotazione attiva.</p>':'')+v.slots.map(slot=>{
  const side=slotSide(slot,uid),known=validId(slot.id),scenario=slot.scenario;
  return '<article class="cp-member"><strong>'+(r&&slot.number>node?.battles?'Spareggio ':'Battaglia ')+slot.number+' · '+states[slot.status]+'</strong>'+(known?'<p>Bene: '+esc(slot.good===uid?'Tu':memberLabel(v,slot.good))+' · Male: '+esc(slot.evil===uid?'Tu':memberLabel(v,slot.evil))+'</p><p>Scenario: '+esc(scenario.mode==='standard'?'Standard '+scenario.index:scenario.definition?.name||'Personalizzato')+'</p><p>Consenso Bene: '+(slot.accept.good!==null?'Sì':'In attesa')+' · Male: '+(slot.accept.evil!==null?'Sì':'In attesa')+'</p>':'')+
  (slot.status==='open'&&v.canPropose&&(management?v.pairing!=='free':v.pairing==='free')?btn('proposeFixture',v.pairing==='random'?'Sorteggia abbinamento':'Proponi abbinamento',String(slot.number),'cp-primary'):'')+
  (!management&&known&&slot.status==='proposed'&&side&&slot.accept[side]===null?btn('consentFixture','Conferma incontro',slot.id,'cp-primary'):'')+
  (known&&slot.status==='proposed'&&(management?admin&&!side:side)?btn('cancelFixture','Annulla proposta',slot.id):'')+
  (known&&slot.status==='reserved'?(!management&&v.offlineBattleEnabled&&side&&slot.cancel.good===null&&slot.cancel.evil===null?(v.onlineBattleEnabled?btn('startOnlineBattle','Avvia battaglia online',slot.id,'cp-primary'):'')+btn('startOfflineBattle','Avvia battaglia offline',slot.id,'cp-primary'):!v.offlineBattleEnabled?'<p>In attesa di integrazione del motore battaglia.</p>':'')+(slot.cancel.good!==null||slot.cancel.evil!==null?'<p>Annullamento richiesto: serve il consenso di entrambi.</p>':'')+(!management&&side&&slot.cancel[side]===null?btn('cancelFixture','Richiedi annullamento',slot.id):''):'')+(!management&&v.offlineBattleEnabled&&known&&side&&['playing','postbattle','completed'].includes(slot.status)?btn('battleDetail','Battaglia e dopobattaglia',slot.id,'cp-primary'):'')+(slot.administrativePoints?'<p>Punti vittoria amministrativi: '+esc(slot.administrativePoints.good)+' – '+esc(slot.administrativePoints.evil)+'</p>':'')+(admin&&slot.exception?'<p>Motivazione: '+esc(slot.exception.reason)+'</p>':'')+
  (admin&&r&&known&&['proposed','reserved'].includes(slot.status)?btn('rescheduleFixture','Riprogramma',slot.number)+btn('replaceFixture','Sostituisci abbinamento',slot.number):'')+
  (admin&&r&&['open','proposed','reserved','playing'].includes(slot.status)?btn('excludeFixture','Escludi incontro',slot.number)+(known?btn('assignFixture','Assegna esito amministrativo',slot.number):''):'')+'</article>';
 }).join('')+(admin&&r&&v.replans?.length?'<details><summary>Storico riprogrammazioni ('+v.replans.length+')</summary>'+v.replans.map(x=>'<p>Battaglia '+esc(x.number)+' · '+esc(x.kind==='replace'?'Sostituzione':'Riprogrammazione')+' · '+esc(x.reason)+'</p>').join('')+'</details>':'')+(admin?'<details><summary>Storico annullamenti ('+(v.cancelled||[]).length+')</summary>'+(v.cancelled||[]).slice().reverse().map(c=>'<p>Battaglia '+esc(c.number)+' · '+esc(c.reserved?'Prenotazione annullata':'Proposta annullata')+(c.reason?' · '+esc(c.reason):'')+'</p>').join('')+'</details>':'')+'</section>';
}
function adminAudit(v){return v.role==='admin'?`<section class="cp-admin-panel"><details><summary>Registro amministrativo</summary>${(v.audit||[]).slice().reverse().map(e=>'<article class="cp-member"><p>'+esc(eventLabel[e.action]||e.action)+' · '+esc(new Date(e.at).toLocaleString('it-IT'))+'</p><p>'+esc(memberLabel(v,e.by))+' → '+esc(memberLabel(v,e.target))+'</p>'+(e.reason?'<p>'+esc(e.reason)+'</p>':'')+'</article>').join('')||'<p>Nessun evento.</p>'}</details> </section>`:'';}
function renderChronicle(v,p){
 if(!v.progressionEnabled||!v.chronicle?.length)return '';
 return '<section class="cp-admin-panel"><h3>Cronaca narrativa</h3>'+v.chronicle.map(c=>'<article class="cp-member"><strong>'+esc(p.nodes.find(n=>n.id===c.from)?.title)+' → '+esc(p.nodes.find(n=>n.id===c.to)?.title)+'</strong><p>'+esc(({good:'Bene',evil:'Male',draw:'Pareggio'})[c.outcome])+' · '+esc(c.summary.totals.good)+' – '+esc(c.summary.totals.evil)+'</p><p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(c.text)+'</p>'+(v.isPlayer?btn('archivedBattles','Le mie battaglie',c.from):'')+'</article>').join('')+'</section>';
}
function renderDetail(v,uid,embedded=false,requested='overview'){
 const p=detail(v),own=v.ownCompany,proposal=v.ownProposal,admin=v.role==='admin',origins=allowedOrigins(v),model=Nav.narrative(v,uid),section=Nav.resolve(model,requested);
 if(!model.verified)throw Error('Ruolo narrativo non verificato.');
 const currentNode=p.nodes.find(n=>n.id===p.current);
 const heading=`<h2>${esc(embedded?(Nav.catalog[section]?.aria||'Panoramica campagna'):p.title)}</h2><p class="cp-state">${v.status==='active'?'Attiva':v.status==='completed'?'Conclusa':'In preparazione'} · Narrativa · ${esc(model.roleLabel)} · Revisione ${v.revision}</p><div class="cp-toolbar">${btn('read','Ricarica',v.id)}</div>`;
 const finale=v.finale?'<p><strong>Finale raggiunto · '+esc(currentNode.title)+'</strong></p><p>'+esc(({good:'Vittoria del Bene',evil:'Vittoria del Male',neutral:'Finale neutrale'})[v.finale.winner])+'</p>'+(v.conclusion?'<p>Campagna conclusa · '+esc(v.conclusion.reason)+'</p>':''):'';
 const canLeave=!v.isOwner&&!engaged(v,uid)&&v.status!=='completed';
 if(section==='overview')return heading+`<div class="cp-overview-grid"><section class="cp-admin-panel"><h3>Situazione campagna</h3><p>Giocatori: ${esc(v.counts.players)} · Bene: ${esc(v.counts.good)} · Male: ${esc(v.counts.evil)}</p><p>Nodo corrente: ${esc(currentNode.title)}</p>${finale}</section>${Array.isArray(v.members)||canLeave?`<section class="cp-admin-panel"><h3>${Array.isArray(v.members)?'Partecipanti':'Partecipazione'}</h3>${Array.isArray(v.members)?'<details><summary>Consulta partecipanti</summary>'+v.members.filter(m=>m.state==='active').map(m=>'<p>'+esc(memberLabel(v,m.uid))+' · '+esc(m.uid===v.ownerUid?'Fondatore':m.admin?'Amministratore':role({role:m.kind}))+'</p>').join('')+'</details>':''}${canLeave?btn('leave','Ritirati dalla campagna'):''}</section>`:''}</div>`;
 if(section==='company')return heading+`<section class="cp-admin-panel"><h3>La mia compagnia</h3>${v.isPlayer?(own?'<p>'+esc(own.faction)+' · '+esc(own.side==='good'?'Bene':'Male')+' · Approvata</p>'+btn('own','Consulta copia',v.id):'<p>Nessuna compagnia approvata.</p>')+(proposal?'<p>Proposta in attesa di approvazione indipendente.</p>'+btn('inspect','Consulta la proposta',proposal.snapshotId)+btn('withdraw','Ritira proposta',proposal.snapshotId):'')+(v.ownDecision?.action==='rejected'?'<p>Ultima proposta rifiutata: '+esc(v.ownDecision.reason)+'</p>':'')+(origins.includes('new')?btn('newCompany',own?'Sostituisci con nuova compagnia':'Fonda compagnia'): '')+(origins.includes('existing')?btn('importCompany',own?'Sostituisci da JSON':'Importa compagnia da JSON'): ''):'<p>Ruolo non giocante.</p>'}</section>${admin?renderProposals(v,uid,true):''}`;
 if(section==='battles')return heading+renderFixtures(v,uid,'battles');
 if(section==='chronicle')return heading+(renderChronicle(v,p)||'<section class="cp-admin-panel"><h3>Cronaca narrativa</h3><p>Nessun passaggio registrato.</p></section>')+adminAudit(v);
 if(section==='delegations')return heading+renderProposals(v,uid);
 if(section==='path'){
 const nodes=p.nodes.map(n=>`<article class="cp-member" tabindex="-1" data-story-detail="${esc(n.id)}"><strong>${esc(n.title)}</strong><p>${n.type==='finale'?'Finale':'Incontro · '+esc(n.battles)+' battaglie'}</p><p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(n.intro)}</p>${p.full&&n.next?'<p>'+Object.entries(n.next).map(([out,to])=>esc(({good:'Bene',evil:'Male',draw:'Pareggio'})[out])+': '+esc(p.nodes.find(x=>x.id===to)?.title||'')).join(' · ')+'</p>':''}</article>`).join('');
 return heading+`<section class="cp-admin-panel"><h3>Progetto narrativo</h3><p>${p.full?'Albero completo':'Rivelazione progressiva'} · Versione ${esc(p.revision)}</p>${mapHTML(p)}${nodes}</section>`+finale+(v.progressionEnabled===true&&v.resolution?.status==='closed'&&!v.finale?btn('advanceJourney','Prosegui il percorso','','cp-primary'):'');
 }
 if(section==='manage')return heading+'<div class="cp-admin-layout"><div class="cp-admin-stack">'+`${admin?`<section class="cp-admin-panel"><h3>Inviti</h3><p>${esc(v.members?.filter(m=>m.state==='active').length??0)} partecipanti attivi · ${esc(v.proposals?.length??0)} proposte in attesa</p>${v.finale||v.status==='active'&&!v.settings?.lateJoin?'<p>Ingressi tardivi non consentiti.</p>':`<form data-narrative-form="invite"><label>Ruolo invito<select name="kind"><option value="player">Giocatore</option>${v.settings?.spectators?'<option value="observer">Osservatore</option>':''}</select></label><label>Utilizzi<input type="number" name="uses" min="1" max="20" value="1" required></label><label>Validità (ore)<input type="number" name="hours" min="1" max="720" value="24" required></label><button class="cp-primary">Genera invito</button></form>`}</section>`:''}`+renderAdmin(v,uid)+'</div><div class="cp-admin-stack">'+renderProposals(v,uid)+renderFixtures(v,uid,'manage')+(admin&&p.full?'<section class="cp-admin-panel"><h3>Regole e progetto</h3><p>Versione '+esc(p.revision)+'</p>'+ `${admin&&p.full?'<div class="cp-toolbar">'+btn('exportProject','Esporta progetto corrente')+ (v.status==='preparation'||v.progressionEnabled===true&&!v.finale?editorLink+btn('reviseProject','Pubblica nuova revisione','','cp-primary'):'')+'</div>':''}`+'</section>':'')+'</div></div>';
 return heading;
}
// Private Worker room adapter. Only declared engine operations cross the
// sandbox boundary. No auto-replay of writes; sync reconciles uncertain state.
function narrativeRoomSession({request,scope,initial,alive,visibility=()=>document.visibilityState,interval=12000}){
 let current=initial,closed=false,pending=false,timer=null,notify=()=>{},fail=()=>{},listened=false,connected=true;
 const final=()=>!!current.state.match?.finish?.host&&!!current.state.match?.finish?.guest;
 const snapshot=()=>({...current.state,connected:connected&&!closed&&alive(),pending,offset:current.offset??0});
 function emit(){if(!closed)notify(snapshot())}
 function accept(v){if(v?.roomId!==scope.roomId||!Number.isSafeInteger(v.revision)||v.revision<current.revision||!record(v.state)||v.state.role!==initial.state.role)throw Error('Stanza non verificata.');current={...v,offset:v.serverTime-Date.now()};connected=true;emit()}
 function schedule(){clearTimeout(timer);if(!closed&&!final()&&alive())timer=setTimeout(()=>{if(visibility()==='hidden'){schedule();return}sync()},interval)}
 async function sync(){if(closed||!alive())return;if(pending){schedule();return}pending=true;emit();try{accept(await request({action:'roomSync',...scope}))}catch(e){connected=false;emit();fail(e)}finally{pending=false;emit();schedule()}}
 async function command(name,args){
  if(closed||pending||!connected||!alive())throw Error('Connessione non pronta.');
  clearTimeout(timer);pending=true;emit();
  try{const r=await request({action:'roomCommand',...scope,roomRevision:current.revision,command:name,args});accept(r);return r.roll}
  catch(e){connected=false;throw e}finally{pending=false;emit();if(!connected&&!closed)timer=setTimeout(sync,1000);else schedule()}
 }
 const session={temporary:true,official:true,code:'friendly',snapshot,subscribe(fn,err){if(listened||closed)throw Error('Sessione non disponibile.');listened=true;notify=fn;fail=err;emit();sync()},
  reconnect:()=>{if(!pending&&!closed)sync()},leave:async()=>{closed=true;clearTimeout(timer)},close:()=>{throw Error('Chiusura non consentita.')},markApplied:()=>{throw Error('Registrazione ufficiale.')},
  async verifiedResult(){
   if(closed||pending||!connected||!final()||!alive())throw Error('Risultato non disponibile.');
   pending=true;emit();
   try{
    const {id,number,matchId}=scope,d=await request({action:'readBattle',id,number,matchId});
    if(d.binding?.matchId!==scope.roomId)throw Error('Collegamento non valido.');
    const r=await request({action:'confirmBattleOnline',id,number,matchId,revision:d.revision}),m=current.state.match,host=current.state.role==='host',score=host?[m.hostScore.points,m.guestScore.points]:[m.guestScore.points,m.hostScore.points];
    const side=host?d.binding.hostSide:d.binding.hostSide==='good'?'evil':'good',other=side==='good'?'evil':'good';
    if(r.binding?.matchId!==scope.roomId||r.result?.[side+'Points']!==score[0]||r.result?.[other+'Points']!==score[1])throw Error('Risultato non verificato.');
    return {id:'friendly-'+scope.roomId,temporary:true,score,duration:m.clock.acc+(m.clock.start?m.clock.stop-m.clock.start:0)};
   }finally{pending=false;emit()}
  }
 };
 for(const name of ['startSetup','selectAdvantage','selectScenario','confirmSetup','resetSetup','startMatch','clockAction','scoreCriterion','rollDice','confirmFinish','cancelFinish'])session[name]=(...args)=>command(name,args);
 session.scoreAction=()=>{throw Error('Usa i criteri dello scenario concordato.')};
 return Object.freeze(session);
}
function create({host,request,uid,alive,onBack,dataVersion=1,start='list',onOffline=null,embedded=false,startId='',onNavigation=null}){
 let disposed=false,busy=false,detailVisible=false,wasHidden=false,foregroundPending=false,current=null,offset=null,rows=[],createId=null,createPayload=null,importDraft=null,foundation=null,reviewed=null,ownCopy=null,creationProject=null,mountedRoom=null,archivedSelection=[],section='overview';
 const check=()=>{if(disposed||!alive()||!host.isConnected)throw Error('Vista non più disponibile.');};
 const call=async data=>{check();const result=await request(data);check();return result};
 const paint=(html,model=null)=>{check();detailVisible=!!model?.verified;if(onNavigation)onNavigation(model,section,current?detail(current).title:'');const localNav=model&&!onNavigation?'<nav class="cp-narrative-nav" aria-label="Navigazione campagna">'+model.entries.map(e=>'<button type="button" class="cp-plaque" data-narrative-action="'+(e.id==='home'?'list':'section')+'" data-id="'+e.id+'" aria-label="'+esc(e.id==='home'&&!embedded?'Torna alle narrative':e.aria)+'" '+(e.id===section?'aria-current="page"':'')+'><img src="assets/images/campaign/'+e.art+'.jpg" alt="" width="374" height="350"><span>'+esc(e.label)+'</span></button>').join('')+'</nav>':'';
 host.innerHTML=localNav+(model&&(onNavigation||embedded)?'':'<div class="cp-toolbar">'+btn('back','Torna alle campagne')+'</div>')+html;host.querySelector('h2')?.setAttribute('tabindex','-1');if(localNav){const nav=host.querySelector('nav'),tab=nav.querySelector('[aria-current=page]');if(tab){const a=tab.getBoundingClientRect(),b=nav.getBoundingClientRect();if(a.left<b.left)nav.scrollLeft+=a.left-b.left;else if(a.right>b.right)nav.scrollLeft+=a.right-b.right;}}};
 const displayError=e=>{if(disposed||!alive()||!host.isConnected)return;const p=host.querySelector('[role=alert]')||document.createElement('p');p.setAttribute('role','alert');p.textContent=e.message||'Operazione non disponibile.';if(!p.isConnected)host.prepend(p)};
 async function run(fn){if(busy||disposed)return;busy=true;host.setAttribute('aria-busy','true');try{await fn()}catch(e){displayError(e)}finally{busy=false;host.removeAttribute('aria-busy');refreshForeground()}}
 function home(){section='overview';current=null;importDraft=null;foundation=null;reviewed=null;ownCopy=null;
 const card=r=>`<article class="cp-card cp-home-card"><div class="cp-card-body"><span class="cp-state">${r.status==='active'?'Attiva':r.status==='completed'?'Conclusa':'Preparazione'}</span><h3>${esc(r.title)}</h3><p>Narrativa · ${esc(role(r))}</p>${btn('read','Apri campagna',r.id,'cp-primary')}</div></article>`;
 const active=rows.filter(r=>r.status==='active'),prep=rows.filter(r=>r.status==='preparation'),completed=rows.filter(r=>r.status==='completed');
 paint('<h2>Campagne narrative</h2><p>Campagne online e prenotazioni narrative.</p><div class="cp-toolbar">'+btn('join','Entra con invito')+btn('list','Ricarica')+'</div>'+(active.length?'<div class="cp-home-list">'+active.map(card).join('')+'</div><details class="cp-admin-panel"><summary>In preparazione ('+prep.length+')</summary><div class="cp-home-list">'+prep.map(card).join('')+'</div></details>':'<div class="cp-home-list">'+(prep.map(card).join('')||(completed.length?'':'<p>Nessuna campagna in questa pagina.</p>'))+'</div>')+(completed.length?'<details class="cp-admin-panel"><summary>Concluse ('+completed.length+')</summary><div class="cp-home-list">'+completed.map(card).join('')+'</div></details>':'')+(offset!==null?btn('more','Carica altre campagne'):''));
 }
 async function list(more=false){if(embedded){dispose();return onBack()}if(!more){current=null;rows=[];offset=null;paint('<h2>Campagne narrative</h2><p>Verifica campagne…</p>'+btn('list','Riprova'))}const page=await call({action:'list',offset:more?offset:0});if(!Array.isArray(page.items)||page.items.some(r=>!validId(r.id)||r.mode!=='narrative'||!['preparation','active','completed'].includes(r.status))||!(page.next===null||Number.isSafeInteger(page.next)&&page.next>(more?offset:0)))throw Error('Elenco non verificato.');rows=more?[...rows,...page.items.filter(r=>!rows.some(x=>x.id===r.id))]:page.items;offset=page.next;home()}
 function show(v){detail(v);const model=Nav.narrative(v,uid);if(!model.verified)throw Error('Ruolo narrativo non verificato.');section=Nav.resolve(model,section);archivedSelection=[];importDraft=null;foundation=null;reviewed=null;ownCopy=null;current=v;paint(renderDetail(v,uid,embedded,section),model);}
 function navigate(id){return run(async()=>{if(mountedRoom)throw Error('Chiudi la battaglia prima di cambiare sezione.');const v=requireCurrent();section=Nav.resolve(Nav.narrative(v,uid),id);show(v);host.querySelector('h2')?.focus({preventScroll:true});});}
 // The narrative API has no push subscription. Revalidate once on returning
 // to an already open section; never poll or interrupt an editor, form or battle.
 function refreshForeground(){
  if(!foregroundPending||busy||disposed)return;
  foregroundPending=false;
  if(detailVisible&&current&&!mountedRoom&&alive()&&document.visibilityState==='visible')void run(()=>read(current.id));
 }
 function visibilityChanged(){
  if(document.visibilityState==='hidden'){wasHidden=true;return;}
  if(document.visibilityState==='visible'&&wasHidden){wasHidden=false;foregroundPending=true;refreshForeground();}
 }
 async function read(id){if(!validId(id))throw Error('Campagna non valida.');current=null;importDraft=null;foundation=null;reviewed=null;ownCopy=null;paint('<h2>Verifica campagna…</h2>'+btn('read','Ricarica campagna',id)+btn('list',embedded?'Torna alle campagne':'Torna alle narrative'));show(await call({action:'read',id}))}
 function newForm(){section='overview';current=null;importDraft=null;foundation=null;reviewed=null;ownCopy=null;creationProject=null;
  let resume=false;try{resume=!!JSON.parse(localStorage.getItem('bc.narrative.drafts.v1.account.'+encodeURIComponent(uid)))?.drafts?.length}catch{}
  paint('<h2>Crea campagna narrativa</h2><p>Progetta il percorso prima di creare la campagna online.</p><div class="cp-toolbar">'+btn('editorNew','Crea da zero','','cp-primary')+(resume?btn('editorResume','Riprendi bozza locale'):'<button type="button" disabled>Riprendi bozza locale</button>')+btn('editorImport','Importa progetto JSON')+'</div><p>Le bozze rimangono sul dispositivo, separate per account. Le bozze del precedente editor autonomo restano disponibili da '+editorLink+' e possono essere importate come modelli.</p>');
 }
 function openEditor(mode){
  if(createId)throw Error('Creazione precedente non verificata. Controlla l’elenco prima di riprovare.');
  creationProject=null;
  paint('<h2>Progetta campagna narrativa</h2>'+btn('new','Torna alla scelta')+'<iframe data-story-editor title="Editor grafico narrativo" style="display:block;width:100%;height:78vh;min-height:480px;border:1px solid #8e7448;border-radius:8px"></iframe>');
  const frame=host.querySelector('[data-story-editor]');
  frame.dataset.account=uid;frame.dataset.narrativeEditor=mode;
  frame.narrativeContinue=project=>{
   check();if(busy||!host.contains(frame)||createId)throw Error('Editor non più disponibile.');
   // Revalidate the exact serialized payload and preserve the existing online limits.
   creationProject=parseProject(JSON.stringify(project));
   settingsForm();
  };
  frame.src='narrative-editor.html';
 }
 function settingsForm(){
  if(!creationProject)throw Error('Progetto non verificato.');
  paint('<h2>Impostazioni campagna narrativa</h2><p><strong>'+esc(creationProject.title)+'</strong> · '+creationProject.nodes.length+' nodi validati</p>'+btn('editorResume','Torna all’editor')+'<form data-narrative-form="create"><label>Giocatori (massimo 20)<input type="number" name="limit" min="1" max="20" value="20" required></label><label>Origine compagnie<select name="companies"><option value="both">Nuove o importate</option><option value="new">Solo nuove</option><option value="existing">Solo importate</option></select></label><label><input type="checkbox" name="founderPlayer" checked> Partecipo come giocatore</label><label><input type="checkbox" name="spectators"> Ammetti osservatori</label><label><input type="checkbox" name="lateJoin"> Consenti ingressi successivi</label><label><input type="checkbox" name="companyApproval" checked> Richiedi approvazione anche alle compagnie nuove</label><p>Le compagnie importate tramite JSON richiedono sempre approvazione amministrativa distinta.</p><label><input type="checkbox" name="replacementAllowed"> Consenti sostituzione</label><label><input type="checkbox" name="confirm" required> Confermo la creazione online in stato di preparazione.</label><button class="cp-primary">Crea campagna</button></form>');
 }
 function joinForm(){current=null;importDraft=null;foundation=null;reviewed=null;ownCopy=null;paint('<h2>Entra con invito narrativo</h2><form data-narrative-form="join"><label>Codice invito<input name="code" required autocomplete="off" spellcheck="false" maxlength="65"></label><button class="cp-primary">Entra</button></form>');}
 const backDetail=()=>btn('read','Torna alla campagna',current.id);
 const requireCurrent=()=>{if(!current)throw Error('Campagna non disponibile.');return current};
 async function mutate(action,extra={}){
  const {id,revision}=requireCurrent();current=null;importDraft=null;foundation=null;reviewed=null;ownCopy=null;
  paint('<h2>Verifica operazione…</h2>'+btn('read','Ricarica campagna',id)+btn('list','Torna alle narrative'));
  const result=await call({action,id,revision,...extra});
  if(action==='leave'&&extra.target===uid){if(result.left!==true||result.id!==id)throw Error('Ritiro non verificato.');return list()}
  if(['stageNew','stageExisting'].includes(action)){
   if(!validId(result.snapshotId)||!['pending','approved'].includes(result.status)||(action==='stageExisting'&&result.status!=='pending'))throw Error('Iscrizione non verificata. Ricarica.');
   return read(id);
  }
  if(result.id!==id)throw Error('Campagna non verificata.');show(result);
 }
 async function newCompany(){
  const v=requireCurrent();if(!allowedOrigins(v).includes('new'))throw Error('Fondazione non disponibile.');
  const result=await call({action:'foundationCatalog'}),rows=result.factions;
  if(!Array.isArray(rows)||!rows.length||rows.length>100||rows.some(x=>!record(x)||typeof x.id!=='string'||!['good','evil'].includes(x.side)))throw Error('Catalogo non disponibile.');
  const choices=rows.filter(x=>!v.enrollment.side||x.side===v.enrollment.side);foundation={id:v.id,revision:v.revision,rows:choices};
  paint('<h2>Fonda compagnia</h2>'+backDetail()+'<form data-narrative-form="foundationFaction"><label>Fazione<select name="faction" required>'+choices.map(x=>'<option value="'+esc(x.id)+'">'+esc(factionLabel(x.id)+' · '+sideLabel(x.side))+'</option>').join('')+'</select></label><button class="cp-primary">Scegli eroi</button></form>');
 }
 async function chooseFoundation(faction){
  const v=requireCurrent(),draft=foundation;if(!draft||draft.id!==v.id||draft.revision!==v.revision||!draft.rows.some(x=>x.id===faction))throw Error('Fazione non disponibile.');
  const result=await call({action:'foundationOptions',faction});
  if(!Array.isArray(result.troops)||!Array.isArray(result.paths)||result.troops.length>200||result.paths.length>40||result.troops.filter(x=>x.eligible===true).length<3)throw Error('Fondazione non disponibile.');
  const troops=result.troops.filter(x=>x.eligible===true),paths=result.paths;foundation={...draft,faction,troops,paths};
  const opts=troops.map(t=>'<option value="'+esc(t.index)+'">'+esc(t.model)+' · '+esc(t.index+1)+'</option>');
  paint('<h2>Fonda compagnia · '+esc(factionLabel(faction))+'</h2>'+backDetail()+'<form data-narrative-form="stageNew"><label>Nome compagnia<input name="name" required maxlength="60"></label>'+['Leader','Sergente I','Sergente II'].map((role,i)=>`<fieldset><legend>${role}</legend><label>Modello<select name="index${i}" required>${opts.map((o,j)=>j===i?o.replace('<option ','<option selected '):o).join('')}</select></label><label>Nome (facoltativo)<input name="name${i}" maxlength="60"></label><label>Path<select name="path${i}" required>${paths.map(p=>'<option value="'+esc(p)+'">'+esc(p)+'</option>').join('')}</select></label></fieldset>`).join('')+'<p>'+ (v.enrollment.newRequiresReview?'La compagnia sarà sottoposta a convalida indipendente.':'La fondazione iniziale sarà verificata dal server.')+'</p><label><input type="checkbox" name="confirm" required> Confermo la fondazione della copia indipendente.</label><button class="cp-primary">Fonda e iscrivi</button></form>');
 }
 function importCompany(){const v=requireCurrent();if(!allowedOrigins(v).includes('existing'))throw Error('Importazione non disponibile.');importDraft=null;paint('<h2>Importa compagnia da JSON</h2>'+backDetail()+'<p>Seleziona un file portabile di una sola compagnia. La copia sarà indipendente e richiederà sempre la convalida di un altro amministratore o del fondatore. Il server convalida e separa lo storico precedente; le fotografie e i dati privati non fanno parte della copia.</p><form data-narrative-form="previewImport"><label>File compagnia<input type="file" name="file" accept=".json,application/json" required></label><button class="cp-primary">Mostra anteprima</button></form>');}
 async function inspect(snapshotId){
  const v=requireCurrent(),p=[...(v.ownProposal?[v.ownProposal]:[]),...visibleProposals(v)].find(x=>x.snapshotId===snapshotId);if(!p)throw Error('Proposta non disponibile.');
  reviewed=null;paint('<h2>Verifica proposta…</h2>'+backDetail());const result=await call({action:'pendingRoster',id:v.id,snapshotId});
  if(result.snapshotId!==snapshotId||result.origin!==p.origin||result.roster?.data?.bc!==p.faction)throw Error('Proposta non verificata.');
  reviewed={id:v.id,revision:v.revision,snapshotId};
  paint('<h2>Compagnia proposta</h2>'+backDetail()+'<p>'+esc(originLabel(p.origin))+' · '+esc(sideLabel(p.side))+' · Revisione copia '+esc(p.revision)+'</p>'+rosterHTML(result.roster)+(canReview(v,p,uid)?'<form data-narrative-form="review"><label for="narrative-review-decision">Decisione</label><select id="narrative-review-decision" name="decision"><option value="approved">Ammetti compagnia</option><option value="rejected">Rifiuta compagnia</option></select><label>Motivazione (obbligatoria per il rifiuto)<textarea name="reason" maxlength="240"></textarea></label><label><input name="confirm" type="checkbox" required> Ho verificato la copia e confermo la decisione.</label><button class="cp-primary">Conferma decisione</button></form>':'<p>Non puoi convalidare questa proposta.</p>'));
 }
 function confirmation(a,target=''){
  const v=requireCurrent(),m=(v.members||[]).find(x=>x.uid===target&&x.state==='active');
  const admin=v.role==='admin',owner=v.isOwner,offer=v.ownershipOffer;
  const checks={grantAdmin:owner&&m&&m.uid!==uid&&!m.admin&&m.kind!=='observer',revokeAdmin:owner&&m&&m.uid!==uid&&m.admin,expel:admin&&m&&m.uid!==uid&&m.uid!==v.ownerUid&&(!m.admin||owner),closedMember:admin&&m&&m.uid!==uid&&m.uid!==v.ownerUid,offerOwnership:owner&&m&&m.uid!==uid&&m.admin,revokeOwnership:owner&&offer&&offer.expires>Date.now(),acceptOwnership:admin&&!owner&&offer?.target===uid&&offer.expires>Date.now(),recoverOwnership:admin&&!owner,leave:!owner,withdraw:v.ownProposal?.snapshotId===target,revokeReview:owner&&(v.delegations||[]).some(x=>x.snapshotId===target)};
  if(!checks[a])throw Error('Operazione non disponibile.');
  const names={grantAdmin:'Nomina amministratore',revokeAdmin:'Revoca amministratore',expel:'Espulsione partecipante',closedMember:'Verifica account definitivamente chiuso',offerOwnership:'Proponi trasferimento della proprietà',revokeOwnership:'Revoca trasferimento',acceptOwnership:'Accetta proprietà',recoverOwnership:'Recupera proprietà',leave:'Ritiro dalla campagna',withdraw:'Ritira proposta',revokeReview:'Revoca delega'};
  const reason=['expel','offerOwnership','recoverOwnership','leave'].includes(a),required=reason&&a!=='leave';
  const note={expel:'L’accesso verrà revocato; lo storico resta conservato.',leave:'L’accesso verrà revocato; lo storico resta conservato.',closedMember:'Non viene cancellato alcun account: il server verifica la chiusura definitiva già avvenuta.',recoverOwnership:'Consentito solo se il server verifica la chiusura definitiva del fondatore.',offerOwnership:'Il destinatario deve accettare entro 24 ore; qualsiasi modifica intermedia invalida l’offerta.',acceptOwnership:'Diventerai il nuovo fondatore.'};
  paint('<h2>'+esc(names[a])+'</h2>'+backDetail()+(m?'<p>'+esc(memberLabel(v,m.uid))+'</p>':'')+(note[a]?'<p>'+esc(note[a])+'</p>':'')+'<form data-narrative-form="confirmAdmin" data-action="'+esc(a)+'" data-id="'+esc(target)+'">'+(reason?'<label>Motivazione<textarea name="reason" maxlength="240" '+(required?'required':'')+'></textarea></label>':'')+'<label><input name="confirm" type="checkbox" required> Confermo l’operazione.</label><button class="cp-primary">Conferma</button></form>');
 }

 async function form(f){const e=f.elements,action=f.dataset.narrativeForm;
  if(['excludeFixture','assignFixture','rescheduleFixture','replaceFixture','openExtraFixture','decideNarrativeNode'].includes(action)){
   const v=requireCurrent();if(v.role!=='admin'||v.resolutionEnabled!==true||!e.confirm.checked)throw Error('Operazione non consentita.');
   const reason=e.reason?.value.trim();if(action!=='openExtraFixture'&&!reason)throw Error('Motivazione obbligatoria.');
   if(action==='openExtraFixture')return mutate(action);
   if(action==='decideNarrativeNode')return mutate(action,{reason,outcome:e.outcome.value});
   const number=Number(f.dataset.id),slot=v.slots.find(x=>x.number===number);if(!slot)throw Error('Incontro non disponibile.');
   const matchId=slot.id??null;
   if(action==='rescheduleFixture'||action==='replaceFixture')return mutate('replanFixture',{number,matchId,kind:action==='rescheduleFixture'?'reschedule':'replace',reason});
   const assign=action==='assignFixture';return mutate('resolveFixture',{number,matchId,kind:assign?'administrative':'excluded',reason,goodPoints:assign?Number(e.goodPoints.value):null,evilPoints:assign?Number(e.evilPoints.value):null});
  }
  if(action==='activate'){
   const v=requireCurrent();if(v.status!=='preparation'||v.role!=='admin'||!v.activeEnabled||!e.confirm.checked)throw Error('Avvio non consentito.');await mutate('activate');
  }else if(action==='proposeFixture'){
   const v=requireCurrent(),number=Number(f.dataset.id),slot=v.slots.find(x=>x.number===number);
   if(v.status!=='active'||slot?.status!=='open'||!v.canPropose||!e.confirm.checked)throw Error('Proposta non disponibile.');
   const pair=e.pair?.value!==''?v.pairOptions[Number(e.pair?.value)]:null,choice=v.pairing==='random'?{}:pair?{goodUid:pair.good.uid,evilUid:pair.evil.uid}:null;
   if(!choice)throw Error('Seleziona un abbinamento.');
   if(e.scenario&&e.scenario.value==='')throw Error('Seleziona uno scenario.');const selection=e.scenario?.value||'default',scenario=selection==='default'?{mode:'default'}:{mode:'standard',index:Number(selection)};
   await mutate('proposeFixture',{number,choice,scenario});
  }else if(action==='consentFixture'||action==='cancelFixture'){
   const v=requireCurrent(),slot=v.slots.find(x=>x.id===f.dataset.id),side=slot&&slotSide(slot,uid);
   if(!slot||!e.confirm.checked||action==='consentFixture'&&(!side||slot.status!=='proposed'||slot.accept[side]!==null)||action==='cancelFixture'&&(slot.status==='reserved'?(!side||slot.cancel[side]!==null):(!side&&v.role!=='admin')))throw Error('Operazione non disponibile.');
   const extra={number:slot.number,matchId:slot.id};if(action==='cancelFixture')extra.reason=e.reason.value.trim();await mutate(action,extra);
  }else if(action==='create'){
   if(!creationProject||!e.confirm.checked)throw Error('Conferma la creazione del progetto validato.');
   const project=parseProject(JSON.stringify(creationProject)),settings={limit:Number(e.limit.value),companies:e.companies.value};
   for(const k of ['founderPlayer','spectators','lateJoin','companyApproval','replacementAllowed'])settings[k]=e[k].checked;
   const payload=JSON.stringify({project,settings});if(createPayload&&payload!==createPayload)throw Error('Creazione precedente non verificata. Torna all’elenco per controllare prima di creare un nuovo progetto.');
   if(!createId){createId=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');createPayload=payload;}
   show(await call({action:'create',requestId:createId,settings,project}));createId=null;createPayload=null;
  }else if(action==='closeJourney'){const v=requireCurrent();if(!v.progressionEnabled||!v.finale||v.conclusion||v.role!=='admin'||v.pendingCount!==0||!e.confirm.checked||!e.reason.value.trim())throw Error('Conclusione non disponibile.');await mutate('closeJourney',{reason:e.reason.value.trim()});
  }else if(action==='reviseProject'){
   const v=requireCurrent();if(v.role!=='admin'||v.view.visibility!=='full'||!e.confirm.checked)throw Error('Revisione non consentita.');
   const f=e.file.files[0];if(!f||f.size>MAX)throw Error('Seleziona un modello JSON valido.');
   const project=parseProject(await f.text(),v.view.project.revision+1,v.view.project.revision);check();
   await mutate('revise',{project});
  }else if(action==='join'){
   const code=e.code.value.trim();if(!CODE.test(code))throw Error('Codice narrativo non valido.');show(await call({action:'join',code}));
  }else if(action==='foundationFaction'){
   await chooseFoundation(e.faction.value);
  }else if(action==='stageNew'){
   const v=requireCurrent(),d=foundation;if(!d||d.id!==v.id||d.revision!==v.revision||!allowedOrigins(v).includes('new')||!e.confirm.checked)throw Error('Fondazione non verificata.');
   const command=[0,1,2].map(i=>({index:Number(e['index'+i].value),path:e['path'+i].value,name:e['name'+i].value.trim()}));
   if(new Set(command.map(x=>x.index)).size!==3||command.some(x=>!d.troops.some(t=>t.index===x.index)||!d.paths.includes(x.path)))throw Error('Scegli tre modelli distinti e Path validi.');
   await mutate('stageNew',{name:e.name.value.trim(),faction:d.faction,command});
  }else if(action==='previewImport'){
   const v=requireCurrent(),file=e.file.files[0];if(!allowedOrigins(v).includes('existing')||!file||file.size>256*1024)throw Error('Seleziona un JSON portabile entro 256 KiB.');
   const {file:raw,army}=parseCompany(await file.text());check();importDraft={id:v.id,revision:v.revision,file:raw};
   paint('<h2>Anteprima compagnia importata</h2>'+backDetail()+rosterHTML(army)+'<p>La verifica definitiva avviene sul server. L’origine delle progressioni deve essere controllata da un amministratore distinto.</p><form data-narrative-form="stageExisting"><label><input name="confirm" type="checkbox" required> Confermo l’invio in convalida.</label><button class="cp-primary">Invia in convalida</button></form>');
  }else if(action==='stageExisting'){
   const v=requireCurrent(),d=importDraft;if(!e.confirm.checked||!d||d.id!==v.id||d.revision!==v.revision||!allowedOrigins(v).includes('existing'))throw Error('Importazione non verificata.');await mutate('stageExisting',{file:d.file});
  }else if(action==='review'){
   const v=requireCurrent(),r=reviewed,p=visibleProposals(v).find(x=>x.snapshotId===r?.snapshotId),reason=e.reason.value.trim(),decision=e.decision.value;
   if(!r||r.id!==v.id||r.revision!==v.revision||!canReview(v,p,uid)||!e.confirm.checked||!['approved','rejected'].includes(decision)||decision==='rejected'&&!reason)throw Error('Controlla la decisione e la motivazione.');await mutate('review',{snapshotId:r.snapshotId,decision,reason});
  }else if(action==='delegateReview'){
   const v=requireCurrent(),p=(v.proposals||[]).find(x=>x.snapshotId===f.dataset.id),target=e.target.value,m=(v.members||[]).find(x=>x.uid===target);
   if(!v.isOwner||!p||p.origin!=='new'||p.previous===null||!m||m.admin||m.state!=='active'||m.kind!=='player'||m.uid===p.uid||(v.delegations||[]).some(x=>x.snapshotId===p.snapshotId))throw Error('Delega non disponibile.');await mutate('delegateReview',{snapshotId:p.snapshotId,target});
  }else if(action==='revokeInvite'){
   const v=requireCurrent(),code=e.code.value.trim();if(v.role!=='admin'||!CODE.test(code)||!code.startsWith(v.id+'.'))throw Error('Codice non valido per la campagna.');await mutate('revokeInvite',{code});
  }else if(action==='confirmAdmin'){
   const v=requireCurrent(),a=f.dataset.action,target=f.dataset.id,reason=e.reason?.value.trim()||'';if(!e.confirm.checked)throw Error('Conferma l’operazione.');
   if(['expel','offerOwnership','recoverOwnership'].includes(a)&&!reason)throw Error('Motivazione obbligatoria.');
   if(['grantAdmin','revokeAdmin'].includes(a))await mutate('setAdmin',{target,enabled:a==='grantAdmin'});
   else if(a==='expel'||a==='leave')await mutate('leave',{target:a==='leave'?uid:target,reason});
   else if(a==='closedMember')await mutate(a,{target});
   else if(a==='offerOwnership')await mutate(a,{target,reason});
   else if(a==='recoverOwnership')await mutate(a,{reason});
   else if(['revokeOwnership','acceptOwnership'].includes(a))await mutate(a);
   else if(['withdraw','revokeReview'].includes(a))await mutate(a,{snapshotId:target});
   else throw Error('Operazione non disponibile.');
  }else if(action==='invite'){
   if(!current||current.role!=='admin')throw Error('Operazione non consentita.');const result=await call({action:'invite',id:current.id,revision:current.revision,kind:e.kind.value,maxUses:Number(e.uses.value),hours:Number(e.hours.value)});
   if(!CODE.test(result.code)||result.code.split('.')[0]!==current.id)throw Error('Invito non verificato.');show(result.view);const section=document.createElement('section'),label=document.createElement('label'),input=document.createElement('input');label.textContent='Codice invito (condividilo solo con il destinatario)';input.readOnly=true;input.value=result.code;label.append(input);section.append(label);host.prepend(section);input.focus();input.select();
   if(embedded&&globalThis.location?.origin==='https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site'){
    const url=narrativeInviteLink(result.code,globalThis.location.href),linkLabel=document.createElement('label'),link=document.createElement('input');linkLabel.textContent='Link invito';link.readOnly=true;link.value=url;linkLabel.append(link);section.append(linkLabel);
    if(globalThis.BCCampaignQR?.draw){const canvas=document.createElement('canvas');canvas.setAttribute('aria-label','QR invito');canvas.style.maxWidth='100%';section.append(canvas);try{await globalThis.BCCampaignQR.draw(canvas,url)}catch{canvas.remove();}}
   }
  }
 }
 function battleSlot(id){const v=requireCurrent(),p=v.progressionEnabled===true?(v.ownPending?.find(s=>s.reservationId===id)||archivedSelection.find(s=>s.reservationId===id)):null,slot=v.slots?.find(s=>s.id===id)|| (p?{number:p.number,id:p.reservationId,[p.side]:uid,status:'postbattle'}:null);if(!v.offlineBattleEnabled||!slot||!slotSide(slot,uid))throw Error('Battaglia non disponibile.');return {v,slot,args:{id:v.id,number:slot.number,matchId:slot.id,...(v.progressionEnabled===true?{nodeId:p?.nodeId||v.nodeId}:{})}}}
 function battlePackage(b,v,slot,own,opponent){
  const k=slotSide(slot,uid),h=b.hostSide,z=h==='good'?'evil':'good',ref=b[k];
  if(b.source!=='offline'||b.matchId!==slot.id||b.reservationId!==slot.id||b.campaignId!==v.id||b.number!==slot.number||ref.uid!==uid)throw Error('Collegamento non valido.');
  const summary=army=>{
   // Reuse the app's normal rating functions without switching S or writing the personal roster.
   const d=army.data,rating=d.h.reduce((n,u)=>n+window.hero(u,d).c.rating,0)+d.t.reduce((n,u)=>n+window.troop(u,d).c.rating,0)+(d.wand&&!d.ex?.w?.miss?70:0);
   if(!Number.isSafeInteger(rating)||rating<0)throw Error('Valore compagnia non disponibile.');
   return {name:army.name,faction:d.bc,rating,hasWanderer:!!d.wand};
  };
  return {schema:1,mode:'narrative',number:slot.number,uid,campaignId:v.id,from:b[h].uid,to:b[z].uid,id:b.matchId,campaignName:detail(v).title.slice(0,80),
   scheduledAt:slot.reservedAt,hostRevision:b[h].revision,guestRevision:b[z].revision,rulesVersion:b.scenario.mode==='custom'?2:1,reservedAt:slot.reservedAt,
   own:summary(own),opponent:summary(opponent),copy:{temporary:true,sourceRevision:ref.revision,roster:own},
   ...(b.scenario.mode==='custom'?{customScenarioSlot:'s1',customScenarioPayload:JSON.stringify(b.scenario.definition)}:{scenarioIndex:b.scenario.index,scenarioName:window.BCScenarios.names()[b.scenario.index-1]})};
 }
 function localBattle(b,v,slot){
  const h=b.hostSide,z=h==='good'?'evil':'good',store=window.BCCampaignOffline.createStore(window.localStorage,uid);
  const pkg=store.get({uid,campaignId:v.id,from:b[h].uid,to:b[z].uid,id:b.matchId});
  if(pkg&&(pkg.mode!=='narrative'||pkg.number!==slot.number||pkg.copy.sourceRevision!==b[slotSide(slot,uid)].revision))throw Error('Copia locale non corrispondente.');
  return {store,pkg,draft:pkg?store.draft(pkg):null};
 }
 async function battleDetail(id){
  const {v,slot,args}=battleSlot(id),d=await call({action:'readBattle',...args}),b=d.binding,k=slotSide(slot,uid);
  if(b.source==='online'){
   if(!v.onlineBattleEnabled)throw Error('Battaglia online non disponibile.');
   paint('<h2>Battaglia '+slot.number+' · Online</h2>'+backDetail()+'<p>'+esc(d.result?'Risultato ufficiale: Bene '+d.result.goodPoints+' – Male '+d.result.evilPoints:'Battaglia condivisa')+'</p>'+
    (d.ownReceipt?'<p>Dopobattaglia registrato · Revisione '+esc(d.ownReceipt.revision)+'</p>'+btn('battleHistory','Consulta storico',id):btn('openBattleOnline','Apri battaglia online',id,'cp-primary'))+btn('battleDetail','Ricarica incontro',id));return;
  }
  const local=localBattle(b,v,slot);
  const row=local.draft?.db?.list?.[0]?.data?.campaignHistory?.[0],r=d.result;
  paint('<h2>Battaglia '+slot.number+' · Offline</h2>'+backDetail()+'<p>'+esc(r?'Risultato ufficiale: Bene '+r.goodPoints+' – Male '+r.evilPoints:'In attesa delle dichiarazioni dei due giocatori')+'</p>'+
   '<p>La tua dichiarazione: '+(d.confirmations[k]?'Registrata':'Assente')+' · Avversario: '+(d.confirmations[k==='good'?'evil':'good']?'Registrata':'Assente')+'</p>'+
   (d.ownReceipt?'<p>Dopobattaglia registrato · Revisione '+esc(d.ownReceipt.revision)+'</p>'+btn('battleHistory','Consulta storico',id):
    (local.pkg?'<p>Copia locale scaricata. '+(row?'Risultato locale '+esc(row.score.join(' – ')):'Battaglia non conclusa')+'</p>'+btn('openBattleOffline','Apri pacchetti offline',id,'cp-primary'):btn('prepareBattleOffline','Scarica copia offline',id,'cp-primary'))+
    (!r&&row?btn('declareBattleOffline','Conferma il mio risultato',id):'')+(!r&&d.confirmations[k]?btn('withdrawBattleOffline','Ritira dichiarazione',id):'')+
    (r&&row&&local.draft.progress?.ready?btn('commitBattleOffline','Registra dopobattaglia',id,'cp-primary'):'')+
    (r&&row&&!local.draft.progress?.ready?'<p>Completa ferite, avanzamenti e reclutamento prima di registrare.</p>':'')+
    (r&&!row?'<p>Serve la tua bozza locale della battaglia. Nessuna copia verrà sovrascritta.</p>':''))+btn('battleDetail','Ricarica incontro',id));
 }
 async function openBattleOnline(id){
  const {v,slot,args}=battleSlot(id);if(!v.onlineBattleEnabled)throw Error('Battaglia online non disponibile.');
  const d=await call({action:'openBattleRoom',...args}),b=d.binding,k=slotSide(slot,uid);
  if(b.source!=='online'||b.campaignId!==v.id||b.reservationId!==slot.id||b.number!==slot.number||b[k].uid!==uid||d.roomId!==b.matchId)throw Error('Collegamento non valido.');
  const scope={...args,roomId:b.matchId},key='bc.campaign.narrative.draft.v1/'+[uid,v.id,b.matchId].join('/');
  const session=narrativeRoomSession({request:call,scope,initial:d,alive:()=>!disposed&&alive()&&host.isConnected});
  // Only the explicit return button is active while the sandbox is mounted.
  host.innerHTML='<section class="cp-narrative-room"><div class="cp-game-toolbar"><strong>Battaglia narrativa online</strong>'+btn('closeBattleOnline','Torna all’incontro',id)+'</div><iframe title="Battaglia narrativa" class="cp-friendly-frame" sandbox="allow-scripts" hidden></iframe></section>';
  const frame=host.querySelector('iframe');
  try{mountedRoom=await window.BCCampaignFriendlyMount.mount(frame,{temporary:true,sourceRevision:b[k].revision,roster:d.own},session,key,{
    commit:async(post)=>{
     const fresh=await call({action:'readBattle',...args}),answer=await call({action:'commitBattleOnline',...args,revision:fresh.revision,post});
     if(answer.binding?.matchId!==b.matchId||!answer.ownReceipt)throw Error('Ricevuta non verificata.');
     return answer.ownReceipt;
    },onCommitted:async()=>{if(mountedRoom){await mountedRoom.dispose();mountedRoom=null}if(!disposed&&alive())await battleDetail(id)}
   });}catch(e){await session.leave();await battleDetail(id);throw e}
 }
 async function closeBattleOnline(id){
  if(mountedRoom){if(!await mountedRoom.flush())throw Error('Bozza non confermata: riprova prima di uscire.');await mountedRoom.dispose();mountedRoom=null;}
  return battleDetail(id);
 }
 async function battleAction(a,id){
  const {v,slot,args}=battleSlot(id);
  if(a==='startOfflineBattle'||a==='startOnlineBattle'){
   if(a==='startOnlineBattle'&&!v.onlineBattleEnabled)throw Error('Battaglia online non disponibile.');
   if(slot.status!=='reserved'||slot.cancel.good!==null||slot.cancel.evil!==null)throw Error('Prenotazione non disponibile.');
   if(!window.confirm('Confermi la modalità '+(a==='startOnlineBattle'?'online':'offline')+' per entrambi i giocatori?'))return;
   await call({action:a,...args,revision:v.revision});return read(v.id);
  }
  if(a==='battleHistory'){const h=await call({action:a,...args});paint('<h2>Storico battaglia</h2>'+backDetail()+'<p>'+esc(h.battle.scenario)+' · '+esc(h.battle.score.join(' – '))+'</p>'+h.events.map(x=>'<p>'+esc(x.detail)+'</p>').join(''));return}
  if(a==='openBattleOffline'){if(typeof onOffline!=='function')throw Error('Archivio offline non disponibile.');dispose();return onOffline()}
  if(a==='prepareBattleOffline'){
   const d=await call({action:a,...args}),pkg=battlePackage(d.binding,v,{...slot,reservedAt:slot.reservedAt??d.reservedAt},d.own,d.opponent);
   window.BCCampaignOffline.createStore(window.localStorage,uid).save(pkg);return battleDetail(id);
  }
  const d=await call({action:'readBattle',...args}),local=localBattle(d.binding,v,slot);
  if(a==='withdrawBattleOffline'){await call({action:a,...args,revision:d.revision});return battleDetail(id)}
  if(!local.draft?.db?.list?.[0]?.data?.campaignHistory?.length||a==='commitBattleOffline'&&!local.draft.progress?.ready)throw Error('Bozza non pronta.');
  if(!window.confirm(a==='declareBattleOffline'?'Confermi il risultato della battaglia?':'Registrare definitivamente il dopobattaglia nella tua compagnia?'))return;
  const post={id:d.binding.matchId,revision:local.pkg.copy.sourceRevision,text:JSON.stringify(local.draft.db.list[0].data)};
  await call({action:a,...args,revision:d.revision,post});return read(v.id);
 }
 async function action(a,id){
  if(a==='archivedBattles'){
   const v=requireCurrent();if(!v.progressionEnabled||!v.isPlayer||!v.chronicle?.some(c=>c.from===id))throw Error('Nodo storico non disponibile.');
   const result=await call({action:a,id:v.id,nodeId:id});
   if(result?.nodeId!==id||!Array.isArray(result.items)||result.items.length>45||result.items.some(p=>!record(p)||p.nodeId!==id||!validId(p.reservationId)||!validId(p.matchId)||!['good','evil'].includes(p.side)||!Number.isSafeInteger(p.number)||p.number<1||p.number>45))throw Error('Battaglie storiche non verificate.');
   archivedSelection=result.items;
   paint('<h2>Le mie battaglie · '+esc(detail(v).nodes.find(n=>n.id===id)?.title)+'</h2>'+backDetail()+(result.items.map(p=>'<article class="cp-member"><strong>Battaglia '+p.number+'</strong>'+btn('battleDetail','Battaglia e dopobattaglia',p.reservationId,'cp-primary')+'</article>').join('')||'<p>Nessuna battaglia ufficiale disputata in questo nodo.</p>'));return;
  }
  if(a==='closeJourney'){const v=requireCurrent();if(!v.progressionEnabled||!v.finale||v.conclusion||v.role!=='admin'||v.pendingCount!==0)throw Error('Conclusione non disponibile.');paint('<h2>Concludi campagna narrativa</h2>'+backDetail()+'<p>Il finale è stato raggiunto e tutti i dopobattaglia sono registrati.</p><form data-narrative-form="closeJourney"><label>Motivazione<textarea name="reason" maxlength="240" required></textarea></label><label><input name="confirm" type="checkbox" required> Confermo la conclusione.</label><button class="cp-primary">Concludi</button></form>');return;}
  if(a==='advanceJourney'){const v=requireCurrent();if(!v.progressionEnabled||v.resolution?.status!=='closed')throw Error('Percorso non disponibile.');await call({action:a,id:v.id,revision:v.revision});return read(v.id);}
  if(a==='battleDetail')return battleDetail(id);
  if(a==='openBattleOnline')return openBattleOnline(id);
  if(a==='closeBattleOnline')return closeBattleOnline(id);
  if(['startOnlineBattle','startOfflineBattle','prepareBattleOffline','openBattleOffline','declareBattleOffline','withdrawBattleOffline','commitBattleOffline','battleHistory'].includes(a))return battleAction(a,id);
  if(a==='section'){const v=requireCurrent();section=Nav.resolve(Nav.narrative(v,uid),id);show(v);host.querySelector('h2')?.focus({preventScroll:true});return;}if(a==='back'){dispose();return onBack()}if(a==='list')return list();if(a==='more'&&offset!==null)return list(true);if(a==='new'){if(createId)throw Error('Creazione precedente non verificata. Controlla l’elenco.');return newForm();}if(a==='editorNew')return openEditor('new');if(a==='editorResume')return openEditor('resume');if(a==='editorImport')return openEditor('import');if(a==='join')return joinForm();if(a==='read')return read(id);
  if(['excludeFixture','assignFixture','rescheduleFixture','replaceFixture','openExtraFixture','decideNarrativeNode'].includes(a)){
   const v=requireCurrent(),r=v.resolution,slot=v.slots?.find(x=>x.number===Number(id)),assign=a==='assignFixture',replan=['rescheduleFixture','replaceFixture'].includes(a),extra=a==='openExtraFixture',decide=a==='decideNarrativeNode';
   if(v.role!=='admin'||v.resolutionEnabled!==true||!r|| (extra?r.status!=='extra':decide?r.status!=='admin':!slot||!(replan?['proposed','reserved']:['open','proposed','reserved','playing']).includes(slot.status)||(replan||assign)&&!validId(slot.id)))throw Error('Operazione non disponibile.');
   const title=({excludeFixture:'Escludi incontro',assignFixture:'Assegna esito amministrativo',rescheduleFixture:'Riprogramma incontro',replaceFixture:'Sostituisci abbinamento',openExtraFixture:'Apri spareggio',decideNarrativeNode:'Decisione motivata sul nodo'})[a];
   const node=detail(v).nodes.find(n=>n.id===v.nodeId);
   paint('<h2>'+title+'</h2>'+backDetail()+'<p>'+ (extra?'Viene aperta una battaglia ufficiale aggiuntiva.':decide?'Seleziona il ramo del nodo senza creare un risultato di battaglia.':replan?'La prenotazione precedente viene archiviata e serviranno nuovi consensi.':'L’incontro sarà definito senza XP, ricompense o dopobattaglia. Le compagnie saranno liberate.')+'</p><form data-narrative-form="'+a+'" data-id="'+esc(id)+'">'+(decide?'<label>Esito<select name="outcome" required><option value="good">Bene</option><option value="evil">Male</option>'+(node?.next?.draw?'<option value="draw">Pareggio</option>':'')+'</select></label>':'')+(assign?'<label>Punti vittoria Bene<input name="goodPoints" type="number" min="0" max="999" required></label><label>Punti vittoria Male<input name="evilPoints" type="number" min="0" max="999" required></label>':'')+(extra?'':'<label>Motivazione<textarea name="reason" maxlength="240" required></textarea></label>')+'<label><input name="confirm" type="checkbox" required> Confermo l’operazione.</label><button class="cp-primary">Conferma</button></form>');return;
  }
  if(a==='activate'){
   const v=requireCurrent();if(v.status!=='preparation'||v.role!=='admin'||!v.activeEnabled)throw Error('Avvio non consentito.');
   paint('<h2>Avvia campagna narrativa</h2>'+backDetail()+'<p>Il progetto verrà congelato e saranno aperti gli incontri del primo nodo.</p><form data-narrative-form="activate"><label><input name="confirm" type="checkbox" required> Confermo l’avvio.</label><button class="cp-primary">Avvia</button></form>');return;
  }
  if(a==='proposeFixture'){
   const v=requireCurrent(),slot=v.slots?.find(x=>x.number===Number(id));if(v.status!=='active'||slot?.status!=='open'||!v.canPropose)throw Error('Proposta non disponibile.');
   const policy=v.scenarioPolicy,choose=policy.mode==='manual'||policy.allowFixtureOverride;
   paint('<h2>Proponi incontro '+slot.number+'</h2>'+backDetail()+'<form data-narrative-form="proposeFixture" data-id="'+slot.number+'">'+(v.pairing==='random'?'<p>Il server sorteggia una coppia idonea.</p>':'<label>Abbinamento Bene contro Male<select name="pair" required><option value="">Seleziona</option>'+v.pairOptions.map((p,i)=>'<option value="'+i+'">'+esc(factionLabel(p.good.faction)+' ('+(p.good.uid===uid?'Tu':memberLabel(v,p.good.uid))+') — '+factionLabel(p.evil.faction)+' ('+(p.evil.uid===uid?'Tu':memberLabel(v,p.evil.uid))+')')+'</option>').join('')+'</select></label>')+(choose?'<label>Scenario<select name="scenario" required>'+(policy.mode==='manual'?'<option value="">Seleziona</option>':'<option value="default">Come da nodo</option>')+Array.from({length:18},(_,i)=>'<option value="'+(i+1)+'">Scenario standard '+(i+1)+'</option>').join('')+'</select></label>':'<p>Scenario determinato dal nodo.</p>')+'<label><input name="confirm" type="checkbox" required> Confermo la proposta (non è ancora una prenotazione).</label><button class="cp-primary">Proponi</button></form>');return;
  }
  if(a==='consentFixture'||a==='cancelFixture'){
   const v=requireCurrent(),slot=v.slots?.find(x=>x.id===id),side=slot&&slotSide(slot,uid);if(!slot||a==='consentFixture'&&(!side||slot.status!=='proposed'||slot.accept[side]!==null)||a==='cancelFixture'&&(slot.status==='reserved'?(!side||slot.cancel[side]!==null):(!side&&v.role!=='admin')))throw Error('Operazione non disponibile.');
   paint('<h2>'+ (a==='consentFixture'?'Conferma incontro':'Annulla incontro')+'</h2>'+backDetail()+'<p>Battaglia '+slot.number+' · '+(a==='consentFixture'?'La prenotazione richiede la conferma di entrambi.':slot.status==='reserved'?'Entrambi devono confermare per liberare le compagnie.':'La proposta sarà rimossa.')+'</p><form data-narrative-form="'+a+'" data-id="'+esc(id)+'">'+(a==='cancelFixture'?'<label>Motivazione<textarea name="reason" maxlength="240" '+(!side?'required':'')+'></textarea></label>':'')+'<label><input name="confirm" type="checkbox" required> Confermo.</label><button class="cp-primary">Conferma</button></form>');return;
  }
  if(a==='mapNode'){const v=requireCurrent();if(!detail(v).nodes.some(n=>n.id===id))throw Error('Nodo non disponibile.');const node=[...host.querySelectorAll('[data-story-detail]')].find(x=>x.dataset.storyDetail===id);node?.scrollIntoView({block:'start'});node?.focus({preventScroll:true});return;}
  if(a==='exportProject'||a==='reviseProject'){const v=requireCurrent();if(v.role!=='admin'||v.view.visibility!=='full')throw Error('Operazione non consentita.');if(a==='exportProject')return downloadProject(N.normalize(v.view.project));if(v.status!=='preparation'&&(!v.progressionEnabled||v.finale))throw Error('Revisione non disponibile.');
   paint('<h2>Pubblica nuova revisione</h2>'+backDetail()+'<p>Esporta prima il progetto corrente, importalo nell’editor e modifica la bozza. Esporta nuovamente senza cambiare la versione di partenza. La revisione sarà verificata dal server. '+(v.status==='active'?'Solo i nodi futuri non raggiunti possono cambiare. I nodi raggiunti e le prenotazioni restano invariati.':'Questa operazione riguarda la campagna in preparazione.')+'</p>'+editorLink+'<form data-narrative-form="reviseProject"><label>Modello modificato<input type="file" name="file" accept=".json,application/json" required></label><label><input type="checkbox" name="confirm" required> '+(v.status==='active'?'Confermo la pubblicazione della nuova revisione.':'Confermo la sostituzione del progetto in preparazione.')+'</label><button class="cp-primary">Salva nuova revisione</button></form>');return;}
  if(a==='newCompany')return newCompany();if(a==='importCompany')return importCompany();if(a==='inspect')return inspect(id);
  if(['grantAdmin','revokeAdmin','expel','closedMember','offerOwnership','revokeOwnership','acceptOwnership','recoverOwnership','leave','withdraw','revokeReview'].includes(a))return confirmation(a,id);
  if(a==='own'&&current?.id===id&&current.isPlayer&&current.ownCompany){
   const v=current;ownCopy=null;paint('<h2>Verifica compagnia…</h2>'+backDetail());const result=await call({action:'ownRoster',id});
   if(result.revision!==v.ownCompany.revision||result.side!==v.ownCompany.side||result.roster?.data?.bc!==v.ownCompany.faction)throw Error('Copia aggiornata: ricarica.');ownCopy=result.roster;
   paint('<h2>La mia compagnia</h2>'+backDetail()+rosterHTML(ownCopy)+btn('exportOwn','Esporta compagnia JSON',id));return;
  }
  if(a==='exportOwn'&&current?.id===id&&ownCopy){const file=C.portable(C.snapshot(ownCopy),dataVersion),blob=new Blob([JSON.stringify(file,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=(String(ownCopy.name).replace(/[^\p{L}\p{N} _-]/gu,'_').slice(0,60)||'compagnia')+'.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 }
 const click=e=>{const b=e.target.closest('[data-narrative-action]');if(b&&host.contains(b)){e.preventDefault();run(()=>action(b.dataset.narrativeAction,b.dataset.id));}};
 const submit=e=>{if(e.target.matches('[data-narrative-form]')){e.preventDefault();run(()=>form(e.target));}};
 function dispose(){disposed=true;document.removeEventListener('visibilitychange',visibilityChanged);onNavigation?.(null,'overview','');if(mountedRoom){mountedRoom.dispose().catch(()=>{});mountedRoom=null;}host.removeEventListener('click',click);host.removeEventListener('submit',submit);host.replaceChildren();current=null;rows=[];offset=null;createId=null;createPayload=null;importDraft=null;foundation=null;reviewed=null;ownCopy=null;}
 host.addEventListener('click',click);host.addEventListener('submit',submit);document.addEventListener('visibilitychange',visibilityChanged);
 paint('<h2>Campagne narrative</h2><p role="status">Verifica campagne…</p>'+btn('list','Riprova'));
 if(start==='create')newForm();else if(start==='read')run(()=>read(startId));else if(start==='join')run(async()=>{paint('<h2>Verifica invito narrativo…</h2><p>Attendi la risposta. In caso di errore, torna alle campagne e verifica l’eventuale iscrizione prima di riprovare.</p>');if(!CODE.test(startId))throw Error('Codice narrativo non valido.');show(await call({action:'join',code:startId}));});else run(()=>list());return Object.freeze({dispose,navigate,refresh:()=>detailVisible&&current&&!mountedRoom?run(()=>read(current.id)):undefined});
}
return Object.freeze({narrativeInviteLink,narrativeRoomSession,create,parseProject,parseCompany,detail,renderDetail,rosterHTML,canReview,allowedOrigins,graphLayout,mapHTML});
});
