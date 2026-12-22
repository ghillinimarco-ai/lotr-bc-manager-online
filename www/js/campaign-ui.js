/* Step 24.3 preview only. Shared by the integrated PWA and isolated preview. */
(function(){
  'use strict';
  const D=window.BCCampaignDemo;
  if(!D)return;
  const enabled=()=>new URLSearchParams(location.search).get('campaign-preview')==='1';
  const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
  let box,body,store,step=0,draft,filter='current',view='list',actor=D.OWNER,selectedId='',inviteCode='',incoming='';
  const opts=(key,title,values)=>'<label>'+title+'<select name="'+key+'">'+values.map(([v,t])=>'<option value="'+v+'"'+(String(draft[key])===v?' selected':'')+'>'+t+'</option>').join('')+'</select></label>';
  const check=(key,title)=>'<label class="cp-check"><input type="checkbox" name="'+key+'"'+(draft[key]?' checked':'')+'> '+title+'</label>';
  const field=(k,title,max,area=false)=>'<label>'+title+(area?'<textarea name="'+k+'" maxlength="'+max+'">'+esc(draft[k])+'</textarea>':'<input name="'+k+'" maxlength="'+max+'" required value="'+esc(draft[k])+'">')+'</label>';
  const num=(k,title,max)=>'<label>'+title+'<input type="number" required name="'+k+'" min="1" max="'+max+'" value="'+draft[k]+'"></label>';
  const btn=(act,txt,cls='')=>'<button type="button" class="'+cls+'" data-cp="'+act+'">'+txt+'</button>';
  function show(html){body.innerHTML=html;body.scrollTop=0;body.querySelector('h2')?.focus();}
  function title(s){return '<h2 tabindex="-1">'+s+'</h2>';}
  function err(e){const p=body.querySelector('[role=alert]')||document.createElement('p');p.setAttribute('role','alert');p.textContent=e.message||String(e);if(!p.parentNode)body.prepend(p);}
  function list(){
    view='list';
    const all=store.list(),items=all.filter(c=>filter==='archive'?c.status==='archived':c.status!=='archived');
    const count=store.noticeList().filter(e=>!e.read).length,requests=store.myRequests();
    const verified=D.profiles.find(p=>p.id===actor)?.verified;
    show(title('Le mie campagne')+'<div class="cp-toolbar">'+(verified?btn('new','+ Crea campagna','cp-primary'):'')+btn('join','Entra con invito')+btn('inbox','Notifiche ('+count+')')+'</div><div class="cp-toolbar">'+btn('current','Campagne'+(filter==='current'?' ✓':''))+btn('archive','Archivio'+(filter==='archive'?' ✓':''))+'</div>'+(!verified?'<p>Per partecipare serve un account personale verificato.</p>':'')+'<div class="cp-grid">'+(items.length?items.map(c=>'<article class="cp-card"><div class="cp-cover cp-'+esc(c.settings.cover)+'"></div><div class="cp-card-body"><span class="cp-state">'+D.labels[c.status]+'</span><h3>'+esc(c.settings.name)+'</h3><p>'+(c.settings.mode==='free'?'Libera':'A turni')+' · '+D.playerCount(c)+'/'+c.settings.limit+' giocatori</p><p>'+D.role(c,actor)+' · Privata</p><button type="button" data-id="'+esc(c.id)+'" data-cp="detail">Apri campagna</button></div></article>').join(''):'<p class="cp-empty">'+(filter==='archive'?'Nessuna campagna archiviata.':'Non hai ancora campagne accessibili.')+'</p>')+'</div>'+(requests.length?'<h3>Le mie richieste</h3><ul>'+requests.map(r=>'<li>'+esc(r.name)+' — '+({pending:'In attesa',approved:'Approvata',rejected:'Rifiutata'}[r.state])+(r.reason?' · '+esc(r.reason):'')+'</li>').join('')+'</ul>':''));
  }
  function joinView(){
    view='join';show(btn('list','Torna alle campagne')+title('Entra in una campagna')+'<p>Usa un codice o un link generato in questa anteprima. Cambia profilo demo prima di accettare.</p><form id="cp-join"><label>Codice o link di invito<input name="code" value="'+esc(incoming)+'" required autocomplete="off"></label><p role="alert"></p><button class="cp-primary" type="submit">Accetta invito</button></form>');
  }
  function parseCode(raw){const str=String(raw).trim();if(/^CP-[a-f0-9]{32}$/i.test(str))return str;try{const u=new URL(str);const code=new URLSearchParams(u.hash.slice(1)).get('campaign-invite');if(code)return code;}catch{}throw Error('Codice o link di campagna non valido.');}
  function inviteLink(code){const u=new URL(location.href);u.searchParams.set('campaign-preview','1');u.hash='campaign-invite='+encodeURIComponent(code);return u.href}
  async function copyText(value){if(navigator.clipboard?.writeText){try{await navigator.clipboard.writeText(value);return true;}catch{}}return false;}
  function action(act,id,label,extra=''){return '<button type="button" data-cp="'+act+'" data-id="'+esc(id)+'" '+extra+'>'+label+'</button>'}
  const roleLabel=k=>({player:'Giocatore',observer:'Osservatore',organizer:'Organizzatore'}[k]||k);
  function summary(c){
    const pairs=[['Modalità',c.mode==='free'?'Libera':'A turni'],['Giocatori',c.limit],['Fondatore',c.founderPlayer?'Giocatore e organizzatore':'Solo organizzatore'],['Accesso',c.entry==='direct'?'Diretto con invito':'Su approvazione'],['Ingresso tardivo',c.lateJoin?'Sì':'No'],['Compagnie',{new:'Nuove',existing:'Già avviate',both:'Nuove o già avviate'}[c.companies]],['Approvazione compagnie',c.companyApproval?'Sì':'No'],['Visibilità',{summary:'Riepilogo',middle:'Intermedia',full:'Completa'}[c.visibility]],['Osservatori',c.spectators?'Sì':'No'],['Importazione precedente',c.importPrevious?'Sì':'No'],['Sostituzione',c.replacement?'Su autorizzazione':'No'],['Punti dopo sostituzione',c.replacementPoints==='keep'?'Mantieni':'Azzera'],...(c.mode==='turns'?[['Abbinamenti',{free:'Liberi',manual:'Manuali',random:'Casuali'}[c.matching]],['Battaglie per turno',c.battlesPerTurn]]:[]),['Scenario',{manual:'Manuale',random:'Casuale',assigned:'Assegnato'}[c.scenario]],['Dadi',{free:'Liberi',virtual:'Virtuali obbligatori',supervised:'Con supervisione'}[c.dice]],['Evita ripetizioni',c.avoidRepeat?'Sì':'No'],['Classifica',{total:'Punti totali',average:'Media',best:'Migliori '+c.bestN+' risultati'}[c.ranking]],['Punteggio',c.points.join(' / ')],['Visibilità campagna','Privata']];
    return '<dl>'+pairs.map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl>'+(c.narrative?'<h3>Regole narrative</h3><p class="cp-pre">'+esc(c.narrative)+'</p>':'');
  }
  const stages=['Identità e copertina','Organizzazione','Compagnie','Regolamento','Riepilogo'];
  function wizard(){
    view='wizard';
    let content='';
    if(step===0)content=field('name','Nome della campagna',80)+field('description','Descrizione (facoltativa)',500,true)+'<fieldset><legend>Scegli la copertina</legend><div class="cp-grid">'+Object.entries(D.covers).map(([v,t])=>'<label class="cp-cover-choice"><div class="cp-cover cp-'+v+'"></div><span><input type="radio" name="cover" value="'+v+'" '+(draft.cover===v?'checked':'')+'> '+t+'</span></label>').join('')+'</div></fieldset>';
    if(step===1)content=opts('mode','Modalità',[['free','Libera'],['turns','A turni']])+num('limit','Numero massimo di giocatori',20)+check('founderPlayer','Partecipo anche come giocatore')+opts('entry','Iscrizioni con invito',[['approval','Su approvazione'],['direct','Dirette']])+check('lateJoin','Consenti ingressi dopo l’inizio')+check('spectators','Consenti osservatori')+'<div id="cp-turn-options" '+(draft.mode==='free'?'hidden':'')+'>'+opts('matching','Abbinamenti nei turni',[['free','Liberi'],['manual','Manuali'],['random','Casuali']])+num('battlesPerTurn','Battaglie per turno',20)+'</div>';
    if(step===2)content=opts('companies','Compagnie ammesse',[['both','Nuove o già avviate'],['new','Solo nuove'],['existing','Solo già avviate']])+check('companyApproval','Richiedi approvazione della compagnia')+opts('visibility','Visibilità avversari',[['summary','Riepilogo'],['middle','Intermedia'],['full','Completa']])+check('importPrevious','Consenti importazione da campagne precedenti')+check('replacement','Consenti sostituzione su autorizzazione')+opts('replacementPoints','Punti dopo sostituzione',[['keep','Mantieni'],['reset','Azzera']]);
    if(step===3)content=opts('scenario','Scenari',[['manual','Manuali'],['random','Casuali'],['assigned','Assegnati']])+check('avoidRepeat','Evita scenari ripetuti')+opts('dice','Dadi nel dopobattaglia',[['free','Liberi'],['virtual','Virtuali obbligatori'],['supervised','Con supervisione']])+opts('ranking','Classifica',[['total','Punti totali'],['average','Media'],['best','Migliori N risultati']])+num('bestN','N migliori risultati',20)+opts('scoreMode','Esiti',[['3','3 risultati'],['5','5 risultati']])+'<div id="cp-points">'+points()+'</div>'+field('narrative','Regole narrative (facoltative)',3000,true);
    if(step===4)content='<div class="cp-cover cp-'+draft.cover+'"></div><h3>'+esc(draft.name)+'</h3><p class="cp-pre">'+esc(draft.description)+'</p>'+summary(draft);
    show(title('Crea campagna')+'<p class="cp-step">'+(step+1)+' di 5 · '+stages[step]+'</p><progress max="5" value="'+(step+1)+'"></progress><form id="cp-form">'+content+'<p role="alert"></p><div class="cp-toolbar">'+btn(step?'back':'cancel',step?'Indietro':'Annulla')+'<button type="submit" class="cp-primary">'+(step===4?'Crea campagna':'Avanti')+'</button></div></form>');
  }
  function points(){const names=draft.scoreMode==='3'?['Sconfitta','Pareggio','Vittoria']:['Sconfitta maggiore','Sconfitta','Pareggio','Vittoria','Vittoria maggiore'];return '<div class="cp-points">'+names.map((n,i)=>'<label>'+n+'<input type="number" name="point'+i+'" min="-100" max="100" required value="'+draft.points[i]+'"></label>').join('')+'</div>';}
  function collect(){const f=body.querySelector('form');for(const e of f.elements){if(!e.name)continue;if(e.name.startsWith('point'))draft.points[Number(e.name.slice(5))]=e.valueAsNumber;else if(e.type==='radio'){if(e.checked)draft[e.name]=e.value;}else draft[e.name]=e.type==='checkbox'?e.checked:e.type==='number'?e.valueAsNumber:e.value;}}
  const stateActions={active:'Avvia o riprendi',suspended:'Sospendi',concluded:'Concludi',archived:'Archivia'};
  function detail(id){
    view='detail';selectedId=id;const c=store.get(id),isAdmin=D.admin(c,actor);
    show(btn('list','Torna alle campagne')+title(esc(c.settings.name))+'<div class="cp-cover cp-'+esc(c.settings.cover)+'"></div><p class="cp-state">'+D.labels[c.status]+' · '+D.role(c,actor)+'</p><p class="cp-pre">'+esc(c.settings.description)+'</p><div class="cp-toolbar">'+action('members',id,'Partecipanti ('+D.playerCount(c)+'/'+c.settings.limit+')')+(isAdmin?action('invites',id,'Inviti e richieste'):'')+(!isAdmin&&D.mutable(c)?action('withdraw',id,'Ritirati dalla campagna'):'')+(isAdmin&&c.owner!==actor&&D.mutable(c)?action('withdraw',id,'Ritirati dalla campagna'):'')+'</div><div class="cp-toolbar">'+(isAdmin?D.transitions[c.status].map(to=>action('transition',id,to==='active'?(c.status==='preparation'?'Avvia':'Riprendi'):stateActions[to],'data-to="'+to+'"')).join(''):'')+'</div><h3>Regolamento · versione '+c.ruleVersion+'</h3>'+summary(c.settings)+'<h3>Storico</h3><ul>'+c.events.map(e=>'<li>'+esc(e.text||D.labels[e.status])+' · '+esc(new Date(e.date).toLocaleString('it-IT'))+'</li>').join('')+'</ul>');
  }
  function members(id){
    view='members';selectedId=id;const c=store.get(id),isAdmin=D.admin(c,actor),manage=isAdmin&&D.mutable(c);
    show(action('detail',id,'Torna alla campagna')+title('Partecipanti')+'<p>'+D.playerCount(c)+'/'+c.settings.limit+' giocatori · '+c.members.filter(m=>m.kind==='observer'&&m.state==='active').length+' osservatori</p><div class="cp-member-grid">'+c.members.map(m=>'<article class="cp-member"><strong>'+esc(D.nameOf(m.id))+(m.id===actor?' (tu)':'')+'</strong><p>'+esc(roleLabel(m.kind))+' · '+(m.id===c.owner?'Fondatore':m.admin?'Amministratore':({active:'Attivo',retired:'Ritirato',expelled:'Espulso'}[m.state]))+'</p>'+(m.reason&&isAdmin?'<p>'+esc(m.reason)+'</p>':'')+'<div class="cp-toolbar">'+(manage&&m.state==='active'&&m.id!==c.owner&&m.id!==actor?(c.owner===actor&&m.kind==='player'?action('admin',id,m.admin?'Revoca admin':'Nomina admin','data-uid="'+m.id+'" data-on="'+(!m.admin)+'"'):'')+(!m.admin?action('expel',id,'Espelli','data-uid="'+m.id+'"'):''):'')+'</div></article>').join('')+'</div>');
  }
  function invites(id){
    view='invites';selectedId=id;const c=store.get(id);
    if(!D.admin(c,actor))throw Error('Sezione riservata agli amministratori.');
    const mutable=D.mutable(c),pending=c.requests.filter(r=>r.state==='pending');
    show(action('detail',id,'Torna alla campagna')+title('Inviti e richieste')+(mutable?'<form id="cp-invite"><label>Ruolo da invitare<select name="kind"><option value="player">Giocatore</option>'+(c.settings.spectators?'<option value="observer">Osservatore</option>':'')+'</select></label><label>Validità<select name="days"><option value="1">24 ore</option><option value="7">7 giorni</option><option value="30">30 giorni</option></select></label><button class="cp-primary" type="submit">Genera invito</button></form>':'<p>Campagna in sola lettura.</p>')+'<h3>Richieste di iscrizione ('+pending.length+')</h3>'+(pending.length?pending.map(r=>'<article class="cp-member"><strong>'+esc(D.nameOf(r.id))+'</strong><p>'+roleLabel(r.kind)+'</p><div class="cp-toolbar">'+(mutable?action('approve',id,'Approva','data-uid="'+r.id+'"')+action('reject',id,'Rifiuta','data-uid="'+r.id+'"'):'')+'</div></article>').join(''):'<p>Nessuna richiesta in attesa.</p>')+'<h3>Inviti generati</h3>'+(c.invites.length?c.invites.slice().reverse().map(v=>{const state=store.inviteState(v);return '<article class="cp-member"><strong>'+roleLabel(v.kind)+'</strong><p>'+({open:'Valido',expired:'Scaduto',revoked:'Revocato',used:'Utilizzato'}[state])+' · Scade '+esc(new Date(v.expires).toLocaleString('it-IT'))+'</p><div class="cp-toolbar">'+(state==='open'?action('shareInvite',id,'Mostra codice, link e QR','data-code="'+v.code+'"')+(mutable?action('revokeInvite',id,'Revoca','data-code="'+v.code+'"'):''):'')+'</div></article>'}).join(''):'<p>Nessun invito generato.</p>')+'<p role="alert"></p>');
  }
  async function shareInvite(id,code){
    const c=store.get(id),v=c.invites.find(v=>v.code===code);if(!v||store.inviteState(v)!=='open')throw Error('Invito non disponibile.');
    view='share';selectedId=id;inviteCode=code;const link=inviteLink(code);
    show(action('invites',id,'Torna agli inviti')+title('Invito alla campagna')+'<p>'+esc(c.settings.name)+' · '+roleLabel(v.kind)+'</p><label>Codice<input readonly value="'+esc(code)+'"></label>'+btn('copyCode','Copia codice')+'<label>Link di invito<input readonly value="'+esc(link)+'"></label>'+btn('copyLink','Copia link')+'<div id="cp-qr" class="cp-qr" role="status">Generazione QR…</div><p>Solo per questa anteprima e sullo stesso browser: utilizza un altro profilo demo, non un account reale.</p><p role="alert"></p>');
    const target=body.querySelector('#cp-qr');
    try{if(!window.BCCampaignQR)throw Error('QR non disponibile');const canvas=document.createElement('canvas');await window.BCCampaignQR.draw(canvas,link);if(target.isConnected){canvas.setAttribute('aria-label','QR Code di invito');canvas.setAttribute('role','img');target.replaceChildren(canvas);}}catch{if(target.isConnected)target.textContent='QR non disponibile: usa il codice o il link.';}
  }
  function inbox(){view='inbox';const entries=store.noticeList().sort((a,b)=>b.date.localeCompare(a.date));show(btn('list','Torna alle campagne')+title('Notifiche')+btn('read','Segna tutte come lette')+'<ul>'+entries.map(e=>'<li>'+(!e.read?'● ':'')+esc(e.name)+' — '+esc(e.text||D.labels[e.status])+'</li>').join('')+'</ul>'+(entries.length?'':'<p>Nessuna notifica.</p>'));}
  function open(){
    if(!enabled()||window.__tutOpen)return;
    if(!box){box=document.createElement('dialog');box.id='bcCampaignPreview';box.innerHTML='<header><strong>Campagne online</strong><button type="button" data-cp="close" aria-label="Chiudi">✕</button></header><aside>ANTEPRIMA 24.3 · Dati dimostrativi solo su questo dispositivo; nessuna connessione Firebase.</aside><div class="cp-profile"><label>Profilo di collaudo<select id="cp-profile"></select></label></div><main></main>';document.body.append(box);body=box.querySelector('main');
    const sel=box.querySelector('#cp-profile');sel.innerHTML=D.profiles.map(p=>'<option value="'+p.id+'">'+esc(p.name)+'</option>').join('');
    sel.addEventListener('change',()=>{if(view==='wizard'&&!confirm('Abbandonare la creazione?')){sel.value=actor;return;}actor=sel.value;store=D.adapter(window.localStorage,{actor});if(view==='join')joinView();else list();});
    box.addEventListener('click',async e=>{const b=e.target.closest('[data-cp]');if(!b)return;try{
      const a=b.dataset.cp,id=b.dataset.id,uid=b.dataset.uid,code=b.dataset.code;
      if(a==='close'){if(view!=='wizard'||confirm('Abbandonare la creazione?'))box.close();}
      else if(a==='new'){draft={...D.defaults,points:[...D.defaults.points]};step=0;wizard();}
      else if(a==='current'||a==='archive'){filter=a;list();}
      else if(a==='list')list();
      else if(a==='cancel'){if(confirm('Annullare la creazione?'))list();}
      else if(a==='back'){collect();step--;wizard();}
      else if(a==='join')joinView();
      else if(a==='detail')detail(id);
      else if(a==='members')members(id);
      else if(a==='invites')invites(id);
      else if(a==='shareInvite')await shareInvite(id,code);
      else if(a==='copyCode'||a==='copyLink'){const value=a==='copyCode'?inviteCode:inviteLink(inviteCode);if(await copyText(value)){b.textContent='Copiato';}else err(Error('Seleziona e copia il testo dal campo.'));}
      else if(a==='revokeInvite'){if(confirm('Revocare questo invito?')){store.revokeInvite(id,code);invites(id);}}
      else if(a==='approve'){if(confirm('Approvare la richiesta?')){store.decide(id,uid,true);invites(id);}}
      else if(a==='reject'){const why=prompt('Motivo del rifiuto');if(why!==null){store.decide(id,uid,false,why);invites(id);}}
      else if(a==='admin'){if(confirm('Confermare la modifica del ruolo?')){store.setAdmin(id,uid,b.dataset.on==='true');members(id);}}
      else if(a==='expel'){const why=prompt('Motivazione dell’espulsione');if(why!==null){store.expel(id,uid,why);members(id);}}
      else if(a==='withdraw'){if(confirm('Ritirarti dalla campagna?')){store.withdraw(id);list();}}
      else if(a==='transition'){const to=b.dataset.to;if(confirm('Cambiare stato in: '+D.labels[to]+'?')){store.transition(id,to);detail(id);}}
      else if(a==='inbox')inbox();else if(a==='read'){store.markRead();inbox();}
    }catch(e){err(e);}});
    box.addEventListener('change',e=>{if(view!=='wizard')return;if(e.target.name==='mode')body.querySelector('#cp-turn-options').hidden=e.target.value==='free';if(e.target.name==='scoreMode'){draft.scoreMode=e.target.value;draft.points=draft.scoreMode==='3'?[0,1,3]:[0,1,2,3,5];body.querySelector('#cp-points').innerHTML=points();}});
    box.addEventListener('submit',async e=>{e.preventDefault();try{
      if(e.target.id==='cp-join'){const result=store.join(parseCode(e.target.elements.code.value));incoming='';if(result.state==='active')detail(result.id);else {list();const p=document.createElement('p');p.setAttribute('role','status');p.textContent='Richiesta inviata: attendi l’approvazione.';body.prepend(p);}return;}
      if(e.target.id==='cp-invite'){const v=store.invite(selectedId,e.target.elements.kind.value,Number(e.target.elements.days.value));await shareInvite(selectedId,v.code);return;}
      collect();if(step===0&&!draft.name.trim())throw Error('Inserisci il nome della campagna.');if(step<4){if(step===3)draft=D.config(draft);step++;wizard();}else{const c=store.create(draft);detail(c.id);}
    }catch(e){err(e);}});
    box.addEventListener('cancel',e=>{if(view==='wizard'&&!confirm('Abbandonare la creazione?'))e.preventDefault();});
    }
    if(!box.open)box.showModal();
    try{store=D.adapter(window.localStorage,{actor});const fromLink=new URLSearchParams(location.hash.slice(1)).get('campaign-invite');if(fromLink){incoming=fromLink;const clean=new URL(location.href);clean.hash='';history.replaceState(null,'',clean);joinView();}else list();}catch(e){show(title('Archivio non disponibile')+'<p role="alert"></p>');err(e);}
  }
  window.BCCampaignUI={enabled,open};
})();
