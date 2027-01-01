/* Compact storage: explicit opt-in, synchronous durable snapshots. */
(function(){
    'use strict';
    const KEY='lotr_bc_online_v3', FLAG='lotr_bc_online_v3_active';
    const known=new Map(), failed=new Set();
    let wanted=new Set(), worker=false, initial=null, active=false;

    function fields(db){
        const out=[];
        function add(owner,key){
            if(owner&&typeof owner[key]==='string'&&owner[key])out.push({owner,key});
        }
        for(const a of db.list){
            const d=a.data;
            add(d,'logo');add(d,'bg');
            for(const h of d.h)add(h,'img');
            for(const t of d.t)add(t,'img');
            for(const x of Object.values(d.ex||{}))add(x,'img');
        }
        return out;
    }
    function validate(db){
        if(!db||!Array.isArray(db.list)||!db.list.length||
           !db.list.every(a=>a&&a.data&&Array.isArray(a.data.h)&&Array.isArray(a.data.t)))
            throw new Error('Database compatto non valido');
    }
    function takeInitial(){const d=initial;initial=null;return d;}

    function queue(){
        if(worker||!Array.from(wanted).some(s=>!known.has(s)&&!failed.has(s)))return;
        worker=true;
        Promise.resolve().then(async function(){
            try{
                while(true){
                    const source=Array.from(wanted).find(s=>!known.has(s)&&!failed.has(s));
                    if(!source)break;
                    try{
                        const result=await BCNewImages.store(source);
                        if(!result.ok)throw new Error(result.error||'Copia fallita');
                        if(wanted.has(source)){
                            known.set(source,result.id);
                           if(!save()){

    console.warn(
        '[COMPACT-STORAGE]',
        'Immagine archiviata, ma snapshot non salvato'
    );
}
                        }
                    }catch(err){
                        if(wanted.has(source))failed.add(source);
                        console.warn('[COMPACT-STORAGE]',err);
                    }
                }
            }finally{worker=false;}
        }).catch(err=>console.error('[COMPACT-STORAGE]',err));
    }

    function persist(db){
        const replacements=new WeakMap(), live=new Set(), next=new Set();
        for(const f of fields(db)){
            const source=f.owner[f.key];
            if(BCCompactDB.isReference(source)||/^blob:/i.test(source))
                throw new Error('Riferimento immagine non ricostruito');
            if(!/^data:image\/[a-z0-9.+-]+;base64,/i.test(source))continue;
            live.add(source);next.add(source);
            if(known.has(source)){
                let m=replacements.get(f.owner);
                if(!m){m=new Map();replacements.set(f.owner,m);}
                m.set(f.key,known.get(source));
            }
        }
        for(const source of known.keys())if(!live.has(source))known.delete(source);
        for(const source of failed)if(!live.has(source))failed.delete(source);
        wanted=next;
        try{
            const raw=JSON.stringify(db,function(key,value){
                const m=replacements.get(this);
                return m&&m.has(key)?m.get(key):value;
            });
            if(localStorage.getItem(KEY)!==raw)localStorage.setItem(KEY,raw);
        }finally{queue();}
    }

    async function activate(){
        if(active)return {ok:true,active:true};
        const staged=await BCCompactPersistence.stage();
        const checked=await BCCompactPersistence.verify();
        if(!staged.ok||!checked.ok||!checked.matchesCurrent||!checked.legacyPresent)
            throw new Error('Verifica non superata: formato originale mantenuto');
        localStorage.setItem(FLAG,'1');
        location.reload();
    }
     function status(){

        return {

            active:active,

            compactChars:
                (localStorage.getItem(KEY)||'').length,

            legacyChars:
                (localStorage.getItem('lotr_bc_online_v2')||'').length,

            pending:Array.from(wanted).filter(

                s=>!known.has(s)&&!failed.has(s)

            ).length,

            failed:failed.size,

            worker:worker,

            saveError:typeof save==='function'?

                (save.lastError||''):'',

            saveFailed:typeof save==='function'?

                !!save.w:false
        };
    }

    function retry(){

        if(!active){

            throw new Error(
                'Archivio ottimizzato non attivo'
            );
        }

        if(worker){

            throw new Error(
                'Archiviazione già in corso'
            );
        }

        failed.clear();

        return save();
    }

    window.BCStorageRuntime=Object.freeze({

        get active(){return active;},

        takeInitial,
        persist,
        activate,
        status,
        retry

    });
    function loadScript(name){
        return new Promise(function(resolve,reject){
            const script=document.createElement('script');
            script.src='js/'+name+'.js';script.async=false;
            script.onload=resolve;
            script.onerror=()=>reject(new Error('Caricamento fallito: '+name));
            document.head.appendChild(script);
        });
    }
    async function boot(){
        active=localStorage.getItem(FLAG)==='1';
        if(active){
            const raw=localStorage.getItem(KEY);
            if(!raw)throw new Error('Database compatto assente');
            const packed=JSON.parse(raw);validate(packed);
            initial=await BCCompactDB.hydrate(packed);validate(initial);
            const before=fields(packed),after=fields(initial);
            if(before.length!==after.length)throw new Error('Inventario immagini non valido');
            for(let i=0;i<before.length;i++){
                const id=before[i].owner[before[i].key];
                const source=after[i].owner[after[i].key];
                if(BCCompactDB.isReference(id))known.set(source,id);
            }
        }
    
        for(const name of ['state-storage','advancement-data','advancement-promotions','advancement',
    'rating','cards','battle','render','app',
    'ring-inscription','company-init','roster-extensions','battle-extensions','navigation','save-local',
    'photo','graphics-effects','mfw-ui','faction-icons','tutorial-sandbox','tutorial-fixtures','tutorial-chapters','tutorial-online','tutorial-progress','tutorial-campaign','tutorial-menu','tutorial-guard','tutorial','interface-guards','custom-scenarios','custom-scenario-library','custom-scenario-editor','custom-scenario-library-ui','post-battle',
    'storage-ui']){
            await loadScript(name);

            if(name==='state-storage'){

                if(typeof DB==='undefined'||
                   typeof S==='undefined'||
                   typeof save!=='function'){

                    throw new Error(
                        'Inizializzazione archivio non riuscita'
                    );
                }
            }
        }
    }
    window.BCBootReady=boot().catch(function(err){
        console.error('[STORAGE-BOOT]',err);
        const box=document.createElement('div');
        box.style.cssText='position:fixed;inset:0;z-index:100001;background:#fff;color:#222;padding:24px;overflow:auto';
        box.textContent='Avvio non riuscito. I dati non sono stati sostituiti. '+String(err.message||err)+'. Ricarica la pagina; non cancellare i dati del browser.';
        document.body.appendChild(box);
        throw err;
    });
})();
