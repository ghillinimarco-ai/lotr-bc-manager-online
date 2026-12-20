/* Chapter 8: deterministic, offline rehearsal. No room ID, storage, camera,
 * clipboard, network, real dice API or company mutations are used here.
 * Each view is a pure projection of the current tutorial step; rewinding
 * therefore restores its exact demonstration state. */
(function(){
 'use strict';
 const target=' data-tut-online-target';
 const action=' data-tut-online-target data-tut-online-action';
 const button=(label,active=false,primary=true)=>'<button type="button" class="btn'+(primary?' pri':'')+'"'+(active?action:' disabled')+'>'+label+'</button>';
 const section=(title,body,highlight=false,cls='bc-lobby-plan')=>'<section class="'+cls+'"'+(highlight?target:'')+'><h3>'+title+'</h3>'+body+'</section>';
 const text=(s)=>'<p class="mu">'+s+'</p>';
 const company=(name,faction)=>'<strong>'+name+'</strong><span class="mu">'+faction+'</span><b>60 pt</b>';
 const own='<div class="bc-lobby-comparison">'+company('Armata di prova','Minas Tirith')+'</div>';
 const players=(connected=true,highlight=false)=>'<div class="bc-lobby-players"'+(highlight?target:'')+'><div class="bc-lobby-player"><strong>Giocatore 1 (tu)</strong><span class="bc-lobby-on">Connesso</span>'+company('Armata di prova','Minas Tirith')+'</div><div class="bc-lobby-player"><strong>Giocatore 2</strong><span class="'+(connected?'bc-lobby-on':'mu')+'">'+(connected?'Connesso':'Non connesso')+'</span>'+(connected?company('Avversario di prova','Cirith Ungol'):text('In attesa'))+'</div></div>';
 const invite=active=>'<div class="bc-lobby-invite"><label>Codice di invito (esempio)</label><strong class="bc-lobby-code">SOLO-TUTORIAL</strong>'+button('Copia codice',false,false)+button('Copia link di invito',active,false)+button('Condividi invito')+'<div class="bc-tutorial-qr" role="img" aria-label="Segnaposto QR non scansionabile">▦</div>'+text('QR dimostrativo · non scansionabile')+'</div>';
 const lobby=(view)=>'<h3>✦ Battaglia online</h3>'+(view==='company'?own.replace('bc-lobby-comparison"','bc-lobby-comparison"'+target):own)+'<section class="bc-lobby-plan bc-lobby-identity"'+(view==='identity'?target:'')+'><div><span class="bc-lobby-label">Accesso alla battaglia</span><p>Modalità: <strong>Ospite</strong></p></div>'+button('Usa account personale',false,false)+'</section>'+text('Crea una stanza privata o inserisci il codice ricevuto dal tuo avversario.')+'<section class="bc-lobby-plan bc-lobby-start"><h3>Inizia una battaglia</h3>'+button('Crea battaglia online',view==='create')+button('Inquadra QR Code',view==='join',false)+'<label>Codice o link di invito</label><input class="bc-lobby-code-input" aria-label="Codice o link di invito" disabled><div class="bc-lobby-ready">'+button('Incolla invito',false,false)+button('Unisciti alla battaglia')+'</div></section>'+(view==='recover'?section('Stanze da recuperare','<strong>SOLO-TUTORIAL</strong>'+button('Rientra nell’ultima stanza',true,false)+text('Usa la compagnia e l’identità originali sullo stesso dispositivo.')):'')+text('Le schede della battaglia e le fotografie restano sul dispositivo.');
 const demoField=(label,value,type='text')=>'<label>'+label+'<input type="'+type+'" value="'+value+'" disabled></label>';
 const accountPanel=(name,body,highlight=false)=>'<section class="bc-account-section"'+(highlight?target:'')+'><h3 class="bc-account-demo-summary">'+name+'</h3><div class="bc-account-section-body">'+body+'</div></section>';
 function account(view){
  const header='<h3>✦ Account personale</h3>';
  if(view==='account-entry')return '<h3>Menu ⋮</h3>'+button('Tutorial',false,false)+button('Account',true,false)+button('Gestione armate ▸',false,false)+button('Personalizzazione e impostazioni ▸',false,false);
  if(view==='account-register')return header+demoField('Email','comandante@example.invalid','email')+demoField('Password','••••••••','password')+button('Accedi')+button('Crea un account',true,false)+button('Password dimenticata?',false,false);
  if(view==='account-verify')return header+text('Email da verificare')+button('Invia email di verifica',false,false)+button('Ho verificato l’email',true);
  const identity=header+'<div class="bc-lobby-comparison"><strong>comandante@example.invalid</strong><span>✓ Email verificata (esempio)</span></div>';
  if(view==='account-profile')return identity+accountPanel('Profilo giocatore',demoField('Nome giocatore','Aldor')+button('Salva nome giocatore',true));
  if(view==='account-select')return identity+accountPanel('Armate da salvare','<label><input type="checkbox" checked disabled> Armata di prova</label><label><input type="checkbox" disabled> Seconda compagnia di prova</label>'+button('Salva selezione locale',true));
  if(view==='account-backup')return identity+accountPanel('Backup online',text('Selezione salvata: 1 armata')+button('Controlla backup online',false,false)+button('Salva armate nel cloud',true));
  if(view==='account-restore')return identity+accountPanel('Backup online',text('Backup disponibile: 1 armata · senza fotografie')+button('Ripristina come nuove armate',true));
  if(view==='account-sync')return identity+accountPanel('Sincronizzazione automatica',text('Disattivata')+button('Attiva sincronizzazione',true));
  if(view==='account-conflict')return identity+accountPanel('Sincronizzazione automatica','<p class="bc-lobby-recovery">Sincronizzazione sospesa: il backup è cambiato su un altro dispositivo.</p>'+button('Verifica sincronizzazione',false,false),true);
  if(view==='account-security')return identity+accountPanel('Sicurezza account',text('Operazione irreversibile: elimina account e backup online.')+button('Elimina account personale',false,false),true);
  return identity+accountPanel('Profilo giocatore',text('Aldor · Armata di prova'))+accountPanel('Backup online',text('Copia dimostrativa salvata'))+accountPanel('Sincronizzazione automatica',text('Attiva nella simulazione'));
 }

 const prepare=(view)=>'<h3>✦ Sala d’attesa</h3>'+players(true,view==='connected')+'<div class="bc-lobby-comparison"><span class="mu">Differenza di rating</span><b>0 pt</b><strong>Nessun vantaggio da rating</strong></div>'+section('Preparazione della battaglia',view==='connected'||view==='prepare'?text('Blocca i rating per scegliere vantaggio e scenario insieme.')+button('Prepara battaglia',view==='prepare'):
 '<h4>Vantaggio da rating</h4>'+(view==='advantage'?button('Prosegui senza vantaggio',true):'<p><strong>Nessun vantaggio</strong></p><h4>Scenario</h4>'+(view==='scenario'?'<label>Scenario ufficiale</label><select disabled><option>Scegli scenario</option></select>'+button('Conferma scenario')+'<div class="bc-lobby-dice"><label>Tabella D6<select disabled><option>1</option></select></label><label>Risultato D6<select disabled><option>1</option></select></label></div>'+button('Usa i risultati',false,false)+button('Dadi virtuali',true)+button('Prosegui senza scenario',false,false):'<p><strong>Chance Encounter</strong> · D6 1 / 1</p>'+(view==='scenario-result'?'<div class="bc-tutorial-dice"'+target+' aria-label="Dadi di esempio: uno e uno"><span>⚀</span><span>⚀</span></div>':'<h4>Conferma della preparazione</h4><div class="bc-lobby-ready"><span>Giocatore 1: '+(view==='start'?'✓ Confermato':'In attesa')+'</span><span>Giocatore 2: '+(view==='start'?'✓ Confermato':'In attesa')+'</span></div>'+(view==='ready'?button('Conferma preparazione',true):'<label>Modalità tempo</label><select disabled><option>Cronometro</option><option>Timer</option></select>'+button('Inizia battaglia online',true))))));
 const score=(view)=>section('Scenario · Chance Encounter','<h4>Punti vittoria</h4><div class="bc-scenario-score"><div class="bc-scenario-score-row"><b>Criterio</b><b>Tu</b><b>Avv.</b></div><div class="bc-scenario-score-row"><label for="bcTutorialOnlinePV">Leader nemico (ferito)</label><select id="bcTutorialOnlinePV"'+(view==='points'?action:' disabled')+'><option value="0"'+(view==='points'?' selected':'')+'>0 PV</option><option value="1"'+(view==='points'?'':' selected')+'>1 PV</option></select><output>0</output></div></div><p class="bc-scenario-totals">Totale sincronizzato: <strong>'+(view==='points'?'0':'1')+' – 0</strong></p>',false,'card bc-online-scenario');
 const clock=(view)=>'<div class="card bc-match-clock"><div class="bc-match-time"><strong class="bc-tutorial-time">00:12:34</strong><span class="mu">'+(['finish','waiting','apply','applied'].includes(view)?'In pausa':'In corso')+'</span>'+button('❚❚ Pausa',view==='pause')+'</div><div class="bc-match-turn"><strong>Turno '+(view==='turn'?'1':'2')+'</strong><div class="bc-match-controls">'+button('Turno successivo',view==='turn',false)+'</div></div></div>';
 const dice=(view)=>section('Dadi virtuali condivisi','<label>Quanti D6?</label><select disabled><option>2</option></select>'+button('⚄ Lancia i dadi',view==='dice')+(view==='dice-result'?'<div class="bc-shared-dice-latest"'+target+'><strong>Armata di prova (tu)</strong><div class="bc-tutorial-dice" aria-label="Dadi di esempio: quattro e cinque"><span>⚃</span><span>⚄</span></div><p>Totale: 9</p></div>':text('I risultati sono visibili a entrambi.')),false,'bc-lobby-plan bc-shared-dice');
 const units=(view)=>section('Schede della tua compagnia','<div class="card"><h4>Aldor · Leader</h4><div class="bc-lobby-ready"><span>Might: '+(view==='units'?'1':'0')+'</span>'+button('−',view==='units',false)+'</div><div class="bc-lobby-ready"><span>MVP: '+(['pause','finish','waiting','apply','applied'].includes(view)?'✓ Aldor':'Non selezionato')+'</span>'+button('MVP',view==='mvp',false)+'</div></div>'+text('Scheda dimostrativa privata.'));
 function match(view){
  const disconnect=view==='disconnect',leave=view==='leave';
  let inner='<h3>✦ Partita condivisa</h3>'+players(!disconnect);
  if(disconnect)inner+='<section class="bc-lobby-recovery"'+target+'><strong>Avversario non connesso</strong><p>Il tempo non si ferma automaticamente. Attendi il rientro dell’avversario.</p></section>'+invite(false);
  inner+='<section class="card bc-match">'+clock(view)+score(view)+dice(view)+units(view);
  if(view==='waiting')inner+=section('Conclusione battaglia','<div class="bc-lobby-ready"><span>Creatore: ✓ Confermato</span><span>Ospite: In attesa</span></div>'+button('Annulla conferma',false,false),true,'card');
  else if(view==='apply'||view==='applied')inner+=section('Risultato definitivo','<div class="bc-lobby-ready"><span>Creatore: ✓ Confermato'+(view==='applied'?' · ✓ Registrato':'')+'</span><span>Ospite: ✓ Confermato</span></div>'+ (view==='apply'?button('Registra nella mia compagnia',true):text('Risultato registrato. In attesa della registrazione dell’avversario.')),view==='applied','card');
  else inner+=section('Conclusione battaglia',text(['pause','finish'].includes(view)?'✓ MVP: Aldor':'Seleziona un solo MVP nelle schede della tua compagnia prima di confermare.')+button('Conferma risultato',view==='finish'),false,'card');
  return inner+'</section>'+button('← Esci e torna alla battaglia online',leave,false);
 }
 function html(view){
  let body;
  const accountView=typeof view==='string'&&view.startsWith('account-');
  if(accountView)body=account(view);
  else switch(view){
   case 'menu':body='<h3>✦ Battaglia</h3>'+button('Battaglia offline',false,false)+button('Battaglia online',true);break;
   case 'company':case 'identity':case 'join':case 'create':case 'recover':body=lobby(view);break;
   case 'done':body=lobby(view).replace('<h3>','<h3'+target+'>');break;
   case 'scan':body='<h3>Inquadra QR Code</h3><div class="bc-tutorial-qr" role="img" aria-label="Fotocamera simulata">▦</div>'+text('Fotocamera non attivata durante il tutorial.')+button('Simula lettura QR',true);break;
   case 'guest':body='<h3>✦ Sala d’attesa (ospite)</h3><div class="bc-lobby-players"><div class="bc-lobby-player"><strong>Giocatore 1</strong>'+company('Avversario di prova','Cirith Ungol')+'</div><div class="bc-lobby-player"><strong>Giocatore 2 (tu)</strong>'+company('Armata di prova','Minas Tirith')+'</div></div>'+text('In attesa che il creatore avvii la preparazione.')+button('← Esci e torna alla battaglia online',true,false);break;
   case 'invite':body='<h3>✦ Sala d’attesa</h3>'+players(false)+invite(true);break;
   case 'connected':case 'prepare':case 'advantage':case 'scenario':case 'scenario-result':case 'ready':case 'start':body=prepare(view);break;
   case 'turn':case 'points':case 'dice':case 'dice-result':case 'units':case 'disconnect':case 'leave':case 'mvp':case 'pause':case 'finish':case 'waiting':case 'apply':case 'applied':body=match(view);break;
   default:body='<h3>Prova multiplayer</h3>';
  }
  return '<section id="bcTutorialOnlineDemo" class="card bc-lobby'+(accountView?' bc-account-demo':'')+'"><p class="bc-tutorial-online-notice" role="status">✦ '+(accountView?'Tutorial account':'Tutorial online')+' · simulazione locale</p>'+body+'</section>';
 }
 window.BCTutorialOnline=Object.freeze({html});
})();
