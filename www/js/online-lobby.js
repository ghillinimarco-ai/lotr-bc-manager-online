(function(root){
    'use strict';
    const ALPHABET='0123456789ABCDEFGHJKMNPQRSTVWXYZ';
    const CODE_RE=/^[0-9A-HJKMNP-TV-Z]{16}$/;
    const INVITE_BASE='https://ghillinimarco-ai.github.io/lotr-bc-manager-online/';
    const LAST_ROOM='bc.online.last-room.v1';
    function normalizeCode(value){
        const code=String(value||'').trim().toUpperCase().replace(/[\s-]/g,'').replace(/O/g,'0').replace(/[IL]/g,'1');
        return CODE_RE.test(code)?code:null;
    }
    function generateCode(random){
        const bytes=random(new Uint8Array(16));
        return Array.from(bytes,byte=>ALPHABET[byte&31]).join('');
    }
    function pretty(code){return code.match(/.{4}/g).join('-');}
    function inviteLink(code){return INVITE_BASE+'#bc-room='+code;}
    function inviteFromHash(hash){
        const match=/^#bc-room=([0-9A-HJKMNP-TV-Z]{16})$/i.exec(hash||'');
        return match?normalizeCode(match[1]):null;
    }
    function roomStatus(state){
        if(!state)return 'Collegamento alla stanza…';
        if(state.closed)return 'Stanza chiusa.';
        if(!state.connected)return 'Connessione in corso o interrotta. Attendi la riconnessione.';
        if(!state.guestJoined)return 'In attesa del secondo giocatore.';
        return state.hostOnline&&state.guestOnline?'Entrambi i giocatori sono connessi.':'Un giocatore non è connesso.';
    }
    // The exported utilities are also exercised by the Node tests.
    if(typeof module==='object'&&module.exports){
        module.exports={normalizeCode,generateCode,pretty,inviteLink,inviteFromHash,roomStatus};return;
    }

    let active=false, busy=false, session=null, state=null, input='', error='', qr='', hint='';
    let lastRoom=null;
    try{lastRoom=normalizeCode(localStorage.getItem(LAST_ROOM));}catch(_){}
    function remember(code){
        lastRoom=code;
        try{if(code)localStorage.setItem(LAST_ROOM,code);else localStorage.removeItem(LAST_ROOM);}catch(_){}
    }
    function esc(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
    const disabled=()=>busy?' disabled':'';
    function button(action,label,extra=''){return '<button type="button" class="btn '+extra+'" data-bc-lobby="'+action+'"'+disabled()+'>'+label+'</button>';}
    function player(label,joined,online,self){
        return '<div class="bc-lobby-player"><strong>'+label+(self?' (tu)':'')+'</strong><span class="'+(online?'bc-lobby-on':'mu')+'">'+
            (joined?(!state?.connected?(self?'Non connesso':'Stato non verificabile'):(online?'Connesso':'Non connesso')):'In attesa')+'</span></div>';
    }
    function contents(){
        const message='<p role="status" class="mu">'+esc(error||hint||roomStatus(state))+'</p>';
        if(!session){
            return '<h3>✦ Battaglia online</h3><p class="mu">Crea una stanza privata o inserisci il codice ricevuto dal tuo avversario.</p>'+
                button('create','Crea battaglia online','pri')+
                '<label class="bc-lobby-label" for="bcLobbyCode">Codice di invito</label>'+
                '<input id="bcLobbyCode" class="bc-lobby-code-input" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" value="'+esc(input)+'"'+disabled()+'>'+
                button('join','Unisciti alla battaglia','pri')+
                (lastRoom?button('resume','Rientra nell’ultima stanza'):'')+
                (busy||error||hint?message:'')+
                '<p class="mu">In questa fase la stanza permette di collegare due dispositivi. Le funzioni di battaglia condivise saranno abilitate nei prossimi aggiornamenti.</p>'+
                button('local','← Battaglia locale');
        }
        const closed=state?.closed;
        return '<h3>✦ Sala d’attesa</h3>'+message+
            '<div class="bc-lobby-players">'+player('Giocatore 1',true,!!state?.hostOnline,state?.role==='host')+
            player('Giocatore 2',!!state?.guestJoined,!!state?.guestOnline,state?.role==='guest')+'</div>'+
            (!closed?'<div class="bc-lobby-invite"><label>Codice di invito</label><strong class="bc-lobby-code">'+pretty(session.code)+'</strong>'+
             button('copy','Copia codice')+(qr?'<img class="bc-lobby-qr" alt="QR Code per entrare nella stanza" src="'+esc(qr)+'">':'')+
             '<p class="mu">L’avversario può scansionare il QR con la fotocamera e aprire la PWA, oppure inserire il codice nell’app. Il primo accesso è possibile entro 24 ore.</p></div>':'')+
            '<p class="mu">La sincronizzazione di armate, cronometro e punteggi non è ancora attiva.</p>'+
            button('local','← Esci e torna alla battaglia locale')+
            (state?.role==='host'&&!closed?button('close','Chiudi stanza','warn'):'');
    }
    function paint(){
        const section=document.querySelector('[data-bc-lobby-panel]');
        if(section)section.innerHTML=contents();
    }
    function rerender(){if(typeof root.render==='function')root.render();}
    async function enter(action,code){
        if(busy||session)return;
        if(navigator.onLine===false){error='Connessione Internet assente.';paint();return;}
        if(!code){error='Inserisci un codice di invito valido.';paint();return;}
        busy=true;error='';hint='Connessione alla stanza…';input=pretty(code);paint();
        let opened=null;
        try{
            const sdk=await import('./online-sdk.mjs');
            if(!active)return;
            opened=await sdk.openRoom(root.BCOnlineConfig,code,action);
            if(!active){await opened.leave();return;}
            session=opened;state=session.snapshot();remember(code);hint='';error='';qr='';
            session.subscribe(next=>{state=next;error='';if(next.closed)remember(null);paint();},()=>{error='Connessione alla stanza interrotta. Attendi oppure esci e riprova.';paint();});
            try{const image=await sdk.inviteQR(inviteLink(code));if(session===opened)qr=image;}catch(_){hint='QR non disponibile: utilizza il codice.';}
        }catch(e){if(opened){await opened.leave();session=null;}error='Impossibile accedere alla stanza. Controlla la rete e il codice: la stanza potrebbe essere piena, chiusa o scaduta.';hint='';}
        finally{busy=false;paint();}
    }
    async function exit(){
        if(busy)return;
        busy=true;paint();
        const previous=session;
        session=null;state=null;qr='';error='';hint='';active=false;
        try{if(previous)await previous.leave();}finally{busy=false;rerender();}
    }
    function closeRoom(){
        if(busy||!session||state?.role!=='host'||!state.connected)return;
        const question='Chiudere questa stanza? L’avversario non potrà più rientrare.';
        if(typeof root.confirmBox==='function')root.confirmBox(question,performClosure);
        else if(root.confirm(question))performClosure();
    }
    async function performClosure(){
        if(busy||!session||state?.role!=='host'||!state.connected)return;
        busy=true;paint();
        try{await session.close();remember(null);hint='Stanza chiusa.';}
        catch(_){error='Chiusura non riuscita. Riprova quando sei connesso.';}
        finally{busy=false;paint();}
    }
    root.BCLobby=Object.freeze({
        isActive:()=>active&&!root.__tutOpen,
        html:()=>'<section class="card bc-lobby" data-bc-lobby-panel>'+contents()+'</section>',
        show(){
            if(root.__tutOpen||root.BCOnline?.snapshot().status==='checking'||!root.BCOnline?.snapshot().configured)return;
            active=true;error='';hint='';input=inviteFromHash(location.hash)?pretty(inviteFromHash(location.hash)):input;
            rerender();
        }
    });
    document.addEventListener('input',event=>{if(event.target.id==='bcLobbyCode')input=event.target.value;});
    document.addEventListener('click',event=>{
        const el=event.target.closest?.('[data-bc-lobby]');
        if(!el)return;
        event.preventDefault();event.stopImmediatePropagation();
        const action=el.dataset.bcLobby;
        if(action==='show'){root.BCLobby.show();return;}
        if(!active||busy||root.__tutOpen)return;
        if(action==='create'){enter('create',generateCode(array=>crypto.getRandomValues(array)));return;}
        if(action==='join'){enter('join',normalizeCode(input));return;}
        if(action==='resume'){enter('join',lastRoom);return;}
        if(action==='local'){exit();return;}
        if(action==='close'){closeRoom();return;}
        if(action==='copy'&&session){
            const code=pretty(session.code);
            Promise.resolve().then(()=>navigator.clipboard.writeText(code)).then(()=>{hint='Codice copiato.';paint();},()=>{hint='Seleziona il codice visualizzato e copialo.';paint();});
        }
    },true);
})(typeof window==='undefined'?globalThis:window);
