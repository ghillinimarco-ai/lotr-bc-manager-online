/* MWF PROFILE OPTIMIZATION */

try{

    function updateRosterMWF(t,i,j,h,previous){

        if(tab!=='h'||window.__tutOpen||mo){
            return false;
        }

        const app=document.getElementById('app');
        const card=t.closest('.card');
        const counter=t.closest('.mfwc');
        const total=document.getElementById('tot');

        if(!app||!app.contains(t)||
           !card||!counter||!total){
            return false;
        }

        const current=counter.querySelector('.mfwv b');
        const maximum=counter.querySelector('.mfwv span');
        const rating=card.querySelector('h3 span:last-child');
        const level=card.querySelector('.lvl[data-lv]');

        if(!current||!maximum||!rating||!level){
            return false;
        }

        if(level.dataset.lv!=='h.'+i){
            return false;
        }

        if(current.textContent!==String(previous)||
           maximum.textContent!=='/'+previous){
            return false;
        }

        const value=h.mfw[j];

        if(!Number.isFinite(value)){
            return false;
        }

        // Reuse the existing Rating calculation.
        const heroRating=hero(h).c.rating;
        const companyRating=rH()+rT()+rW();

        if(!Number.isFinite(heroRating)||
           !Number.isFinite(companyRating)){
            return false;
        }

        const currentText=String(value);
        const maximumText='/'+value;
        const ratingText=heroRating+' pt';

        const totalText=
            (bc().name||'—')+' · '+companyRating+' pt';

        if(current.textContent!==currentText){
            current.textContent=currentText;
        }

        if(maximum.textContent!==maximumText){
            maximum.textContent=maximumText;
        }

        if(rating.textContent!==ratingText){
            rating.textContent=ratingText;
        }

        if(total.textContent!==totalText){
            total.textContent=totalText;
        }

        save();

        return true;
    }

    document.addEventListener('click',function(e){

        var t=e.target&&e.target.closest?
            e.target.closest('[data-mfw]'):null;

        if(!t||S.customCompanyDraft!==true)return;

        var p=t.getAttribute('data-mfw').split('.');
        var i=+p[0];
        var j=+p[1];
        var h=S.h[i];

        if(!h||!h.mfw||j<0||j>2||
           !Number.isInteger(j)){
            return;
        }

        var previous=h.mfw[j];

        var next=Math.max(
            0,
            (+previous||0)+(+p[2])
        );

        if(!window.__tutOpen&&
           Number.isFinite(next)&&
           previous===next){
            return;
        }

        h.mfw[j]=next;

        if(updateRosterMWF(t,i,j,h,previous)){
            return;
        }

        // Full-render fallback.
        render();

    });

}catch(e){
    console.error('[MFW-UI]',e);
}
