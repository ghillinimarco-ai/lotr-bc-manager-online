/* ==========================================================
   STORAGE MANAGEMENT UI
   Phase 10 - Step 10.3D
   ========================================================== */

(function(){

    'use strict';

    function formatSize(chars){

        return (chars/1024).toFixed(2)+
            ' KiB (stima)';
    }

    async function open(){

        if(document.getElementById('bc-storage-panel')){
            return;
        }

        if(!window.BCStorageRuntime||
           !BCStorageRuntime.active){

            toast('Archivio ottimizzato non attivo');
            return;
        }

        const overlay=document.createElement('div');

        overlay.id='bc-storage-panel';

        overlay.style.cssText=
            'position:fixed;inset:0;z-index:99990;'+
            'background:rgba(0,0,0,.75);'+
            'display:flex;align-items:center;'+
            'justify-content:center;padding:16px;';

        const panel=document.createElement('div');

        panel.className='card';

        panel.style.cssText=
            'width:100%;max-width:440px;'+
            'max-height:85vh;overflow:auto;'+
            'padding:20px;box-sizing:border-box;';

        panel.setAttribute('role','dialog');
        panel.setAttribute('aria-modal','true');
        panel.setAttribute(
            'aria-label','Gestione archivio'
        );

        panel.innerHTML=`
            <h2>💾 Gestione archivio</h2>

            <div id="bc-storage-info"
                 style="line-height:1.9;margin:15px 0">
                Verifica archivio...
            </div>

            <div id="bc-storage-status"
                 style="line-height:1.7;margin-bottom:15px">
            </div>

            <div style="display:grid;gap:10px">

                <button class="btn"
                        id="bc-storage-audit">
                    🛡 Verifica integrità
                </button>

                <button class="btn"
                        id="bc-storage-retry">
                    ↻ Ripeti salvataggio
                </button>

                <button class="btn"
                        id="bc-storage-cleanup"
                        disabled>
                    🗑 Elimina vecchio archivio
                </button>

                <button class="btn"
                        id="bc-storage-close">
                    Chiudi
                </button>

            </div>
        `;

        overlay.appendChild(panel);
        document.body.appendChild(overlay);

        const info=panel.querySelector(
            '#bc-storage-info'
        );

        const statusBox=panel.querySelector(
            '#bc-storage-status'
        );

        const auditButton=panel.querySelector(
            '#bc-storage-audit'
        );

        const retryButton=panel.querySelector(
            '#bc-storage-retry'
        );

        const cleanupButton=panel.querySelector(
            '#bc-storage-cleanup'
        );

        const closeButton=panel.querySelector(
            '#bc-storage-close'
        );

        let busy=false;

        function lock(value){

            busy=value;

            auditButton.disabled=value;
            retryButton.disabled=value;
            closeButton.disabled=value;

            if(value){
                cleanupButton.disabled=true;
            }
        }

        function showStatus(){

            const s=BCStorageRuntime.status();

            statusBox.textContent='';

            const rows=[

                ['Immagini in elaborazione',s.pending],

                ['Archiviazioni fallite',s.failed],

                ['Processo attivo',s.worker?'Sì':'No'],

                ['Errore salvataggio',
                    s.saveError||'Nessuno']

            ];

            for(const row of rows){

                const line=document.createElement('div');

                const value=document.createElement('b');

                line.textContent=row[0]+': ';

                value.textContent=String(row[1]);

                line.appendChild(value);

                statusBox.appendChild(line);
            }

            return s;
        }

        function showError(err){

            console.error('[STORAGE-UI]',err);

            info.textContent=

                '⚠ Verifica non riuscita: '+

                (err.message||String(err));

            cleanupButton.disabled=true;
        }

        function showReport(report){

            info.innerHTML=`

                <div>Stato: <b>Ottimizzato</b></div>

                <div>Armate:
                    <b>${report.armies}</b>
                </div>

                <div>Database:
                    <b>${formatSize(report.compactChars)}</b>
                </div>

                <div>Vecchio archivio:
                    <b>${formatSize(report.legacyChars)}</b>
                </div>

                <div>Immagini archiviate:
                    <b>${report.storedImages}</b>
                </div>

                <div>Immagini referenziate:
                    <b>${report.referencedImages}</b>
                </div>

                <div>Immagini mancanti:
                    <b>${report.missingImages}</b>
                </div>

                <div>Immagini inutilizzate:
                    <b>${report.unusedImages}</b>
                </div>

                <hr>

                <div>Integrità:
                    <b>
                        ${report.ok?
                            '✅ Verificata':
                            '⚠ Non verificata'}
                    </b>
                </div>

            `;

            cleanupButton.disabled=

                !report.ok||

                report.legacyChars===0;

            cleanupButton.textContent=

                report.legacyChars===0?

                '✅ Vecchio archivio già rimosso':

                '🗑 Elimina vecchio archivio';
        }

        async function refresh(){

            if(busy)return;

            lock(true);

            info.textContent=
                'Verifica integrità in corso...';

            try{

                const report=
                    await BCStorageMaintenance.audit();

                showReport(report);

            }catch(err){

                showError(err);

            }finally{

                lock(false);

                try{
                    showStatus();
                }catch(err){
                    showError(err);
                }
            }
        }

        async function retry(){

            if(busy)return;

            lock(true);

            info.textContent=
                'Nuovo tentativo di salvataggio...';

            try{

                const s=BCStorageRuntime.status();

                if(s.worker){

                    throw new Error(
                        'Archiviazione già in corso. '+
                        'Ripeti la verifica al termine.'
                    );
                }

                const saved=BCStorageRuntime.retry();

                if(!saved){

                    throw new Error(

                        save.lastError||

                        'Salvataggio non riuscito'
                    );
                }

                info.textContent=

                    'Snapshot salvato. '+
                    'Verifica delle immagini in corso.';

                const current=showStatus();

                if(current.worker||current.pending){

                    info.textContent=

                        'Elaborazione immagini avviata. '+
                        'Premi Verifica integrità '+
                        'al termine del processo.';

                }else{

                    const report=

                        await BCStorageMaintenance.audit();

                    showReport(report);
                }

            }catch(err){

                showError(err);

            }finally{

                lock(false);

                try{
                    showStatus();
                }catch(err){
                    showError(err);
                }
            }
        }

        async function cleanup(){

            if(busy)return;

            const accepted=confirm(

                'Eliminare il vecchio archivio?\n\n'+

                'Le armate e le fotografie attuali '+

                'rimarranno nel nuovo archivio.\n\n'+

                'Non potrai tornare a una versione '+

                'precedente senza ripristinare un backup.\n\n'+

                'Conferma soltanto se hai esportato e '+

                'verificato un backup JSON aggiornato '+

                'di tutte le armate e hai chiuso '+

                'eventuali altre schede dell’app.'
            );

            if(!accepted)return;

            lock(true);

            try{

                const report=

                    await BCStorageMaintenance.audit();

                if(!report.ok){

                    throw new Error(
                        'Verifica integrità non superata'
                    );
                }

                const status=
                    BCStorageRuntime.status();

                if(!status.active||
                   status.pending||
                   status.failed||
                   status.worker||
                   status.saveFailed){

                    throw new Error(
                        'Archivio non pronto'
                    );
                }

                localStorage.removeItem(
                    'lotr_bc_online_v2'
                );

                const finalReport=

                    await BCStorageMaintenance.audit();

                if(!finalReport.ok||
                   finalReport.legacyChars!==0){

                    throw new Error(
                        'Verifica finale non superata'
                    );
                }

                showReport(finalReport);

                toast('Vecchio archivio rimosso');

            }catch(err){

                showError(err);

            }finally{

                lock(false);

                try{
                    showStatus();
                }catch(err){
                    showError(err);
                }
            }
        }

        auditButton.onclick=refresh;

        retryButton.onclick=retry;

        cleanupButton.onclick=cleanup;

        closeButton.onclick=function(){

            if(!busy){
                overlay.remove();
            }
        };

        overlay.addEventListener(
            'click',
            function(e){

                if(e.target===overlay&&!busy){
                    overlay.remove();
                }
            }
        );

        await refresh();
    }

    window.BCStorageUI=Object.freeze({

        open:open

    });

})();
