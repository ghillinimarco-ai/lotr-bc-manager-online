/* ----- [CUSTOM-03] BATICON-LUPO: responsive icon slot ----- */
try{
(function(){
function applyBat(){
var btn=document.querySelector('button[data-tab="bat"]');
if(!btn)return;
// The faction emblem belongs to the same icon row as every other tab.
var slot=btn.querySelector('i'),img=slot&&slot.querySelector('img');
if(!slot)return;
var u=window.IMG_LUPO||'';
var sp=btn.querySelector('.bat-lupo');
if(!u){if(sp)sp.remove();if(img)img.style.removeProperty('display');return;}
if(img)img.style.display='none';
if(!sp){sp=document.createElement('span');sp.className='bat-lupo';sp.setAttribute('aria-hidden','true');}
if(sp.parentElement!==slot)slot.appendChild(sp);
sp.style.backgroundImage='url("'+u+'")';

}
var _r=window.render;
window.render=function(){var x=_r.apply(this,arguments);applyBat();return x;};
var resizeFrame=0;

window.addEventListener('resize',function(){
    if(resizeFrame)return;

    resizeFrame=window.requestAnimationFrame(function(){
        resizeFrame=0;
        applyBat();
    });
},{passive:true});

setTimeout(applyBat,0);
applyBat();
})();
}catch(e){console.error('[BATICON-LUPO]',e)}
    /* BC_BG_FIX */
    /* BC_BLOCKER_FIX */
