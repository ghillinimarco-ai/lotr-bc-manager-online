(function(root){
    'use strict';
    // These are local preparation references, not ownership or cloud backups.
    const PREFIX='bc-online-account-army-selection-v1:';
    function key(uid){if(typeof uid!=='string'||!uid||uid.length>128)throw Error('Account non disponibile');return PREFIX+encodeURIComponent(uid);}
    function listArmies(archive){
        if(!Array.isArray(archive?.list))return [];
        const seen=new Set();
        return archive.list.filter(a=>a&&typeof a.id==='string'&&a.id&&typeof a.name==='string'&&a.data&&Array.isArray(a.data.h)&&Array.isArray(a.data.t)).flatMap(a=>{
            if(seen.has(a.id))return [];seen.add(a.id);
            return [{id:a.id,name:a.name,faction:typeof a.data.bc==='string'?a.data.bc:'',eligible:!!a.data.bc&&a.data.customCompanyDraft!==true}];
        });
    }
    function reconcile(ids,armies){
        const eligible=new Set(armies.filter(a=>a.eligible).map(a=>a.id));
        return Array.isArray(ids)?[...new Set(ids.filter(id=>typeof id==='string'&&eligible.has(id)))]:[];
    }
    function createStore(storage){
        return Object.freeze({
            remove(uid){storage.removeItem(key(uid));if(storage.getItem(key(uid))!==null)throw Error('Selezione non rimossa');},
            read(uid,armies){
                const raw=storage.getItem(key(uid));if(raw===null)return {ids:[],missing:0};
                const parsed=JSON.parse(raw);if(!Array.isArray(parsed)||parsed.some(x=>typeof x!=='string'))throw Error('Selezione locale non valida');
                const ids=reconcile(parsed,armies);return {ids,missing:new Set(parsed).size-ids.length};
            },
            save(uid,ids,armies){
                if(!Array.isArray(ids))throw Error('Selezione non valida');
                const valid=reconcile(ids,armies);
                if(valid.length!==new Set(ids).size)throw Error('Una o più armate non sono più disponibili');
                const value=JSON.stringify(valid);storage.setItem(key(uid),value);
                if(storage.getItem(key(uid))!==value)throw Error('Selezione non salvata');
                return valid;
            }
        });
    }
    const api=Object.freeze({listArmies,reconcile,createStore,deviceStore:()=>createStore(root.localStorage)});
    if(typeof module==='object'&&module.exports){module.exports=api;return;}
    root.BCAccountProfile=api;
})(typeof window==='undefined'?globalThis:window);
