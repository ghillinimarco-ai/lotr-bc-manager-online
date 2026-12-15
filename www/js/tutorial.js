    /* ----- [CUSTOM-04] TUTORIAL v43 (39 step, testi aggiornati) ----- */
    try{
    (function(){
    if(window.__tut4v43){return;} window.__tut4v43=1;

    /* ==== VELOCITA EFFETTI (millisecondi) - sincronizzare con css/tutorial.css ==== */
    var IN_MS        = 900;
    var OUT_MS       = 620;
    var VEIL_IN      = 700;
    var VEIL_OUT     = 520;
    var STAG_MASCOT  = 60;
    var STAG_BALLOON = 320;
    var TYPE_START   = 520;
    var TYPE_SPEED   = 19;
    var EASE_IN      = 'cubic-bezier(.2,.85,.25,1.02)';
    var EASE_OUT     = 'cubic-bezier(.4,.0,.6,1)';
    /* ============================================================ */

    var MASCOT='assets/images/tutorial-mascot.png';
    var TUT_ICON='assets/images/tutorial-icon.png';
    var TAIL_LEFT='data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2266%22%20height%3D%2255%22%20viewBox%3D%220%200%2066%2055%22%3E%3Cpath%20d%3D%22M66%2C6%20Q38%2C6%2027%2C28%20Q19%2C44%205%2C50%20Q24%2C46%2035%2C31%20Q42%2C20%2066%2C17%20Z%22%20fill%3D%22%23fffdf7%22%20stroke%3D%22%23141414%22%20stroke-width%3D%222.5%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E';
    var TAIL_RIGHT='data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2266%22%20height%3D%2255%22%20viewBox%3D%220%200%2066%2055%22%3E%3Cpath%20d%3D%22M0%2C6%20Q28%2C6%2039%2C28%20Q47%2C44%2061%2C50%20Q42%2C46%2031%2C31%20Q24%2C20%200%2C17%20Z%22%20fill%3D%22%23fffdf7%22%20stroke%3D%22%23141414%22%20stroke-width%3D%222.5%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E';
    var ICON_SCALE=1.25;
    var MASCOT_W=140, MASCOT_H=180, MASCOT_MT=20;
    var TAIL_W=66, TAIL_H=55, HEAD_RATIO=0.33;
    var MENU_Z=99990;
    var typeTok=0;
    var Z_SPOT=2147483000, Z_MENU=2147483646, Z_DIALOG=2147483647, Z_MODAL=2147483647;
    var bcStart=null, spotEls=null, spotTgts=null, popHidden=false, promBase=null, promClicked=false, viewClicked=false, tickTimer=null, keepTimer=null, menuTimer=null;
    var promKey=null, promIdx=-1, expBusy=false, expTries=0, expSince=0, spotOff=false;
    var startClicked=false, endClicked=false, endConfirmed=false, endSince=0, confirmSince=0, mvpSince=0;
    var timerPrev=null, timerChanges=0, visUntil=0, stepToken=0, delayPending=false;
    var raised=[], menuLift=[], menuCheckPending=false;
    var PROM_RE=/promuovi|conferma promozione/;
    var CONF_RE=/conferma|concludi|accetta|^si$|^s\u00ec$|^ok$|yes/;
    var CANCEL_RE=/annulla|cancel|^no$|rifiuta/;
    var START_PHRASE=/(inizio|inizia|avvio|avvia|start|begin)\s+(la\s+)?(battaglia|battle)/;
    var START_SHORT=/^(inizio|inizia|avvio|avvia|start|begin|play|gioca)\b/;
    var PLAY_GLYPH=/[\u25B6\u25BA\u23F5\u25B8\u27A4\u25B7\u25BB]/;
    var RESET_GLYPH=/[\u21BA\u21BB\u27F2\u27F3]/;
    var PAUSE_RE=/[\u23F8\u2759\u275A]|pausa|pause|stop|termina|in corso/;
    var MODE_RE=/cronometro|rovescia|countdown|countup|reset|ripristina|azzera/;
    var SECTION_KEYS=['wargear base','wargear aggiuntivo','wargear','equipaggiamento','infortuni','regole minori','regole speciali','upgrade di compagnia','azioni eroiche','esperienza aggiuntiva'];
    var BELOW_RE=/wargear|equipaggiamento|infortuni|regole minori|regole speciali|upgrade di compagnia|azioni eroiche|esperienza aggiuntiva|xp|salta prossima|promuovi|rimuovi/;

    try{ window.__bcUnliftMenu=(typeof unliftMenu==="function")?unliftMenu:null; }catch(e){}
    var STEPS=[
      /* 0 */ { mode:'modal', title:'Tutorial',
        body:'Benvenuto all\'interno del tutorial, ti guider\u00f2 alla creazione e alla gestione della tua prima armata!' },
      /* 1 */ { mode:'spot', advance:'action', sel:'.bcui-btn', title:'Passo 1',
        body:'Inizia selezionando la tua armata preferita.', gap:14 },
      /* 2 */ { mode:'modal', title:'Passo 2',
        body:'Ottima scelta! Ora passiamo al funzionamento dell\'applicazione.' },
      /* 3 */ { mode:'spot', advance:'next', titles:['RATING TOTALE','EROI','TRUPPE'], title:'Rating',
        body:'In queste schede \u00e8 indicato il rating totale della tua armata, suddiviso in rating eroi e rating truppe.', gap:14 },
      /* 4 */ { mode:'spot', advance:'next', titles:['PUNTI INFLUENZA'], title:'Punti influenza',
        body:'In questa sezione verranno accumulati i punti influenza disponibili per la tua armata.', gap:14 },
      /* 5 */ { mode:'spot', advance:'next', titles:['ORO'], title:'Oro',
        body:'In questa scheda, se disponibile, \u00e8 presente l\'oro a disposizione per la tua armata.', gap:14 },
      /* 6 */ { mode:'spot', advance:'next', titles:['WANDERERS'], title:'Wanderers 1/2',
        body:'Da questo men\u00f9, pagando i punti influenza necessari, potrai selezionare il mercenario per la tua compagnia.', gap:14 },
      /* 7 */ { mode:'spot', advance:'next', titles:['WANDERERS'], title:'Wanderers 2/2',
        body:'Quando viene selezionato un mercenario la sua scheda viene automaticamente aggiunta alla sezione Eroi che vedremo dopo.', gap:14 },
      /* 8 */ { mode:'spot', advance:'next', sel:'#gcbtn', title:'Gestione BC 1/2',
        body:'Da questa scheda sar\u00e0 possibile gestire il tuo esercito, troverai due sezioni distinte per truppe ed eroi.', gap:14 },
      /* 9 */ { mode:'spot', advance:'action', lock:'truppe', sel:'#gcbtn', title:'Gestione BC 2/2',
        body:'Ora scegli la sezione truppe e ti spiego come \u00e8 composta.', gap:14 },
      /* 10 */ { mode:'spot', advance:'next', delay:1000, sel:'.card', titles:['PROFILO BASE'], match:'contains', first:true, scroll:'center', title:'Truppa 1/3',
        body:'In questa sezione trovi una scheda per ogni truppa del tuo esercito.', gap:14 },
      /* 11 */ { mode:'spot', advance:'next', sel:'.card', titles:['PROFILO BASE'], match:'contains', first:true, half:'top', scroll:'center', title:'Truppa 2/3',
        body:'Nella parte alta della scheda puoi modificare il nome, il profilo base e aggiungere una foto personalizzata della tua unit\u00e0.', gap:14 },
      /* 12 */ { mode:'spot', advance:'next', sel:'.card', titles:['PROFILO BASE'], match:'contains', first:true, half:'top', scroll:'center', title:'Truppa 3/3',
        body:'Inoltre qui \u00e8 riportato il suo rating attuale e le sue statistiche complete.', gap:14 },
      /* 13 */ { mode:'spot', advance:'next', sel:'.card', titles:['PROFILO BASE'], match:'contains', first:true, half:'bottom', scroll:'center', title:'Equipaggiamento e livello 1/2',
        body:'In questa sezione potrai assegnare equipaggiamenti e wargear aggiuntivi (acquistabili tramite oro o punti influenza).', gap:14 },
      /* 14 */ { mode:'spot', advance:'next', sel:'.card', titles:['PROFILO BASE'], match:'contains', first:true, half:'bottom', scroll:'center', title:'Equipaggiamento e livello 2/2',
        body:'Ogni 5 XP lo scudo lampeggia: toccalo per inserire il risultato del D6 e risolvere l\'avanzamento. Puoi anche segnare se la truppa salter\u00e0 la prossima partita.', gap:14 },
      /* 15 */ { mode:'spot', advance:'next', find:'promuovi', scroll:'center', title:'Promuovi a eroe 1/2',
        body:'Tramite questo pulsante \u00e8 possibile promuovere l\'unit\u00e0 e rendere la tua truppa un eroe.', gap:14 },
      /* 16 */ { mode:'spot', advance:'action', lock:'promuovi', find:'promuovi', scroll:'center', title:'Promuovi a eroe 2/2',
        body:'Clicca su \'promuovi a eroe\', conferma, scegli il Path nella finestra e conferma la promozione.', gap:14 },
      /* 17 */ { mode:'spot', advance:'action', lock:'eroi', sel:'#gcbtn', title:'Gestione BC',
        body:'Hai promosso la tua prima truppa ad eroe! Ora vediamo le parti aggiuntive delle schede rispetto alle truppe.', gap:14 },
      /* 18 */ { mode:'spot', advance:'next', find:'modifiers', scroll:'center', title:'Modificatori',
        body:'Nella scheda eroi, sopra alle statistiche del personaggio, ci sono i modificatori che serviranno ad aumentare le caratteristiche durante la progressione dell\'eroe.', gap:14 },
      /* 19 */ { mode:'spot', advance:'next', find:'mwf', scroll:'center', title:'Might / Will / Fate 1/2',
        body:'In queste schede vengono visualizzati i valori di Might, Will e Fate dell\'eroe.', gap:14 },
      /* 20 */ { mode:'spot', advance:'next', find:'mwf', scroll:'center', title:'Might / Will / Fate 2/2',
        body:'Quando una truppa viene promossa gli vengono assegnati automaticamente 1 punto per ogni valore.', gap:14 },
      /* 21 */ { mode:'spot', advance:'next', sel:'.card', titles:['AZIONI EROICHE'], match:'contains', first:true, half:'bottom', scroll:'center', title:'Opzioni eroe',
        body:'Qui puoi aggiungere wargear ed equipaggiamenti. Ogni 5 XP tocca lo scudo lampeggiante, inserisci due risultati da 2D6 e scegli l\'avanzamento previsto dal Path.', gap:14 },
      /* 22 */ { mode:'spot', advance:'next', find:'skipbox', scroll:'center', title:'Salta la prossima partita',
        body:'La casella \'Salta la prossima partita\' permette di rimuovere la scheda eroe (o truppa) dalla sezione \'battaglia\' che ora andremo esplorare.', gap:14 },
      /* 23 */ { mode:'spot', advance:'action', sel:'button[data-tab="bat"]', scroll:'center', title:'Battaglia',
        body:'Passiamo ora ad analizzare la modalit\u00e0 battaglia.', gap:14 },
      /* 24 */ { mode:'modal', title:'Battaglia',
        body:'In questa sezione \u00e8 possibile gestire la propria armata durante la partita.' },
      /* 25 */ { mode:'spot', advance:'next', find:'timeronly', scroll:'center', title:'Cronometro',
        body:'Da qui \u00e8 possibile impostare il timer in base alla durata prevista della partita.', gap:14 },
      /* 26 */ { id:'start', mode:'spot', advance:'action', lock:'start', find:'startonly', scroll:'center', popAlign:'left', title:'Inizio battaglia',
        body:'Da qui si fa partire il cronometro e si inizia la battaglia. Premi \'Inizia battaglia\'.', gap:22 },
      /* adv1 */ { id:'adv1', mode:'spot', advance:'next', lock:'advview', find:'advpop', title:'Calcolo vantaggi 1/2',
        body:'Qua va inserito il rating dell\'avversario. In caso di una differenza in punti superiore a 15 verranno mostrate le opzioni disponibili', gap:14 },
      /* adv2 */ { id:'adv2', mode:'spot', advance:'action', lock:'advedit', find:'advpop', title:'Calcolo vantaggi 2/2',
        body:'Inserisci adesso un rating pari a 200 per mostrare tutte le opzioni disponibili', gap:14 },
      /* adv3 */ { id:'adv3', mode:'spot', advance:'action', lock:'advreroll', find:'advopt', title:'Vantaggi disponibili',
        body:'Qui sono mostrate tutte le opzioni disponibili in base alla differenza saranno mostrate solo quelle accessibili. Ora seleziona Reroll', gap:14 },
      /* 27 */ { id:'views1', mode:'spot', advance:'next', find:'views', scroll:'center', title:'Visualizzazione 1/2',
        body:'Sono disponibili due modalit\u00e0 di visualizzazione delle schede personaggio durante una battaglia.', gap:14 },
      /* 28 */ { id:'views2', mode:'spot', advance:'action', lock:'classica', find:'views', scroll:'center', title:'Visualizzazione 2/2',
        body:'Da qui \u00e8 possibile modificare la visualizzazione delle schede eroi e truppe passando da una all\'altra. Seleziona la visualizzazione completa.', gap:14 },
      /* 29 */ { id:'bcard1', mode:'spot', advance:'next', find:'battlecard', scroll:'center', title:'Scheda in battaglia 1/2',
        body:'In questa scheda si visualizza il profilo dell\'eroe (o truppa) completo di eventuali wargear e equipaggiamenti.', gap:14 },
      /* 30 */ { mode:'spot', advance:'next', find:'battlecard', scroll:'center', title:'Scheda in battaglia 2/2',
        body:'Da qui \u00e8 possibile durante la partita modificare le ferite e i valori di might will e fate senza cambiarli nel profilo.', gap:14 },
      /* 31 */ { id:'exp1', mode:'spot', advance:'action', lock:'exp', find:'battlecard', half:'bottom', scroll:'center', title:'Esperienza aggiuntiva',
        body:'Nella parte bassa della scheda apri la sezione esperienza aggiuntiva', gap:14 },
      /* 32 */ { id:'mvp', mode:'spot', advance:'action', lock:'mvp', find:'expmvp', scroll:'center', title:'Esperienza aggiuntiva',
        body:'In questa sezione puoi segnare l\'esperienza che verr\u00e0 assegnata a fine partita. Ora prova a selezionare la casella MVP', gap:14 },
      /* wound1 */ { id:'wound1', mode:'spot', advance:'action', lock:'wound', find:'troopcard', scroll:'center', title:'Ferite 1/2',
        body:'Prova ora a togliere una ferita all\'unit\u00e0', gap:14 },
      /* wound2 */ { id:'wound2', mode:'spot', advance:'next', find:'troopcard', scroll:'center', title:'Ferite 2/2',
        body:'La tua unit\u00e0 \u00e8 caduta in battaglia, ma non preoccuparti, a fine partita sar\u00e0 possibile salvarla', gap:14 },
      /* 33 */ { mode:'spot', advance:'next', find:'score', scroll:'center', title:'Risultato partita',
        body:'In fondo alla schermata \'battaglia\' \u00e8 possibile segnare il risultato della partita prima di concludere la partita.', gap:14 },
      /* 34 */ { id:'endbtn', mode:'spot', advance:'action', lock:'end', find:'endbtn', scroll:'center', title:'Concludi battaglia',
        body:'Adesso clicca su concludi battaglia per proseguire nel tutorial.', gap:14 },
      /* 35 */ { id:'endconf', mode:'spot', advance:'action', lock:'endconfirm', find:'endconfirm', noPop:true, scroll:'center', title:'',
        body:'', gap:14 },
      /* 36 */ { id:'expassign', mode:'spot', advance:'next', autoTab:'trupp', delay:900, find:'expbars', scroll:'center', title:'Esperienza assegnata',
        body:'A ogni truppa presente nella battaglia \u00e8 stato assegnato un punto esperienza, pi\u00f9 un punto aggiuntivo per ogni valore fleggato nell\'apposita sezione.', gap:14 },
      /* cross */ { id:'cross', mode:'spot', advance:'action', lock:'injcross', find:'troopcross', scroll:'center', title:'Unit\u00e0 caduta',
        body:'La tua truppa era caduta in battaglia. Nella parte alta della scheda vedi una croce lampeggiante, cliccaci sopra.', gap:14 },
      /* inj1 */ { id:'inj1', mode:'spot', advance:'next', lock:'injview', find:'injpop', title:'Tiro salvezza 1/3',
        body:'Qui \u00e8 possibile inserire il risultato del tiro salvezza per le tue truppe.', gap:14 },
      /* inj2 */ { id:'inj2', mode:'spot', advance:'next', lock:'injview', find:'injpop', title:'Tiro salvezza 2/3',
        body:'In base al risultato del tiro dei dadi la tua truppa pu\u00f2 guarire completamente, saltare la prossima partita o essere rimossa come perdita', gap:14 },
      /* inj3 */ { id:'inj3', mode:'spot', advance:'action', lock:'injedit', find:'injpop', title:'Tiro salvezza 3/3',
        body:'Inserisci ora per provare il risultato 7.', gap:14 },
      /* injend */ { id:'injend', mode:'spot', advance:'action', lock:'injfinal', find:'injpop', noPop:true, title:'', body:'', gap:14 },
      /* 37 */ { mode:'spot', advance:'next', autoTab:'panoramica', delay:900, titles:['PUNTI INFLUENZA'], scroll:'center', title:'Punti influenza',
        body:'Quando si conclude una battaglia i punti influenza vengono aggiunti automaticamente al totale', gap:14 },
      /* 38 */ { mode:'modal', title:'Tutorial completato',
        body:'Grazie per aver terminato il tutorial! Ora sai gestire correttamente la tua armata e sei pronto per una grande avventura!' }
    ];
    var fullCourse=false, chapterCheckpoints=null, initialDialogs=null;
    var legacySteps=STEPS, activeChapter=null, taskBase=null, taskArmed=false, guardBypass=false;
    var IX={}; STEPS.forEach(function(s,k){ if(s.id)IX[s.id]=k; }); window.__tutIX=IX;


    function fadeOutRemove(el, ms){

    if(!el)return;

    if(el.querySelectorAll){

        var balloons=el.querySelectorAll('.tut-balloon');

        for(var i=0;i<balloons.length;i++){
            clearTailTimers(balloons[i]);
        }
    }

    if(!document.contains(el)){
        try{el.remove();}catch(e){}
        return;
    }

    try{
        el.classList.add('tut-out');
    }catch(e){}

    setTimeout(function(){

        try{

            if(el.tagName==='CANVAS'){
                el.width=0;
                el.height=0;
            }

            el.remove();

        }catch(e){}

    },ms||OUT_MS);
}

    function normTitle(t){ return String(t||'').replace(/\s+/g,' ').trim().replace(/^[^A-Za-z0-9]+/,'').toUpperCase(); }
    function btnText(el){ return String(el.textContent||el.value||'').replace(/\s+/g,' ').trim().toLowerCase(); }
    function labelText(el){ return btnText(el).replace(/^[^a-z0-9]+/,''); }
    function rawText(el){ return String(el.textContent||el.value||'').replace(/\s+/g,' ').trim(); }
    function attrBag(el){
      if(!el.getAttribute)return '';
      return ((el.getAttribute('aria-label')||'')+' '+(el.getAttribute('title')||'')+' '+(el.getAttribute('data-act')||'')+' '+(el.id||'')).toLowerCase();
    }
    function classBag(el){ return (el.className&&typeof el.className==='string')?el.className.toLowerCase():''; }
    function inTut(el){ return !!(el.closest&&el.closest('.tut-pop-scene,.tut-ov,#tutOverlay,.tut-cv,.tut-hole,.tut-out')); }
    function visible(el){ var r=el.getBoundingClientRect(); return r.width>0&&r.height>0; }
    function allBtns(){ return document.querySelectorAll('button,a,summary,[role="button"],.btn,[data-act]'); }

    function dotsMenuBox(){
      var bs=allBtns();
      for(var i=0;i<bs.length;i++){
        var el=bs[i];
        if(inTut(el))continue;
        if(el.id==='tutBtn')continue;
        var tx=btnText(el);
        if(tx.indexOf('duplica armata')>=0||tx.indexOf('elimina armata')>=0){
          var box=el.parentElement;
          if(box&&box!==document.body)return box;
        }
      }
      var alt=document.querySelector('.mn .pop')||document.querySelector('.pop');
      if(alt)return alt;
      return null;
    }
    function unliftMenu(){
      for(var i=0;i<menuLift.length;i++){
        var r=menuLift[i];
        if(!r.el)continue;
        try{
          if(r.pos)r.el.style.position=r.pos; else r.el.style.removeProperty('position');
          if(r.zi)r.el.style.zIndex=r.zi; else r.el.style.removeProperty('z-index');
          r.el.removeAttribute('data-tut-menu');
        }catch(e){}
      }
      menuLift=[];
      document.body.classList.remove('tut-menu-open');
    }
    function liftMenu(box){
      /* __bcLiftGuard */
      if(!box||box===document.body||box===document.documentElement)return;
      try{
        var __c=getComputedStyle(box), __r=box.getBoundingClientRect();
        if(__c.display==='none'||__c.visibility==='hidden'||parseFloat(__c.opacity)===0||__r.width<8||__r.height<8){ unliftMenu(); return; }
      }catch(e){ return; }
      if(!box||box===document.body||box===document.documentElement)return;
      try{
        var __c=getComputedStyle(box), __r=box.getBoundingClientRect();
        if(__c.display==='none'||__c.visibility==='hidden'||parseFloat(__c.opacity)===0||__r.width<8||__r.height<8){ unliftMenu(); return; }
      }catch(e){ return; }
      if(window.__bcDialogOpen){ try{ unliftMenu(); }catch(e){} return; }
      if(box.getAttribute('data-tut-menu'))return;
      unliftMenu();
      var n=box, guard=0;
      while(n&&n!==document.documentElement&&n!==document.body&&guard<14){
        try{
          var cs=getComputedStyle(n);
          menuLift.push({el:n, pos:n.style.position, zi:n.style.zIndex});
          if(cs.position==='static')n.style.position='relative';
          var cur=parseInt(cs.zIndex,10);
          if(isNaN(cur)||cur<MENU_Z)n.style.zIndex=String(MENU_Z);
          n.setAttribute('data-tut-menu','1');
        }catch(e){}
        n=n.parentElement; guard++;
      }
      document.body.classList.add('tut-menu-open');
    }
    function menuCheck(){
      if(window.__bcDialogOpen){ try{ unliftMenu(); }catch(e){} return; }
      if(window.__tutOpen){ unliftMenu(); return; }
      var box=dotsMenuBox();
      if(!box){ unliftMenu(); return; }
      liftMenu(box);
    }
    function menuCheckSoon(){
      if(menuCheckPending)return;
      menuCheckPending=true;
      setTimeout(function(){ menuCheckPending=false; try{ menuCheck(); }catch(e){} },0);
    }
    function injectMenuBtn(){
      if(window.__tutOpen)return;
      var box=dotsMenuBox();
      if(!box)return;
      var old=box.querySelector('#tutBtn');
      if(old){
        if(old.querySelector('img')){ old.innerHTML=''; old.textContent='Tutorial'; }
        return;
      }
      var b=document.createElement('button');
      b.type='button'; b.id='tutBtn'; b.className='btn';
      b.textContent='Tutorial';
      b.style.cssText='display:block;width:100%;text-align:left;margin:0 0 4px;font-weight:800;';
      b.addEventListener('click',function(e){ e.stopPropagation(); e.preventDefault(); openTut(); });
      box.insertBefore(b,box.firstChild);
    }
    function injectPanoramaTutorialBtn(){
      var nav=document.getElementById('nav');
      if(!nav)return;
      var old=nav.querySelector('#tutPanoramaBtn');
      var bc=(typeof S!=='undefined'&&S)?S.bc:null;
      if(window.__tutOpen||bc){ if(old)old.remove(); return; }
      if(old)return;
      var ref=nav.querySelector('button[data-tab]');
      var b=document.createElement('button');
      b.type='button'; b.id='tutPanoramaBtn';
      b.title='Avvia il tutorial guidato';
      if(ref){
        var keep=[];
        var parts=String(ref.className||'').split(/\s+/);
        for(var i=0;i<parts.length;i++){ if(parts[i]&&parts[i]!=='on')keep.push(parts[i]); }
        if(keep.length)b.className=keep.join(' ');
      }
      var wrap=document.createElement('i');
      var img=document.createElement('img'); img.className='tic'; img.src=TUT_ICON; img.alt=''; img.draggable=false;
      var w=0,h=0;
      var refImg=ref?ref.querySelector('img.tic')||ref.querySelector('img'):null;
      if(refImg){
        try{
          var cs=getComputedStyle(refImg);
          w=parseFloat(cs.width)||0;
          h=parseFloat(cs.height)||0;
        }catch(e){}
      }
      if(!w)w=36;
      if(!h)h=w;
      w=Math.round(w*ICON_SCALE);
      h=Math.round(h*ICON_SCALE);
      img.style.width=w+'px';
      img.style.height=h+'px';
      img.style.maxWidth='none';
      img.style.maxHeight='none';
      wrap.appendChild(img);
      var sp=document.createElement('span'); sp.textContent='Tutorial';
      b.appendChild(wrap); b.appendChild(sp);
      b.addEventListener('click',function(e){ e.stopPropagation(); e.preventDefault(); openTut(); });
      var first=nav.children[0];
      if(first&&first.nextSibling)nav.insertBefore(b,first.nextSibling);
      else nav.appendChild(b);
    }
    function keepButtons(){
      if(window.__tutOpen)return;
      try{ injectMenuBtn(); }catch(e){}
      try{ injectPanoramaTutorialBtn(); }catch(e){}
      try{ clearRaised(); }catch(e){}
      try{ menuCheck(); }catch(e){}
    }

    function clearTailTimers(balloon){

    if(!balloon||!balloon._tailTimers)return;

    balloon._tailTimers.forEach(function(id){
        clearTimeout(id);
    });

    balloon._tailTimers=[];
}

function alignTail(balloon, mascot){

    if(!balloon||!mascot)return;

    clearTailTimers(balloon);

    balloon._tailTimers=[];

      function apply(){
        if(!document.contains(balloon)||!document.contains(mascot))return;
        var br=balloon.getBoundingClientRect();
        var mr=mascot.getBoundingClientRect();
        if(br.height<=0||mr.height<=0)return;
        var headY=mr.top+mr.height*HEAD_RATIO;
        var y=headY-br.top-TAIL_H/2;
        var maxY=Math.max(6, br.height-26);
        if(y<6)y=6;
        if(y>maxY)y=maxY;
        balloon.style.setProperty('--tail-top', Math.round(y)+'px');
      }
      apply();
      var tks=[80, STAG_BALLOON+140, STAG_BALLOON+Math.round(IN_MS*0.65), STAG_BALLOON+IN_MS+160];
      for(var i=0;i<tks.length;i++){
        balloon._tailTimers.push(setTimeout(apply,tks[i]));
      }
    }
    function appendBackButton(foot){
      if(!activeChapter||window.__tutStep<=0)return;
      var b=document.createElement('button');b.type='button';b.className='tut-btn tut-back';b.textContent='Indietro';
      b.title='Torna al punto precedente e annulla le modifiche successive';
      b.addEventListener('click',function(e){e.stopPropagation();previousStep()});foot.appendChild(b);
    }
    function clearTutorialNavigation(){
      document.querySelectorAll('.tut-dialog-nav,.tut-mini-nav').forEach(el=>el.remove());
    }
    function addTutorialNavigation(top,show){
      var cls=top?'tut-dialog-nav':'tut-mini-nav',host=top?.querySelector('.mb')||document.body;
      var existing=host.querySelector('.'+cls);
      if(existing&&existing.dataset.tutShow===String(!!show))return;
      if(existing)existing.remove();
      var foot=document.createElement('div');foot.className=cls+' tut-scene tut-foot';foot.dataset.tutShow=String(!!show);
      var exit=document.createElement('button');exit.type='button';exit.className='tut-btn tut-skip';exit.textContent='Esci';exit.addEventListener('click',function(e){e.stopPropagation();closeTut()});foot.appendChild(exit);
      appendBackButton(foot);
      if(show){var b=document.createElement('button');b.type='button';b.className='tut-btn tut-ok';b.textContent='Mostra';b.addEventListener('click',function(e){e.stopPropagation();popHidden=false;foot.remove();if(top)syncChapterDialog();else showSpot(window.__tutStep)});foot.appendChild(b)}
      foot.addEventListener('click',e=>e.stopPropagation());host.appendChild(foot);
    }
    function buildScene(title, bodyText, interactive, typewrite, flip){
      var scene=document.createElement('div');
      scene.className='tut-scene'+(flip?' tut-flip':'');
      var wrap=document.createElement('span'); wrap.className='tut-mascot-wrap';
      var img=document.createElement('img'); img.className='tut-mascot'; img.src=MASCOT; img.alt=''; img.draggable=false;
      wrap.appendChild(img);
      var balloon=document.createElement('div'); balloon.className='tut-balloon';
      if(title){
        var h=document.createElement('div'); h.className='tut-h';
        h.innerHTML='<span class="tut-ic">i</span><span></span>';
        h.querySelector('span:last-child').textContent=title;
        balloon.appendChild(h);
      }
      var b=document.createElement('div'); b.className='tut-b';
      balloon.appendChild(b);
      var skip=null, ok=null;
      if(interactive){
        var foot=document.createElement('div'); foot.className='tut-foot';
        skip=document.createElement('button'); skip.type='button'; skip.className='tut-btn tut-skip'; skip.textContent='Esci';
        ok=document.createElement('button'); ok.type='button'; ok.className='tut-btn tut-ok'; ok.textContent='Avanti';
        foot.appendChild(skip); appendBackButton(foot); foot.appendChild(ok);
        balloon.appendChild(foot);
      }
      if(flip){ scene.appendChild(balloon); scene.appendChild(wrap); }
      else { scene.appendChild(wrap); scene.appendChild(balloon); }
      if(typewrite){ setTimeout(function(){ typeText(b, bodyText||''); }, TYPE_START); }
      else { b.textContent=bodyText||''; }
      return {scene:scene, balloon:balloon, mascot:img, wrap:wrap, body:b, skip:skip, ok:ok};
    }
    function typeText(el,text){
      if(!el)return;
      text=String(text||'');
      el._full=text; el._done=false;
      var my=++typeTok;
      el.textContent='';
      var i=0;
      function tick(){
        if(my!==typeTok)return;
        if(!document.contains(el)){ el._done=true; return; }
        if(i<text.length){ el.textContent+=text.charAt(i++); setTimeout(tick,TYPE_SPEED); }
        else { el._done=true; }
      }
      tick();
    }
    function completeType(el){
      if(el&&el._full&&!el._done){ el._done=true; typeTok++; el.textContent=el._full; }
    }
    function curLock(){
      if(!window.__tutOpen)return null; var st=STEPS[window.__tutStep]; return st&&st.lock?st.lock:null; }
    function isLock(){
      if(!window.__tutOpen)return false;
      var lk=curLock();
      if(!lk)return false;
      if(lk==='mvp'&&!findMvpBox())return false;
      if(lk==='end'&&!findEndBtn())return false;
      return true;
    }

    function isButtonLike(el){
      var tag=el.tagName;
      if(tag==='BUTTON'||tag==='A'||tag==='SUMMARY')return true;
      if(tag==='INPUT'){ var ty=(el.type||'').toLowerCase(); if(ty==='button'||ty==='submit')return true; }
      if(el.getAttribute){
        if(el.getAttribute('role')==='button')return true;
        if(el.getAttribute('data-act')!==null)return true;
      }
      if(/btn|button|play|start/i.test(classBag(el)))return true;
      return false;
    }
    function isClickable(el){
      if(isButtonLike(el))return true;
      if((el.tagName==='INPUT')&&(el.type||'').toLowerCase()==='checkbox')return true;
      if(el.getAttribute&&el.getAttribute('onclick')!==null)return true;
      try{ if(getComputedStyle(el).cursor==='pointer')return true; }catch(e){}
      return false;
    }
    function clickables(){
      var out=[], all=document.querySelectorAll('button,a,summary,input,[role="button"],[data-act],.btn,[class*="btn"]');
      for(var i=0;i<all.length;i++){ if(!inTut(all[i]))out.push(all[i]); }
      return out;
    }
    function isDialogNode(n){
      if(!n||n.nodeType!==1)return false;
      if(n.id&&n.id.indexOf('tut')===0)return false;
      if(n.id==='gcmenu'||n.id==='bgl'||n.id==='nav'||n.id==='app')return false;
      if(n.classList&&(n.classList.contains('tut-pop-scene')||n.classList.contains('tut-hole')||n.classList.contains('tut-cv')||n.classList.contains('tut-ov')||n.classList.contains('tut-out')||n.classList.contains('pop')||n.classList.contains('mn')))return false;
      var tag=n.tagName;
      if(tag==='HEADER'||tag==='NAV'||tag==='MAIN'||tag==='BODY'||tag==='HTML')return false;
      if(n.closest&&n.closest('header,#nav,.mn'))return false;
      if(n.querySelector&&n.querySelector('button[data-tab]'))return false;
      if(n.querySelector&&n.querySelector('#nav'))return false;
      if(n.hasAttribute&&n.hasAttribute('data-tut-menu'))return false;
      if(n.getAttribute&&(n.getAttribute('role')==='dialog'||n.getAttribute('role')==='alertdialog'))return true;
      if(/modal|overlay|dialog|ask|confirm/i.test(classBag(n))&&n.querySelector&&n.querySelector('button'))return true;
      var cs=getComputedStyle(n);
      if((cs.position==='fixed'||cs.position==='absolute')&&n.querySelector&&n.querySelector('button'))return true;
      return false;
    }
    function dialogAncestor(t){
      var n=t;
      while(n&&n!==document.body&&n!==document.documentElement){
        if(isDialogNode(n))return n;
        n=n.parentElement;
      }
      return null;
    }
    function topOverlay(n){
      if(!n||n.nodeType!==1)return null;
      var cur=n;
      while(cur.parentElement&&cur.parentElement!==document.body){cur=cur.parentElement;}
      return cur.parentElement===document.body?cur:null;
    }
    function raiseOverlay(ov){
      if(!ov||ov.getAttribute('data-tut-dialog'))return;
      raised.push({el:ov, zi:ov.style.zIndex});
      ov.style.zIndex=String(Z_DIALOG);
      ov.setAttribute('data-tut-dialog','1');
    }
    function clearRaised(){
      for(var i=0;i<raised.length;i++){
        var r=raised[i];
        if(!r.el)continue;
        try{
          if(!document.contains(r.el)){ continue; }
          if(r.zi)r.el.style.zIndex=r.zi; else r.el.style.removeProperty('z-index');
          r.el.removeAttribute('data-tut-dialog');
          if(r.el.getAttribute('data-tut-bg')){ r.el.style.removeProperty('background'); r.el.removeAttribute('data-tut-bg'); }
        }catch(e){}
      }
      raised=[];
      var stray=document.querySelectorAll('[data-tut-dialog]');
      for(var j=0;j<stray.length;j++){
        try{ stray[j].style.removeProperty('z-index'); stray[j].removeAttribute('data-tut-dialog'); if(stray[j].getAttribute('data-tut-bg')){ stray[j].style.removeProperty('background'); stray[j].removeAttribute('data-tut-bg'); } }catch(e){}
      }
    }

    function findByTitles(keys, baseSel, mode){
      var out=[], seen=[];
      var cards=document.querySelectorAll(baseSel||'.tile,.hlc');
      for(var i=0;i<cards.length;i++){
        var c=cards[i], nt=normTitle(c.textContent);
        for(var k=0;k<keys.length;k++){
          var key=String(keys[k]).toUpperCase();
          var hit=(mode==='contains')?(nt.indexOf(key)>=0):(nt.indexOf(key)===0);
          if(hit){ if(seen.indexOf(c)<0){ seen.push(c); out.push(c); } break; }
        }
      }
      return out;
    }
    function findByTitleSmallest(keys){
      var out=[];
      var all=document.querySelectorAll('body *');
      for(var k=0;k<keys.length;k++){
        var key=String(keys[k]).toUpperCase();
        var best=null, bestArea=1e15;
        for(var i=0;i<all.length;i++){
          var el=all[i];
          if(el.closest&&el.closest('.tut-pop-scene,.tut-ov,#tutOverlay,.tut-cv,.tut-hole,#gcmenu'))continue;
          var nt=normTitle(el.textContent);
          if(nt.indexOf(key)!==0)continue;
          if(!el.querySelector||!el.querySelector('button'))continue;
          var r=el.getBoundingClientRect();
          if(r.width<=0||r.height<=0)continue;
          var area=r.width*r.height;
          if(area<bestArea){bestArea=area;best=el;}
        }
        if(best)out.push(best);
      }
      return out;
    }
    function promCards(){
      var out=[], cs=document.querySelectorAll('.card');
      for(var i=0;i<cs.length;i++){
        if(String(cs[i].textContent||'').indexOf('PROFILO BASE')>=0)out.push(cs[i]);
      }
      return out;
    }
    function cardKey(c){
      var nt=normTitle(c.textContent);
      var m=nt.match(/^TRUPPA\s+\d+/);
      return m?m[0]:nt.slice(0,24);
    }
    function findPromAction(){
      var cards=promCards(), target=null, i;
      if(promKey){
        for(i=0;i<cards.length;i++){ if(cardKey(cards[i])===promKey){ target=cards[i]; break; } }
      }
      if(!target && promIdx>=0 && promIdx<cards.length)target=cards[promIdx];
      if(target){
        var bs=target.querySelectorAll('button,.btn,[role="button"]');
        for(var j=0;j<bs.length;j++){ if(PROM_RE.test(btnText(bs[j])))return bs[j]; }
      }
      var all=clickables(), conf=null, first=null;
      for(var k=0;k<all.length;k++){
        var tx=btnText(all[k]);
        if(tx.indexOf('conferma promozione')>=0&&!conf)conf=all[k];
        if(tx.indexOf('promuovi')>=0&&!first)first=all[k];
      }
      return conf||first;
    }
    function capturePromAnchor(){
      promKey=null; promIdx=-1;
      var b=findPromAction();
      if(!b)return;
      var c=b.closest?b.closest('.card'):null;
      if(!c)return;
      promKey=cardKey(c);
      promIdx=promCards().indexOf(c);
    }
    function findHeroCard(){
      var cs=document.querySelectorAll('.card');
      for(var i=0;i<cs.length;i++){
        if(String(cs[i].textContent||'').toUpperCase().indexOf('AZIONI EROICHE')>=0)return cs[i];
      }
      return null;
    }
    function findBattleCard(){
      var all=document.querySelectorAll('body *');
      var best=null, area=1e15;
      for(var i=0;i<all.length;i++){
        var el=all[i];
        if(el.closest&&el.closest('.tut-pop-scene,.tut-ov,#tutOverlay,.tut-cv,.tut-hole,#gcmenu'))continue;
        var t=String(el.textContent||'').toLowerCase();
        if(t.indexOf('esperienza aggiuntiva')<0)continue;
        if(t.indexOf('might')<0&&t.indexOf('will')<0&&t.indexOf('fate')<0)continue;
        var r=el.getBoundingClientRect();
        if(r.width<=0||r.height<=0)continue;
        var a=r.width*r.height;
        if(a<area){area=a;best=el;}
      }
      return best;
    }
    var _eh=null,_ehStep=-2;
    function expHeader(){
      /* cache: l'intestazione resta valida finche' e' nel DOM, con stesso testo/dimensioni e stesso passo del tutorial */
      var c=_eh;
      if(c&&_ehStep===window.__tutStep&&document.contains(c)){
        var ct=btnText(c);
        if(ct.indexOf('esperienza aggiuntiva')===0&&ct.length<=60){
          var cr=c.getBoundingClientRect();
          if(cr.width>=60&&cr.height>0&&cr.height<=90)return c;
        }
      }
      var b=expHeaderScan();
      _eh=b; _ehStep=window.__tutStep;
      return b;
    }
    function expHeaderScan(){
      var all=document.querySelectorAll('body *');
      var best=null, area=-1;
      for(var i=0;i<all.length;i++){
        var el=all[i];
        if(el.closest&&el.closest('.tut-pop-scene,.tut-ov,#tutOverlay,.tut-cv,.tut-hole'))continue;
        var t=btnText(el);
        if(t.indexOf('esperienza aggiuntiva')!==0)continue;
        if(t.length>60)continue;
        var r=el.getBoundingClientRect();
        if(r.width<60||r.height<=0||r.height>90)continue;
        var a=r.width*r.height;
        if(a>area){area=a;best=el;}
      }
      return best;
    }
    function expDetails(){
      var h=expHeader();
      if(!h)return null;
      return h.closest?h.closest('details'):null;
    }
    function expOpen(){
      var d=expDetails();
      if(d)return !!d.open;
      var h=expHeader();
      if(!h)return false;
      var reg=h.parentElement;
      if(!reg)return false;
      var hr=h.getBoundingClientRect(), rr=reg.getBoundingClientRect();
      if(rr.height>hr.height+24)return true;
      var ctrls=reg.querySelectorAll('input,button,select,textarea');
      for(var i=0;i<ctrls.length;i++){ if(!h.contains(ctrls[i]))return true; }
      return false;
    }
    function fireClick(el){
      try{ el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window})); }
      catch(e){ try{ el.click(); }catch(e2){} }
    }
    function tryOpenExp(){
      if(expOpen())return true;
      expBusy=true;
      try{
        var d=expDetails();
        if(d){ try{ d.open=true; }catch(e){} if(expOpen())return true; }
        var h=expHeader();
        if(!h)return false;
        var cands=[];
        if(h.firstElementChild)cands.push(h.firstElementChild);
        cands.push(h);
        var p=h.parentElement, n=0;
        while(p&&p!==document.body&&n<3){ cands.push(p); p=p.parentElement; n++; }
        for(var i=0;i<cands.length;i++){
          fireClick(cands[i]);
          if(expOpen())return true;
        }
      } finally { expBusy=false; }
      return expOpen();
    }
    function findExpSection(){
      var d=expDetails();
      if(d)return d;
      var h=expHeader();
      if(!h)return null;
      return h.parentElement||h;
    }
    function cbLabelText(cb){
      var txt='';
      var lab=cb.closest?cb.closest('label'):null;
      if(lab)txt+=' '+String(lab.textContent||'');
      txt+=' '+attrBag(cb);
      if(cb.id){ var l=document.querySelector('label[for="'+cb.id+'"]'); if(l)txt+=' '+String(l.textContent||''); }
      var p=cb.parentElement;
      if(p){ var pt=String(p.textContent||''); if(pt.length<90)txt+=' '+pt; }
      return txt.toLowerCase();
    }
    function mvpLabelMatch(cb){ return /mvp/i.test(cbLabelText(cb)); }
    function skipLabelMatch(cb){ var t=cbLabelText(cb); return /salta/i.test(t)&&/partita/i.test(t); }
    function findCb(matchFn, scope, wordRe){
      var sc=scope||document;
      var cbs=sc.querySelectorAll('input[type="checkbox"],[role="checkbox"]'), i;
      for(i=0;i<cbs.length;i++){ if(matchFn(cbs[i]))return cbs[i]; }
      var g=document.querySelectorAll('input[type="checkbox"],[role="checkbox"]');
      for(i=0;i<g.length;i++){ if(matchFn(g[i]))return g[i]; }
      var all=document.querySelectorAll('body *');
      for(i=0;i<all.length;i++){
        var el=all[i];
        if(inTut(el))continue;
        var tx=btnText(el);
        if(!wordRe.test(tx)||tx.length>60)continue;
        var p=el,n=0;
        while(p&&n<4){
          var cb=p.querySelector?p.querySelector('input[type="checkbox"],[role="checkbox"]'):null;
          if(cb)return cb;
          p=p.parentElement;n++;
        }
      }
      return null;
    }
    function findMvpBox(){ return findCb(mvpLabelMatch, findExpSection(), /^mvp\b/); }
    function findSkipBox(){ return findCb(skipLabelMatch, findHeroCard(), /^salta\b/); }
    function cbVisual(cb, wordRe){
      if(!cb)return null;
      var lab=cb.closest?cb.closest('label'):null;
      if(lab&&visible(lab))return lab;
      if(cb.id){ var l=document.querySelector('label[for="'+cb.id+'"]'); if(l&&visible(l))return l; }
      var p=cb.parentElement, n=0;
      while(p&&n<3){
        var pt=String(p.textContent||'');
        if(wordRe.test(pt.toLowerCase())&&pt.length<90&&visible(p))return p;
        p=p.parentElement; n++;
      }
      return cb;
    }
    function mvpVisual(){ return cbVisual(findMvpBox(), /mvp/); }
    function skipVisual(){ return cbVisual(findSkipBox(), /salta/); }
    function mvpChecked(){
      var cb=findMvpBox();
      if(!cb)return false;
      if((cb.type||'').toLowerCase()==='checkbox')return !!cb.checked;
      return !!(cb.getAttribute&&cb.getAttribute('aria-checked')==='true');
    }
    function anyExpChecked(){
      var sec=findExpSection();
      if(!sec)return false;
      var cbs=sec.querySelectorAll('input[type="checkbox"]');
      for(var i=0;i<cbs.length;i++){ if(cbs[i].checked)return true; }
      return false;
    }
    function mvpHit(t){
      var cb=findMvpBox();
      if(!cb||!t)return false;
      if(t===cb||cb.contains(t))return true;
      var lab=cb.closest?cb.closest('label'):null;
      if(lab&&(t===lab||lab.contains(t)))return true;
      if(cb.id){ var l=document.querySelector('label[for="'+cb.id+'"]'); if(l&&(t===l||l.contains(t)))return true; }
      var p=cb.parentElement, n=0;
      while(p&&n<2){
        var pt=String(p.textContent||'');
        if(/mvp/i.test(pt)&&pt.length<90&&p.contains(t))return true;
        p=p.parentElement; n++;
      }
      return false;
    }
    function sectionSplitY(card){
      if(!card||!card.querySelectorAll)return null;
      var all=card.querySelectorAll('*'), best=null;
      for(var i=0;i<all.length;i++){
        var el=all[i];
        if(el.children&&el.children.length>4)continue;
        var t=labelText(el);
        if(!t||t.length>60)continue;
        var ok=false;
        for(var k=0;k<SECTION_KEYS.length;k++){ if(t.indexOf(SECTION_KEYS[k])===0){ok=true;break;} }
        if(!ok)continue;
        var r=el.getBoundingClientRect();
        if(r.width<80||r.height<=0||r.height>70)continue;
        if(best===null||r.top<best)best=r.top;
      }
      return best;
    }
    function statsBottom(card){
      if(!card||!card.querySelectorAll)return null;
      var all=card.querySelectorAll('*'), hdr=null, area=1e15, i;
      for(i=0;i<all.length;i++){
        var el=all[i];
        if(el.children&&el.children.length>14)continue;
        var nt=normTitle(el.textContent);
        if(nt.indexOf('MV')!==0||nt.indexOf('FV')<0)continue;
        var r=el.getBoundingClientRect();
        if(r.width<60||r.height<=0)continue;
        var a=r.width*r.height;
        if(a<area){area=a;hdr=el;}
      }
      if(!hdr)return null;
      var last=hdr, p=hdr.parentElement;
      while(p&&p!==card){
        if(BELOW_RE.test(String(p.textContent||'').toLowerCase()))break;
        last=p; p=p.parentElement;
      }
      var rr=last.getBoundingClientRect();
      return rr.bottom+8;
    }
    function splitYFor(el,fallbackTop,fallbackH){
      var y=null;
      if(el&&el.nodeType===1){
        y=sectionSplitY(el);
        if(y!==null)y=y-2;
        if(y===null)y=statsBottom(el);
      }
      if(y===null)y=fallbackTop+fallbackH/2;
      return y;
    }
    function findTimerCard(){ return document.querySelector('.card.tm')||document.querySelector('.tm'); }
    function startScore(el,tc){
      var tx=btnText(el), lt=labelText(el), rt=rawText(el), ab=attrBag(el), cb=classBag(el);
      var bag=tx+' '+ab+' '+cb;
      if(MODE_RE.test(bag))return -1000;
      if(/concludi|fine battaglia|termina battaglia/.test(bag))return -1000;
      if(RESET_GLYPH.test(rt))return -900;
      if(tx.length>48)return -10;
      var sc=0;
      if(START_PHRASE.test(tx))sc=Math.max(sc,200);
      if(START_SHORT.test(lt))sc=Math.max(sc,120);
      if(/(inizio|inizia|avvio|avvia|start|begin)[\s_-]*(battaglia|battle)/.test(ab))sc=Math.max(sc,190);
      else if(/inizio|inizia|avvio|avvia|\bstart\b|\bbegin\b/.test(ab))sc=Math.max(sc,110);
      if(/start|begin|play/.test(cb))sc=Math.max(sc,60);
      if(PLAY_GLYPH.test(rt))sc=Math.max(sc,50);
      if(!tx&&el.querySelector&&el.querySelector('svg'))sc=Math.max(sc,30);
      if(sc>0&&sc<100&&tc&&!tc.contains(el))sc=0;
      return sc;
    }
    function findStartBtn(){
      var tc=findTimerCard(), cands=[], seen=[], i;
      var g=clickables();
      for(i=0;i<g.length;i++){ if(seen.indexOf(g[i])<0){ seen.push(g[i]); cands.push(g[i]); } }
      if(tc){
        var l=tc.querySelectorAll('button,a,input,[role="button"],[data-act],.btn,[class*="btn"],[class*="play"],[class*="start"]');
        for(i=0;i<l.length;i++){ if(seen.indexOf(l[i])<0){ seen.push(l[i]); cands.push(l[i]); } }
      }
      var best=null, bestSc=0, bestArea=-1;
      for(i=0;i<cands.length;i++){
        var el=cands[i];
        if(inTut(el)||!isClickable(el))continue;
        var r=el.getBoundingClientRect();
        if(r.width<16||r.height<10)continue;
        var sc=startScore(el,tc);
        if(sc<=0)continue;
        var a=r.width*r.height;
        if(sc>bestSc||(sc===bestSc&&a>bestArea)){bestSc=sc;bestArea=a;best=el;}
      }
      return best;
    }
    function startArea(){
      var sb=findStartBtn();
      if(sb&&sb.parentElement)return sb.parentElement;
      return findTimerCard();
    }
    function pausePresent(){
      var areas=[findTimerCard(),startArea()], k;
      for(k=0;k<areas.length;k++){
        var a=areas[k];
        if(!a)continue;
        var els=a.querySelectorAll('button,[role="button"],.btn,[class*="btn"]');
        for(var i=0;i<els.length;i++){
          if(inTut(els[i]))continue;
          var tx=btnText(els[i]);
          if(tx.length>34)continue;
          if(MODE_RE.test(tx+' '+attrBag(els[i])+' '+classBag(els[i])))continue;
          if(PAUSE_RE.test(tx)||PAUSE_RE.test(attrBag(els[i])))return true;
        }
      }
      return false;
    }
    function timerText(){
      var tc=findTimerCard();
      if(!tc)return '';
      var m=String(tc.textContent||'').match(/\d{1,2}:\d{2}:\d{2}|\d{1,2}:\d{2}/);
      return m?m[0]:'';
    }
    function findEndBtn(){
      var els=clickables(), best=null;
      for(var i=0;i<els.length;i++){
        var tx=btnText(els[i]);
        if(tx.indexOf('concludi battaglia')>=0)return els[i];
        if(!best&&tx.indexOf('concludi')>=0)best=els[i];
      }
      return best;
    }
    function findScoreSection(){
      var all=document.querySelectorAll('body *');
      var best=null, area=1e15;
      for(var i=0;i<all.length;i++){
        var el=all[i];
        if(el.closest&&el.closest('.tut-pop-scene,.tut-ov,#tutOverlay,.tut-cv,.tut-hole,#gcmenu'))continue;
        var t=String(el.textContent||'').toLowerCase();
        if(t.indexOf('risultato')<0&&t.indexOf('punteggio')<0&&t.indexOf('esito')<0&&t.indexOf('obiettiv')<0)continue;
        if(t.indexOf('partita')<0&&t.indexOf('battaglia')<0)continue;
        if(!el.querySelector||!el.querySelector('input,button,select,textarea'))continue;
        var r=el.getBoundingClientRect();
        if(r.width<80||r.height<28)continue;
        var a=r.width*r.height;
        if(a<area){area=a;best=el;}
      }
      if(best)return best;
      var b=findEndBtn();
      return b?(b.parentElement||b):null;
    }
    function findConfirmDialog(){
      var best=null, area=1e15, i;
      var raisedEls=document.querySelectorAll('[data-tut-dialog]');
      for(i=0;i<raisedEls.length;i++){
        var t=String(raisedEls[i].textContent||'').toLowerCase();
        if(t.indexOf('conclud')<0&&t.indexOf('conferm')<0)continue;
        var r=raisedEls[i].getBoundingClientRect();
        if(r.width<60||r.height<30)continue;
        var a=r.width*r.height;
        if(a<area){area=a;best=raisedEls[i];}
      }
      if(best)return best;
      var all=document.querySelectorAll('body *');
      for(i=0;i<all.length;i++){
        var n=all[i];
        if(!isDialogNode(n))continue;
        var tx=String(n.textContent||'').toLowerCase();
        if(tx.indexOf('conclud')<0&&tx.indexOf('conferm')<0)continue;
        var rr=n.getBoundingClientRect();
        if(rr.width<60||rr.height<30)continue;
        var aa=rr.width*rr.height;
        if(aa<area){area=aa;best=n;}
      }
      if(best){ raiseOverlay(best); return best; }
      return null;
    }
    function findExpBars(){
      var out=[], cards=document.querySelectorAll('.card'), i, j;
      for(i=0;i<cards.length;i++){
        var c=cards[i];
        if(String(c.textContent||'').indexOf('PROFILO BASE')<0)continue;
        var all=c.querySelectorAll('*'), best=null, area=1e15;
        for(j=0;j<all.length;j++){
          var el=all[j];
          if(String(el.textContent||'').indexOf('XP')<0)continue;
          if(!el.querySelector||!el.querySelector('button'))continue;
          var r=el.getBoundingClientRect();
          if(r.width<80||r.height<16||r.height>130)continue;
          var a=r.width*r.height;
          if(a<area){area=a;best=el;}
        }
        if(best)out.push(best);
      }
      if(out.length)return out;
      var all2=document.querySelectorAll('body *'), best2=null, area2=1e15;
      for(i=0;i<all2.length;i++){
        var el2=all2[i];
        if(el2.closest&&el2.closest('.tut-pop-scene,.tut-ov,#tutOverlay,.tut-cv,.tut-hole'))continue;
        if(String(el2.textContent||'').indexOf('XP')<0)continue;
        if(!el2.querySelector||!el2.querySelector('button'))continue;
        var r2=el2.getBoundingClientRect();
        if(r2.width<80||r2.height<16||r2.height>130)continue;
        var a2=r2.width*r2.height;
        if(a2<area2){area2=a2;best2=el2;}
      }
      return best2?[best2]:[];
    }
    function findModifiers(){
      var nodes=document.querySelectorAll('body *');
      var legend=null, la=1e15, header=null, ha=1e15;
      for(var i=0;i<nodes.length;i++){
        var el=nodes[i];
        if(el.closest&&el.closest('.tut-pop-scene,.tut-ov,#tutOverlay,.tut-cv,.tut-hole,#gcmenu'))continue;
        var t=String(el.textContent||'');
        var r=el.getBoundingClientRect();
        if(r.width<=0||r.height<=0)continue;
        var a=r.width*r.height;
        if(t.indexOf('Riga editabile')>=0&&a<la){la=a;legend=el;}
        var nt=normTitle(t);
        if(nt.indexOf('MV')===0&&nt.indexOf('FV')>=0&&a<ha){ha=a;header=el;}
      }
      if(!legend||!header)return null;
      return {
        __nodes:[header,legend],
        getBoundingClientRect:function(){
          var hr=header.getBoundingClientRect(), lr=legend.getBoundingClientRect();
          var left=Math.min(hr.left,lr.left), top=Math.min(hr.top,lr.top);
          var right=Math.max(hr.right,lr.right), bottom=Math.max(lr.bottom,hr.bottom);
          return {left:left,top:top,right:right,bottom:bottom,width:right-left,height:bottom-top};
        },
        scrollIntoView:function(opt){ try{header.scrollIntoView(opt);}catch(e){} }
      };
    }
    function findViews(){
      var out=[], classica=null, compatta=null;
      var els=clickables();
      for(var i=0;i<els.length;i++){
        var tx=btnText(els[i]);
        if((tx.indexOf('vista completa')>=0||tx.indexOf('vista classica')>=0)&&!classica)classica=els[i];
        if(tx.indexOf('compatta')>=0&&!compatta)compatta=els[i];
      }
      if(classica)out.push(classica);
      if(compatta)out.push(compatta);
      return out;
    }
    function raiseMine(ov){ if(!ov)return; raiseOverlay(ov); ov.style.zIndex=String(Z_SPOT+1); ov.setAttribute('data-tut-bg','1'); ov.style.background='transparent'; }
    function advPop(){ var o=document.getElementById('advMdl'); if(!o)return null; raiseMine(o); return o.querySelector('.mb'); }
    function injPop(){ var o=document.getElementById('injMdl'); if(!o)return null; raiseMine(o); return o.querySelector('.mb'); }
    function firstTroopIdx(){
      var a=(typeof S!=='undefined'&&S&&S.t)?S.t:[];
      for(var k=0;k<a.length;k++){ if((a[k].model||a[k].name)&&!a[k].miss)return k; }
      return -1;
    }
    function troopCardEl(cross){
      var ti=firstTroopIdx(); if(ti<0)return null;
      var e=document.querySelector(cross?'[data-injx="t.'+ti+'"]':'[data-bt^="t.'+ti+'.3."]');
      if(!e&&cross)e=document.querySelector('[data-injx^="t."]');
      return e?e.closest('.card'):null;
    }
    function getTargets(st){
      var out=[];
      if(st.find==='promuovi'){ var b=findPromAction(); out=b?[b]:[]; }
      else if(st.find==='mwf'){ out=findByTitleSmallest(['MIGHT','WILL','FATE']); }
      else if(st.find==='modifiers'){ var m=findModifiers(); out=m?[m]:[]; }
      else if(st.find==='views'){ out=findViews(); }
      else if(st.find==='battlecard'){ var bc=findBattleCard(); out=bc?[bc]:[]; }
      else if(st.find==='expsec'){ var es=findExpSection(); out=es?[es]:[]; }
      else if(st.find==='expmvp'){
        var sec=findExpSection(); if(sec)out.push(sec);
        var mv=mvpVisual(); if(mv&&mv!==sec)out.push(mv);
      }
      else if(st.find==='skipbox'){ var sk=skipVisual(); out=sk?[sk]:[]; }
      else if(st.find==='score'){ var sc=findScoreSection(); out=sc?[sc]:[]; }
      else if(st.find==='timeronly'){ var t1=findTimerCard(); out=t1?[t1]:[]; }
      else if(st.find==='startonly'){ var s1=findStartBtn(); out=s1?[s1]:[]; }
      else if(st.find==='timerstart'){
        var tc=findTimerCard(), sb=findStartBtn();
        if(tc)out.push(tc);
        if(sb&&sb!==tc)out.push(sb);
        if(!out.length&&sb)out=[sb];
      }
      else if(st.find==='endbtn'){ var eb=findEndBtn(); out=eb?[eb]:[]; }
      else if(st.find==='endconfirm'){ var cd=findConfirmDialog(); out=cd?[cd]:[]; }
      else if(st.find==='expbars'){ out=findExpBars(); }
      else if(st.find==='advpop'){ var ap=advPop(); out=ap?[ap]:[]; }
      else if(st.find==='advopt'){ var ap2=advPop(); if(ap2){ out.push(ap2); var rr=ap2.querySelector('[data-a="o:rr"]'); if(rr)out.push(rr); } }
      else if(st.find==='injpop'){ var ip=injPop(); out=ip?[ip]:[]; }
      else if(st.find==='troopcard'){ var tc2=troopCardEl(false); out=tc2?[tc2]:[]; }
      else if(st.find==='troopcross'){ var tc3=troopCardEl(true); out=tc3?[tc3]:[]; }
      else if(st.titles){ out=findByTitles(st.titles, st.sel, st.match); }
      else if(st.sel){ if(activeChapter&&st.task==='scoreSelect'){var score=document.querySelector('.bc-scenario-score');out=score?[score]:[];}else if(activeChapter&&st.task)out=Array.from(document.querySelectorAll(st.sel)).filter(visible);else{var el=document.querySelector(st.sel);out=el?[el]:[];} }
      if(st.highlightParent)out=out.map(el=>el.closest(st.highlightParent)||el);
      if(st.dialogStep)out=out.filter(el=>el.closest('.mdl'));
      if(st.first && out.length>1){ out=[out[0]]; }
      return out;
    }
    function tgtsValid(tg){
      if(!tg||!tg.length)return false;
      for(var i=0;i<tg.length;i++){
        var t=tg[i];
        if(t&&t.nodeType===1){ if(!document.contains(t))return false; }
        else if(t&&t.__nodes){ for(var j=0;j<t.__nodes.length;j++){ if(!document.contains(t.__nodes[j]))return false; } }
        else return false;
      }
      return true;
    }
    function resolveTgts(st){
      if(tgtsValid(spotTgts))return spotTgts;
      var tg=getTargets(st);
      spotTgts=tg.length?tg:null;
      return tg;
    }
    function truppaAperta(){ return findByTitles(['PROFILO BASE'],'.card','contains').length>0; }
    function tabBtn(prefix){
      var bs=document.querySelectorAll('button[data-tab]');
      for(var i=0;i<bs.length;i++){
        var tx=btnText(bs[i]);
        if(tx.indexOf(prefix)===0)return bs[i];
      }
      return null;
    }
    function tabOn(prefix){
      var b=tabBtn(prefix);
      return !!(b&&b.classList.contains('on'));
    }
    function eroiOpen(){ return tabOn('eroi'); }
    function isFreshOverview(){
      if(!tabOn('panoramica'))return false;
      var bc=(typeof S!=='undefined'&&S)?S.bc:null;
      return !bc;
    }
    function ensureFreshOverview(){
      if(isFreshOverview())return;
      var nb=document.querySelector('[data-act="new"]');
      if(nb)nb.click();
      var sb=tabBtn('panoramica');
      if(sb)sb.click();
    }

    function allowedTarget(t){
      if(!t||!t.closest)return false;
      if(t.closest('.tut-out'))return false;
      if(t.closest('.tut-scene')||t.closest('.tut-pop-scene')||t.closest('.tut-ov'))return true;
      var lk=curLock();
      if(lk==='advview'||lk==='injview')return false;
      if(lk==='advedit'||lk==='injedit'||lk==='injfinal'){
        var pm=document.getElementById(lk==='advedit'?'advMdl':'injMdl');
        if(!pm||!pm.contains(t))return false;
        if(lk!=='injfinal'&&t.closest('[data-a="no"]'))return false;
        return true;
      }
      if(lk==='advreroll')return !!t.closest('#advMdl [data-a="o:rr"]');
      if(lk==='wound'){ var wti=firstTroopIdx(); return !!(wti>=0&&t.closest('button[data-bt^="t.'+wti+'.3."]')); }
      if(lk==='injcross')return !!t.closest('[data-injx^="t."]');
      if(lk==='endconfirm'){
        var cd=findConfirmDialog();
        if(cd&&(t===cd||cd.contains(t)))return true;
        if(t.closest('[data-tut-dialog]'))return true;
        if(dialogAncestor(t))return true;
        return false;
      }
      if(t.closest('[data-tut-dialog]'))return true;
      if(dialogAncestor(t))return true;
      var ov=topOverlay(t);
      if(ov&&isDialogNode(ov))return true;
      if(lk==='start'){
        var sb=findStartBtn();
        if(sb&&(t===sb||sb.contains(t)))return true;
        var tc=findTimerCard();
        if(tc&&tc.contains(t))return true;
        return !sb;
      }
      if(lk==='mvp'){
        var cb=findMvpBox();
        if(!cb)return true;
        return mvpHit(t);
      }
      if(lk==='end'){ var eb=findEndBtn(); if(!eb)return true; return !!(t===eb||eb.contains(t)); }
      if(lk==='promuovi'){
        if(t.closest('#bcPathModal'))return true;
        var pb=findPromAction();
        if(pb&&(t===pb||pb.contains(t)))return true;
        var rb=t.closest('button,.btn,[role="button"]');
        if(rb&&PROM_RE.test(btnText(rb)))return true;
        return false;
      }
      if(lk==='classica'){ var cv=findViews()[0]; return !!(cv&&(t===cv||cv.contains(t))); }
      if(lk==='exp'){
        var h=expHeader();
        if(h&&(t===h||h.contains(t)||(t.contains&&t.contains(h))))return true;
        var d=expDetails();
        if(d){ var sm=d.querySelector('summary'); if(sm&&(t===sm||sm.contains(t)))return true; }
        return false;
      }
      if(lk==='truppe'||lk==='eroi'){
        if(t.closest('#gcbtn'))return true;
        var mb=t.closest('#gcmenu button');
        if(mb&&mb.getAttribute('data-tut-allow'))return true;
        var tb=t.closest('button[data-tab]');
        if(tb){ var tx=btnText(tb);
          if(lk==='truppe'&&tx.indexOf('trupp')===0)return true;
          if(lk==='eroi'&&tx.indexOf('eroi')===0)return true; }
        return false;
      }
      return false;
    }

    function clearMenuDecor(){
      var m=document.getElementById('gcmenu');
      if(m){ var bs=m.querySelectorAll('button'); for(var i=0;i<bs.length;i++){ bs[i].classList.remove('tut-allow','tut-deny'); bs[i].removeAttribute('data-tut-allow'); } }
      if(spotEls&&spotEls.menuHole){ fadeOutRemove(spotEls.menuHole,VEIL_OUT); spotEls.menuHole=null; spotEls.menuBtn=null; }
    }
    function decorateMenu(){
      var m=document.getElementById('gcmenu');
      if(!m||!spotEls){ return; }
      var lk=curLock(); var want=(lk==='eroi')?'eroi':'trupp';
      var bs=m.querySelectorAll('button'), allowBtn=null;
      for(var i=0;i<bs.length;i++){
        var tx=btnText(bs[i]);
        if(tx.indexOf(want)>=0){ bs[i].setAttribute('data-tut-allow','1'); bs[i].classList.add('tut-allow'); allowBtn=bs[i]; }
        else{ bs[i].classList.add('tut-deny'); }
      }
      if(!allowBtn)return;
      var r=allowBtn.getBoundingClientRect();
      if(!spotEls.menuHole){
        var hole=document.createElement('div'); hole.className='tut-hole';
        hole.style.cssText='position:fixed;border-radius:10px;pointer-events:none;z-index:'+(Z_MENU+1)+';animation:tutSoftIn '+VEIL_IN+'ms linear both;';
        document.body.appendChild(hole);
        spotEls.menuHole=hole;
      }
      spotEls.menuBtn=allowBtn;
      spotEls.menuHole.style.left=(r.left-4)+'px';
      spotEls.menuHole.style.top=(r.top-4)+'px';
      spotEls.menuHole.style.width=(r.width+8)+'px';
      spotEls.menuHole.style.height=(r.height+8)+'px';
    }

    function onResizeModal(){
      var ov=document.getElementById('tutOverlay');
      if(ov)alignTail(ov.querySelector('.tut-balloon'),ov.querySelector('.tut-mascot'));
    }
    function removeModal(){
      window.removeEventListener('resize',onResizeModal);
      var ov=document.getElementById('tutOverlay');
      if(!ov)return;
      ov.removeAttribute('id');
      ov.style.pointerEvents='none';
      fadeOutRemove(ov, OUT_MS);
    }
    function removeSpot(){
        if(_rsRaf){
    cancelAnimationFrame(_rsRaf);
    _rsRaf=0;
}
      if(spotEls){
        var s=spotEls;
        spotEls=null;
        if(s.cv)fadeOutRemove(s.cv, VEIL_OUT);
        if(s.holes){ for(var i=0;i<s.holes.length;i++)fadeOutRemove(s.holes[i], VEIL_OUT); }
        if(s.menuHole)fadeOutRemove(s.menuHole, VEIL_OUT);
        if(s.scene){ s.scene.style.pointerEvents='none'; fadeOutRemove(s.scene, OUT_MS); }
      }
      window.removeEventListener('resize',onResizeSpot);
      window.removeEventListener('scroll',onResizeSpot,true);
    }

    function renderModal(){
      removeSpot(); removeModal();
      var s=STEPS[window.__tutStep]||{};
      var ov=document.createElement('div'); ov.id='tutOverlay'; ov.className='tut-ov';
      var sc=buildScene(s.title||'Tutorial', s.body||'', true, true, false);
      ov.appendChild(sc.scene);
      document.body.appendChild(ov);
      window.addEventListener('resize',onResizeModal);
      alignTail(sc.balloon, sc.mascot);
      if(sc.skip)sc.skip.addEventListener('click',closeTut);
      if(sc.ok){if(activeChapter&&s.task){sc.ok.textContent='Prova';sc.ok.addEventListener('click',function(){taskArmed=true;removeModal();spotOff=false;showSpot(window.__tutStep);});}else sc.ok.addEventListener('click',nextStep);}
    }

    function computeRects(tgts,st){
      var rects=[];
      for(var i=0;i<tgts.length;i++){
        var el=tgts[i];
        var r=el.getBoundingClientRect();
        var o={left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};
        if(st.half==='top'||st.half==='bottom'){
          var y=splitYFor(el,o.top,o.height);
          y=Math.max(o.top+30,Math.min(o.bottom-30,y));
          if(st.half==='top'){ o.bottom=y-6; o.height=o.bottom-o.top; }
          else { o.top=y+6; o.height=o.bottom-o.top; }
        }
        if(o.width<=0||o.height<=0)continue;
        rects.push(o);
      }
      return rects;
    }
    function rectsEqual(a,b){
      if(!a||!b||a.length!==b.length)return false;
      for(var i=0;i<a.length;i++){
        if(Math.abs(a[i].left-b[i].left)>0.5)return false;
        if(Math.abs(a[i].top-b[i].top)>0.5)return false;
        if(Math.abs(a[i].width-b[i].width)>0.5)return false;
        if(Math.abs(a[i].height-b[i].height)>0.5)return false;
      }
      return true;
    }
    function paintCanvas(cv,rects){
      var W=window.innerWidth,H=window.innerHeight,dpr=Math.min(window.devicePixelRatio||1,1.5);
      var w=Math.round(W*dpr),h=Math.round(H*dpr);
      if(cv.width!==w)cv.width=w;
      if(cv.height!==h)cv.height=h;
      cv.style.width=W+'px'; cv.style.height=H+'px';
      var ctx=cv.getContext('2d');
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.clearRect(0,0,W,H);
      ctx.fillStyle='rgba(0,0,0,.5)';
      ctx.fillRect(0,0,W,H);
      for(var j=0;j<rects.length;j++){
        var rr=rects[j];
        ctx.clearRect(rr.left-6,rr.top-6,rr.width+12,rr.height+12);
      }
    }
    function placeHole(h,rr){
      h.style.left=(rr.left-6)+'px';
      h.style.top=(rr.top-6)+'px';
      h.style.width=(rr.width+12)+'px';
      h.style.height=(rr.height+12)+'px';
    }
    function avoidRects(st){
      if(st.find!=='timerstart'&&st.find!=='startonly')return null;
      var sb=findStartBtn();
      if(!sb)return null;
      var r=sb.getBoundingClientRect();
      return [{left:r.left-12,top:r.top-12,right:r.right+12,bottom:r.bottom+12}];
    }
    // Shared positioning: tablet sizes come from CSS, phones use their own defaults.
    function tutorialGeometry(){
      var cs=getComputedStyle(document.documentElement);
      var w=parseFloat(cs.getPropertyValue('--tut-tablet-mascot-w'));
      var phoneW=parseFloat(cs.getPropertyValue('--tut-phone-mascot-w'));
      return {mw:w||phoneW||MASCOT_W, pw:w?(parseFloat(cs.getPropertyValue('--tut-tablet-balloon-w'))||420):360};
    }
    function measurePop(scene,st,pw){
      var key=window.innerWidth+'x'+window.innerHeight+':'+pw;
      if(scene._tutMeasure&&scene._tutMeasure.key===key)return scene._tutMeasure.height;
      var clone=scene.cloneNode(true);
      clone.style.cssText='position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;';
      var balloon=clone.querySelector('.tut-balloon');
      balloon.style.width=pw+'px';
      clone.querySelector('.tut-b').textContent=st.body||'';
      balloon.style.animation='none';
      clone.querySelector('.tut-mascot-wrap').style.animation='none';
      document.body.appendChild(clone);
      var height=clone.offsetHeight;
      clone.remove();
      scene._tutMeasure={key:key,height:height};
      return height;
    }
    function popPos(rects,st,interactive,scene){
      var W=window.innerWidth,H=window.innerHeight;
      var minL=1e9,minT=1e9,maxR=-1e9,maxB=-1e9;
      for(var k=0;k<rects.length;k++){var q=rects[k];if(q.left<minL)minL=q.left;if(q.top<minT)minT=q.top;if(q.right>maxR)maxR=q.right;if(q.bottom>maxB)maxB=q.bottom;}
      var geom=tutorialGeometry();
      var pw=Math.min(geom.pw,Math.max(1,W-24-geom.mw));
      var total=pw+geom.mw;
      var cx=(minL+maxR)/2;
      var left=st.popAlign==='left'?8:st.popAlign==='right'?W-total-8:cx-pw/2;
      left=Math.max(8,Math.min(left,W-total-8));
      var popH=scene?measurePop(scene,st,pw):(interactive?150:140);
      var gap=st.gap||12;
      var candidates=[[left,maxB+gap],[left,minT-popH-gap],
                      [maxR+gap,(minT+maxB-popH)/2],
                      [minL-total-gap,(minT+maxB-popH)/2]];
      var avoid=avoidRects(st)||[], best=null, bestScore=Infinity;
      function overlap(x,y,r){
        return Math.max(0,Math.min(x+total,r.right)-Math.max(x,r.left))*
               Math.max(0,Math.min(y+popH,r.bottom)-Math.max(y,r.top));
      }
      for(var c=0;c<candidates.length;c++){
        var x=Math.max(8,Math.min(candidates[c][0],W-total-8));
        var y=Math.max(8,Math.min(candidates[c][1],H-popH-8));
        var score=0;
        for(var j=0;j<rects.length;j++)score+=overlap(x,y,rects[j]);
        for(var j=0;j<avoid.length;j++)score+=10*overlap(x,y,avoid[j]);
        if(score<bestScore){bestScore=score;best={left:x,top:y,pw:pw};}
      }
      return best;
    }

    function positionSpot(tgts,st,typewrite){
      var rects=computeRects(tgts,st);
      if(!rects.length)return false;
      removeSpot();
      var cv=document.createElement('canvas'); cv.className='tut-cv';
      cv.style.cssText='position:fixed;left:0;top:0;z-index:'+Z_SPOT+';pointer-events:'+(st.advance==='next'?'auto':'none')+';';
      document.body.appendChild(cv);
      paintCanvas(cv,rects);
      var holes=[];
      for(var j=0;j<rects.length;j++){
        var hole=document.createElement('div'); hole.className='tut-hole';
        hole.style.cssText='position:fixed;border-radius:14px;pointer-events:none;z-index:'+(Z_SPOT+1)+';animation:tutSoftIn '+VEIL_IN+'ms linear both;';
        placeHole(hole,rects[j]);
        document.body.appendChild(hole); holes.push(hole);
      }
      var interactive=(st.advance==='next'||(activeChapter&&!!st.task));
      var scene=null, balloon=null, mascot=null;
      if(!st.noPop && !(activeChapter&&st.task&&popHidden) && !(st.lock&&popHidden&&(st.lock==='truppe'||st.lock==='eroi'))){
        var sc=buildScene(st.title||'', st.body||'', interactive, typewrite, true);
        scene=sc.scene; balloon=sc.balloon; mascot=sc.mascot;
        scene.className='tut-pop-scene tut-scene tut-flip';
        if(st.dialogStep)scene.style.zIndex=String(Z_MODAL);
        var pp=popPos(rects,st,interactive,scene);
        scene.style.left=pp.left+'px';
        scene.style.top=pp.top+'px';
        balloon.style.width=pp.pw+'px';
        document.body.appendChild(scene);
        alignTail(balloon, mascot);
        if(sc.skip)sc.skip.addEventListener('click',closeTut);
        if(sc.ok){if(activeChapter&&st.task){sc.ok.textContent='Nascondi';sc.ok.addEventListener('click',function(){popHidden=true;if(spotEls?.scene){spotEls.scene.style.pointerEvents='none';fadeOutRemove(spotEls.scene,OUT_MS);spotEls.scene=null;spotEls.balloon=null;spotEls.mascot=null;}var dialogs=Array.from(document.querySelectorAll('.mdl')).filter(visible);addTutorialNavigation(dialogs.at(-1)||null,true);});}else sc.ok.addEventListener('click',nextStep);}
      }
      spotEls={cv:cv,holes:holes,scene:scene,balloon:balloon,mascot:mascot,tgts:tgts,rects:rects,menuHole:null,menuBtn:null,viewportW:window.innerWidth,viewportH:window.innerHeight};
      window.addEventListener('resize',onResizeSpot);
      window.addEventListener('scroll',onResizeSpot,true);
      if(curLock()==='truppe'||curLock()==='eroi')decorateMenu();
      return true;
    }

    function layoutSpot(){
      if(!window.__tutOpen||!spotEls)return;
      var st=STEPS[window.__tutStep];
      if(activeChapter&&!st?.dialogStep&&syncChapterDialog())return;
      if(!st||st.mode!=='spot')return;
      var tg=resolveTgts(st);
      if(!tg.length)return;
      var rects=computeRects(tg,st);
      if(!rects.length)return;
      if(rects.length!==spotEls.holes.length){ positionSpot(tg,st,false); return; }
      var viewportChanged=spotEls.viewportW!==window.innerWidth||spotEls.viewportH!==window.innerHeight;
      if(viewportChanged||!rectsEqual(rects,spotEls.rects)){
        spotEls.viewportW=window.innerWidth;
        spotEls.viewportH=window.innerHeight;
        paintCanvas(spotEls.cv,rects);
        for(var i=0;i<rects.length;i++)placeHole(spotEls.holes[i],rects[i]);
        if(spotEls.scene){
          var pp=popPos(rects,st,st.advance==='next',spotEls.scene);
          spotEls.scene.style.left=pp.left+'px';
          spotEls.scene.style.top=pp.top+'px';
          if(spotEls.balloon){
            spotEls.balloon.style.width=pp.pw+'px';
            alignTail(spotEls.balloon, spotEls.mascot);
          }
        }
        spotEls.rects=rects;
        spotEls.tgts=tg;
      }
      if(curLock()==='truppe'||curLock()==='eroi'){
        if(document.getElementById('gcmenu'))decorateMenu();
        else if(spotEls.menuHole){ fadeOutRemove(spotEls.menuHole,VEIL_OUT); spotEls.menuHole=null; spotEls.menuBtn=null; }
      }
    }
    var _rsRaf=0;
    function onResizeSpot(){ if(_rsRaf)return; _rsRaf=requestAnimationFrame(function(){ _rsRaf=0; layoutSpot(); }); }

    function headerH(){
      var h=document.querySelector('header')||document.querySelector('#nav');
      if(!h)return 0;
      var r=h.getBoundingClientRect();
      return (r.bottom>0&&r.top<=0)?r.height:0;
    }
    function visibleBand(){
      var hh=headerH();
      var top=hh+18, bot=window.innerHeight-18;
      if(bot-top<120){ top=18; bot=window.innerHeight-18; }
      return {top:top,bottom:bot};
    }
    function scrollParentOf(el){
      var p=el?el.parentElement:null;
      while(p&&p!==document.body&&p!==document.documentElement){
        var cs=null;
        try{ cs=getComputedStyle(p); }catch(e){ cs=null; }
        if(cs){
          var oy=cs.overflowY;
          if((oy==='auto'||oy==='scroll'||oy==='overlay')&&p.scrollHeight>p.clientHeight+4)return p;
        }
        p=p.parentElement;
      }
      return null;
    }
    function scrollByAny(el,delta){
      var sp=scrollParentOf(el);
      var node=sp||document.scrollingElement||document.documentElement;
      var prev=null;
      try{ prev=node.style.scrollBehavior; node.style.scrollBehavior='auto'; }catch(e){}
      var moved=false;
      if(sp){
        var b0=sp.scrollTop;
        sp.scrollTop=b0+delta;
        if(Math.abs(sp.scrollTop-b0)>1)moved=true;
      }
      if(!moved){
        var y0=window.pageYOffset||document.documentElement.scrollTop||0;
        try{ window.scrollTo(0,y0+delta); }catch(e){ try{ window.scrollBy(0,delta); }catch(e2){} }
        var y1=window.pageYOffset||document.documentElement.scrollTop||0;
        if(Math.abs(y1-y0)>1)moved=true;
      }
      try{ if(prev!==null)node.style.scrollBehavior=prev; }catch(e){}
      return moved;
    }
    function visTargets(tgts,st){
      if(st.find==='timerstart'&&tgts.length>1)return [tgts[tgts.length-1]];
      if(st.find==='expbars'&&tgts.length>1)return [tgts[0]];
      if(st.find==='mwf'&&tgts.length>1)return [tgts[0]];
      return tgts;
    }
    function ensureVisible(tgts,st,force){
      if(!tgts||!tgts.length)return false;
      var use=visTargets(tgts,st);
      var rects=computeRects(use,st);
      if(!rects.length)return false;
      var minT=1e9,maxB=-1e9;
      for(var i=0;i<rects.length;i++){
        if(rects[i].top<minT)minT=rects[i].top;
        if(rects[i].bottom>maxB)maxB=rects[i].bottom;
      }
      var band=visibleBand(), avail=band.bottom-band.top;
      if(avail<80)return false;
      var h=maxB-minT;
      var visTop=Math.max(minT,band.top), visBot=Math.min(maxB,band.bottom);
      var vis=Math.max(0,visBot-visTop);
      var delta;
      if(h<=avail){
        if(!force&&vis>=Math.max(1,h-8)&&minT>=band.top-4&&maxB<=band.bottom+4)return false;
        delta=((minT+maxB)/2)-((band.top+band.bottom)/2);
      } else {
        if(!force&&vis>=avail*0.6&&minT<=band.top+40)return false;
        delta=minT-band.top-8;
      }
      var minMove=force?8:12;
      if(Math.abs(delta)<minMove)return false;
      return scrollByAny(use[0],delta);
    }
    function scrollHalfIntoView(el,st){
      if(!el||!el.getBoundingClientRect)return;
      var r=el.getBoundingClientRect();
      var y=splitYFor(el,r.top,r.height);
      y=Math.max(r.top+30,Math.min(r.bottom-30,y));
      var top=(st.half==='top')?r.top:y;
      var bot=(st.half==='top')?y:r.bottom;
      var band=visibleBand(), avail=band.bottom-band.top;
      var hgt=bot-top;
      var want=(hgt<=avail)?(band.top+24+(avail-hgt)/2-top):(band.top+24-top);
      if(Math.abs(want)>8)scrollByAny(el,want);
    }
    function bumpVis(ms){
      if(!spotEls)return;
      var st=STEPS[window.__tutStep];
      if(window.__tutOpen&&st&&st.mode==='spot'&&(st.scroll||st.half)){
        var until=Date.now()+(ms||900);
        if(until>visUntil)visUntil=until;
      }
    }
    function settleLayout(){
    var tok=stepToken;
    var ks=[220,560,980,1600], i;
      for(i=0;i<ks.length;i++){
        (function(d){
          setTimeout(function(){
            if(!window.__tutOpen||tok!==stepToken)return;
            var st=STEPS[window.__tutStep];
            if(st&&st.mode==='spot'&&spotEls&&(st.scroll||st.half)&&Date.now()<visUntil){
              var tg=resolveTgts(st);
              if(tg.length)ensureVisible(tg,st,false);
            }
            layoutSpot();
            if(spotEls&&spotEls.balloon)alignTail(spotEls.balloon, spotEls.mascot);
          },d);
        })(ks[i]);
      }
    }

    function showSpot(i){
      removeModal();
      var st=STEPS[i];
      spotTgts=null;
      var tgts=getTargets(st);
      spotTgts=tgts.length?tgts:null;
      if(!tgts.length){ if(!st.noPop)renderModal(); return; }
      if(st.scroll||st.half)visUntil=Date.now()+2400;
      if(activeChapter&&st.task==='scoreOpen'&&tgts[0]){
        tgts[0].scrollIntoView({block:'center',behavior:'instant'});
        var token=stepToken;
        [60,180,400,800,1400].forEach(ms=>setTimeout(function(){
          if(!window.__tutOpen||stepToken!==token||popHidden)return;
          var el=document.querySelector('details.bc-scenario-guide summary');if(!el)return;
          ensureVisible([el],st,true);layoutSpot();
        },ms));
      }
      if(st.half)scrollHalfIntoView(tgts[0],st);
      else if(st.scroll)ensureVisible(tgts,st,true);
      var placed=positionSpot(tgts,st,true);
      if(!placed&&!st.noPop){ renderModal(); return; }
      layoutSpot();
      settleLayout();
    }

    function dismissDemoDialogs(){
      var bypass=guardBypass;guardBypass=true;
      try{
        clearTutorialNavigation();clearRaised();chapterDialogOpen=false;
        document.querySelectorAll('.mdl').forEach(el=>{
          if(initialDialogs?.has(el))return;
          if(el.matches('.bcui-dialog'))el.querySelector('.bcui-head > .bcui-head-button')?.click();
          el.remove();
        });
      }finally{guardBypass=bypass;}
    }
    function previousStep(){
      if(!activeChapter||!BCTutorialSandbox.active||window.__tutStep<=0)return;
      var point=chapterCheckpoints?.previous(window.__tutStep);if(!point)return;
      stepToken++;typeTok++;
      dismissDemoDialogs();removeModal();removeSpot();clearMenuDecor();
      document.querySelectorAll('.tut-out').forEach(el=>el.remove());
      if(!BCTutorialSandbox.rewind(point.value))return;
      chapterCheckpoints.truncate(point.index);taskBase=null;
      render();enterStep(point.index);
    }
    function enterStep(i){
      clearTutorialNavigation();
      stepToken++;
      var tok=stepToken;
      window.__tutStep=i;
      document.querySelectorAll('.bc-tut-dialog-target').forEach(el=>el.classList.remove('bc-tut-dialog-target'));
      document.querySelectorAll('.bc-tut-dialog-help').forEach(el=>el.remove());
      taskArmed=!!(activeChapter&&STEPS[i]?.task);
      popHidden=false; viewClicked=false; spotTgts=null; spotOff=false; delayPending=false;
      promKey=null; promIdx=-1; expTries=0; expSince=0; mvpSince=0;
      startClicked=false; endClicked=false; endConfirmed=false; endSince=0; confirmSince=0;
      timerPrev=null; timerChanges=0; visUntil=0;
      unliftMenu(); clearRaised();
      removeModal(); removeSpot(); clearMenuDecor();
      var pb=document.getElementById('tutPanoramaBtn'); if(pb)pb.remove();
      var mb=document.getElementById('tutBtn'); if(mb)mb.remove();
      var st=STEPS[i];
      if(activeChapter&&BCTutorialIsCheckpoint(st)&&chapterCheckpoints){var snap=BCTutorialSandbox.checkpoint();if(snap)chapterCheckpoints.remember(i,snap);}
      if(activeChapter&&st.task==='rename')taskBase=S.t[0]?.name;
      if(activeChapter&&st.task==='battleEnd')taskBase=!!S.tm?.run;
      if(activeChapter&&st.task==='recApply')taskBase=BCRecruitment.count(S);
      if(activeChapter&&st.task==='advPath')taskBase={heroes:S.h.filter(u=>u.model).length,troops:S.t.filter(u=>u.model).length};
      if(!activeChapter&&i===16){
        promClicked=false;
        promBase=(typeof S!=='undefined'&&S)?{h:(S.h||[]).length,t:(S.t||[]).length}:null;
        capturePromAnchor();
      }
      if(st.autoTab){
        if(activeChapter){var target={panoramica:'sum',truppe:'t',eroi:'h',battaglia:'bat',storico:'hist'}[st.autoTab];if(target&&tab!==target){tab=target;render();}}
        else{var tb=tabBtn(st.autoTab);if(tb&&!tb.classList.contains('on')){guardBypass=true;try{tb.click()}catch(e){}finally{guardBypass=false;}}}
      }
      if(activeChapter&&st.dialogStep){syncChapterDialog();return;}
      if(st.mode==='modal'){ renderModal(); }
      else if(st.mode==='spot'){
        if(st.advance==='action' && i===1){ bcStart=(typeof S!=='undefined'&&S)?S.bc:null; }
        if(i===IX.start){ timerPrev=timerText(); timerChanges=0; }
        if(i===IX.endconf){ confirmSince=Date.now(); }
        if(i===IX.mvp){ mvpSince=Date.now(); }
        if(st.delay){
          delayPending=true;
          setTimeout(function(){
            if(!window.__tutOpen||window.__tutStep!==i||stepToken!==tok)return;
            delayPending=false;
            showSpot(i);
          }, st.delay);
        }
        else { showSpot(i); }
      }
    }
    function nextStep(){
      var i=window.__tutStep;
      if(i<STEPS.length-1){ enterStep(i+1); } else {
        if(activeChapter&&!BCTutorialProgress.complete(activeChapter))toast('Progressi didattici non salvati.');
        if(fullCourse){
          var index=BCTutorialChapters.findIndex(c=>c.id===activeChapter);
          if(index>=0&&index<BCTutorialChapters.length-1){continueCourse(BCTutorialChapters[index+1].id);return;}
        }
        closeTut();
      }
    }
  function startTick(){

    if(tickTimer)return;

    tickTimer=setInterval(function(){

        if(!window.__tutOpen){
            stopTick();
            return;
        }

        if(document.hidden)return;

        tutTick();
        layoutSpot();

    },300);
}

document.addEventListener('visibilitychange',function(){

    if(document.hidden)return;

    if(window.__tutOpen){

        tutTick();
        layoutSpot();

    }else{

        keepButtons();
    }
});
    function stopTick(){ if(tickTimer){clearInterval(tickTimer);tickTimer=null;} }
    function openTut(){
      if(window.__tutOpen)return;
      if(window.BCTutorialMenu){BCTutorialMenu.open(startTut);return;}
      startTut('full');
    }
    function continueCourse(chapter){
      activeChapter=chapter;window.__tutChapter=chapter;STEPS=BCTutorialFullLesson(chapter);chapterCheckpoints.reset();
      if(chapter==='advancement'){
        [S.h[0],S.t[0]].forEach(u=>{if(BCAdvancement.pending(u)===0)BCAdvancement.addXP(u,5-(Number(u.xp)||0)%5)});
      }
      if(chapter==='recruitment'&&S.infl<5)S.infl=5;
      tab='sum';render();scrollTo(0,0);enterStep(0);
    }
    function startTut(chapter){
      if(window.__tutOpen)return;
      var isFull=chapter==='full';if(isFull)chapter='company';
      var lesson=window.BCTutorialLessons?.[chapter];
      if(chapter!=='full'&&(!Array.isArray(lesson)||!BCTutorialChapters.some(c=>c.id===chapter&&c.ready)))return;
      if(!window.BCTutorialSandbox||!BCTutorialSandbox.enter(lesson?BCTutorialFixtures.create(chapter):null)){toast('Impossibile avviare il tutorial: verifica il salvataggio.');return;}
      chapterCheckpoints=BCTutorialCheckpointFactory();initialDialogs=new Set(document.querySelectorAll('.mdl'));
      fullCourse=isFull;window.__tutFull=isFull;activeChapter=chapter;STEPS=isFull?BCTutorialFullLesson(chapter):lesson;window.__tutChapter=activeChapter;
      window.__tutOpen=true; window.__tutDone1=false; window.__tutDone9=false; window.__tutDone16=false; window.__tutDone17=false;
      delayPending=false;
      unliftMenu(); clearRaised();
      document.body.classList.add('tut4-open');
      render();
      scrollTo(0,0);
      enterStep(0);
      startTick();
    }
    function closeTut(){
      window.__tutStep=-1;
      guardBypass=true;
      if(activeChapter)dismissDemoDialogs();
      chapterCheckpoints?.reset();chapterCheckpoints=null;initialDialogs=null;
      chapterDialogOpen=false;fullCourse=false;window.__tutFull=false;activeChapter=null;window.__tutChapter=null;STEPS=legacySteps;taskBase=null;
      stepToken++;
      guardBypass=false;taskArmed=false;
      window.__tutOpen=false; window.__tutDone1=false; window.__tutDone9=false; window.__tutDone16=false; window.__tutDone17=false;
      promClicked=false; viewClicked=false; spotTgts=null; promKey=null; promIdx=-1; expTries=0; expSince=0; spotOff=false;
      startClicked=false; endClicked=false; endConfirmed=false; mvpSince=0; timerPrev=null; timerChanges=0; visUntil=0; delayPending=false;
      stopTick();
      ['advOpp','injIn'].forEach(function(id){ var el=document.getElementById(id); if(el)el.readOnly=false; });
      document.body.classList.remove('tut4-open');
      removeSpot(); removeModal(); clearMenuDecor();
      clearRaised(); unliftMenu();
      if(window.BCTutorialSandbox?.active){BCTutorialSandbox.exit();render();scrollTo(0,0);}
      keepButtons();
    }

    // Window capture runs before application document listeners, including capture listeners.
    function tutorialEventAllowed(e){
      if(!window.__tutOpen||guardBypass)return true;
      if(e.type==='keydown'&&e.key==='Escape')return true;
      var st=STEPS[window.__tutStep];
      var dialogs=Array.from(document.querySelectorAll('.mdl')).filter(el=>visible(el)&&!el.closest('.tut-out'));
      var dialog=dialogs.at(-1)||null;
      // Preserve the legacy read-only dialog explanation steps; their Next button stays usable.
      return BCTutorialGuard.allowed({open:true,step:st,armed:taskArmed,dialog:dialog,legacy:!activeChapter,legacyAllowed:allowedTarget,eventType:e.type,factionPick:e.bcTutorialFactionPick===true},e.target);
    }
    ['pointerdown','mousedown','touchstart','click','dblclick','beforeinput','input','change','keydown','paste','drop','submit','contextmenu','focusin'].forEach(function(type){
      window.addEventListener(type,function(e){
        if(tutorialEventAllowed(e)){
          var st=STEPS[window.__tutStep];
          if(activeChapter&&st?.task&&['pointerdown','mousedown','touchstart','focusin','click','keydown'].includes(type)&&e.target.closest?.(st.sel)&&!e.target.closest('.tut-scene,.tut-ov')&&(!e.target.closest('.mdl')||st.dialogStep)){
            popHidden=true;
            if(spotEls?.scene){spotEls.scene.style.pointerEvents='none';fadeOutRemove(spotEls.scene,OUT_MS);spotEls.scene=null;spotEls.balloon=null;spotEls.mascot=null;}
          }
          return;
        }
        if(e.cancelable)e.preventDefault();
        e.stopImmediatePropagation();
        if(type==='focusin'&&e.target.blur)e.target.blur();
      },{capture:true,passive:false});
    });
    var chapterDialogOpen=false;
    function syncChapterDialog(){
      if(!activeChapter)return false;
      var dialogs=Array.from(document.querySelectorAll('.mdl')).filter(el=>visible(el)&&!el.closest('.tut-out'));
      if(dialogs.length){
        if(!chapterDialogOpen){chapterDialogOpen=true;removeSpot();removeModal();}
        dialogs.forEach(raiseOverlay);
        var st=STEPS[window.__tutStep],top=dialogs.at(-1);
        if(st?.dialogExplanation){
          top.querySelector('.tut-dialog-nav')?.remove();
          // Keep the real picker open but place the read-only mascot overlay above it.
          if(!document.getElementById('tutOverlay'))renderModal();
        }else if(st?.dialogStep&&top.id!=='bcDiceModal'){
          var box=top.querySelector('.mb'),target=box?.querySelector(st.sel);if(!target&&st.sel){target=Array.from(document.querySelectorAll(st.sel)).find(el=>top.contains(el));}
          if(target){
            if(popHidden){addTutorialNavigation(top,true);return true;}
            target.classList.add('bc-tut-dialog-target');
            // A hidden scene leaves its spotlight and targets intact. Rebuild if the scene itself is gone.
            if(!spotEls?.scene?.isConnected||!spotEls.tgts?.includes(target)){
              target.scrollIntoView({block:'nearest',behavior:'instant'});
              // Standard external mascot scene; keep the real modal above the dimming canvas.
              positionSpot([target],st,true);
              if(spotEls?.cv)spotEls.cv.style.zIndex=String(Z_SPOT);
              if(spotEls?.scene)spotEls.scene.style.zIndex=String(Z_MODAL);
            }
            // Remove fallback navigation only after a real scene exists. Otherwise leave it stable.
            if(spotEls?.scene?.isConnected)top.querySelector('.tut-dialog-nav')?.remove();
          }
        }else if(st?.dialogStep&&top.id==='bcDiceModal'&&spotEls){removeSpot();}
        if(!st?.dialogExplanation&&(!st?.dialogStep||top.id==='bcDiceModal'||!spotEls?.scene?.isConnected))addTutorialNavigation(top,!!st?.dialogStep&&top.id!=='bcDiceModal');
        return true;
      }
      if(chapterDialogOpen){chapterDialogOpen=false;clearRaised();spotTgts=null;spotOff=false;document.querySelectorAll('.tut-dialog-nav').forEach(el=>el.remove());}
      return false;
    }
    function tutTick(){
      if(!window.__tutOpen)return;
      var i=window.__tutStep, st=STEPS[i];
      if(activeChapter&&syncChapterDialog()&&!st?.dialogStep&&!['battleStart','troopInjury','troopCare','heroInjury','advTroopOpen','advHeroOpen','recOpen'].includes(st?.task))return;
      if(st&&st.mode==='spot'&&spotEls&&(st.scroll||st.half)&&visUntil&&Date.now()<visUntil){
        var tv=resolveTgts(st);
        if(tv.length&&ensureVisible(tv,st,false))layoutSpot();
      }
      if(activeChapter){
        if(!st)return;
        if(st.task){
          var done=st.task==='faction'?!!S.bc&&S.t.some(u=>u.model)&&!document.querySelector('.mdl'):
            st.task==='command'?S.h.some(u=>u.rank==='Leader')&&S.h.filter(u=>u.rank==='Sargente'||u.rank==='Sergeant').length>=2&&!document.querySelector('.mdl'):
            st.task==='rename'?!!S.t[0]?.name&&S.t[0].name!==taskBase:
            st.task==='battleStart'?!!document.querySelector('#advOpp'):
            st.task==='battleRating'?!!document.querySelector('#advMdl [data-a="o:rr"]'):
            st.task==='battleAdvantage'?!!document.querySelector('#bcScenarioSelect'):
            st.task==='battleDice'?!!document.querySelector('#advMdl[data-tutorial-dice-ready="1"]')&&!document.querySelector('#bcDiceModal'):
            st.task==='battleConfirm'?!!S.tm?.run&&!!S.adv?.scenarioChosen&&!!S.adv.scenario:
            st.task==='compact'?!!S.bvc:st.task==='expanded'?!S.bvc:
            st.task==='might'?Number.isFinite(S.h[0]?.bt?.[0])&&S.h[0].bt[0]<S.h[0].mfw[0]:
            st.task==='xpOpen'?!!document.querySelector('details[data-k="bx.h.0"][open]'):
            st.task==='mvp'?!!S.h[0]?.bx?.[3]:
            st.task==='scoreOpen'?!!document.querySelector('details.bc-scenario-guide[open]'):
            st.task==='scoreSelect'?Object.values(S.adv?.scenarioPoints||{}).some(row=>row.some(v=>Number(v)>0)):
            st.task==='scoreApply'?!!S.sc?.some(v=>v>0):
            st.task==='troopInjury'||st.task==='heroInjury'?!!document.querySelector('#injIn'):
            st.task==='troopInjuryRoll'?!!S.t[0]?.injSkip&&!S.t[0]?.inj:
            st.task==='heroInjuryRoll'?!!S.h[1]?.hi?.leg&&!S.h[1]?.inj:
            ['troopInjuryNotice','troopCareNotice','heroInjuryNotice'].includes(st.task)?!document.querySelector('#injMdl'):
            st.task==='troopCare'?!!document.querySelector('#injMdl [data-a="heal"]'):
            st.task==='troopCareApply'?!!S.t[0]&&!S.t[0].injSkip&&!S.t[0].miss:
            st.task==='advTroopOpen'?!!document.querySelector('#bcTroopRoll'):
            st.task==='advTroopRoll'?!!document.querySelector('#bcTroopModal [data-troop-advance="hero"]'):
            st.task==='advPromote'?!!document.querySelector('#bcHeroPath'):
            st.task==='advPath'?!!taskBase&&S.h.filter(u=>u.model).length===taskBase.heroes+1&&S.t.filter(u=>u.model).length===taskBase.troops-1&&!document.querySelector('#bcPathModal'):
            st.task==='advHeroOpen'?!!document.querySelector('#bcHeroRoll0'):
            st.task==='advHeroRoll'?!!document.querySelector('#bcHeroAdvanceModal .bc-hero-options'):
            st.task==='advHeroApply'?BCAdvancement.pending(S.h[0])===0&&!document.querySelector('#bcHeroAdvanceModal'):
            st.task==='recOpen'?!!document.querySelector('#bcRecruitRoll'):
            st.task==='recRoll'?S.recruitment?.phase==='main'&&!!document.querySelector('#bcRecruitPreview'):
            st.task==='recBoost'?document.querySelector('#bcRecruitModal [data-a="result-6"]')?.getAttribute('aria-pressed')==='true':
            st.task==='recSpecial'?S.recruitment?.phase==='special-wait'&&!!document.querySelector('#bcRecruitRoll'):
            st.task==='recSpecialRoll'?S.recruitment?.phase==='special'&&!!document.querySelector('#bcRecruitPreview'):
            st.task==='recPick'?document.querySelector('#bcRecruitModal [data-a="pick-0-0"]')?.getAttribute('aria-pressed')==='true':
            st.task==='recApply'?Number.isInteger(taskBase)&&BCRecruitment.count(S)>taskBase&&!S.recruitment&&!document.querySelector('#bcRecruitModal'):
            st.task==='recNotice'?!document.querySelector('.mdl'):
            st.task==='histOpen'?tab==='hist'&&!!document.querySelector('.bc-history-stats'):
            st.task==='histDetails'?!!document.querySelector('.bc-history-entry:first-child details[open]'):
            st.task==='histNext'?!!document.querySelector('#bcHistoryBattles [data-history-page="battle:-1"]:not([disabled])'):
            st.task==='histFilter'?document.querySelector('#bcHistoryFilter')?.value==='w':
            st.task==='fullTroopOut'?cur(S.t[0],'t',3)===0:
            st.task==='fullHeroOut'?cur(S.h[1],'h',3)===0:
            st.task==='battleEnd'?!!taskBase&&!S.tm?.run&&!S.adv:false;
          if(taskArmed&&done){nextStep();return;}
        }
        if(!st.dialogStep&&st.mode==='spot'&&!spotEls&&!spotOff&&!delayPending&&!document.getElementById('tutOverlay'))showSpot(i);
        return;
      }
      if(i===1 && !window.__tutDone1 && st.advance==='action'){
        var currentCompany=(typeof S!=='undefined'&&S)?S.bc:null;
        if(currentCompany && currentCompany!==bcStart){ window.__tutDone1=true; enterStep(2); return; }
      }
      if(i===9 && !window.__tutDone9){
        if(truppaAperta()){ window.__tutDone9=true; enterStep(10); return; }
      }
      if(i===16 && !window.__tutDone16){
        var done=false;
        if(typeof S!=='undefined'&&S&&promBase){
          var h=(S.h||[]).length, tt=(S.t||[]).length;
          if(h>promBase.h || tt<promBase.t) done=true;
        }
        if(done){ window.__tutDone16=true; promClicked=false; enterStep(17); return; }
      }
      if(i===17 && !window.__tutDone17){
        if(eroiOpen()){ window.__tutDone17=true; enterStep(18); return; }
      }
      if(i===23){
        if(tabOn('battaglia')){ enterStep(24); return; }
      }
      if(i===IX.start){
        if(document.getElementById('advMdl')){ enterStep(IX.adv1); return; }
        if(startClicked || pausePresent()){ enterStep(IX.views1); return; }
        var tn=timerText();
        if(tn && timerPrev!==null && tn!==timerPrev){ timerChanges++; timerPrev=tn; }
        else if(tn && timerPrev===null){ timerPrev=tn; }
        if(timerChanges>=2){ enterStep(IX.views1); return; }
      }
      if(i===IX.views2 && viewClicked){
        if(findBattleCard()){ enterStep(IX.bcard1); return; }
      }
      if(i===IX.exp1 && expSince){
        if(expOpen()){ enterStep(IX.mvp); return; }
        var el=Date.now()-expSince;
        if(expTries<4 && el>expTries*260){ expTries++; tryOpenExp(); }
        if(expOpen()){ enterStep(IX.mvp); return; }
        if(el>2600){ enterStep(IX.mvp); return; }
      }
      if(i===IX.mvp){
        if(mvpChecked() || anyExpChecked()){ enterStep(IX.wound1); return; }
      }
      if(i===IX.endbtn){
        if(findConfirmDialog()){ enterStep(IX.endconf); return; }
        if(endClicked && (Date.now()-endSince)>700){ enterStep(IX.endconf); return; }
      }
      if(i===IX.endconf){
        if(endConfirmed){ enterStep(IX.expassign); return; }
        if(!spotEls && findConfirmDialog()){ showSpot(IX.endconf); }
        if(confirmSince && (Date.now()-confirmSince)>6000 && !findConfirmDialog()){ enterStep(IX.endbtn); return; }
      }
      if(typeof S!=='undefined'&&S){
        if(i===IX.adv2 && document.querySelector('#advMdl .advo')){ enterStep(IX.adv3); return; }
        if(i===IX.adv3 && S.tm && S.tm.run){ enterStep(IX.views1); return; }
        if(i===IX.wound1){
          var ti=firstTroopIdx();
          if(ti>=0){
            var wu=S.t[ti], wm=0; try{ wm=+troop(wu).p[6]||0; }catch(e){}
            if(wu.bt && wu.bt[3]!=null && wm>0 && wu.bt[3]<wm){ wu.bt[3]=0; try{ save(); }catch(e){} enterStep(IX.wound2); try{ render(); }catch(e){} return; }
          }
        }
        if(i===IX.cross && document.getElementById('injMdl')){ enterStep(IX.inj1); return; }
        if(i===IX.inj3 && document.getElementById('injMdl') && !document.getElementById('injIn')){ enterStep(IX.injend); return; }
        if(i===IX.injend && !document.getElementById('injMdl')){ nextStep(); return; }
      }
      var roLk=curLock(), ro=(roLk==='advview'||roLk==='injview');
      ['advOpp','injIn'].forEach(function(id){ var el=document.getElementById(id); if(el){ el.readOnly=!!ro; if(ro&&document.activeElement===el)el.blur(); } });
      if(st && st.mode==='spot' && !spotEls && !spotOff && !delayPending && !st.delay && !document.getElementById('tutOverlay')){
        showSpot(i);
      }
    }

    if(!window.__tut4v43clk){ window.__tut4v43clk=1;
      document.addEventListener('click',function(e){
        menuCheckSoon();
        setTimeout(menuCheckSoon,60);
        if(!window.__tutOpen)return;
        var b=e.target.closest?e.target.closest('.tut-b'):null;
        if(b&&!b.closest('.tut-out')){ completeType(b); }
        var st=STEPS[window.__tutStep];
        if(activeChapter)return;
        if(!st||st.mode!=='spot'||st.advance!=='action')return;
        var t=e.target; var lk=st.lock;
        if(t&&t.closest&&t.closest('.tut-out'))return;
        if(lk==='start'){
          var sb=findStartBtn();
          var hit=(sb&&(t===sb||sb.contains(t)));
          if(!hit){
            var rc=t&&t.closest?t.closest('button,a,summary,input,[role="button"],[data-act],.btn,[class*="btn"]'):null;
            if(rc){
              var tc1=findTimerCard();
              var sc=startScore(rc,tc1);
              if(sc>=100)hit=true;
              else if(sc>0&&tc1&&tc1.contains(rc))hit=true;
            }
          }
          if(hit){ startClicked=true; spotOff=true; removeSpot(); }
          return;
        }
        if(lk==='mvp'){
          if(mvpHit(t)){
            setTimeout(function(){ if(window.__tutOpen&&window.__tutStep===IX.mvp&&(mvpChecked()||anyExpChecked()))enterStep(IX.wound1); },70);
          }
          return;
        }
        if(lk==='end'){
          var eb=findEndBtn();
          if(eb&&(t===eb||eb.contains(t))){ endClicked=true; endSince=Date.now(); spotOff=true; removeSpot(); }
          return;
        }
        if(lk==='endconfirm'){
          var cd=findConfirmDialog();
          if(!cd)return;
          if(!(t===cd||cd.contains(t)))return;
          var rb=t.closest?t.closest('button,.btn,[role="button"]'):null;
          if(!rb)return;
          var tx=btnText(rb);
          if(CANCEL_RE.test(tx)){ enterStep(IX.endbtn); return; }
          if(CONF_RE.test(tx)){ endConfirmed=true; spotOff=true; removeSpot(); }
          return;
        }
        if(lk==='promuovi'){
          var pb=findPromAction();
          var hitPb=(pb&&(t===pb||pb.contains(t)));
          if(!hitPb){ var rb2=t&&t.closest?t.closest('button,.btn,[role="button"]'):null;
            if(rb2&&PROM_RE.test(btnText(rb2)))hitPb=true; }
          if(hitPb)promClicked=true;
          return;
        }
        if(lk==='classica'){ var cv=findViews()[0]; if(cv&&(t===cv||cv.contains(t))){ viewClicked=true; spotOff=true; removeSpot(); } return; }
        if(lk==='exp'){
          if(expBusy)return;
          var h=expHeader();
          var d=expDetails();
          var hitE=(h&&(t===h||h.contains(t)||(t.contains&&t.contains(h))));
          if(!hitE&&d){ var sm=d.querySelector('summary'); if(sm&&(t===sm||sm.contains(t)))hitE=true; }
          if(hitE){
            e.stopPropagation(); e.preventDefault();
            expSince=Date.now(); expTries=1;
            tryOpenExp();
            if(expOpen()){ enterStep(IX.mvp); }
          }
          return;
        }
        if(!spotEls)return;
        var tgtEl=st.sel?document.querySelector(st.sel):null;
        if(tgtEl&&t&&(t===tgtEl||tgtEl.contains(t))){
          if(lk==='truppe'||lk==='eroi'){
            popHidden=true;
            if(spotEls.scene){ fadeOutRemove(spotEls.scene,OUT_MS); spotEls.scene=null; spotEls.balloon=null; spotEls.mascot=null; }
          }
          else{ spotOff=true; removeSpot(); }
        }
      },true);
    }

    if(!window.__tut4v43blk){ window.__tut4v43blk=1;
      document.addEventListener('click',function(e){
        if(!window.__tutOpen)return;
        if(activeChapter)return; // common window guard handles new lessons
        if(!isLock())return;
        if(promClicked)return;
        if(expBusy)return;
        if(curLock()==='classica'&&viewClicked)return;
        if(curLock()==='start'&&startClicked)return;
        if(curLock()==='end'&&endClicked)return;
        if(curLock()==='endconfirm'&&endConfirmed)return;
        if(allowedTarget(e.target))return;
        e.stopPropagation(); e.preventDefault();
      },true);
    }

    if(!window.__tut4v43mo){ window.__tut4v43mo=1;
      var mo=new MutationObserver(function(muts){
        var sawAdd=false;
        for(var i=0;i<muts.length;i++){
          var a=muts[i].addedNodes, r=muts[i].removedNodes, j;
          for(j=0;j<r.length;j++){
            if(r[j].id==='gcmenu'){ clearMenuDecor(); }
            if(r[j].nodeType===1)sawAdd=true;
          }
          for(j=0;j<a.length;j++){
            var n=a[j];
            if(n.nodeType!==1)continue;
            sawAdd=true;
            if(n.classList&&n.classList.contains('tut-out'))continue;
            if(n.id==='gcmenu'){ if(isLock()&&(curLock()==='truppe'||curLock()==='eroi'))decorateMenu(); continue; }
            if(!isLock())continue;
            var d=dialogAncestor(n);
            if(d){ raiseOverlay(d); continue; }
            var ov=topOverlay(n);
            if(ov&&isDialogNode(ov))raiseOverlay(ov);
          }
        }
        if(sawAdd&&activeChapter&&window.__tutOpen)syncChapterDialog();
        if(sawAdd&&!window.__tutOpen)menuCheckSoon();
      });
      mo.observe(document.body,{childList:true,subtree:true});
    }

    document.addEventListener('keydown',function(e){
      if(e.key==='Escape'){
        if(window.__tutOpen)closeTut();
        else setTimeout(menuCheckSoon,30);
      }
    });

    var _r=window.render;
    window.render=function(){ var x=_r.apply(this,arguments); keepButtons(); bumpVis(900); tutTick(); layoutSpot(); return x; };

    keepButtons();
    /* Adaptive tutorial maintenance */

if(!keepTimer){

    keepTimer=setInterval(function(){

        if(document.hidden||window.__tutOpen)return;

        keepButtons();

    },2000);
}

if(!menuTimer){

    menuTimer=setInterval(function(){

        if(document.hidden||window.__tutOpen)return;

        try{
            menuCheck();
        }catch(e){}

    },1000);
}
    setTimeout(keepButtons,300);
    setTimeout(keepButtons,1200);

    })();
    }catch(e){console.error('[TUTORIAL]',e)}

            /* BC_DELETE_GUARD_AUDIO */
