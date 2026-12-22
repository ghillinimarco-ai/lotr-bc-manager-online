/* Step 24.4 preview only. Shared by the integrated PWA and isolated preview. */
(function(){
  'use strict';
  const D=window.BCCampaignDemo,C=window.BCCampaignCompany;
  if(!D||!C)return;
  const cloudSession=()=>window.BCCampaignCloudSession;
  const enabled=()=>!!cloudSession()||window.BCCampaignTestEntry?.enabled()||new URLSearchParams(location.search).get('campaign-preview')==='1';
  const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
  let box,body,store,step=0,draft,filter='current',view='list',actor=D.OWNER,selectedId='',inviteCode='',incoming='',device='A',online=true,companyId='',friendlyCopy=null;
  const opts=(key,title,values)=>'<label>'+title+'<select name="'+key+'">'+values.map(([v,t])=>'<option value="'+v+'"'+(String(draft[key])===v?' selected':'')+'>'+t+'</option>').join('')+'</select></label>';
  const check=(key,title)=>'<label class="cp-check"><input type="checkbox" name="'+key+'"'+(draft[key]?' checked':'')+'> '+title+'</label>';
  const field=(k,title,max,area=false)=>'<label>'+title+(area?'<textarea name="'+k+'" maxlength="'+max+'">'+esc(draft[k])+'</textarea>':'<input name="'+k+'" maxlength="'+max+'" required value="'+esc(draft[k])+'">')+'</label>';
  const num=(k,title,max)=>'<label>'+title+'<input type="number" required name="'+k+'" min="1" max="'+max+'" value="'+draft[k]+'"></label>';
  const btn=(act,txt,cls='')=>'<button type="button" class="'+cls+'" data-cp="'+act+'">'+txt+'</button>';
  function show(html){body.innerHTML=html;body.scrollTop=0;body.querySelector('h2')?.focus();}
  function title(s){return '<h2 tabindex="-1">'+s+'</h2>';}
  function err(e){const p=body.querySelector('[role=alert]')||document.createElement('p');p.setAttribute('role','alert');p.textContent=e.message||String(e);if(!p.parentNode)body.prepend(p);p.scrollIntoView({block:'nearest'});}
  // Native confirm/prompt can be suppressed in embedded PWA previews.
  // Use an accessible, app-owned dialog with explicit confirmation and cancellation.
  function ask(message,{reason=false,accept='Conferma'}={}){
    return new Promise(resolve=>{
      const dialog=document.createElement('dialog');
      dialog.className='cp-decision';dialog.setAttribute('aria-label',message);
      dialog.innerHTML='<form><h3>'+esc(message)+'</h3>'+(reason?'<label>Motivazione<textarea name="reason" maxlength="240" required autofocus></textarea></label><p role="alert"></p>':'')+'<div class="cp-toolbar"><button type="button" class="cp-cancel" '+(!reason?'autofocus':'')+'>Annulla</button><button type="submit" class="cp-primary">'+esc(accept)+'</button></div></form>';
      let result=null;
      dialog.querySelector('.cp-cancel').addEventListener('click',()=>dialog.close());
      dialog.addEventListener('submit',e=>{
        e.preventDefault();e.stopPropagation();
        const value=reason?e.target.elements.reason.value.trim():true;
        if(reason&&!value){dialog.querySelector('[role=alert]').textContent='Inserisci una motivazione.';return;}
        result=value;dialog.close();
      });
      dialog.addEventListener('cancel',e=>e.stopPropagation());
      dialog.addEventListener('close',e=>{e.stopPropagation();dialog.remove();resolve(result);},{once:true});
      box.append(dialog);dialog.showModal();
    });
  }
  function list(){
    view='list';
    const all=store.list(),items=all.filter(c=>filter==='archive'?c.status==='archived':c.status!=='archived');
    const count=store.noticeList().filter(e=>!e.read).length,requests=store.myRequests();
    const verified=D.profiles.find(p=>p.id===actor)?.verified;
    show(title('Le mie campagne')+'<div class="cp-toolbar">'+(verified?btn('new','+ Crea campagna','cp-primary'):'')+btn('join','Entra con invito')+(verified?btn('armies','Armata personale / campagna'):'')+btn('inbox','Notifiche ('+count+')')+'</div><div class="cp-toolbar">'+btn('current','Campagne'+(filter==='current'?' ✓':''))+btn('archive','Archivio'+(filter==='archive'?' ✓':''))+'</div>'+(!verified?'<p>Per partecipare serve un account personale verificato.</p>':'')+'<div class="cp-grid">'+(items.length?items.map(c=>'<article class="cp-card"><div class="cp-cover cp-'+esc(c.settings.cover)+'"></div><div class="cp-card-body"><span class="cp-state">'+D.labels[c.status]+'</span><h3>'+esc(c.settings.name)+'</h3><p>'+(c.settings.mode==='free'?'Libera':'A turni')+' · '+D.playerCount(c)+'/'+c.settings.limit+' giocatori</p><p>'+D.role(c,actor)+' · Privata</p><button type="button" data-id="'+esc(c.id)+'" data-cp="detail">Apri campagna</button></div></article>').join(''):'<p class="cp-empty">'+(filter==='archive'?'Nessuna campagna archiviata.':'Non hai ancora campagne accessibili.')+'</p>')+'</div>'+(requests.length?'<h3>Le mie richieste</h3><ul>'+requests.map(r=>'<li>'+esc(r.name)+' — '+({pending:'In attesa',approved:'Approvata',rejected:'Rifiutata'}[r.state])+(r.reason?' · '+esc(r.reason):'')+'</li>').join('')+'</ul>':''));
  }
  function joinView(){
    view='join';show(btn('list','Torna alle campagne')+title('Entra in una campagna')+'<p>Usa un codice o un link generato in questa anteprima. L’ingresso è immediato se l’invito è valido. Cambia profilo demo prima di accettare.</p><form id="cp-join"><label>Codice o link di invito<input name="code" value="'+esc(incoming)+'" required autocomplete="off"></label><p role="alert"></p><button class="cp-primary" type="submit">Accetta invito</button></form>');
  }
  function parseCode(raw){const str=String(raw).trim();if(/^CP-[a-f0-9]{32}$/i.test(str))return str;try{const u=new URL(str);const code=new URLSearchParams(u.hash.slice(1)).get('campaign-invite');if(code)return code;}catch{}throw Error('Codice o link di campagna non valido.');}
  function inviteLink(code){const u=new URL(location.href);u.searchParams.set('campaign-preview','1');u.hash='campaign-invite='+encodeURIComponent(code);return u.href}
  async function copyText(value){if(navigator.clipboard?.writeText){try{await navigator.clipboard.writeText(value);return true;}catch{}}return false;}
  function action(act,id,label,extra=''){return '<button type="button" data-cp="'+act+'" data-id="'+esc(id)+'" '+extra+'>'+label+'</button>'}
  const roleLabel=k=>({player:'Giocatore',observer:'Osservatore',organizer:'Organizzatore'}[k]||k);
  function summary(c){
    const pairs=[['Modalità',c.mode==='free'?'Libera':'A turni'],['Giocatori',c.limit],['Fondatore',c.founderPlayer?'Giocatore e organizzatore':'Solo organizzatore'],['Accesso','Diretto con invito'],['Ingresso tardivo',c.lateJoin?'Sì':'No'],['Compagnie',{new:'Nuove',existing:'Già avviate',both:'Nuove o già avviate'}[c.companies]],['Approvazione compagnie',c.companyApproval?'Sì':'No'],['Visibilità',{summary:'Riepilogo',middle:'Intermedia',full:'Completa'}[c.visibility]],['Osservatori',c.spectators?'Sì':'No'],['Importazione precedente',c.importPrevious?'Sì':'No'],['Sostituzione',c.replacement?'Su autorizzazione':'No'],['Punti dopo sostituzione',c.replacementPoints==='keep'?'Mantieni':'Azzera'],...(c.mode==='turns'?[['Abbinamenti',{free:'Liberi',manual:'Manuali',random:'Casuali'}[c.matching]],['Battaglie per turno',c.battlesPerTurn]]:[]),['Scenario',{manual:'Manuale',random:'Casuale',assigned:'Assegnato'}[c.scenario]],['Dadi',{free:'Liberi',virtual:'Virtuali obbligatori',supervised:'Con supervisione'}[c.dice]],['Evita ripetizioni',c.avoidRepeat?'Sì':'No'],['Classifica',{total:'Punti totali',average:'Media',best:'Migliori '+c.bestN+' risultati'}[c.ranking]],['Punteggio',c.points.join(' / ')],['Visibilità campagna','Privata']];
    return '<dl>'+pairs.map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl>'+(c.narrative?'<h3>Regole narrative</h3><p class="cp-pre">'+esc(c.narrative)+'</p>':'');
  }
  const stages=['Identità e copertina','Organizzazione','Compagnie','Regolamento','Riepilogo'];
  function wizard(){
    view='wizard';
    let content='';
    if(step===0)content=field('name','Nome della campagna',80)+field('description','Descrizione (facoltativa)',500,true)+'<fieldset><legend>Scegli la copertina</legend><div class="cp-grid">'+Object.entries(D.covers).map(([v,t])=>'<label class="cp-cover-choice"><div class="cp-cover cp-'+v+'"></div><span><input type="radio" name="cover" value="'+v+'" '+(draft.cover===v?'checked':'')+'> '+t+'</span></label>').join('')+'</div></fieldset>';
    if(step===1)content=opts('mode','Modalità',[['free','Libera'],['turns','A turni']])+num('limit','Numero massimo di giocatori',20)+check('founderPlayer','Partecipo anche come giocatore')+'<p>Ingresso diretto mediante codice di invito valido.</p>'+check('lateJoin','Consenti ingressi dopo l’inizio')+check('spectators','Consenti osservatori')+'<div id="cp-turn-options" '+(draft.mode==='free'?'hidden':'')+'>'+opts('matching','Abbinamenti nei turni',[['free','Liberi'],['manual','Manuali'],['random','Casuali']])+num('battlesPerTurn','Battaglie per turno',20)+'</div>';
    if(step===2)content=opts('companies','Compagnie ammesse',[['both','Nuove o già avviate'],['new','Solo nuove'],['existing','Solo già avviate']])+check('companyApproval','Richiedi approvazione della compagnia')+opts('visibility','Visibilità avversari',[['summary','Riepilogo'],['middle','Intermedia'],['full','Completa']])+check('importPrevious','Consenti importazione da campagne precedenti')+check('replacement','Consenti sostituzione su autorizzazione')+opts('replacementPoints','Punti dopo sostituzione',[['keep','Mantieni'],['reset','Azzera']]);
    if(step===3)content=opts('scenario','Scenari',[['manual','Manuali'],['random','Casuali'],['assigned','Assegnati']])+check('avoidRepeat','Evita scenari ripetuti')+opts('dice','Dadi nel dopobattaglia',[['free','Liberi'],['virtual','Virtuali obbligatori'],['supervised','Con supervisione']])+opts('ranking','Classifica',[['total','Punti totali'],['average','Media'],['best','Migliori N risultati']])+num('bestN','N migliori risultati',20)+opts('scoreMode','Esiti',[['3','3 risultati'],['5','5 risultati']])+'<div id="cp-points">'+points()+'</div>'+field('narrative','Regole narrative (facoltative)',3000,true);
    if(step===4)content='<div class="cp-cover cp-'+draft.cover+'"></div><h3>'+esc(draft.name)+'</h3><p class="cp-pre">'+esc(draft.description)+'</p>'+summary(draft);
    show(title('Crea campagna')+'<p class="cp-step">'+(step+1)+' di 5 · '+stages[step]+'</p><progress max="5" value="'+(step+1)+'"></progress><form id="cp-form">'+content+'<p role="alert"></p><div class="cp-toolbar">'+btn(step?'back':'cancel',step?'Indietro':'Annulla')+'<button type="submit" class="cp-primary">'+(step===4?'Crea campagna':'Avanti')+'</button></div></form>');
  }
  function points(){const names=draft.scoreMode==='3'?['Sconfitta','Pareggio','Vittoria']:['Sconfitta maggiore','Sconfitta','Pareggio','Vittoria','Vittoria maggiore'];return '<div class="cp-points">'+names.map((n,i)=>'<label>'+n+'<input type="number" name="point'+i+'" min="-100" max="100" required value="'+draft.points[i]+'"></label>').join('')+'</div>';}
  function collect(){const f=body.querySelector('form');for(const e of f.elements){if(!e.name)continue;if(e.name.startsWith('point'))draft.points[Number(e.name.slice(5))]=e.valueAsNumber;else if(e.type==='radio'){if(e.checked)draft[e.name]=e.value;}else draft[e.name]=e.type==='checkbox'?e.checked:e.type==='number'?e.valueAsNumber:e.value;}}
  const stateActions={active:'Avvia o riprendi',suspended:'Sospendi',concluded:'Concludi',archived:'Archivia'};
  function friendlyEntry(c,items){
    const member=c.members.find(m=>m.id===actor&&m.state==='active');
    if(member?.kind!=='player')return '<section class="cp-friendly"><h3>Battaglia amichevole</h3><p>Seleziona un profilo partecipante come giocatore. Il solo fondatore organizzatore e gli osservatori non possono giocare.</p></section>';
    if(!['preparation','active'].includes(c.status))return '<section class="cp-friendly"><h3>Battaglia amichevole</h3><p>Disponibile in preparazione o quando la campagna è attiva.</p></section>';
    const own=items.find(x=>x.owner===actor&&x.state==='approved');
    if(own)return '<section class="cp-friendly"><h3>Battaglia amichevole</h3><p>Prova una copia temporanea della tua compagnia: nessun punto o XP ufficiale.</p>'+action('friendly',c.id,'Inizia battaglia amichevole','data-company="'+esc(own.id)+'"')+'</section>';
    const pending=items.some(x=>x.owner===actor&&x.state==='pending');
    return '<section class="cp-friendly"><h3>Battaglia amichevole</h3><p>'+(pending?'La tua compagnia è in attesa di approvazione.':online?'Iscrivi prima una tua compagnia e assicurati che sia approvata.':'Scarica prima la compagnia su questo dispositivo.')+'</p>'+action('companies',c.id,'Vai alle compagnie')+'</section>';
  }
  function detail(id){
    view='detail';selectedId=id;const c=store.get(id),isAdmin=D.admin(c,actor),items=store.companyList(id);
    show(btn('list','Torna alle campagne')+title(esc(c.settings.name))+'<div class="cp-cover cp-'+esc(c.settings.cover)+'"></div><p class="cp-state">'+D.labels[c.status]+' · '+D.role(c,actor)+'</p><p class="cp-pre">'+esc(c.settings.description)+'</p><div class="cp-toolbar">'+action('members',id,'Partecipanti ('+D.playerCount(c)+'/'+c.settings.limit+')')+action('companies',id,'Compagnie')+(isAdmin?action('invites',id,'Inviti e richieste'):'')+(!isAdmin&&D.mutable(c)?action('withdraw',id,'Ritirati dalla campagna'):'')+(isAdmin&&c.owner!==actor&&D.mutable(c)?action('withdraw',id,'Ritirati dalla campagna'):'')+'</div><div class="cp-toolbar">'+(isAdmin?D.transitions[c.status].map(to=>action('transition',id,to==='active'?(c.status==='preparation'?'Avvia':'Riprendi'):stateActions[to],'data-to="'+to+'"')).join(''):'')+'</div>'+friendlyEntry(c,items)+'<h3>Regolamento · versione '+c.ruleVersion+'</h3>'+summary(c.settings)+'<h3>Storico</h3><ul>'+c.events.map(e=>'<li>'+esc(e.text||D.labels[e.status])+' · '+esc(new Date(e.date).toLocaleString('it-IT'))+'</li>').join('')+'</ul>');
  }
  function members(id){
    view='members';selectedId=id;const c=store.get(id),isAdmin=D.admin(c,actor),manage=isAdmin&&D.mutable(c);
    show(action('detail',id,'Torna alla campagna')+title('Partecipanti')+'<p>'+D.playerCount(c)+'/'+c.settings.limit+' giocatori · '+c.members.filter(m=>m.kind==='observer'&&m.state==='active').length+' osservatori</p><div class="cp-member-grid">'+c.members.map(m=>'<article class="cp-member"><strong>'+esc(D.nameOf(m.id))+(m.id===actor?' (tu)':'')+'</strong><p>'+esc(roleLabel(m.kind))+' · '+(m.id===c.owner?'Fondatore':m.admin?'Amministratore':({active:'Attivo',retired:'Ritirato',expelled:'Espulso'}[m.state]))+'</p>'+(m.reason&&isAdmin?'<p>'+esc(m.reason)+'</p>':'')+'<div class="cp-toolbar">'+(manage&&m.state==='active'&&m.id!==c.owner&&m.id!==actor?(c.owner===actor&&m.kind==='player'?action('admin',id,m.admin?'Revoca admin':'Nomina admin','data-uid="'+m.id+'" data-on="'+(!m.admin)+'"'):'')+(!m.admin?action('expel',id,'Espelli','data-uid="'+m.id+'"'):''):'')+'</div></article>').join('')+'</div>');
  }
  function invites(id){
    view='invites';selectedId=id;const c=store.get(id);
    if(!D.admin(c,actor))throw Error('Sezione riservata agli amministratori.');
    const mutable=D.mutable(c),pending=c.requests.filter(r=>r.state==='pending');
    show(action('detail',id,'Torna alla campagna')+title('Inviti e richieste')+networkControls()+(mutable&&online?'<form id="cp-invite"><label>Ruolo da invitare<select name="kind"><option value="player">Giocatore</option>'+(c.settings.spectators?'<option value="observer">Osservatore</option>':'')+'</select></label><label>Numero massimo di utilizzi<input type="number" name="maxUses" min="1" max="20" required value="20"></label><p>Un solo codice condivisibile con più persone. Imposta 1 per un invito monouso.</p><label>Validità<select name="days"><option value="1">24 ore</option><option value="7">7 giorni</option><option value="30">30 giorni</option></select></label><button class="cp-primary" type="submit">Genera invito</button></form>':'<p>Campagna in sola lettura.</p>')+'<h3>Richieste precedenti ('+pending.length+')</h3>'+(pending.length?pending.map(r=>'<article class="cp-member"><strong>'+esc(D.nameOf(r.id))+'</strong><p>'+roleLabel(r.kind)+'</p><div class="cp-toolbar">'+(mutable&&online?action('approve',id,'Approva','data-uid="'+r.id+'"')+action('reject',id,'Rifiuta','data-uid="'+r.id+'"'):'')+'</div></article>').join(''):'<p>Nessuna richiesta precedente in attesa. I nuovi inviti consentono l’ingresso diretto.</p>')+'<h3>Inviti generati</h3>'+(c.invites.length?c.invites.slice().reverse().map(v=>{const state=store.inviteState(v);return '<article class="cp-member"><strong>'+roleLabel(v.kind)+'</strong><p>'+({open:'Valido',expired:'Scaduto',revoked:'Revocato',used:'Esaurito'}[state])+' · '+v.redeemedBy.length+'/'+v.maxUses+' utilizzi · Scade '+esc(new Date(v.expires).toLocaleString('it-IT'))+'</p><div class="cp-toolbar">'+(state==='open'?action('shareInvite',id,'Mostra codice, link e QR','data-code="'+v.code+'"')+(mutable&&online?action('revokeInvite',id,'Revoca','data-code="'+v.code+'"'):''):'')+'</div></article>'}).join(''):'<p>Nessun invito generato.</p>')+'<p role="alert"></p>');
  }
  async function shareInvite(id,code){
    const c=store.get(id),v=c.invites.find(v=>v.code===code);if(!v||store.inviteState(v)!=='open')throw Error('Invito non disponibile.');
    view='share';selectedId=id;inviteCode=code;const link=inviteLink(code);
    show(action('invites',id,'Torna agli inviti')+title('Invito alla campagna')+'<p>'+esc(c.settings.name)+' · '+roleLabel(v.kind)+' · '+v.redeemedBy.length+'/'+v.maxUses+' utilizzi</p><p>Condividi lo stesso codice, link o QR. L’ingresso è diretto finché l’invito è valido e ci sono posti disponibili.</p><label>Codice<input readonly value="'+esc(code)+'"></label>'+btn('copyCode','Copia codice')+'<label>Link di invito<input readonly value="'+esc(link)+'"></label>'+btn('copyLink','Copia link')+'<div id="cp-qr" class="cp-qr" role="status">Generazione QR…</div><p>Solo per questa anteprima e sullo stesso browser: utilizza un altro profilo demo, non un account reale.</p><p role="alert"></p>');
    const target=body.querySelector('#cp-qr');
    try{if(!window.BCCampaignQR)throw Error('QR non disponibile');const canvas=document.createElement('canvas');await window.BCCampaignQR.draw(canvas,link);if(target.isConnected){canvas.setAttribute('aria-label','QR Code di invito');canvas.setAttribute('role','img');target.replaceChildren(canvas);}}catch{if(target.isConnected)target.textContent='QR non disponibile: usa il codice o il link.';}
  }
  const states={pending:'In approvazione',approved:'Approvata',rejected:'Rifiutata'};
  const networkControls=()=>'<div class="cp-device"><label>Dispositivo simulato<select id="cp-device"><option value="A" '+(device==='A'?'selected':'')+'>A</option><option value="B" '+(device==='B'?'selected':'')+'>B</option></select></label><label>Connessione simulata<select id="cp-network"><option value="online" '+(online?'selected':'')+'>Online</option><option value="offline" '+(!online?'selected':'')+'>Offline</option></select></label></div>';
  function resetStore(){store=D.adapter(window.localStorage,{actor,device,online});}
  function armies(){
    view='armies';const personal=store.personalList(),groups=store.list().map(c=>({name:c.settings.name,id:c.id,companies:store.companyList(c.id).filter(x=>x.owner===actor&&x.state==='approved')}));
    show(btn('list','Torna alle campagne')+title('Seleziona armata')+networkControls()+'<label>Armata<select id="cp-army-select"><option value="">Scegli un’armata</option><optgroup label="Armate personali">'+personal.map(a=>'<option value="'+esc('p:'+a.id)+'">'+esc(a.roster.name)+'</option>').join('')+'</optgroup>'+groups.filter(g=>g.companies.length).map(g=>'<optgroup label="'+esc('Campagna · '+g.name)+'">'+g.companies.map(x=>'<option value="'+esc('c:'+g.id+':'+x.id)+'">'+esc(x.name)+'</option>').join('')+'</optgroup>').join('')+'</select></label><p>Le armate di campagna sono copie autonome, separate dall’archivio personale demo.</p><form id="cp-personal-import"><label>Importa una singola armata JSON di prova<input type="file" name="file" accept=".json,application/json" required></label><button type="submit">Importa copia nell’archivio demo</button></form><p>Usa solo un’esportazione di prova: i dati dell’archivio reale non vengono modificati.</p>');
  }
  function personal(id){
    view='personal';const a=store.personalList().find(x=>x.id===id);if(!a)throw Error('Armata non disponibile.');
    show(btn('armies','Torna al selettore')+title(esc(a.roster.name))+'<p>Armata personale · '+(a.kind==='new'?'Nuova':'Già avviata')+'</p>'+rosterInfo({roster:a.roster})+'<form id="cp-personal-name"><label>Nome personale<input name="name" required maxlength="60" value="'+esc(a.roster.name)+'"></label><input type="hidden" name="id" value="'+esc(id)+'"><button type="submit">Salva nome personale</button></form>');
  }
  function rosterInfo(x){
    if(!x.roster)return x.units?'<ul>'+x.units.map(u=>'<li>'+esc(u.name)+' · '+esc(u.model)+(u.miss?' · Salta partita':'')+'</li>').join('')+'</ul>':'';
    const d=x.roster.data,units=[...d.h.filter(u=>u.model),...d.t.filter(u=>u.model)];
    return '<dl><dt>Fazione</dt><dd>'+esc(d.bc)+'</dd><dt>Influenza</dt><dd>'+esc(d.infl)+'</dd><dt>Oro</dt><dd>'+esc(d.oro??0)+'</dd></dl><div class="cp-member-grid">'+units.map(u=>'<article class="cp-member"><strong>'+esc(u.name||u.model)+'</strong><p>'+esc(u.model)+' · '+esc(u.rank||'Truppa')+'</p><p>XP: '+esc(u.xp||0)+(u.miss?' · Salta partita':'')+'</p><p>'+esc(Object.values(u.g||{}).flat().filter(Boolean).join(', '))+'</p></article>').join('')+'</div>';
  }
  function companyReview(c,x){
    if(x.state!=='pending'||!D.admin(c,actor))return '';
    if(x.owner===actor)return '<p>La tua compagnia deve essere approvata da un altro amministratore. Il fondatore può nominarlo in Partecipanti.</p>';
    if(!online)return '<p>Torna online per decidere.</p>';
    if(!['preparation','active'].includes(c.status))return '<p>Le approvazioni sono disponibili in preparazione o a campagna attiva.</p>';
    if(!c.members.some(m=>m.id===x.owner&&m.state==='active'&&m.kind==='player'))return '<p>Il proprietario non è un giocatore attivo.</p>';
    return '<div class="cp-toolbar">'+action('approveCompany',c.id,'Approva compagnia','data-company="'+esc(x.id)+'"')+action('rejectCompany',c.id,'Rifiuta compagnia','data-company="'+esc(x.id)+'"')+'</div>';
  }
  function companies(id){
    view='companies';selectedId=id;const c=store.get(id),items=store.companyList(id),own=items.find(x=>x.owner===actor&&['approved','pending'].includes(x.state)),member=c.members.find(m=>m.id===actor&&m.state==='active');
    show(action('detail',id,'Torna alla campagna')+title('Compagnie iscritte')+networkControls()+friendlyEntry(c,items)+'<p>Visibilità avversari: '+({summary:'Riepilogo',middle:'Intermedia',full:'Completa'}[c.settings.visibility])+'</p>'+(!online?'<p>Offline: solo copie già scaricate su questo dispositivo.</p>':'')+(online&&member?.kind==='player'&&!own&&['preparation','active'].includes(c.status)?action('enrollCompany',id,'Iscrivi compagnia'): '')+'<div class="cp-member-grid">'+(items.length?items.map(x=>'<article class="cp-member"><strong>'+esc(x.name)+'</strong><p>'+esc(D.nameOf(x.owner))+' · '+states[x.state]+'</p><p>'+esc(x.faction)+' · '+x.heroes+' eroi, '+x.troops+' truppe · Revisione '+x.revision+'</p>'+action('company',id,'Apri compagnia','data-company="'+esc(x.id)+'"')+companyReview(c,x)+'</article>').join(''):'<p>Nessuna compagnia disponibile.</p>')+'</div>');
  }
  function enrollCompany(id){
    view='enrollCompany';selectedId=id;const c=store.get(id),personal=store.personalList().filter(a=>c.settings.companies==='both'||c.settings.companies===a.kind),prev=store.previousList(id);
    show(action('companies',id,'Torna alle compagnie')+title('Iscrivi compagnia')+'<form id="cp-enroll-company"><label>Origine<select name="kind" id="cp-origin">'+(c.settings.companies!=='existing'?'<option value="new">Nuova compagnia demo</option>':'')+(personal.length?'<option value="personal">Copia da armata personale</option>':'')+(prev.length&&c.settings.companies!=='new'?'<option value="previous">Copia da campagna precedente</option>':'')+'</select></label><div id="cp-source-new"><label>Nome della compagnia<input name="name" maxlength="60" value="Compagnia demo"></label><label>Fazione demo<select name="faction"><option value="Minas_Tirith">Minas Tirith (compagnia di prova)</option></select></label></div><div id="cp-source-personal"><label>Armata personale<select name="personal">'+personal.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.roster.name)+' ('+(a.kind==='new'?'nuova':'avviata')+')</option>').join('')+'</select></label></div><div id="cp-source-previous"><label>Compagnia precedente<select name="previous">'+prev.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.campaign+' · '+x.name)+'</option>').join('')+'</select></label></div><p>La copia sarà indipendente. Punti campagna iniziali: 0.</p><p role="alert"></p><button class="cp-primary" type="submit">Iscrivi copia</button></form>');sourceFields();
  }
  function sourceFields(){const selector=body.querySelector('#cp-origin');if(!selector)return;for(const k of ['new','personal','previous'])body.querySelector('#cp-source-'+k).hidden=selector.value!==k;}
  function company(id,cid){
    view='company';selectedId=id;companyId=cid;const c=store.get(id),x=store.companyView(id,cid),own=x.owner===actor,approved=x.state==='approved',editable=['preparation','active'].includes(c.status);
    let draft=null,art='';if(own&&approved){draft=store.getDraft(id,cid);art=store.artwork(id,cid);}
    show(action('companies',id,'Torna alle compagnie')+title(esc(x.name))+networkControls()+'<p class="cp-state">'+states[x.state]+' · Revisione '+x.revision+' · '+(own?'La tua compagnia':'Compagnia di '+esc(D.nameOf(x.owner)))+'</p><p>'+esc(x.faction)+' · '+x.heroes+' eroi · '+x.troops+' truppe · Punti campagna: '+x.campaignPoints+'</p>'+(art?'<img class="cp-company-art" alt="Immagine locale della compagnia" src="'+esc(art)+'">':'')+rosterInfo(x)+(x.priorCounts?'<p>Storico precedente separato: '+x.priorCounts.battles+' battaglie, '+x.priorCounts.events+' eventi.</p>':'')+(x.reason?'<p>Motivazione: '+esc(x.reason)+'</p>':'')+(x.journal?.length?'<details><summary>Storico revisioni</summary><ul>'+x.journal.map(j=>'<li>'+esc(j.type==='rename'?'Revisione '+j.from+' → '+j.to+' · '+j.old+' → '+j.name:({enroll:'Iscrizione',approved:'Approvazione',rejected:'Rifiuto'}[j.type]||j.type))+' · '+esc(new Date(j.date).toLocaleString('it-IT'))+'</li>').join('')+'</ul></details>':'')+
    companyReview(c,x)+
    (own&&approved?'<h3>Gestione della copia</h3>'+(editable?'<form id="cp-draft"><label>Nome compagnia (bozza)<input name="name" maxlength="60" value="'+esc(draft?.name||x.name)+'" required></label><button type="submit">Salva bozza locale</button></form>':'')+(draft?'<p>Bozza dalla revisione '+draft.base+' · '+esc(draft.name)+'</p><div class="cp-toolbar">'+(online&&editable?action('syncCompany',id,'Convalida bozza','data-company="'+esc(cid)+'"'):'')+action('discardCompany',id,'Scarta bozza','data-company="'+esc(cid)+'"')+'</div>':'')+'<div class="cp-toolbar">'+action('exportCompany',id,'Esporta copia nelle armate personali','data-company="'+esc(cid)+'"')+(editable?action('friendly',id,'Inizia battaglia amichevole','data-company="'+esc(cid)+'"'):'')+'</div><form id="cp-art"><label>Immagine locale facoltativa<input name="file" type="file" accept="image/png,image/jpeg,image/webp" required></label><button type="submit">Salva immagine locale</button></form>'+(art?action('clearArt',id,'Rimuovi immagine','data-company="'+esc(cid)+'"'):''):'')+'<p role="alert"></p>');
  }
  async function friendly(id,cid){
    view='friendly';selectedId=id;companyId=cid;friendlyCopy=store.friendly(id,cid);
    show(title('Battaglia amichevole')+'<p>Motore reale · copia temporanea isolata. Esegui battaglia, ferite e avanzamenti: nessuna modifica torna alla campagna.</p>'+action('endFriendly',id,'Termina e scarta copia','data-company="'+esc(cid)+'"')+'<p role="status">Caricamento moduli del gioco…</p><iframe hidden class="cp-friendly-frame" title="Motore reale della battaglia amichevole" sandbox="allow-scripts" referrerpolicy="no-referrer"></iframe>');
    const frame=body.querySelector('iframe'),copy=C.clone(friendlyCopy),status=body.querySelector('[role=status]');
    const names=['database','campaign-friendly','state-storage','advancement-data','advancement-promotions','advancement','rating','cards','battle','render','app','ring-inscription','company-init','roster-extensions','battle-extensions','navigation','graphics-effects','mfw-ui','faction-icons','interface-guards','custom-scenarios','custom-scenario-library','custom-scenario-editor','custom-scenario-library-ui','post-battle'];
    const css=['styles.css','css/navigation.css','css/effects.css','css/company.css','css/tablet.css','css/tutorial.css','css/campaign-friendly.css'];
    const read=async path=>{const r=await fetch(path,{credentials:'same-origin'});if(!r.ok)throw Error('Risorsa non disponibile: '+path);return r.text()};
    try{
      const [template,source,styles]=await Promise.all([read('campaign-friendly.html'),Promise.all(names.map(async n=>[n,await read('js/'+n+'.js')])),Promise.all(css.map(read))]);
      if(!frame.isConnected)return;
      const code=Object.fromEntries(source);
      // The parent fetches only fixed app resources; opaque child receives no
      // authority to fetch, persist, or access the parent. Roster is not HTML.
      const inline=s=>s.replace(/<\/script/gi,'<\\/script');
      const html=template.replace(/<link[^>]+rel="stylesheet"[^>]*>/g,'').replace('</head>',()=>'<style>'+styles.join('\n').replace(/<\/style/gi,'<\\/style')+'</style></head>').replace(/<script src="js\/database.js"><\/script><script src="js\/campaign-friendly.js"><\/script>/,()=>'<script>'+inline(code.database)+'</script><script>'+inline(code['campaign-friendly'])+'</script>');
      let timer;const ready=e=>{if(e.source!==frame.contentWindow||e.origin!=='null'||e.data?.type!=='bc-friendly-ready')return;window.removeEventListener('message',ready);clearTimeout(timer);if(frame.isConnected){frame.contentWindow.postMessage({type:'bc-friendly-init',copy,code},'*');status.remove();}};
      window.addEventListener('message',ready);timer=setTimeout(()=>{window.removeEventListener('message',ready);if(frame.isConnected&&status.isConnected){status.textContent='Il motore non ha risposto. Scarta la copia e riprova.';status.setAttribute('role','alert');}},15000);
      const cleanup=new MutationObserver(()=>{if(!frame.isConnected){window.removeEventListener('message',ready);clearTimeout(timer);cleanup.disconnect();}});
      cleanup.observe(body,{childList:true});
      frame.srcdoc=html;frame.hidden=false;
    }catch(error){if(frame.isConnected){status.textContent=error.message;status.setAttribute('role','alert');}}
  }
  function refreshCompanyView(){resetStore();if(view==='company'){try{company(selectedId,companyId);}catch(e){companies(selectedId);err(e);}}else if(view==='companies')companies(selectedId);else if(view==='invites')invites(selectedId);else armies();}
  function inbox(){view='inbox';const entries=store.noticeList().sort((a,b)=>b.date.localeCompare(a.date));show(btn('list','Torna alle campagne')+title('Notifiche')+btn('read','Segna tutte come lette')+'<ul>'+entries.map(e=>'<li>'+(!e.read?'● ':'')+esc(e.name)+' — '+esc(e.text||D.labels[e.status])+'</li>').join('')+'</ul>'+(entries.length?'':'<p>Nessuna notifica.</p>'));}
  function open(){
    if(!enabled()||window.__tutOpen)return;
    if(window.BCCampaignTestEntry?.enabled())return window.BCCampaignTestEntry.open();
    if(cloudSession())return cloudSession().open();
    if(!box){box=document.createElement('dialog');box.id='bcCampaignPreview';box.innerHTML='<header><strong>Campagne online</strong><button type="button" data-cp="close" aria-label="Chiudi">✕</button></header><aside>ANTEPRIMA 24.4B1 · Motore amichevole · Dati dimostrativi solo su questo dispositivo; nessuna connessione Firebase.</aside><div class="cp-profile"><label>Profilo di collaudo<select id="cp-profile"></select></label></div><main></main>';document.body.append(box);body=box.querySelector('main');
    const sel=box.querySelector('#cp-profile');sel.innerHTML=D.profiles.map(p=>'<option value="'+p.id+'">'+esc(p.name)+'</option>').join('');
    sel.addEventListener('change',async()=>{if(view==='wizard'&&!await ask('Abbandonare la creazione?')){sel.value=actor;return;}actor=sel.value;friendlyCopy=null;resetStore();if(view==='join')joinView();else list();});
    box.addEventListener('click',async e=>{const b=e.target.closest('[data-cp]');if(!b)return;try{
      const a=b.dataset.cp,id=b.dataset.id,uid=b.dataset.uid,code=b.dataset.code;
      if(a==='close'){if(view!=='wizard'||await ask('Abbandonare la creazione?'))box.close();}
      else if(a==='new'){draft={...D.defaults,points:[...D.defaults.points]};step=0;wizard();}
      else if(a==='current'||a==='archive'){filter=a;list();}
      else if(a==='list')list();
      else if(a==='cancel'){if(await ask('Annullare la creazione?'))list();}
      else if(a==='back'){collect();step--;wizard();}
      else if(a==='join')joinView();
      else if(a==='detail')detail(id);
      else if(a==='members')members(id);
      else if(a==='invites')invites(id);
      else if(a==='shareInvite')await shareInvite(id,code);
      else if(a==='copyCode'||a==='copyLink'){const value=a==='copyCode'?inviteCode:inviteLink(inviteCode);if(await copyText(value)){b.textContent='Copiato';}else err(Error('Seleziona e copia il testo dal campo.'));}
      else if(a==='revokeInvite'){if(await ask('Revocare questo invito?')){store.revokeInvite(id,code);invites(id);}}
      else if(a==='approve'){if(await ask('Approvare la richiesta?')){store.decide(id,uid,true);invites(id);}}
      else if(a==='reject'){const why=await ask('Motivo del rifiuto',{reason:true,accept:'Rifiuta'});if(why!==null){store.decide(id,uid,false,why);invites(id);}}
      else if(a==='admin'){if(await ask('Confermare la modifica del ruolo?')){store.setAdmin(id,uid,b.dataset.on==='true');members(id);}}
      else if(a==='expel'){const why=await ask('Motivazione dell’espulsione',{reason:true,accept:'Espelli'});if(why!==null){store.expel(id,uid,why);members(id);}}
      else if(a==='withdraw'){if(await ask('Ritirarti dalla campagna?')){store.withdraw(id);list();}}
      else if(a==='transition'){const to=b.dataset.to;if(await ask('Cambiare stato in: '+D.labels[to]+'?')){store.transition(id,to);detail(id);}}
      else if(a==='armies')armies();
      else if(a==='companies')companies(id);
      else if(a==='enrollCompany')enrollCompany(id);
      else if(a==='company')company(id,b.dataset.company);
      else if(a==='approveCompany'){if(await ask('Approvare la copia?')){store.decideCompany(id,b.dataset.company,true);companies(id);}}
      else if(a==='rejectCompany'){const why=await ask('Motivo del rifiuto',{reason:true,accept:'Rifiuta'});if(why!==null){store.decideCompany(id,b.dataset.company,false,why);companies(id);}}
      else if(a==='syncCompany'){const status=store.syncDraft(id,b.dataset.company);company(id,b.dataset.company);if(status==='conflict')err(Error('Conflitto: una revisione più recente è già presente. La bozza resta salvata; scartala o ricrea la modifica sulla nuova revisione.'));}
      else if(a==='discardCompany'){store.discardDraft(id,b.dataset.company);company(id,b.dataset.company);}
      else if(a==='exportCompany'){if(await ask('Creare una copia autonoma nelle armate personali demo?')){store.exportCompany(id,b.dataset.company);armies();}}
      else if(a==='friendly')await friendly(id,b.dataset.company);
      else if(a==='endFriendly'){if(await ask('Terminare e scartare la copia temporanea?')){friendlyCopy=null;company(id,b.dataset.company);}}
      else if(a==='clearArt'){store.artwork(id,b.dataset.company,'');company(id,b.dataset.company);}
      else if(a==='inbox')inbox();else if(a==='read'){store.markRead();inbox();}
    }catch(e){err(e);}});
    box.addEventListener('change',e=>{try{if(e.target.id==='cp-device'){device=e.target.value;refreshCompanyView();return;}if(e.target.id==='cp-network'){online=e.target.value==='online';refreshCompanyView();return;}if(e.target.id==='cp-origin'){sourceFields();return;}if(e.target.id==='cp-army-select'){const [kind,id,cid]=e.target.value.split(':');if(kind==='p')personal(id);if(kind==='c')company(id,cid);return;}}catch(errValue){err(errValue);return;}if(view!=='wizard')return;if(e.target.name==='mode')body.querySelector('#cp-turn-options').hidden=e.target.value==='free';if(e.target.name==='scoreMode'){draft.scoreMode=e.target.value;draft.points=draft.scoreMode==='3'?[0,1,3]:[0,1,2,3,5];body.querySelector('#cp-points').innerHTML=points();}});
    box.addEventListener('submit',async e=>{e.preventDefault();try{
      if(e.target.id==='cp-enroll-company'){const f=e.target.elements,k=f.kind.value;store.enrollCompany(selectedId,{kind:k,sourceId:k==='personal'?f.personal.value:f.previous.value,name:f.name.value,faction:f.faction.value});companies(selectedId);return;}
      if(e.target.id==='cp-personal-name'){store.personalRename(e.target.elements.id.value,e.target.elements.name.value);personal(e.target.elements.id.value);return;}
      if(e.target.id==='cp-personal-import'){const file=e.target.elements.file.files[0];if(!file||file.size>C.MAX_BYTES)throw Error('File troppo grande.');const activeActor=actor,raw=await file.text();if(actor!==activeActor)return;store.importPersonal(raw);armies();return;}
      if(e.target.id==='cp-draft'){const x=store.companyView(selectedId,companyId);store.saveDraft(selectedId,companyId,e.target.elements.name.value,x.revision);company(selectedId,companyId);return;}
      if(e.target.id==='cp-art'){const file=e.target.elements.file.files[0];if(!file||file.size>200000)throw Error('Scegli un’immagine fino a 200 KB.');const activeActor=actor,activeDevice=device,id=selectedId,cid=companyId,r=new FileReader();r.onload=()=>{try{if(actor!==activeActor||device!==activeDevice||selectedId!==id||companyId!==cid)return;store.artwork(id,cid,r.result);company(id,cid);}catch(e){err(e);}};r.onerror=()=>err(Error('Immagine non leggibile.'));r.readAsDataURL(file);return;}
      if(e.target.id==='cp-join'){const result=store.join(parseCode(e.target.elements.code.value));incoming='';if(result.state==='active')detail(result.id);else {list();const p=document.createElement('p');p.setAttribute('role','status');p.textContent='Richiesta inviata: attendi l’approvazione.';body.prepend(p);}return;}
      if(e.target.id==='cp-invite'){const v=store.invite(selectedId,e.target.elements.kind.value,Number(e.target.elements.days.value),Number(e.target.elements.maxUses.value));await shareInvite(selectedId,v.code);return;}
      collect();if(step===0&&!draft.name.trim())throw Error('Inserisci il nome della campagna.');if(step<4){if(step===3)draft=D.config(draft);step++;wizard();}else{const c=store.create(draft);detail(c.id);}
    }catch(e){err(e);}});
    box.addEventListener('close',()=>{friendlyCopy=null;if(view==='friendly')body.replaceChildren();if(typeof window.render==='function')window.render();});
    box.addEventListener('cancel',async e=>{if(view==='wizard'){e.preventDefault();if(await ask('Abbandonare la creazione?'))box.close();}});
    }
    if(!box.open)box.showModal();
    try{resetStore();const fromLink=new URLSearchParams(location.hash.slice(1)).get('campaign-invite');if(fromLink){incoming=fromLink;const clean=new URL(location.href);clean.hash='';history.replaceState(null,'',clean);joinView();}else list();}catch(e){show(title('Archivio non disponibile')+'<p role="alert"></p>');err(e);}
  }
  function selectorOptions(){if(cloudSession())return cloudSession().selectorOptions();if(window.BCCampaignTestEntry?.enabled())return [];if(!enabled()||window.__tutOpen)return [];try{const a=D.adapter(window.localStorage,{actor,device,online});return a.list().flatMap(c=>a.companyList(c.id).filter(x=>x.owner===actor&&x.state==='approved').map(x=>({value:'__bcCampaign__:'+c.id+':'+x.id,label:c.settings.name+' · '+x.name})));}catch{return [];}}
  function openSelection(value){if(window.BCCampaignTestEntry?.enabled())return !window.__tutOpen&&(window.BCCampaignTestEntry.open(),true);if(cloudSession())return !window.__tutOpen&&cloudSession().openSelection(value);if(!enabled()||window.__tutOpen)return false;open();if(!body||!store)return false;try{if(value==='__bcCampaign__')armies();else {const [,id,cid]=value.split(':');company(id,cid);}return true;}catch(e){err(e);return false;}}
  window.BCCampaignUI={enabled,open,selectorOptions,openSelection};
})();
