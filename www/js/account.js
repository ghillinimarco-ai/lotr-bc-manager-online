(function(root){
    'use strict';
    const messages = {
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
    const dialog=$('bcAccountDialog'), entry=$('bcAccountOpen'), form=$('bcAccountForm');
    const field=$('bcAccountEmail'), password=$('bcAccountPassword'), confirm=$('bcAccountConfirm');
    const status=$('bcAccountStatus'), submit=$('bcAccountSubmit');
    let service=null, loading=null, user=null, busy=false, mode='login', initialized=false;
    const network=()=>navigator.onLine!==false;
    function tell(text){status.textContent=text;}
    function clearSecrets(){password.value='';confirm.value='';}
    function paint(){
        entry.textContent=user?'Account ✓':'Account';
        $('bcAccountUser').hidden=!user;
        form.hidden=!!user;
        $('bcAccountAddress').textContent=user?.email||'';
        $('bcAccountVerification').textContent=user?.verified?'Email verificata.':'Email da verificare.';
        $('bcAccountVerify').hidden=!!user?.verified;
        $('bcAccountRefresh').hidden=!!user?.verified;
        $('bcAccountPassRow').hidden=mode==='reset';password.required=mode!=='reset';
        $('bcAccountConfirmRow').hidden=mode!=='register';confirm.required=mode==='register';
        password.autocomplete=mode==='register'?'new-password':'current-password';
        submit.textContent=mode==='register'?'Crea account':mode==='reset'?'Invia email di recupero':'Accedi';
        $('bcAccountRegister').hidden=mode==='register';$('bcAccountLogin').hidden=mode==='login';$('bcAccountReset').hidden=mode==='reset';
        dialog.querySelectorAll('button:not([data-account-close]),input').forEach(el=>{el.disabled=busy;});
    }
    function setUser(value){user=value;paint();}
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
    entry.addEventListener('click',()=>{
        if(root.__tutOpen||dialog.open)return;
        if(!busy)switchMode('login');
        dialog.showModal();paint();
        if(!initialized&&!busy)perform(async()=>{tell(network()?'':'Connessione assente. Puoi continuare a giocare senza account.');},{offline:true});
    });
    dialog.addEventListener('close',()=>{clearSecrets();field.value='';});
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
    $('bcAccountRefresh').addEventListener('click',()=>perform(async auth=>{setUser(await auth.refresh());tell(user?.verified?'Email verificata.':'Verifica ancora in attesa.');}));
    $('bcAccountLogout').addEventListener('click',()=>perform(async auth=>{await auth.logout();setUser(null);switchMode('login');tell('Account disconnesso. Le armate locali restano sul dispositivo.');},{offline:true}));
    // Lazy initialization on opening Account; no new network dependency at app startup.
    paint();
})(typeof window==='undefined'?globalThis:window);
