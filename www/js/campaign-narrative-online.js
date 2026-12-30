/* N3C3A. Online preparation only: independent from ordinary campaign state.
 * No credential, roster, invite, or project persisted by this controller. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./campaign-narrative.js'));else root.BCNarrativeOnline=factory(root.BCCampaignNarrative);})(typeof globalThis!=='undefined'?globalThis:this,function(N){
'use strict';
const ID=/^[a-f0-9]{32}$/,CODE=/^[a-f0-9]{32}\.[a-f0-9]{32}$/,MAX=320*1024;
const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const validId=v=>typeof v==='string'&&ID.test(v);
const btn=(a,t,id='',cls='')=>`<button type="button" class="${cls}" data-narrative-action="${a}" data-id="${esc(id)}">${esc(t)}</button>`;
const role=v=>v.isOwner?'Fondatore':({admin:'Amministratore',player:'Giocatore',observer:'Osservatore',organizer:'Organizzatore'})[v.role]||'Partecipante';
function parseProject(text,revision=1){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>MAX)throw Error('Modello oltre 320 KiB; rimuovi le immagini personali nell’editor ed esporta nuovamente.');
 let v=JSON.parse(text);
 if(v?.format==='bc-campaign-narrative-template'){
  if(v.version!==1||!Array.isArray(v.images)||v.images.length||Object.keys(v).length!==4)throw Error('Per ora sono ammesse solo immagini integrate.');
  v=v.project;
 }
 const p=N.normalize(v);if(p.nodes.some(n=>n.image.kind==='local'))throw Error('Sostituisci le immagini personali con immagini integrate prima di pubblicare.');
 return N.normalize({...p,revision});
}
function detail(v){
 if(!record(v)||!validId(v.id)||v.mode!=='narrative'||v.status!=='preparation'||!Number.isSafeInteger(v.revision)||v.revision<1||!record(v.view)||!['full','progressive'].includes(v.view.visibility)||!record(v.counts))throw Error('Campagna narrativa non verificata.');
 const full=v.view.visibility==='full';
 const project=full?N.normalize(v.view.project):null,nodes=full?project.nodes:v.view.nodes;
 if(!Array.isArray(nodes)||!nodes.length||nodes.length>64||!nodes.some(n=>n.id===v.view.current))throw Error('Percorso non verificato.');
 return {title:full?project.title:v.view.title,nodes,full,revision:full?project.revision:v.view.revision};
}
function renderDetail(v,uid){
 const p=detail(v),own=v.ownCompany,proposal=v.ownProposal,admin=v.role==='admin';
 const nodes=p.nodes.map(n=>`<article class="cp-member"><strong>${esc(n.title)}</strong><p>${n.type==='finale'?'Finale':'Incontro · '+esc(n.battles)+' battaglie'}</p><p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(n.intro)}</p>${p.full&&n.next?'<p>'+Object.entries(n.next).map(([out,to])=>esc(({good:'Bene',evil:'Male',draw:'Pareggio'})[out])+': '+esc(p.nodes.find(x=>x.id===to)?.title||'')).join(' · ')+'</p>':''}</article>`).join('');
 return `<h2>${esc(p.title)}</h2><p>In preparazione · ${esc(role(v))} · Revisione ${v.revision}</p><p>Giocatori: ${esc(v.counts.players)} · Bene: ${esc(v.counts.good)} · Male: ${esc(v.counts.evil)}</p><div class="cp-toolbar">${btn('list','Torna alle narrative')}${btn('read','Ricarica',v.id)}</div><section class="cp-admin-panel"><h3>La mia compagnia</h3>${v.isPlayer?(own?'<p>'+esc(own.faction)+' · '+esc(own.side==='good'?'Bene':'Male')+' · Approvata</p>'+btn('own','Consulta copia',v.id):'<p>Nessuna compagnia approvata.</p>')+(proposal?'<p>Proposta in attesa di approvazione indipendente.</p>':''):'<p>Ruolo non giocante.</p>'}</section><section class="cp-admin-panel"><h3>Progetto narrativo</h3><p>${p.full?'Albero completo':'Rivelazione progressiva'} · Versione ${esc(p.revision)}</p>${nodes}</section>${admin?`<section class="cp-admin-panel"><h3>Amministrazione</h3><p>${esc(v.members?.filter(m=>m.state==='active').length??0)} partecipanti attivi · ${esc(v.proposals?.length??0)} proposte in attesa</p><form data-narrative-form="invite"><label>Ruolo invito<select name="kind"><option value="player">Giocatore</option>${v.settings?.spectators?'<option value="observer">Osservatore</option>':''}</select></label><label>Utilizzi<input type="number" name="uses" min="1" max="20" value="1" required></label><label>Validità (ore)<input type="number" name="hours" min="1" max="720" value="24" required></label><button class="cp-primary">Genera invito</button></form></section>`:''}`;
}
function create({host,request,uid,alive,onBack}){
 let disposed=false,busy=false,current=null,offset=null,rows=[],createId=null,createPayload=null;
 const check=()=>{if(disposed||!alive()||!host.isConnected)throw Error('Vista non più disponibile.');};
 const call=async data=>{check();const result=await request(data);check();return result};
 const paint=html=>{check();host.innerHTML='<div class="cp-toolbar">'+btn('back','Torna alle campagne')+'</div>'+html;host.querySelector('h2')?.setAttribute('tabindex','-1');};
 const displayError=e=>{if(disposed||!alive()||!host.isConnected)return;const p=host.querySelector('[role=alert]')||document.createElement('p');p.setAttribute('role','alert');p.textContent=e.message||'Operazione non disponibile.';if(!p.isConnected)host.prepend(p)};
 async function run(fn){if(busy||disposed)return;busy=true;host.setAttribute('aria-busy','true');try{await fn()}catch(e){displayError(e)}finally{busy=false;host.removeAttribute('aria-busy')}}
 function home(){current=null;paint('<h2>Campagne narrative</h2><p>Preparazione online · Nessuna battaglia ufficiale ancora disponibile.</p><div class="cp-toolbar">'+btn('new','Crea da progetto','','cp-primary')+btn('join','Entra con invito')+btn('list','Ricarica')+'</div><div class="cp-home-list">'+(rows.map(r=>`<article class="cp-card cp-home-card"><div class="cp-card-body"><span class="cp-state">Preparazione</span><h3>${esc(r.title)}</h3><p>Narrativa · ${esc(role(r))}</p>${btn('read','Apri campagna',r.id,'cp-primary')}</div></article>`).join('')||'<p>Nessuna campagna in questa pagina.</p>')+'</div>'+(offset!==null?btn('more','Carica altre campagne'):'') );}
 async function list(more=false){if(!more){current=null;rows=[];offset=null;paint('<h2>Campagne narrative</h2><p>Verifica campagne…</p>'+btn('list','Riprova'))}const page=await call({action:'list',offset:more?offset:0});if(!Array.isArray(page.items)||page.items.some(r=>!validId(r.id)||r.mode!=='narrative'||r.status!=='preparation')||!(page.next===null||Number.isSafeInteger(page.next)&&page.next>(more?offset:0)))throw Error('Elenco non verificato.');rows=more?[...rows,...page.items.filter(r=>!rows.some(x=>x.id===r.id))]:page.items;offset=page.next;home()}
 function show(v){detail(v);current=v;paint(renderDetail(v,uid));}
 async function read(id){if(!validId(id))throw Error('Campagna non valida.');current=null;paint('<h2>Verifica campagna…</h2>'+btn('list','Torna alle narrative'));show(await call({action:'read',id}))}
 function newForm(){current=null;createId=null;createPayload=null;paint('<h2>Crea campagna narrativa</h2><p>Esporta un progetto dall’editor narrativo, poi seleziona il file. Non vengono caricati dati delle compagnie personali.</p><form data-narrative-form="create"><label>Progetto JSON<input type="file" name="file" accept=".json,application/json" required></label><label>Giocatori (massimo 20)<input type="number" name="limit" min="1" max="20" value="20" required></label><label>Origine compagnie<select name="companies"><option value="both">Nuove o importate</option><option value="new">Solo nuove</option><option value="existing">Solo importate</option></select></label><label><input type="checkbox" name="founderPlayer" checked> Partecipo come giocatore</label><label><input type="checkbox" name="spectators"> Ammetti osservatori</label><label><input type="checkbox" name="lateJoin"> Consenti ingressi successivi</label><label><input type="checkbox" name="companyApproval" checked> Richiedi approvazione anche alle compagnie nuove</label><p>Le compagnie importate tramite JSON richiedono sempre approvazione amministrativa distinta.</p><label><input type="checkbox" name="replacementAllowed"> Consenti sostituzione</label><button class="cp-primary">Crea campagna</button></form>');}
 function joinForm(){current=null;paint('<h2>Entra con invito narrativo</h2><form data-narrative-form="join"><label>Codice invito<input name="code" required autocomplete="off" spellcheck="false" maxlength="65"></label><button class="cp-primary">Entra</button></form>');}
 async function form(f){const e=f.elements,action=f.dataset.narrativeForm;
  if(action==='create'){
   const file=e.file.files[0];if(!file||file.size>MAX)throw Error('Seleziona un progetto JSON senza immagini personali, entro 320 KiB.');
   const project=parseProject(await file.text()),settings={limit:Number(e.limit.value),companies:e.companies.value};
   for(const k of ['founderPlayer','spectators','lateJoin','companyApproval','replacementAllowed'])settings[k]=e[k].checked;
   const payload=JSON.stringify({project,settings});if(createPayload&&payload!==createPayload)throw Error('Creazione precedente non verificata. Torna all’elenco per controllare prima di creare un nuovo progetto.');
   if(!createId){createId=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');createPayload=payload;}
   show(await call({action:'create',requestId:createId,settings,project}));createId=null;createPayload=null;
  }else if(action==='join'){
   const code=e.code.value.trim();if(!CODE.test(code))throw Error('Codice narrativo non valido.');show(await call({action:'join',code}));
  }else if(action==='invite'){
   if(!current||current.role!=='admin')throw Error('Operazione non consentita.');const result=await call({action:'invite',id:current.id,revision:current.revision,kind:e.kind.value,maxUses:Number(e.uses.value),hours:Number(e.hours.value)});
   if(!CODE.test(result.code)||result.code.split('.')[0]!==current.id)throw Error('Invito non verificato.');show(result.view);const section=document.createElement('section'),label=document.createElement('label'),input=document.createElement('input');label.textContent='Codice invito (condividilo solo con il destinatario)';input.readOnly=true;input.value=result.code;label.append(input);section.append(label);host.prepend(section);input.focus();input.select();
  }
 }
 async function action(a,id){if(a==='back'){dispose();return onBack()}if(a==='list')return list();if(a==='more'&&offset!==null)return list(true);if(a==='new')return newForm();if(a==='join')return joinForm();if(a==='read')return read(id);if(a==='own'&&current?.id===id&&current.isPlayer&&current.ownCompany){const result=await call({action:'ownRoster',id});const r=result.roster;if(!record(r)||!record(r.data))throw Error('Copia non disponibile.');paint('<h2>'+esc(r.name)+'</h2><p>'+esc(r.data.bc)+' · Oro '+esc(r.data.oro)+' · Influenza '+esc(r.data.infl)+'</p><h3>Eroi</h3>'+((r.data.h||[]).map(u=>'<p>'+esc(u.name||u.model)+' · '+esc(u.rank)+'</p>').join(''))+'<h3>Truppe</h3>'+((r.data.t||[]).map(u=>'<p>'+esc(u.name||u.model)+'</p>').join(''))+btn('read','Torna alla campagna',id));}}
 const click=e=>{const b=e.target.closest('[data-narrative-action]');if(b&&host.contains(b)){e.preventDefault();run(()=>action(b.dataset.narrativeAction,b.dataset.id));}};
 const submit=e=>{if(e.target.matches('[data-narrative-form]')){e.preventDefault();run(()=>form(e.target));}};
 function dispose(){disposed=true;host.removeEventListener('click',click);host.removeEventListener('submit',submit);host.replaceChildren();current=null;rows=[];offset=null;createId=null;createPayload=null;}
 host.addEventListener('click',click);host.addEventListener('submit',submit);
 paint('<h2>Campagne narrative</h2><p role="status">Verifica campagne…</p>'+btn('list','Riprova'));
 run(()=>list());return Object.freeze({dispose});
}
return Object.freeze({create,parseProject,detail,renderDetail});
});
