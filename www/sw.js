/* ==========================================================
   LOTR BATTLE COMPANY ROSTER
   SERVICE WORKER - VERSIONED OFFLINE CACHE
   ========================================================== */

'use strict';

const PREFIX='lotr-bc-manager2-shell-';

const VERSION='__BUILD_VERSION__';

const CACHE=PREFIX+VERSION;

const SHELL=[

    './',
    'index.html',
    'manifest.webmanifest',

    // PWA icons

    'icon-180.png',
    'icon-192.png',
    'icon-512.png',

    // Stylesheets

    'styles.css',
    'css/navigation.css',
    'css/effects.css',
    'css/tutorial.css',
    'css/audio.css',
    'css/company.css',
    'css/tablet.css',

    // Static images

    'assets/images/bene.svg',
    'assets/images/male.svg',
    'assets/images/lupo.svg',
    'assets/images/Storico.png',
    'assets/images/tutorial-icon.png',
    'assets/images/tutorial-mascot.png',
    'assets/images/navigation/panoramica-generale.webp',
    'assets/images/navigation/gestione-bc.webp',
    'assets/images/navigation/battaglia.webp',
    'assets/images/navigation/storico.webp',

    // Core scripts

    'js/images-bene.js',
    'js/images-male.js',
    'js/images-lupo.js',
    'js/database.js',
    'js/native-export.js',
    'js/pdf.js',
    'js/image-storage.js',
    'js/storage-bootstrap.js',

    // Application modules

    'js/state-storage.js',
    'js/advancement-data.js',
    'js/advancement-promotions.js',
    'js/advancement.js',
    'js/rating.js',
    'js/cards.js',
    'js/battle.js',
    'js/render.js',
    'js/app.js',
    'js/company-init.js',
    'js/roster-extensions.js',
    'js/battle-extensions.js',
    'js/navigation.js',
    'js/save-local.js',
    'js/photo.js',
    'js/graphics-effects.js',
    'js/mfw-ui.js',
    'js/faction-icons.js',
    'js/tutorial-sandbox.js',
    'js/tutorial-fixtures.js',
    'js/tutorial-chapters.js',
    'js/tutorial-progress.js',
    'js/tutorial-menu.js',
    'js/tutorial-guard.js',
    'js/tutorial.js',
    'js/interface-guards.js',
    'js/custom-scenarios.js',
    'js/custom-scenario-library.js',
    'js/custom-scenario-editor.js',
    'js/custom-scenario-library-ui.js',
    'js/post-battle.js',
    'js/storage-ui.js',
'js/pwa-update.js'
];

const SCOPE=self.registration.scope;

const SHELL_URLS=new Set(

    SHELL.map(path=>new URL(path,SCOPE).href)

);

// Optional illustrated tutorial tile: the previous button remains available
// if this asset has not yet been added to the repository.
const TUTORIAL_ART_URL=new URL('assets/images/navigation/tutorial.webp',SCOPE).href;

/* INSTALL */

self.addEventListener('install',event=>{

    event.waitUntil(

        caches.open(CACHE).then(cache=>

            cache.addAll(

                SHELL.map(path=>

                    new Request(

                        new URL(path,SCOPE).href,

                        {cache:'reload'}

                    )

                )

            ).then(()=>cache.add(new Request(TUTORIAL_ART_URL,{cache:'reload'})).catch(()=>{}))

        )

    );

});

/* ACTIVATE */

self.addEventListener('activate',event=>{

    event.waitUntil(

        caches.keys().then(keys=>

            Promise.all(

                keys.filter(key=>

                    key!==CACHE&&

                    (
                        key.startsWith(PREFIX)||
                        key==='lotr-roster-v3'
                    )

                ).map(key=>caches.delete(key))

            )

        ).then(()=>self.clients.claim())

    );

});

/* USER REQUESTED UPDATE */

self.addEventListener('message',event=>{

    if(!event.data||
       event.data.type!=='BC_ACTIVATE_UPDATE'){

        return;
    }

    event.waitUntil((async()=>{

        const port=event.ports[0];

        try{

            const windows=await self.clients.matchAll({

                type:'window',
                includeUncontrolled:true

            });

            const others=windows.filter(client=>

                client.url.startsWith(SCOPE)&&

                client.id!==event.source?.id

            );

            if(others.length){

                throw new Error(

                    'Chiudi le altre schede o finestre '+
                    'dell’applicazione prima di aggiornare.'

                );
            }

            await self.skipWaiting();

            if(port){

                port.postMessage({ok:true});
            }

        }catch(err){

            if(port){

                port.postMessage({

                    ok:false,
                    error:err.message

                });
            }
        }

    })());

});

/* FETCH */

self.addEventListener('fetch',event=>{

    const request=event.request;

    if(request.method!=='GET')return;

    const url=new URL(request.url);

    if(url.origin!==self.location.origin)return;

    if(!url.href.startsWith(SCOPE))return;

    // Media files are not included in the offline cache.

    if(

        /\.(mp3|mp4)$/i.test(url.pathname)||

        request.headers.has('range')

    )return;

    // Application navigation.

    if(request.mode==='navigate'){

        event.respondWith(

            caches.open(CACHE).then(async cache=>{

                const cached=await cache.match(

                    new URL('index.html',SCOPE).href

                );

                return cached||fetch(request);

            })

        );

        return;

    }

    // Optional tutorial artwork is cached when available, including offline use.
    if(url.href===TUTORIAL_ART_URL){
        event.respondWith(caches.open(CACHE).then(async cache=>{
            const cached=await cache.match(request);
            if(cached)return cached;
            const response=await fetch(request);
            if(response.ok)await cache.put(request,response.clone());
            return response;
        }));
        return;
    }

    // Versioned application resources.

    if(SHELL_URLS.has(url.href)){

        event.respondWith(

            caches.open(CACHE).then(async cache=>{

                const cached=await cache.match(request);

                return cached||fetch(request);

            })

        );

    }

});
