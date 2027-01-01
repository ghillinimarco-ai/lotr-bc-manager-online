/* Chapter picker; no demo database is created until a lesson is chosen. */
(function(){
 let overlay=null,previousFocus=null,viewport=null;
 function syncViewport(){
  if(!overlay)return;
  const v=window.visualViewport;
  const w=v?.width||window.innerWidth,h=v?.height||window.innerHeight;
  Object.assign(overlay.style,{left:(v?.offsetLeft||0)+'px',top:(v?.offsetTop||0)+'px',width:w+'px',height:h+'px'});
 }
 function close(){
  if(!overlay)return;
  window.removeEventListener('resize',syncViewport);
  viewport?.removeEventListener('resize',syncViewport);viewport?.removeEventListener('scroll',syncViewport);viewport=null;
  overlay.remove();overlay=null;previousFocus?.focus({preventScroll:true});previousFocus=null;
 }
 function open(onStart){
  if(overlay||window.__tutOpen)return;
  previousFocus=document.activeElement;
  const root=document.createElement('div');root.id='bcTutorialMenu';root.className='bc-tutorial-menu';
  root.innerHTML='<section class="bc-tutorial-panel" role="dialog" aria-modal="true" aria-labelledby="bcTutorialTitle"><div class="bc-tutorial-heading"><img src="assets/images/tutorial-mascot.png" alt=""><div><h2 id="bcTutorialTitle">Impara a giocare</h2><p>Le tue armate personali resteranno inalterate.</p></div><button type="button" class="btn" data-tutorial-close aria-label="Chiudi">✕</button></div><button type="button" class="btn pri bc-tutorial-full" data-tutorial-start="full">▶ Tutorial completo <small>Segui il percorso guidato dall’inizio.</small></button><h3>Esplora i capitoli</h3><div class="bc-tutorial-progress" aria-label="Progressi tutorial"></div><div class="bc-tutorial-chapters"></div><p class="bc-tutorial-note">Il tutorial completo mantiene la stessa compagnia dimostrativa fino al capitolo 6. Per lo storico usa una campagna di prova più ricca; i capitoli online e account usano simulazioni senza rete. I capitoli disponibili si possono ripetere liberamente. Il percorso completo include solo i capitoli pronti.</p></section>';
  const stats=BCTutorialProgress.summary(),progress=root.querySelector('.bc-tutorial-progress');
  const label=document.createElement('span');label.textContent='Capitoli completati: '+stats.completed+'/'+stats.total+(stats.updated?' · '+stats.updated+' aggiornati':'');
  const bar=document.createElement('progress');bar.max=stats.total;bar.value=stats.completed;bar.setAttribute('aria-label','Capitoli completati');progress.append(label,bar);
  const list=root.querySelector('.bc-tutorial-chapters');
  for(const c of BCTutorialChapters){
   const demo=!c.ready&&window.BCTutorialCampaign?.previewAllowed(c.id);const b=document.createElement('button');b.type='button';b.className='bc-tutorial-chapter';b.dataset.tutorialStart=c.id;b.disabled=!c.ready&&!demo;
   const art=document.createElement('span');art.className='bc-tutorial-art';const image=document.createElement('img');image.src='assets/images/'+c.image;image.alt='';image.loading='lazy';const n=document.createElement('span');n.className='bc-tutorial-number';n.textContent=String(c.number).padStart(2,'0');art.append(image,n);
   const body=document.createElement('span'),title=document.createElement('b'),desc=document.createElement('small'),status=document.createElement('small');
   title.textContent=c.title;desc.textContent=c.description;const state=BCTutorialProgress.status(c.id);status.textContent=demo?'Anteprima sandbox (non registra progressi)':!c.ready?'In preparazione':state==='completed'?'✓ Completato · Ripeti':state==='updated'?'Aggiornato · Ripeti':'Inizia';status.className='bc-tutorial-status '+state;body.append(title,desc,status);b.append(art,body);list.appendChild(b);
  }
  root.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('button');if(e.target===root||b?.hasAttribute('data-tutorial-close')){close();return}if(b?.dataset.tutorialStart&&!b.disabled){const id=b.dataset.tutorialStart;close();onStart(id)}});
  root.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}if(e.key==='Tab'){const buttons=[...root.querySelectorAll('button:not(:disabled)')];const first=buttons[0],last=buttons.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});
  overlay=root;document.body.appendChild(root);viewport=window.visualViewport||null;syncViewport();
  window.addEventListener('resize',syncViewport);
  viewport?.addEventListener('resize',syncViewport);viewport?.addEventListener('scroll',syncViewport);
  root.querySelector('[data-tutorial-close]').focus({preventScroll:true});
  root.querySelector('.bc-tutorial-panel').scrollTop=0;
 }
 window.BCTutorialMenu=Object.freeze({open,close});
})();
