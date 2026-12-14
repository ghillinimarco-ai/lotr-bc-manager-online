/* ----- [15/36] BAT-PATCH v25 ----- */
try{
/*BAT-PATCH v25*/
(function(){
var css=document.createElement('style');
css.textContent='#endb.bigstart{display:block;width:100%;margin:10px 0 6px;padding:16px 20px;font-size:20px;font-weight:800;border-radius:16px;letter-spacing:.03em;text-transform:uppercase;box-shadow:0 8px 22px color-mix(in srgb,var(--ac) 40%,transparent)}#endb.bigstart.running{background:linear-gradient(135deg,#c4162a,#7a1212);color:#fff;border-color:#c4162a}';
document.head.appendChild(css);
function started(){var m=S.tm||{};return !!m.run||tmNow()>0}
function fixBattle(){
var card=document.querySelector('.tm2');var endb=document.getElementById('endb');if(!card||!endb)return;
var vtog=document.querySelector('.vtog');var st=started();
endb.textContent=st?'🏁 Concludi battaglia':'▶ Inizio battaglia';
if(!endb.classList.contains('bigstart'))endb.classList.add('bigstart');
endb.classList.toggle('running',st);
card.after(endb);
if(vtog)endb.after(vtog);
}
var _r=window.render;window.render=function(){var x=_r.apply(this,arguments);fixBattle();return x};
document.addEventListener('click',function(e){
var t=e.target&&e.target.closest?e.target.closest('#endb'):null;if(!t)return;
if(started())return;
e.stopPropagation();e.preventDefault();
var m=S.tm=S.tm||{run:false,t0:0,acc:0,fired:false};
if(!m.run){m.t0=Date.now();m.run=true}
try{save()}catch(err){}
render();
},true);
fixBattle();
})();
}catch(e){console.error('[BAT-PATCH v25]',e)}
;
/* Shared battle reward: custom scenario base replaces official base, not rating bonuses. */
window.BCBattleInfluence=function(m,a,adv){return adv?.customScenario?window.BCCustomScenarios.resolveInfluence(adv.customScenario.definition.influence,m,a):{label:m>a?'Vittoria':m===a?'Pareggio':'Sconfitta',influence:m>a?4:m===a?3:2}};
/* ----- [16/36] SCORE-PATCH v32 ----- */
try{
/*SCORE-PATCH v32*/
(function(){
DB.list.forEach(function(a){if(!Array.isArray(a.data.sc))a.data.sc=[0,0]});
if(!Array.isArray(S.sc))S.sc=[0,0];
function scoreSec(){
if(!Array.isArray(S.sc))S.sc=[0,0];
var m=+S.sc[0]||0,a=+S.sc[1]||0,es;
if(m===0&&a===0&&!S.adv?.customScenario)es='inserisci i punteggi per calcolare l\'esito';
else {const r=window.BCBattleInfluence(m,a,S.adv);es=r.label.toUpperCase()+' · +'+r.influence+' influenza'}
return '<div class="card" style="margin-top:12px"><h3>Punteggio di partita</h3><div class="two"><div><label>Tuo punteggio</label><input data-p="sc.0" data-t="n" type="number" min="0" value="'+m+'"></div><div><label>Punteggio avversario</label><input data-p="sc.1" data-t="n" type="number" min="0" value="'+a+'"></div></div><p class="mu" style="margin:8px 0 0;font-weight:700">Esito: '+es+'</p></div>';
}
window.scoreSec=scoreSec;
var _eb=window.endBattle;
window.endBattle=function(){
var m=+(S.sc&&S.sc[0])||0,a=+(S.sc&&S.sc[1])||0;
var outcome=window.BCBattleInfluence(m,a,S.adv),gain=outcome.influence;
var r=_eb.apply(this,arguments);
S.infl=(+S.infl||0)+gain;
try{save()}catch(e){}
toast('Esito: '+outcome.label+' · +'+gain+' punti influenza');
render();
return r};
render();
})();
}catch(e){console.error('[SCORE-PATCH v32]',e)}
;
/* ----- [17/36] SCORE-UI v33 ----- */
try{
/*SCORE-UI v33*/
(function(){
if(!document.getElementById('sc33css')){var st=document.createElement('style');st.id='sc33css';st.textContent='.scbox{text-align:center}.scbox .stp2{justify-content:center;margin-top:4px}.scbox .stp2 input{width:74px}';document.head.appendChild(st)}
function scoreSec(){
if(!Array.isArray(S.sc))S.sc=[0,0];
var m=+S.sc[0]||0,a=+S.sc[1]||0,es;
if(m===0&&a===0&&!S.adv?.customScenario)es="inserisci i punteggi per calcolare l'esito";
else {const r=window.BCBattleInfluence(m,a,S.adv);es=r.label.toUpperCase()+' · +'+r.influence+' influenza'}
return '<div class="card" style="margin-top:12px"><h3>Punteggio di partita</h3><div class="two">'+
'<div class="scbox"><label>Tuo punteggio</label><div class="stp2"><button class="btn" data-sc="0.-1" aria-label="Meno">−</button><input data-p="sc.0" data-t="n" type="number" min="0" value="'+m+'"><button class="btn" data-sc="0.1" aria-label="Più">+</button></div></div>'+
'<div class="scbox"><label>Punteggio avversario</label><div class="stp2"><button class="btn" data-sc="1.-1" aria-label="Meno">−</button><input data-p="sc.1" data-t="n" type="number" min="0" value="'+a+'"><button class="btn" data-sc="1.1" aria-label="Più">+</button></div></div>'+
'</div><p class="mu" style="margin:8px 0 0;font-weight:700">Esito: '+es+'</p></div>';
}
window.scoreSec=scoreSec;
/* SCORE COUNTER OPTIMIZATION */

function updateBattleScore(button){

    if(tab!=='bat'||window.__tutOpen||mo){
        return false;
    }

    var app=document.getElementById('app');
    var card=button.closest('.card');

    if(!app||!app.contains(button)||!card){
        return false;
    }

    var mine=card.querySelector('input[data-p="sc.0"]');
    var opponent=card.querySelector('input[data-p="sc.1"]');
    var result=card.querySelector('p.mu');

    if(!mine||!opponent||!result){
        return false;
    }

    var m=+S.sc[0]||0;
    var a=+S.sc[1]||0;

    if(!Number.isFinite(m)||!Number.isFinite(a)){
        return false;
    }

    var es;

    if(m===0&&a===0&&!S.adv?.customScenario){
        es="inserisci i punteggi per calcolare l'esito";
    }else{
        const r=window.BCBattleInfluence(m,a,S.adv);
        es=r.label.toUpperCase()+' · +'+r.influence+' influenza';
    }

    if(mine.value!==String(m)){
        mine.value=String(m);
    }

    if(opponent.value!==String(a)){
        opponent.value=String(a);
    }

    var label='Esito: '+es;

    if(result.textContent!==label){
        result.textContent=label;
    }

    save();

    return true;
}

document.addEventListener('click',function(e){

    var b=e.target&&e.target.closest?
        e.target.closest('[data-sc]'):null;

    if(!b)return;

    var q=b.dataset.sc.split('.');
    var i=+q[0];
    var d=+q[1];

    if(!Array.isArray(S.sc)){
        S.sc=[0,0];
    }

    S.sc[i]=Math.max(0,(+S.sc[i]||0)+d);

    if(updateBattleScore(b))return;

    render();

},false);
render();
})();
}catch(e){console.error('[SCORE-UI v33]',e)}
;
