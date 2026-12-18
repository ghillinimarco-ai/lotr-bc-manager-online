/* ==========================================================
   IMAGE STORAGE ENGINE
   Phase 9 - Step 10A
   ========================================================== */

(function(){

    'use strict';

    const DB_NAME='lotr-bc-online-images';
    const DB_VERSION=1;
    const STORE='images';

    let opening=null;

    function open(){

        if(opening)return opening;

        opening=new Promise(function(resolve,reject){

            if(!window.indexedDB){
                reject(new Error('IndexedDB non disponibile'));
                return;
            }

            const req=indexedDB.open(DB_NAME,DB_VERSION);

            req.onupgradeneeded=function(){

                const db=req.result;

                if(!db.objectStoreNames.contains(STORE)){
                    db.createObjectStore(STORE);
                }
            };

            req.onsuccess=function(){

                const db=req.result;

                db.onversionchange=function(){
                    db.close();
                    opening=null;
                };

                resolve(db);
            };

            req.onerror=function(){
                reject(req.error);
            };

            req.onblocked=function(){
                console.warn('[IMAGE-STORAGE] Database bloccato');
            };
        });

        opening=opening.catch(function(err){
            opening=null;
            throw err;
        });

        return opening;
    }

    async function transaction(mode,operation){

        const db=await open();

        return new Promise(function(resolve,reject){

            let result;
            let tx;

            try{

                tx=db.transaction(STORE,mode);

                const store=tx.objectStore(STORE);
                const req=operation(store);

                req.onsuccess=function(){
                    result=req.result;
                };

                tx.oncomplete=function(){
                    resolve(result);
                };

                tx.onerror=function(){
                    reject(tx.error||req.error);
                };

                tx.onabort=function(){
                    reject(tx.error||
                        new Error('Transazione annullata'));
                };

            }catch(err){
                reject(err);
            }
        });
    }

    async function put(id,blob){

        if(typeof id!=='string'||!id){
            throw new Error('ID immagine non valido');
        }

        if(!(blob instanceof Blob)||
           !/^image\//i.test(blob.type)){

            throw new Error('Immagine non valida');
        }

        await transaction('readwrite',function(store){
            return store.put(blob,id);
        });

        return id;
    }

    async function get(id){

        return transaction('readonly',function(store){
            return store.get(id);
        });
    }

    async function remove(id){

        await transaction('readwrite',function(store){
            return store.delete(id);
        });
    }

    async function keys(){

        return transaction('readonly',function(store){
            return store.getAllKeys();
        });
    }

    async function count(){

        return transaction('readonly',function(store){
            return store.count();
        });
    }

    async function close(){

        const pending=opening;

        if(!pending)return;

        try{

            const db=await pending;
            db.close();

        }finally{
            if(opening===pending)opening=null;
        }
    }

    async function selfTest(){

        const id='test-'+Date.now()+'-'+
            Math.random().toString(36).slice(2);

        const png=
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwC'+
            'AAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=';

        const bytes=Uint8Array.from(
            atob(png),
            function(c){return c.charCodeAt(0);}
        );

        const original=new Blob(
            [bytes],
            {type:'image/png'}
        );

        try{

            await put(id,original);

            const saved=await get(id);

            if(!(saved instanceof Blob)||
               saved.size!==original.size||
               saved.type!==original.type){

                throw new Error('Verifica immagine fallita');
            }

            const data=new Uint8Array(
                await saved.arrayBuffer()
            );

            if(!bytes.every(function(v,i){
                return v===data[i];
            })){
                throw new Error('Contenuto immagine differente');
            }

            await remove(id);

            if(await get(id)!==undefined){
                throw new Error('Eliminazione non riuscita');
            }

            return {
                ok:true,
                database:DB_NAME,
                store:STORE,
                message:'Image storage test superato'
            };

        }finally{
            try{await remove(id);}catch(e){}
        }
    }

    window.BCImageStorage=Object.freeze({
        open:open,
        put:put,
        get:get,
        remove:remove,
        keys:keys,
        count:count,
        close:close,
        selfTest:selfTest
    });

})();
/* ==========================================================
   VERIFIED IMAGE MIGRATION
   Phase 9 - Step 10B
   ========================================================== */

(function(){

    'use strict';

    let running=null;

    // Collect images from every army.
    function collectImages(){

        const images=[];

        function add(owner,key,path){

            if(!owner)return;

            const value=owner[key];

            if(typeof value==='string'&&value){

                images.push({
                    path:path,
                    source:value
                });
            }
        }

        DB.list.forEach(function(army,index){

            const d=army.data;

            if(!d)return;

            const root='army['+index+']';

            add(d,'logo',root+'.logo');
            add(d,'bg',root+'.bg');

            (d.h||[]).forEach(function(h,i){
                add(h,'img',root+'.h['+i+'].img');
            });

            (d.t||[]).forEach(function(t,i){
                add(t,'img',root+'.t['+i+'].img');
            });

            Object.entries(d.ex||{}).forEach(
                function(entry){

                    add(
                        entry[1],
                        'img',
                        root+'.ex.'+entry[0]+'.img'
                    );
                }
            );
        });

        return images;
    }

    // Convert Base64 without changing image quality.
    function decodeImage(source){

        const match=/^data:(image\/[a-z0-9.+-]+);base64,([\s\S]+)$/i
            .exec(source);

        if(!match){
            throw new Error('Formato immagine non supportato');
        }

        const mime=match[1].toLowerCase();
        const raw=atob(match[2]);
        const bytes=new Uint8Array(raw.length);

        for(let i=0;i<raw.length;i++){
            bytes[i]=raw.charCodeAt(i);
        }

        if(!bytes.length){
            throw new Error('Immagine vuota');
        }

        return new Blob([bytes],{type:mime});
    }

    // Identical content receives the same ID.
    async function imageId(blob){

        if(!window.crypto||!crypto.subtle){
            throw new Error('SHA-256 non disponibile');
        }

        const hash=await crypto.subtle.digest(
            'SHA-256',
            await blob.arrayBuffer()
        );

        const hex=Array.from(
            new Uint8Array(hash),
            function(b){
                return b.toString(16).padStart(2,'0');
            }
        ).join('');

        return 'img:'+blob.type+':'+hex;
    }

    // Verify size, MIME type and every byte.
    async function equalImages(a,b){

        if(!(a instanceof Blob)||
           !(b instanceof Blob)){
            return false;
        }

        if(a.size!==b.size||a.type!==b.type){
            return false;
        }

        const x=new Uint8Array(
            await a.arrayBuffer()
        );

        const y=new Uint8Array(
            await b.arrayBuffer()
        );

        for(let i=0;i<x.length;i++){

            if(x[i]!==y[i])return false;
        }

        return true;
    }

    async function migrate(){

        const storage=window.BCImageStorage;

        if(!storage){
            throw new Error('Image Storage Engine assente');
        }

        const images=collectImages();

        const report={
            ok:false,
            found:images.length,
            copied:0,
            reused:0,
            verified:0,
            failed:0,
            bytes:0,
            errors:[]
        };

        // Open the database before processing images.
        await storage.open();

        // Process sequentially to limit temporary memory.
        for(const item of images){

            try{

                const blob=decodeImage(item.source);
                const id=await imageId(blob);

                const existing=await storage.get(id);

                if(existing!==undefined){

                    if(!await equalImages(blob,existing)){
                        throw new Error(
                            'Immagine archiviata non corrispondente'
                        );
                    }

                    report.reused++;

                }else{

                    await storage.put(id,blob);

                    const saved=await storage.get(id);

                    if(!await equalImages(blob,saved)){
                        throw new Error(
                            'Verifica della copia fallita'
                        );
                    }

                    report.copied++;
                    report.bytes+=blob.size;
                }

                report.verified++;

            }catch(err){

                report.failed++;

                report.errors.push({
                    path:item.path,
                    message:String(
                        err&&err.message||err
                    )
                });
            }
        }

        report.ok=
            report.failed===0&&
            report.verified===report.found;

        console.info('[IMAGE-MIGRATION]',report);

        return report;
    }

    function run(){

        if(running)return running;

        running=migrate().finally(function(){
            running=null;
        });

        return running;
    }

window.BCImageMigration=Object.freeze({

    run:run,

    decodeImage:decodeImage,

    imageId:imageId,

    equalImages:equalImages,

    inventory:function(){

        return collectImages().map(function(item){
            return {path:item.path};
        });
    }
});
})();

/* ==========================================================
   IMAGE URL CACHE
   Phase 9 - Step 10C.1
   ========================================================== */

(function(){

    'use strict';

    const cache=new Map();
    const pending=new Map();

    let generation=0;

    // Retrieve an image and create a temporary Blob URL.
    async function acquire(id){

        if(typeof id!=='string'||!id){
            return null;
        }

        if(cache.has(id)){
            return cache.get(id);
        }

        if(pending.has(id)){
            return pending.get(id);
        }

        const token=generation;

        const task=(async function(){

            try{

                const blob=await BCImageStorage.get(id);

                if(token!==generation){
                    return null;
                }

                if(!(blob instanceof Blob)||
                   !/^image\//i.test(blob.type)){

                    return null;
                }

                const url=URL.createObjectURL(blob);

                cache.set(id,url);

                return url;

            }catch(err){

                console.warn('[IMAGE-URL]',err);

                return null;
            }

        })();

        pending.set(id,task);

        try{

            return await task;

        }finally{

            if(pending.get(id)===task){
                pending.delete(id);
            }
        }
    }

    // Retrieve an already available URL synchronously.
    function peek(id){

        return cache.get(id)||null;
    }

    // Release every temporary resource.
    function clear(){

        generation++;

        for(const url of cache.values()){
            URL.revokeObjectURL(url);
        }

        cache.clear();
        pending.clear();
    }
/* SELECTIVE IMAGE CACHE CLEANUP */

function prune(){

    if(pending.size)return 0;

    const used=new Set();

    document.querySelectorAll('img').forEach(
        function(img){

            const src=img.getAttribute('src');

            if(src&&src.startsWith('blob:')){
                used.add(src);
            }
        }
    );

    const layer=document.getElementById('bgl');

    const background=layer?
        layer.style.backgroundImage:'';

    let released=0;

    for(const [id,url] of cache){

        if(used.has(url))continue;

        if(background.includes(url))continue;

        URL.revokeObjectURL(url);

        cache.delete(id);

        released++;
    }

    return released;
}

    // Diagnostic information.
    function stats(){

        return {
            cached:cache.size,
            pending:pending.size
        };
    }

    window.BCImageURLs=Object.freeze({
    acquire:acquire,
    peek:peek,
    clear:clear,
    prune:prune,
    stats:stats
});

    window.addEventListener('pagehide',function(e){

        if(!e.persisted){
            clear();
        }
    });

})();
/* ==========================================================
   IMAGE DISPLAY MANAGER
   Phase 9 - Step 10C.2
   ========================================================== */

(function(){

    'use strict';

    const pending=new WeakSet();
    const verified=new Set();

    let enabled=true;
    let scheduled=false;
    let active=false;
    let refreshAgain=false;
    const counters={
        loaded:0,
        fallback:0
    };

    function isImage(source){

        return typeof source==='string'&&
            /^data:image\/[a-z0-9.+-]+;base64,/i
                .test(source);
    }

    async function resolve(source){

        if(!isImage(source))return null;

        try{

            const migration=BCImageMigration;
            const blob=migration.decodeImage(source);
            const id=await migration.imageId(blob);

            if(!verified.has(id)){

                const saved=await BCImageStorage.get(id);

                if(!await migration.equalImages(blob,saved)){
                    return null;
                }

                verified.add(id);
            }

            return await BCImageURLs.acquire(id);

        }catch(err){

            return null;
        }
    }

    async function updateImage(img){

        if(!enabled||pending.has(img))return;

        const original=img.getAttribute('src');

        if(!isImage(original))return;

        pending.add(img);

        try{

            const url=await resolve(original);

            if(!enabled||!img.isConnected||
               img.getAttribute('src')!==original){

                return;
            }

            if(!url){

                counters.fallback++;

                return;
            }

            // Preserve the original image on loading errors.
            const restore=function(){

                if(img.getAttribute('src')===url){

                    img.setAttribute('src',original);

                    counters.fallback++;
                }
            };

            img.addEventListener(
                'error',
                restore,
                {once:true}
            );

            img.addEventListener('load',function(){

                img.removeEventListener(
                    'error',
                    restore
                );

            },{once:true});

            img.setAttribute('src',url);

            counters.loaded++;

        }finally{

            pending.delete(img);
        }
    }
/* INDEXEDDB CUSTOM BACKGROUND */

async function updateBackground(){

    if(!enabled||document.hidden)return;

    const layer=document.getElementById('bgl');

    if(!layer||!S.bg||!isImage(S.bg))return;

    const state=S;
    const original=S.bg;

    const previous=layer.style.backgroundImage;

    const url=await resolve(original);

    if(!url||
       !enabled||
       document.hidden||
       !layer.isConnected||
       S!==state||
       S.bg!==original||
       layer.style.backgroundImage!==previous){

        return;
    }

    const probe=new Image();

    probe.onload=function(){

        if(enabled&&
           !document.hidden&&
           layer.isConnected&&
           S===state&&
           S.bg===original&&
           layer.style.backgroundImage===previous){

            layer.style.backgroundImage=
                'url("'+url+'")';
        }

        probe.onload=null;
        probe.onerror=null;
    };

    probe.onerror=function(){

        probe.onload=null;
        probe.onerror=null;
    };

    probe.src=url;
}

async function refresh(){

    if(!enabled||document.hidden)return;

    if(active){

        refreshAgain=true;
        return;
    }

    active=true;

    try{

        const images=document.querySelectorAll(
            '#app img, #ar .bgp'
        );

        for(const img of images){

            if(!enabled||document.hidden)break;

            await updateImage(img);
        }

        await updateBackground();

    }finally{

        active=false;

        if(refreshAgain){

            refreshAgain=false;

            schedule();
        }
    }
}

    function schedule(){

        if(!enabled||scheduled||document.hidden)return;

        scheduled=true;

        setTimeout(function(){

            scheduled=false;

            refresh();

        },0);
    }

    function boot(){

        const app=document.getElementById('app');
        const ar=document.getElementById('ar');

        const observer=new MutationObserver(function(records){

            for(const record of records){

                for(const node of record.addedNodes){

                    if(node.nodeType===1){

                        schedule();
                        return;
                    }
                }
            }
        });

        if(app){

            observer.observe(app,{
                childList:true,
                subtree:true
            });
        }

        if(ar){

            observer.observe(ar,{
                childList:true,
                subtree:true
            });
        }

        document.addEventListener(
            'visibilitychange',
            function(){

                if(!document.hidden)schedule();
            }
        );

        schedule();
    }

    window.BCImageDisplay=Object.freeze({

        refresh:refresh,

        stats:function(){

            return {
                enabled:enabled,
                loaded:counters.loaded,
                fallback:counters.fallback,
                verified:verified.size,
                cache:BCImageURLs.stats()
            };
        },

        disable:function(){

            enabled=false;

            if(typeof render==='function'){
                render();
            }

            BCImageURLs.clear();
            verified.clear();
        },

        enable:function(){

            enabled=true;
            schedule();
        }
    });

    if(document.readyState==='loading'){

        document.addEventListener(
            'DOMContentLoaded',
            boot,
            {once:true}
        );

    }else{

        boot();
    }

})();
/* ==========================================================
   NEW IMAGE STORAGE
   Phase 9 - Step 10C.3
   ========================================================== */

(function(){

    'use strict';

    async function store(source){

        try{

            const migration=BCImageMigration;

            const blob=migration.decodeImage(source);
            const id=await migration.imageId(blob);

            const existing=await BCImageStorage.get(id);

            if(existing!==undefined){

                if(!await migration.equalImages(blob,existing)){

                    throw new Error(
                        'Immagine archiviata non corrispondente'
                    );
                }

            }else{

                await BCImageStorage.put(id,blob);

                const saved=await BCImageStorage.get(id);

                if(!await migration.equalImages(blob,saved)){

                    throw new Error(
                        'Verifica salvataggio fallita'
                    );
                }
            }

            return {
                ok:true,
                id:id,
                size:blob.size
            };

        }catch(err){

            console.warn('[NEW-IMAGE-STORAGE]',err);

            return {
                ok:false,
                error:String(err&&err.message||err)
            };
        }
    }

    window.BCNewImages=Object.freeze({
        store:store
    });

})();
/* ==========================================================
   COMPACT DATABASE ENGINE
   Phase 9 - Step 10E.1
   ========================================================== */

(function(){

    'use strict';

    function clone(value){

        return JSON.parse(JSON.stringify(value));
    }

    // Locate all user image fields.
    function imageFields(database){

        const fields=[];

        function add(owner,key){

            if(owner&&
               typeof owner[key]==='string'&&
               owner[key]){

                fields.push({
                    owner:owner,
                    key:key
                });
            }
        }

        database.list.forEach(function(a){

            const d=a.data;

            if(!d)return;

            add(d,'logo');
            add(d,'bg');

            (d.h||[]).forEach(function(h){
                add(h,'img');
            });

            (d.t||[]).forEach(function(t){
                add(t,'img');
            });

            Object.values(d.ex||{}).forEach(function(x){
                add(x,'img');
            });
        });

        return fields;
    }

    function isReference(value){

        return /^img:image\/[a-z0-9.+-]+:[a-f0-9]{64}$/
            .test(value);
    }

    // Build a compact copy without modifying the live database.
    async function compact(database){

        const output=clone(database);
        const fields=imageFields(output);

        const known=new Map();

        for(const field of fields){

            const source=field.owner[field.key];

            if(isReference(source))continue;

            if(!/^data:image\/[a-z0-9.+-]+;base64,/i
                .test(source)){

                throw new Error(
                    'Formato immagine non supportato'
                );
            }

            let id=known.get(source);

            if(!id){

                const result=await BCNewImages.store(source);

                if(!result.ok){

                    throw new Error(
                        result.error||
                        'Archiviazione immagine fallita'
                    );
                }

                id=result.id;

                known.set(source,id);
            }

            field.owner[field.key]=id;
        }

        return output;
    }

    // Convert an archived Blob back to a portable data URL.
    function toDataURL(blob){

        return new Promise(function(resolve,reject){

            const reader=new FileReader();

            reader.onload=function(){
                resolve(String(reader.result));
            };

            reader.onerror=function(){
                reject(reader.error);
            };

            reader.onabort=function(){
                reject(new Error('Lettura annullata'));
            };

            reader.readAsDataURL(blob);
        });
    }

    // Restore every referenced image.
    async function hydrate(database){

        const output=clone(database);
        const fields=imageFields(output);

        const known=new Map();

        for(const field of fields){

            const id=field.owner[field.key];

            if(!isReference(id))continue;

            let source=known.get(id);

            if(!source){

                const blob=await BCImageStorage.get(id);

                if(!(blob instanceof Blob)){

                    throw new Error(
                        'Immagine mancante: '+id
                    );
                }

                const actualId=
                    await BCImageMigration.imageId(blob);

                if(actualId!==id){

                    throw new Error(
                        'Integrità immagine non valida: '+id
                    );
                }

                source=await toDataURL(blob);

                known.set(id,source);
            }

            field.owner[field.key]=source;
        }

        return output;
    }

    // Verify a complete round trip without replacing localStorage.
    async function selfTest(){

        const original=JSON.stringify(DB);
        const snapshot=JSON.parse(original);

        const fields=imageFields(snapshot);

        const packed=await compact(snapshot);

        const compactText=JSON.stringify(packed);

        const restored=await hydrate(packed);

        const restoredText=JSON.stringify(restored);

        const identical=original===restoredText;

        const unchanged=
            JSON.stringify(DB)===original;

        const references=imageFields(packed)
            .filter(function(field){

                return isReference(
                    field.owner[field.key]
                );
            });

        return {

            ok:identical&&unchanged,

            armies:snapshot.list.length,

            images:fields.length,

            references:references.length,

            uniqueImages:new Set(
                references.map(function(field){
                    return field.owner[field.key];
                })
            ).size,

            originalChars:original.length,

            compactChars:compactText.length,

            reductionPercent:Math.round(
                (1-compactText.length/original.length)*100
            ),

            restoredIdentically:identical,

            databaseUnchanged:unchanged
        };
    }

    window.BCCompactDB=Object.freeze({

        compact:compact,

        hydrate:hydrate,

        isReference:isReference,

        selfTest:selfTest
    });

})();
/* ==========================================================
   COMPACT DATABASE PERSISTENCE
   Phase 9 - Step 10E.2
   ========================================================== */

(function(){

    'use strict';

    const KEY='lotr_bc_online_v3';
    let running=null;

    async function prepare(){

        const original=JSON.stringify(DB);
        const snapshot=JSON.parse(original);

        const packed=await BCCompactDB.compact(snapshot);
        const serialized=JSON.stringify(packed);

        // Verify all archived images before saving.
        const restored=await BCCompactDB.hydrate(packed);

        if(JSON.stringify(restored)!==original){

            throw new Error(
                'Verifica ricostruzione fallita'
            );
        }

        // Do not save an outdated snapshot.
        if(JSON.stringify(DB)!==original){

            throw new Error(
                'Database modificato durante la preparazione'
            );
        }

        localStorage.setItem(KEY,serialized);

        const stored=localStorage.getItem(KEY);

        if(stored!==serialized){

            throw new Error(
                'Verifica salvataggio compatto fallita'
            );
        }

        return {

            ok:true,

            key:KEY,

            originalChars:original.length,

            compactChars:serialized.length,

            reductionPercent:Math.round(
                (1-serialized.length/original.length)*100
            ),

            legacyPreserved:true
        };
    }

    function stage(){

        if(running)return running;

        running=prepare().finally(function(){
            running=null;
        });

        return running;
    }

    async function verify(){

        const raw=localStorage.getItem(KEY);

        if(!raw){

            throw new Error(
                'Database compatto non presente'
            );
        }

        const packed=JSON.parse(raw);

        const restored=await BCCompactDB.hydrate(packed);

        return {

            ok:true,

            armies:restored.list.length,

            matchesCurrent:
                JSON.stringify(restored)===JSON.stringify(DB),

            compactChars:raw.length,

            legacyPresent:
                localStorage.getItem('lotr_bc_online_v2')!==null
        };
    }

    window.BCCompactPersistence=Object.freeze({

        stage:stage,

        verify:verify
    });

})();
/* ==========================================================
   STORAGE MAINTENANCE
   Phase 9 - Step 10E.5
   ========================================================== */

(function(){

    'use strict';

    function collectReferences(database){

        const refs=new Set();

        function add(owner,key){

            if(!owner)return;

            const value=owner[key];

            if(BCCompactDB.isReference(value)){
                refs.add(value);
            }
        }

        for(const army of database.list){

            const d=army.data;

            if(!d)continue;

            add(d,'logo');
            add(d,'bg');

            for(const h of d.h||[]){
                add(h,'img');
            }

            for(const t of d.t||[]){
                add(t,'img');
            }

            for(const x of Object.values(d.ex||{})){
                add(x,'img');
            }
        }

        return refs;
    }

    async function audit(){

        if(!window.BCStorageRuntime||
           !BCStorageRuntime.active){

            throw new Error(
                'Persistenza compatta non attiva'
            );
        }

        const status=BCStorageRuntime.status();

        if(status.saveFailed){

            throw new Error(

                status.saveError||

                'Ultimo salvataggio non riuscito'
            );
        }

        if(status.failed){

            throw new Error(

                'Archiviazioni immagini fallite: '+

                status.failed
            );
        }

        if(status.pending||status.worker){

            throw new Error(
                'Archiviazione immagini ancora in corso'
            );
        }

        const raw=localStorage.getItem('lotr_bc_online_v3');

        if(!raw){

            throw new Error(
                'Database compatto assente'
            );
        }

        const packed=JSON.parse(raw);
        const snapshot=JSON.stringify(DB);

        const restored=await BCCompactDB.hydrate(packed);

        if(JSON.stringify(restored)!==snapshot){

            throw new Error(
                'Database persistente non corrispondente'
            );
        }

        const used=collectReferences(packed);

        const keys=await BCImageStorage.keys();

        const available=new Set(keys);

        const missing=Array.from(used).filter(
            id=>!available.has(id)
        );

        const unused=keys.filter(
            id=>BCCompactDB.isReference(id)&&
                !used.has(id)
        );

        const currentStatus=BCStorageRuntime.status();

       const unchanged=
    localStorage.getItem('lotr_bc_online_v3')===raw&&
    JSON.stringify(DB)===snapshot&&
    !currentStatus.pending&&
    !currentStatus.failed&&
    !currentStatus.worker&&
    !currentStatus.saveFailed;

        return {

            ok:missing.length===0&&unchanged,

            armies:packed.list.length,

            storedImages:keys.length,

            referencedImages:used.size,

            missingImages:missing.length,

            unusedImages:unused.length,

            unusedIds:unused,

            compactChars:raw.length,

            legacyChars:(
                localStorage.getItem('lotr_bc_online_v2')||''
            ).length,

            unchanged:unchanged
        };
    }

    window.BCStorageMaintenance=Object.freeze({

        audit:audit
    });

})();
