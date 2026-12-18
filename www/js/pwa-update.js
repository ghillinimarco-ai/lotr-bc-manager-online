/* PWA UPDATE MANAGER - UPDATE VALIDATION TEST */
/* ==========================================================
   PWA UPDATE MANAGER
   Phase 10 - Step 10.3F
   ========================================================== */

(function(){

    'use strict';

    if(!('serviceWorker' in navigator)||
       !/\.github\.io$/.test(location.hostname)){

        return;
    }

    let registration=null;
    let dismissed=null;
    let updating=false;
    let reloading=false;

    function closePanel(){

        const panel=document.getElementById(
            'bc-pwa-update'
        );

        if(panel)panel.remove();
    }

    async function verifyStorage(){

        await window.BCBootReady;

        if(typeof save!=='function'){

            throw new Error(
                'Archivio non ancora disponibile'
            );
        }

        if(!save()){

            throw new Error(

                save.lastError||

                'Salvataggio non riuscito'
            );
        }

        if(window.BCStorageRuntime&&
           BCStorageRuntime.active){

            const status=BCStorageRuntime.status();

            if(status.pending||
               status.worker||
               status.failed||
               status.saveFailed){

                throw new Error(

                    'Archivio non pronto. Apri Gestione '+
                    'archivio e verifica il salvataggio.'

                );
            }

            const report=

                await BCStorageMaintenance.audit();

            if(!report.ok){

                throw new Error(
                    'Verifica integrità non superata'
                );
            }

        }else{

            const raw=localStorage.getItem(
                'lotr_bc_online_v2'
            );

            if(raw!==JSON.stringify(DB)){

                throw new Error(
                    'Database non salvato correttamente'
                );
            }
        }
    }

    function requestActivation(worker){

        return new Promise((resolve,reject)=>{

            const channel=new MessageChannel();

            const timeout=setTimeout(()=>{

                channel.port1.close();

                reject(new Error(

                    'Attivazione non confermata. '+
                    'Chiudi le altre schede e riprova.'

                ));

            },15000);

            channel.port1.onmessage=event=>{

                clearTimeout(timeout);

                channel.port1.close();

                if(event.data&&event.data.ok){

                    resolve();

                }else{

                    reject(new Error(

                        event.data?.error||

                        'Aggiornamento non riuscito'

                    ));
                }
            };

            try{

                worker.postMessage({

                    type:'BC_ACTIVATE_UPDATE'

                },[channel.port2]);

            }catch(err){

                clearTimeout(timeout);

                channel.port1.close();

                reject(err);
            }
        });
    }

    function showUpdate(){

        if(!registration||
           !registration.waiting||
           !navigator.serviceWorker.controller||
           updating||
           dismissed===registration.waiting||

           document.getElementById('bc-pwa-update')){

            return;
        }

        const box=document.createElement('div');

        box.id='bc-pwa-update';

        box.className='bc-pwa-dialog';

        box.setAttribute('role','dialog');
        box.setAttribute('aria-labelledby','bc-pwa-title');

        box.innerHTML=`

            <div class="mb">

                <h3 id="bc-pwa-title">↻ Aggiornamento disponibile</h3>

                <p>
                    È disponibile una nuova versione
                    dell’applicazione.
                </p>

                <p id="bc-pwa-message" role="status" aria-live="polite">

                    Salva le modifiche, termina eventuali
                    battaglie e aggiorna per utilizzare
                    gli ultimi miglioramenti.

                </p>

                <div class="bc-pwa-actions">

                    <button class="btn pri" type="button"
                            id="bc-pwa-install">

                        ↻ Aggiorna ora

                    </button>

                    <button class="btn" type="button"
                            id="bc-pwa-later">

                        Più tardi

                    </button>

                </div>

            </div>
        `;

        document.body.appendChild(box);

        const message=box.querySelector(
            '#bc-pwa-message'
        );

        const installButton=box.querySelector(
            '#bc-pwa-install'
        );

        const laterButton=box.querySelector(
            '#bc-pwa-later'
        );

        laterButton.onclick=function(){

            dismissed=registration.waiting;

            closePanel();
        };

        installButton.onclick=async function(){

            if(updating)return;

            if(!confirm(

                'Aggiornare l’applicazione?\n\n'+

                'Chiudi eventuali altre schede LOTR '+
                'e assicurati di aver terminato '+
                'le operazioni in corso.'

            ))return;

            updating=true;

            installButton.disabled=true;
            laterButton.disabled=true;

            let blocker=null;

            function unlock(){

                if(blocker)blocker.remove();

                box.style.zIndex='99995';
            }

            try{

                blocker=document.createElement('div');

                blocker.style.cssText=

                    'position:fixed;inset:0;'+
                    'z-index:99996;'+
                    'background:rgba(0,0,0,.5);';

                document.body.appendChild(blocker);

                box.style.zIndex='99997';

                message.textContent=

                    'Verifica del salvataggio in corso...';

                await verifyStorage();

                const waiting=registration.waiting;

                if(!waiting){

                    throw new Error(
                        'Aggiornamento non più in attesa'
                    );
                }

                message.textContent=

                    'Attivazione aggiornamento...';

                await requestActivation(waiting);

                message.textContent=

                    'Aggiornamento accettato. '+
                    'Riavvio dell’applicazione...';

                setTimeout(()=>{

                    if(!reloading){

                        message.textContent=

                            'Attivazione non ancora confermata. '+
                            'Riprova oppure chiudi e riapri l’app.';

                        updating=false;

                        installButton.disabled=false;
                        laterButton.disabled=false;

                        unlock();
                    }

                },15000);

            }catch(err){

                console.warn('[PWA-UPDATE]',err);

                message.textContent=

                    '⚠ '+(err.message||String(err));

                updating=false;

                installButton.disabled=false;
                laterButton.disabled=false;

                unlock();
            }
        };
    }

    function watchWorker(worker){

        if(!worker)return;

        worker.addEventListener('statechange',()=>{

            if(worker.state==='installed'){

                showUpdate();
            }
        });
    }

    async function init(){

        try{

            await window.BCBootReady;

            registration=

                await navigator.serviceWorker.register(

                    'sw.js',

                    {updateViaCache:'none'}

                );

            navigator.serviceWorker.addEventListener(

                'controllerchange',

                function(){

                    if(updating&&!reloading){

                        reloading=true;

                        location.reload();
                    }
                }
            );

            registration.addEventListener(

                'updatefound',

                function(){

                    watchWorker(registration.installing);
                }
            );

            watchWorker(registration.installing);

            showUpdate();

            registration.update().catch(err=>{

                console.warn('[PWA-CHECK]',err);

            });

            document.addEventListener(

                'visibilitychange',

                function(){

                    if(document.hidden)return;

                    showUpdate();

                    registration.update().catch(()=>{});
                }
            );

            window.addEventListener('online',()=>{

                registration.update().catch(()=>{});

            });

        }catch(err){

            console.error('[PWA-MANAGER]',err);
        }
    }

    window.BCPWAUpdate=Object.freeze({

        check:async function(){

            if(!registration)return false;

            dismissed=null;

            await registration.update();

            showUpdate();

            return !!registration.waiting;
        }

    });

    if(document.readyState==='complete'){

        init();

    }else{

        window.addEventListener('load',init,{

            once:true

        });
    }

})();
