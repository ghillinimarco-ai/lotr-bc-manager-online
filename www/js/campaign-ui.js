/* Step 24.2 preview only. Shared by the integrated PWA and isolated preview. */
(function(){
  'use strict';
  const D=window.BCCampaignDemo;
  if(!D)return;
  const enabled=()=>new URLSearchParams(location.search).get('campaign-preview')==='1';
  const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
  let box,body,store,step=0,draft,filter='current',view='list';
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
    const count=all.reduce((n,c)=>n+c.events.filter(e=>!e.read).length,0);
    show(title('Le mie campagne')+'<div class="cp-toolbar">'+btn('new','+ Crea campagna','cp-primary')+btn('inbox','Notifiche ('+count+')')+'</div><div class="cp-toolbar">'+btn('current','Campagne'+(filter==='current'?' ✓':''))+btn('archive','Archivio'+(filter==='archive'?' ✓':''))+'</div><div class="cp-grid">'+(items.length?items.map(c=>'<article class="cp-card"><div class="cp-cover cp-'+esc(c.settings.cover)+'"></div><div class="cp-card-body"><span class="cp-state">'+D.labels[c.status]+'</span><h3>'+esc(c.settings.name)+'</h3><p>'+(c.settings.mode==='free'?'Libera':'A turni')+' · '+(c.settings.founderPlayer?1:0)+'/'+c.settings.limit+' giocatori</p><p>Fondatore · Privata</p><button type="button" data-id="'+esc(c.id)+'" data-cp="detail">Apri campagna</button></div></article>').join(''):'<p class="cp-empty">'+(filter==='archive'?'Nessuna campagna archiviata.':'Non hai ancora campagne. Crea la tua prima avventura!')+'</p>')+'</div>');
  }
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
    view='detail';const c=store.get(id);
    show(btn('list','Torna alle campagne')+title(esc(c.settings.name))+'<div class="cp-cover cp-'+c.settings.cover+'"></div><p class="cp-state">'+D.labels[c.status]+'</p><p class="cp-pre">'+esc(c.settings.description)+'</p><div class="cp-toolbar">'+D.transitions[c.status].map(to=>'<button type="button" data-cp="transition" data-id="'+esc(id)+'" data-to="'+to+'">'+(to==='active'?(c.status==='preparation'?'Avvia':'Riprendi'):stateActions[to])+'</button>').join('')+'</div><h3>Regolamento · versione '+c.ruleVersion+'</h3>'+summary(c.settings)+'<h3>Storico</h3><ul>'+c.events.map(e=>'<li>'+D.labels[e.status]+' · '+esc(new Date(e.date).toLocaleString('it-IT'))+'</li>').join('')+'</ul>');
  }
  function inbox(){view='inbox';const entries=store.list().flatMap(c=>c.events.map(e=>({name:c.settings.name,...e}))).sort((a,b)=>b.date.localeCompare(a.date));show(btn('list','Torna alle campagne')+title('Notifiche')+btn('read','Segna tutte come lette')+'<ul>'+entries.map(e=>'<li>'+(!e.read?'● ':'')+esc(e.name)+' — '+D.labels[e.status]+'</li>').join('')+'</ul>'+(entries.length?'':'<p>Nessuna notifica.</p>'));}
  function open(){
    if(!enabled()||window.__tutOpen)return;
    if(!box){box=document.createElement('dialog');box.id='bcCampaignPreview';box.innerHTML='<header><strong>Campagne online</strong><button type="button" data-cp="close" aria-label="Chiudi">✕</button></header><aside>ANTEPRIMA 24.2 · Profilo dimostrativo. Dati solo su questo dispositivo; nessuna connessione Firebase.</aside><main></main>';document.body.append(box);body=box.querySelector('main');
    box.addEventListener('click',e=>{const b=e.target.closest('[data-cp]');if(!b)return;try{const a=b.dataset.cp;if(a==='close'){if(view!=='wizard'||confirm('Abbandonare la creazione?'))box.close();}else if(a==='new'){draft={...D.defaults,points:[...D.defaults.points]};step=0;wizard();}else if(a==='current'||a==='archive'){filter=a;list();}else if(a==='list')list();else if(a==='cancel'){if(confirm('Annullare la creazione?'))list();}else if(a==='back'){collect();step--;wizard();}else if(a==='detail')detail(b.dataset.id);else if(a==='transition'){const to=b.dataset.to;if(confirm('Cambiare stato in: '+D.labels[to]+'?')){store.transition(b.dataset.id,to);detail(b.dataset.id);}}else if(a==='inbox')inbox();else if(a==='read'){store.markRead();inbox();}}catch(e){err(e);}});
    box.addEventListener('change',e=>{if(view!=='wizard')return;if(e.target.name==='mode')body.querySelector('#cp-turn-options').hidden=e.target.value==='free';if(e.target.name==='scoreMode'){draft.scoreMode=e.target.value;draft.points=draft.scoreMode==='3'?[0,1,3]:[0,1,2,3,5];body.querySelector('#cp-points').innerHTML=points();}});
    box.addEventListener('submit',e=>{e.preventDefault();try{collect();if(step===0&&!draft.name.trim())throw Error('Inserisci il nome della campagna.');if(step<4){step++;if(step===4)draft=D.config(draft);wizard();}else{const c=store.create(draft);detail(c.id);}}catch(e){if(step===4&&view==='wizard'&&body.querySelector('form [name]'))step=3;err(e);}});
    box.addEventListener('cancel',e=>{if(view==='wizard'&&!confirm('Abbandonare la creazione?'))e.preventDefault();});
    }
    if(!box.open)box.showModal();
    try{store=D.adapter(window.localStorage);list();}catch(e){show(title('Archivio non disponibile')+'<p role="alert"></p>');err(e);}
  }
  window.BCCampaignUI={enabled,open};
})();
