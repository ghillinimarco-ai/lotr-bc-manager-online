(function(root){
    'use strict';
    const messages = {
         'backup/denied':'Backup non autorizzato o aggiornato da un altro dispositivo. Controlla di nuovo il backup prima di riprovare.',
        'backup/network':'Connessione interrotta o esito non confermato. Controlla il backup online prima di riprovare.',
        'backup/invalid':'Backup non valido o versione non supportata.',
        'backup/selection':'Salva una selezione di 1–30 armate confermate, senza battaglie in corso.',
        'backup/size':'Backup troppo grande: seleziona meno armate (massimo 256 KiB).',
        'auth/invalid-email':'Indirizzo email non valido.',
        'auth/weak-password':'Scegli una password più sicura.',
        'auth/email-already-in-use':'Impossibile creare l’account. Prova ad accedere o a recuperare la password.',
        'auth/invalid-credential':'Email o password non valide.',
        'auth/invalid-login-credentials':'Email o password non valide.',
        'auth/wrong-password':'Email o password non valide.',
        'auth/user-not-found':'Email o password non valide.',
        'auth/user-disabled':'Account non disponibile.',
        'auth/too-many-requests':'Troppi tentativi. Attendi prima di riprovare.',
        'auth/network-request-failed':'Connessione Internet non disponibile. Riprova.',
        'auth/operation-not-allowed':'Accesso con email e password non ancora attivato.',
        'auth/busy':'Operazione già in corso.',
        'auth/delete-incomplete':'Il backup è stato chiuso definitivamente, ma la cancellazione dell’account non è confermata. Riapri Sicurezza account e riprova con la password.',
        'auth/requires-recent-login':'Conferma di nuovo la password.',
        'auth/invalid-display-name':'Inserisci un nome da 2 a 40 caratteri, senza caratteri di controllo.',
        'auth/profile-unavailable':'Verifica l’email e controlla di essere connesso all’account corretto.',
        'auth/already-signed-in':'Account già connesso. Disconnettiti prima di accedere con un altro account.'
    };
    const message = error => messages[error?.code] || 'Operazione non riuscita. Riprova.';
    function validate(mode,email,password,confirm){
        if(!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))return 'Inserisci un indirizzo email valido.';
        if(mode==='reset')return '';
        if(!password)return 'Inserisci la password.';
        if(mode==='register' && password.length<8)return 'Usa almeno 8 caratteri per la password.';
        if(mode==='register' && password!==confirm)return 'Le password non coincidono.';
        return '';
    }
    if(typeof module==='object'&&module.exports){module.exports={message,validate};return;}
    const $=id=>document.getElementById(id);
    const dialog=$('bcAccountDialog'), form=$('bcAccountForm');
    const field=$('bcAccountEmail'), password=$('bcAccountPassword'), confirm=$('bcAccountConfirm');
    const status=$('bcAccountStatus'), submit=$('bcAccountSubmit');
    let service=null, loading=null, user=null, busy=false, mode='login', initialized=false;
    let cloud=null, cloudUid=null;
    let profileUid=null, selection=[], armies=[], selectionReady=false;
    const profileName=$('bcAccountName'), roster=$('bcAccountArmyList'), selectionStatus=$('bcAccountSelectionStatus');
    const profileAPI=root.BCAccountProfile, backupAPI=root.BCAccountBackup, syncAPI=root.BCAccountSync;
    let syncTimer=null,lastSyncCheck=0,syncNote='',syncRunning=false;
    const MIN_SYNC_INTERVAL=60000, SYNC_POLL=300000;
    function syncStore(){return syncAPI.deviceStore();}
    function syncState(uid=user?.uid){
        try{const store=syncStore();return uid&&store.activeUid()===uid?store.read(uid):null;}catch(_){return null;}
    }
    function syncMessage(text){syncNote=text;syncPaint();}
    function syncPaint(){
        const state=syncState();
        const closed=cloud?.closed&&cloudUid===user?.uid;
        const text=closed?'Backup chiuso definitivamente: completa la cancellazione dell’account.':state?.state==='conflict'?'Conflitto: il cloud è cambiato. Controlla il backup, scegli se ripristinarlo come nuove copie o salvare la tua versione locale, poi riattiva.':
            state?.state==='selection'?'Selezione cambiata. Salva manualmente il nuovo backup e riattiva.':
            state?(syncNote||'Attiva su questo dispositivo.'):'Disattivata.';
        $('bcAccountSyncStatus').textContent=text;
        $('bcAccountSyncEnable').disabled=busy||!user?.verified||!selectionReady||closed||state?.state==='active';
        $('bcAccountSyncNow').disabled=busy||closed||!state||state.state!=='active'||!network();
        $('bcAccountSyncDisable').disabled=busy||!state;
        paintEntry();
        const summary=$('bcAccountSyncSummary');
        if(summary)summary.textContent=closed?'Chiuso':state?.state==='conflict'||state?.state==='selection'?'Sospesa':state?'Attiva':'Disattivata';
    }
    function getSyncLocal(uid){
        if(!cloudAllowed()||save.w)throw Error('Archivio occupato o non salvato');
        const saved=profileAPI.deviceStore().read(uid,localArmies());
        if(saved.missing||!saved.ids.length)throw {code:'sync/selection'};
        const payload=backupAPI.prepare(DB,saved.ids);
        // A stale tab must never sync a memory snapshot different from durable storage.
        if(syncAPI.persistedPayload(saved.ids,!!root.BCStorageRuntime?.active,backupAPI.prepare)!==payload)throw Error('Archivio locale cambiato: ricarica');
        return {ids:saved.ids,payload};
    }
    function stopSync(uid){
        if(syncStore().activeUid()===uid)syncStore().disable(uid);
        if(syncTimer){clearTimeout(syncTimer);syncTimer=null;}
        syncNote='';syncPaint();
    }
    function scheduleSync(delay=5000){
        if(!syncState()||syncState().state!=='active'||syncTimer)return;
        syncTimer=setTimeout(()=>{syncTimer=null;runSync().catch(()=>{});},Math.max(delay,MIN_SYNC_INTERVAL-(Date.now()-lastSyncCheck)));
    }
    async function runSync(force=false){
        const uid=user?.uid,state=syncState(uid);
        if(!state||state.state!=='active'||!user?.verified||syncRunning)return;
        if(busy||(!force&&dialog.open)||document.hidden||!cloudAllowed()||!network()){
            if(!network())syncMessage('Offline: le modifiche rimangono sul dispositivo.');
            return;
        }
        if(!force&&Date.now()-lastSyncCheck<MIN_SYNC_INTERVAL){scheduleSync();return;}
        let local;
        try{local=getSyncLocal(uid);}catch(error){if(error?.code==='sync/selection'){try{syncStore().write(uid,{...state,state:'selection'});syncPaint();}catch(_){syncMessage('Impossibile salvare lo stato di sincronizzazione.');}}else syncMessage('Sincronizzazione in attesa: verifica che le armate siano salvate e non in battaglia.');return;}
        if(!syncAPI.sameIds(state.ids,local.ids)){
            try{syncStore().write(uid,{...state,state:'selection'});syncPaint();}catch(_){syncMessage('Impossibile salvare lo stato di sincronizzazione.');}return;
        }
        const sameState=()=>user?.uid===uid&&user.verified&&JSON.stringify(syncState(uid))===JSON.stringify(state);
        const stillCurrent=()=>{
            if(!sameState()||!network()||document.hidden||!cloudAllowed())return false;
            try{const next=getSyncLocal(uid);return syncAPI.sameIds(local.ids,next.ids)&&next.payload===local.payload;}catch(_){return false;}
        };
        syncRunning=true;busy=true;lastSyncCheck=Date.now();syncMessage('Verifica del backup online…');paint();
        try{
            const result=await syncAPI.tick({uid,state,ids:local.ids,payload:local.payload,auth:service,stillCurrent});
            if(!sameState())return;
            if(['conflict','selection'].includes(result.kind)){
                syncStore().write(uid,{...state,state:result.kind});if(result.remote)showCloud(result.remote,uid);syncPaint();
            }else if(['current','synced'].includes(result.kind)){
                syncStore().write(uid,{...state,revision:result.revision,hash:result.hash});
                if(result.remote)showCloud(result.remote,uid);
                syncMessage(result.kind==='synced'?'Backup aggiornato automaticamente.':'Backup aggiornato: nessuna modifica da inviare.');
            }else if(result.kind==='uncertain'){syncMessage('Esito non confermato. Verrà verificato prima di un nuovo invio.');}
            else syncMessage('Sincronizzazione rinviata: archivio o connessione cambiati.');
        }catch(error){syncMessage(message(error));}
        finally{syncRunning=false;busy=false;paint();}
    }

    function localArmies(){
        if(root.__tutOpen||root.BCTutorialSandbox?.active||root.BCBattleTransactionActive?.deferSave||typeof DB==='undefined')throw Error('Archivio non disponibile');
        return profileAPI.listArmies(DB);
    }
    function clearCloud(){cloud=null;cloudUid=null;$('bcAccountCloudStatus').textContent='Controlla il backup disponibile.';}
    function showCloud(value,uid){
        if(value?.closed===true&&root.BCCampaignTestEntry?.enabled())root.BCCampaignTestEntry.accountClosed(uid);
        if(user?.uid!==uid||!user.verified)throw {code:'auth/profile-unavailable'};
        cloud=value;cloudUid=uid;
        $('bcAccountCloudStatus').textContent=value.closed?'Backup chiuso definitivamente. Completa la cancellazione dell’account.':value.armies.length?
            value.armies.length+' armate · '+new Date(value.updatedAt).toLocaleString('it-IT')+' · '+value.armies.map(a=>a.name).join(', '):
            'Nessun backup online disponibile.';
    }
    function cloudAllowed(){
        return !root.__tutOpen&&!root.BCTutorialSandbox?.active&&!root.BCBattleTransactionActive?.deferSave&&!root.BCLobby?.isActive()&&typeof DB!=='undefined'&&typeof S!=='undefined'&&!S.adv;
    }
    function selectionMessage(text){selectionStatus.textContent=text;}
    function renderArmies(){
        roster.replaceChildren();
        if(!armies.length){const p=document.createElement('p');p.textContent='Nessuna armata locale disponibile.';roster.append(p);return;}
        for(const a of armies){
            const label=document.createElement('label');label.className='bc-account-army';
            const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.checked=selection.includes(a.id);checkbox.disabled=busy||!selectionReady||!a.eligible;
            const name=document.createElement('span');name.textContent=a.name+(a.eligible?'':a.faction?' — configurazione da confermare':' — compagnia non selezionata');
            checkbox.addEventListener('change',()=>{
                if(busy||!selectionReady||profileUid!==user?.uid)return;
                selection=profileAPI.reconcile(checkbox.checked?[...selection,a.id]:selection.filter(id=>id!==a.id),armies);
                selectionMessage(selection.length+' armate selezionate · modifiche non salvate.');
            });
            label.append(checkbox,name);roster.append(label);
        }
    }
    function loadSelection(){
        profileUid=user?.verified?user.uid:null;selection=[];armies=[];selectionReady=false;
        if(!profileUid){renderArmies();selectionMessage('');return;}
        try{
            armies=localArmies();const saved=profileAPI.deviceStore().read(profileUid,armies);selection=saved.ids;selectionReady=true;
            selectionMessage(selection.length+' armate preparate su questo dispositivo.'+(saved.missing?' Alcune armate non sono più disponibili; salva per aggiornare la selezione.':''));
        }catch(_){selectionMessage('Selezione locale non disponibile. Riapri Account dopo il caricamento o verifica l’archivio.');}
        renderArmies();
    }
    function selectMany(all){
        if(busy||!selectionReady||profileUid!==user?.uid)return;
        selection=all?armies.filter(a=>a.eligible).map(a=>a.id):[];
        renderArmies();selectionMessage(selection.length+' armate selezionate · modifiche non salvate.');
    }
    const network=()=>navigator.onLine!==false;
    function tell(text){status.textContent=text;}
    function clearSecrets(){password.value='';confirm.value='';$('bcAccountDeletePassword').value='';$('bcAccountDeleteConfirm').value='';}
    function closeDeletePanel(){$('bcAccountDeletePanel').hidden=true;clearSecrets();}
    function deleteAllowed(){return !root.__tutOpen&&!root.BCTutorialSandbox?.active&&!root.BCBattleTransactionActive?.deferSave&&!root.BCLobby?.isActive()&&!(typeof S!=='undefined'&&S.adv)&&!document.hidden&&network();}
    function entryLabel(){
        const state=syncState();
        return user?.verified?(state&&state.state!=='active'?'Account ✓ ⚠':'Account ✓'):user?'Account !':'Account';
    }
    function paintEntry(){const entry=$('bcAccountOpen');if(entry)entry.textContent=entryLabel();}
    function paint(){
        paintEntry();
        $('bcAccountUser').hidden=!user;
        form.hidden=!!user;
        $('bcAccountAddress').textContent=user?.email||'';
        $('bcAccountVerification').textContent=user?.verified?'Email verificata.':'Email da verificare per accedere al profilo e preparare le armate.';
        $('bcAccountVerify').hidden=!!user?.verified;
        $('bcAccountRefresh').hidden=!user;
        $('bcAccountRefresh').textContent=user?.verified?'Aggiorna profilo':'Ho verificato l’email';
        $('bcAccountProfilePanel').hidden=!(user?.verified&&user.uid);
        $('bcAccountProfileHint').textContent='Il nome giocatore viene salvato nell’account Firebase. La selezione resta locale finché non avvii un backup.';
        $('bcAccountPassRow').hidden=mode==='reset';password.required=mode!=='reset';
        $('bcAccountConfirmRow').hidden=mode!=='register';confirm.required=mode==='register';
        password.autocomplete=mode==='register'?'new-password':'current-password';
        submit.textContent=mode==='register'?'Crea account':mode==='reset'?'Invia email di recupero':'Accedi';
        $('bcAccountRegister').hidden=mode==='register';$('bcAccountLogin').hidden=mode==='login';$('bcAccountReset').hidden=mode==='reset';
        dialog.querySelectorAll('button:not([data-account-close]),input').forEach(el=>{el.disabled=busy;});
        $('bcAccountSelectionSave').disabled=busy||!selectionReady;
        $('bcAccountSelectAll').disabled=busy||!selectionReady||!armies.some(a=>a.eligible);
        $('bcAccountSelectNone').disabled=busy||!selectionReady;
        $('bcAccountCloudRead').disabled=busy||!user?.verified;
        $('bcAccountCloudWrite').disabled=busy||!user?.verified||!selectionReady||!!cloud?.closed;
        $('bcAccountCloudRestore').disabled=busy||!cloud?.payload||cloudUid!==user?.uid;
        $('bcAccountCloudDelete').disabled=busy||!cloud?.payload||cloudUid!==user?.uid;
        $('bcAccountClose').disabled=busy;
        syncPaint();
        // Recreate only the checkboxes, preserving the user's current selection.
        renderArmies();
    }
    function setUser(value){
        const changed=user?.uid!==value?.uid||user?.verified!==value?.verified;
        if(changed||user?.displayName!==value?.displayName)profileName.value=value?.displayName||'';
        user=value;
        root.BCCampaignOffline?.onIdentity(value);
        root.BCLobby?.accountChanged?.(value);
        if(changed){closeDeletePanel();clearCloud();loadSelection();syncNote='';if(syncTimer){clearTimeout(syncTimer);syncTimer=null;}lastSyncCheck=0;scheduleSync();}
        paint();
    }
    async function init(){
        if(initialized)return service;
        if(loading)return loading;
        if(!root.BCOnline?.snapshot().configured)throw Error('Firebase non configurato');
        loading=import('./online-sdk.mjs').then(async sdk=>{
            service ||= sdk.createAccountAuth(root.BCOnlineConfig);
            setUser(await service.ready());service.subscribe(setUser);initialized=true;return service;
        }).finally(()=>{loading=null;});
        return loading;
    }
    function switchMode(next){mode=next;clearSecrets();tell('');paint();}
    async function perform(action,{offline=false}={}){
        if(busy||root.__tutOpen)return;
        if(!offline&&!network()){tell('Connessione assente. Puoi continuare a giocare senza account.');return;}
        busy=true;paint();tell('Operazione in corso…');
        try{await action(await init());}
        catch(error){tell(message(error));}
        finally{busy=false;paint();}
    }
    function open(){
        if(root.__tutOpen||dialog.open)return;
        if(!busy)switchMode('login');
        dialog.showModal();dialog.scrollTop=0;
        dialog.querySelectorAll('.bc-account-section').forEach((section,index)=>section.open=index===0);
        if(!busy){clearCloud();profileName.value=user?.displayName||'';loadSelection();}paint();
        if(!initialized&&!busy)perform(async()=>{tell(network()?'':'Connessione assente. Puoi continuare a giocare senza account.');},{offline:true});
    }
    root.BCAccountUI=Object.freeze({open,label:entryLabel,tutorialBusy:()=>busy||syncRunning||!!loading});
    dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
    dialog.addEventListener('close',()=>{closeDeletePanel();field.value='';scheduleSync();});
    $('bcAccountClose').addEventListener('click',()=>dialog.close());
    $('bcAccountRegister').addEventListener('click',()=>switchMode('register'));
    $('bcAccountLogin').addEventListener('click',()=>switchMode('login'));
    $('bcAccountReset').addEventListener('click',()=>switchMode('reset'));
    form.addEventListener('submit',event=>{
        event.preventDefault();if(busy)return;
        const email=field.value.trim(), pass=password.value, currentMode=mode;
        const invalid=validate(currentMode,email,pass,confirm.value);if(invalid){tell(invalid);return;}
        clearSecrets();
        perform(async auth=>{
            if(currentMode==='register'){
                const result=await auth.register(email,pass);setUser(result.user);
                tell(result.verificationSent?'Account creato. Controlla la tua casella email per verificarlo.':'Account creato. Puoi richiedere nuovamente l’email di verifica.');
            }else if(currentMode==='reset'){
                await auth.reset(email);tell('Se esiste un account associato, riceverai le istruzioni di recupero via email.');
            }else{setUser(await auth.login(email,pass));tell('Accesso effettuato.');}
        });
    });
    $('bcAccountVerify').addEventListener('click',()=>perform(async auth=>{await auth.verify();tell('Email di verifica inviata.');}));
    $('bcAccountRefresh').addEventListener('click',()=>perform(async auth=>{setUser(await auth.refresh());profileName.value=user?.displayName||'';tell(user?.verified?'Profilo aggiornato.':'Verifica ancora in attesa.');}));
    $('bcAccountNameSave').addEventListener('click',()=>{
        const uid=user?.uid,name=profileName.value;
        if(!user?.verified||!uid)return;
        perform(async auth=>{setUser(await auth.profileName(name,uid));profileName.value=user?.displayName||'';tell('Nome giocatore salvato.');});
    });
    $('bcAccountSelectAll').addEventListener('click',()=>selectMany(true));
    $('bcAccountSelectNone').addEventListener('click',()=>selectMany(false));
    $('bcAccountSelectionSave').addEventListener('click',()=>{
        if(!selectionReady||!user?.verified||profileUid!==user.uid)return;
        const expected=user.uid, ids=selection.slice();
        perform(async auth=>{
            const current=await auth.ready();
            if(current?.uid!==expected||!current.verified||current.uid!==profileUid){setUser(current);throw {code:'auth/profile-unavailable'};}
            try{
                const fresh=localArmies();selection=profileAPI.deviceStore().save(expected,ids,fresh);armies=fresh;
                const sync=syncState(expected);if(sync&&!syncAPI.sameIds(sync.ids,selection))syncStore().write(expected,{...sync,state:'selection'});
                selectionMessage(selection.length+' armate preparate su questo dispositivo.');tell('Selezione salvata. Pronta per il backup manuale.');
            }catch(_){loadSelection();tell('Selezione non salvata. Controlla l’archivio e riprova.');}
        },{offline:true});
    });
    $('bcAccountCloudRead').addEventListener('click',()=>{
        const uid=user?.uid;if(!user?.verified)return;
        perform(async auth=>{clearCloud();showCloud(await auth.backupRead(uid),uid);tell('Backup verificato.');});
    });
    $('bcAccountCloudWrite').addEventListener('click',()=>{
        const uid=user?.uid;if(!user?.verified)return;
        perform(async auth=>{
            if(!cloudAllowed())throw {code:'backup/selection'};
            const saved=profileAPI.deviceStore().read(uid,localArmies());
            if(saved.missing||JSON.stringify(saved.ids)!==JSON.stringify(selection))throw {code:'backup/selection'};
            const payload=backupAPI.prepare(DB,saved.ids);
            clearCloud();const previous=await auth.backupRead(uid);showCloud(previous,uid);if(previous.closed){tell('Backup chiuso definitivamente. Completa la cancellazione dell’account.');return;}
            if(!root.confirm('Salvare '+saved.ids.length+' armate senza fotografie? '+(previous.payload?'Sostituirà l’intero backup precedente di '+previous.armies.length+' armate.':'Verrà creata una copia online.')))return;
            if(!cloudAllowed()||user?.uid!==uid)throw {code:'backup/selection'};
            stopSync(uid);clearCloud();const result=await auth.backupWrite(uid,payload,previous.revision);
            if(result.revision!==previous.revision+1||result.payload!==payload)throw {code:'backup/network'};
            showCloud(result,uid);tell('Backup online salvato e confermato.');
        });
    });
    $('bcAccountCloudRestore').addEventListener('click',()=>{
        const uid=user?.uid;if(!user?.verified||!cloud?.payload||cloudUid!==uid)return;
        perform(async auth=>{
            if(!cloudAllowed())throw {code:'backup/selection'};
            clearCloud();const value=await auth.backupRead(uid);showCloud(value,uid);
            if(!value.payload){tell('Nessun backup disponibile.');return;}
            if(!root.confirm('Ripristinare '+value.armies.length+' armate come nuove copie senza fotografie? Le armate esistenti non vengono sovrascritte. Ripetendo il ripristino verranno create altre copie.'))return;
            if(!cloudAllowed()||user?.uid!==uid)throw {code:'backup/selection'};
            stopSync(uid);const count=restoreCloudBackup(value.payload);loadSelection();tell(count+' armate ripristinate come nuove copie.');
        });
    });
    $('bcAccountCloudDelete').addEventListener('click',()=>{
        const uid=user?.uid;if(!user?.verified||!cloud?.payload||cloudUid!==uid)return;
        perform(async auth=>{
            clearCloud();const value=await auth.backupRead(uid);showCloud(value,uid);
            if(!value.payload||!root.confirm('Eliminare tutte le armate dal backup online? Le armate e le fotografie locali rimangono sul dispositivo.'))return;
            stopSync(uid);clearCloud();const result=await auth.backupWrite(uid,'',value.revision);
            if(result.payload!==''||result.revision!==value.revision+1)throw {code:'backup/network'};
            showCloud(result,uid);tell('Backup online eliminato. Armate locali inalterate.');
        });
    });
    $('bcAccountSyncEnable').addEventListener('click',()=>{
        const uid=user?.uid;if(!user?.verified)return;
        perform(async auth=>{
            let local;try{local=getSyncLocal(uid);}catch(_){tell('Salva le armate e la selezione locale prima di attivare.');return;}
            if(!syncAPI.sameIds(local.ids,selection)){tell('Salva prima la selezione.');return;}
            const remote=await auth.backupRead(uid);showCloud(remote,uid);
            if(remote.payload!==local.payload){tell('Il backup non coincide. Salva manualmente la versione locale o ripristina quella online prima di attivare.');return;}
            if(!root.confirm('Attivare il backup automatico delle '+local.ids.length+' armate selezionate su questo dispositivo? In caso di conflitto nessuna armata sarà sovrascritta.'))return;
            if(user?.uid!==uid||getSyncLocal(uid).payload!==local.payload)throw {code:'backup/selection'};
            syncStore().enable(uid,await syncAPI.baseline(local.ids,remote,local.payload));lastSyncCheck=Date.now();
            syncMessage('Attiva. Il backup coincide con le armate locali.');tell('Sincronizzazione attivata.');
        });
    });
    $('bcAccountSyncNow').addEventListener('click',()=>runSync(true).catch(()=>{}));
    $('bcAccountSyncDisable').addEventListener('click',()=>{
        if(busy||!user?.uid)return;
        try{stopSync(user.uid);tell('Sincronizzazione disattivata. Il backup esistente rimane online.');}catch(_){tell('Impossibile disattivare. Riprova.');}
    });
    $('bcAccountDeleteOpen').addEventListener('click',()=>{
        if(busy||!user?.uid)return;
        if(!deleteAllowed()){tell('Concludi la battaglia o il tutorial e collegati a Internet prima di eliminare l’account.');return;}
        clearSecrets();$('bcAccountDeletePanel').hidden=false;
        if(root.BCCampaignTestEntry?.enabled()&&!$('bcAccountDeletePanel').querySelector('[data-campaign-delete-note]')){const note=document.createElement('p');note.dataset.campaignDeleteNote='';note.textContent='Campagne: il vecchio account perderà i diritti definitivamente. Risultati e riferimenti storici condivisi restano conservati; trasferisci le campagne di cui sei fondatore e risolvi gli incontri pendenti prima di eliminare l’account. Le bozze locali associate al vecchio UID non saranno più accessibili.';$('bcAccountDeletePanel').prepend(note);}
        $('bcAccountDeletePassword').focus();
    });
    $('bcAccountDeleteCancel').addEventListener('click',()=>{closeDeletePanel();tell('Cancellazione annullata.');});
    $('bcAccountDeleteSubmit').addEventListener('click',()=>{
        if(busy||!user?.uid||$('bcAccountDeletePanel').hidden)return;
        if(!deleteAllowed()){tell('Operazione disponibile solo online, fuori da battaglie e tutorial.');return;}
        const uid=user.uid, pass=$('bcAccountDeletePassword').value, phrase=$('bcAccountDeleteConfirm').value;
        if(!pass||phrase!=='ELIMINA'){tell('Inserisci la password attuale e scrivi ELIMINA.');return;}
        clearSecrets();
        perform(async auth=>{
            try{
                await auth.deleteAccount(uid,pass,()=>{
                    if(!deleteAllowed()||user?.uid!==uid)throw {code:'auth/profile-unavailable'};
                    stopSync(uid);syncStore().disable(uid);
                    profileAPI.deviceStore().remove(uid);
                    clearCloud();loadSelection();
                });
                if(root.BCCampaignTestEntry?.enabled())root.BCCampaignTestEntry.accountClosed(uid);
                root.BCLobby?.forgetAccount?.(uid);
                setUser(null);closeDeletePanel();switchMode('login');
                tell('Account personale eliminato. Armate e fotografie locali conservate.');
            }catch(error){
                if(error?.code==='auth/delete-incomplete'&&user?.uid===uid&&user.verified)showCloud({closed:true,payload:'',armies:[]},uid);
                throw error;
            }
        });
    });
    root.BCAccountMultiplayer=Object.freeze({async identity(){if(busy)throw Error('Account occupato');const auth=await init();const value=await auth.ready();return value?{uid:value.uid,verified:value.verified,displayName:value.displayName}:null;}});
    root.BCAccountSyncNotify=()=>scheduleSync();
    root.addEventListener('online',()=>{if(syncState())scheduleSync(0);else resumeSync();});
    root.addEventListener('offline',()=>{if(syncState())syncMessage('Offline: le modifiche rimangono sul dispositivo.');});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(syncState())scheduleSync(0);else resumeSync();}});
    root.addEventListener('storage',e=>{if(e.key?.startsWith('bc-account-sync-v1:'))syncPaint();});
    setInterval(()=>{if(syncState())runSync().catch(()=>{});},SYNC_POLL);
    function resumeSync(){
        if(root.__tutOpen||root.BCTutorialSandbox?.active||initialized||loading||!network())return;
        try{if(!syncStore().activeUid())return;}catch(_){return;}
        init().then(()=>scheduleSync(0)).catch(()=>{});
    }
    root.BCAccountTutorialFinished=()=>{if(syncState())scheduleSync(0);else resumeSync();};
    root.addEventListener('load',()=>Promise.resolve(root.BCBootReady).then(resumeSync).catch(()=>{}));
    $('bcAccountLogout').addEventListener('click',()=>perform(async auth=>{if(root.BCLobby?.usesPersonalAccount?.()){tell('Esci dalla stanza online prima di disconnettere l’account.');return;}stopSync(user?.uid);await auth.logout();setUser(null);switchMode('login');tell('Account disconnesso. Le armate locali restano sul dispositivo.');},{offline:true}));
    // Lazy initialization on opening Account; no new network dependency at app startup.
    paint();
})(typeof window==='undefined'?globalThis:window);

