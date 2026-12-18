(function(root){
    'use strict';
    const MAX_TEXT=120, MAX_RATING=1000000;
    function makeSummary(value){
        if(!value||typeof value!=='object')throw new Error('Dati compagnia non validi.');
        const name=typeof value.name==='string'?value.name.trim().slice(0,MAX_TEXT):'';
        const faction=typeof value.faction==='string'?value.faction.trim().slice(0,MAX_TEXT):'';
        const rating=value.rating;
        if(!name||!faction||!Number.isSafeInteger(rating)||rating<0||rating>MAX_RATING||typeof value.hasWanderer!=='boolean')throw new Error('Dati compagnia non validi.');
        return Object.freeze({name,faction,rating,hasWanderer:value.hasWanderer});
    }
    function readSummary(value){
        if(!value||typeof value!=='object'||Object.keys(value).length!==4)return null;
        try{
            const clean=makeSummary(value);
            return sameSummary(clean,value)?clean:null;
        }catch(_){return null;}
    }
    function sameSummary(a,b){
        return !!a&&!!b&&a.name===b.name&&a.faction===b.faction&&a.rating===b.rating&&a.hasWanderer===b.hasWanderer;
    }
    function compare(host,guest,policy){
        const h=readSummary(host),g=readSummary(guest);
        if(!h||!g||!policy)return null;
        const result=policy.compare(h.rating,g.rating,h.hasWanderer,g.hasWanderer);
        return Object.freeze({difference:result.difference,beneficiary:result.beneficiary,options:result.options});
    }
    const api=Object.freeze({makeSummary,readSummary,sameSummary,compare});
    if(typeof module==='object'&&module.exports)module.exports=api;
    else root.BCOnlineCompany=api;
})(typeof window==='undefined'?globalThis:window);
