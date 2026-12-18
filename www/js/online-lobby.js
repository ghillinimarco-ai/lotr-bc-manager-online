(function(root){
    'use strict';
    const ALPHABET='0123456789ABCDEFGHJKMNPQRSTVWXYZ';
    const CODE_RE=/^[0-9A-HJKMNP-TV-Z]{16}$/;
    const INVITE_BASE='https://ghillinimarco-ai.github.io/lotr-bc-manager-online/';
    const LAST_ROOM='bc.online.last-room.v1';
    const LAST_ARMY='bc.online.last-room-army.v1';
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
    let lastRoom=null,lastArmy=null,pinnedArmy=null,publishedCompany=null,publishing=false,failedCompany=null,companyError='',selectionWarning='';
    try{lastRoom=normalizeCode(localStorage.getItem(LAST_ROOM));lastArmy=localStorage.getItem(LAST_ARMY);}catch(_){}
    function remember(code,armyId=pinnedArmy){
        lastRoom=code;lastArmy=code?armyId:null;
        try{
            if(code){localStorage.setItem(LAST_ROOM,code);if(armyId)localStorage.setItem(LAST_ARMY,armyId);else localStorage.removeItem(LAST_ARMY);}
            else{localStorage.removeItem(LAST_ROOM);localStorage.removeItem(LAST_ARMY);}
        }catch(_){}
    }
    function localCompany(){
        if(root.__tutOpen||root.BCTutorialSandbox?.active||root.BCBattleTransactionActive?.deferSave)return null;
        try{
            const selected=army(),faction=bc();
            if(!selected?.id||!S.bc||S.customCompanyDraft===true||!faction.name||save.lastError)return null;
            return {armyId:selected.id,summary:root.BCOnlineCompany.makeSummary({
                name:String(selected.name||'').trim()||faction.name,faction:faction.name,rating:rH()+rT()+rW(),hasWanderer:!!S.wand
            })};
        }catch(_){return null;}
    }
    function syncCompany(force=false){
        if(!active||!session||state?.closed||root.__tutOpen||root.BCTutorialSandbox?.active||root.BCBattleTransactionActive?.deferSave)return;
        const local=localCompany();
        const warning=!local||local.armyId!==pinnedArmy?'La stanza è associata alla compagnia scelta all’ingresso. Torna a quella compagnia per aggiornare i dati.':'';
        if(selectionWarning!==warning){selectionWarning=warning;paint();}
        if(warning||!state?.connected||publishing)return;
        const summary=local.summary,equal=root.BCOnlineCompany.sameSummary;
        if(!force&&equal(summary,publishedCompany))return;
        if(!force&&equal(summary,failedCompany))return;
        const target=session;
        publishing=true;companyError='';paint();
        let succeeded=false;
        target.updateCompany(summary).then(result=>{
            if(session!==target)return;
            succeeded=true;publishedCompany=result;failedCompany=null;
        },()=>{
            if(session!==target)return;
            failedCompany=summary;companyError='Aggiornamento della compagnia non riuscito. Riprova quando sei connesso.';
        }).finally(()=>{
            if(session!==target)return;
            publishing=false;paint();if(succeeded)syncCompany();
        });
    }
    function esc(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
    const disabled=()=>busy?' disabled':'';
    function button(action,label,extra=''){return '<button type="button" class="btn '+extra+'" data-bc-lobby="'+action+'"'+disabled()+'>'+label+'</button>';}
    function player(label,joined,online,self,company){
        return '<div class="bc-lobby-player"><strong>'+label+(self?' (tu)':'')+'</strong><span class="'+(online?'bc-lobby-on':'mu')+'">'+
            (joined?(!state?.connected?(self?'Non connesso':'Stato non verificabile'):(online?'Connesso':'Non connesso')):'In attesa')+'</span>'+
            (company?'<strong class="bc-lobby-company-name">'+esc(company.name)+'</strong><span class="mu bc-lobby-faction">'+esc(company.faction)+'</span><span class="bc-lobby-rating">'+company.rating+' pt</span>':joined?'<span class="mu">Dati compagnia in attesa</span>':'')+'</div>';
    }
    function comparison(){
        const value=root.BCOnlineCompany.compare(state?.hostCompany,state?.guestCompany,root.BCBattleRating);
        if(!value)return '<p class="mu">Il confronto dei rating sarà disponibile quando entrambe le compagnie saranno condivise.</p>';
        const beneficiary=value.beneficiary==='host'?state.hostCompany:value.beneficiary==='guest'?state.guestCompany:null;
        return '<div class="bc-lobby-comparison"><span class="mu">'+(state.connected?'Differenza di rating':'Ultimo confronto ricevuto')+'</span><b>'+value.difference+' pt</b>'+
            (beneficiary?'<strong>Vantaggio: '+esc(beneficiary.name)+(value.beneficiary===state.role?' (tu)':'')+'</strong><div class="bc-lobby-advantages">'+value.options.map(option=>'<span>'+esc(option.t)+'</span>').join('')+'</div>':'<strong>Nessun vantaggio da rating</strong>')+
            '</div>';
    }
    function contents(){
        const message='<p role="status" class="mu">'+esc(error||hint||roomStatus(state))+'</p>';
        if(!session){
            const local=localCompany();
            return '<h3>✦ Battaglia online</h3>'+
                (local?'<div class="bc-lobby-comparison"><strong>'+esc(local.summary.name)+'</strong><span class="mu">'+esc(local.summary.faction)+'</span><b>'+local.summary.rating+' pt</b></div>':'<p class="mu">Seleziona e salva una compagnia confermata.</p>')+
                '<p class="mu">Crea una stanza privata o inserisci il codice ricevuto dal tuo avversario. Condividerai nome, fazione, rating e presenza di un Wanderer.</p>'+
                button('create','Crea battaglia online','pri')+
                '<label class="bc-lobby-label" for="bcLobbyCode">Codice di invito</label>'+
                '<input id="bcLobbyCode" class="bc-lobby-code-input" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" value="'+esc(input)+'"'+disabled()+'>'+
                button('join','Unisciti alla battaglia','pri')+
                (lastRoom?button('resume','Rientra nell’ultima stanza'):'')+
                (busy||error||hint?message:'')+
                '<p class="mu">I salvataggi completi e le fotografie restano sul dispositivo.</p>'+
                button('local','← Battaglia locale');
        }
        const closed=state?.closed;
        return '<h3>✦ Sala d’attesa</h3>'+message+
            '<div class="bc-lobby-players">'+player('Giocatore 1',true,!!state?.hostOnline,state?.role==='host',state?.hostCompany)+
            player('Giocatore 2',!!state?.guestJoined,!!state?.guestOnline,state?.role==='guest',state?.guestCompany)+'</div>'+
            comparison()+
            (selectionWarning?'<p role="status" class="warn">'+esc(selectionWarning)+'</p>':'')+
            (publishing?'<p role="status" class="mu">Aggiornamento compagnia in corso…</p>':'')+
            (companyError?'<p role="status" class="warn">'+esc(companyError)+'</p>'+button('sync','Riprova sincronizzazione'):'')+
            (!closed?'<div class="bc-lobby-invite"><label>Codice di invito</label><strong class="bc-lobby-code">'+pretty(session.code)+'</strong>'+
             button('copy','Copia codice')+(qr?'<img class="bc-lobby-qr" alt="QR Code per entrare nella stanza" src="'+esc(qr)+'">':'')+
             '<p class="mu">L’avversario può scansionare il QR con la fotocamera e aprire la PWA, oppure inserire il codice nell’app. Il primo accesso è possibile entro 24 ore.</p></div>':'')+
            '<p class="mu">I vantaggi sono mostrati in anteprima. La scelta dei vantaggi e la sincronizzazione di cronometro e punteggi saranno abilitate nelle prossime fasi.</p>'+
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
        const local=localCompany();
        if(!local){error='Seleziona e salva una compagnia confermata prima di entrare.';paint();return;}
        if(action==='join'&&code===lastRoom&&lastArmy&&local.armyId!==lastArmy){error='Per rientrare, seleziona la compagnia associata a questa stanza.';paint();return;}
        pinnedArmy=local.armyId;publishedCompany=null;publishing=false;failedCompany=null;companyError='';selectionWarning='';
        busy=true;error='';hint='Connessione alla stanza…';input=pretty(code);paint();
        let opened=null;
        try{
            const sdk=await import('./online-sdk.mjs');
            if(!active)return;
            opened=await sdk.openRoom(root.BCOnlineConfig,code,action,{company:local.summary});
            if(!active){await opened.leave();return;}
            session=opened;state=session.snapshot();publishedCompany=local.summary;remember(code,pinnedArmy);hint='';error='';qr='';
            session.subscribe(next=>{const reconnected=next.connected&&!state?.connected;state=next;error='';if(next.closed)remember(null);paint();if(reconnected)failedCompany=null;syncCompany();},()=>{error='Connessione alla stanza interrotta. Attendi oppure esci e riprova.';paint();});
            try{const image=await sdk.inviteQR(inviteLink(code));if(session===opened)qr=image;}catch(_){hint='QR non disponibile: utilizza il codice.';}
        }catch(e){if(opened){await opened.leave();session=null;}error='Impossibile accedere alla stanza. Controlla la rete e il codice: la stanza potrebbe essere piena, chiusa o scaduta.';hint='';}
        finally{busy=false;paint();}
    }
    async function exit(){
        if(busy)return;
        busy=true;paint();
        const previous=session;
        session=null;state=null;qr='';error='';hint='';active=false;pinnedArmy=null;publishedCompany=null;publishing=false;failedCompany=null;companyError='';selectionWarning='';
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
        syncCompany,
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
        if(action==='sync'){syncCompany(true);return;}
        if(action==='copy'&&session){
            const code=pretty(session.code);
            Promise.resolve().then(()=>navigator.clipboard.writeText(code)).then(()=>{hint='Codice copiato.';paint();},()=>{hint='Seleziona il codice visualizzato e copialo.';paint();});
        }
    },true);
})(typeof window==='undefined'?globalThis:window);
