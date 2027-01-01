/* Campaign tutorial sandbox: pure, deterministic step projection.
 * Never calls the campaign UI, Firebase, Worker, account, storage or real battle.
 * F exposes these incomplete rehearsal chapters solely in the isolated build. */
(function(root){
 'use strict';
 const ids=Object.freeze(['campaign-player','campaign-admin']);
 const isChapter=id=>ids.includes(id);
 const previewAllowed=id=>isChapter(id)&&root.BCCampaignTestEntry?.enabled()===true;
 const action=' data-tut-campaign-target data-tut-campaign-action';
 const button=(label,enabled=false)=>'<button type="button" class="btn'+(enabled?' pri':'')+'"'+(enabled?action:' disabled')+'>'+label+'</button>';
 const tile=(title,body)=>'<section class="bc-tut-campaign-card"><h3>'+title+'</h3>'+body+'</section>';
 function html(id,view){
  if(!isChapter(id))return '';
  const admin=id==='campaign-admin';
  const role=admin?'Fondatore · Giocatore':'Giocatore';
  const local='<p class="bc-tutorial-online-notice" role="status">✦ Tutorial campagne · simulazione locale</p>';
  const header='<header class="bc-tut-campaign-header"><small>Account dimostrativo · '+role+'</small><h2>Campagne online</h2>'+button('Uscita modalità campagna')+'</header>';
  let content;
  if(view==='home')content=tile('Campagne attive','<strong>La Valle dei Viandanti</strong><p>Libera · Attiva · Campagna didattica</p>'+button('Apri campagna di prova',true))+tile('Altre campagne',button('Crea campagna')+button('Entra con invito'));
  else{
   const nav='<div class="bc-tut-campaign-nav" aria-label="Navigazione dimostrativa">'+button('Campagne')+(admin?button('Gestione',view==='overview'):'')+button('Panoramica')+button('Compagnia',!admin&&view==='overview')+button('Incontri')+button('Classifica')+button('Cronache')+button('Notifiche')+'</div>';
   const intro='<h3>La Valle dei Viandanti</h3><p>Libera · Attiva</p>';
   if(view==='section')content=intro+nav+(admin?tile('Partecipanti e convalide','<p>Compagnia di esempio · In approvazione</p>'+button('Convalida dimostrativa',true)):tile('La mia compagnia','<p>Compagnia di esempio · Approvata · 101 pt</p>'+button('Consulta riepilogo',true)));
   else if(view==='done')content=intro+nav+tile(admin?'Convalida dimostrativa':'Compagnia di esempio','<p>✓ Operazione locale completata.</p>');
   else content=intro+nav+tile('Panoramica campagna','<p>Due partecipanti di prova. Nessuna connessione effettuata.</p>');
  }
  return '<section id="bcTutorialCampaignDemo" class="card bc-tut-campaign">'+local+header+content+'</section>';
 }
 root.BCTutorialCampaign=Object.freeze({ids,isChapter,previewAllowed,html});
})(typeof window==='undefined'?globalThis:window);
