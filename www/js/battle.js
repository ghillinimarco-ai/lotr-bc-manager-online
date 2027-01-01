const XO=`<div class="xo"><svg viewBox="0 0 100 100" aria-label="Morto"><path fill="#e11d2e" stroke="#fff" stroke-width="1.8" stroke-linejoin="round" fill-rule="evenodd" d="M50 6C27 6 13 22 13 42c0 12 6 20 15 25v13c0 3 2 5 5 5h34c3 0 5-2 5-5V67c9-5 15-13 15-25C87 22 73 6 50 6ZM26 45a10 10 0 1 0 20 0a10 10 0 1 0-20 0ZM54 45a10 10 0 1 0 20 0a10 10 0 1 0-20 0ZM50 54l-6 13h12ZM38 74h4v11h-4ZM48 74h4v11h-4ZM58 74h4v11h-4Z"/></svg></div>`;
const tmNow=()=>{const m=S.tm||{};return(m.acc||0)+(m.run?Date.now()-m.t0:0)};
const fmt=ms=>{const s=Math.floor(ms/1000),p=n=>String(n).padStart(2,'0');return`${p(Math.floor(s/3600))}:${p(Math.floor(s%3600/60))}:${p(s%60)}`};
function endBattle(){const all=[...S.h,...S.t],ups=[];let n=0,tot=0;

 all.forEach(u=>{
    if((u.model||u.name)&&!u.miss){
        const rescue=S.adv?.scenario==='Rescue'&&S.adv.rewardFacts?.survived&&u.rank==='Leader'&&S.h.includes(u)?1:0;
        const add=1+(u.bx||[]).filter(Boolean).length+Math.max(0,+u.kl||0)+rescue;

        const xpAdvance=BCAdvancement.addXP(u,add);
        // Ignore obsolete scenarioBonus flags in previously saved battles.
        if(xpAdvance)ups.push(u);

        n++;
        tot+=add;
    }
 });
 all.forEach(u=>{delete u.bt;u.bx=[];u.kl=0});Object.values(S.ex||{}).forEach(x=>delete x.bt);
 const o=S.tm||{};S.tm={mode:o.mode,dur:o.dur,run:false,t0:0,acc:0,fired:false};
 render();toast(n?`Battaglia conclusa: ${tot} XP assegnati a ${n} ${n===1?'unità':'unità'}`:'Battaglia conclusa: nessuna unità in battaglia');if(ups.length)BCAdvancement.showLevelUpNotice(ups)}
const CIR=282.74;
const tmView=()=>{const m=S.tm||{},el=tmNow();if(m.mode!=='down')return{t:fmt(el),over:false,f:(el%60000)/60000,l:'Trascorso'};const d=m.dur||3600000,rem=d-el;return{t:rem<0?'-'+fmt(-rem):fmt(Math.ceil(rem/1000)*1000),over:rem<=0&&el>0,f:Math.max(0,Math.min(1,rem/d)),l:rem<=0&&el>0?'Tempo scaduto':'Rimanente'}};
function alarm(){try{navigator.vibrate&&navigator.vibrate([300,150,300,150,600])}catch(e){}
 try{const c=new(window.AudioContext||window.webkitAudioContext)();c.resume&&c.resume();for(let k=0;k<3;k++){const o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.frequency.value=880;g.gain.value=.25;o.start(c.currentTime+k*.4);o.stop(c.currentTime+k*.4+.22)}}catch(e){}}
function tmCard(){const m=S.tm||{},dn=m.mode==='down',dur=m.dur||3600000,v=tmView();
 return`<div class="card tm tm2${m.run?' on':''}"><div class="tl"><div class="ringw"><svg viewBox="0 0 100 100"><circle class="trk" cx="50" cy="50" r="45"/><circle id="rg" class="rg${v.over?' ov':''}" cx="50" cy="50" r="45" style="stroke-dasharray:${CIR};stroke-dashoffset:${(CIR*(1-v.f)).toFixed(1)}"/></svg><div class="tc"><div class="tv${v.over?' ov':''}" id="tv">${v.t}</div><small id="tlb">${v.l}</small></div></div>
 <div class="tb"><button class="rb go${m.run?' run':''}" id="tgo" aria-label="Avvia / Ferma">${m.run?'❚❚':'▶'}</button><button class="rb" id="trs" aria-label="Reset">↺</button></div></div>
 <div class="tr"><button class="pl${dn?'':' on'}" data-tm="mode:up">⏱ Cronometro</button><button class="pl${dn?' on':''}" data-tm="mode:down">⏳ Timer</button>
 ${dn?`<div class="stp"><button data-tm="dur:-5">−5</button><b>${Math.round(dur/60000)}<small>min</small></b><button data-tm="dur:+5">+5</button></div><div class="pg">${[30,45,60,90,120].map(x=>`<button class="pl s${dur===x*60000?' on':''}" data-tm="dur:${x}">${x}'</button>`).join('')}</div>`:''}</div></div>`}
const xoFor=()=>{const s=((D.racemeta||{})[bc().race]||{}).skull;return s?`<div class="xo"><svg viewBox="${s.vb}" aria-label="Morto"><path fill="#e11d2e" stroke="#fff" stroke-width="${s.sw==null?3:s.sw}" stroke-linejoin="round" fill-rule="evenodd" d="${s.d}"/></svg></div>`:XO};
const exs=k=>{S.ex=S.ex||{};return S.ex[k]=S.ex[k]||{}};
function wandererExtra(name,temp=false,state={}){
 if(!name||!D.profiles[name])return null;
 const stats=D.profiles[name].slice(0,9);if(!temp&&state.hi?.leg)stats[0]=Math.max(1,Number(stats[0])-state.hi.leg);
 return {key:temp?'aw':'w',model:name,name,kind:'Wanderer',temp,miss:!temp&&!!state.miss,stats,mfw:[...((!temp&&state.mfw)||D.wmwf?.[name]||[1,1,1])],info:(w=>w?[...[['Wargear',w.wargear],['Azioni eroiche',w.heroic],['Regole speciali',w.special]].map(([l,a])=>[l,(a||[]).join(', ')]),...(w.extra||[])].filter(a=>a[1]):null)(D.wdata?.[name])};
}
function extras(){const E={h:[],t:[]};
 const w=wandererExtra(S.wand,false,S.ex?.w);if(w)E.h.push(w);
 S.h.forEach(h=>{if(!(h.model||h.name))return;(h.g.eq||[]).forEach((e,j)=>{const pn=D.creatures&&D.creatures[e];if(pn&&D.profiles[pn]){if(!h.id)h.id=uid();const raw=D.profiles[pn].slice(0,9),os=hero(Object.assign({},h,{miss:false})).tot,star=raw.some(v=>v==='*');E.t.push({key:`c_${h.id}_${j}`,model:pn,name:pn,kind:'Creatura',owner:h.name||h.model,hmiss:!!h.miss,stats:raw.map((v,i)=>v==='*'?os[i]:v),star,info:(c=>c&&c.special&&c.special.length?[['Regole speciali',c.special.join(', ')]]:null)(D.cdata&&D.cdata[pn])})}})});return E}
const exFind=k=>{const E=extras();return[...E.h,...E.t].find(e=>e.key===k)};
const exInfo=e=>e.info&&e.info.length?`<div class="xinfo">${e.info.map(([l,s])=>`<div class="xi"><b>${esc(l)}</b><span>${esc(s)}</span></div>`).join('')}</div>`:'';
const exCard=e=>{const st=(S.ex&&S.ex[e.key])||{},w=e.kind==='Wanderer';
 return`<div class="card">${pic('ex.'+e.key,st.img,1)}<h3><span>${esc(e.name)}</span><span>${e.temp?'temporaneo':w?'+70 pt':'inclusa nel costo'}</span></h3><div class="st" style="margin-top:6px">${LBL.map(l=>`<b>${l}</b>`).join('')}${e.stats.map(x=>`<span class="t tt">${x}</span>`).join('')}</div>${w?`<div class="mw" style="margin-top:8px">${['Might','Will','Fate'].map((n,j)=>`<div class="ctr"><b>${n}</b><div class="mfv">${e.mfw[j]}</div></div>`).join('')}</div>`:''}${exInfo(e)}<p class="xnote">${w?'Wanderer · non guadagna XP né avanzamenti':'Creatura di <b>'+esc(e.owner)+'</b> (Equipaggiamento)'+(e.star?' · Coraggio uguale a quello dell\'eroe':'')+' · non guadagna XP'}</p>${w&&!e.temp&&window.BCWandererInjuryHTML?BCWandererInjuryHTML(st):''}</div>`};
const BX=new Set();
const mx=(u,k,j)=>j<3?u.mfw[j]:k==='h'?hero(u).tot[6]:k==='x'?(+D.profiles[u.model][6]||0):troop(u).p[6];
const cur=(u,k,j)=>{const m=mx(u,k,j);return u.bt&&u.bt[j]!=null?Math.min(u.bt[j],m):m};
const bPhoto=(img,ic)=>img?`<img class="bph" src="${img}" alt="" data-zoom="1">`:`<div class="bph ph0">${ic}</div>`;
const ctr=(u,k,i,j,n)=>`<div class="ctr"><b>${n}</b><div class="cv"><button class="btn" data-bt="${k}.${i}.${j}.-1">−</button><span><em>${cur(u,k,j)}</em>/${mx(u,k,j)}</span><button class="btn" data-bt="${k}.${i}.${j}.1">+</button></div></div>`;
function battle(){if(window.__tutOpen&&window.BCTutorialCampaign?.isChapter(window.__tutChapter))return window.BCTutorialCampaign.html(window.__tutChapter,window.BCTutorialCurrentStep()?.campaignView);if(window.__tutOpen&&(window.__tutChapter==="online"||window.__tutChapter==="account"))return window.BCTutorialOnline.html(window.BCTutorialCurrentStep()?.onlineView);if(window.BCLobby?.isActive())return BCLobby.html();return battleCards();}
function battleCards(online=null){const hs=S.h.filter(h=>(h.model||h.name)&&!h.miss),ts=S.t.filter(t=>(t.model||t.name)&&!t.miss);
 const stats=a=>`<div class="st bst">${LBL.map(l=>`<b>${l}</b>`).join('')}${a.map(x=>`<span class="t tt">${x}</span>`).join('')}</div>`;
 const xrow=(l,s)=>`<div class="xi"><b>${esc(l)}</b><span>${esc(s)}</span></div>`;
 const injs=u=>u.g.inj.some(Boolean)?`<div class="xinfo">${xrow('Infortuni',u.g.inj.filter(Boolean).join(', '))}</div>`:'';
 const gear=(u,SL,ks)=>{const r=ks.map(k=>[SL[k][0],(u.g[k]||[]).filter(Boolean).join(', ')]).filter(a=>a[1]);return r.length?`<div class="xinfo" style="margin-bottom:2px">${r.map(([l,s])=>xrow(l,s)).join('')}</div>`:''};
 const expanded=online?new Set(online.expanded||[]):BX, opened=online?online.open:OP;
 const BXL=['Nemico ferito','Test coraggio passato','In possesso dell\'oggetto','MVP'];
 const RC={'Uomini':'men','Orchi':'orc','Nani':'dwarf','Elfi':'elf','Goblin':'gob','Altre creature':'oth'};
 const bxs=(k,i,u)=>{const _bk='bx.'+k+'.'+i,_bo=(_bk in opened)?!!opened[_bk]:false,_n=((u.bx||[]).filter(Boolean).length)+Math.max(0,+u.kl||0);return `<details class="bxd" ${online?'data-bc-online-detail':'data-k'}="${_bk}"${_bo?' open':''}><summary>Esperienza aggiuntiva · +1 XP per casella${_n?' · '+_n+' segnati':''}</summary><div class="bx${RC[bc().race]?' r-'+RC[bc().race]:''}" style="--sym:'${((D.racemeta||{})[bc().race]||{}).sym||'✔'}'"><div class="bxg">${(k==='h'?[...BXL,'Ferita salvata']:BXL).map((l,j)=>{const on=!!(u.bx&&u.bx[j]);return`<label class="bxi${on?' on':''}"><input type="checkbox" data-bx="${k}.${i}.${j}"${on?' checked':''}><i class="tk"></i><span>${l}</span></label>`}).join('')}<div class="kl${k==='h'?'':' full'}"><span>Eroi/mostri uccisi</span><div class="klc"><button class="btn" data-kl="${k}.${i}.-1" aria-label="Meno">−</button><b>${Math.max(0,+u.kl||0)}</b><button class="btn" data-kl="${k}.${i}.1" aria-label="Più">+</button></div></div></div></details>`;}
 const E=extras(),xh=E.h.filter(e=>!e.miss),xt=E.t.filter(e=>!e.hmiss);
 const xc=e=>{const st=(S.ex&&S.ex[e.key])||{},u={model:e.model,bt:st.bt,mfw:e.mfw},dd=cur(u,'x',3)===0&&mx(u,'x',3)>0;
  return`<div class="card${dd?' dead':''}">${bPhoto(st.img,e.kind==='Wanderer'?'⚔':'🐾')}<h3><span>${esc(e.name)}</span><span style="font-size:12px;color:var(--mu)">${e.kind==='Wanderer'?'Wanderer':'Creatura di '+esc(e.owner)}</span></h3>${stats(e.stats)}${e.mfw?`<div class="mw">${['Might','Will','Fate'].map((n,j)=>ctr(u,'x',e.key,j,n)).join('')}</div>`:''}<div class="mw" style="grid-template-columns:1fr;margin-top:6px">${ctr(u,'x',e.key,3,'Ferite')}</div>${exInfo(e)}${dd?xoFor():''}</div>`};
 const hd=(u,ic)=>`${bPhoto(u.img,ic)}<h3><span>${esc(u.name||bcProfileLabel(u))}</span><span style="font-size:12px;color:var(--mu)">${esc(bcProfileLabel(u))}</span></h3>`;
 const rewardBadge=u=>window.BCScenarios?BCScenarios.battleBadge(u):'';
 const hc=h=>{const i=S.h.indexOf(h),dd=cur(h,'h',3)===0&&mx(h,'h',3)>0;return`<div class="card${dd?' dead':''}">${hd(h,'⚔')}${rewardBadge(h)}${stats(hero(h).tot)}<div class="mw">${['Might','Will','Fate'].map((n,j)=>ctr(h,'h',i,j,n)).join('')}</div>${injs(h)}<div class="mw" style="grid-template-columns:1fr;margin-top:6px">${ctr(h,'h',i,3,'Ferite')}</div>${gear(h,HS,['bw','aw','eq','mn','sp','cu',...(h.path==='Channeling'?['spl']:[]),'ha','tk'])}${bxs('h',i,h)}${dd?xoFor():''}</div>`};
 const tc=t=>{const i=S.t.indexOf(t),r=troop(t),dd=cur(t,'t',3)===0&&mx(t,'t',3)>0;return`<div class="card${dd?' dead':''}">${hd(t,'🛡')}${rewardBadge(t)}${stats(r.p.slice(0,9).map((x,j)=>j===4?r.d:x))}${injs(t)}<div class="mw" style="grid-template-columns:1fr">${ctr(t,'t',i,3,'Ferite')}</div>${gear(t,TS,['bw','aw','eq','tk'])}${bxs('t',i,t)}${dd?xoFor():''}</div>`};
 const cctr=(u,k,i,j,n,w2)=>`<div class="cc${w2?' w2':''}"><b>${n}</b><div><button class="btn" data-bt="${k}.${i}.${j}.-1" aria-label="Meno ${n}">−</button><span><em>${cur(u,k,j)}</em>/${mx(u,k,j)}</span><button class="btn" data-bt="${k}.${i}.${j}.1" aria-label="Più ${n}">+</button></div></div>`;
 const cgear=(k,u)=>{const SL=k==='h'?HS:TS,ks=k==='h'?['eq','mn','sp','cu','spl','ha','inj','tk']:['eq','inj','tk'];const r=ks.map(q=>[SL[q][0],(u.g?.[q]||[]).filter(Boolean).join(', ')]).filter(a=>a[1]);return r.length?`<div class="cgx">${r.map(([l,s])=>`<div class="xi"><b>${esc(l)}</b><span>${esc(s)}</span></div>`).join('')}</div>`:''};const cmp=(k,i,u,m)=>{const dd=cur(u,k,3)===0&&mx(u,k,3)>0,key=k+'.'+i;return`<div class="card cmpc${dd?' dead':''}" data-cmp="${key}"><button class="cph" data-ex="${key}" aria-label="Apri la scheda di ${esc(m.name)}">${m.img?`<img src="${m.img}" alt="">`:m.ic}</button><div class="cinfo"><b>${esc(m.name)}</b><small>${esc(m.type)}</small></div><div class="cmw">${m.mfw?['Might','Will','Fate'].map((n,j)=>cctr(u,k,i,j,n)).join('')+cctr(u,k,i,3,'Ferite'):cctr(u,k,i,3,'Ferite',true)}</div>${cgear(k,u)}${k==='x'?'':rewardBadge(u)+bxs(k,i,u)}${dd?xoFor():''}</div>`};
 const unit=(k,i,u)=>window.injWrap?injWrap(k,i,u,unit0(k,i,u)):unit0(k,i,u);
 const unit0=(k,i,u)=>{const full=k==='h'?hc:k==='t'?tc:xc;if(!S.bvc)return full(u);const key=k+'.'+i;
  if(expanded.has(key))return`<div class="expw" data-exw="${key}"><button class="btn sm collapse" data-ex="${key}">▲ Riduci scheda</button>${full(u)}</div>`;
  if(k==='x'){const st=(S.ex&&S.ex[u.key])||{},w=u.kind==='Wanderer';return cmp('x',u.key,{model:u.model,bt:st.bt,mfw:u.mfw},{name:u.name,type:w?'Wanderer':'Creatura di '+u.owner,img:st.img,ic:w?'⚔':'🐾',mfw:!!u.mfw})}
  return cmp(k,i,u,{name:u.name||bcProfileLabel(u),type:bcProfileLabel(u)||'—',img:u.img,ic:k==='h'?'⚔':'🛡',mfw:k==='h'})};
 return`${online?'':'<button class="btn pri" id="endb">🏁 Concludi battaglia</button>'}
 <div class="vtog"><button class="btn${S.bvc?'':' on'}" data-vw="0">▤ Vista completa</button><button class="btn${S.bvc?' on':''}" data-vw="1">▦ Vista compatta</button></div>
 ${online?'':tmCard()}
 ${online?'':window.BCScenarios?BCScenarios.html()+BCScenarios.rewards(S):''}
 <h2 class="sec">⚔ Eroi · ${hs.length+xh.length}</h2>${hs.length+xh.length?`<div class="grid${S.bvc?' cmpg':''}">${hs.map(h=>unit('h',S.h.indexOf(h),h)).join('')}${xh.map(e=>unit('x',e.key,e)).join('')}</div>`:'<p class="mu">Nessun eroe in battaglia.</p>'}
 <h2 class="sec">🛡 Truppe · ${ts.length+xt.length}</h2>${ts.length+xt.length?`<div class="grid${S.bvc?' cmpg':''}">${ts.map(x=>unit('t',S.t.indexOf(x),x)).join('')}${xt.map(e=>unit('x',e.key,e)).join('')}</div>`:'<p class="mu">Nessuna truppa in battaglia.</p>'}`+(online?'':scoreSec())}
