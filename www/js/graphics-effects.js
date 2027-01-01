/* ----- [29/36] ANIM v49 ----- */
try{
/*ANIM v49*/
(function(){
/* CSS extracted to css/effects.css: anim49css */
var lastTab=null,lastBC=null,lastXP=null,lastBVC=null;
function animateIn(app){app.classList.remove('anim-in');void app.offsetWidth;app.classList.add('anim-in');clearTimeout(window.__a48t);window.__a48t=setTimeout(function(){app.classList.remove('anim-in')},1400)}
function xpSig(){try{return S.h.concat(S.t).map(function(u){return u.xp||0}).join(',')}catch(e){return ''}}
/* XP ANIMATION API */

function syncXPAnimation(app){

    if(!app)return;

    var xs=xpSig();

    if(xs===lastXP)return;

    if(lastXP!==null){

        app.classList.remove('xp-anim');

        void app.offsetWidth;

        app.classList.add('xp-anim');

        clearTimeout(window.__xp48t);

        window.__xp48t=setTimeout(function(){
            app.classList.remove('xp-anim');
        },1300);
    }

    lastXP=xs;
}

window.__syncXPAnimation=function(){
    syncXPAnimation(document.getElementById('app'));
};

var _r=window.render;window.render=function(){var x=_r.apply(this,arguments),animated=false;
try{
var app=document.getElementById('app');
if(app){
if(typeof tab!=='undefined'&&tab!==lastTab){lastTab=tab;animateIn(app);animated=true}
var bc=S?S.bc:null;
if(bc!==lastBC){if(lastBC!==null){document.body.classList.add('xfade');clearTimeout(window.__x48t);window.__x48t=setTimeout(function(){document.body.classList.remove('xfade')},900)}lastBC=bc}
syncXPAnimation(app);
}
}catch(e){}
try{
var viewApp=document.getElementById('app');
if(viewApp){
var bvc=!!(S&&S.bvc);
if(bvc!==lastBVC){
if(lastBVC!==null&&!animated)animateIn(viewApp);
lastBVC=bvc;
}
}
}catch(e){}
return x};
if(typeof infoBox==='function'){var _ib=window.infoBox;window.infoBox=function(){var r=_ib.apply(this,arguments);setTimeout(function(){var mbs=document.querySelectorAll('.mdl .mb');var mb=mbs[mbs.length-1];if(mb&&/insufficienti|scegliere l'MVP/i.test(mb.textContent||'')){mb.classList.remove('shake48');void mb.offsetWidth;mb.classList.add('shake48')}},0);return r}}
})();
}catch(e){console.error('[ANIM v49]',e)}
;
/* ANIM-VIEW v50: integrated into ANIM v49; shared anim-in timer. */
/* ----- [31/36] FACTION-ANIM v52 ----- */
try{
/*FACTION-ANIM v52*/
(function(){
/* CSS extracted to css/effects.css: anim52css */
/* GRAPHICS CLASS OPTIMIZATION */

function tag(){

    try{

        var bc=(typeof S!=='undefined'&&S)?
            (S.bc||''):'';

        var mode=bc==='Mordor'?
            'mordor':(bc?'other':'base');

        if(document.body.getAttribute('data-th')!==mode){
            document.body.setAttribute('data-th',mode);
        }

        var csv=document.querySelector('header svg');

        var ban=document.querySelector('.ban')||
            document.querySelector('.banner')||
            document.querySelector('#ban')||
            document.querySelector('header [class*="ban"]');

        var teng=document.querySelector('[class*="teng"]');

        var targets={
            f52spin:mode==='base'?csv:null,
            f52beat:mode==='mordor'?csv:null,
            f52glow:mode==='mordor'&&csv?
                csv.parentElement:null,
            f52ban:ban,
            f52teng:teng
        };

        var classes=Object.keys(targets);

        var existing=document.querySelectorAll(
            '.f52spin,.f52beat,.f52glow,.f52ban,.f52teng'
        );

        // Remove classes only from obsolete targets.
        for(var i=0;i<existing.length;i++){

            var el=existing[i];

            for(var j=0;j<classes.length;j++){

                var cls=classes[j];

                if(el!==targets[cls]&&
                   el.classList.contains(cls)){

                    el.classList.remove(cls);
                }
            }
        }

        // Add only missing classes.
        for(var k=0;k<classes.length;k++){

            var name=classes[k];
            var target=targets[name];

            if(target&&!target.classList.contains(name)){
                target.classList.add(name);
            }
        }

    }catch(e){}
}

var _r=window.render;window.render=function(){var x=_r.apply(this,arguments);tag();return x};
tag();
})();
}catch(e){console.error('[FACTION-ANIM v52]',e)}
;
/* ----- [32/36] FACTION-ANIM v53 ----- */
try{
/*FACTION-ANIM v53*/
(function(){
/* CSS extracted to css/effects.css: anim53css */
function clear53(){
var els=document.querySelectorAll('.f53ring,.f53pulse,.f52spin');
for(var i=0;i<els.length;i++){els[i].classList.remove('f53ring','f53pulse','f52spin')}
}
function richGroup(svg){
var gs=svg.querySelectorAll('g'),best=null,n=0;
for(var i=0;i<gs.length;i++){var c=gs[i].querySelectorAll('*').length;if(c>n){n=c;best=gs[i]}}
return (best&&n>=6)?best:null;
}
function bg53(){
var o=document.getElementById('f53bg');
var pseudo='';
try{pseudo=getComputedStyle(document.body,'::before').backgroundImage||''}catch(e){}
if(/data:image\/svg/.test(pseudo)){

    if(o&&o.style.display!=='none'){
        o.style.display='none';
    }

    return;
}

if(o){

    if(o.style.display!==''){
        o.style.display='';
    }

    if(o.dataset.rest!=null){

        var background=o.dataset.rest||'none';

        if(document.body.style.backgroundImage!==background){
            document.body.style.backgroundImage=background;
        }
    }

    return;
}

var bi='';
try{bi=getComputedStyle(document.body).backgroundImage||''}catch(e){}
var m=bi.match(/url\([^)]*data:image\/svg[^)]*\)/);
if(!m)return;
var rest=bi.split(m[0]).join('').replace(/^,\s*/,'').replace(/,\s*$/,'');
var d=document.createElement('div');d.id='f53bg';
d.dataset.rest=rest;
d.style.cssText='position:fixed;inset:0;z-index:-1;pointer-events:none;background-image:'+m[0]+';background-position:center;background-size:contain;background-repeat:no-repeat';
document.body.appendChild(d);
document.body.style.backgroundImage=rest||'none';
}
function tag53(){
try{
clear53();
var mode=document.body.getAttribute('data-th')||'';
if(mode==='base'){
var host=document.querySelector('header svg')||document.querySelector('#crest svg')||document.querySelector('.cr svg');
var container=null;
if(!host){
container=document.querySelector('#crest')||document.querySelector('.cr')||document.querySelector('header [class*="crest"]');
if(container)host=container.querySelector('svg');
}
if(host){
var g=richGroup(host);
if(g)g.classList.add('f53ring');
else (container||host.parentElement||host).classList.add('f53pulse');
}else if(container){container.classList.add('f53pulse')}
bg53();
}else{
var o=document.getElementById('f53bg');

if(o&&o.style.display!=='none'){
    o.style.display='none';
}

if(document.body.style.backgroundImage!==''){
    document.body.style.backgroundImage='';
}

}
}catch(e){}
}
var _r=window.render;window.render=function(){var x=_r.apply(this,arguments);tag53();return x};
tag53();
})();
}catch(e){console.error('[FACTION-ANIM v53]',e)}
;
/* ----- [33/36] RING-FORENSIC v59 ----- */
try{
/*RING-FORENSIC v59*/
(function(){
/* CSS extracted to css/effects.css: anim59css */
var EXCL='nav,button,label,.tm2,.mn,.mdl,.stp2,.hlc,.card,.cmpc,.brow,.vtog';
function hasRing(s){return /url\(\s*(["']?)(data:image\/svg|blob:)/.test(s||'')}
function urlOf(s){var m=(s||'').match(/url\(\s*(["']?)([^)"']+)\1\s*\)/);return m?m[2]:''}
function escRe(s){return String(s).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}
function richGroup(svg){var gs=svg.querySelectorAll('g'),best=null,n=0;for(var i=0;i<gs.length;i++){var c=gs[i].querySelectorAll('*').length;if(c>n){n=c;best=gs[i]}}return (best&&n>=6)?best:null}
function bigSquare(el){var r=el.getBoundingClientRect();if(r.width<120||r.height<120)return false;return !(r.width/r.height>2.2||r.height/r.width>2.2)}
function pathOf(el){var parts=[];var n=el;while(n&&n.nodeType===1&&n!==document.documentElement){var i=1;var s=n.previousElementSibling;while(s){s=s.previousElementSibling;i++}parts.unshift(n.tagName.toLowerCase()+':nth-child('+i+')');n=n.parentElement}return 'html>'+parts.join('>')}
function lab(el){return el.tagName.toLowerCase()+((el.className&&typeof el.className==='string')?'.'+el.className.split(' ')[0]:'')}
var DESC=null,ov=null,report='',tick=0;
function scan(){
var out={crest:null,bg:null};var rep=[];
var svgs=document.querySelectorAll('svg');
for(var i=0;i<svgs.length;i++){var el=svgs[i];if(el.closest&&el.closest(EXCL))continue;var r=el.getBoundingClientRect();if(r.width<80||r.height<80)continue;
var g=richGroup(el);
if(r.width>=300&&r.height>=300){rep.push('svg-big:'+Math.round(r.width));if(!out.bg)out.bg={type:'svg',path:pathOf(el),group:!!g};continue}
if(!out.crest){if(g){out.crest={type:'group',path:pathOf(el)};rep.push('svg-crest')}else if(bigSquare(el)){out.crest={type:'pulse',path:pathOf(el)};rep.push('svg-crest-pulse')}}
}
var imgs=document.querySelectorAll('img');
for(var j=0;j<imgs.length;j++){var im=imgs[j];if(!/data:image\/svg|blob:/.test(im.src||''))continue;if(im.closest&&im.closest(EXCL))continue;var r2=im.getBoundingClientRect();if(r2.width<80||r2.height<80)continue;
if(r2.width>=300&&r2.height>=300){rep.push('img-big:'+Math.round(r2.width));if(!out.bg)out.bg={type:'img',path:pathOf(im)};continue}
if(!out.crest&&bigSquare(im)){out.crest={type:'pulse',path:pathOf(im)};rep.push('img-crest')}
}
var all=document.querySelectorAll('body *');
for(var k=0;k<all.length;k++){var el2=all[k];if(el2.closest&&el2.closest(EXCL))continue;
var cs=getComputedStyle(el2);
var layers=[['background',cs.backgroundImage],['mask',(cs.maskImage||cs.webkitMaskImage||'')]];
for(var p=0;p<2;p++){
if(hasRing(layers[p][1])){var r3=el2.getBoundingClientRect();rep.push('el-'+layers[p][0]+':'+lab(el2)+':'+Math.round(r3.width));
if(!out.bg&&(Math.max(r3.width,r3.height)>=250||cs.position==='fixed'||cs.position==='absolute')){
out.bg={type:'el',prop:layers[p][0],path:pathOf(el2),url:urlOf(layers[p][1]),pos:cs.backgroundPosition,size:cs.backgroundSize,rep:cs.backgroundRepeat,maskpos:(cs.webkitMaskPosition||cs.maskPosition||'center'),masksize:(cs.webkitMaskSize||cs.maskSize||'contain'),bgcol:cs.backgroundColor};
}}}
var ps=[[getComputedStyle(el2,'::before'),'::before'],[getComputedStyle(el2,'::after'),'::after']];
for(var q=0;q<2;q++){var csp=ps[q][0],pn=ps[q][1];var hit=null;
if(hasRing(csp.backgroundImage))hit='background';
else if(hasRing(csp.maskImage||csp.webkitMaskImage||''))hit='mask';
else if(/url\(/.test(csp.content||''))hit='content';
if(hit){var r4=el2.getBoundingClientRect();rep.push('pseudo'+pn+'-'+hit+':'+lab(el2)+':'+Math.round(r4.width));
if(!out.bg)out.bg={type:'pseudo',pseudo:pn,prop:hit,path:pathOf(el2)};
}}
}
report=rep.join(' | ')||'none';
try{window.__ringReport=report}catch(e){}
return out;
}
function makeOv(b){
if(ov)return ov;
ov=document.createElement('div');ov.id='f59bgov';
if(b.prop==='mask'){
ov.style.cssText='position:fixed;inset:0;z-index:-1;pointer-events:none;background:'+b.bgcol+';mask-image:url("'+b.url+'");-webkit-mask-image:url("'+b.url+'");mask-position:'+b.maskpos+';-webkit-mask-position:'+b.maskpos+';mask-size:'+b.masksize+';-webkit-mask-size:'+b.masksize+';mask-repeat:no-repeat;-webkit-mask-repeat:no-repeat';
}else{
ov.style.cssText='position:fixed;inset:0;z-index:-1;pointer-events:none;background-image:url("'+b.url+'");background-position:'+b.pos+';background-size:'+b.size+';background-repeat:'+b.rep;
}
ov.classList.add('f59spinbg');
document.body.appendChild(ov);
return ov;
}
function apply(){
try{
var old=document.querySelectorAll('.f59spin,.f59spinbg,.f59osc,.f59glow,.f57spin,.f57spinbg,.f57osc,.f57glow,.f56spin,.f56spinbg,.f55spin,.f55spinbg,.f54spin,.f54spinbg');
for(var i=0;i<old.length;i++){old[i].classList.remove('f59spin','f59spinbg','f59osc','f59glow','f57spin','f57spinbg','f57osc','f57glow','f56spin','f56spinbg','f55spin','f55spinbg','f54spin','f54spinbg')}
var mode=document.body.getAttribute('data-th')||'';
if(ov)ov.style.display=(mode==='base')?'':'none';
if(mode!=='base'){var ph=document.getElementById('f59host');if(ph)ph.removeAttribute('id');return}
tick++;
if(!DESC||(!DESC.bg&&tick%25===0)){DESC=scan()}
if(DESC&&DESC.crest){var ce=document.querySelector(DESC.crest.path);
if(ce){if(DESC.crest.type==='group'){var g=richGroup(ce);(g||ce).classList.add('f59spin')}else{ce.classList.add('f59osc');ce.classList.add('f59glow')}}}
if(DESC&&DESC.bg){var B=DESC.bg;
if(B.type==='svg'){var se=document.querySelector(B.path);if(se){var gg=richGroup(se);(gg||se).classList.add('f59spinbg');}}
else if(B.type==='img'){var ie=document.querySelector(B.path);if(ie){ie.classList.add('f59spinbg');}}
else if(B.type==='pseudo'){var he=document.querySelector(B.path);if(he){he.id='f59host';}}
else if(B.type==='el'){var ho=document.querySelector(B.path);
if(ho){makeOv(B);ov.style.display='';
var cs2=getComputedStyle(ho);
if(B.prop==='background'){var bi=cs2.backgroundImage;var rest=bi.replace(new RegExp('url\\(\\s*["\']?'+escRe(B.url)+'["\']?\\s*\\)[^,]*'),'').replace(/^,\s*/,'').replace(/,\s*$/,'');ho.style.setProperty('background-image',rest||'none','important')}
else{ho.style.setProperty('mask-image','none','important');ho.style.setProperty('-webkit-mask-image','none','important')}
}}
}
}catch(e){}
}
var _r=window.render;window.render=function(){var x=_r.apply(this,arguments);apply();return x};
apply();
})();
}catch(e){console.error('[RING-FORENSIC v59]',e)}
;
/* ----- [34/36] THEME-RESTORE v61 ----- */
try{
/*THEME-RESTORE v61*/
(function(){
var GOLD={'--ac':'#d9a31e','--ac2':'#f2d488','--c1':'#e2a72e','--c2':'#c85a17','--on':'#1a1206'};
function sync(){
try{
var bc=(typeof S!=='undefined'&&S)?(S.bc||''):'';
var els=[document.documentElement,document.body];
var t,k,el;
if(!bc){
for(t=0;t<2;t++){if(!els[t])continue;for(k in GOLD){var st=els[t].style;if(st.getPropertyValue(k)!==GOLD[k]||st.getPropertyPriority(k)!=='important'){st.setProperty(k,GOLD[k],'important')}}}
}else{
for(t=0;t<2;t++){if(!els[t])continue;for(k in GOLD){el=els[t];var v=el.style.getPropertyValue(k);if(v&&v.trim()===GOLD[k]){el.style.removeProperty(k)}}}
}
}catch(e){}
}
var _r=window.render;window.render=function(){var x=_r.apply(this,arguments);sync();return x};
sync();
})();
}catch(e){console.error('[THEME-RESTORE v61]',e)}
;
/* ----- [35/36] MENU-INITIAL v78 ----- */
try{
/*MENU-INITIAL v78*/
(function(){
/* CSS extracted to css/effects.css: anim78css */
function norm(s){return String(s==null?'':s).replace(/\s+/g,' ').trim()}
var P={'Gestione BC':1,'Battaglia':1};
function cntP(node){var s=norm(node.textContent),c=0;for(var k in P){if(s.indexOf(k)>=0)c++}return c}
function fixSpacing(){
try{
var tiles=document.querySelector('.tiles');
var ban=document.querySelector('.ban')||document.querySelector('header');
if(!tiles||!ban)return;
var tr=tiles.getBoundingClientRect();
var br=ban.getBoundingClientRect();
var gapTop=tr.top-br.bottom;
if(!(gapTop>0))return;
var under=tiles.nextElementSibling,ut=null;
while(under){
var cs=getComputedStyle(under);
if(cs.display!=='none'&&under.offsetHeight>0){ut=under.getBoundingClientRect().top;break}
under=under.nextElementSibling;
}
if(ut==null)return;
var curGap=ut-tr.bottom;
var deficit=gapTop-curGap;
if(deficit>1){tiles.style.marginBottom=Math.round(deficit)+'px'}
}catch(e){}
}
function sync(){
try{
var stale=document.querySelectorAll('.hid78,.hid77,.hid76,.hid75c,.hid75b,.hid75');
for(var i=0;i<stale.length;i++){stale[i].classList.remove('hid78','hid77','hid76','hid75c','hid75b','hid75')}
var t0=document.querySelector('.tiles');if(t0)t0.style.marginBottom='';
var hasBC=(typeof S!=='undefined'&&S&&S.bc);
if(hasBC)return;
var all=document.querySelectorAll('body *');
for(var j=0;j<all.length;j++){
var el=all[j];var t=norm(el.textContent);
if(!P[t])continue;
var cur=el;
while(cur.parentElement&&cur.parentElement!==document.body&&cntP(cur.parentElement)===1){cur=cur.parentElement}
cur.classList.add('hid78');
}
var hls=document.querySelectorAll('.hl');
for(var m=0;m<hls.length;m++){
if(hls[m].querySelector('.hlc'))hls[m].classList.add('hid78');
}
fixSpacing();
}catch(e){}
}
var _r=window.render;window.render=function(){var x=_r.apply(this,arguments);sync();return x};
setTimeout(sync,300);
sync();
})();
}catch(e){console.error('[MENU-INITIAL v78]',e)}
;
/* ----- [36/36] MORDOR-SELECTIVE-OFF v81 ----- */
try{
/*MORDOR-SELECTIVE-OFF v81*/
(function(){
/* CSS extracted to css/effects.css: mordor81css */
})();
}catch(e){console.error('[MORDOR-SELECTIVE-OFF v81]',e)}

/* Virtual dice: shared by advancement and injury dialogs. */
(function(){
    'use strict';
    const pips=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
    function randomD6(){
        if(window.crypto&&window.crypto.getRandomValues){
            const x=new Uint8Array(1);
            do{window.crypto.getRandomValues(x)}while(x[0]>=252);
            return x[0]%6+1;
        }
        return Math.floor(Math.random()*6)+1;
    }
    const DICE_ROLL_MS=3000;
    // Orient a conventional D6 (opposite faces total seven) with the actual
    // result on top. The final camera tilt makes that top face dominant.
    function diceFaceValues(value){
        const sides=[[0,0],[2,3],[6,3],[2,6],[2,1],[1,3],[5,3]];
        const [front,right]=sides[value];
        return {top:value,bottom:7-value,front,back:7-front,right,left:7-right};
    }
    function cubeMarkup(value){
        return Object.entries(diceFaceValues(value)).map(([side,n])=>{
            const dots=pips[n].map(i=>'<circle cx="'+(16+(i%3)*24)+'" cy="'+(16+Math.floor(i/3)*24)+'" r="6" fill="currentColor"/>').join('');
            return '<span class="bc-dice-face bc-dice-'+side+'" data-face="'+n+'"><svg viewBox="0 0 80 80" aria-hidden="true">'+dots+'</svg></span>';
        }).join('');
    }
    function rollValues(inputs,previous,random=randomD6,options={}){
        if(previous)return previous;
        if(!options.distinct)return inputs.map(f=>Array.from({length:f.count},random));
        const used=new Set(options.excluded||[]);
        return inputs.map(f=>{
            // Rejection sampling preserves the 2D6 distribution conditional on a different total.
            for(let attempt=0;attempt<128;attempt++){
                const faces=Array.from({length:f.count},random),sum=faces.reduce((a,b)=>a+b,0);
                if(!used.has(sum)){used.add(sum);return faces;}
                options.onRepeat?.(f.index,sum);
            }
            throw Error('Impossibile ottenere un risultato diverso. Riprova.');
        });
    }
    function scheduleDiceFinish(clock,finish){
        return clock.setTimeout(finish,DICE_ROLL_MS);
    }
    // Retain original selects as the single source of truth for rules and tutorial.
    function manualRollPicker(input,count){
        if(!input||!/^bc(?:TroopRoll|HeroRoll\d+)$/.test(input.id)||input.tagName!=='SELECT'||input.closest('.bc-roll-picker'))return;
        const wrap=document.createElement('section');wrap.className='bc-roll-picker';
        const title=document.createElement('section');title.className='bc-roll-heading';
        const label=document.createElement('span');label.textContent='Risultato '+(count===1?'D6':'2D6');
        const output=document.createElement('output');output.setAttribute('aria-live','polite');title.append(label,output);
        const grid=document.createElement('section');grid.className='bc-roll-grid';grid.dataset.diceCount=String(count);
        grid.setAttribute('role','group');grid.setAttribute('aria-label',label.textContent);
        const buttons=[];
        for(const option of input.options){
            const n=Number(option.value);
            if(!option.value||option.disabled||!Number.isInteger(n)||n<count||n>count*6)continue;
            const key=document.createElement('button');key.type='button';key.className='bc-roll-key';key.dataset.rollValue=String(n);
            key.setAttribute('aria-label','Risultato '+n);
            if(count===1){
                const dots=pips[n].map(i=>'<circle cx="'+(16+(i%3)*24)+'" cy="'+(16+Math.floor(i/3)*24)+'" r="6" fill="currentColor"/>').join('');
                key.innerHTML='<svg viewBox="0 0 80 80" aria-hidden="true">'+dots+'</svg>'+(n===6?'<small>★ EROE</small>':'');
            }else key.textContent=String(n);
            key.addEventListener('click',()=>{if(input.disabled||option.disabled)return;input.value=String(n);sync();input.dispatchEvent(new Event('change',{bubbles:true}));});
            buttons.push(key);grid.appendChild(key);
        }
        if(!buttons.length)return;
        function sync(){output.textContent=input.value||'—';buttons.forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.rollValue===input.value));b.disabled=input.disabled||Array.from(input.options).some(o=>o.value===b.dataset.rollValue&&o.disabled);});}
        input.before(wrap);wrap.append(title,grid,input);input.classList.add('bc-roll-native');input.tabIndex=-1;input.setAttribute('aria-hidden','true');
        input.addEventListener('change',sync);input._bcSyncRoll=sync;sync();
    }
    function attach(parent,fields,options={}){
        if(!parent)return;
        const inputs=fields.map((f,i)=>({input:parent.querySelector(f.selector),count:f.count,index:i})).filter(f=>f.input);
        inputs.forEach(f=>manualRollPicker(f.input,f.count));
        if((window.__tutOpen&&window.__tutChapter!=='battle')||parent.querySelector('.bc-dice-trigger'))return;
        if(!inputs.length)return;
        const box=parent.querySelector('.mb');
        if(!box)return;
        const wrap=document.createElement('section');
        wrap.className='bc-dice-launcher';
        const launch=document.createElement('button');
        launch.type='button';
        launch.className='btn bc-dice-trigger';
        launch.textContent=parent.id==='bcHeroAdvanceModal'||parent.id==='bcTroopModal'?'⚄ Lancia i dadi':'⚄ Dadi virtuali';
        wrap.appendChild(launch);
        // Insert as a direct full-width child of the dialog, not inside a flex paragraph.
        const confirm=box.querySelector('[data-a="dice"]')||box.querySelector('[data-hero-advance="confirm-rolls"],[data-troop-advance="roll"],[data-a="ok"]');
        if(!confirm)return;
        let anchor=confirm;
        while(anchor&&anchor.parentElement!==box)anchor=anchor.parentElement;
        const footer=box.querySelector('.bc-advance-footer');
        if(footer){footer.appendChild(launch);}else if(parent.id==='advMdl'&&confirm.dataset.a==='dice'&&anchor){box.insertBefore(wrap,anchor.nextSibling);}else{box.insertBefore(wrap,anchor||null);}
        // Cancelling/reopening this launcher cannot generate another outcome for the same roll.
        let savedRoll=null,savedRepeats=[];
        launch.addEventListener('click',e=>{
            e.stopPropagation();
            if(document.getElementById('bcDiceModal')||!parent.isConnected)return;
            const overlay=document.createElement('div');
            overlay.id='bcDiceModal';
            overlay.className='mdl';
            overlay.innerHTML='<section class="mb bc-dice-modal" role="dialog" aria-modal="true" aria-labelledby="bcDiceTitle">'+
                '<h3 id="bcDiceTitle">Dadi virtuali</h3>'+
                '<p class="bc-dice-intro">'+(inputs.length>1?(inputs.every(f=>f.count===1)?'Due tiri da D6':'Due tiri da 2D6'):inputs[0].count===2?'Tiro da 2D6':'Tiro da D6')+'</p>'+
                '<section class="bc-dice-stage"></section>'+
                '<p class="bc-dice-result" role="status" aria-live="polite"></p>'+
                '<section class="bc-dice-actions"><button type="button" class="btn" data-dice="close">Annulla</button><button type="button" class="btn pri" data-dice="use" hidden>Usa risultati</button></section></section>';
            document.body.appendChild(overlay);
            const stage=overlay.querySelector('.bc-dice-stage');
            const result=overlay.querySelector('.bc-dice-result');
            const use=overlay.querySelector('[data-dice="use"]');
            const close=overlay.querySelector('[data-dice="close"]');
            let values=null,busy=false,timer=null,frame=null;
            const reduced=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
            const totals=[];
            function draw(data){
                stage.replaceChildren();
                stage.style.setProperty('--bc-dice-duration',DICE_ROLL_MS+'ms');
                stage.classList.add('is-preparing');
                if(reduced)stage.classList.add('is-reduced');
                data.forEach((v,i)=>{
                    const group=document.createElement('section');
                    group.className='bc-dice-group';
                    const title=document.createElement('strong');
                    title.textContent=fields.length>1?'Tiro '+(inputs[i].index+1):'Risultato';
                    group.appendChild(title);
                    const row=document.createElement('section');
                    row.className='bc-dice-row';
                    v.forEach((n,j)=>{
                        const cell=document.createElement('span');
                        cell.className='bc-dice-cell';
                        cell.setAttribute('aria-hidden','true');
                        // Opposing throws and different spins suggest independent
                        // bounces and recoil; these are purely visual trajectories.
                        const dir=(j+i)%2===0?-1:1;
                        cell.style.setProperty('--throw-x',(dir*(38+((i+j)%3)*8))+'px');
                        cell.style.setProperty('--recoil-x',(-dir*9)+'px');
                        cell.style.setProperty('--yaw',(dir*(23+(i%2)*8))+'deg');
                        cell.style.setProperty('--spin-x',(dir*(1080+j*360))+'deg');
                        cell.style.setProperty('--spin-y',(-dir*(720+i*360))+'deg');
                        cell.style.setProperty('--spin-z',(dir*360)+'deg');
                        cell.innerHTML='<span class="bc-dice-shadow"></span><span class="bc-dice-flight"><span class="bc-dice-cube">'+cubeMarkup(n)+'</span></span>';
                        row.appendChild(cell);
                    });
                    group.appendChild(row);
                    const total=document.createElement('strong');
                    total.className='bc-dice-total';
                    total.textContent='…';
                    totals.push(total);
                    group.appendChild(total);
                    stage.appendChild(group);
                });
            }
            function dismiss(){
                if(frame!==null){window.cancelAnimationFrame(frame);frame=null;}
                if(timer!==null){window.clearTimeout(timer);timer=null;}
                overlay.remove();
                if(launch.isConnected)launch.focus();
            }
            function roll(){
                if(busy)return;
                busy=true;values=null;use.hidden=true;use.disabled=true;
                result.textContent='Lancio in corso…';
                let final;
                try{
                    final=savedRoll=rollValues(inputs,savedRoll,randomD6,{...options,onRepeat:(index,total)=>savedRepeats.push({index,total})});
                }catch(error){busy=false;result.textContent=error.message;return;}
                const finish=()=>{
                    timer=null;
                    if(!overlay.isConnected)return;
                    values=final;
                    stage.classList.remove('is-preparing','is-rolling');
                    stage.classList.add('is-settled');
                    values.forEach((v,i)=>{totals[i].textContent=(v.length>1?v.join(' + ')+' = ':'')+v.reduce((a,b)=>a+b,0);});
                    result.textContent=(savedRepeats.length?'Risultati uguali: '+savedRepeats.length+' '+(savedRepeats.length===1?'tiro ripetuto':'tiri ripetuti')+' automaticamente. ':'')+'Risultati pronti. Premi Usa risultati per confermare il tiro.';
                    busy=false;use.hidden=false;use.disabled=false;
                };
                draw(final);
                // Begin the CSS animation and the 3 s clock in the same frame.
                // Reduced motion still waits for the full duration, without tumbling.
                frame=window.requestAnimationFrame(()=>{
                    frame=null;
                    if(!overlay.isConnected)return;
                    stage.classList.remove('is-preparing');
                    stage.classList.add('is-rolling');
                    timer=scheduleDiceFinish(window,finish);
                });
            }
            overlay.addEventListener('click',e=>e.stopPropagation());
            close.addEventListener('click',dismiss);
            use.addEventListener('click',()=>{
                if(!values||busy||!parent.isConnected||!confirm.isConnected||confirm.disabled)return;
                inputs.forEach((f,i)=>{f.input.value=String(values[i].reduce((a,b)=>a+b,0));f.input._bcSyncRoll?.();});
                values=null;savedRoll=null;savedRepeats=[];
                use.disabled=true;
                dismiss();
                // Reuse the original confirmation handler, including all validation and mandatory rerolls.
                if(window.__tutChapter==='battle'&&parent.id==='advMdl'&&confirm.dataset.a==='dice')parent.dataset.tutorialDiceReady='1';
                confirm.click();
            });
            close.focus();
            roll();
        });
    }
    // Shared rolls already have authoritative faces. This presenter never generates another roll.
    function showShared(faces,label,onClose,options={}){
        const values=Array.from(faces||[],Number);
        if(!values.length||values.length>12||values.some(n=>!Number.isInteger(n)||n<1||n>6)||document.getElementById('bcDiceModal'))return null;
        const overlay=document.createElement('div');
        overlay.id='bcDiceModal';overlay.className='mdl bc-shared-roll-modal';
        overlay.innerHTML='<section class="mb bc-dice-modal" role="dialog" aria-modal="true" aria-labelledby="bcDiceTitle"><h3 id="bcDiceTitle">Dadi virtuali condivisi</h3><p class="bc-dice-intro"></p><section class="bc-dice-stage"><section class="bc-dice-group"><section class="bc-dice-row"></section><strong class="bc-dice-total">…</strong></section></section><p class="bc-dice-result" role="status" aria-live="polite">Lancio in corso…</p><section class="bc-dice-actions"><button type="button" class="btn pri" data-dice="close" disabled>Chiudi</button></section></section>';
        document.body.appendChild(overlay);
        if(options.scenario)overlay.querySelector('#bcDiceTitle').textContent='Dadi virtuali · Scenario';
        overlay.querySelector('.bc-dice-intro').textContent=label+' · '+values.length+' D6';
        const stage=overlay.querySelector('.bc-dice-stage'),row=overlay.querySelector('.bc-dice-row'),total=overlay.querySelector('.bc-dice-total'),result=overlay.querySelector('.bc-dice-result'),close=overlay.querySelector('[data-dice="close"]');
        stage.classList.add('is-preparing');
        if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)stage.classList.add('is-reduced');
        stage.style.setProperty('--bc-dice-duration',DICE_ROLL_MS+'ms');
        for(const [j,n] of values.entries()){
            const cell=document.createElement('span'),dir=j%2===0?-1:1;
            cell.className='bc-dice-cell';cell.setAttribute('aria-hidden','true');
            for(const [k,v] of Object.entries({'--throw-x':dir*(24+j%3*5)+'px','--recoil-x':-dir*9+'px','--yaw':dir*23+'deg','--spin-x':dir*(1080+j*90)+'deg','--spin-y':-dir*720+'deg','--spin-z':dir*360+'deg'}))cell.style.setProperty(k,v);
            cell.innerHTML='<span class="bc-dice-shadow"></span><span class="bc-dice-flight"><span class="bc-dice-cube">'+cubeMarkup(n)+'</span></span>';
            if(options.scenario){const caption=document.createElement('small');caption.className='bc-scenario-die-caption';caption.textContent=j===0?'Tabella':'Risultato';cell.appendChild(caption);}
            row.appendChild(cell);
        }
        let timer=null,frame=null,closed=false;
        function dismiss(){
            if(closed)return;closed=true;
            if(frame!==null)window.cancelAnimationFrame(frame);
            if(timer!==null)window.clearTimeout(timer);
            overlay.remove();onClose?.();
        }
        overlay.addEventListener('click',e=>e.stopPropagation());
        close.addEventListener('click',dismiss);
        frame=window.requestAnimationFrame(()=>{
            frame=null;if(closed)return;
            stage.classList.remove('is-preparing');stage.classList.add('is-rolling');
            timer=scheduleDiceFinish(window,()=>{
                timer=null;if(closed)return;
                stage.classList.remove('is-rolling');stage.classList.add('is-settled');
                total.textContent=options.scenario?'Tabella '+values[0]+' · Risultato '+values[1]:values.length===1?String(values[0]):values.join(' + ')+' = '+values.reduce((a,b)=>a+b,0);
                result.textContent=options.scenario?'Scenario: '+options.scenario:'Risultato condiviso registrato.';close.disabled=false;close.focus();
            });
        });
        return dismiss;
    }
    window.BCDice=Object.freeze({attach,randomD6,showShared});
})();
