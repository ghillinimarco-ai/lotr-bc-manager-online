    /* ----- [CUSTOM-05] AUDIO-GATE v3 (menu audio non bloccante, no loop observer) ----- */
    try{
    (function(){
    if(window.__bcAudioGate){return;} window.__bcAudioGate=1;
    var LS_CHOICE='bc.online.audio.choice', LS_MUTE='bc.online.audio.muted', LS_VOL='bc.online.audio.vol';
    var Z_GATE=2147483640;
    var GOLD_A='#f2d488', GOLD_B='#d9a31e', TRACK='rgba(127,127,127,.30)';
    var ctxs=[], unlocked=false, block=null, mo=null, injecting=false, scheduled=false, menuTimer=null;
    var errCount=0, injectOff=false;

    function lsGet(k){ try{ return window.localStorage.getItem(k); }catch(e){ return null; } }
    function lsSet(k,v){ try{ if(window.localStorage.getItem(k)===String(v))return; }catch(e){} try{ window.localStorage.setItem(k,v); }catch(e){} }
    function media(){ return document.querySelectorAll('audio:not([data-bc-ignore]),video:not([data-bc-ignore])'); }
    function isMuted(){ return lsGet(LS_MUTE)==='1'; }
    function vol(){ var v=parseFloat(lsGet(LS_VOL)); if(isNaN(v))v=0.75; return Math.max(0,Math.min(1,v)); }
    function effVol(){ return isMuted()?0:vol(); }
    function txt(el){ return String(el.textContent||el.value||'').replace(/\s+/g,' ').trim().toLowerCase(); }

    function pauseMO(){ if(mo){ try{ mo.disconnect(); }catch(e){} } }
    function resumeMO(){ if(mo&&document.body){ try{ mo.observe(document.body,{childList:true,subtree:true}); }catch(e){} } }
    function quiet(fn){
      var was=injecting;
      injecting=true; pauseMO();
      try{ fn(); }catch(e){}
      injecting=was; resumeMO();
    }
    function schedule(){
      if(scheduled||injecting)return;
      scheduled=true;
      setTimeout(function(){
        scheduled=false;
        try{ syncMedia(); }catch(e){}
        try{ ensureMenu(); }catch(e){
          errCount++;
          if(errCount>=3){ injectOff=true; }
        }
      },60);
    }

    var ORIG_CONNECT=(window.AudioNode&&AudioNode.prototype&&AudioNode.prototype.connect)?AudioNode.prototype.connect:null;
    function masterFor(ctx){
      if(!ctx)return null;
      if(ctx.__bcMaster)return ctx.__bcMaster;
      if(ctx.__bcMasterBusy)return null;
      ctx.__bcMasterBusy=1;
      var g=null;
      try{
        g=ctx.createGain();
        g.__bcIsMaster=1;
        ctx.__bcMaster=g;
        g.gain.value=effVol();
        if(ORIG_CONNECT)ORIG_CONNECT.call(g,ctx.destination);
      }catch(e){ g=null; try{ ctx.__bcMaster=null; }catch(e2){} }
      try{ ctx.__bcMasterBusy=0; }catch(e){}
      if(ctxs.indexOf(ctx)<0)ctxs.push(ctx);
      return g;
    }
    if(ORIG_CONNECT&&!ORIG_CONNECT.__bcWrapped&&!window.__bcConnectWrapped){
      try{
        var wrapped=function(dest){
          try{
            if(dest&&dest.context&&dest===dest.context.destination&&!dest.__bcIsMaster){
              var m=masterFor(dest.context);
              if(m){ ORIG_CONNECT.call(this,m); return dest; }
            }
          }catch(e){}
          return ORIG_CONNECT.apply(this,arguments);
        };
        wrapped.__bcWrapped=1;
        AudioNode.prototype.connect=wrapped;
        window.__bcConnectWrapped=1;
      }catch(e){}
    }
    var AC=window.AudioContext||window.webkitAudioContext;
    if(AC&&!window.__bcACWrapped){
      try{
        var Wrapped=function(){
          var c=new AC();
          if(ctxs.indexOf(c)<0)ctxs.push(c);
          if(isMuted()){ try{ c.suspend(); }catch(e){} }
          return c;
        };
        Wrapped.prototype=AC.prototype;
        window.__bcACWrapped=1;
        if(window.AudioContext)window.AudioContext=Wrapped;
        if(window.webkitAudioContext)window.webkitAudioContext=Wrapped;
      }catch(e){}
    }

    function syncMedia(){
      var m=isMuted()||!unlocked, v=effVol(), els=media(), i;
      for(i=0;i<els.length;i++){
        try{ if(els[i].muted!==m)els[i].muted=m; }catch(e){}
        try{ if(els[i].volume!==v)els[i].volume=v; }catch(e){}
      }
    }
    function applyAudio(){
      var v=effVol(), m=isMuted(), i;
      syncMedia();
      for(i=0;i<ctxs.length;i++){
        var c=ctxs[i];
        try{ if(c.__bcMaster&&c.__bcMaster.gain.value!==v)c.__bcMaster.gain.value=v; }catch(e){}
        try{ if(m){ if(c.state==='running')c.suspend(); } else if(unlocked&&c.state==='suspended'){ c.resume(); } }catch(e){}
      }
      paintMenu();
      try{ document.dispatchEvent(new CustomEvent('bc:audio-state',{detail:{muted:m,volume:vol()}})); }catch(e){}
    }
    function prime(){
      unlocked=true;
      if(AC){
        try{
          var c=new AC();
          if(ctxs.indexOf(c)<0)ctxs.push(c);
          c.resume();
          var b=c.createBuffer(1,1,22050), s=c.createBufferSource();
          s.buffer=b; s.connect(c.destination); s.start(0);
        }catch(e){}
      }
      var els=media();
      for(var i=0;i<els.length;i++){
        (function(el){
          try{
            el.muted=true;
            var p=el.play();
            if(p&&p.then){ p.then(function(){ try{ el.pause(); el.currentTime=0; }catch(e){} }).catch(function(){}); }
            else { el.pause(); }
          }catch(e){}
        })(els[i]);
      }
      try{ document.dispatchEvent(new CustomEvent('bc:audio-ready',{detail:{enabled:!isMuted()}})); }catch(e){}
    }
    function setVol(v){
      v=Math.max(0,Math.min(1,v));
      lsSet(LS_VOL,String(v));
      if(v>0&&isMuted())lsSet(LS_MUTE,'0');
      if(v===0)lsSet(LS_MUTE,'1');
      if(!unlocked&&v>0)prime();
      applyAudio();
    }
    function setMuted(m){
      lsSet(LS_MUTE,m?'1':'0');
      if(!m&&!unlocked)prime();
      applyAudio();
    }

    function menuBox(){
      // The audio setting belongs to the explicit settings group, not the army actions.
      var side=document.getElementById('bcSideMenu');
      if(side)return side.querySelector('#bcSideSettings > .bc-side-actions');
      var bs=document.querySelectorAll('button,a,summary,[role="button"],.btn,[data-act]');
      for(var i=0;i<bs.length;i++){
        var el=bs[i];
        if(el.closest&&el.closest('#bcAudioMenu'))continue;
        var t=txt(el);
        if(t.indexOf('duplica armata')>=0||t.indexOf('elimina armata')>=0){
          var box=el.parentElement;
          if(box&&box!==document.body&&box!==document.documentElement)return box;
        }
      }
      return document.querySelector('.mn .pop')||document.querySelector('.pop')||null;
    }
    /* BC_AUDIO_FULLWIDTH - allunga lo slider a tutta la larghezza del menu */
    function fitWidth(){
      if(window.__bcMenuLock)return;
      if(!block||!document.contains(block))return;
      var box=block.parentElement;
      if(!box)return;
      quiet(function(){
        block.style.setProperty('width','100%','important');
        block.style.setProperty('max-width','none','important');
        block.style.setProperty('min-width','0','important');
        block.style.setProperty('align-self','stretch','important');
        block.style.setProperty('flex','0 0 auto','important');
        block.style.setProperty('box-sizing','border-box','important');
        var tg=block.querySelector('#bcAudioToggle');
        var vl=block.querySelector('#bcAudioVolLabel');
        var sl=block.querySelector('#bcAudioVol');
        if(tg){ tg.style.setProperty('width','100%','important'); tg.style.setProperty('box-sizing','border-box','important'); }
        if(vl){ vl.style.setProperty('width','100%','important'); vl.style.setProperty('box-sizing','border-box','important'); }
        if(!sl)return;
        if(box.closest('#bcSideSettings')){sl.style.setProperty('width','100%','important');return;}
        var inner=0;
        try{
          var bcs=getComputedStyle(block);
          var bp=(parseFloat(bcs.paddingLeft)||0)+(parseFloat(bcs.paddingRight)||0);
          inner=block.clientWidth-bp;
        }catch(e){ inner=0; }
        if(!inner||inner<60){
          try{
            var pcs=getComputedStyle(box);
            var pp=(parseFloat(pcs.paddingLeft)||0)+(parseFloat(pcs.paddingRight)||0);
            inner=box.clientWidth-pp-16;
          }catch(e){ inner=0; }
        }
        if(!inner||inner<60)return;
        sl.style.setProperty('width',Math.round(inner)+'px','important');
        sl.style.setProperty('max-width','none','important');
        sl.style.setProperty('min-width','0','important');
        sl.style.setProperty('display','block','important');
        sl.style.setProperty('align-self','stretch','important');
        sl.style.setProperty('flex','0 0 auto','important');
        sl.style.setProperty('box-sizing','border-box','important');
      });
    }
    function paintMenu(){
      if(window.__bcMenuLock)return;
      if(!block||!document.contains(block)){ block=null; return; }
      var off=isMuted()||!unlocked;
      var pct=Math.round(vol()*100);
      var sig=(off?'1':'0')+'|'+pct;
      if(block.__bcSig===sig)return;
      block.__bcSig=sig;
      var tg=block.querySelector('#bcAudioToggle');
      var ico=block.querySelector('.bc-ico');
      var lab=block.querySelector('.bc-txt');
      var vl=block.querySelector('#bcAudioVolLabel');
      var sl=block.querySelector('#bcAudioVol');
      quiet(function(){
        if(ico){ var ic=off?'\ud83d\udd07':'\ud83d\udd0a'; if(ico.textContent!==ic)ico.textContent=ic; }
        if(lab){ var lt='Musica: '+(off?'disattivata':'attiva'); if(lab.textContent!==lt)lab.textContent=lt; }
        if(vl){ var vt='Volume musica \u00b7 '+pct+'%'; if(vl.textContent!==vt)vl.textContent=vt; }
        if(tg){
          tg.setAttribute('data-off',off?'1':'0');
          tg.setAttribute('aria-pressed',off?'false':'true');
          tg.title=off?'Musica disattivata - tocca per attivare':'Musica attiva - tocca per disattivare';
        }
        if(sl){
          if(document.activeElement!==sl&&sl.value!==String(pct))sl.value=String(pct);
          sl.style.setProperty('--p',String(pct));
          sl.setAttribute('aria-valuetext',pct+' per cento');
        }
      });
    }
    function buildBlock(){
      var d=document.createElement('div');
      d.id='bcAudioMenu';
      var tg=document.createElement('button');
      tg.type='button'; tg.id='bcAudioToggle';
      tg.setAttribute('aria-label','Attiva o disattiva la musica');
      var ico=document.createElement('span'); ico.className='bc-ico';
      var lab=document.createElement('span'); lab.className='bc-txt';
      tg.appendChild(ico); tg.appendChild(lab);
      var vl=document.createElement('span');
      vl.className='bc-audio-vol-label'; vl.id='bcAudioVolLabel';
      var sl=document.createElement('input');
      sl.type='range'; sl.id='bcAudioVol'; sl.min='0'; sl.max='100'; sl.step='1';
      sl.setAttribute('aria-label','Volume della musica');
      d.appendChild(tg); d.appendChild(vl); d.appendChild(sl);
      tg.addEventListener('click',function(e){
        e.preventDefault();
        if(!unlocked){ prime(); setMuted(false); }
        else { setMuted(!isMuted()); }
      });
      sl.addEventListener('input',function(){ setVol(parseFloat(sl.value)/100); });
      sl.addEventListener('change',function(){ setVol(parseFloat(sl.value)/100); });
      d.addEventListener('click',function(e){ e.stopPropagation(); });
      d.addEventListener('mousedown',function(e){ e.stopPropagation(); });
      d.addEventListener('pointerdown',function(e){ e.stopPropagation(); });
      d.addEventListener('touchstart',function(e){ e.stopPropagation(); },{passive:true});
      return d;
    }
    function ensureMenu(){
      if(window.__bcMenuLock)return;
      if(injectOff)return;
      var box=menuBox();
      if(!box){ block=null; return; }
      var ex=box.querySelector('#bcAudioMenu');
      if(ex){ block=ex; fitWidth(); paintMenu(); return; }
      var fresh=buildBlock();
      quiet(function(){
        var kids=box.children, anchor=null, lastArmy=null, i, t;
        for(i=0;i<kids.length;i++){
          if(kids[i].id==='bcAudioMenu')continue;
          t=txt(kids[i]);
          if(t.indexOf('stampa')>=0&&t.length<40){ anchor=kids[i]; break; }
          if(t.indexOf('duplica armata')>=0||t.indexOf('elimina armata')>=0)lastArmy=kids[i];
        }
        box.appendChild(fresh);
      });
      block=fresh; fitWidth();
      errCount=0;
      paintMenu();
    }

    function closeGate(choice){
      lsSet(LS_CHOICE,choice);
      var g=document.getElementById('bcAudioGate');
      if(!g){ schedule(); return; }
      g.classList.add('bc-out');
      setTimeout(function(){ quiet(function(){ try{ g.remove(); }catch(e){} }); schedule(); },440);
    }
    function buildGate(){
      if(!document.body)return;
      if(document.getElementById('bcAudioGate'))return;
      var g=document.createElement('div');
      g.id='bcAudioGate';
      g.setAttribute('role','dialog');
      g.setAttribute('aria-modal','true');
      g.innerHTML='<div class="bc-gate-card">'
        +'<div class="bc-gate-ring">\u2694</div>'
        +'<p class="bc-gate-eyebrow">Roster della Compagnia</p>'
        +'<h1 class="bc-gate-title">Battle Company Roster</h1>'
        +'<p class="bc-gate-lead">Tocca per attivare l\'audio e iniziare.</p>'
        +'<div class="bc-gate-actions">'
        +'<button type="button" class="bc-gate-btn bc-gate-primary" id="bcGateGo">\ud83d\udd0a Tocca per attivare l\'audio</button>'
        +'<button type="button" class="bc-gate-btn bc-gate-secondary" id="bcGateSkip">Salta \u25b8</button>'
        +'</div>'
        +'<p class="bc-gate-foot">Trovi interruttore e volume della musica in Personalizzazione e impostazioni, nel menu con i tre puntini.</p>'
        +'</div>';
      quiet(function(){ document.body.appendChild(g); });
      var go=g.querySelector('#bcGateGo'), sk=g.querySelector('#bcGateSkip');
      go.addEventListener('click',function(){ prime(); setMuted(false); closeGate('on'); });
      sk.addEventListener('click',function(){ setMuted(true); closeGate('skip'); });
      setTimeout(function(){ try{ go.focus(); }catch(e){} },80);
    }

    window.BCAudio={
      mute:function(){ setMuted(true); },
      unmute:function(){ setMuted(false); },
      toggle:function(){ if(!unlocked){ prime(); setMuted(false); } else { setMuted(!isMuted()); } },
      isMuted:function(){ return isMuted()||!unlocked; },
      setVolume:function(v){ setVol(v); },
      getVolume:function(){ return vol(); },
      unlock:function(){ prime(); applyAudio(); }
    };

    function boot(){
      var legacy=document.getElementById('bcAudioPill');
      if(legacy){ quiet(function(){ try{ legacy.remove(); }catch(e){} }); }
      if(lsGet(LS_VOL)===null)lsSet(LS_VOL,'0.75');
      var choice=lsGet(LS_CHOICE);
      if(choice==='on'){ prime(); applyAudio(); }
      else if(choice==='skip'){ applyAudio(); }
      else { buildGate(); }
    // Ignore only text-node replacements in the battle clock labels.
    function relevantMutation(records){
      if(!records||!records.length)return true;
      for(var i=0;i<records.length;i++){
        var r=records[i], t=r.target;
        if(r.type!=='childList'||!t||t.nodeType!==1||(t.id!=='tv'&&t.id!=='tlb'))return true;
        var lists=[r.addedNodes,r.removedNodes];
        for(var j=0;j<lists.length;j++){
          if(!lists[j])return true;
          for(var k=0;k<lists[j].length;k++)if(lists[j][k].nodeType!==3)return true;
        }
      }
      return false;
    }
      mo=new MutationObserver(function(records){ if(relevantMutation(records))schedule(); });
      resumeMO();
      schedule();
      if(!menuTimer){
        var idleMenuTicks=0;
        menuTimer=setInterval(function(){
          if(block&&document.contains(block)){
            idleMenuTicks=0;
            schedule();
          }else if(++idleMenuTicks>=3){
            idleMenuTicks=0;
            schedule();
          }else if(!scheduled&&!injecting){
            try{ syncMedia(); }catch(e){}
          }
        },700);
      }
      window.addEventListener('resize',function(){ try{ fitWidth(); }catch(e){} });
    }
    if(document.readyState==='loading'){ document.addEventListener('DOMContentLoaded',boot); }
    else { boot(); }
    })();
    }catch(e){console.error('[AUDIO-GATE]',e)}

                
    /* ----- [CUSTOM-07] DELETE-GUARD v2 (BC_DELETE_GUARD) ----- */
    try{
    (function(){
    if(window.__bcDeleteGuard2){return;} window.__bcDeleteGuard2=1;
    var TRIG=/elimina armata|conferma eliminazione|elimina quest|eliminazione armata|conferma elimin/;
    var locked=false, timers=[], tick=null, until=0;

    function txt(el){ return String((el&&el.textContent)||'').replace(/\s+/g,' ').trim().toLowerCase(); }
    function menuBox(){
      var bs=document.querySelectorAll('button,a,summary,[role="button"],.btn,[data-act]');
      for(var i=0;i<bs.length;i++){
        var el=bs[i];
        if(el.closest&&el.closest('#bcAudioMenu'))continue;
        var t=txt(el);
        if(t.length>70)continue;
        if(t.indexOf('duplica armata')>=0||t.indexOf('elimina armata')>=0||t.indexOf('conferma eliminazione')>=0||t.indexOf('stampa (pdf)')>=0||t.indexOf('esporta armata corrente')>=0){
          var box=el.parentElement;
          if(box&&box!==document.body&&box!==document.documentElement)return box;
        }
      }
      return document.querySelector('.mn .pop')||document.querySelector('.pop')||null;
    }
    function shown(n){
      if(!n||!document.contains(n))return false;
      try{
        var cs=getComputedStyle(n);
        if(cs.display==='none'||cs.visibility==='hidden')return false;
        var r=n.getBoundingClientRect();
        return r.width>8&&r.height>8;
      }catch(e){ return false; }
    }
    function clearTimers(){ for(var i=0;i<timers.length;i++){ try{ clearTimeout(timers[i]); }catch(e){} } timers=[]; }
    function later(fn,ms){ timers.push(setTimeout(fn,ms)); }

    function detachAudio(){
      var b=document.getElementById('bcAudioMenu');
      if(b&&b.parentNode){ try{ b.parentNode.removeChild(b); }catch(e){} }
    }
    function unlift(){
      try{ if(typeof window.__bcUnliftMenu==='function')window.__bcUnliftMenu(); }catch(e){}
      var ns=document.querySelectorAll('[data-tut-menu]');
      for(var i=0;i<ns.length;i++){
        var n=ns[i];
        try{
          var z=parseInt(n.style.zIndex,10);
          if(!isNaN(z)&&z>=99990)n.style.removeProperty('z-index');
          if(n.style.position==='relative')n.style.removeProperty('position');
          n.removeAttribute('data-tut-menu');
        }catch(e){}
      }
      var raised=document.querySelectorAll('[style*="2147483600"]');
      for(var j=0;j<raised.length;j++){
        try{ raised[j].style.removeProperty('z-index'); }catch(e){}
      }
      try{ document.body.classList.remove('tut-menu-open'); }catch(e){}
    }
    function engage(){
      clearTimers();
      locked=true;
      window.__bcMenuLock=true;
      window.__bcDialogOpen=false;
      until=Date.now()+12000;
      detachAudio();
      unlift();
      later(function(){ detachAudio(); unlift(); },60);
      later(function(){ detachAudio(); unlift(); },180);
      startWatch();
    }
    function release(){
      clearTimers();
      locked=false;
      if(tick!==null){ clearInterval(tick); tick=null; }
      window.__bcMenuLock=false;
      until=0;
    }

    document.addEventListener('click',function(e){
      var t=e.target;
      var ctl=(t&&t.closest)?t.closest('button,a,summary,[role="button"],.btn,[data-act],label'):null;
      if(!ctl)return;
      if(ctl.closest&&ctl.closest('#bcAudioMenu'))return;
      var s=txt(ctl);
      if(!s||s.length>70)return;
      if(!TRIG.test(s))return;
      engage();
    },true);

    document.addEventListener('keydown',function(e){
      if(e.key==='Escape'){ later(release,60); }
    });

    function startWatch(){
      if(tick===null){
        tick=setInterval(function(){
          if(!locked)return;
          var box=menuBox();
          if(!box||!shown(box)){ release(); return; }
          if(until&&Date.now()>until){ release(); return; }
          var t=txt(box);
          if(t.indexOf('conferma elimin')<0&&t.indexOf('elimina armata')>=0){ release(); }
        },200);
      }
    }
    function boot(){ if(!locked)window.__bcMenuLock=false; }
    if(document.readyState==='loading'){ document.addEventListener('DOMContentLoaded',boot); }
    else { boot(); }
    })();
    }catch(e){console.error('[DELETE-GUARD]',e)}

    /* ----- [CUSTOM-10] RESTORE v1 (BC_RESTORE) ----- */
    try{
    (function(){
    if(window.__bcRestore){return;} window.__bcRestore=1;
    var PROPS=['display','visibility','opacity','position','left','top','right','bottom','width','height','z-index','pointer-events','filter','transform','clip-path','mask-image','-webkit-mask-image','isolation','contain'];
    function imp(n,p){ try{ return n.style.getPropertyPriority(p)==='important'; }catch(e){ return false; } }
    function val(n,p){ try{ return n.style.getPropertyValue(p); }catch(e){ return ''; } }
    function del(n,p){ try{ n.style.removeProperty(p); }catch(e){} }
    function menuIsh(n){
      try{
        if(n.querySelector&&n.querySelector('input[type="file"]'))return true;
        var t=String(n.textContent||'').toLowerCase();
        return (t.indexOf('duplica armata')>=0||t.indexOf('carica sfondo')>=0||t.indexOf('galleria')>=0||t.indexOf('fotocamera')>=0);
      }catch(e){ return false; }
    }
    function run(){
      try{
        var b=document.getElementById('bgl');
        if(b&&b.style){
          for(var i=0;i<PROPS.length;i++){ if(imp(b,PROPS[i]))del(b,PROPS[i]); }
        }
        var roots=[document.body,document.documentElement];
        for(var r=0;r<roots.length;r++){
          var n=roots[r];
          if(!n||!n.style)continue;
          for(var k=0;k<PROPS.length;k++){
            var p=PROPS[k];
            if(imp(n,p))del(n,p);
          }
          var z=parseInt(val(n,'z-index'),10);
          if(!isNaN(z)&&z>=99990)del(n,'z-index');
          if(val(n,'position')==='relative'&&!imp(n,'position'))del(n,'position');
          try{ n.removeAttribute('data-tut-menu'); }catch(e){}
        }
        if(document.body){
          var kids=document.body.children;
          for(var j=0;j<kids.length;j++){
            var c=kids[j];
            if(!c.style||c.id==='bgl')continue;
            if(imp(c,'z-index')&&val(c,'z-index')==='1')del(c,'z-index');
            if(imp(c,'position')&&val(c,'position')==='relative')del(c,'position');
            if(menuIsh(c)){
              if(imp(c,'visibility')&&val(c,'visibility')==='hidden')del(c,'visibility');
              if(imp(c,'pointer-events')&&val(c,'pointer-events')==='none')del(c,'pointer-events');
              if(imp(c,'display')&&val(c,'display')==='block')del(c,'display');
              var inner=c.querySelectorAll('[style]');
              for(var q=0;q<inner.length;q++){
                var s=inner[q];
                if(imp(s,'visibility')&&val(s,'visibility')==='hidden')del(s,'visibility');
                if(imp(s,'pointer-events')&&val(s,'pointer-events')==='none')del(s,'pointer-events');
              }
            }
          }
        }
        var st=document.querySelectorAll('style');
        for(var y=0;y<st.length;y++){
          var tx=st[y].textContent||'';
          if(tx.indexOf('BC_LEGACY_SPLASH_OFF')>=0){ try{ st[y].parentNode.removeChild(st[y]); }catch(e){} }
        }
        try{ document.body.classList.remove('tut-menu-open'); }catch(e){}
      }catch(e){}
    }
    function boot(){
      run();
      setTimeout(run,250);
      setTimeout(run,900);
      setTimeout(run,2000);
      setTimeout(run,4000);
    }
    if(document.readyState==='loading'){ document.addEventListener('DOMContentLoaded',boot); }
    else { boot(); }
    })();
    }catch(e){console.error('[RESTORE]',e)}

    /* ----- [CUSTOM-11] FILE-PICKER-GUARD v1 (BC_FILE_PICKER) ----- */
    try{
    (function(){
    if(window.__bcFilePicker){return;} window.__bcFilePicker=1;
    var PICK_RE=/galleria|fotocamera|scatta con la|scatta foto|scegli dalla/;
    var active=false, cleaned=false, tick=null, mo=null, paused=false, scheduled=false;

    function txt(el){ return String((el&&el.textContent)||'').replace(/\s+/g,' ').trim().toLowerCase(); }
    function vis(n){
      if(!n||!document.contains(n))return false;
      try{
        var cs=getComputedStyle(n);
        if(cs.display==='none')return false;
        var r=n.getBoundingClientRect();
        return r.width>4&&r.height>4;
      }catch(e){ return false; }
    }
    function pickerButtons(){
      var out=[];
      var bs=document.querySelectorAll('button,a,[role="button"],.btn,summary,label');
      for(var i=0;i<bs.length;i++){
        var t=txt(bs[i]);
        if(!t||t.length>60)continue;
        if(!PICK_RE.test(t))continue;
        if(!vis(bs[i]))continue;
        out.push(bs[i]);
      }
      return out;
    }
    function pause(){ if(mo){ try{ mo.disconnect(); }catch(e){} } }
    function resume(){ if(mo&&document.body){ try{ mo.observe(document.body,{childList:true,subtree:true}); }catch(e){} } }
    function quiet(fn){ var was=paused; paused=true; pause(); try{ fn(); }catch(e){} paused=was; resume(); }

    /* rimuove SOLO le regole !important scritte dalle nostre vecchie patch */
    function unlockChain(btns){
      /* __bcUnlockQuiet */ if(window.__tutOpen)return;
      var seen=[];
      for(var i=0;i<btns.length;i++){
        var n=btns[i], d=0;
        while(n&&n!==document.documentElement&&d<14){
          if(seen.indexOf(n)<0){
            seen.push(n);
            try{
              if(n.style){
                if(n.style.getPropertyPriority('pointer-events')==='important'&&n.style.getPropertyValue('pointer-events')==='none')n.style.removeProperty('pointer-events');
                if(n.style.getPropertyPriority('visibility')==='important'&&n.style.getPropertyValue('visibility')==='hidden')n.style.removeProperty('visibility');
                if(n.style.getPropertyPriority('display')==='important'&&n.style.getPropertyValue('display')==='none')n.style.removeProperty('display');
                if(n.style.getPropertyPriority('opacity')==='important'&&n.style.getPropertyValue('opacity')==='0')n.style.removeProperty('opacity');
                var z=parseInt(n.style.getPropertyValue('z-index'),10);
                if(!isNaN(z)&&z>=99990&&n.style.getPropertyPriority('z-index')==='important')n.style.removeProperty('z-index');
              }
              if(n.removeAttribute)n.removeAttribute('data-tut-menu');
            }catch(e){}
          }
          n=n.parentElement; d++;
        }
      }
      var inner=document.querySelectorAll('input[type="file"]');
      for(var j=0;j<inner.length;j++){
        var f=inner[j];
        try{
          if(f.style.getPropertyPriority('pointer-events')==='important')f.style.removeProperty('pointer-events');
          if(f.style.getPropertyPriority('visibility')==='important')f.style.removeProperty('visibility');
        }catch(e){}
      }
    }

    var tickDelay=0;
    function syncTick(){
      var delay=active?500:2000;
      if(tick!==null&&tickDelay===delay)return;
      if(tick!==null)clearInterval(tick);
      tickDelay=delay;
      tick=setInterval(function(){ try{ evaluate(); }catch(e){} },delay);
    }

    function evaluate(){
      var btns=pickerButtons();
      var on=btns.length>0;
      if(on){
        window.__bcMenuLock=true;
        window.__bcDialogOpen=false;
        if(!active||!cleaned){
          quiet(function(){ unlockChain(btns); });
          cleaned=true;
          setTimeout(function(){ var b=pickerButtons(); if(b.length)quiet(function(){ unlockChain(b); }); },140);
          setTimeout(function(){ var b=pickerButtons(); if(b.length)quiet(function(){ unlockChain(b); }); },420);
        }
        active=true;
      } else if(active){
        active=false; cleaned=false;
        window.__bcMenuLock=false;
      }
      syncTick();
    }
    function schedule(d){
      if(scheduled||paused)return;
      scheduled=true;
      setTimeout(function(){ scheduled=false; try{ evaluate(); }catch(e){} }, d||50);
    }

    document.addEventListener('click',function(e){
      var t=e.target;
      var ctl=(t&&t.closest)?t.closest('button,a,[role="button"],.btn,summary,label'):null;
      if(ctl&&PICK_RE.test(txt(ctl))&&txt(ctl).length<=60){
        setTimeout(function(){ try{ unlockChain([ctl]); }catch(e){} },0);
        window.__bcMenuLock=true;
      }
      schedule(0);
      setTimeout(function(){ schedule(0); },200);
    },true);

    document.addEventListener('change',function(e){
      if(e.target&&e.target.type==='file'){ setTimeout(function(){ schedule(0); },150); }
    },true);
    document.addEventListener('keydown',function(e){ if(e.key==='Escape'){ setTimeout(function(){ schedule(0); },80); } });

    function boot(){
      evaluate();
    // Ignore only text-node replacements in the battle clock labels.
    function relevantMutation(records){
      if(!records||!records.length)return true;
      for(var i=0;i<records.length;i++){
        var r=records[i], t=r.target;
        if(r.type!=='childList'||!t||t.nodeType!==1||(t.id!=='tv'&&t.id!=='tlb'))return true;
        var lists=[r.addedNodes,r.removedNodes];
        for(var j=0;j<lists.length;j++){
          if(!lists[j])return true;
          for(var k=0;k<lists[j].length;k++)if(lists[j][k].nodeType!==3)return true;
        }
      }
      return false;
    }
      mo=new MutationObserver(function(records){ if(relevantMutation(records))schedule(70); });
      resume();
      syncTick();
      setTimeout(function(){ schedule(0); },250);
      setTimeout(function(){ schedule(0); },1000);
    }
    if(document.readyState==='loading'){ document.addEventListener('DOMContentLoaded',boot); }
    else { boot(); }
    })();
    }catch(e){console.error('[FILE-PICKER-GUARD]',e)}
