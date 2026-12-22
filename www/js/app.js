/* STAT & RATING OPTIMIZATION */

function updateRosterStats(el,p){

    if(tab!=='h'||window.__tutOpen||mo){
        return false;
    }

    const match=/^h\.(\d+)\.mod\.([0-8])$/.exec(p);

    if(!match)return false;

    const i=+match[1];
    const j=+match[2];
    const h=S.h[i];

    if(!h)return false;

    // Preserve full rendering for Attacks and Wounds.
    if(j===5||j===6)return false;

    // Preserve linked creature statistics.
    if((h.g.eq||[]).some(function(eq){
        return D.creatures&&D.creatures[eq];
    })){
        return false;
    }

    const app=document.getElementById('app');
    const card=el.closest('.card');
    const stats=el.closest('.st');
    const total=document.getElementById('tot');

    if(!app||!app.contains(el)||
       !card||!stats||!total){
        return false;
    }

    const level=card.querySelector('.lvl[data-lv]');
    const rating=card.querySelector('h3 span:last-child');
    const values=stats.querySelectorAll('.t.tt');

    if(!level||!rating||values.length!==9){
        return false;
    }

    if(level.dataset.lv!=='h.'+i){
        return false;
    }

    // Reuse the complete original calculation.
    const result=hero(h);
    const companyRating=rH()+rT()+rW();

    if(!result||!result.tot||
       result.tot.length!==9||
       !Number.isFinite(result.c.rating)||
       !Number.isFinite(companyRating)){
        return false;
    }

    if(!result.tot.every(Number.isFinite)){
        return false;
    }

    // Normalize the edited input.
    const modifier=String(h.mod[j]);

    if(el.value!==modifier){
        el.value=modifier;
    }

    // Update the nine calculated statistics.
    for(let n=0;n<9;n++){

        const value=String(result.tot[n]);

        if(values[n].textContent!==value){
            values[n].textContent=value;
        }
    }

    const heroRating=result.c.rating+' pt';

    if(rating.textContent!==heroRating){
        rating.textContent=heroRating;
    }

    const companyText=
        (bc().name||'—')+' · '+companyRating+' pt';

    if(total.textContent!==companyText){
        total.textContent=companyText;
    }

    save();

    return true;
}

/* XP BAR OPTIMIZATION */

function updateRosterXP(el,k,i,u,previous){

    if(window.__tutOpen||mo)return false;

    if((k!=='h'&&k!=='t')||tab!==k)return false;

    if(typeof window.__syncXPAnimation!=='function'){
        return false;
    }

    const app=document.getElementById('app');
    const bar=el.closest('.xpw');

    if(!app||!app.contains(el)||!bar)return false;

    const level=bar.querySelector('.lvl');
    const number=bar.querySelector('.lvl b');
    const progress=bar.querySelector('.xpb i');
    const label=bar.querySelector('.xpb span');

    if(!level||!number||!progress||!label)return false;

    if(level.dataset.lv!==k+'.'+i)return false;

    if(label.textContent!==previous+' XP · '+(previous%5)+'/5'){
        return false;
    }

    const n=u.xp;

    if(!Number.isFinite(n)||n<0)return false;

    // Preserve full rendering on level transitions.
    if(Math.floor(previous/5)!==Math.floor(n/5)){
        return false;
    }

    const lv=Math.floor(n/5)+1;
    const p=n%5;

    number.textContent=String(lv);
    progress.style.width=(p*20)+'%';
    label.textContent=n+' XP · '+p+'/5';

    level.classList.toggle('blink',!!u.lvUp);

    level.title=u.lvUp?
        'Tocca per confermare il nuovo livello':
        'Livello';

    save();

    window.__syncXPAnimation();

    return true;
}

/* BATTLE EXPERIENCE OPTIMIZATION */

// MVP is a single battle-wide XP flag, shared by heroes and troops.
function battleMvpHolders(state,except){
    return [...state.h,...state.t].filter(u=>u!==except&&u.bx?.[3]);
}
function eligibleBattleMvp(state,u){
    return [...state.h,...state.t].includes(u)&&!!(u.model||u.name)&&!u.miss;
}
function applyBattleMvp(state,u,checked){
    if(!eligibleBattleMvp(state,u))return false;
    if(checked)battleMvpHolders(state,u).forEach(other=>{other.bx[3]=false});
    u.bx=u.bx||[false,false,false,false];
    u.bx[3]=!!checked;
    return true;
}
function handleBattleMvp(el,k,i,u){
    const state=S,checked=el.checked,previous=!!u.bx?.[3];
    if(!eligibleBattleMvp(state,u)){el.checked=previous;return;}
    const owners=checked?battleMvpHolders(state,u):[];
    if(owners.length){
        // Keep both the visible checkbox and saved state unchanged until confirmation.
        el.checked=previous;
        const names=owners.map(x=>x.name||x.model||'Personaggio').join(', ');
        const next=u.name||u.model||'Personaggio';
        confirmBox('MVP già assegnato a '+names+'. Vuoi riassegnarlo a '+next+'? Confermando, l’MVP e il relativo +1 XP verranno rimossi da chi lo possiede ora.',function(){
            if(S!==state||!eligibleBattleMvp(state,u))return;
            const current=battleMvpHolders(state,u);
            if(current.length!==owners.length||current.some(x=>!owners.includes(x))){
                infoBox(['Assegnazione MVP cambiata. Seleziona nuovamente il personaggio.']);return;
            }
            if(!applyBattleMvp(state,u,true))return;
            const y=scrollY;render();scrollTo(0,y);
        });
        return;
    }
    if(!applyBattleMvp(state,u,checked)){el.checked=previous;return;}
    if(updateBattleExperience(el,k,i,u))return;
    const y=scrollY;render();scrollTo(0,y);
}

function updateBattleExperience(el,k,i,u){

    if(tab!=='bat'||window.__tutOpen||mo)return false;
    if(k!=='h'&&k!=='t')return false;

    const app=document.getElementById('app');
    const panel=el.closest('.bxd');

    if(!app||!app.contains(el)||!panel)return false;
    if(panel.dataset.k!=='bx.'+k+'.'+i)return false;

    const summary=panel.querySelector('summary');
    const kills=panel.querySelector('.klc b');

    if(!summary||!kills)return false;

    const count=Math.max(0,+u.kl||0);
    const total=(u.bx||[]).filter(Boolean).length+count;

    if(!Number.isFinite(total))return false;

    const checks=panel.querySelectorAll('input[data-bx]');

    for(const input of checks){
        if(!input.closest('.bxi'))return false;
    }

    for(const input of checks){

        const index=+input.dataset.bx.split('.')[2];
        const active=!!(u.bx&&u.bx[index]);

        if(input.checked!==active){
            input.checked=active;
        }

        input.closest('.bxi').classList.toggle('on',active);
    }

    const value=String(count);

    if(kills.textContent!==value){
        kills.textContent=value;
    }

    const label='Esperienza aggiuntiva · +1 XP per casella'
        +(total?' · '+total+' segnati':'');

    if(summary.textContent!==label){
        summary.textContent=label;
    }

    save();
    return true;
}

document.addEventListener('toggle',e=>{const d=e.target;if(d.dataset&&d.dataset.k)OP[d.dataset.k]=d.open},true);
document.addEventListener('input',e=>{const i=e.target.id;if(i==='c1'||i==='c2'){S[i]=e.target.value;delete S.cAuto;applyTheme();save()}
 if(i==='bgo'||i==='bgb'){S[i]=+e.target.value;e.target.style.setProperty('--p',i==='bgo'?S[i]:Math.round(S[i]/12*100));applyBg();const l=document.getElementById(i==='bgo'?'bgov':'bgbv');if(l)l.textContent=S[i]+(i==='bgo'?'%':'px');save()}});
// Reject prohibited edits before any legacy capture-phase purchase or preset listener.
document.addEventListener('change',e=>{
    if(rosterFieldLocked(S,e.target?.dataset?.p)){e.stopImmediatePropagation();e.preventDefault();render();}
},true);
document.addEventListener('change',e=>{const el=e.target,p=el.dataset.p;
 if(rosterFieldLocked(S,p)){e.stopImmediatePropagation();e.preventDefault();render();return;}
 if(S.customCompanyDraft!==true&&/^h\.\d+\.path$/.test(p||'')&&!Object.keys(D.paths).includes(el.value)){e.stopImmediatePropagation();render();return;}
 if(el.id==='bgt'){S.bgt=el.checked;render();return}
 if(el.dataset.bx){

    const[k,i,j]=el.dataset.bx.split('.');
    const u=(k==='h'?S.h:S.t)[+i];

    if(!u)return;
    if(+j===3){handleBattleMvp(el,k,i,u);return;}

    u.bx=u.bx||[false,false,false,false];
    u.bx[+j]=el.checked;

    if(updateBattleExperience(el,k,i,u))return;

    const y=scrollY;
    render();
    scrollTo(0,y);
    return;
}

 /* SAFE JSON FILE READER */

if(el.id==='imp'){

    const f=el.files[0];

    if(!f)return;

    el.value='';

    if(f.size===0){

        alert('Il file selezionato è vuoto.');
        return;
    }

    if(f.size>BC_IMPORT_MAX_BYTES){

        alert(
            'File troppo grande.\n'+
            'Dimensione massima consentita: 64 MiB.'
        );

        return;
    }

    const r=new FileReader();

    r.onload=()=>{

        const n=importText(String(r.result));

        if(n<1){

            alert(

                'Importazione annullata.\n\n'+

                (
                    importText.lastError||
                    'File non valido'
                )+

                '\n\nNessuna armata aggiunta.'

            );

            return;
        }

                mo=false;

        render();

        if(save()){

            toast(
                `Importate ${n} armat${n>1?'e':'a'}`
            );

        }else{

            alert(

                'Le armate sono state importate in memoria, '+
                'ma il salvataggio non è riuscito.\n\n'+

                'Esporta subito un backup JSON e non '+
                'chiudere l’applicazione.'

            );
        }
    }; // Fine callback FileReader.onload
    r.onerror=()=>{

        alert('Lettura del file non riuscita.');
    };

    r.onabort=()=>{

        toast('Importazione annullata');
    };

    r.readAsText(f);

    return;
}

 if(el.id==='asel'){if(el.value.startsWith('__bcCampaign__')){const value=el.value;el.value=DB.cur;if(window.BCCampaignUI?.enabled()&&!window.__tutOpen)window.BCCampaignUI.openSelection(value);return}DB.cur=el.value;S=army().data;render();scrollTo(0,0);return}
 if(el.id==='aname'){const name=el.value.trim()||'Senza nome';if(S.bc&&name!==army().name){S.companyLocked=true;delete S.companyBaseline;}army().name=name;render();return}if(el.dataset.img){
  const[a,i]=el.dataset.img.split('.'),f=el.files[0];if(!f)return;
  const state=S,unit=(a==='h'||a==='t')&&state[a]&&state[a][i];
  if(a!=='logo'&&a!=='bg'&&a!=='ex'&&!unit)return;
  let url,im,c;
  const release=()=>{if(url){URL.revokeObjectURL(url);url=null}if(im){im.onload=null;im.onerror=null;im.removeAttribute('src')}if(c){c.width=0;c.height=0}};
  const fail=()=>{release();toast('Elaborazione della foto non riuscita')};
  try{
   url=URL.createObjectURL(f);im=new Image();
   im.onerror=fail;
   im.onload=()=>{
    let u;
    try{
     const w=im.naturalWidth,h=im.naturalHeight;if(!w||!h)throw Error('Invalid image');
     const scale=Math.min(1,(a==='bg'?1280:480)/Math.max(w,h));
     c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale));
     c.getContext('2d').drawImage(im,0,0,c.width,c.height);
     u=c.toDataURL('image/jpeg',a==='bg'?.78:.82);if(!u.startsWith('data:image/jpeg'))throw Error('Encoding failed');
    }catch(e){fail();return}
    release();
    if(S!==state||(unit&&state[a][i]!==unit)){toast('Foto non applicata: armata o unità cambiata');return}
    if(a==='logo')S.logo=u;
else if(a==='bg'){
    S.bg=u;
    if(S.bgo==null)S.bgo=40;
    if(S.bgb==null)S.bgb=0;
}
else if(a==='ex')exs(i).img=u;
else unit.img=u;

render();

// Store a verified copy in IndexedDB.
if(window.BCNewImages){

    BCNewImages.store(u).then(function(result){

        if(result.ok&&window.BCImageDisplay){

            BCImageDisplay.refresh();
        }

    }).catch(function(err){

        console.warn('[IMAGE-STORAGE]',err);
    });
}

   };
   im.src=url;
  }catch(e){fail()}
  return
 }if(!p)return;const v=el.dataset.t==='c'?el.checked:el.dataset.t==='n'?(+el.value||0):el.value;
 if(p==='bc'&&v!==S.bc&&companyIsLocked(S)){el.value=S.bc;companyBlockedNotice();return;}
 if(p==='bc'&&v!==S.bc){companyInitializing.add(S);delete S.companyBaseline;delete S.companyLocked;}
 const k=p.split('.');let o=S;for(let i=0;i<k.length-1;i++)o=o[k[i]];const oldValue=o[k[k.length-1]];
 if(S.customCompanyDraft===true&&/^[ht]\.\d+\.xp$/.test(p)){
     BCAdvancement.setInitialXP(S,S[k[0]][+k[1]],Math.max(0,Math.floor(+el.value||0)));render();return;
 }
 if(/^h\.\d+\.rank$/.test(p)&&!BCAdvancement.rankAllowed(S,o,v)){el.value=oldValue||'';infoBox(['Gerarchia non valida','La compagnia può avere un solo Leader e al massimo due Sergenti.']);return}
 const rosterEdit=/^([ht])\.(\d+)\.(model|g\.(bw|aw)\.(\d+))$/.exec(p);
 if(rosterEdit&&window.BCLegality){
     const L=window.BCLegality,kind=rosterEdit[1],idx=+rosterEdit[2],field=rosterEdit[3]==='model'?'model':'g',slot=rosterEdit[4],position=+rosterEdit[5];
     const issues=L.editPreview(S,kind,idx,field,v,slot,position);
     if(issues.length){
         el.value=oldValue??'';
         e.stopImmediatePropagation();
         infoBox(['⚠ Modifica non consentita','La modifica non è stata applicata.',...L.explain(issues)]);
         return;
     }
 }
 if(/^h\.\d+\.g\.spl\.\d+$/.test(p)){
     const h=S.h[+k[1]];
     if(S.customCompanyDraft!==true||h.path!=='Channeling'||(v&&!spellCastingVariants(D.spells,v).includes(v))){
         el.value=oldValue||'';render();return;
     }
     if(v!==oldValue&&h.advDetails&&Object.prototype.hasOwnProperty.call(h.advDetails,oldValue)){
         if(v&&spellCastingVariants(D.spells,v).includes(oldValue))h.advDetails[v]=h.advDetails[oldValue];
         if(!h.g.spl.some((s,j)=>j!==+k[4]&&s===oldValue))delete h.advDetails[oldValue];
     }
 }
 o[k[k.length-1]]=v;
 if(p==='wand'&&v!==oldValue&&S.ex)delete S.ex.w;
 if(S.customCompanyDraft===true&&/^[ht]\.\d+\.model$/.test(p)&&v!==oldValue){
     const u=S[k[0]][+k[1]],size=(k[0]==='h'?HS:TS).bw[1],base=(D.bwbase[v]||[]).slice();
     while(base.length<size)base.push('');
     u.g.bw=base;u.bwa=1;
 }
 if(p==='h.'+k[1]+'.path'&&k[2]==='path'&&v!==oldValue){const h=S.h[k[1]];h.g.sp=Array(5).fill('');h.g.spl=Array(6).fill('');if(!window.__tutOpen&&!oldValue&&v)BCAdvancement.applyInitialPath(h,v)}
 if(p==='bc')raceTheme(S);

if(updateRosterStats(el,p))return;

const y=scrollY;
render();
scrollTo(0,y)});

document.addEventListener('click',e=>{
    if(e.target.closest?.('#bcCampaignOpen')){
        if(window.__tutOpen||!window.BCCampaignUI?.enabled())return;
        mo=false;render();document.getElementById('mbtn')?.focus();window.BCCampaignUI.open();return;
    }
    if(e.target.closest?.('#bcAccountOpen')){
        if(window.__tutOpen)return;
        mo=false;render();document.getElementById('mbtn')?.focus();window.BCAccountUI?.open();return;
    }
    const buy=e.target.closest&&e.target.closest('[data-wanderer-open]');
    if(buy){
        if(window.__tutOpen||S.customCompanyDraft===true||!S.bc||S.wand||S.adv||S.tm?.run||S.tm?.acc)return;
        const a=S,o=document.createElement('div');o.className='mdl';o.id='bcWandererPurchase';
        o.innerHTML='<div class="mb" role="dialog" aria-modal="true"><h3>Acquista Wanderer</h3><p>Un solo Wanderer per compagnia. Rimane nella campagna, non ottiene XP o avanzamenti.</p><p>Influenza: <b>'+esc(a.infl||0)+'</b> · Oro: <b>'+esc(a.oro||0)+'</b></p><label>Profilo</label><select id="bcWandererChoice">'+D.wanderers.map(n=>'<option value="'+esc(n)+'">'+esc(n)+'</option>').join('')+'</select><div class="advrow"><button class="btn" data-wanderer-pay="cancel">Annulla</button><button class="btn pri" data-wanderer-pay="infl">9 influenza</button><button class="btn" data-wanderer-pay="oro">70 oro</button></div><p role="status" id="bcWandererError"></p></div>';
        o.addEventListener('click',ev=>{
            ev.stopPropagation();const b=ev.target.closest('[data-wanderer-pay]');if(!b)return;
            const cur=b.dataset.wandererPay;if(cur==='cancel'){o.remove();return;}
            const name=o.querySelector('#bcWandererChoice').value,err=BCWanderers.reason(a,name,cur);
            if(S!==a||err){o.querySelector('#bcWandererError').textContent=err||'Compagnia cambiata.';return;}
            o.remove();confirmBox('Acquistare '+name+' per '+BCWanderers.cost[cur]+' '+(cur==='oro'?'oro':'influenza')+'?',function(){
                if(S!==a||!BCWanderers.purchase(a,name,cur,save)){toast('Acquisto non effettuato: verifica risorse, limiti e salvataggio.');return;}
                render();toast(name+' reclutato.');
            });
        });document.body.appendChild(o);return;
    }
    const promote=e.target.closest&&e.target.closest('[data-custom-promote]');
    if(promote){if(S.customCompanyDraft===true&&!window.__tutOpen)BCAdvancement.openHeroPromotion(S.t[+promote.dataset.customPromote],false);return;}
    const confirm=e.target.closest&&e.target.closest('[data-custom-confirm]');
    if(confirm){
        if(S.customCompanyDraft!==true||window.__tutOpen)return;
        const a=S, units=a.h.concat(a.t);
        if(!units.some(u=>u.model)){infoBox(['Aggiungi almeno un personaggio prima di confermare.']);return;}
        if(units.some(u=>u.name&&!u.model)){infoBox(['Assegna un profilo ai personaggi con un nome prima di confermare.']);return;}
        const issues=window.BCLegality?BCLegality.violations(a):[];
        if(issues.length){infoBox(['Limiti della compagnia','Correggi la composizione prima di confermare.',...BCLegality.explain(issues)]);return;}
        confirmBox('Confermare definitivamente l’armata? Da questo momento valgono le normali regole, i costi e gli avanzamenti. Non potrai tornare alla preparazione libera.',function(){
            if(S!==a||a.customCompanyDraft!==true)return;
            if(!BCAdvancement.confirmInitialCompany(a,save)){toast('Conferma non salvata. Riprova.');return;}
            tab='sum';render();scrollTo(0,0);infoBox(['Armata confermata!','La compagnia è pronta per iniziare la campagna.']);
        });return;
    }
    const lvb=e.target.closest&&e.target.closest('[data-lv]');

    if(lvb){
        const id=lvb.dataset.lv;
        const u=(id[0]==='h'?S.h:S.t)[+id.slice(2)];

        
        if(u&&BCAdvancement.pending(u)>0){

            if(id[0]==='t'){
                BCAdvancement.openTroopAdvancement(u);
                return;
            }

            BCAdvancement.openHeroAdvancement(u);
        }

        return;
    }
 const exb=e.target.closest&&e.target.closest('[data-ex]');if(exb){const k=exb.dataset.ex;BX.has(k)?BX.delete(k):BX.add(k);const op=BX.has(k),y=scrollY;render();const tg=document.querySelector(op?`[data-exw="${k}"]`:`[data-cmp="${k}"]`);if(tg)tg.scrollIntoView({block:'start',behavior:'smooth'});else scrollTo(0,y);return}
 const vwb=e.target.closest&&e.target.closest('[data-vw]');if(vwb){S.bvc=vwb.dataset.vw==='1';const y=scrollY;render();scrollTo(0,y);return}
 const kb=e.target.closest&&e.target.closest('[data-kl]');

if(kb){

    const[k,i,d]=kb.dataset.kl.split('.');
    const u=(k==='h'?S.h:S.t)[+i];

    if(!u)return;

    u.kl=Math.max(0,(+u.kl||0)+(+d));

    if(updateBattleExperience(kb,k,i,u))return;

    const y=scrollY;
    render();
    scrollTo(0,y);
    return;
}

 if(e.target.id==='endb'){confirmBox('Attenzione: i contatori saranno ripristinati e 1xp sarà assegnato a ogni partecipante. Gli xp aggiuntivi saranno calcolati e assegnati in base alle caselle fleggate. Confermare il punteggio di '+((S.sc||[0,0])[0]||0)+' - '+((S.sc||[0,0])[1]||0)+'?',function(){var part=S.h.concat(S.t).filter(function(u){return (u.model||u.name)&&!u.miss});if(!part.some(function(u){return u.bx&&u.bx[3]})){infoBox(["Attenzione scegliere l'MVP prima di concludere la battaglia"]);return}if(battleMvpHolders(S).length!==1){infoBox(['MVP già assegnato a più personaggi.','Seleziona un solo MVP prima di concludere la battaglia.']);return}endBattle()});return}
 if(e.target.id==='afix'){if(S.customCompanyDraft!==true)return;if(pend!=='fix'){pend='fix';render();setTimeout(()=>{if(pend==='fix'){pend='';render()}},3000);return}pend='';const n=audit(S).map(i=>i.clear()).length;render();toast(`Rimosse ${n} voci non valide`);return}
 if(e.target.closest&&e.target.closest('#mbb')){mb=!mb;render();return}
 if(e.target.closest&&e.target.closest('#mcb')){mc=!mc;render();return}
 const inf=e.target.closest&&e.target.closest('[data-inf]');if(inf){if(S.customCompanyDraft!==true)return;S.infl=Math.max(0,(+S.infl||0)+(+inf.dataset.inf));const y=scrollY;render();scrollTo(0,y);return}
const xb=e.target.closest&&e.target.closest('[data-xp]');

if(xb){

    if(S.customCompanyDraft!==true)return;
    const[k,i,d]=xb.dataset.xp.split('.');
    const u=(k==='h'?S.h:S.t)[+i];

    if(!u)return;

    const previous=Math.max(0,parseInt(u.xp)||0);
    const next=Math.max(0,previous+(+d));

    // Skip unnecessary rendering without changing tutorial behavior.
    if(!window.__tutOpen&&
       Number.isFinite(next)&&
       u.xp===next){
        return;
    }

    BCAdvancement.setInitialXP(S,u,next);

    if(updateRosterXP(xb,k,i,u,previous))return;

    const y=scrollY;
    render();
    scrollTo(0,y);
    return;
}

 if(e.target.id==='tgo'){const m=S.tm=S.tm||{run:false,t0:0,acc:0};if(m.run){m.acc=tmNow();m.run=false}else{m.t0=Date.now();m.run=true}render();return}
 if(e.target.id==='trs'){const o=S.tm||{};S.tm={mode:o.mode,dur:o.dur,run:false,t0:0,acc:0,fired:false};render();return}
 const tm=e.target.closest&&e.target.closest('[data-tm]');if(tm){const[a,b]=tm.dataset.tm.split(':'),o=S.tm||{},dur=o.dur||3600000;
  if(a==='mode')S.tm={mode:b,dur,run:false,t0:0,acc:0,fired:false};
  else{const m=S.tm=Object.assign({mode:'down',run:false,t0:0,acc:0},o);m.dur=Math.min(43200000,Math.max(60000,/^[+-]/.test(b)?dur+(+b)*60000:(+b)*60000));if(tmNow()<m.dur)m.fired=false}
  render();return}
 if(e.target.id==='mbtn'){mo=!mo;render();return}
 if(mo&&!(e.target.closest&&e.target.closest('.mn'))){mo=false;render()}
 const bt=e.target.closest&&e.target.closest('[data-bt]');if(bt){
  const[k,i,j,d]=bt.dataset.bt.split('.');let u;
  if(k==='x'){const ex=exFind(i);if(!ex)return;u=exs(i);u.model=ex.model;u.mfw=ex.mfw}else u=(k==='h'?S.h:S.t)[+i];
  if(!u)return;
  u.bt=u.bt||[null,null,null,null];
  const previous=cur(u,k,+j),maximum=mx(u,k,+j);
  u.bt[+j]=Math.max(0,Math.min(maximum,previous+(+d)));
// Selective update for MWF and wounds without death-state transitions.
const mwfCounter=(k==='h'||k==='x')&&/^[012]$/.test(j);

const woundCounter=(k==='h'||k==='t'||k==='x')&&j==='3'&&
    ((previous>0&&u.bt[+j]>0)||
     (previous===0&&u.bt[+j]===0));

if(tab==='bat'&&!window.__tutOpen&&!mo&&
   (mwfCounter||woundCounter)&&
   Number.isFinite(maximum)&&
   Number.isFinite(previous)&&
   Number.isFinite(u.bt[+j])){
   const app=document.getElementById('app'),counter=bt.closest('.cv,.cc');
   const value=counter&&counter.querySelector('em');
   if(app&&app.contains(bt)&&value&&value.textContent===String(previous)){
    const next=String(cur(u,k,+j));
    if(value.textContent!==next)value.textContent=next;
    save();return;
   }
  }
  const y=scrollY;render();scrollTo(0,y);return
 }
 if(e.target.id==='cr'){delete S.c1;delete S.c2;delete S.cAuto;raceTheme(S);render();return}
 const z=e.target.closest&&e.target.closest('[data-zoom]');if(z){const o=document.createElement('div');o.style.cssText='position:fixed;inset:0;background:#000d;z-index:99;display:flex;align-items:center;justify-content:center;padding:16px;cursor:zoom-out';const enlarged=document.createElement('img');enlarged.src=z.src;enlarged.style.cssText='max-width:100%;max-height:100%;border-radius:8px';o.appendChild(enlarged);o.onclick=()=>o.remove();document.body.appendChild(o);return}
 const ac=e.target.closest('[data-act]');
 if(ac){const a=ac.dataset.act;if(a==='pdf'){mo=false;render();doPdf();return}
  if(a==='exp1'||a==='expall'){mo=false;render();doExport(a);return}
  /* COMPACT STORAGE UI */

if(a==='storage'){

    mo=false;
    render();

    if(!window.BCStorageRuntime){

        toast('Gestione archivio non disponibile');
        return;
    }

   if(BCStorageRuntime.active){

    if(window.BCStorageUI){

        BCStorageUI.open().catch(function(err){

            console.error('[STORAGE-UI]',err);

            toast('Gestione archivio non disponibile');
        });

    }else{

        toast('Modulo gestione archivio non disponibile');
    }

    return;
}

    const accepted=confirm(

        'Ottimizzare l\'archivio delle armate?\n\n'+

        'Le fotografie verranno archiviate in IndexedDB.\n'+
        'Il database originale sarà conservato.\n\n'+

        'Prima di continuare assicurati di avere '+
        'un backup JSON completo.\n\n'+

        'L\'applicazione verrà riavviata.'
    );

    if(!accepted)return;

    if(window.BCStorageActivating)return;

    window.BCStorageActivating=true;

    toast('Ottimizzazione archivio in corso...');

    BCStorageRuntime.activate()

        .catch(function(err){

            console.error(
                '[STORAGE-ACTIVATION]',err
            );

            alert(
                'Ottimizzazione non riuscita:\n'+
                (err.message||String(err))
            );

        })

        .finally(function(){

            window.BCStorageActivating=false;
        });

    return;
}

  if(a==='addh'||a==='addt'){if(S.customCompanyDraft!==true)return;a==='addh'?S.h.push(newH()):S.t.push(newT());render();return}if(a==='del'&&pend!=='del'){pend='del';render();setTimeout(()=>{pend='';render()},3000);return}pend='';mo=false;
  if(a==='new'||a==='dup'){const n={id:uid(),name:a==='new'?'Armata '+(DB.list.length+1):army().name+' (copia)',data:a==='new'?fresh():JSON.parse(JSON.stringify(S))};DB.list.push(n);DB.cur=n.id}
  if(a==='del'){if(DB.list.length>1){DB.list=DB.list.filter(x=>x.id!==DB.cur);DB.cur=DB.list[0].id}else army().data=fresh()}
  S=army().data;render();scrollTo(0,0);return}const rm=e.target.closest('[data-rm]');if(rm){const[a,i]=rm.dataset.rm.split('.');if(a==='logo')S.logo='';else if(a==='bg')S.bg='';else if(a==='ex')exs(i).img='';else S[a][i].img='';render();return}

 const dl=e.target.closest('[data-del]');if(dl){if(S.customCompanyDraft!==true)return;const id=dl.dataset.del;if(pend!=='d'+id){pend='d'+id;render();setTimeout(()=>{if(pend==='d'+id){pend='';render()}},3000);return}pend='';const[a,i]=id.split('.');if(!window.__tutOpen&&window.BCLegality){const issues=window.BCLegality.removal(S,a,+i);if(issues.length){render();infoBox(['⚠ Rimozione non consentita','Il modello non è stato rimosso.',...window.BCLegality.explain(issues)]);return}}S[a].splice(+i,1);Object.keys(OP).forEach(k=>{if(k.startsWith(a+'.'))delete OP[k]});render();return}const t=e.target.closest('[data-tab]');if(t){tab=t.dataset.tab;render();scrollTo(0,0)}
 if(e.target.id==='rs'){if(S.customCompanyDraft!==true)return;if(pend!=='rs'){pend='rs';e.target.textContent='Conferma azzeramento?';setTimeout(()=>{pend='';render()},3000)}else{pend='';army().data=S=fresh();render()}}});
/* ==========================================================================
   LOTR Battle Company Roster
   BATTLE CLOCK & APPLICATION LIFECYCLE

   Gestione del timer, degli allarmi e degli aggiornamenti periodici.
   Ottimizzazione delle risorse in primo piano e in background.
   ========================================================================== */

const tick=()=>{const m=S.tm;if(m&&m.run&&m.mode==='down'&&!m.fired&&tmNow()>=(m.dur||3600000)){m.fired=true;save();alarm()}
    if(document.hidden)return;
 const v=document.getElementById('tv');if(v&&m&&m.run){const w=tmView(),r=document.getElementById('rg'),l=document.getElementById('tlb');if(v.textContent!==w.t)v.textContent=w.t;
 if(v.classList&&v.classList.contains('ov')!==w.over)v.classList.toggle('ov',w.over);
 if(r&&r.style){const next=(CIR*(1-w.f)).toFixed(1),prev=r.style.strokeDashoffset;
 if(prev!==next&&(!/^-?\d+(?:\.\d+)?(?:px)?$/.test(prev)||parseFloat(prev)!==Number(next)))r.style.strokeDashoffset=next;
 if(r.classList.contains('ov')!==w.over)r.classList.toggle('ov',w.over)}
 if(l&&l.textContent!==w.l)l.textContent=w.l}};
// Keep the clock responsive while running, with a slower idle fallback.
let appTickHandle=null,appTickDelay=0;
/* BACKGROUND CLOCK OPTIMIZATION */

function syncAppTick(){

    const running=!!(S.tm&&S.tm.run);

    const delay=document.hidden?
        (running?1000:5000):
        (running?250:1000);

    if(appTickHandle!==null&&appTickDelay===delay){
        return;
    }

    if(appTickHandle!==null){
        clearInterval(appTickHandle);
    }

    appTickDelay=delay;

    appTickHandle=setInterval(function(){

        try{
            tick();
        }finally{
            syncAppTick();
        }

    },delay);
}

const appTickRender=window.render;
window.render=function(){try{return appTickRender.apply(this,arguments)}finally{syncAppTick()}};
syncAppTick();
document.addEventListener('visibilitychange',()=>{try{tick()}finally{syncAppTick()}});
render();if(aliasN){save();toast(`Aggiornate ${aliasN} voci rinominate nelle armate salvate`)}
;
/* ----- [CUSTOM-01] MFW-UI ----- */
function mfwStep(i,j,v){v=+v||0;var N=['Might','Will','Fate'][j];
var editable=S.customCompanyDraft===true;
 return '<div class="mfwc"><div class="mfwh">'+N+'</div><div class="mfwrow">'+(editable?'<button type="button" class="mfwb" data-mfw="'+i+'.'+j+'.-1">&#8722;</button>':'')+'<div class="mfwv"><b>'+v+'</b><span>/'+v+'</span></div>'+(editable?'<button type="button" class="mfwb" data-mfw="'+i+'.'+j+'.1">+</button>':'')+'</div></div>';}
