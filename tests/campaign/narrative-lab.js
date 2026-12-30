'use strict';
// This test-only page has no account, storage, network API or cloud import.
(function(){
 const N=globalThis.BCCampaignNarrative,F=globalThis.BCNarrativeFixtures,$=s=>document.getElementById(s);
 const expected=new Set(['valid','linear','revisionFuture']);
 const labels={good:'Bene',evil:'Male',draw:'Pareggio',neutral:'Neutrale',free:'Liberi',manual:'Manuali',random:'Casuali',wins:'Numero vittorie',narrativePoints:'Punti narrativi',victoryPoints:'Somma PV',branch:'Ramo dedicato',extraBattle:'Battaglia aggiuntiva',admin:'Decisione amministrativa',standard:'Standard',custom:'Personalizzato'};
 const text=(tag,html)=>{const e=document.createElement(tag);e.textContent=html;return e;};
 function display(p){
  const d=N.describe(p),map=new Map(p.nodes.map(n=>[n.id,n]));
  $('overview').hidden=false;$('projectTitle').textContent=p.title;
  $('projectInfo').textContent='Revisione '+p.revision+' · '+d.encounters+' incontri · '+d.finales+' finali · '+d.edges+' collegamenti · visibilità '+(p.visibility==='full'?'intera':'progressiva')+' (configurazione locale)';
  $('nodes').replaceChildren(...d.order.map(({id,depth})=>{
   const n=map.get(id),card=document.createElement('article');card.className='node';
   card.append(text('h3',n.title),text('p',(id===p.root?'Inizio · ': '')+(n.type==='finale'?'Finale '+labels[n.winner]:'Incontro')+' · livello '+(depth+1)));
   if(n.type==='encounter'){
    card.append(text('p',n.battles+' battaglie · '+labels[n.pairing]+' · max '+n.perPlayer+' per giocatore'),text('p','Aggregazione: '+labels[n.aggregation.mode]),text('p','Pareggio: '+labels[n.tie.mode]),text('p','Scenario: '+(labels[n.scenario.mode]||n.scenario.mode)));
    for(const [k,to] of Object.entries(n.next))card.append(text('p',labels[k]+' → '+map.get(to).title));
   }
   return card;
  }));
 }
 function check(key){
  const p=F.cases[key]();
  return key.startsWith('revision')?N.revise(F.sample(),p,['passo','ponte']):N.normalize(p);
 }
 function result(valid,message){$('status').dataset.result=valid?'valid':'invalid';$('status').textContent=message;}
 function single(){
  const key=$('case').value;$('json').value=JSON.stringify(F.cases[key](),null,2);$('overview').hidden=true;
  try{const p=check(key);result(true,'PROGETTO VALIDO');display(p);}
  catch(e){result(false,'PROGETTO RIFIUTATO: '+e.message);}
 }
 $('case').addEventListener('change',()=>{$('overview').hidden=true;$('status').removeAttribute('data-result');$('status').textContent='Premi Esegui verifica.';});
 $('run').addEventListener('click',single);
 $('all').addEventListener('click',()=>{
  let count=0;const messages=[];
  for(const key of Object.keys(F.cases)){
   let valid=true;try{check(key);}catch{valid=false;}
   const ok=valid===expected.has(key);if(ok)count++;messages.push(key+': '+(ok?'OK':'ERRORE'));
  }
  $('overview').hidden=true;result(count===messages.length,'COLLAUDO '+count+'/'+messages.length+' — '+messages.join(' · '));
 });
 $('validate').addEventListener('click',()=>{$('overview').hidden=true;try{const p=N.parse($('json').value);result(true,'JSON VALIDO (struttura, non revisione attiva)');display(p);}catch(e){result(false,'JSON RIFIUTATO: '+e.message);}});
 single();
})();
