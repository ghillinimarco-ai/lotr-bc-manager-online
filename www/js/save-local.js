/* ----- [24/36] SAVE-LOCAL v43 ----- */
try{
/*SAVE-LOCAL v43*/
(function(){
var memHandle=null;
/* INDEXEDDB RESOURCE MANAGEMENT */

function idbOpen(){
    return new Promise(function(res){
        try{
            var r=indexedDB.open('bc-online-roster-fs',1);

            r.onupgradeneeded=function(){
                if(!r.result.objectStoreNames.contains('h')){
                    r.result.createObjectStore('h');
                }
            };

            r.onsuccess=function(){
                var db=r.result;

                db.onversionchange=function(){
                    db.close();
                };

                res(db);
            };

            r.onerror=function(){
                res(null);
            };

        }catch(e){
            res(null);
        }
    });
}

function idbGet(){
    return idbOpen().then(function(db){
        if(!db)return null;

        return new Promise(function(res){
            try{
                var result=null;
                var tx=db.transaction('h','readonly');
                var q=tx.objectStore('h').get('dir');

                q.onsuccess=function(){
                    result=q.result||null;
                };

                tx.oncomplete=function(){
                    db.close();
                    res(result);
                };

                tx.onabort=function(){
                    db.close();
                    res(null);
                };

            }catch(e){
                db.close();
                res(null);
            }
        });
    });
}

function idbSet(h){
    return idbOpen().then(function(db){
        if(!db)return false;

        return new Promise(function(res){
            try{
                var tx=db.transaction('h','readwrite');

                tx.oncomplete=function(){
                    db.close();
                    res(true);
                };

                tx.onabort=function(){
                    db.close();
                    res(false);
                };

                tx.objectStore('h').put(h,'dir');

            }catch(e){
                db.close();
                res(false);
            }
        });
    });
}
function perm(h){return h.queryPermission({mode:'readwrite'}).then(function(p){if(p==='granted')return true;return h.requestPermission({mode:'readwrite'}).then(function(q){return q==='granted'})}).catch(function(){return false})}
function ensureDir(force){
if(!force&&memHandle)return perm(memHandle).then(function(ok){if(ok)return memHandle;memHandle=null;return ensureDir(true)});
if(!force)return idbGet().then(function(h){if(!h)return ensureDir(true);return perm(h).then(function(ok){if(ok){memHandle=h;return h}return ensureDir(true)})});
return window.showDirectoryPicker({mode:'readwrite'}).then(function(d){memHandle=d;idbSet(d);return d});
}
function slug(s){return String(s||'armata').replace(/[\\/:*?"<>|]+/g,'-').trim()||'armata'}
function fallback(fn,txt){var u=URL.createObjectURL(new Blob([txt],{type:'application/json'}));var a=document.createElement('a');a.href=u;a.download=fn;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},4000)}
/* PORTABLE LOCAL BACKUP */

function exportJSON(force,all){

    let backup;

    try{

        backup=buildPortableExport(!!all);

    }catch(err){

        console.error('[LOCAL-BACKUP]',err);

        toast('Backup non riuscito: immagini non disponibili');

        return;
    }

    var fn=backup.filename;
var txt=backup.text;

/* ANDROID NATIVE EXPORT */

if(window.BCNativeExport&&
   BCNativeExport.isNative()){

    BCNativeExport.save(fn,txt)

        .catch(function(err){

            console.error(
                '[ANDROID-EXPORT]',err
            );

            toast(
                'Esportazione Android: '+
                (err.message||String(err))
            );
        });

    return;
}

if(!window.showDirectoryPicker){


        fallback(fn,txt);

        return;
    }

    ensureDir(force)

        .then(function(dir){

            return dir.getFileHandle(
                fn,{create:true}
            );

        })

        .then(function(fh){

            return fh.createWritable()
                .then(function(w){

                    return w.write(
                        new Blob([txt],{
                            type:'application/json'
                        })
                    ).then(function(){
                        return w.close();
                    });
                });

        })

        .then(function(){

            toast('💾 Salvato in locale: '+fn);

        })

        .catch(function(err){

            if(err&&err.name==='NotAllowedError'){

                toast('Salvataggio annullato');

            }else{

                fallback(fn,txt);
            }
        });
}

window.__exportJSON=exportJSON;

document.addEventListener('click',function(e){

    var t=e.target&&e.target.closest?

        e.target.closest(
            '[data-act="exp1"],'+
            '[data-act="expall"],'+
            '[data-act="export"]'
        ):null;

    if(!t)return;

    e.stopPropagation();
    e.preventDefault();

    if(typeof mo!=='undefined'){
        mo=false;
    }

    exportJSON(
        !!e.shiftKey,
        t.dataset.act==='expall'
    );

    try{
        render();
    }catch(err){}

},true);

})();
}catch(e){console.error('[SAVE-LOCAL v43]',e)}
;
