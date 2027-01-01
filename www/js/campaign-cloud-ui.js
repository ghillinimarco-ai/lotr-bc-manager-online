/* Cloud campaign interface: no demo state. A verified account-bound client is
 * supplied by the isolated integration entrypoint; production is not enabled. */
(function(root){
'use strict';
const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const btn=(a,t,id='',cls='')=>`<button type="button" class="${cls}" data-cloud="${a}" data-id="${esc(id)}">${esc(t)}</button>`;
const campaignArt='assets/images/campaign/';
const artBtn=(a,t,id='',art,short=t)=>`<button type="button" class="cp-plaque" data-cloud="${a}" data-id="${esc(id)}" aria-label="${esc(t)}" title="${esc(t)}"><img src="${campaignArt}${art}.jpg" alt="" width="374" height="350" draggable="false"><span class="${short.includes(' ')?'cp-plaque-long':''}">${esc(short)}</span></button>`;
const narrativeCode=/^[a-f0-9]{32}\.[a-f0-9]{32}$/;
function parseCampaignInvite(value){let code=String(value??'').trim();try{code=new URLSearchParams(new URL(code).hash.slice(1)).get('campaign-invite')||code}catch{}return {code,narrative:narrativeCode.test(code)};}
// Consume a narrative deep link once, without disturbing other fragment parameters.
function cleanCampaignInvite(href,includeOrdinary=false){const url=new URL(href),params=new URLSearchParams(url.hash.slice(1));if(!narrativeCode.test(params.get('campaign-invite')||'')&&!(includeOrdinary&&/^CP-[a-f0-9]{32}-[a-f0-9]{32}$/i.test(params.get('campaign-invite')||'')))return null;params.delete('campaign-invite');url.hash=params.toString();return url.href;}
const cleanNarrativeInvite=href=>cleanCampaignInvite(href);
function narrativePage(page,offset){
 if(!page||!Array.isArray(page.items)||page.items.length>5||page.items.some(r=>!r||typeof r.id!=='string'||!/^[a-f0-9]{32}$/.test(r.id)||r.mode!=='narrative'||typeof r.title!=='string'||!r.title.trim()||r.title.length>120||!['active','preparation','completed'].includes(r.status)||!['admin','player','observer','organizer'].includes(r.role)||!Number.isSafeInteger(r.revision)||r.revision<1)||new Set(page.items.map(r=>r.id)).size!==page.items.length||!(page.next===null||page.next===offset+5&&page.next<=32))throw Error('Elenco narrativo non verificato.');
 return {items:page.items.map(r=>({id:r.id,meta:{name:r.title,mode:'narrative',status:r.status==='completed'?'concluded':r.status}})),next:page.next};
}
const standardNames=Object.freeze(["Chance Encounter", "Show of Strength", "The Wolves Attack", "Fog of War", "Tame the Beast", "Rescue", "Relic of Ages Past", "Seize Ground", "Sites of Power", "Plunder the Supplies", "Hoard of Treasures", "Scavenge the Battlefield", "Secure the Area", "Stand Your Ground", "Hold the Line", "Defend the Gate", "Seize the Outpost", "Baggage Train"]);
const scenarioName=i=>standardNames[i-1]||'Scenario non disponibile';
const statusLabel={preparation:'Preparazione',active:'Attiva',suspended:'Sospesa',concluded:'Conclusa',archived:'Archiviata',approved:'Approvata',pending:'In approvazione',rejected:'Rifiutata',requested:'In attesa',accepted:'Accettata',declined:'Rifiutata',cancelled:'Annullata'};
function create({cloud,transport,uid,label,rosterSource,runGearProbe=null,editEquipment=null,narrativeRequest=null,importSource=null,foundation=null,dataVersion=1,identityValid=()=>true}){
 let stopAccess=null,revokePending=false,roleRefresh=false,narrativePane=null,narrativeCards=[],narrativeNext=null,narrativeLoading=false,narrativeError=false,homeUnavailable=[],homeOrdinaryError=false;
 let portableDraft=null,offlineSelection=null,rankingVersions={},historyState=null,notificationState=null,scenarioDraft=null,scenarioLocal=[],officialScenarioChoices=[],turnCalendar=[];
 let box,body,cid='',members={},records={},meta,view='',busy=false,epoch=0,stops=[],officialPairs=new Map(),reservationStates=new Map(),reservationStops=new Map(),officialRoomStates=new Map(),officialRoomStops=new Map(),officialLock=undefined,pairs=new Map(),roomStates=new Map(),roomStops=new Map(),mounted=null,cardCache=[],section='overview',returnFocus=null,returnScroll=0;
 const alive=()=>!revokePending&&identityValid()&&box?.isConnected&&!box.hidden;
 const check=()=>{if(!alive())throw Error('Account non più disponibile.');};
 const revealNav=()=>{if(!alive())return;const nav=box.querySelector('nav');if(!nav||nav.hidden||!nav.getClientRects().length)return;const current=nav.querySelector('[aria-current=page]:not([hidden])');if(current){const a=current.getBoundingClientRect(),b=nav.getBoundingClientRect();if(a.left<b.left+6)nav.scrollLeft+=a.left-b.left-6;else if(a.right>b.right-6)nav.scrollLeft+=a.right-b.right+6;}};
 const show=(html)=>{check();box.dataset.view=view;box.querySelector('.cp-home-actions').hidden=view!=='list';box.querySelector('.cp-more').hidden=view==='game';box.querySelector('.cp-more').open=false;box.querySelector('[data-campaign-name]').textContent=cid&&meta?meta.name:'Campagne online';const nav=box.querySelector('nav'),wasHidden=nav.hidden,previous=nav.querySelector('[aria-current=page]')?.dataset.id;const model=navigation();nav.hidden=!cid||view==='game'||!model.verified;for(const tab of nav.querySelectorAll('[data-cloud=section]'))tab.hidden=!root.BCCampaignNavigation.has(model,tab.dataset.id);box.querySelector('[data-campaign-role]').textContent=cid&&model.verified?' · '+model.roleLabel:'';box.querySelector('[data-cloud=close]').hidden=view==='game';for(const tab of nav.querySelectorAll('[data-cloud=section]')){if(tab.dataset.id===section)tab.setAttribute('aria-current','page');else tab.removeAttribute('aria-current');}const focused=document.activeElement,focusWasInside=body.contains(focused),keyboardFocus=focusWasInside&&focused.matches(':focus-visible');const previousView=body.dataset.cpView;body.innerHTML=html;const legacy=!['list','game','inspection','equipment','gearProbe','gearProbeRunning'].includes(view)&&!body.querySelector('.cp-admin-layout,.cp-rule-page,.cp-feed-page')&&(view!=='detail'||['ranking','battles','company'].includes(section)||body.querySelector('form[data-cloud-form=companyChange],form[data-cloud-form=companyDecision]'));body.classList.toggle('cp-subpage',!!legacy);body.dataset.cpView=view;body.dataset.cpSection=section;body.scrollTop=0;if(focusWasInside&&(keyboardFocus||legacy&&previousView!==view)&&!['game','inspection','equipment'].includes(view)){const heading=body.querySelector('h2');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}}if(!nav.hidden&&(wasHidden||previous!==section))revealNav();};
 const paintNarrativeNavigation=(model,target,name)=>{if(view!=='narrative-preparation'||!alive())return;const nav=box.querySelector('nav');nav.hidden=!model?.verified;box.querySelector('[data-campaign-name]').textContent=name||'Campagne online';box.querySelector('[data-campaign-role]').textContent=model?.verified?' · '+model.roleLabel:'';for(const tab of nav.querySelectorAll('[data-cloud=section]')){tab.hidden=!root.BCCampaignNavigation.has(model,tab.dataset.id);if(!tab.hidden&&tab.dataset.id===target)tab.setAttribute('aria-current','page');else tab.removeAttribute('aria-current');}if(!nav.hidden)revealNav();};
 const leaveWorkspace=()=>{narrativePane?.dispose();narrativePane=null;stopAccess?.();stopAccess=null;roleRefresh=false;if(!box||box.hidden)return;box.hidden=true;stopPairs();body.replaceChildren();document.documentElement.classList.remove('bc-campaign-mode');root.scrollTo?.(0,returnScroll);if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});else document.getElementById('mbtn')?.focus({preventScroll:true});};
 const alert=e=>{if(!alive())return;const p=body.querySelector('[role=alert]')||document.createElement('p');p.setAttribute('role','alert');p.textContent=e?.message||String(e);if(!p.isConnected)body.prepend(p);p.scrollIntoView({block:'nearest',inline:'nearest'});};
 const title=s=>`<h2>${esc(s)}</h2>`;
 const stopPairs=()=>{portableDraft=null;historyState=null;notificationState=null;scenarioDraft=null;scenarioLocal=[];officialScenarioChoices=[];epoch++;for(const stop of stops.splice(0))stop();pairs.clear();officialPairs.clear();reservationStates.clear();for(const stop of reservationStops.values())stop();reservationStops.clear();officialRoomStates.clear();for(const stop of officialRoomStops.values())stop();officialRoomStops.clear();officialLock=undefined;for(const stop of roomStops.values())stop();roomStops.clear();roomStates.clear();};
 const stopRoom=async()=>{const old=mounted;if(old&&!(await old.flush?.()??true))throw Error(view==='equipment'?'Salvataggio equipaggiamento in verifica. Attendi prima di uscire.':'Bozza non ancora salvata. Torna a Battaglia, usa Salva bozza locale e riprova.');mounted=null;if(old)await old.dispose();};
 const back=()=>cid?'':btn('list','Torna alle campagne');
 const actor=()=>members[uid];
 const navigation=()=>root.BCCampaignNavigation.ordinary(meta,actor(),uid);
 const active=()=>['preparation','active'].includes(meta?.status);
 const narrativeVisible=()=>typeof narrativeRequest==='function'&&!!root.BCNarrativeOnline&&root.location.origin==='https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site';
 const probeVisible=()=>typeof runGearProbe==='function'&&root.location.origin==='https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site'&&new URLSearchParams(root.location.search).get('gear-probe')==='1';
 const player=u=>members[u]?.state==='active'&&members[u]?.kind==='player';
 const canFound=()=>!!foundation&&player(uid)&&active()&&meta.companies!=='existing'&&(!records[uid]||records[uid].state==='rejected');
 const canImport=()=>typeof importSource==='function'&&player(uid)&&active()&&meta.companies!=='new'&&(!records[uid]||records[uid].state==='rejected');
 const importButton=()=>canImport()?btn('enrollFile','Importa compagnia da JSON'):'';
 const eligible=u=>player(u)&&records[u]?.state==='approved';
 const admin=()=>actor()?.state==='active'&&actor()?.admin===true;
 const founder=()=>admin()&&meta?.owner===uid;
 const canDepart=u=>active()&&members[u]?.state==='active'&&u!==meta.owner&&(u===uid||admin()&&!members[u].admin);
 const validChallenge=c=>eligible(c.from)&&eligible(c.to)&&active();
 const challengeKey=c=>[c.from,c.to,c.id].join('/');
 const challenges=()=>Array.from(pairs.values()).flat().filter(c=>roomStates.get(challengeKey(c))!=='closed').sort((a,b)=>b.createdAt-a.createdAt);
 const pairReady=u=>pairs.has(uid+'/'+u)&&pairs.has(u+'/'+uid);
 const challengeBy=id=>challenges().find(c=>challengeKey(c)===id);
 const permission=e=>/permission.denied|permission_denied/i.test(String(e));
 function challengeHTML(){
  const all=challenges().filter(c=>validChallenge(c)&&['requested','accepted'].includes(c.state));
  return `<h3>Notifiche e sfide</h3>${all.length?all.map(c=>{const key=challengeKey(c),incoming=c.to===uid;let controls='';if(c.state==='requested')controls=incoming?btn('accept','Accetta',key,'cp-primary')+btn('decline','Rifiuta',key):btn('cancel','Annulla invito',key);else if(roomStates.get(key)==='open')controls=btn('resume','Entra nella stanza',key,'cp-primary');else controls=incoming?'<p>In attesa che il mittente apra la stanza.</p>':btn('createRoom','Apri stanza',key,'cp-primary');return `<article class="cp-member"><strong>${esc(members[incoming?c.from:c.to]?.name)}</strong><p>${incoming?'Invito ricevuto':'Invito inviato'} · ${statusLabel[c.state]}</p><div class="cp-toolbar">${controls}</div></article>`;}).join(''):'<p>Nessuna sfida in attesa.</p>'}`;
 }
 function paintChallenges(){if(view!=='detail'||!alive())return;const el=body.querySelector('[data-cloud-challenges]');if(el)el.innerHTML=challengeHTML();const list=body.querySelector('[data-cloud-opponents]');if(list)list.innerHTML=opponentHTML();}
 const officialView=()=>eligible(uid);
 const officialReady=()=>officialView()&&meta?.status==='active';
 const officialRows=()=>Array.from(officialPairs.values()).flat().sort((a,b)=>b.createdAt-a.createdAt);
 const officialBy=id=>officialRows().find(c=>challengeKey(c)===id);
 const obsoleteTurnInvite=c=>{if(!c.turnId)return false;const g=turnCalendar.find(x=>x.turnId===c.turnId&&x.fixtureId===c.fixtureId);return !!g&&(g.decision||Object.values(g.dateHistory||{}).some(h=>h.link===c.from+'/'+c.to+'/'+c.id)||!g.current&&!g.result);};
 function reservationHTML(c){
  if(c.state!=='accepted')return '';
  if(obsoleteTurnInvite(c))return '<p>Proposta non più vigente · Consulta calendario.</p>';
  const key=challengeKey(c),r=reservationStates.get(key);
  if(!reservationStates.has(key))return '<p>Verifica prenotazione…</p>';
  if(r?.state==='cancelled')return '<p class="cp-state">Battaglia annullata da entrambi · Compagnie liberate</p>';
  if(r?.state==='reserved'){
   const own=c.from===uid?r.cancelFrom:r.cancelTo,other=c.from===uid?r.cancelTo:r.cancelFrom;
   const room=officialRoomStates.get(key);
   if(r.receipts?.[uid]){
    const receipt=r.receipts[uid],other=r.receipts[c.from===uid?c.to:c.from];
    return '<p class="cp-state">Dopobattaglia registrato · Compagnia liberata</p><p>PV '+receipt.scoreFor+' – '+receipt.scoreAgainst+' · '+(other?'Incontro concluso da entrambi':'Dopobattaglia avversario in attesa')+'</p>'+btn('officialReceipt','Verifica registrazione',key);
   }
   if(['concluded','archived'].includes(meta?.status))return '<p>Incontro chiuso con la campagna · Dopobattaglia non registrato.</p>'+btn('officialReceipt','Verifica registrazione',key);
   if(r.rulesVersion===2){try{if(!cloud.customOfficialScenario(r)||r.customScenarioPayload!==c.customScenarioPayload)throw Error();}catch{return '<p>Definizione non valida: incontro bloccato.</p>';}}
   let local=false;try{local=!!root.BCCampaignOffline.createStore(root.localStorage,uid).get({...c,uid});}catch(_){}
   if(r.offline||local&&!room){
    const mine=r.offline?.[uid],theirs=r.offline?.[c.from===uid?c.to:c.from],agreed=cloud.offlineAgreed(c,r);
    const status=agreed?'Risultato offline confermato da entrambi':mine&&theirs?'Risultati offline discordanti':mine?'Dichiarazione inviata · In attesa dell’avversario':theirs?'L’avversario ha dichiarato il risultato offline':'Battaglia preparata · Compagnie impegnate';
    return '<p class="cp-state">'+status+'</p>'+btn('officialOfflineSync','Convalida bozza offline',key,'cp-primary')+
      (!local&&officialReady()&&c.scheduledAt&&!room&&!agreed?btn('officialOfflinePrepare','Prepara per offline',key):'')+
      (!r.offline&&!own&&!other&&officialReady()&&officialRoomStates.has(key)&&c.from===uid?btn('officialCreate','Apri battaglia ufficiale',key):'')+
      (!r.offline&&!own&&!other?btn('officialRelease','Richiedi annullamento',key):!r.offline&&other?btn('officialRelease','Conferma annullamento',key):!r.offline&&own?'<p>Annullamento richiesto · In attesa dell’avversario</p>':'');
   }
   if(room?.final)return '<p class="cp-state">Risultato confermato da entrambi · Dopobattaglia in attesa</p>'+btn('officialResume','Apri dopobattaglia',key)+btn('officialReceipt','Verifica registrazione',key);
   const enter=officialReady()&&!own&&!other&&officialRoomStates.has(key)?(room?.state==='open'?btn('officialResume','Entra nella battaglia ufficiale',key,'cp-primary'):c.from===uid?btn('officialCreate','Apri battaglia ufficiale',key,'cp-primary'):'<p>In attesa che il mittente apra la battaglia.</p>'):'';
   const offline=officialReady()&&!own&&!other&&c.scheduledAt&&officialRoomStates.has(key)&&!room?btn('officialOfflinePrepare','Prepara per offline',key,'cp-primary'):'';
   return '<p class="cp-state">Battaglia preparata · Compagnie impegnate</p>'+enter+offline+ (own?'<p>Annullamento richiesto · In attesa dell’avversario</p>':other?'<p>L’avversario chiede di annullare.</p>'+btn('officialRelease','Conferma annullamento',key,'cp-primary'):btn('officialRelease','Richiedi annullamento',key));
  }
  if(!officialReady())return '';
  if(officialLock===undefined)return '<p>Verifica disponibilità…</p>';
  if(officialLock)return '<p>La tua compagnia è già impegnata.</p>';
  return btn('officialReserve','Prepara battaglia (impegna compagnie)',key,'cp-primary');
 }
 function rankingReservationHTML(c){
  const r=reservationStates.get(challengeKey(c));if(!r)return '';
  const label=r.rankingVersion?(rankingVersions[r.rankingVersion]?'Versione '+rankingVersions[r.rankingVersion].seq:'Versione registrata · Aggiorna per consultarla'):'Nessuna versione (incontro senza regolamento pubblicato)';
  const regulation=r.rankingVersion&&rankingVersions[r.rankingVersion];
  const written=regulation?'<details><summary>Regole narrative della prenotazione</summary><p style="white-space:pre-wrap;overflow-wrap:anywhere" data-reservation-regulation>'+esc(root.BCCampaignRanking.displayNarrativeRules(regulation.narrativeRules??'')||'Nessuna regola narrativa.')+'</p></details>':'';
  return '<p>Regolamento campagna: '+esc(label)+'</p>'+written+(r.rankingVersion&&meta.status==='active'&&(r.receipts?.[uid]||cloud.offlineAgreed(c,r)||officialRoomStates.get(challengeKey(c))?.final)?btn('rankingRecover','Verifica punti classifica',challengeKey(c)):'');
 }
 function customOfficialHTML(c){
  if(!Object.hasOwn(c,'customScenarioSlot')&&!Object.hasOwn(c,'customScenarioPayload'))return '';
  try{const r=reservationStates.get(challengeKey(c));if(r&&(r.rulesVersion!==2||r.customScenarioSlot!==c.customScenarioSlot||r.customScenarioPayload!==c.customScenarioPayload))throw Error('Snapshot incoerente.');const row=cloud.customOfficialScenario(r||c);return '<div data-official-custom><p>Scenario personalizzato concordato: '+esc(row.definition.name)+'</p>'+(r?'<p>Definizione conservata nella prenotazione.</p>':'')+scenarioCard({...row,snapshot:true})+'</div>';}
  catch(_){return '<p role="status">Definizione personalizzata non valida: incontro non giocabile.</p>';}
 }
 function paintOfficial(){
  if(!alive()||view!=='detail'||section!=='battles')return;
  const el=body.querySelector('[data-official]');if(!el)return;
  if(!officialView()){el.innerHTML='<p>'+esc('Serve una compagnia approvata.')+'</p>';return;}
  const rows=officialRows(),opponents=Object.keys(members).filter(u=>u!==uid&&eligible(u));
  const calendarChoices=turnCalendar.filter(g=>g.current&&g.b&&[g.a,g.b].includes(uid)&&['scheduled','retry'].includes(g.status)&&eligible(g.a)&&eligible(g.b));
  const calendarHTML='<h4>Incontri del turno</h4>'+(calendarChoices.map(g=>'<article class="cp-member"><strong>'+esc(members[g.a===uid?g.b:g.a]?.name||'Giocatore')+'</strong><p>Turno '+esc(g.seq)+' · '+esc(g.date?new Date(g.date).toLocaleString('it-IT'):'Data da concordare')+'</p>'+btn('turnOfficialForm',g.status==='retry'?'Nuova proposta':'Concorda scenario e incontro',g.fixtureId,'cp-primary')+'</article>').join('')||'<p>Nessun nuovo incontro disponibile. Consulta i tuoi incontri già collegati qui sotto.</p>')+btn('turnsPanel','Consulta calendario');
  el.innerHTML=(officialReady()&&meta.mode==='turns'?calendarHTML:officialReady()?'<h4>Invita un avversario</h4>'+ (opponents.map(u=>'<article class="cp-member"><strong>'+esc(members[u].name)+'</strong><p>'+esc(records[u].summary.name)+' · '+records[u].summary.rating+' pt</p>'+(!officialPairs.has(uid+'/'+u)||!officialPairs.has(u+'/'+uid)?'<p>Caricamento incontri…</p>':rows.some(c=>[c.from,c.to].includes(u)&&c.state==='requested')?'<p>Invito in attesa</p>':btn('officialForm','Proponi incontro',u,'cp-primary'))+'</article>').join('')||'<p>Nessun avversario disponibile.</p>'):'<p>La campagna non è attiva. Gli incontri non sono giocabili.</p>')+
   (officialLock&&!['concluded','archived'].includes(meta?.status)?'<p class="cp-state">La tua compagnia è impegnata in un incontro ufficiale.</p>':'')+
   '<h4>I tuoi incontri</h4>'+(rows.map(c=>{const incoming=c.to===uid,key=challengeKey(c),other=incoming?c.from:c.to;return '<article class="cp-member"><strong>'+esc(members[other]?.name||'Giocatore')+'</strong><p>'+esc(incoming?'Ricevuto':'Inviato')+' · '+esc(({requested:'In attesa',accepted:'Concordato',declined:'Rifiutato',cancelled:'Annullato'})[c.state])+'</p>'+(c.turnId?'<p>Incontro del calendario a turni</p>':'')+'<p>'+esc(c.scheduledAt?new Date(c.scheduledAt).toLocaleString('it-IT'):'Data e ora da concordare')+'</p>'+(c.scenarioIndex?'<p>Scenario concordato: '+esc(scenarioName(c.scenarioIndex))+'</p>':customOfficialHTML(c))+(c.state==='requested'&&officialReady()&&!obsoleteTurnInvite(c)?(incoming?btn('officialAccept','Accetta',key,'cp-primary')+btn('officialDecline','Rifiuta',key):btn('officialCancel','Annulla invito',key)):'')+reservationHTML(c)+rankingReservationHTML(c)+'</article>';}).join('')||'<p>Nessun incontro proposto.</p>');
 }
 function watchOfficial(){
  if(!officialView())return;const token=epoch;
  stops.push(cloud.subscribeOfficialLock(cid,value=>{if(token!==epoch||!alive())return;officialLock=value;paintOfficial();},()=>{if(token!==epoch||!alive())return;officialLock=undefined;paintOfficial();}));
  for(const other of Object.keys(members).filter(u=>u!==uid&&eligible(u)))for(const [from,to] of [[uid,other],[other,uid]]){
   const k=from+'/'+to;
   stops.push(cloud.subscribeOfficial(cid,from,to,rows=>{
    if(token!==epoch||!alive())return;
    const values=Object.entries(rows).map(([id,r])=>({campaignId:cid,from,to,id,...r}));
    officialPairs.set(k,values);
    for(const c of values.filter(c=>c.state==='accepted')){
     const key=challengeKey(c);if(reservationStops.has(key))continue;
     reservationStops.set(key,cloud.subscribeReservation(c,value=>{if(token!==epoch||!alive())return;reservationStates.set(key,value);if(value?.state==='reserved'&&meta?.status==='active'&&!officialRoomStops.has(key)){officialRoomStops.set(key,cloud.subscribeOfficialRoom(c,state=>{if(token!==epoch||!alive())return;officialRoomStates.set(key,state);paintOfficial();},()=>{if(token!==epoch||!alive())return;officialRoomStates.delete(key);paintOfficial();}));}paintOfficial();},()=>{if(token!==epoch||!alive())return;reservationStates.delete(key);paintOfficial();}));
    }
    paintOfficial();
   },()=>{if(token!==epoch||!alive())return;officialPairs.delete(k);paintOfficial();}));
  }
 }
 async function officialForm(u,fixture=null){if(meta?.mode==='turns'&&!fixture)throw Error('Scegli un incontro nel calendario.');if(!officialReady()||!eligible(u)||u===uid)throw Error('Avversario non disponibile.');const token=epoch,[config,catalogue]=await Promise.all([cloud.getRankingConfig(cid),cloud.getCampaignScenarios(cid)]);check();if(token!==epoch)throw Error('Vista modificata. Riprova.');const version=config.head?config.versions?.[config.head.id]:null;if(config.head&&version?.seq!==config.head.seq)throw Error('Regolamento incoerente. Riprova.');const R=root.BCCampaignRanking,preference=R.scenarioPreference(version);view='official-form';section='battles';stopPairs();officialScenarioChoices=catalogue.filter(r=>!r.invalid&&r.definition);show(btn('refresh','Torna alle battaglie')+title('Proponi incontro ufficiale')+'<p>Avversario: '+esc(members[u].name)+'</p><form data-cloud-form="official" data-id="'+esc(u)+'"'+(fixture?' data-turn="'+esc(fixture.turnId)+'" data-fixture="'+esc(fixture.fixtureId)+'" data-date="'+esc(fixture.date)+'"':'')+'>'+(fixture?'<p>Turno '+esc(fixture.seq)+' · '+esc(fixture.date?new Date(fixture.date).toLocaleString('it-IT'):'Senza data (solo online)')+' · Data fissata dal calendario.</p>':'<label>Data e ora (facoltative)<input type="datetime-local" name="scheduledAt"></label>')+'<label>Scenario concordato '+(fixture?'(obbligatorio)':'(facoltativo)')+'<select name="scenarioIndex">'+(fixture?'<option value="random">Sorteggia uno scenario all’invio</option>':'<option value="">Scelta durante la preparazione (online o offline)</option><option value="random">Sorteggia uno scenario all’invio</option>')+'<option value="random-unique">Sorteggia evitando quelli già giocati con questo avversario</option>'+standardNames.map((n,i)=>'<option value="'+(i+1)+'">'+esc(n)+'</option>').join('')+(officialScenarioChoices.length?'<optgroup label="Scenari personalizzati condivisi">'+officialScenarioChoices.map(r=>'<option value="custom:'+esc(r.slot)+'">'+esc(r.definition.name)+' · Pubblicazione '+esc(r.slot.slice(1))+'</option>').join('')+'</optgroup>':'')+'</select></label><section data-official-custom-preview hidden></section><div data-draw-group hidden><label>Gruppo di sorteggio<select name="drawGroup" disabled><option value="all">Tutti gli scenari standard (18)</option><option value="mixed">Standard e personalizzati pubblicati</option><option value="table1">Tabella 1 (6 scenari)</option><option value="table2">Tabella 2 (6 scenari)</option><option value="table3">Tabella 3 (6 scenari)</option><option value="custom">Gruppo personalizzato</option></select></label><p class="mu" data-draw-group-summary></p><fieldset data-draw-custom hidden disabled><legend>Scenari da includere</legend>'+standardNames.map((n,i)=>'<label><input type="checkbox" name="drawMember" value="'+(i+1)+'"> '+esc(n)+'</label>').join('')+officialScenarioChoices.map(r=>'<label><input type="checkbox" name="drawMember" value="custom:'+esc(r.slot)+'"> '+esc(r.definition.name)+' · Pubblicazione '+esc(r.slot.slice(1))+'</label>').join('')+'<p class="mu" data-draw-count aria-live="polite">Scenari selezionati: 0</p></fieldset></div><p class="mu">Il sorteggio avviene solo all’invio, nel gruppo selezionato. L’opzione anti-ripetizione esclude gli scenari di incontri ufficiali già confermati con questo avversario; se il gruppo è esaurito, usa nuovamente soltanto gli scenari di quel gruppo. L’avversario vede lo scenario estratto e può accettare o rifiutare. Lo scenario concordato è vincolante anche offline. Per giocare offline, concorda inoltre data e ora.</p><button class="cp-primary">Invia sfida</button></form>');
  if(preference.mode!=='off'){
   const f=body.querySelector('[data-cloud-form="official"]'),e=f.elements,indices=R.scenarioPreferenceIndices(preference);
   if(preference.mode==='assigned'){e.scenarioIndex.value=String(R.assignedScenario(preference));e.scenarioIndex.disabled=true;const hint=document.createElement('p');hint.textContent='Scenario obbligatorio assegnato dal regolamento V'+version.seq;f.prepend(hint);updateDrawGroup(f);return;}
   e.scenarioIndex.value=preference.mode;
   e.drawGroup.value=({262143:'all',63:'table1',4032:'table2',258048:'table3'})[preference.mask]||'custom';
   for(const el of f.querySelectorAll('input[name=drawMember]'))el.checked=indices.includes(Number(el.value));
   const hint=document.createElement('p');hint.className='mu';hint.textContent='Preferenza del regolamento V'+version.seq+' (modificabile prima dell’invio).';f.prepend(hint);updateDrawGroup(f);
  }
 }
 function updateDrawGroup(f){
  const e=f.elements,random=['random','random-unique'].includes(e.scenarioIndex.value),group=e.drawGroup.value,custom=random&&group==='custom';
  f.querySelector('[data-draw-group]').hidden=!random;e.drawGroup.disabled=!random;
  const fields=f.querySelector('[data-draw-custom]');fields.hidden=!custom;fields.disabled=!custom;
  const picked=Array.from(f.querySelectorAll('input[name=drawMember]:checked')).length;
  f.querySelector('[data-draw-count]').textContent='Scenari selezionati: '+picked;
  const subset=['table1','table2','table3'].includes(group)?standardNames.slice((Number(group.slice(-1))-1)*6,Number(group.slice(-1))*6):[];
  f.querySelector('[data-draw-group-summary]').textContent=subset.join(' · ');
  const row=officialScenarioChoices.find(r=>'custom:'+r.slot===e.scenarioIndex.value),preview=f.querySelector('[data-official-custom-preview]');
  preview.hidden=!row;preview.innerHTML=row?scenarioCard(row)+'<p>La definizione sarà fissata nella proposta e nella prenotazione. Il mittente è attaccante, il destinatario difensore.</p>':'';

 }
 function watchPairs(){stopPairs();if(!eligible(uid)||!active())return;const token=epoch;
  for(const other of Object.keys(members).filter(u=>u!==uid&&eligible(u)))for(const [from,to] of [[uid,other],[other,uid]]){
   const k=from+'/'+to;stops.push(transport.subscribePair(cid,from,to,rows=>{if(token!==epoch||!alive())return;const values=Object.entries(rows).map(([id,r])=>({campaignId:cid,from,to,id,...r}));pairs.set(k,values);for(const c of values.filter(c=>c.state==='accepted')){const key=challengeKey(c);if(!roomStops.has(key)){roomStops.set(key,transport.subscribeRoomState(c,state=>{if(token!==epoch||!alive())return;roomStates.set(key,state);paintChallenges();},()=>{}));}}paintChallenges();},()=>{if(token!==epoch||!alive())return;pairs.delete(k);paintChallenges();}));
  }
 }
 function paintHome(){
  const opened=new Set([...body.querySelectorAll('details[data-campaign-group][open]')].map(e=>e.dataset.campaignGroup)),scroll=body.scrollTop;
  const rows=[...cardCache,...narrativeCards],unavailable=homeUnavailable;
  const card=({id,meta:m},archived=false)=>`<article class="cp-card cp-home-card${archived?' cp-archive-card':''}" data-campaign-card="${esc(id)}" data-campaign-mode="${esc(m.mode)}">${archived?'':`<div class="cp-cover"><img src="${campaignArt}cover.jpg" alt="" width="1100" height="619"></div>`}<div class="cp-card-body"><span class="cp-state" data-campaign-status="${esc(m.status)}">${esc(statusLabel[m.status]||m.status)}</span><h3>${esc(m.name)}</h3><p>${m.mode==='narrative'?'Narrativa':m.mode==='free'?'Libera':'A turni'} · Privata</p>${btn(m.mode==='narrative'?'narrativeRead':'detail','Apri campagna',id,'cp-primary')}</div></article>`;
  const live=rows.filter(r=>r.meta.status==='active'),archive=rows.filter(r=>['concluded','archived'].includes(r.meta.status)),other=rows.filter(r=>!['active','concluded','archived'].includes(r.meta.status));
  show(
   (probeVisible()?'<section class="cp-member"><h3>Collaudo tecnico C2</h3>'+btn('gearProbe','Apri collaudo isolato')+'</section>':'')+
   (homeOrdinaryError?'<p role="status">Le campagne Libera e A turni non sono disponibili.</p>'+btn('list','Riprova elenco campagne'):'')+
   (unavailable.length?'<p>'+unavailable.length+' riferimenti non più accessibili. Le copie offline associate sono nascoste.</p>'+btn('pruneIndex','Rimuovi riferimenti non accessibili'):'')+
   (narrativeLoading?'<p role="status">Verifica campagne narrative…</p>':narrativeError?'<p role="status">Elenco narrativo non disponibile. Le altre campagne restano accessibili.</p>'+btn('narrativeRetry','Riprova elenco narrativo'):'')+
   '<div class="cp-home-layout"><section class="cp-home-section" data-campaign-group="active">'+title('Le mie campagne')+'<div class="cp-home-list">'+(live.map(r=>card(r)).join('')||'<p class="cp-empty">Nessuna campagna attiva'+(narrativeLoading?' ancora caricata':'')+'.</p>')+'</div></section><details class="cp-home-section cp-campaign-fold" data-campaign-group="other"><summary>In preparazione e sospese ('+other.length+')</summary><div class="cp-home-list">'+(other.map(r=>card(r)).join('')||'<p class="cp-empty">Nessuna campagna in preparazione o sospesa.</p>')+'</div></details><details class="cp-home-section cp-campaign-fold" data-campaign-group="archive"><summary>Concluse e archiviate ('+archive.length+')</summary><div class="cp-home-list">'+(archive.map(r=>card(r,true)).join('')||'<p class="cp-empty">Nessuna campagna conclusa o archiviata.</p>')+'</div></details></div>'+
   (narrativeNext!==null&&!narrativeLoading&&!narrativeError?btn('narrativeMore','Carica altre campagne narrative'):''));
  for(const d of body.querySelectorAll('details[data-campaign-group]'))d.open=opened.has(d.dataset.campaignGroup);body.scrollTop=scroll;
 }
 async function loadNarrativeHome(more=false){
  if(!narrativeVisible()||narrativeLoading||view!=='list')return;
  const token=epoch,offset=more?narrativeNext:0;if(offset===null)return;
  narrativeLoading=true;narrativeError=false;paintHome();
  try{
   const page=narrativePage(await narrativeRequest({action:'list',offset}),offset);
   if(!alive()||epoch!==token||view!=='list')return;
   narrativeCards=more?[...narrativeCards,...page.items.filter(r=>!narrativeCards.some(x=>x.id===r.id))]:page.items;narrativeNext=page.next;
  }catch(e){if(!alive()||epoch!==token||view!=='list')return;narrativeError=true;}
  finally{if(alive()&&epoch===token&&view==='list'){narrativeLoading=false;paintHome();}}
 }
 async function list(){
  narrativePane?.dispose();narrativePane=null;await stopRoom();stopAccess?.();stopAccess=null;roleRefresh=false;stopPairs();view='list';cid='';meta=null;section='overview';cardCache=[];members={};records={};narrativeCards=[];narrativeNext=null;narrativeLoading=false;narrativeError=false;homeUnavailable=[];homeOrdinaryError=false;
  show(title('Le mie campagne')+'<p>Caricamento…</p>');
  try{const {rows,unavailable}=await cloud.listWithUnavailable();check();cardCache=rows;homeUnavailable=unavailable;
  for(const id of unavailable)root.BCCampaignOffline?.markRevoked(root.localStorage,uid,id);}catch(e){check();if(!narrativeVisible())throw e;homeOrdinaryError=true;}
  paintHome();if(narrativeVisible())void loadNarrativeHome();
 }
 function finishRevoked(){
  if(!revokePending)return;revokePending=false;
  if(!alive())return;
  list().then(()=>alert(Error('Accesso alla campagna non più disponibile.')),alert);
 }
 // Refresh only on an effective change of the signed-in member, never for
 // unrelated participant updates. A mounted game/equipment keeps its own lifecycle.
 function refreshRole(){
  if(!roleRefresh||busy||mounted||!alive()||!cid||view!=='detail')return;
  roleRefresh=false;
  void run(async()=>{meta=null;show(title('Verifica ruolo…')+'<p role="status">Aggiornamento autorizzazioni…</p>');await detail(cid,section);});
 }
 function watchAccess(id){
  stopAccess?.();stopAccess=null;roleRefresh=false;
  const revoke=()=>{
   if(!alive()||cid!==id)return;
   root.BCCampaignOffline?.markRevoked(root.localStorage,uid,id);cardCache=[];members={};records={};meta=null;
   const old=mounted;mounted=null;old?.dispose().catch(()=>{});cid='';stopAccess?.();stopAccess=null;stopPairs();view='list';
   show(title('Le mie campagne')+'<p role="alert">Accesso alla campagna non più disponibile.</p>');
   revokePending=true;if(!busy)finishRevoked();
  };
  const Nav=root.BCCampaignNavigation,prior=Nav.ordinary(meta,actor(),uid),listeners=[];
  let latestMeta=meta,latestMember=actor(),watching=true;
  const valid=()=>watching&&alive()&&cid===id;
  const assess=()=>{
   if(!valid())return;
   const next=Nav.ordinary(latestMeta,latestMember,uid);
   if(['verified','role','admin','owner','delegated','status'].some(k=>prior[k]!==next[k])){roleRefresh=true;refreshRole();}
  };
  stopAccess=()=>{watching=false;for(const stop of listeners.splice(0))stop();};
  const attach=stop=>{if(watching)listeners.push(stop);else stop();};
  attach(cloud.subscribeMembers(id,people=>{
   if(!valid())return;
   if(people?.[uid]?.state!=='active'){revoke();return;}
   latestMember=people[uid];assess();
  },e=>{if(valid()&&permission(e))revoke();}));
  // Same readable metadata path as getMeta; no writes or new rules.
  if(watching&&cloud.subscribeMeta)attach(cloud.subscribeMeta(id,value=>{
   if(!valid())return;latestMeta=value;assess();
  },e=>{if(valid()&&permission(e))revoke();}));
 }
 function formNew(){view='new';show(back()+title('Crea campagna')+`<form data-cloud-form="new"><label>Nome<input name="name" required maxlength="80"></label><label>Modalità<select name="mode"><option value="free">Libera</option><option value="turns">A turni</option>${narrativeVisible()?'<option value="narrative">Narrativa</option>':''}</select></label><label>Numero massimo di giocatori<input name="limit" type="number" min="1" max="20" value="20" required></label><label><input name="founderPlayer" type="checkbox" checked> Partecipo anche come giocatore</label><label><input name="lateJoin" type="checkbox"> Ingresso dopo l’inizio</label><label><input name="spectators" type="checkbox"> Consenti osservatori</label><label><input name="companyApproval" type="checkbox" checked> Richiedi approvazione compagnie</label><label>Compagnie<select name="companies"><option value="both">Nuove o già avviate</option><option value="new">Solo nuove</option><option value="existing">Solo già avviate</option></select></label><label>Visibilità<select name="visibility"><option value="summary">Riepilogo</option><option value="middle">Intermedia</option><option value="full">Completa</option></select></label><p>Nelle campagne a turni puoi configurare e aprire i turni dalla gestione. Il calendario e gli abbinamenti sono disponibili nella gestione dei turni.</p><button class="cp-primary">Crea campagna</button></form>`);}
 function joinForm(code=''){view='join';show(back()+title('Entra con invito')+`<form data-cloud-form="join"><label>Codice o link<input name="code" required value="${esc(code)}"></label><button class="cp-primary">Accetta invito</button></form>`);}
 function opponentHTML(){if(!eligible(uid)||!active())return '<p>Serve una compagnia approvata e una campagna disponibile.</p>';return Object.keys(members).filter(u=>u!==uid&&eligible(u)).map(u=>`<article class="cp-member"><strong>${esc(members[u].name)}</strong><p>${esc(records[u].summary.name)} · ${records[u].summary.rating} pt</p>${!pairReady(u)?'<p>Verifica sfide in corso…</p>':challenges().some(c=>[c.from,c.to].includes(u)&&['requested','accepted'].includes(c.state))?'<p>Sfida già disponibile nelle notifiche.</p>':btn('challenge','Invita a un’amichevole',u,'cp-primary')}</article>`).join('')||'<p>Nessun altro giocatore con compagnia approvata.</p>';}
 async function detail(id,next='overview'){await stopRoom();stopAccess?.();stopAccess=null;stopPairs();view='detail';section=next;cid=id;if(['chronicle','notifications'].includes(section)){meta=null;show(title(section==='chronicle'?'Cronache':'Notifiche')+'<p>Caricamento…</p>');} try{[meta,members]=await Promise.all([cloud.getMeta(id),cloud.getMembers(id)]);}catch(e){if(permission(e)){root.BCCampaignOffline?.markRevoked(root.localStorage,uid,id);await list();throw Error('Accesso alla campagna non più disponibile.');}throw e;}check();if(cid!==id)throw Error('Campagna cambiata o accesso non disponibile.');const model=navigation();if(!model.verified){await list();throw Error('Accesso alla campagna non più disponibile.');}section=root.BCCampaignNavigation.resolve(model,next);watchAccess(id);records={};if(section==='chronicle'){await chronicleLoad();return;}if(section==='notifications'){await notificationLoad();return;}await Promise.all(Object.keys(members).map(async u=>{try{const r=await cloud.getCompany(id,u);if(r)records[u]=r;}catch(e){if(!permission(e))throw e;}}));check();if(cid!==id)throw Error('Campagna cambiata o accesso non disponibile.');rankingVersions={};if(section==='battles'){rankingVersions=(await cloud.getRankingConfig(id)).versions||{};turnCalendar=meta.mode==='turns'?await cloud.getTurnCalendar(id):[];check();if(cid!==id)throw Error('Campagna cambiata o accesso non disponibile.');}const own=records[uid];
  const intro=back()+(section==='overview'?`<div class="cp-campaign-intro"><img src="${campaignArt}cover.jpg" alt="" width="1100" height="619"><strong>${esc(meta.name)}</strong></div>`:'')+title(section==='company'?'La mia compagnia':section==='manage'?'Gestione campagna':section==='battles'?'Incontri':section==='ranking'?'Classifica':'Panoramica campagna')+`<p class="cp-state">${statusLabel[meta.status]} · ${meta.mode==='free'?'Libera':'A turni'}</p>`;
  if(section==='delegations'){await companyChanges();
  }else if(section==='company'){
   await companyView(id,intro,own);
  }else if(section==='manage'){
   const terminal=['concluded','archived'].includes(meta.status),info=admin()&&!terminal?await cloud.getClosureInfo(cid):null;check();if(cid!==id)throw Error('Campagna cambiata o accesso non disponibile.');
   const archiveTools=terminal&&founder()?btn('exportArchive','Esporta archivio JSON')+'<p>Archivio storico, non importabile come ripristino. Include dati di gioco condivisi e copie ufficiali; non include credenziali, inviti, backup personali o stanze temporanee.</p>'+(meta.status==='archived'?btn('deletionInfo','Eliminazione definitiva: verifica disponibilità'):''):'';
   const recoveryTools=admin()&&!founder()?btn('recoverOwner','Recupera proprietà se account fondatore chiuso'):'';
   const closeTools=info?'<h3>Conclusione campagna</h3><p>'+info.pending+' compagnie con incontri ufficiali ancora impegnati.</p>'+(info.pending?btn('forceClose','Forza chiusura campagna','','cp-primary'):btn('normalClose','Concludi campagna')):'';
   const closureNote=meta.closure?'<p><strong>Chiusura forzata</strong> · '+esc(members[meta.closure.by]?.name||'Amministratore')+' · '+esc(new Date(meta.closure.at).toLocaleString('it-IT'))+' · '+esc(meta.closure.reason)+'</p>':'';
   const tile=(action,label,art)=>`<button type="button" class="cp-admin-tile" data-cloud="${action}" data-id=""><img src="${campaignArt}${art}.jpg" alt="" width="374" height="350" draggable="false"><span>${esc(label)}</span></button>`;
   const panel=(name,contents)=>`<section class="cp-admin-panel"><h3>${esc(name)}</h3>${contents}</section>`;
   const tiles=contents=>`<div class="cp-admin-tiles">${contents}</div>`;
   const actions=contents=>contents?`<div class="cp-admin-actions">${contents}</div>`:'';
   const fold=(name,contents,cls='')=>contents?`<details class="cp-admin-fold ${cls}"${cls==='cp-admin-critical'?' open':''}><summary>${esc(name)}</summary><div class="cp-admin-fold-body">${contents}</div></details>`:'';
   const pendingCount=Object.entries(members).filter(([u])=>records[u]?.state==='pending'&&admin()&&u!==uid&&active()).length;
   const people=Object.entries(members).map(([u,m])=>{
    const r=records[u];
    const approval=r&&r.state==='pending'&&admin()&&u!==uid&&active()?btn('approve','Approva',u,'cp-primary')+btn('reject','Rifiuta',u):'';
    const role=founder()&&u!==uid&&['player','organizer'].includes(m.kind)&&m.state==='active'&&active()?btn(m.admin?'revokeAdmin':'appoint',m.admin?'Revoca admin':'Nomina admin',u):'';
    const transfer=founder()&&active()&&u!==uid&&m.admin&&m.state==='active'?btn('transferOwnership','Trasferisci proprietà',u):'';
    const departure=u!==uid&&canDepart(u)?btn('memberDeparture','Espelli partecipante',u):'';
    return `<article class="cp-member cp-admin-member"><div class="cp-admin-member-head"><strong>${esc(m.name)}${u===uid?' (tu)':''}</strong>${r?`<span class="cp-admin-badge" data-company-state="${esc(r.state)}">${esc(statusLabel[r.state]||r.state)}</span>`:''}</div><p class="cp-admin-muted">${m.kind==='player'?'Giocatore':m.kind==='observer'?'Osservatore':'Organizzatore'} · ${u===meta.owner?'Fondatore · ':m.admin?'Admin · ':''}${esc(({active:'Attivo',withdrawn:'Ritirato',expelled:'Espulso'})[m.state]||m.state)}</p>${m.departure?'<p>'+esc(new Date(m.departure.at).toLocaleString('it-IT'))+' · '+esc(members[m.departure.by]?.name||'Partecipante storico')+'</p>':''}${m.state==='expelled'&&m.reason?'<p>Motivazione: '+esc(m.reason)+'</p>':''}${r?`<p>${esc(r.summary.name)} · ${r.summary.rating} pt</p>`:''}${actions(approval)}${fold('Azioni amministrative',actions(role+transfer+departure),'cp-admin-member-fold')}</article>`;
   }).join('');
   const organisation=meta.mode==='turns'?tile('turnsPanel','Gestione turni','overview'):'';
   const invitations=admin()&&active()?tile('invite','Genera invito condivisibile','join'):'';
   const activation=admin()&&meta.status==='preparation'?btn('activate','Avvia campagna','','cp-primary'):admin()&&meta.status==='suspended'?btn('activate','Riattiva campagna','','cp-primary'):'';
   const rules=tile('rankingConfig','Regolamento campagna','manage')+tile('scenarioCatalogue','Libreria scenari','battles')+(admin()&&root.BCCampaignRanking?tile('rankingPreview','Simula classifica','ranking'):'');
   const critical=closeTools+recoveryTools+(founder()&&meta.status==='concluded'?btn('archive','Archivia campagna'):'');
   show(intro+`<div class="cp-admin-layout"><div class="cp-admin-stack">`+
    (organisation||activation?panel('Organizzazione e incontri',tiles(organisation)+actions(activation)):'')+
    panel('Regole e scenari',tiles(rules))+
    panel('Convalide e rettifiche',tiles(tile('companyChanges','Rettifiche e sostituzioni','company')))+
    `</div><div class="cp-admin-stack">`+
    panel('Partecipanti e inviti',tiles(invitations)+(pendingCount?`<p class="cp-admin-badge" data-company-state="pending">${pendingCount} da approvare</p>`:'')+`<div class="cp-admin-members">${people||'<p>Nessun partecipante.</p>'}</div>`)+
    (closureNote?panel('Storico conclusione',closureNote):'')+
    (archiveTools?panel('Archivio campagna',archiveTools):'')+
    fold('Proprietà e conclusione',critical,'cp-admin-critical')+
    '</div></div>');
  }else if(section==='ranking'){
   await rankingLive(intro);
  }else if(section==='battles'){
   show(intro+(meta.mode==='turns'?'<section class="cp-friendly"><h3>Calendario e turni</h3>'+btn('turnsPanel','Consulta turni')+'</section>':'')+`<section class="cp-friendly"><h3>Battaglie ufficiali</h3><p>Concorda un incontro e prepara le compagnie. Una sola prenotazione ufficiale per compagnia.</p><div data-official></div></section><section class="cp-friendly"><h3>Battaglia amichevole</h3><p>Nessuna progressione o modifica ufficiale.</p>${eligible(uid)&&active()?btn('offline','Amichevole offline','','cp-primary')+'<h3>Amichevole online</h3><div data-cloud-opponents></div>':'<p>Per giocare serve una compagnia approvata.</p>'}<div data-cloud-challenges></div></section>`);paintChallenges();watchPairs();paintOfficial();watchOfficial();
  }else {
   const closureNote=meta.closure?'<p><strong>Chiusura forzata</strong> · '+esc(members[meta.closure.by]?.name||'Amministratore')+' · '+esc(new Date(meta.closure.at).toLocaleString('it-IT'))+' · '+esc(meta.closure.reason)+'</p>':'';
   const people=Object.entries(members).map(([u,m])=>'<article class="cp-member"><strong>'+esc(m.name)+(u===uid?' (tu)':'')+'</strong><p>'+esc(({player:'Giocatore',observer:'Osservatore',organizer:'Organizzatore'})[m.kind]||'Partecipante')+' · '+esc(({active:'Attivo',withdrawn:'Ritirato',expelled:'Espulso'})[m.state]||m.state)+(u===meta.owner?' · Fondatore':m.admin?' · Admin':'')+'</p></article>').join('');
   show(intro+'<div class="cp-overview-grid"><article class="cp-member"><h3>Situazione campagna</h3><p>'+esc(statusLabel[meta.status])+'</p><p>'+esc(model.roleLabel)+'</p>'+closureNote+'</article><article class="cp-member"><h3>Regolamento e scenari</h3>'+btn('rankingConfig','Consulta regolamento')+btn('scenarioCatalogue','Libreria scenari')+'</article><article class="cp-member"><h3>Partecipanti</h3><p>'+Object.values(members).filter(m=>m.state==='active'&&m.kind==='player').length+' giocatori attivi</p><details class="cp-admin-fold"><summary>Consulta partecipanti</summary>'+people+'</details>'+(canDepart(uid)?btn('memberDeparture','Ritirati dalla campagna',uid):'')+'</article></div>');
  }
 }
 async function companyChanges(){
  stopPairs();view='companyChanges';[meta,members]=await Promise.all([cloud.getMeta(cid),cloud.getMembers(cid)]);check();
  const model=navigation();section=root.BCCampaignNavigation.resolve(model,section);if(!['company','manage','delegations'].includes(section)){await detail(cid,'overview');return;}const ownScope=section==='company',adminScope=section==='manage',delegateScope=section==='delegations';
  const editable=active(),eligibleIds=Object.keys(members).filter(u=>members[u].state==='active'&&members[u].kind==='player');
  const current={};await Promise.all(eligibleIds.map(async u=>{try{current[u]=await cloud.getCompany(cid,u);}catch(e){if(!permission(e))throw e;}}));check();
  const controls=editable&&admin()&&(adminScope||ownScope)?(adminScope?'<p>Sostituzione: '+(meta.replacementAllowed?'consentita':'non consentita')+'</p>'+btn('replacementToggle',meta.replacementAllowed?'Disabilita sostituzione':'Consenti sostituzione'):'')+'<h3>Rettifiche</h3>'+eligibleIds.filter(u=>current[u]?.state==='approved'&&(ownScope?u===uid:u!==uid)).map(u=>'<article class="cp-member"><strong>'+esc(members[u].name+(u===uid?' (tu)':''))+'</strong><p>'+esc(current[u].summary.name)+' · R'+current[u].revision+'</p>'+btn('companyCorrection','Proponi rettifica',u)+'</article>').join(''):'';
  const replace=ownScope&&editable&&meta.replacementAllowed&&current[uid]?.state==='approved'?btn('companyReplacement','Richiedi sostituzione da armata personale','','cp-primary'):'';
  const rows=Object.entries(meta.changes||{}).filter(([,e])=>ownScope?e.target===uid:adminScope?e.target!==uid:delegateScope&&e.delegate===uid&&!e.delegateRevoked&&!e.decision&&e.target!==uid).sort((a,b)=>b[1].at-a[1].at).map(([op,e])=>{
   const access=admin()||uid===e.target||uid===e.delegate&&!e.delegateRevoked&&!e.decision;
   return '<article class="cp-member"><strong>'+esc(e.kind==='replacement'?'Sostituzione':'Rettifica')+' · '+esc(members[e.target]?.name||'Partecipante storico')+'</strong><p>R'+e.rev+' · '+esc(e.reason)+'</p><p>'+esc(members[e.by]?.name||'Partecipante storico')+' · '+esc(e.decision?e.decision.state==='approved'?'Approvata':'Rifiutata':'In attesa')+'</p>'+(e.delegate?'<p>Delegato: '+esc(members[e.delegate]?.name||'Partecipante storico')+(e.delegateRevoked?' · revocato':'')+'</p>':'')+(access?btn('companyInspect','Dettagli richiesta',op):'')+(founder()&&editable&&e.delegate&&!e.delegateRevoked&&!e.decision?btn('companyRevoke','Revoca delega',op):'')+'</article>';
  });
  show(btn('refresh','Torna alla campagna')+title('Rettifiche e sostituzioni')+btn('companyChanges','Aggiorna richieste')+'<p>Ogni richiesta è legata a una revisione. Non modifica la compagnia fino alla decisione; gli incontri prenotati bloccano l’applicazione.</p><div class="cp-sub-layout'+(!controls&&!replace?' cp-sub-single':'')+'">'+(controls||replace?'<section class="cp-sub-panel cp-sub-operations"><h3>Gestione compagnie</h3>'+controls+replace+'</section>':'')+'<section class="cp-sub-panel"><h3>Richieste e storico</h3><div class="cp-sub-list">'+(rows.join('')||'<p>Nessuna richiesta.</p>')+'</div></section></div>');
 }
 async function companyChangeForm(target,kind){
  const old=await cloud.getCompany(cid,target);if(!old||old.state!=='approved'||!active())throw Error('Compagnia non disponibile.');
  let contents='';
  if(kind==='correction'){
   if(!admin())throw Error('Operazione riservata agli amministratori.');
   const base=await cloud.getRoster(cid,target);
   contents='<label>Nome compagnia<input name="name" required maxlength="60" value="'+esc(base.name)+'"></label><label>Rating corretto<input name="rating" type="number" min="0" max="1000000" required value="'+old.summary.rating+'"></label><label>Influenza<input name="influence" type="number" min="0" max="100000" value="'+base.data.infl+'"></label><label>Oro<input name="gold" type="number" min="0" max="100000" value="'+(base.data.oro??0)+'"></label><details><summary>Modifica avanzata dei dati del roster</summary><p>Modifica i campi necessari, per esempio XP, ferite o equipaggiamento. Non inserire dati personali; non alterare la fazione.</p><label>Dati roster<textarea name="roster" rows="12" required>'+esc(JSON.stringify(base.data,null,2))+'</textarea></label></details>';
  }else{
   const src=rosterSource();contents='<p>Nuova copia: '+esc(src.summary.name)+' · '+esc(src.summary.faction)+' · '+src.summary.rating+' pt</p><p>La vecchia compagnia viene conservata nello storico. I punti seguono il regolamento vigente.</p><label>Origine<select name="origin">'+(meta.companies!=='existing'?'<option value="new">Nuova</option>':'')+(meta.companies!=='new'?'<option value="existing">Già avviata</option>':'')+'</select></label>';
  }
  const delegates=founder()?'<label>Delegato facoltativo per questa sola richiesta<select name="delegate"><option value="">Nessuno (altro amministratore)</option>'+Object.entries(members).filter(([u,m])=>u!==uid&&u!==target&&m.kind==='player'&&m.state==='active').map(([u,m])=>'<option value="'+esc(u)+'">'+esc(m.name)+'</option>').join('')+'</select></label>':'';
  show(btn('companyChanges','Torna alle richieste')+title(kind==='replacement'?'Richiesta sostituzione':'Rettifica compagnia')+'<p>Revisione corrente R'+old.revision+'</p><form data-cloud-form="companyChange" data-kind="'+kind+'" data-id="'+esc(target)+'" data-revision="'+old.revision+'">'+contents+delegates+'<label>Motivazione<textarea name="reason" maxlength="240" required></textarea></label><label><input type="checkbox" name="confirm" required> Confermo la proposta.</label><button class="cp-primary">Registra richiesta</button></form>');
  if(kind==='correction'){
   const f=body.querySelector('form[data-cloud-form=companyChange]');for(const [field,key] of [['influence','infl'],['gold','oro']])f.elements[field].addEventListener('change',()=>{try{const data=JSON.parse(f.elements.roster.value);data[key]=Number(f.elements[field].value);f.elements.roster.value=JSON.stringify(data,null,2);}catch{}});
  }
 }
 async function inspectCompanyChange(op){
  const e=meta.changes?.[op];if(!e)throw Error('Richiesta non disponibile.');
  const p=await cloud.getChangePayload(cid,op);if(!p)throw Error('Dati non disponibili.');
  const prev=JSON.parse(p.before),next=JSON.parse(p.after),can=active()&&!e.decision&&uid!==e.target&&(admin()||uid===e.delegate&&!e.delegateRevoked);
  const review=can?'<form data-cloud-form="companyDecision" data-id="'+esc(op)+'"><label>Decisione<select name="state" required><option value="approved">Approva</option><option value="rejected">Rifiuta</option></select></label><label>Motivazione<textarea name="reason" maxlength="240" required></textarea></label><label><input type="checkbox" name="confirm" required> Confermo la decisione definitiva.</label><button class="cp-primary">Registra decisione</button></form>':'';
  show(btn('companyChanges','Torna alle richieste')+title('Dettagli richiesta')+'<p>'+esc(e.reason)+' · R'+e.rev+'</p><div class="cp-member-grid"><article class="cp-member"><h3>Prima</h3><p>'+esc(prev.name)+' · Influenza '+prev.data.infl+' · Oro '+(prev.data.oro??0)+'</p><details><summary>Roster precedente</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(JSON.stringify(prev.data,null,2))+'</pre></details></article><article class="cp-member"><h3>Dopo</h3><p>'+esc(next.name)+' · Influenza '+next.data.infl+' · Oro '+(next.data.oro??0)+' · Rating '+p.summary.rating+'</p><details><summary>Roster proposto</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(JSON.stringify(next.data,null,2))+'</pre></details></article></div>'+review);
 }
 async function turnsPanel(message=''){
  if(meta?.mode!=='turns')throw Error('Funzione disponibile solo nelle campagne a turni.');
  stopPairs();view='turns';section=section==='manage'?'manage':'battles';
  const [fresh,people,state,fixtures,eligiblePlayers,calendarRows]=await Promise.all([cloud.getMeta(cid),cloud.getMembers(cid),cloud.getTurns(cid),cloud.getTurnFixtures(cid),cloud.getTurnEligible(cid),cloud.getTurnCalendar(cid)]);check();meta=fresh;members=people;
  const cfg=state.settings,current=state.head?state.rounds[state.head.id]:null,canEdit=section==='manage'&&admin()&&active(),canOperate=section==='manage'&&admin()&&meta.status==='active';
  const modes=[['free','Liberi'],['manual','Manuali'],['random','Casuali']];
  const pairingLabel=k=>modes.find(([v])=>v===k)?.[1]||'Non disponibile';
  const config=cfg?'<p>Abbinamenti: <strong>'+esc(pairingLabel(cfg.pairing))+'</strong> · Battaglie per giocatore: <strong>'+esc(cfg.battles)+'</strong> · Configurazione V'+esc(cfg.revision)+'</p>':'<p>Configurazione non ancora pubblicata.</p>';
  const settings=canEdit?'<form data-cloud-form="turnSettings" data-revision="'+esc(cfg?.revision||0)+'"><label>Modalità abbinamenti<select name="pairing">'+modes.map(([v,t])=>'<option value="'+v+'"'+(v===(cfg?.pairing||'free')?' selected':'')+'>'+t+'</option>').join('')+'</select></label><label>Battaglie per giocatore per turno<input name="battles" type="number" min="1" max="20" required value="'+esc(cfg?.battles||1)+'"></label><p>Le modifiche valgono dal prossimo turno e non alterano quelli già aperti.</p><button class="cp-primary">Salva configurazione turni</button></form>':'';
  const open=canOperate&&cfg&&(!state.head||current?.closed)?'<form data-cloud-form="turnOpen" data-revision="'+esc(cfg.revision)+'" data-id="'+esc(state.head?.id||'')+'"><label><input type="checkbox" name="confirm" required> Confermo l’apertura del prossimo turno</label><button class="cp-primary">Apri turno '+esc((state.head?.seq||0)+1)+'</button></form>':'';
  const currentFixtures=fixtures[state.head?.id]||{},hasFixtures=Object.keys(currentFixtures.games||{}).length>0||Object.keys(currentFixtures.offers||{}).length>0;
  const unresolved=calendarRows.filter(g=>g.current&&g.b&&!g.result&&!g.decision).length;
  const close=canOperate&&current&&!current.closed?(unresolved?'<p>'+unresolved+' incontri da risolvere prima della chiusura.</p>':'<form data-cloud-form="turnClose" data-id="'+esc(state.head.id)+'"><label>Motivazione chiusura turno<textarea name="reason" maxlength="240" required></textarea></label><p>Le proposte libere non accettate scadono. I risultati e lo storico restano invariati.</p><label><input type="checkbox" name="confirm" required> Confermo la chiusura definitiva del turno</label><button>Chiudi turno</button></form>'):'';
  const date=v=>esc(new Date(v).toLocaleString('it-IT'));
  const person=id=>esc(people[id]?.name||'Amministratore');
  const tid=state.head?.id,canPlan=meta.status==='active'&&current&&!current.closed,remaining=(r,u,t)=>Math.max(0,t.battles-Object.keys(r.slots?.[u]||{}).length);
  const localDate=v=>{if(!v)return '';const d=new Date(v);return new Date(v-d.getTimezoneOffset()*60000).toISOString().slice(0,16);};
  const dateInput=v=>'<label>Data e ora (facoltative)<input type="datetime-local" name="scheduled" value="'+esc(localDate(v))+'"></label>';
  const entries=(r,t)=>eligiblePlayers.filter(u=>remaining(r,u,t)>0);
  const options=ids=>ids.map(u=>'<option value="'+esc(u)+'">'+person(u)+'</option>').join('');
  const forms=()=>{if(!canPlan)return '';const available=entries(currentFixtures,current);
   if(current.pairing==='manual'&&canOperate&&available.length>=2)return '<form data-cloud-form="turnManual" data-id="'+esc(tid)+'"><label>Primo giocatore<select name="a">'+options(available)+'</select></label><label>Secondo giocatore<select name="b">'+options(available.slice(1).concat(available.slice(0,1)))+'</select></label>'+dateInput(0)+'<button class="cp-primary">Aggiungi incontro</button></form>';
   if(current.pairing==='random'&&canOperate&&!Object.keys(currentFixtures.games||{}).length&&eligiblePlayers.length>=2)return '<form data-cloud-form="turnRandom" data-id="'+esc(tid)+'"><p>Sorteggia tutti i posti del turno. Ove possibile evita rivincite; con giocatori dispari distribuisce i riposi senza assegnare punti.</p><label><input name="confirm" type="checkbox" required> Confermo il sorteggio definitivo</label><button class="cp-primary">Sorteggia abbinamenti</button></form>';
   if(current.pairing==='free'&&section==='battles'&&available.includes(uid)&&available.some(u=>u!==uid))return '<form data-cloud-form="turnOffer" data-id="'+esc(tid)+'"><label>Avversario<select name="to">'+options(available.filter(u=>u!==uid))+'</select></label>'+dateInput(0)+'<button class="cp-primary">Proponi abbinamento</button></form>';
   return '';
  };
  const offers=section==='battles'&&canPlan&&current.pairing==='free'?Object.entries(currentFixtures.offers||{}).filter(([u,o])=>u===uid||o.to===uid).map(([u,o])=>'<article class="cp-member" data-turn-offer="'+esc(u)+'"><strong>'+person(u)+' → '+person(o.to)+'</strong><p>'+ (o.date?date(o.date):'Data da concordare')+' · In attesa</p>'+(o.to===uid?btn('turnAccept','Accetta abbinamento',u,'cp-primary'):'')+btn('turnWithdraw',u===uid?'Ritira proposta':'Rifiuta abbinamento',u)+'</article>').join(''):'';
  const calendar=(id,t)=>{const r=fixtures[id]||{},live=canPlan&&id===tid,gs=Object.entries(r.games||{}).sort((a,b)=>(a[1].date||Infinity)-(b[1].date||Infinity)||a[1].sa-b[1].sa);
   const usage=live?'<p>'+eligiblePlayers.length+' compagnie idonee</p><div class="cp-member-grid">'+eligiblePlayers.map(u=>'<article class="cp-member"><strong>'+person(u)+'</strong><p>Posti usati: '+(t.battles-remaining(r,u,t))+'/'+t.battles+'</p></article>').join('')+'</div>':'';
   const cards=gs.map(([gid,g])=>{const row=calendarRows.find(x=>x.fixtureId===gid&&x.turnId===id),status=({scheduled:'Da disputare',linked:'Incontro collegato',pending:'Proposta in attesa',accepted:'Concordato',reserved:'Prenotato',retry:'Proposta annullata o rifiutata',confirmed:'Risultato confermato',decided:'Non disputato · Decisione amministrativa'})[row?.status]||'Da disputare';
   const mine=section==='battles'&&[g.a,g.b].includes(uid)&&g.b&&eligiblePlayers.includes(uid),actions=live&&mine&&['scheduled','retry'].includes(row?.status)?btn('turnOfficialForm','Concorda scenario e incontro',gid,'cp-primary'):mine&&g.link?btn('turnBattles','Vai a battaglie'):'';return '<article class="cp-member" data-turn-fixture="'+esc(gid)+'"><strong>'+person(g.a)+(g.b?' — '+person(g.b):' · Riposo')+'</strong><p>'+ (g.b?(g.date?date(g.date):'Data da concordare')+' · '+esc(status):'Nessun punto assegnato')+'</p><p>Posto '+esc(g.sa)+(g.b?' / '+esc(g.sb):'')+'</p>'+(row?.result?'<p>PV '+esc(row.result.from===g.a?row.result.scoreFrom:row.result.scoreTo)+' – '+esc(row.result.from===g.a?row.result.scoreTo:row.result.scoreFrom)+'</p>':'')+actions+(live&&canOperate&&g.b&&!row?.result&&!g.decision&&row?.status!=='reserved'?'<form data-cloud-form="turnDate" data-id="'+esc(id)+'" data-game="'+esc(gid)+'">'+dateInput(g.date)+'<label>Motivazione proroga<input name="reason" maxlength="240" required></label><p>Una proposta precedente diventerà inattiva. Per una prenotazione già attiva serve prima l’annullamento reciproco.</p><button>Salva data</button></form>':'')+(g.decision?'<p>'+esc(g.decision.reason)+' · '+person(g.decision.by)+' · '+date(g.decision.at)+'</p>':'')+Object.values(g.dateHistory||{}).sort((a,b)=>b.at-a.at).map(h=>'<p>Proroga: '+(h.from?date(h.from):'Da concordare')+' → '+(h.to?date(h.to):'Da concordare')+' · '+esc(h.reason)+' · '+person(h.by)+'</p>').join('')+(live&&canOperate&&g.b&&!g.decision&&!row?.result&&row?.status!=='reserved'?'<form data-cloud-form="turnDecision" data-id="'+esc(id)+'" data-game="'+esc(gid)+'"><label>Motivazione incontro non disputato<textarea name="reason" maxlength="240" required></textarea></label><label><input type="checkbox" name="confirm" required> Confermo decisione definitiva, nessun punto automatico</label><button>Registra non disputato</button></form>':'')+'</article>';}).join('');
   return '<section class="cp-friendly cp-sub-calendar"><h3>Calendario turno '+esc(t.seq)+'</h3>'+usage+(live?forms()+offers:'')+'<div class="cp-member-grid">'+(cards||'<p>Nessun incontro in calendario.</p>')+'</div></section>';
  };
  const rows=Object.entries(state.rounds).sort((a,b)=>b[1].seq-a[1].seq).map(([id,t])=>'<article class="cp-member" data-turn="'+esc(id)+'"><h4>Turno '+esc(t.seq)+'</h4><p class="cp-state">'+(t.closed?'Chiuso':meta.status==='suspended'?'Aperto · Campagna sospesa':['concluded','archived'].includes(meta.status)?'Aperto alla conclusione della campagna':'Aperto')+'</p><p>'+esc(pairingLabel(t.pairing))+' · '+esc(t.battles)+' battaglie per giocatore · Configurazione V'+esc(t.revision)+'</p><p>Apertura: '+date(t.at)+' · '+person(t.by)+'</p>'+(t.closed?'<p>Chiusura: '+date(t.closed.at)+' · '+person(t.closed.by)+'</p><p>'+esc(t.closed.reason)+'</p>':'')+'</article>').join('');
  const calendars=Object.entries(state.rounds).sort((a,b)=>b[1].seq-a[1].seq).map(([id,t])=>calendar(id,t)).join('');
  show(btn('refresh',section==='manage'?'Torna alla gestione':'Torna agli incontri')+title('Turni della campagna')+btn('turnsPanel','Aggiorna turni')+(message?'<p role="status">'+esc(message)+'</p>':'')+'<div class="cp-sub-layout'+(!calendars?' cp-sub-single':'')+'"><div class="cp-sub-stack"><section class="cp-friendly"><h3>Configurazione prossimi turni</h3>'+config+settings+'</section><section class="cp-friendly"><h3>Turni e storico</h3>'+(!canOperate&&admin()&&meta.status==='preparation'?'<p>Avvia la campagna per aprire il primo turno.</p>':'')+'<p>Gli incontri ufficiali si avviano dal calendario. I punti sono registrati soltanto dopo la doppia conferma. Per chiudere il turno risolvi gli incontri pendenti e completa i dopobattaglia. Le decisioni sugli incontri non disputati non assegnano punti.</p>'+open+close+'<div class="cp-member-grid">'+(rows||'<p>Nessun turno aperto.</p>')+'</div></section></div>'+(calendars?'<div class="cp-sub-stack">'+calendars+'</div>':'')+'</div>');
 }
 async function companyView(id,intro,own){
  if(!player(uid)){show(intro+'<p>Riservata ai giocatori iscritti.</p>');return;}
  if(!own||own.state!=='approved'){
   show(intro+'<p>'+esc(own?statusLabel[own.state]:'Nessuna compagnia iscritta.')+'</p>'+(own?.reason?'<p>'+esc(own.reason)+'</p>':'')+(active()&&(!own||own.state==='rejected')?(canFound()?btn('foundCompany','Crea compagnia da zero','','cp-primary'):'')+btn('enroll','Iscrivi armata personale selezionata')+importButton():''));
   return;
  }
  const roster=await cloud.getRoster(id);check();if(cid!==id)throw Error('Campagna cambiata o accesso non disponibile.');
  const d=roster.data;
  let editable=false;if(typeof editEquipment==='function'&&active()){try{editable=(await cloud.getOfficialLock(id))==null;}catch{editable=false;}}check();if(cid!==id)throw Error('Campagna cambiata.');
  const unit=u=>'<article class="cp-member cp-roster-unit"><h4>'+esc(u.name||u.model)+'</h4><p>'+esc(u.model)+(u.rank?' · '+esc(u.rank):'')+'</p><p>XP: '+esc(u.xp||0)+(u.miss?' · Assente':'')+'</p><p><strong>Equipaggiamento:</strong> '+esc(['bw','aw','eq'].flatMap(k=>u.g?.[k]||[]).filter(x=>typeof x==='string'&&x).join(' · ')||'—')+'</p></article>';
  const group=(label,units)=>'<section class="cp-roster-group"><h3>'+label+'</h3><div class="cp-member-grid">'+(units.filter(u=>u.model).map(unit).join('')||'<p>Nessun personaggio.</p>')+'</div></section>';
  show(intro+'<section class="cp-member cp-company-summary"><h3>'+esc(roster.name)+'</h3><p>'+esc(own.summary.faction)+' · '+esc(own.summary.rating)+' pt · Revisione '+esc(own.revision)+'</p><p>Influenza: '+esc(d.infl)+' · Oro: '+esc(d.oro??0)+'</p><p class="cp-state">'+(editable?'Equipaggiamento modificabile online. XP, statistiche e risorse gestiti dalle regole.':'Consultazione · Modifiche non disponibili per questa compagnia o connessione.')+'</p>'+btn('companyInspection','Apri schede complete','','cp-primary')+(editable?btn('companyEquipment','Modifica equipaggiamento','','cp-primary'):'')+btn('ownHistory','Storico della compagnia')+btn('exportCompany','Esporta compagnia JSON')+btn('companyChanges','Rettifiche e sostituzioni')+'</section>'+group('Eroi',d.h)+group('Truppe',d.t));
 }
 async function companyInspection(edit=false){
  if(!player(uid))throw Error('Riservata ai giocatori iscritti.');
  const id=cid,copy=await cloud.friendlyCopy(id),roster=await cloud.getRoster(id),current=await cloud.getCompany(id);
  if(edit&&(typeof editEquipment!=='function'||!['active','preparation'].includes((await cloud.getMeta(id))?.status)||(await cloud.getOfficialLock(id))!=null||root.navigator.onLine===false))throw Error('Modifica non disponibile: verifica connessione, stato e incontri ufficiali.');
  check();if(cid!==id||current?.state!=='approved'||current.revision!==copy.sourceRevision)throw Error('Compagnia aggiornata durante il recupero. Riprova.');
  await stopRoom();check();if(cid!==id)throw Error('Campagna cambiata.');
  view=edit?'equipment':'inspection';section='company';show('<div class="cp-game-toolbar"><div><strong>La mia compagnia</strong><small>'+(edit?'Modifica equipaggiamento online':'Consultazione')+' · Revisione iniziale '+esc(copy.sourceRevision)+'</small></div>'+btn('refresh','Torna alla compagnia')+'</div><iframe class="cp-friendly-frame" title="Schede originali della compagnia" sandbox="allow-scripts" referrerpolicy="no-referrer" hidden></iframe>');
  const frame=body.querySelector('iframe'),input={...copy,prior:roster.prior};
  mounted=edit?await root.BCCampaignFriendlyMount.mountEquipment(frame,input,{commit:async(revision,operation)=>{
    check();if(cid!==id||view!=='equipment'||!frame.isConnected||root.navigator.onLine===false)throw Error('Modifica non disponibile.');
    const result=await editEquipment(id,revision,operation);check();if(cid!==id||view!=='equipment'||!frame.isConnected)throw Error('Salvataggio da verificare riaprendo la compagnia.');
    return result;
  }}):await root.BCCampaignFriendlyMount.mountInspection(frame,input);
 }
 async function ownHistory(){
  stopPairs();view='history';section='company';
  const roster=await cloud.getRoster(cid);check();
  const rows=roster.prior.battles,previous=roster.data.previousCampaignRecords?.battles||[];
  const renderRows=rows=>rows.length?rows.map(r=>'<article class="cp-member"><strong>'+esc(r.scenario||'Battaglia ufficiale')+'</strong><p>'+esc(r.result==='w'?'Vittoria':r.result==='l'?'Sconfitta':'Pareggio')+' · PV '+esc(r.score?.join(' – '))+'</p><p>'+esc(r.date?new Date(r.date).toLocaleDateString('it-IT'):'')+' · XP '+esc(r.xp??0)+' · Influenza '+esc(r.influence??0)+'</p></article>').join(''):'<p>Nessuna battaglia registrata.</p>';
  show(btn('refresh','Torna alla campagna')+title('Storico della compagnia')+'<p>'+esc(roster.name)+'</p><h3>Campagna attuale</h3>'+renderRows(rows)+(previous.length?'<h3>Storico precedente (non valido per la classifica)</h3>'+renderRows(previous):''));
 }
 async function invite(){view='invite';section='manage';stopPairs();show(btn('refresh','Torna alla campagna')+title('Invito condivisibile')+`<form data-cloud-form="invite"><label>Ruolo<select name="kind"><option value="player">Giocatore</option>${meta.spectators?'<option value="observer">Osservatore</option>':''}</select></label><label>Utilizzi<input name="maxUses" type="number" min="1" max="20" value="20" required></label><label>Validità (giorni)<input name="days" type="number" min="1" max="30" value="7" required></label><button class="cp-primary">Genera codice</button></form>`);}
 function foundCompany(){
  if(!canFound())throw Error('Fondazione non disponibile.');
  stopPairs();view='foundCompany';section='company';
  const options=foundation.catalog().map(f=>'<option value="'+esc(f.id)+'">'+esc(f.name)+'</option>').join('');
  show(btn('refresh','Torna alla compagnia')+title('Crea compagnia da zero')+'<form data-cloud-form="foundFaction"><label>Fazione<select name="faction" required>'+options+'</select></label><button class="cp-primary">Scegli eroi</button></form>');
 }
 function foundFaction(faction){
  if(!canFound()||!foundation.catalog().some(f=>f.id===faction))throw Error('Fazione non disponibile.');
  const result=foundation.options(faction),troops=result.troops.filter(t=>t.eligible);
  if(troops.length<3)throw Error('Fondazione non disponibile.');
  const opts=troops.map(t=>'<option value="'+esc(t.index)+'">'+esc(t.model)+' · '+esc(t.index+1)+'</option>');
  view='foundCompany';
  show(btn('foundCompany','Cambia fazione')+btn('refresh','Annulla')+title('Fonda compagnia')+'<form data-cloud-form="foundConfirm" data-id="'+esc(faction)+'"><label>Nome compagnia<input name="name" maxlength="60" required></label>'+['Leader','Sargente I','Sargente II'].map((role,i)=>'<fieldset><legend>'+role+'</legend><label>Modello<select name="index'+i+'" required>'+opts.map((x,j)=>i===j?x.replace('<option ','<option selected '):x).join('')+'</select></label><label>Nome (facoltativo)<input name="name'+i+'" maxlength="60"></label><label>Path<select name="path'+i+'" required>'+result.paths.map(p=>'<option value="'+esc(p)+'">'+esc(p)+'</option>').join('')+'</select></label></fieldset>').join('')+'<p>La nuova compagnia sarà indipendente dalle armate personali.</p><label><input type="checkbox" name="confirm" required> Confermo la fondazione.</label><button class="cp-primary">Fonda e iscrivi</button></form>');
 }
 function enroll(){if(!player(uid)||!active())throw Error('Iscrizione non disponibile.');view='enroll';section='company';stopPairs();const src=rosterSource();show(btn('refresh','Torna alla campagna')+title('Iscrivi copia indipendente')+`<p>${esc(src.summary.name)} · ${esc(src.summary.faction)} · ${src.summary.rating} pt</p><form data-cloud-form="enroll"><label>Origine<select name="origin">${meta.companies!=='existing'?'<option value="new">Nuova</option>':''}${meta.companies!=='new'?'<option value="existing">Già avviata</option>':''}</select></label><button class="cp-primary">Iscrivi copia</button></form>`);}
 function enrollFile(){
  if(!canImport())throw Error('Iscrizione da file non disponibile.');
  stopPairs();view='enrollFile';section='company';
  show(btn('refresh','Torna alla campagna')+title('Importa compagnia da JSON')+'<p>Seleziona un file con una sola compagnia. Verrà creata una nuova copia indipendente; le battaglie precedenti non assegnano punti a questa campagna.</p><form data-cloud-form="enrollFilePreview"><label>File compagnia<input type="file" name="portable" accept=".json,application/json" required></label><button class="cp-primary">Verifica file</button></form>');
 }
 async function previewPortable(f){
  if(!canImport())throw Error('Iscrizione da file non disponibile.');
  const id=cid,file=f.elements.portable.files[0];portableDraft=null;
  if(!file||file.size>4*root.BCCampaignCompany.MAX_BYTES)throw Error('File assente o troppo grande.');
  const txt=await file.text();check();if(cid!==id||view!=='enrollFile')throw Error('Campagna cambiata.');
  const src=importSource(txt);
  portableDraft={id,src};view='enrollFileConfirm';
  const d=src.army.data;
  show(btn('enrollFile','Scegli un altro file')+btn('refresh','Annulla')+title('Conferma copia indipendente')+'<p>'+esc(src.summary.name)+' · '+esc(src.summary.faction)+' · '+esc(src.summary.rating)+' pt</p><p>Influenza: '+esc(d.infl)+' · Oro: '+esc(d.oro??0)+'</p><p>Battaglie pregresse: '+esc(d.campaignHistory?.length||0)+' · Eventi: '+esc(d.campaignEvents?.length||0)+'</p><form data-cloud-form="enrollFileConfirm"><label><input type="checkbox" name="confirm" required> Confermo l’iscrizione di una compagnia già avviata, con punti campagna iniziali a zero.</label><button class="cp-primary">Iscrivi copia</button></form>');
 }
 async function confirmPortable(f){
  const draft=portableDraft,id=cid;
  if(!f.elements.confirm.checked||!draft||draft.id!==id||view!=='enrollFileConfirm'||!canImport())throw Error('Conferma non disponibile.');
  const [fresh,people,old]=await Promise.all([cloud.getMeta(id),cloud.getMembers(id),cloud.getCompany(id)]),member=people?.[uid];
  check();if(cid!==id||!['active','preparation'].includes(fresh?.status)||fresh.companies==='new'||member?.state!=='active'||member.kind!=='player'||old&&old.state!=='rejected')throw Error('Iscrizione non disponibile. Ricarica la campagna.');
  portableDraft=null;
  await cloud.submitCompany(id,draft.src.army,draft.src.summary,'existing',true);
  await detail(id,'company');
 }
 async function exportCompany(){
  const id=cid;if(!player(uid))throw Error('Esportazione riservata alla propria compagnia.');
  const first=await cloud.getCompany(id);if(first?.state!=='approved')throw Error('Compagnia non approvata.');
  const roster=await cloud.getRoster(id),last=await cloud.getCompany(id);check();
  if(cid!==id||last?.state!=='approved'||last.revision!==first.revision)throw Error('Compagnia aggiornata. Riprova.');
  const data=root.BCCampaignCompany.portable(roster,dataVersion);
  const bytes=new TextEncoder().encode(JSON.stringify(data,null,2)+'\n'),filename='armata-campagna-'+roster.name.replace(/[^\p{L}\p{N}_-]+/gu,'-').slice(0,60)+'.json';
  if(root.BCNativeExport?.isNative()){const result=await root.BCNativeExport.save(filename,bytes);if(!result?.ok)return;}
  else if(typeof DL!=='undefined'&&DL){try{await DL.save({filename,data:bytes});}catch(e){if(e?.code==='declined')return;throw e;}}
  else {const url=URL.createObjectURL(new Blob([bytes],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}}
  check();const notice=document.createElement('p');notice.setAttribute('role','status');notice.textContent='Compagnia esportata: '+filename;body.prepend(notice);
 }
 async function game(c,mode){stopPairs();view='game';section='battles';const copy=await cloud.friendlyCopy(cid);check();show(`<div class="cp-game-toolbar"><div><strong>${mode==='offline'?'Amichevole offline':'Amichevole online'}</strong><small>Copia temporanea</small></div>${btn('end','Termina e scarta copia')}</div><iframe class="cp-friendly-frame" title="Motore battaglia" sandbox="allow-scripts" referrerpolicy="no-referrer" hidden></iframe>`);const frame=body.querySelector('iframe');if(mode==='offline')mounted=await root.BCCampaignFriendlyMount.mountOffline(frame,copy);else {const session=await transport.open(c,mode);if(!alive()||!frame.isConnected){await session.leave();return;}mounted=await root.BCCampaignFriendlyMount.mount(frame,copy,session);}}
 async function exportArchive(){
  const id=cid,data=await cloud.exportArchive(id);check();if(cid!==id)throw Error('Campagna cambiata.');
  const bytes=new TextEncoder().encode(JSON.stringify(data,null,2)+'\n'),filename='archivio-campagna-'+id+'.json';
  if(root.BCNativeExport?.isNative())await root.BCNativeExport.save(filename,bytes);
  else if(typeof DL!=='undefined'&&DL){try{await DL.save({filename,data:bytes});}catch(e){if(e?.code==='declined')return;throw e;}}
  else {const url=URL.createObjectURL(new Blob([bytes],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}}
  check();const notice=document.createElement('p');notice.setAttribute('role','status');notice.textContent='Archivio pronto: '+filename;body.prepend(notice);
 }
 function recoveryForm(){if(!admin()||founder())throw Error('Operazione non disponibile.');view='ownership-recovery';section='manage';stopPairs();
  show(btn('refresh','Torna alla campagna')+title('Recupera proprietà')+'<p>Consentito soltanto a un amministratore attivo se il server conferma la chiusura definitiva dell’account del fondatore. Nessun recupero per semplice inattività. Lo storico resta immutato.</p><form data-cloud-form="recoverOwner"><label>Motivazione<textarea name="reason" required maxlength="240"></textarea></label><label><input name="confirm" type="checkbox" required> Confermo il recupero a mio nome</label><button class="cp-primary">Verifica e recupera</button></form>');
 }
 function transferOwnershipForm(u){if(!founder()||!active()||u===uid||members[u]?.state!=='active'||members[u]?.admin!==true)throw Error('Scegli un altro amministratore attivo.');view='ownership-transfer';section='manage';stopPairs();show(btn('refresh','Torna alla campagna')+title('Trasferisci proprietà')+'<p>Nuovo fondatore: '+esc(members[u].name)+'</p><p>Il nuovo fondatore potrà nominare e revocare amministratori, archiviare e trasferire la proprietà. Tu resterai amministratore, salvo revoca o ritiro successivo. La compagnia e lo storico non cambiano. Il trasferimento è immediato.</p><form data-cloud-form="transferOwnership" data-id="'+esc(u)+'"><label>Motivazione<textarea name="reason" required maxlength="240"></textarea></label><label><input name="confirm" type="checkbox" required> Confermo il trasferimento della proprietà</label><button class="cp-primary">Conferma trasferimento</button></form>');}
 function memberDepartureForm(u){if(!canDepart(u))throw Error('Operazione non disponibile.');view='member-departure';section=u===uid?'overview':'manage';stopPairs();const self=u===uid;show(btn('refresh','Torna alla campagna')+title(self?'Ritiro dalla campagna':'Espulsione partecipante')+'<p>'+esc(members[u].name)+'</p><p>Il partecipante perderà accesso alla campagna. Risultati, storico e compagnia già registrati resteranno conservati. L’operazione è definitiva e non è consentita con una prenotazione ufficiale ancora impegnata.</p><form data-cloud-form="memberDeparture" data-id="'+esc(u)+'">'+(self?'':'<label>Motivazione<textarea name="reason" required maxlength="240"></textarea></label>')+'<label><input name="confirm" type="checkbox" required> Confermo la perdita di accesso</label><button class="cp-primary">'+(self?'Conferma ritiro':'Conferma espulsione')+'</button></form>');}
 function reasonForm(u){view='reject';section='manage';stopPairs();show(btn('refresh','Torna alla campagna')+title('Rifiuta compagnia')+`<form data-cloud-form="reject" data-id="${esc(u)}"><label>Motivazione<textarea name="reason" required maxlength="240"></textarea></label><button class="cp-primary">Rifiuta</button></form>`);}
 async function run(fn){if(busy)return;busy=true;const shell=box,focused=document.activeElement,restoreNav=focused?.matches('header button:focus-visible,nav button:focus-visible')&&shell?.contains(focused);shell?.setAttribute('aria-busy','true');for(const b of shell?.querySelectorAll('header button, nav button')||[])b.disabled=true;try{check();await fn();}catch(e){alert(e);}finally{busy=false;shell?.removeAttribute('aria-busy');for(const b of shell?.querySelectorAll('header button, nav button')||[])b.disabled=false;finishRevoked();refreshRole();if(restoreNav&&alive()&&shell===box&&focused.isConnected&&focused.getClientRects().length&&[document.body,document.documentElement,focused].includes(document.activeElement))focused.focus({preventScroll:true});}}
 async function officialGame(c,action){
  stopPairs();view='game';section='battles';
  const {copy,session}=await cloud.openOfficial(c,action);
  if(!alive()){await session.leave();return;}
  show('<div class="cp-game-toolbar"><div><strong>Battaglia ufficiale</strong><small>Risultato condiviso · Compagnie impegnate</small></div>'+btn('end','Esci e torna alle battaglie')+'</div><iframe class="cp-friendly-frame" title="Motore battaglia ufficiale" sandbox="allow-scripts" referrerpolicy="no-referrer" hidden></iframe>');
  const draftKey='bc.campaign.official.draft.v1/'+[uid,c.campaignId,c.from,c.to,c.id].join('/');
  const ownSummary=(session.snapshot().role==='host'?session.snapshot().hostCompany:session.snapshot().guestCompany);
  mounted=await root.BCCampaignFriendlyMount.mount(body.querySelector('iframe'),copy,session,draftKey,{
    commit:(post,rating,hasWanderer)=>{check();return cloud.commitOfficial(c,post,{...ownSummary,rating,hasWanderer});},
    onCommitted:()=>run(()=>detail(c.campaignId,'battles'))
  });
 }
 async function verifyOfficialReceipt(c){
  const receipt=await cloud.getOfficialReceipt(c);check();
  stopPairs();view='receipt';section='battles';
  const opponent=members[c.from===uid?c.to:c.from]?.name||'Giocatore';
  show(btn('refresh','Torna alle battaglie')+title('Verifica registrazione')+'<p>Avversario: '+esc(opponent)+'</p>'+
    (receipt?'<p class="cp-state">Registrazione confermata · Progressioni già applicate</p><p>PV '+esc(receipt.scoreFor)+' – '+esc(receipt.scoreAgainst)+' · Revisione '+esc(receipt.revision)+'</p><p>'+esc(new Date(receipt.at).toLocaleString('it-IT'))+'</p><p>Non è necessario ripetere il dopobattaglia.</p>':
    '<p class="cp-state">Nessuna ricevuta rilevata</p><p>Non è stato confermato un salvataggio definitivo. Conserva la bozza originale; torna alle battaglie e riapri il dopobattaglia se disponibile. Non cancellare i dati locali.</p>'));
 }
 function closeForm(force){
  view='closure';section='manage';stopPairs();
  show(btn('refresh','Annulla')+title(force?'Forza chiusura campagna':'Concludi campagna')+'<p>La chiusura è definitiva. Le compagnie e i risultati già registrati restano nello storico. Le battaglie e i dopobattaglia non registrati non potranno più essere completati; nessuna progressione sarà applicata.</p><form data-cloud-form="'+(force?'forceClose':'normalClose')+'">'+(force?'<label>Motivazione<textarea name="reason" required maxlength="240"></textarea></label>':'')+'<label><input type="checkbox" required> Confermo la conclusione definitiva</label><button class="cp-primary" type="submit">Conferma '+(force?'chiusura forzata':'conclusione')+'</button></form>');
 }
 async function offlineSync(c){
  check();const r=await cloud.getReservation(c);check();
  offlineSelection=c;view='offline-sync';stopPairs();
  const local=root.BCCampaignOffline.createStore(root.localStorage,uid),p=local.get({...c,uid}),draft=p?local.draft(p):null,data=draft?.db.list[0].data,row=data?.campaignHistory?.[0],mine=r?.offline?.[uid],other=r?.offline?.[c.from===uid?c.to:c.from],agreed=cloud.offlineAgreed(c,r);
  const describe=d=>d?esc(d.scenario)+' · '+d.scoreFor+' – '+d.scoreAgainst:'Non dichiarato';
  const form=(kind,label,copy)=>'<form data-cloud-form="'+kind+'"><label><input type="checkbox" required> '+esc(copy)+'</label><button class="cp-primary">'+esc(label)+'</button></form>';
  let html=btn('refresh','Torna alle battaglie')+title('Convalida bozza offline')+'<p>La dichiarazione conferma lo scenario e il risultato dal tuo punto di vista. Due dichiarazioni identiche e speculari sono definitive.</p>'+
    '<article class="cp-member"><strong>Tua dichiarazione</strong><p>'+describe(mine)+'</p><strong>Dichiarazione avversario (dal suo punto di vista)</strong><p>'+describe(other)+'</p></article>';
  if(r?.receipts?.[uid])html+='<p class="cp-state">Dopobattaglia registrato · Compagnia liberata</p>';
  else if(r?.state!=='reserved'||r.cancelFrom||r.cancelTo||meta?.status!=='active')html+='<p>Incontro non più disponibile. La bozza resta sul dispositivo.</p>';
  else{
   if(row)html+='<article class="cp-member"><strong>Risultato della bozza locale</strong><p>'+esc(row.scenario)+' · '+row.score[0]+' – '+row.score[1]+'</p><p>Dopobattaglia: '+(draft.progress?.ready?'completato':'da completare o verificare nel motore')+'</p></article>';
   else html+='<p>Nessuna battaglia conclusa su questo dispositivo.</p>';
   if(agreed){
    html+='<p class="cp-state">Risultato offline confermato da entrambi</p>';
    if(row&&draft.progress?.ready)html+=form('offlineCommit','Registra dopobattaglia offline','Confermo di registrare definitivamente la mia compagnia.');
    else html+='<p>Completa il dopobattaglia e salva nuovamente la bozza prima di registrare.</p>';
   }else{
    if(mine&&other)html+='<p role="status">Risultati discordanti. Nessuna progressione sarà applicata. Confronta i risultati con l’avversario; puoi ritirare la tua dichiarazione.</p>';
    if(row&&!mine)html+=form('offlineDeclare','Dichiara e conferma risultato','Confermo scenario e punteggio mostrati sopra.');
    if(mine)html+=form('offlineWithdraw','Ritira dichiarazione','Ritiro la mia dichiarazione non ancora convalidata.');
    if(row&&!mine)html+=form('offlineRestart','Ricrea bozza dalla prenotazione','Confermo di archiviare la bozza completa e ricominciare dalla copia originale; dovrò ripetere la battaglia e le progressioni.');
   }
   if(p)html+=btn('offlinePackages','Apri pacchetti offline');
  }
  html+=btn('offlineSyncRefresh','Aggiorna stato');show(html);
 }
 async function offlineSubmit(kind){
  const c=offlineSelection;if(!c||!officialReady())throw Error('Incontro non disponibile.');
  const local=root.BCCampaignOffline.createStore(root.localStorage,uid),p=local.get({...c,uid}),draft=p?local.draft(p):null,data=draft?.db.list[0].data;
  if(kind==='offlineWithdraw'){await cloud.withdrawOffline(c);}
  else if(kind==='offlineRestart'){
    await cloud.withdrawOffline(c);check();
    if(!p)throw Error('Pacchetto non trovato.');local.restart(p);
  }else{
    if(!draft||data?.campaignHistory?.length!==1)throw Error('Bozza non conclusa.');
    const post={id:c.id,revision:draft.revision,text:JSON.stringify(data)};
    if(kind==='offlineDeclare')await cloud.declareOffline(c,post);
    else if(kind==='offlineCommit'){
      if(!draft.progress?.ready)throw Error('Completa il dopobattaglia e salva.');
      await cloud.commitOffline(c,post,{...p.own,rating:draft.progress.rating,hasWanderer:!!data.wand});
    }
  }
  check();await offlineSync(c);
 }
 // The simulator deliberately uses only fixed fictional results. No cloud
 // writes or local persistence, and it is not the official campaign standings.
 function rankingPreview(elements){
  if(!admin()||!root.BCCampaignRanking)throw Error('Simulazione disponibile agli amministratori.');
  const R=root.BCCampaignRanking;
  const number=(k,d)=>elements?Number(elements[k].value):d;
  const value=(k,d)=>elements?elements[k].value:d;
  const config={scale:number('scale',5),majorThreshold:number('majorThreshold',4),points:{majorLoss:number('majorLoss',0),loss:number('loss',1),draw:number('draw',2),win:number('win',3),majorWin:number('majorWin',4)}};
  const order={method:value('method','total'),bestN:number('bestN',2),minPlayed:number('minPlayed',1),tieBreakers:[value('tie1','wins'),value('tie2','difference'),value('tie3',''),value('tie4','')].filter(Boolean),replacement:'retain'};
  const bonus=number('bonus',0);if(!Number.isSafeInteger(bonus)||Math.abs(bonus)>999)throw Error('Rettifica di esempio non valida.');
  const fixture=R.sample(),result=R.calculate({...fixture,versions:{v1:config},ordering:order,adjustments:bonus?[{id:'sample-adjustment',player:'B',companyId:'cB',points:bonus,state:'approved',reason:'Simulazione'}]:[]});
  view='ranking-preview';section='manage';stopPairs();
  const select=(key,label,options,selected)=>'<label>'+label+'<select name="'+key+'">'+options.map(([v,t])=>'<option value="'+esc(v)+'"'+(String(v)===String(selected)?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>';
  const input=(key,label,v,min,max)=>'<label>'+label+'<input type="number" step="1" name="'+key+'" min="'+min+'" max="'+max+'" required value="'+v+'"></label>';
  const tieOptions=[['','Nessuno'],['wins','Vittorie'],['difference','Differenza punti vittoria'],['scored','Punti vittoria segnati'],['played','Partite giocate']];
  const resultRows=[...result.ranked,...result.unranked].map(r=>'<article class="cp-member"><strong>'+esc(r.rank===null?(r.state==='withdrawn'?'Ritirato':'Non classificato'):'Posizione '+r.rank)+' · Giocatore '+esc(r.id)+'</strong><p>'+esc(new Intl.NumberFormat('it-IT',{maximumFractionDigits:2}).format(r.value.numerator/r.value.denominator))+' punti classifica · '+r.played+' partite</p><p>'+r.wins+' V · '+r.draws+' P · '+r.losses+' S · Differenza PV '+r.difference+' · Rettifiche '+r.adjustment+'</p></article>').join('');
  show(btn('refresh','Torna alla gestione')+title('Simulazione classifica')+'<p><strong>Solo esempio locale.</strong> I giocatori A–E e i risultati sottostanti sono fittizi. Nessun punto reale viene attribuito o salvato.</p><form data-cloud-form="rankingPreview">'+
   select('scale','Sistema risultati',[[3,'3 risultati'],[5,'5 risultati']],config.scale)+input('majorThreshold','Soglia vittoria/sconfitta maggiore (solo 5 risultati)',config.majorThreshold,1,999)+
   input('majorLoss','Punti sconfitta maggiore (solo 5 risultati)',config.points.majorLoss,-99,99)+input('loss','Punti sconfitta',config.points.loss,-99,99)+input('draw','Punti pareggio',config.points.draw,-99,99)+input('win','Punti vittoria',config.points.win,-99,99)+input('majorWin','Punti vittoria maggiore (solo 5 risultati)',config.points.majorWin,-99,99)+
   select('method','Ordinamento',[['total','Totale'],['average','Media'],['best','Migliori N']],order.method)+input('bestN','N (solo migliori N)',order.bestN,1,100)+input('minPlayed','Minimo partite',order.minPlayed,0,100)+
   select('tie1','Primo spareggio',tieOptions,value('tie1','wins'))+select('tie2','Secondo spareggio',tieOptions,value('tie2','difference'))+select('tie3','Terzo spareggio',tieOptions,value('tie3',''))+select('tie4','Quarto spareggio',tieOptions,value('tie4',''))+input('bonus','Bonus/penalità di esempio al giocatore B',bonus,-999,999)+
   '<button class="cp-primary">Ricalcola esempio</button></form><h3>Incontri fittizi</h3><p>A–B 7:2 · B–C 3:2 · C–A 4:4 · E–A 2:1. D non ha disputato incontri; E si è ritirato.</p><h3>Risultato della simulazione</h3><div class="cp-member-grid">'+resultRows+'</div>');
 }
 // 24.8A: separate game journal and shared administrative audit.
 // No private rosters, tokens, invites, match rooms, receipts or notes.
 async function notificationLoad(options={}){
  const R=root.BCCampaignRanking;if(!R)throw Error('Modulo notifiche non disponibile.');
  show(title('Notifiche')+'<p>Verifica accesso e aggiornamento…</p>');
  try{
   const rows=await cloud.getNotificationSnapshot(cid);check();
   [meta,members]=await Promise.all([cloud.getMeta(cid),cloud.getMembers(cid)]);check();
   if(actor()?.state!=='active')throw Error('Accesso non disponibile.');
   notificationState={cid,rows,page:options.page||1,unreadOnly:options.unreadOnly??false};notificationPaint();
  }catch(e){notificationState=null;throw e;}
 }
 // D3: present shared history and notices without altering their projections.
 const feedArt=type=>({result:'battles',invite:'battles',story:'chronicle',narrative:'chronicle',created:'overview',joined:'join',version:'manage',turnOpened:'overview',turnClosed:'overview',turnDate:'overview',turnDecision:'overview',adjustment:'ranking',proposal:'ranking',approved:'ranking',rejected:'ranking',rejectedMovement:'ranking',companyPending:'company',companyApproved:'company',companyRejected:'company',companyProposal:'company',companyDelegationRevoked:'company',closure:'manage',withdrawn:'manage',expelled:'manage',ownershipTransfer:'manage'})[type]||'chronicle';
 const feedIcon=type=>`<img class="cp-feed-icon" src="${campaignArt}${feedArt(type)}.jpg" alt="" width="374" height="350" draggable="false">`;
 const feedToggle=(action,label,id,selected)=>`<button type="button" class="${selected?'cp-primary':''}" data-cloud="${action}" data-id="${id}" aria-pressed="${selected}">${esc(label)}</button>`;
 function notificationPaint(){
  const h=notificationState,R=root.BCCampaignRanking;if(!h||h.cid!==cid)return;
  const data=R.notificationPage(h.rows,h);h.page=data.page;
  const name=u=>members[u]?.name||'Partecipante storico';
  const labels={turnOpened:'Turno aperto',turnClosed:'Turno chiuso',turnDate:'Data incontro aggiornata',turnDecision:'Incontro non disputato',version:'Nuovo regolamento campagna',result:'Risultato ufficiale confermato',narrative:'Nuovo resoconto narrativo',story:'Nuovo evento narrativo',adjustment:'Movimento punti approvato',closure:'Campagna chiusa forzatamente',joined:'Nuovo partecipante',proposal:'Rettifica in attesa di decisione',rejectedMovement:'Rettifica rifiutata',companyPending:'Compagnia da approvare',companyApproved:'Compagnia approvata',companyRejected:'Compagnia rifiutata'};
  const cards=data.rows.map(n=>{
   const label=n.type==='invite'?(n.kind==='official'?'Incontro ufficiale':'Sfida amichevole')+' · '+({requested:'Ricevuto',accepted:'Accettato',declined:'Rifiutato'}[n.state]):labels[n.type];
   const details=n.type==='version'?' · V'+n.version:n.type==='result'?' · PV '+n.scoreFrom+' – '+n.scoreTo:n.type==='adjustment'?' · '+(n.points>0?'+':'')+n.points+' punti':'';
   const date=n.at===null?'Data non registrata':(n.inviteDate?'Invito del ':'')+new Date(n.at).toLocaleString('it-IT');
   return '<article class="cp-member cp-feed-card" data-notification="'+esc(n.id)+'" data-read="'+String(n.read)+'">'+feedIcon(n.type)+'<div class="cp-feed-body"><div class="cp-feed-card-head"><strong>'+esc(label)+'</strong><span class="cp-admin-badge cp-feed-read">'+(n.read?'Letta':'Da leggere')+'</span></div><p>'+esc(name(n.person)+details)+'</p><p class="cp-feed-date">'+esc(date)+'</p><div class="cp-admin-actions">'+btn('section','Apri sezione',root.BCCampaignNavigation.notificationDestination(navigation(),n.type,n.destination))+(n.read?'':btn('noticeRead','Segna come letta',n.id))+'</div></div></article>';
  });
  show(back()+'<div class="cp-feed-page"><div class="cp-feed-heading">'+title('Notifiche')+'<span class="cp-state">'+esc(statusLabel[meta.status])+'</span></div><p>Notifiche interne aggiornate all’apertura della sezione. Lo stato di lettura è personale.</p><div class="cp-feed-layout"><section class="cp-admin-panel cp-feed-controls"><h3>Filtri</h3><div class="cp-feed-switch">'+feedToggle('noticeFilter','Tutte','all',!h.unreadOnly)+feedToggle('noticeFilter','Da leggere','unread',h.unreadOnly)+'</div>'+(data.rows.some(n=>!n.read)?'<div class="cp-admin-actions">'+btn('noticePageRead','Segna pagina come letta')+'</div>':'')+'</section><section class="cp-admin-panel cp-feed-list"><h3>'+esc(h.unreadOnly?'Da leggere':'Tutte le notifiche')+'</h3><p class="cp-feed-count" role="status">'+data.unread+' da leggere · '+data.total+' notifiche · Pagina '+data.page+' di '+data.pages+'</p><div class="cp-feed-timeline">'+(cards.join('')||'<p class="cp-feed-empty">Nessuna notifica.</p>')+'</div><div class="cp-admin-actions cp-feed-pagination">'+(data.page>1?btn('noticePage','Pagina precedente',String(data.page-1)):'')+(data.page<data.pages?btn('noticePage','Pagina successiva',String(data.page+1)):'')+'</div></section></div></div>');
 }
 async function notificationAction(action,id){
  const h=notificationState;if(!h||h.cid!==cid||section!=='notifications')throw Error('Aggiorna le notifiche.');
  const options={page:h.page,unreadOnly:h.unreadOnly};
  if(action==='noticeFilter'){options.unreadOnly=id==='unread';options.page=1;}
  if(action==='noticePage')options.page=Number(id);
  if(action==='noticeRead'||action==='noticePageRead'){
   const rows=root.BCCampaignRanking.notificationPage(h.rows,h).rows;
   const ids=rows.filter(n=>!n.read&&(action==='noticePageRead'||n.id===id)).map(n=>n.id);
   if(!ids.length)throw Error('Notifica non disponibile.');
   show(title('Notifiche')+'<p>Registrazione lettura…</p>');
   try{await cloud.markNotificationsRead(cid,ids);check();}catch(e){notificationState=null;throw e;}
  }
  await notificationLoad(options);
 }
 async function chronicleLoad(){
  const R=root.BCCampaignRanking;if(!R)throw Error('Modulo cronache non disponibile.');
  const [narratives,storyEvents]=await Promise.all([cloud.getNarratives(cid),cloud.getStoryEvents(cid)]);
  const [results,adjustments]=await Promise.all([cloud.getRankingLedger(cid),cloud.getRankingAdjustments(cid)]);
  const config=await cloud.getRankingConfig(cid);
  members=await cloud.getMembers(cid);check();
  if(!actor()||actor().state!=='active')throw Error('Accesso alla campagna non disponibile.');
  historyState={cid,events:R.chronicle({turnEvents:meta.mode==='turns'?await cloud.getTurnEvents(cid):[],meta,members,results,versions:config.versions||{},adjustments,narratives,storyEvents}),adjustments,view:'game',type:'',person:'',page:1};
  chroniclePaint();
 }
 async function chronicleNavigate(change){
  const h=historyState;if(!h||h.cid!==cid||section!=='chronicle')throw Error('Aggiorna le cronache.');
  // Recheck server membership before re-rendering the in-memory snapshot.
  // Remove existing cards if access or connectivity is lost.
  show(title('Cronache')+'<p>Verifica accesso…</p>');
  try{await cloud.getRankingConfig(cid);[meta,members]=await Promise.all([cloud.getMeta(cid),cloud.getMembers(cid)]);check();if(!actor()||actor().state!=='active')throw Error('Accesso alla campagna non disponibile.');
   Object.assign(h,change);chroniclePaint();
  }catch(e){historyState=null;throw e;}
 }
 function chroniclePaint(){
  const h=historyState,R=root.BCCampaignRanking,chronicleTypes=R.chronicleTypes;
  const page=R.chroniclePage(h.events,h);h.page=page.page;
  const types=h.view==='game'?['created','joined','result','narrative','story','adjustment']:['version','proposal','approved','rejected','closure','turnOpened','turnClosed','turnDate','turnDecision','withdrawn','expelled','ownershipTransfer','companyProposal','companyApproved','companyRejected','companyDelegationRevoked'];
  const options=(rows,selected)=>rows.map(([v,t])=>'<option value="'+esc(v)+'"'+(selected===v?' selected':'')+'>'+esc(t)+'</option>').join('');
  const card=e=>{
   const {text,extra,battle,date}=R.chronicleText(e,members);
   const resultKey=e.id.slice('game:result:'.length);
   const canWrite=e.type==='result'&&meta.status==='active'&&actor()?.kind==='player'&&actor()?.state==='active'&&e.people.includes(uid)&&/^[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\/[a-f0-9]{32}$/.test(resultKey);
   const written=canWrite&&h.events.some(n=>n.type==='narrative'&&n.author===uid&&n.resultId===resultKey);
   const form=canWrite?(written?'<p>Hai già pubblicato il tuo resoconto.</p>':'<details><summary>Scrivi resoconto narrativo</summary><form data-cloud-form="narrative" data-id="'+esc(resultKey)+'"><label>Resoconto<textarea name="text" required maxlength="1500" rows="4"></textarea></label><p>Facoltativo · massimo 1500 caratteri. Il testo sarà visibile a tutti i partecipanti attivi, anche agli osservatori, e non sarà modificabile una volta pubblicato. Non inserire dati personali.</p><label><input type="checkbox" name="confirm" required> Confermo la pubblicazione definitiva.</label><button class="cp-primary">Pubblica resoconto</button></form></details>'):'';
   return '<article class="cp-member cp-feed-card" data-chronicle-event="'+esc(e.type)+'" data-event-at="'+esc(e.at)+'">'+feedIcon(e.type)+'<div class="cp-feed-body"><div class="cp-feed-card-head"><strong>'+esc(chronicleTypes[e.type])+'</strong><p class="cp-feed-date">'+esc(date)+'</p></div><p>'+esc(text)+'</p>'+(extra?'<p class="cp-feed-extra">'+esc(extra)+'</p>':'')+(battle?'<p class="cp-feed-context">'+esc(battle)+'</p>':'')+form+'</div></article>';
  };
  const storyForm=h.view==='game'&&admin()&&meta.status==='active'?'<details><summary>Pubblica evento narrativo</summary><form data-cloud-form="storyEvent"><label>Evento<textarea name="text" rows="4" maxlength="1500" required></textarea></label><label>Collega una rettifica già approvata (facoltativo)<select name="adjustment"><option value="">Nessuna rettifica</option>'+h.adjustments.filter(a=>a.state==='approved').map(a=>'<option value="'+esc(a.id)+'">'+esc((members[a.player]?.name||'Partecipante storico')+' · '+(a.points>0?'+':'')+a.points+' punti · '+a.reason)+'</option>').join('')+'</select></label><p>Visibile a tutti i partecipanti attivi e agli osservatori. Non assegna punti né modifica compagnie. Per eventuali bonus o penalità usa le rettifiche della classifica; qui puoi collegare solo una rettifica già approvata.</p><label><input type="checkbox" name="confirm" required> Confermo la pubblicazione definitiva.</label><button class="cp-primary">Pubblica evento</button></form></details>':'';
  show(back()+'<div class="cp-feed-page"><div class="cp-feed-heading">'+title('Cronache')+'<span class="cp-state">'+esc(statusLabel[meta.status])+'</span></div><p>Solo eventi datati già registrati nella campagna. Le cronache non includono dati privati, bozze, amichevoli o progressioni non condivise.</p><div class="cp-feed-layout"><div class="cp-admin-stack"><section class="cp-admin-panel cp-feed-controls"><h3>Archivio</h3><div class="cp-feed-switch">'+feedToggle('chronicleView','Diario di gioco','game',h.view==='game')+feedToggle('chronicleView','Audit condiviso','audit',h.view==='audit')+'</div><div class="cp-admin-actions">'+btn('chroniclePdf','Esporta PDF cronache')+'</div><h4>Filtri</h4><form data-cloud-form="chronicleFilter"><label>Tipo evento<select name="type">'+options([['','Tutti'],...types.map(t=>[t,chronicleTypes[t]])],h.type)+'</select></label><label>Partecipante<select name="person">'+options([['','Tutti'],...Object.entries(members).map(([u,m])=>[u,m.name])],h.person)+'</select></label><button class="cp-primary">Applica filtri</button></form></section>'+(storyForm?'<section class="cp-admin-panel cp-feed-compose">'+storyForm+'</section>':'')+'</div><section class="cp-admin-panel cp-feed-list"><h3>'+esc(h.view==='game'?'Diario di gioco':'Audit condiviso')+'</h3><p class="cp-feed-count" role="status">'+page.total+(page.total===1?' evento':' eventi')+' · Pagina '+page.page+' di '+page.pages+'</p><div class="cp-feed-timeline">'+(page.rows.map(card).join('')||'<p class="cp-feed-empty">Nessun evento corrispondente.</p>')+'</div><div class="cp-admin-actions cp-feed-pagination">'+(page.page>1?btn('chroniclePage','Pagina precedente',String(page.page-1)):'')+(page.page<page.pages?btn('chroniclePage','Pagina successiva',String(page.page+1)):'')+'</div></section></div></div>');
 }
 async function rankingLive(intro){
  const R=root.BCCampaignRanking;
  if(!R)throw Error('Motore classifica non disponibile.');
  const [results,config,adjustments]=await Promise.all([cloud.getRankingLedger(cid),cloud.getRankingConfig(cid),cloud.getRankingAdjustments(cid)]);members=await cloud.getMembers(cid);check();
  const current=config.versions?.[config.head?.id];
  if(!current){show(intro+btn('rankingPdf','Esporta PDF classifica')+'<p>Nessun regolamento classifica pubblicato. Gli incontri senza versione restano non classificati.</p>');return;}
  const {ordering}=R.settingsFromVersion(current),versions=Object.fromEntries(Object.entries(config.versions).map(([k,v])=>[k,R.settingsFromVersion(v).table]));
  const players=Object.entries(members).filter(([,m])=>m.kind==='player').map(([id,m])=>({id,companyId:meta.identities?.[id]||id,state:m.state}));
  const rank=R.calculate({players,results,adjustments,versions,ordering});
  const statistics=R.statistics({players,results,versions,ordering});
  const honors=current.honorRoll===true?R.honors(statistics):[];

  const fmt=n=>new Intl.NumberFormat('it-IT',{maximumFractionDigits:2}).format(n);
  const playerLabel=id=>members[id]?.name||'Giocatore';
  const describe=r=>r.state==='withdrawn'?'Ritirato':r.state==='expelled'?'Espulso':'Non classificato';
  const card=r=>'<article class="cp-member"><strong>'+esc(r.rank===null?describe(r):'Posizione '+r.rank)+' · '+esc(playerLabel(r.id))+'</strong><p>'+esc(records[r.id]?.summary?.name||'')+'</p><p><strong>'+fmt(r.value.numerator/r.value.denominator)+' punti classifica</strong> · '+r.played+' partite</p><p>'+r.wins+' V · '+r.draws+' P · '+r.losses+' S · Differenza PV '+r.difference+' · Totale punti campagna '+r.battlePoints+' · Bonus/penalità '+(r.adjustment>0?'+':'')+r.adjustment+'</p></article>';
  const statisticCard=r=>'<article class="cp-member"><strong>'+esc(playerLabel(r.id))+'</strong><p>'+esc(r.state==='active'?'Attivo':describe(r))+' · '+r.played+' partite ('+r.online+' online / '+r.offline+' offline)</p><p>Vittorie '+(r.winRate===null?'—':fmt(r.winRate*100)+'%')+' · '+r.wins+' V / '+r.draws+' P / '+r.losses+' S</p><p>PV segnati '+r.scored+' · PV subiti '+r.against+' · Differenza '+r.difference+'</p><p>Vittorie maggiori '+r.majorWins+' · Sconfitte maggiori '+r.majorLosses+'</p><p>Media punti campagna '+(r.averagePoints===null?'—':fmt(r.averagePoints))+' · Media PV '+(r.averageScored===null?'—':fmt(r.averageScored))+'</p></article>';
  const honorHTML=current.honorRoll===true?'<h3>Albo d’onore</h3><p>Riconoscimenti celebrativi dai risultati definitivi, senza premi o punti aggiuntivi. Parità condivise.</p><div class="cp-member-grid">'+(honors.map(h=>'<article class="cp-member"><strong>'+esc(h.label)+'</strong><p>'+esc(h.players.map(playerLabel).join(', '))+' · '+h.value+'</p></article>').join('')||'<p>Nessun riconoscimento disponibile.</p>')+'</div>':'';
  const movable=admin()&&meta.status==='active',targets=players.filter(p=>eligible(p.id));
  const signed=x=>(x>0?'+':'')+x;
  const operationId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
  const adjustForm=movable&&targets.length?'<h4>Registra bonus o penalità</h4><form data-cloud-form="rankingAdjustment" data-id="'+operationId()+'" data-version="'+esc(config.head.id)+'"><label>Giocatore<select name="player" required><option value="">Seleziona giocatore</option>'+targets.map(p=>'<option value="'+esc(p.id)+'">'+esc(playerLabel(p.id)+(p.id===uid?' (tu: approvazione necessaria)':''))+'</option>').join('')+'</select></label><label>Punti (positivi: bonus; negativi: penalità)<input name="points" type="number" step="1" min="-999" max="999" required></label><label>Motivazione condivisa<input name="reason" type="text" maxlength="240" required></label><p>Un movimento per te stesso richiede approvazione di un altro amministratore. Per correggere, registra un nuovo movimento compensativo: lo storico rimane immutabile.</p><label><input type="checkbox" name="confirm" required> Confermo il movimento e la motivazione.</label><button class="cp-primary">Registra movimento</button></form>':'';
  const adjustmentCard=a=>{
   const d=a.decision,status={approved:'Approvato',pending:'In attesa di approvazione',rejected:'Rifiutato'}[a.state];
   const canDecide=movable&&a.state==='pending'&&a.by!==uid;
   const controls=canDecide?'<form data-cloud-form="rankingDecision" data-id="'+esc(a.id)+'"><label>Decisione<select name="state" required><option value="">Seleziona decisione</option>'+(eligible(a.player)?'<option value="approved">Approva</option>':'')+'<option value="rejected">Rifiuta</option></select></label><label>Motivazione della decisione<input name="reason" type="text" maxlength="240" required></label><label><input type="checkbox" name="confirm" required> Confermo la decisione definitiva.</label><button class="cp-primary">Registra decisione</button></form>':'';
   return '<article class="cp-member"><strong>'+esc(playerLabel(a.player))+' · '+signed(a.points)+' · '+esc(status)+'</strong><p>'+esc(a.reason)+'</p><p>Proposto da '+esc(playerLabel(a.by))+' · '+esc(new Date(a.at).toLocaleString('it-IT'))+' · V'+esc(config.versions[a.version]?.seq??'—')+'</p>'+(d?'<p>'+esc(d.state==='approved'?'Approvato da ':'Rifiutato da ')+esc(playerLabel(d.by))+' · '+esc(new Date(d.at).toLocaleString('it-IT'))+' · '+esc(d.reason)+'</p>':'')+controls+'</article>';
  };
  const adjustmentHTML='<h3>Bonus e penalità</h3><p>I movimenti approvati si sommano al valore di classifica dopo il calcolo di totale, media o migliori N. Non modificano i risultati, le statistiche, i requisiti minimi o l’albo d’onore.</p>'+adjustForm+'<h4>Storico movimenti ('+adjustments.length+')</h4><div class="cp-member-grid">'+(adjustments.slice().sort((a,b)=>b.at-a.at||a.id.localeCompare(b.id)).map(adjustmentCard).join('')||'<p>Nessun movimento amministrativo.</p>')+'</div>';
  const entries=results.slice().sort((a,b)=>b.at-a.at||a.id.localeCompare(b.id));
  const game=r=>{const a=R.score(versions[r.version],r.scoreFrom,r.scoreTo),b=R.score(versions[r.version],r.scoreTo,r.scoreFrom);return '<article class="cp-member"><strong>'+esc(playerLabel(r.from))+' – '+esc(playerLabel(r.to))+'</strong><p>PV '+r.scoreFrom+' – '+r.scoreTo+' · Punti campagna '+a.points+' – '+b.points+'</p><p>Versione '+config.versions[r.version].seq+' · '+esc(r.source==='online'?'Online':'Offline')+' · '+esc(new Date(r.at).toLocaleString('it-IT'))+'</p></article>';};
  show(intro+btn('rankingPdf','Esporta PDF classifica')+'<p>Regolamento corrente V'+current.seq+' · '+esc({total:'Totale',average:'Media',best:'Migliori N'}[ordering.method])+(ordering.method==='best'?' '+ordering.bestN:'')+' · Minimo partite '+ordering.minPlayed+'</p><h3>Classifica attiva</h3><div class="cp-member-grid">'+(rank.ranked.map(card).join('')||'<p>Nessun giocatore classificato.</p>')+'</div><h3>Fuori classifica</h3><div class="cp-member-grid">'+(rank.unranked.map(card).join('')||'<p>Nessuno.</p>')+'</div>'+adjustmentHTML+'<h3>Statistiche individuali</h3><p>Solo risultati ufficiali registrati; nessun dato riservato delle compagnie.</p><div class="cp-member-grid">'+(statistics.map(statisticCard).join('')||'<p>Nessuna statistica disponibile.</p>')+'</div>'+honorHTML+'<h3>Risultati ufficiali definitivi ('+entries.length+')</h3><div class="cp-member-grid">'+(entries.map(game).join('')||'<p>Nessun risultato ufficiale classificabile.</p>')+'</div>');
 }
 // Fresh foreground export; never persist files in the cloud or use cached UI records.
 async function exportCampaignPdf(kind){
  const R=root.BCCampaignRanking,id=cid,expected=section;
  if(!R||!id||expected!==(kind==='ranking'?'ranking':'chronicle'))throw Error('Apri la sezione da esportare.');
  const filters=kind==='chronicle'&&historyState?.cid===id?{view:historyState.view,type:historyState.type,person:historyState.person}:null;
  if(kind==='chronicle'&&!filters)throw Error('Aggiorna le cronache.');
  let snapshot,bytes,filename;
  try{
   const [narratives,storyEvents]=kind==='chronicle'?await Promise.all([cloud.getNarratives(id),cloud.getStoryEvents(id)]):[[],[]];
   const [results,adjustments]=await Promise.all([cloud.getRankingLedger(id),cloud.getRankingAdjustments(id)]);
   const config=await cloud.getRankingConfig(id);
   const [freshMeta,freshMembers]=await Promise.all([cloud.getMeta(id),cloud.getMembers(id)]);
   await cloud.getRankingConfig(id);check();
   if(cid!==id||section!==expected||!freshMeta||freshMembers?.[uid]?.state!=='active')throw Error('Accesso alla campagna non disponibile.');
   const common={meta:freshMeta,members:freshMembers,config,results,adjustments,at:Date.now()};
   snapshot=kind==='ranking'?R.rankingReport(common):R.chronicleReport({...common,filters,events:R.chronicle({turnEvents:freshMeta.mode==='turns'?await cloud.getTurnEvents(id):[],meta:freshMeta,members:freshMembers,results,versions:config.versions||{},adjustments,narratives,storyEvents})});
   bytes=R.reportPdf(snapshot);
   const slug=String(freshMeta.name).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60)||'campagna';
   filename=(kind==='ranking'?'classifica':filters.view==='audit'?'cronache-audit':'cronache-diario')+'-'+slug+'.pdf';
   // Check the online gate and account again immediately before handing bytes to the OS.
   await cloud.getRankingConfig(id);check();
   if(cid!==id||section!==expected)throw Error('Campagna cambiata durante l’esportazione.');
  }catch(e){if(alive()){historyState=null;show(back()+title(kind==='ranking'?'Classifica':'Cronache'));}throw e;}
  if(root.BCNativeExport?.isNative())await root.BCNativeExport.save(filename,bytes);
  else if(typeof DL!=='undefined'&&DL){try{await DL.save({filename,data:bytes});}catch(e){if(e?.code==='declined')return;throw e;}}
  else {const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})),a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}}
  check();const notice=body.querySelector('[data-pdf-status]')||document.createElement('p');notice.dataset.pdfStatus='';notice.setAttribute('role','status');notice.textContent='PDF pronto: '+filename;if(!notice.isConnected)body.prepend(notice);
 }
 // The shared catalogue is read-only except for explicit immutable admin publications.
 function scenarioCard(row){
  if(row.invalid)return '<article class="cp-member"><strong>Scenario '+esc(row.slot.slice(1))+'</strong><p role="status">Definizione non valida: esclusa dalla consultazione e dall’uso.</p></article>';
  const d=row.definition,m=row.maxima,role={both:'Entrambi',attacker:'Attaccante',defender:'Difensore'},types={fixed:'Fisso',progressive:'Progressivo',cumulative:'Cumulativo',perTurn:'Per turno'};
  const end={turns:'Dopo '+d.ending.turns+' turni',quarter:'Riduzione a un quarto',broken:'Rotta: D6 '+d.ending.d6,objective:d.ending.text,custom:d.ending.text}[d.ending.type];
  const influence={majorLoss:'Sconfitta maggiore',loss:'Sconfitta',draw:'Pareggio',win:'Vittoria',majorWin:'Vittoria maggiore'};
  const literal=t=>'<p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(t||'Nessuno.')+'</p>';
  return '<article class="cp-member"><strong>'+esc(d.name)+'</strong>'+(row.proposal?'<p>Definizione proposta</p>':row.snapshot?'<p>Definizione immutabile · Pubblicazione '+esc(row.slot.slice(1))+'</p>':row.slot?'<p>Pubblicazione '+esc(row.slot.slice(1))+' · '+esc(members[row.by]?.name||'Amministratore')+' · '+esc(new Date(row.at).toLocaleString('it-IT'))+'</p>':'<p>Anteprima non pubblicata</p>')+
   '<p>PV massimi · Attaccante '+m.attacker+' · Difensore '+m.defender+'</p>'+(m.attacker!==m.defender?'<p>Attenzione: massimi differenti tra ruoli.</p>':'')+
   '<details'+(row.slot?'':' open')+'><summary>Definizione scenario</summary><h4>Descrizione</h4>'+literal(d.description)+'<h4>Fine partita</h4>'+literal(end)+'<h4>Criteri punteggio</h4><ul>'+d.criteria.map(c=>'<li>'+esc(c.label)+' · '+esc(role[c.side])+' · '+esc(types[c.type])+' · '+esc(c.type==='progressive'?c.levels.map(l=>l.points+' PV: '+l.label).join(' / '):c.points+' PV'+(c.limit?' × massimo '+c.limit:''))+'</li>').join('')+'</ul><h4>Regole speciali</h4>'+literal(d.rules)+'<h4>Influenza</h4><ul>'+Object.entries(d.influence.table).map(([k,v])=>'<li>'+esc(influence[k])+': '+v+'</li>').join('')+'</ul></details></article>';
 }
 async function scenarioCatalogue(message='',proposals=false){
  stopPairs();view=proposals?'scenario-proposals':'scenarios';section=section==='manage'?'manage':'overview';const id=cid,expectedView=view;
  const [rows,freshMeta,freshMembers]=await Promise.all([proposals?cloud.getScenarioProposals(id):cloud.getCampaignScenarios(id),cloud.getMeta(id),cloud.getMembers(id)]);check();
  if(cid!==id||view!==expectedView||freshMembers?.[uid]?.state!=='active')throw Error('Accesso non disponibile.');
  meta=freshMeta;members=freshMembers;
  const canAdd=active()&&(proposals?section==='overview'&&player(uid):section==='manage'&&admin());
  let localWarning='';
  if(canAdd){
   try{
    const raw=root.localStorage.getItem('bc.online.custom.scenarios.v1');
    if(raw){if(raw.length>20000000)throw Error('Archivio personale troppo grande.');const data=JSON.parse(raw);if(!Array.isArray(data)||data.length>200)throw Error('Archivio personale non valido.');
     for(const v of data){try{scenarioLocal.push(cloud.normalizeCampaignScenario(v));}catch{localWarning='Alcuni scenari personali non sono compatibili con i limiti della campagna.';}}
    }
   }catch{localWarning='Archivio personale non disponibile; puoi importare un singolo JSON.';}
  }
  const editor=canAdd&&rows.length<40?'<section class="cp-admin-panel cp-rule-editor"><h3>'+(proposals?'Proponi scenario personalizzato':'Aggiungi scenario personalizzato')+'</h3><p>Importa un singolo file JSON dell’editor scenari oppure copia una definizione dall’archivio personale. La copia rimane indipendente e non può essere riscritta.</p>'+
    (scenarioLocal.length?'<label>Scenario personale<select data-scenario-personal><option value="">Seleziona scenario</option>'+scenarioLocal.map((r,i)=>'<option value="'+i+'">'+esc(r.definition.name)+'</option>').join('')+'</select></label>'+btn('scenarioPreviewLocal','Anteprima scenario personale'):'<p>Nessuno scenario personale compatibile.</p>')+
    (localWarning?'<p role="status">'+esc(localWarning)+'</p>':'')+'<label>File scenario JSON (massimo 32 KB)<input type="file" accept=".json,application/json" data-scenario-file></label>'+btn('scenarioPreviewFile','Anteprima file scenario')+'<section data-scenario-draft></section></section>':'<section class="cp-admin-panel"><h3>Consultazione</h3><p>'+ (rows.length>=40?'Libreria piena (40 pubblicazioni).':'Libreria in sola lettura.')+'</p></section>';
  if(proposals){
   const proposalCards=rows.map(r=>{
    if(r.invalid)return scenarioCard(r);
    const review=r.decision, status=r.state==='pending'?'In attesa':r.state==='approved'?'Approvata':'Rifiutata';
    const controls=r.state==='pending'&&section==='manage'&&admin()&&active()&&r.by!==uid?'<label>Motivazione della decisione<input maxlength="240" data-proposal-reason="'+esc(r.slot)+'"></label><label><input type="checkbox" data-proposal-confirm="'+esc(r.slot)+'"> Confermo la decisione.</label>'+btn('scenarioApprove','Approva e pubblica',r.slot,'cp-primary')+btn('scenarioReject','Rifiuta proposta',r.slot):'';
    return '<article class="cp-member cp-scenario-proposal"><p><strong class="cp-admin-badge" data-company-state="'+esc(r.state)+'">'+esc(status)+'</strong> · Proposta da '+esc(members[r.by]?.name||'Partecipante')+'</p>'+scenarioCard({...r,slot:undefined,proposal:true})+(review?'<p>Decisione di '+esc(members[review.by]?.name||'Amministratore')+' · '+esc(new Date(review.at).toLocaleString('it-IT'))+' · '+esc(review.reason)+(review.slot?' · Pubblicazione '+esc(review.slot.slice(1)):'')+'</p>':'')+controls+'</article>';
   }).join('');
   show('<div class="cp-rule-page"><div class="cp-rule-heading">'+title('Proposte scenari')+'<div class="cp-admin-actions">'+btn('scenarioCatalogue','Torna alla libreria')+btn('scenarioProposals','Aggiorna proposte')+'</div></div>'+(message?'<p class="cp-rule-notice" role="status">'+esc(message)+'</p>':'')+'<p>Le proposte non sono pubblicate finché un amministratore diverso dal proponente non le approva.</p><div class="cp-rule-layout"><section class="cp-admin-panel"><h3>Proposte ('+rows.length+'/40)</h3><div class="cp-rule-cards">'+(proposalCards||'<p>Nessuna proposta.</p>')+'</div></section>'+editor+'</div></div>');return;
  }
  show('<div class="cp-rule-page"><div class="cp-rule-heading">'+title('Libreria scenari')+'<div class="cp-admin-actions">'+btn('refresh',section==='manage'?'Torna alla gestione':'Torna alla panoramica')+btn('scenarioCatalogue','Aggiorna libreria scenari')+btn('scenarioProposals','Proposte scenari','','cp-primary')+'</div></div>'+(message?'<p class="cp-rule-notice" role="status">'+esc(message)+'</p>':'')+
   '<p>Gli scenari standard rimangono disponibili nelle battaglie con il percorso esistente. Gli scenari personalizzati pubblicati sono selezionabili nelle proposte ufficiali. Sono giocabili online e offline programmato.</p><div class="cp-rule-layout"><section class="cp-admin-panel"><h3>Scenari personalizzati condivisi ('+rows.length+'/40)</h3><div class="cp-rule-cards">'+(rows.map(scenarioCard).join('')||'<p>Nessuno scenario personalizzato pubblicato.</p>')+'</div></section>'+editor+'</div></div>');
 }
 function scenarioPreview(row){
  const el=body.querySelector('[data-scenario-draft]');if(!el)throw Error('Editor non disponibile.');
  scenarioDraft=row;el.innerHTML=scenarioCard(row)+'<label><input type="checkbox" data-scenario-confirm> Confermo '+(view==='scenario-proposals'?'l’invio della proposta.':'la pubblicazione di questa copia nella campagna.')+'</label>'+btn('scenarioPublish',view==='scenario-proposals'?'Invia proposta':'Pubblica copia scenario','','cp-primary');
 }
 async function scenarioAction(action,slot){
  const proposals=view==='scenario-proposals',expectedView=view;
  if(proposals&&['scenarioApprove','scenarioReject'].includes(action)){
   if(!admin()||!active()||!/^s(?:[1-9]|[1-3][0-9]|40)$/.test(slot))throw Error('Operazione non disponibile.');
   const reason=body.querySelector('[data-proposal-reason="'+slot+'"]')?.value,confirm=body.querySelector('[data-proposal-confirm="'+slot+'"]')?.checked;
   if(!confirm)throw Error('Conferma la decisione.');
   const result=await cloud.decideScenarioProposal(cid,slot,action==='scenarioApprove'?'approved':'rejected',reason);check();
   await scenarioCatalogue(result.state==='approved'?'Proposta approvata e pubblicata.':'Proposta rifiutata.',true);return;
  }
  if(!['scenarios','scenario-proposals'].includes(view)||!(proposals?player(uid):admin())||!active())throw Error('Operazione non disponibile.');
  const id=cid,el=body.querySelector('[data-scenario-draft]');if(!el)throw Error('Editor non disponibile.');
  if(action==='scenarioPublish'){
   if(!scenarioDraft||!el.querySelector('[data-scenario-confirm]')?.checked)throw Error('Conferma la pubblicazione.');
   const result=await (proposals?cloud.proposeCampaignScenario(id,scenarioDraft.definition):cloud.publishCampaignScenario(id,scenarioDraft.definition));check();
   if(cid!==id||view!==expectedView)return;
   await scenarioCatalogue((proposals?'Proposta inviata: ':'Scenario pubblicato: ')+result.definition.name,proposals);return;
  }
  scenarioDraft=null;el.replaceChildren();
  if(action==='scenarioPreviewLocal'){
   const value=body.querySelector('[data-scenario-personal]')?.value;
   if(value==null||value===''||!scenarioLocal[Number(value)])throw Error('Seleziona uno scenario personale.');
   scenarioPreview(scenarioLocal[Number(value)]);return;
  }
  const file=body.querySelector('[data-scenario-file]')?.files[0];
  if(!file||file.size>32768)throw Error('Seleziona un singolo JSON scenario (massimo 32 KB).');
  const raw=await file.text();check();if(cid!==id||view!==expectedView)throw Error('Campagna cambiata.');
  scenarioPreview(cloud.parseCampaignScenario(raw));
 }
 async function exportRegulationPdf(versionId){
  const R=root.BCCampaignRanking,id=cid;
  if(!R||!id||view!=='ranking-config')throw Error('Apri il regolamento da esportare.');
  const [config,freshMeta,freshMembers]=await Promise.all([cloud.getRankingConfig(id),cloud.getMeta(id),cloud.getMembers(id)]);
  check();
  if(cid!==id||view!=='ranking-config'||!freshMeta||freshMembers?.[uid]?.state!=='active')throw Error('Accesso alla campagna non disponibile.');
  const bytes=R.reportPdf(R.regulationReport({meta:freshMeta,members:freshMembers,config,versionId,at:Date.now(),scenarioNames:standardNames}));
  const slug=String(freshMeta.name).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60)||'campagna';
  const filename='regolamento-'+slug+'-v'+config.versions[versionId].seq+'.pdf';
  await cloud.getRankingConfig(id);check();
  if(cid!==id||view!=='ranking-config')throw Error('Campagna cambiata durante l’esportazione.');
  if(root.BCNativeExport?.isNative()){const result=await root.BCNativeExport.save(filename,bytes);if(!result?.ok)return;}
  else if(typeof DL!=='undefined'&&DL){try{await DL.save({filename,data:bytes});}catch(e){if(e?.code==='declined')return;throw e;}}
  else {const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})),a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}}
  check();if(cid!==id||view!=='ranking-config')return;
  const notice=body.querySelector('[data-pdf-status]')||document.createElement('p');notice.dataset.pdfStatus='';notice.setAttribute('role','status');notice.textContent='PDF pronto: '+filename;if(!notice.isConnected)body.prepend(notice);
 }
 // 24.9A: reusable, account-scoped, local classification-rule drafts.
 // Filling an editor never publishes a version or changes a campaign.
 function presetArchive(){
  if(!admin()||!active()||view!=='ranking-config'||!root.BCCampaignRulePresets)throw Error('Modelli disponibili agli amministratori in preparazione o attività.');
  return root.BCCampaignRulePresets.archive(root.localStorage,uid);
 }
 function presetStatus(message='',selected=''){
  const box=body.querySelector('[data-ranking-presets]');if(!box)return;
  try{
   const rows=presetArchive().list();
   box.innerHTML='<h3>Modelli locali del regolamento</h3><p>Riutilizza punti e criteri, oppure anche le regole narrative, in più campagne. Nessuna versione viene pubblicata automaticamente.</p>'+
    '<label>Nome nuovo modello<input data-preset-name maxlength="80" placeholder="Es. Torneo"></label>'+btn('presetSave','Salva impostazioni correnti come modello')+btn('presetSaveFull','Salva modello completo (con testo)')+
    '<label>Modello salvato<select data-preset-select><option value="">Seleziona modello</option>'+rows.map(p=>'<option value="'+esc(p.name)+'"'+(selected===p.name?' selected':'')+'>'+esc(p.name)+' · '+(Object.hasOwn(p,'narrativeRules')?'Completo':'Classifica')+'</option>').join('')+'</select></label>'+
    '<div class="cp-toolbar">'+btn('presetApply','Carica nel modulo')+btn('presetExport','Esporta JSON')+btn('presetDelete','Elimina modello')+'</div>'+
    '<label>Importa modello JSON<input type="file" data-preset-file accept=".json,application/json"></label>'+btn('presetImport','Importa nell’archivio')+
    '<p role="status" data-preset-status>'+esc(message)+'</p>';
  }catch(e){box.innerHTML='<p role="status">'+esc('Archivio modelli non disponibile: '+(e.message||e))+'</p>';}
 }
 function rankingDraft(f){
  const e=f.elements,n=k=>{if(!e[k].value.trim())throw Error('Completa i campi numerici.');return Number(e[k].value);};
  const table={scale:n('scale'),majorThreshold:n('threshold'),points:{majorLoss:n('majorLoss'),loss:n('loss'),draw:n('draw'),win:n('win'),majorWin:n('majorWin')}};
  const ordering={method:e.method.value,bestN:n('bestN'),minPlayed:n('minPlayed'),replacement:e.replacement.value,tieBreakers:[1,2,3,4].map(i=>e['tie'+i].value).filter(x=>x!=='none')};
  return {table,ordering,honorRoll:e.honorRoll.checked};
 }
 async function presetAction(action){
  const P=root.BCCampaignRulePresets,a=presetArchive(),panel=body.querySelector('[data-ranking-presets]'),f=body.querySelector('[data-cloud-form="rankingConfig"]');
  if(!panel||!f)throw Error('Editor regolamento non disponibile.');
  if(action==='presetSave'||action==='presetSaveFull'){
   const p=a.save(P.create(panel.querySelector('[data-preset-name]').value,rankingDraft(f),action==='presetSaveFull'?f.elements.narrativeRules.value:undefined,action==='presetSaveFull'?drawPreferenceDraft(f):undefined));presetStatus('Modello salvato solo su questo dispositivo.',p.name);return;
  }
  if(action==='presetImport'){
   const file=panel.querySelector('[data-preset-file]').files[0];
   if(!file||file.size>P.MAX_BYTES)throw Error('Seleziona un file JSON valido (massimo 32 KB).');
   const p=P.parse(await file.text());check();presetArchive().save(p);presetStatus('Modello importato. Nessuna modifica alla campagna.',p.name);return;
  }
  const p=a.get(panel.querySelector('[data-preset-select]').value);
  if(!p)throw Error('Seleziona un modello.');
  if(action==='presetApply'){
   for(const [k,v] of Object.entries(p.settings)){const el=f.elements[k];if(k==='honorRoll')el.checked=v;else el.value=String(v);}
   if(Object.hasOwn(p,'narrativeRules'))f.elements.narrativeRules.value=p.narrativeRules;
   if(Object.hasOwn(p,'scenarioPreference'))applyDrawPreference(f,p.scenarioPreference);
   f.elements.confirm.checked=false;
   presetStatus('Modello caricato nel modulo. Verifica e conferma esplicitamente per pubblicare.',p.name);return;
  }
  if(action==='presetDelete'){
   if(!root.confirm('Eliminare il modello locale "'+p.name+'"? Le campagne non saranno modificate.'))return;
   a.remove(p.name);presetStatus('Modello locale eliminato.');return;
  }
  if(action==='presetExport'){
   const filename=Object.hasOwn(p,'narrativeRules')?'modello-regolamento-completo.json':'modello-regolamento-classifica.json',data=P.serialize(p);
   if(root.BCNativeExport?.isNative()){const result=await root.BCNativeExport.save(filename,data);if(!result?.ok)return;}
   else {const url=URL.createObjectURL(new Blob([data],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download=filename;document.body.appendChild(link);try{link.click();}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}}
   check();presetStatus('Esportazione JSON avviata.',p.name);
  }
 }
 async function rankingConfig(message=''){
  const R=root.BCCampaignRanking;
  if(!R)throw Error('Modulo classifica non disponibile.');
  stopPairs();view='ranking-config';section=section==='manage'?'manage':'overview';
  const [data,assignmentCatalogue]=await Promise.all([cloud.getRankingConfig(cid),cloud.getCampaignScenarios(cid)]);check();
  const head=data.head,history=data.versions||{},current=head?history[head.id]:null;
  if(head&&(!current||current.seq!==head.seq))throw Error('Storico regolamento incoerente. Riprova.');
  const defaults={table:{scale:5,majorThreshold:4,points:{majorLoss:0,loss:1,draw:2,win:3,majorWin:4}},ordering:{method:'total',bestN:2,minPlayed:1,tieBreakers:['wins','difference'],replacement:'retain'}};
  const {table,ordering,honorRoll=false}=current?R.settingsFromVersion(current):defaults;
  const options=[['none','Nessuno'],['wins','Vittorie'],['difference','Differenza punti vittoria'],['scored','Punti vittoria segnati'],['played','Partite giocate']];
  const select=(key,label,values,selected)=>'<label>'+label+'<select name="'+key+'">'+values.map(([v,t])=>'<option value="'+esc(v)+'"'+(String(v)===String(selected)?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>';
  const input=(key,label,v,min,max)=>'<label>'+label+'<input type="number" step="1" name="'+key+'" min="'+min+'" max="'+max+'" required value="'+v+'"></label>';
  const methodLabel={total:'Totale',average:'Media',best:'Migliori N'};
  const tieLabel=Object.fromEntries(options);
  const pref=root.BCCampaignRanking.scenarioPreference(current);
  const card=(id,v)=>{const x=R.settingsFromVersion(v),p=x.table.points,o=x.ordering;
   return '<article class="cp-member cp-rule-version'+(id===head?.id?' cp-rule-current':'')+'"><strong>Versione '+v.seq+(id===head?.id?' · Corrente':'')+'</strong><p>'+esc(new Date(v.at).toLocaleString('it-IT'))+' · '+esc(members[v.by]?.name||'Amministratore')+'</p><p>'+x.table.scale+' risultati'+(x.table.scale===5?' · Soglia '+x.table.majorThreshold:'')+'</p><div class="cp-rule-scores" aria-label="Punti classifica">'+(x.table.scale===5?[['Sconfitta maggiore',p.majorLoss],['Sconfitta',p.loss],['Pareggio',p.draw],['Vittoria',p.win],['Vittoria maggiore',p.majorWin]]:[['Sconfitta',p.loss],['Pareggio',p.draw],['Vittoria',p.win]]).map(([label,points])=>'<div class="cp-rule-score"><strong>'+esc(points)+'</strong><span>'+esc(label)+'</span></div>').join('')+'</div><p>'+esc(methodLabel[o.method])+(o.method==='best'?' '+o.bestN:'')+' · Minimo '+o.minPlayed+' · '+(o.replacement==='retain'?'Mantieni punti':'Azzera punti alla sostituzione')+'</p><p>Spareggi: '+esc(o.tieBreakers.map(t=>tieLabel[t]).join(', ')||'Nessuno')+'</p><p>Albo d’onore: '+(x.honorRoll?'Attivo':'Disattivato')+'</p><p data-scenario-preference>'+esc(preferenceLabel(R.scenarioPreference(v)))+'</p><details'+(id===head?.id?' open':'')+'><summary>Regole narrative</summary><p style="white-space:pre-wrap;overflow-wrap:anywhere" data-regulation-text>'+esc(R.displayNarrativeRules(v.narrativeRules??'')||'Nessuna regola narrativa.')+'</p></details>'+btn('regulationPdf','Esporta PDF regolamento V'+v.seq,id)+'</article>';
  };
  const editor=section==='manage'&&admin()&&active()?'<h3>'+ (current?'Pubblica una nuova versione':'Configura il regolamento')+'</h3><form data-cloud-form="rankingConfig" data-id="'+esc(head?.id||'')+'">'+
   '<fieldset class="cp-rule-fieldset"><legend>Regole narrative della campagna</legend><label>Testo delle regole<textarea name="narrativeRules" rows="6" maxlength="4000">'+esc(R.displayNarrativeRules(current?.narrativeRules??''))+'</textarea></label><p>Testo condiviso con i partecipanti attivi e gli osservatori. Non modifica automaticamente il motore di gioco. Massimo 4000 caratteri; non inserire dati personali.</p></fieldset><fieldset class="cp-rule-fieldset"><legend>Preferenze scenari standard</legend>'+select('scenarioPreferenceMode','Scelta suggerita',[['off','Libera (nessuna preferenza)'],['random','Sorteggio'],['random-unique','Sorteggio anti-ripetizione'],['assigned','Scenario assegnato (obbligatorio)']],pref.mode)+select('assignedScenario','Scenario assegnato',standardNames.map((n,i)=>[i+1,n]).concat(assignmentCatalogue.filter(r=>!r.invalid).map(r=>[18+Number(r.slot.slice(1)),r.definition.name+' · Pubblicazione '+r.slot.slice(1)])),pref.mode==='assigned'?(pref.slot?18+Number(pref.slot.slice(1)):pref.mask):1)+'<details><summary>Gruppo di scenari standard</summary><p>Seleziona almeno uno scenario per il sorteggio. Per la scelta libera il gruppo non viene utilizzato.</p>'+standardNames.map((n,i)=>'<label><input type="checkbox" name="preferenceMember" value="'+(i+1)+'"'+((pref.mask&(1<<i))?' checked':'')+'> '+esc(n)+'</label>').join('')+'</details><p>Le preferenze di sorteggio sono modificabili; lo scenario assegnato è obbligatorio per nuove proposte. Gli incontri già concordati non cambiano.</p></fieldset><fieldset class="cp-rule-fieldset"><legend>Punteggio classifica</legend><div class="cp-rule-fields">'+
   select('scale','Sistema risultati',[[3,'3 risultati'],[5,'5 risultati']],table.scale)+input('threshold','Soglia risultato maggiore (solo 5 risultati)',table.majorThreshold??1,1,999)+
   input('majorLoss','Punti sconfitta maggiore',table.points.majorLoss??table.points.loss,-99,99)+input('loss','Punti sconfitta',table.points.loss,-99,99)+input('draw','Punti pareggio',table.points.draw,-99,99)+input('win','Punti vittoria',table.points.win,-99,99)+input('majorWin','Punti vittoria maggiore',table.points.majorWin??table.points.win,-99,99)+
   '</div></fieldset><fieldset class="cp-rule-fieldset"><legend>Ordinamento, spareggi e sostituzioni</legend><div class="cp-rule-fields">'+select('method','Ordinamento',[['total','Totale'],['average','Media'],['best','Migliori N']],ordering.method)+input('bestN','N (solo migliori N)',ordering.bestN??1,1,100)+input('minPlayed','Minimo partite',ordering.minPlayed,0,100)+
   [1,2,3,4].map((n)=>select('tie'+n,'Spareggio '+n,options,ordering.tieBreakers[n-1]||'none')).join('')+
   select('replacement','Punti dopo sostituzione compagnia',[['retain','Mantieni'],['reset','Azzera per la nuova compagnia']],ordering.replacement)+
   '</div><label><input type="checkbox" name="honorRoll"'+(honorRoll?' checked':'')+'> Abilita albo d’onore (solo riconoscimenti celebrativi)</label></fieldset>'+
   '<label><input type="checkbox" name="confirm" required> Confermo la pubblicazione: la versione precedente rimane nello storico.</label><button class="cp-primary">Pubblica regolamento campagna</button></form>':'<p>Regolamento in sola lettura.</p>';
  const previous=Object.entries(history).filter(([id])=>id!==head?.id).sort((a,b)=>b[1].seq-a[1].seq);
  const editable=section==='manage'&&admin()&&active();
  show('<div class="cp-rule-page"><div class="cp-rule-heading">'+title('Regolamento campagna')+'<div class="cp-admin-actions">'+btn('refresh',section==='manage'?'Torna alla gestione':'Torna alla panoramica')+btn('rankingConfig','Aggiorna regolamento')+'</div></div>'+(message?'<p class="cp-rule-notice" role="status">'+esc(message)+'</p>':'')+'<p>Le nuove prenotazioni conservano la versione corrente, incluse le regole narrative. Le prenotazioni già esistenti non vengono modificate. La classifica usa i punteggi della versione associata a ogni risultato ufficiale definitivo. L’ordinamento segue la versione corrente.</p><div class="cp-rule-layout'+(editable?'':' cp-rule-readonly')+'"><div class="cp-admin-stack"><section class="cp-admin-panel">'+
   (current?'<h3>Versione corrente</h3>'+card(head.id,current):'<h3>Versione corrente</h3><p>Nessun regolamento classifica pubblicato. Gli incontri senza versione restano storici non classificati.</p>')+'</section>'+
   '<details class="cp-admin-panel cp-rule-history"><summary>Versioni precedenti ('+previous.length+')</summary><div class="cp-rule-cards">'+(previous.map(([id,v])=>card(id,v)).join('')||'<p>Nessuna versione precedente.</p>')+'</div></details></div><div class="cp-admin-stack"><section class="cp-admin-panel cp-rule-editor">'+editor+'</section>'+
   (editable&&root.BCCampaignRulePresets?'<section class="cp-admin-panel cp-rule-presets" data-ranking-presets></section>':'')+'</div></div></div>');
  presetStatus();
 }
 function drawPreferenceDraft(f){
  const mode=f.elements.scenarioPreferenceMode.value,mask=mode==='off'?262143:mode==='assigned'?Number(f.elements.assignedScenario.value):Array.from(f.querySelectorAll('input[name=preferenceMember]:checked')).reduce((n,el)=>n|(1<<(Number(el.value)-1)),0);
  return root.BCCampaignRanking.normalizeScenarioPreference(mode==='assigned'&&mask>18?{mode,mask:19,slot:'s'+(mask-18)}:{mode,mask});
 }
 function applyDrawPreference(f,p){
  f.elements.scenarioPreferenceMode.value=p.mode;if(p.mode==='assigned')f.elements.assignedScenario.value=String(p.slot?18+Number(p.slot.slice(1)):p.mask);
  for(const el of f.querySelectorAll('input[name=preferenceMember]'))el.checked=Boolean(p.mask&(1<<(Number(el.value)-1)));
 }
 function preferenceLabel(p){
  if(p.mode==='assigned')return 'Scenario assegnato obbligatorio: '+(p.mask<=18?scenarioName(p.mask):'Personalizzato · pubblicazione '+p.slot.slice(1));
  if(p.mode==='off')return 'Scenari: scelta libera (nessuna preferenza).';
  return 'Scenari: '+(p.mode==='random-unique'?'sorteggio anti-ripetizione':'sorteggio')+' · '+root.BCCampaignRanking.scenarioPreferenceIndices(p).map(scenarioName).join(' · ');
 }
 async function rankingPublish(f){
  if(!admin()||!active()||!f.elements.confirm.checked)throw Error('Pubblicazione non disponibile.');
  const saved=await cloud.publishRanking(cid,f.dataset.id||null,{...rankingDraft(f),narrativeRules:f.elements.narrativeRules.value,scenarioPreference:drawPreferenceDraft(f)});check();await rankingConfig('Versione '+saved.version.seq+' pubblicata.');
 }
 async function rankingAdjustmentSubmit(f){
  if(!admin()||meta.status!=='active'||!f.elements.confirm.checked)throw Error('Movimento non disponibile.');
  const e=f.elements,points=Number(e.points.value);
  if(!eligible(e.player.value)||!Number.isSafeInteger(points)||!points||!e.reason.value.trim())throw Error('Controlla giocatore, punti e motivazione.');
  await cloud.createRankingAdjustment(cid,f.dataset.id,f.dataset.version,e.player.value,points,e.reason.value);check();await detail(cid,'ranking');
 }
 async function rankingDecisionSubmit(f){
  if(!admin()||meta.status!=='active'||!f.elements.confirm.checked)throw Error('Decisione non disponibile.');
  const e=f.elements;
  await cloud.decideRankingAdjustment(cid,f.dataset.id,e.state.value,e.reason.value);check();await detail(cid,'ranking');
 }
 async function action(a,id){switch(a){case 'narrativeMore':await loadNarrativeHome(true);break;case 'narrativeRetry':await loadNarrativeHome(false);break;case 'narrativeCreate':case 'narrativeRead':case 'narrativeJoin':if(!narrativeVisible())throw Error('Campagne narrative non disponibili.');await stopRoom();stopPairs();narrativePane?.dispose();narrativePane=null;view='narrative-preparation';cid='';meta=null;show('<section data-narrative-pane></section>');narrativePane=root.BCNarrativeOnline.create({host:body.querySelector('[data-narrative-pane]'),request:narrativeRequest,uid,dataVersion,embedded:true,onNavigation:paintNarrativeNavigation,start:a==='narrativeCreate'?'create':a==='narrativeRead'?'read':'join',startId:id,alive:()=>alive()&&view==='narrative-preparation',onBack:()=>run(()=>list()),onOffline:()=>{leaveWorkspace();root.BCCampaignOffline.open({uid,verified:true,displayName:label})}});break;case 'gearProbe':if(!probeVisible())throw Error('Collaudo non disponibile.');view='gearProbe';show(btn('list','Torna alle campagne')+title('Collaudo tecnico C2')+'<p>Crea due campagne sintetiche, senza leggere armate personali o campagne esistenti. Verifica acquisto reale, rifiuto scrittura diretta, replay, concorrenza, sospensione, audit e isolamento. In caso di successo le due campagne vengono archiviate come evidenza di test; in caso di errore restano disponibili per l’analisi. Non ripetere se un esito non è verificato.</p>'+btn('gearProbeRun','Confermo: crea due campagne di prova','','cp-primary'));break;case 'gearProbeRun':{if(!probeVisible()||view!=='gearProbe')throw Error('Collaudo non disponibile.');view='gearProbeRunning';show(title('Collaudo tecnico C2')+'<p role="status">Verifica in corso…</p><ol data-gear-report></ol>');const result=await runGearProbe(entry=>{if(alive()){const li=document.createElement('li');li.textContent=entry.label;body.querySelector('[data-gear-report]')?.append(li);}});check();const status=body.querySelector('[role=status]');status.textContent=result.ok?('COLLAUDO SUPERATO: '+result.checks+' verifiche'):('COLLAUDO INTERROTTO: '+result.checks+' verifiche. '+result.error);status.setAttribute('role',result.ok?'status':'alert');body.insertAdjacentHTML('beforeend',btn('list','Torna alle campagne'));break;}case 'pruneIndex':if(root.confirm('Rimuovere soltanto i riferimenti del tuo account che non sono più accessibili? I dati e lo storico delle campagne non verranno modificati.')){await cloud.pruneUnavailable();await list();}break;case 'recoverOwner':recoveryForm();break;case 'exportArchive':await exportArchive();break;case 'deletionInfo':show(btn('refresh','Torna alla campagna')+title('Eliminazione definitiva')+'<p>Non disponibile automaticamente. La cancellazione completa richiede una procedura privilegiata separata, verificata e autorizzata; deve includere indici degli altri account e tutti i sottoarchivi. Esporta prima l’archivio. Nessun dato viene cancellato.</p>');break;case 'turnAccept':case 'turnWithdraw':{const ts=await cloud.getTurns(cid);if(!ts.head)throw Error('Turno non disponibile.');if(a==='turnAccept')await cloud.acceptFixtureOffer(cid,ts.head.id,id);else await cloud.withdrawFixtureOffer(cid,ts.head.id,id);await turnsPanel(a==='turnAccept'?'Abbinamento accettato.':'Proposta rimossa.');break;}case 'turnsPanel':await turnsPanel();break;case 'scenarioCatalogue':await scenarioCatalogue();break;case 'scenarioProposals':await scenarioCatalogue('',true);break;case 'scenarioPreviewLocal':case 'scenarioPreviewFile':case 'scenarioPublish':case 'scenarioApprove':case 'scenarioReject':await scenarioAction(a,id);break;case 'presetSave':case 'presetSaveFull':case 'presetApply':case 'presetImport':case 'presetExport':case 'presetDelete':await presetAction(a);break;case 'regulationPdf':await exportRegulationPdf(id);break;case 'rankingPdf':await exportCampaignPdf('ranking');break;case 'chroniclePdf':await exportCampaignPdf('chronicle');break;case 'noticeRead':case 'noticePageRead':case 'noticePage':case 'noticeFilter':await notificationAction(a,id);break;case 'chroniclePage':await chronicleNavigate({page:Number(id)});break;case 'chronicleView':await chronicleNavigate({view:id,type:'',page:1});break;case 'rankingRecover':{const c=officialBy(id);if(!c)throw Error('Incontro non disponibile.');await cloud.recoverRankingResult(c);await detail(cid,'ranking');break;}case 'rankingConfig':await rankingConfig();break;case 'rankingPreview':rankingPreview();break;case 'normalClose':case 'forceClose':if(!admin())throw Error('Operazione riservata agli amministratori.');closeForm(a==='forceClose');break;case 'companyChanges':await companyChanges();break;case 'companyCorrection':await companyChangeForm(id,'correction');break;case 'companyReplacement':await companyChangeForm(uid,'replacement');break;case 'companyInspect':await inspectCompanyChange(id);break;case 'companyRevoke':await cloud.revokeCompanyDelegate(cid,id);await companyChanges();break;case 'replacementToggle':await cloud.setReplacementAllowed(cid,meta.replacementAllowed!==true);await companyChanges();break;case 'transferOwnership':transferOwnershipForm(id);break;case 'memberDeparture':memberDepartureForm(id);break;case 'archive':if(!founder())throw Error('Operazione riservata al fondatore.');await cloud.changeStatus(cid,'archived');await detail(cid,'manage');break;case 'menuRefresh':if(view==='list')await list();else if(cid)await detail(cid,section);else if(view==='narrative-preparation')await narrativePane?.refresh?.();break;case 'menuAccount':await stopRoom();leaveWorkspace();root.BCAccountUI?.open();break;case 'close':await stopRoom();leaveWorkspace();break;case 'section':if(id==='home'){await list();break;}if(view==='narrative-preparation'&&narrativePane){await narrativePane.navigate(id);break;}if(cid&&['overview','company','manage','battles','ranking','chronicle','notifications','delegations'].includes(id))await detail(cid,id);break;case 'refresh':if(cid)await detail(cid,section);break;case 'list':await list();break;case 'new':formNew();break;case 'join':joinForm();break;case 'detail':await detail(id);break;case 'invite':await invite();break;case 'companyInspection':await companyInspection();break;case 'companyEquipment':await companyInspection(true);break;case 'foundCompany':foundCompany();break;case 'enrollFile':enrollFile();break;case 'exportCompany':await exportCompany();break;case 'ownHistory':await ownHistory();break;case 'enroll':enroll();break;case 'approve':await cloud.reviewCompany(cid,id,'approved');await detail(cid,section);break;case 'reject':reasonForm(id);break;case 'appoint':case 'revokeAdmin':await cloud.setAdmin(cid,id,a==='appoint');await detail(cid,section);break;case 'activate':await cloud.changeStatus(cid,'active');await detail(cid,section);break;case 'turnBattles':await detail(cid,'battles');break;case 'turnOfficialForm':{const rows=await cloud.getTurnCalendar(cid),g=rows.find(x=>x.fixtureId===id&&x.current&&x.b&&[x.a,x.b].includes(uid)&&['scheduled','retry'].includes(x.status));if(!g)throw Error('Incontro già collegato o non disponibile. Aggiorna.');await officialForm(g.a===uid?g.b:g.a,g);break;}case 'officialForm':await officialForm(id);break;case 'officialReserve':{const c=officialBy(id);if(!c||!officialReady())throw Error('Incontro non disponibile.');try{await cloud.reserveOfficial(c);}catch(e){if(permission(e))throw Error('Prenotazione non disponibile: verifica che entrambe le compagnie siano libere.');throw e;}break;}case 'officialCreate':case 'officialResume':{const c=officialBy(id);if(!c||!officialReady())throw Error('Incontro non disponibile.');try{await officialGame(c,a==='officialCreate'?'create':'resume');}catch(e){await detail(cid,'battles');throw e;}break;}case 'officialOfflineSync':{const c=officialBy(id);if(!c)throw Error('Incontro non trovato.');await offlineSync(c);break;}case 'offlineSyncRefresh':if(offlineSelection)await offlineSync(offlineSelection);break;case 'officialOfflinePrepare':{const c=officialBy(id);if(!c||!officialReady())throw Error('Incontro non disponibile.');const p=await cloud.prepareOfficialOffline(c);check();root.BCCampaignOffline.createStore(root.localStorage,uid).save(p);leaveWorkspace();root.BCCampaignOffline.open({uid,verified:true,displayName:label});break;}case 'offlinePackages':await stopRoom();leaveWorkspace();root.BCCampaignOffline.open({uid,verified:true,displayName:label});break;case 'officialReceipt':{const c=officialBy(id);if(!c||!officialView())throw Error('Incontro non disponibile.');await verifyOfficialReceipt(c);break;}case 'officialRelease':{const c=officialBy(id);if(!c||!officialView())throw Error('Incontro non disponibile.');await cloud.cancelReservation(c);break;}case 'officialAccept':case 'officialDecline':case 'officialCancel':{const c=officialBy(id);if(!c||!officialReady())throw Error('Incontro non disponibile.');await cloud.respondOfficial(c,({officialAccept:'accepted',officialDecline:'declined',officialCancel:'cancelled'})[a]);break;}case 'challenge':if(!eligible(id)||!eligible(uid)||!pairReady(id))throw Error('Avversario non disponibile.');if(challenges().some(c=>[c.from,c.to].includes(id)&&['requested','accepted'].includes(c.state)))throw Error('Sfida già disponibile.');await transport.request(cid,id);break;case 'accept':case 'decline':case 'cancel':{const c=challengeBy(id);if(!c||!validChallenge(c))throw Error('Sfida non disponibile.');await transport.respond(c,{accept:'accepted',decline:'declined',cancel:'cancelled'}[a]);break;}case 'createRoom':case 'resume':{const c=challengeBy(id);if(!c||!validChallenge(c))throw Error('Sfida non disponibile.');try{await game(c,a==='createRoom'?'create':'resume');}catch(e){await detail(cid,section);throw e;}break;}case 'offline':try{await game(null,'offline');}catch(e){await detail(cid,section);throw e;}break;case 'end':await detail(cid,section);break;}}
 async function submit(f){const e=f.elements;switch(f.dataset.cloudForm){case 'turnManual':case 'turnOffer':case 'turnDate':case 'turnRandom':{
  const raw=e.scheduled?.value,date=raw?new Date(raw).getTime():0,tid=f.dataset.id;
  if(f.dataset.cloudForm==='turnManual')await cloud.addManualFixture(cid,tid,e.a.value,e.b.value,date);
  else if(f.dataset.cloudForm==='turnOffer')await cloud.offerFixture(cid,tid,e.to.value,date);
  else if(f.dataset.cloudForm==='turnDate')await cloud.scheduleTurnFixture(cid,tid,f.dataset.game,date,e.reason.value);
  else {if(!e.confirm.checked)throw Error('Conferma il sorteggio.');await cloud.generateRandomFixtures(cid,tid);}
  await turnsPanel('Calendario aggiornato.');break;}case 'turnSettings':if(!admin()||!active())throw Error('Operazione riservata agli amministratori.');await cloud.saveTurnSettings(cid,Number(f.dataset.revision),{pairing:e.pairing.value,battles:Number(e.battles.value)});await turnsPanel('Configurazione salvata.');break;case 'turnOpen':if(!e.confirm.checked||!admin()||meta.status!=='active')throw Error('Conferma l’apertura del turno.');await cloud.openTurn(cid,Number(f.dataset.revision),f.dataset.id||null);await turnsPanel('Turno aperto.');break;case 'turnDecision':if(!e.confirm.checked||!admin())throw Error('Conferma la decisione.');await cloud.decideTurnFixture(cid,f.dataset.id,f.dataset.game,e.reason.value);await turnsPanel('Decisione registrata.');break;case 'turnClose':if(!e.confirm.checked||!admin()||meta.status!=='active')throw Error('Conferma la chiusura del turno.');await cloud.closeTurn(cid,f.dataset.id,e.reason.value);await turnsPanel('Turno chiuso.');break;case 'storyEvent':if(!e.confirm.checked||!admin()||meta.status!=='active')throw Error('Conferma la pubblicazione come amministratore.');await cloud.publishStoryEvent(cid,e.text.value,e.adjustment.value||null);await detail(cid,'chronicle');break;case 'narrative':if(!e.confirm.checked)throw Error('Conferma la pubblicazione.');await cloud.publishNarrative(cid,f.dataset.id,e.text.value);await detail(cid,'chronicle');break;case 'chronicleFilter':await chronicleNavigate({type:e.type.value,person:e.person.value,page:1});break;case 'rankingAdjustment':await rankingAdjustmentSubmit(f);break;case 'rankingDecision':await rankingDecisionSubmit(f);break;case 'rankingConfig':await rankingPublish(f);break;case 'rankingPreview':rankingPreview(e);break;case 'offlineDeclare':case 'offlineCommit':case 'offlineWithdraw':case 'offlineRestart':await offlineSubmit(f.dataset.cloudForm);break;case 'normalClose':await cloud.changeStatus(cid,'concluded');await detail(cid,'manage');break;case 'forceClose':await cloud.forceConclude(cid,e.reason.value);await detail(cid,'manage');break;case 'new':{if(e.mode.value==='narrative'){await action('narrativeCreate');break;}let opts={name:e.name.value,mode:e.mode.value,limit:Number(e.limit.value),companies:e.companies.value,visibility:e.visibility.value};for(const k of ['founderPlayer','lateJoin','spectators','companyApproval'])opts[k]=e[k].checked;await detail(await cloud.create(opts,label));break;}case 'join':{const {code,narrative}=parseCampaignInvite(e.code.value);if(narrative){await action('narrativeJoin',code);break;}try{await detail(await cloud.join(code,label));}catch(err){if(permission(err))throw Error('Accesso non consentito. Verifica che il secondo account sia abilitato al collaudo, l’invito sia valido, la campagna accetti nuovi ingressi e non sia già stato usato da questo account.');throw err;}break;}case 'invite':{const code=await cloud.issueInvite(cid,{kind:e.kind.value,maxUses:Number(e.maxUses.value),days:Number(e.days.value)}),url=new URL(location.href);url.hash='campaign-invite='+encodeURIComponent(code);show(btn('refresh','Torna alla campagna')+title('Condividi invito')+`<label>Codice<input readonly value="${esc(code)}"></label><label>Link<input readonly value="${esc(url.href)}"></label><canvas aria-label="QR invito"></canvas>`);if(root.BCCampaignQR)await root.BCCampaignQR.draw(body.querySelector('canvas'),url.href);break;}case 'foundFaction':foundFaction(e.faction.value);break;case 'foundConfirm':{if(!canFound()||!e.confirm.checked)throw Error('Conferma fondazione non disponibile.');const command=[0,1,2].map(i=>({index:Number(e['index'+i].value),path:e['path'+i].value,name:e['name'+i].value})),src=foundation.build(e.name.value,f.dataset.id,command);await cloud.submitCompany(cid,src.army,src.summary,'new');await detail(cid,'company');break;}case 'enrollFilePreview':await previewPortable(f);break;case 'enrollFileConfirm':await confirmPortable(f);break;case 'enroll':{const src=rosterSource();await cloud.submitCompany(cid,src.army,src.summary,e.origin.value);await detail(cid,section);break;}case 'official':{const fixture=f.dataset.fixture?{turnId:f.dataset.turn,fixtureId:f.dataset.fixture}:null,raw=e.scheduledAt?.value,at=fixture?Number(f.dataset.date):raw?new Date(raw).getTime():0;const selection=e.scenarioIndex.value,random=['random','random-unique'].includes(selection),group=random?(e.drawGroup.value==='custom'?Array.from(f.querySelectorAll('input[name=drawMember]:checked'),x=>x.value.startsWith('custom:')?x.value:Number(x.value)):e.drawGroup.value):'all';const drawn=await cloud.requestOfficial(cid,f.dataset.id,at,random||selection.startsWith('custom:')?selection:selection?Number(selection):null,group,fixture);await detail(cid,'battles');if(drawn.drawInfo){const info=drawn.drawInfo,p=document.createElement('p');p.setAttribute('role','status');p.dataset.scenarioDraw='';p.textContent=!info.antiRepeat?'Sorteggio dal gruppo: '+info.groupSize+' scenari.':info.fallback?('Tutti gli scenari del gruppo ('+info.groupSize+') sono già stati giocati: sorteggio sullo stesso gruppo.'):'Scenari già giocati esclusi: '+info.playedCount+' · Scenari disponibili: '+info.eligibleCount;body.prepend(p);}break;}case 'companyChange':{if(!e.confirm.checked)throw Error('Conferma la richiesta.');const kind=f.dataset.kind,target=f.dataset.id;let src;if(kind==='replacement'){src=rosterSource();}else{const old=await cloud.getCompany(cid,target),base=await cloud.getRoster(cid,target);if(old.revision!==Number(f.dataset.revision))throw Error('Compagnia aggiornata. Ricarica.');const data=JSON.parse(e.roster.value);src={army:{name:e.name.value,data},summary:{...old.summary,name:e.name.value,rating:Number(e.rating.value),hasWanderer:!!data.wand}};}await cloud.proposeCompanyChange(cid,target,kind,src.army,src.summary,e.origin?.value||'new',e.reason.value,e.delegate?.value||'',Number(f.dataset.revision));await companyChanges();break;}case 'companyDecision':{if(!e.confirm.checked)throw Error('Conferma la decisione.');await cloud.decideCompanyChange(cid,f.dataset.id,e.state.value,e.reason.value);await companyChanges();break;}case 'recoverOwner':{if(!e.confirm.checked)throw Error('Conferma il recupero.');try{await cloud.recoverOwnership(cid,e.reason.value);}catch(err){if(permission(err))throw Error('Recupero non consentito: il fondatore non risulta definitivamente chiuso oppure i tuoi permessi sono cambiati.');throw err;}await detail(cid,'manage');break;}case 'transferOwnership':{if(!e.confirm.checked||!founder())throw Error('Operazione riservata al fondatore.');await cloud.transferOwnership(cid,f.dataset.id,e.reason.value);await detail(cid,'manage');break;}case 'memberDeparture':{const target=f.dataset.id;if(!e.confirm.checked||!canDepart(target))throw Error('Operazione non disponibile.');try{await cloud.leave(cid,target,e.reason?.value||'');}catch(err){if(permission(err))throw Error('Operazione non disponibile: verifica ruolo, stato e incontri ufficiali ancora impegnati.');throw err;}if(target===uid)await list();else await detail(cid,'manage');break;}case 'reject':await cloud.reviewCompany(cid,f.dataset.id,'rejected',e.reason.value);await detail(cid,section);break;}}
 function open(){
  if(!identityValid())throw Error('Accedi con un account personale verificato.');
  if(box&&!box.hidden)return;
  if(!box){
   box=document.createElement('section');box.id='bcCampaignPreview';box.className='cp-workspace';box.hidden=true;box.setAttribute('aria-label','Modalità campagna');
   box.innerHTML=`<header><div class="cp-top-strip"><small>Account: ${esc(label)} · Test<span data-campaign-role></span></small><button type="button" class="cp-exit cp-primary" data-cloud="close" data-id="" aria-label="Uscita modalità campagna" title="Uscita modalità campagna">Uscita modalità campagna</button><details class="cp-more"><summary aria-label="Altre opzioni campagna" title="Altre opzioni campagna">⋮</summary><div>${btn('menuRefresh','Aggiorna')}${btn('menuAccount','Account')}</div></details></div><div class="cp-masthead"><div class="cp-heading"><h1 data-campaign-name>Campagne online</h1></div><div class="cp-toolbar cp-home-actions" hidden>${artBtn('new','Crea campagna','','create','Crea\ncampagna')}${artBtn('join','Entra con invito','','join','Entra con\ninvito')}${artBtn('offlinePackages','Incontri offline preparati','','offline','Incontri\noffline')}</div></div></header><nav aria-label="Navigazione campagna" hidden>${artBtn('list','Torna alle campagne','','return-campaigns','Campagne')}${artBtn('section','Gestisci campagna','manage','manage','Gestione')}${artBtn('section','Panoramica campagna','overview','overview','Panoramica')}${artBtn('section','La mia compagnia','company','company','Compagnia')}${artBtn('section','Incontri','battles','battles')}${artBtn('section','Classifica','ranking','ranking')}${artBtn('section','Percorso narrativo','path','overview','Percorso')}${artBtn('section','Cronache','chronicle','chronicle')}${artBtn('section','Notifiche','notifications','notifications')}${artBtn('section','Convalide delegate','delegations','company','Convalide')}</nav><main></main>`;
   document.body.append(box);body=box.querySelector('main');root.addEventListener('resize',revealNav);
   box.addEventListener('click',e=>{const b=e.target.closest('[data-cloud]');if(b){box.querySelector('.cp-more').open=false;run(()=>action(b.dataset.cloud,b.dataset.id));}});
   box.addEventListener('change',e=>{if(e.target.matches('form[data-cloud-form=new] select[name=mode]')&&e.target.value==='narrative'){run(()=>action('narrativeCreate'));return;}const f=e.target.closest('form[data-cloud-form=official]');if(f&&['scenarioIndex','drawGroup','drawMember'].includes(e.target.name))updateDrawGroup(f);});
   box.addEventListener('submit',e=>{if(!e.target.matches('[data-cloud-form]'))return;e.preventDefault();run(()=>submit(e.target));});
  }
  returnFocus=document.activeElement;returnScroll=root.scrollY||0;document.documentElement.classList.add('bc-campaign-mode');root.scrollTo?.(0,0);box.hidden=false;
  box.querySelector('[data-cloud=close]').focus({preventScroll:true});
  return run(async()=>{const code=new URLSearchParams(location.hash.slice(1)).get('campaign-invite');if(code){cid='';meta=null;section='overview';joinForm(code);const clean=cleanCampaignInvite(location.href,true);if(clean)try{history.replaceState(history.state,'',clean)}catch{}}else await list();});
 }
 function dispose(){root.removeEventListener('resize',revealNav);revokePending=false;stopAccess?.();stopAccess=null;cardCache=[];members={};records={};meta=null;stopPairs();const old=mounted;mounted=null;old?.dispose().catch(()=>{});leaveWorkspace();box?.remove();box=null;cloud.dispose();transport.dispose();}
 return Object.freeze({open,dispose,selectorOptions:()=>[],openSelection:()=>{open();return true;},getCampaigns:()=>cardCache.slice()});
}
root.BCCampaignCloudUI=Object.freeze({create,parseCampaignInvite,cleanNarrativeInvite,cleanCampaignInvite,narrativePage});
})(window);

