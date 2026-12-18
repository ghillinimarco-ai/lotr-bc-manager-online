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
    let draftId='',scenarioIndex=0,tableDie=1,resultDie=1,matchMode='up',matchMinutes=60;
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
    function ownCompany(){return state?.role==='host'?state.hostCompany:state?.guestCompany;}
    function companyMatches(){
        const local=localCompany();
        return !!local&&local.armyId===pinnedArmy&&root.BCOnlineCompany.sameSummary(local.summary,ownCompany());
    }
    function syncCompany(force=false){
        if(!active||!session||state?.closed||root.__tutOpen||root.BCTutorialSandbox?.active||root.BCBattleTransactionActive?.deferSave)return;
        const local=localCompany();
        const warning=!local||local.armyId!==pinnedArmy?'La stanza è associata alla compagnia scelta all’ingresso. Torna a quella compagnia per aggiornare i dati.':state?.setup&&!companyMatches()?'La compagnia locale è cambiata dopo il blocco dei rating. Ripristina la compagnia o chiedi al creatore di riaprire la preparazione.':'';
        if(state?.setup){companyError='';failedCompany=null;publishedCompany=ownCompany();}
        if(selectionWarning!==warning){selectionWarning=warning;paint();}
        if(warning||!state?.connected||publishing||state.setup)return;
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
    function planHTML(){
        if(!state||state.closed)return '';
        const comparison=root.BCOnlineCompany.compare(state.hostCompany,state.guestCompany,root.BCBattleRating);
        if(!comparison||!root.BCScenarios?.names)return '';
        const setup=state.setup,roles=root.BCOnlineSetup.choiceRoles(comparison,setup?.advantage);
        const title='<h3>Preparazione della battaglia</h3>';
        const available=state.connected&&companyMatches()&&!publishing&&!busy;
        const participant=role=>role===state.role?'tu':esc((role==='host'?state.hostCompany:state.guestCompany)?.name||'avversario');
        if(!setup)return '<section class="bc-lobby-plan">'+title+'<p class="mu">Blocca i rating per scegliere vantaggio e scenario insieme.</p>'+
            (state.role==='host'&&available&&state.hostOnline&&state.guestOnline?button('prepare','Prepara battaglia','pri'):'<p class="mu">In attesa che il creatore avvii la preparazione e entrambi siano connessi.</p>')+'</section>';
        if(draftId!==setup.id){draftId=setup.id;scenarioIndex=0;tableDie=1;resultDie=1;}
        const names=root.BCScenarios.names(),a=setup.advantage,sc=setup.scenario;
        const optLabel=kind=>kind==='none'?'Nessun vantaggio':comparison.options.find(o=>o.k===kind)?.t||kind;
        let html='<section class="bc-lobby-plan">'+title+'<p class="mu">Rating bloccati per questa preparazione.</p>';
        html+='<h4>Vantaggio da rating</h4>';
        if(!a){
            if(roles.advantage===state.role&&available){
                if(!comparison.beneficiary)html+=button('adv:none','Prosegui senza vantaggio','pri');
                else for(const option of comparison.options){
                    const details=option.k==='tk'?root.BCOnlineSetup.kits:option.k==='wd'?root.BCOnlineSetup.wanderers:null;
                    html+=details?'<details><summary>'+esc(option.t)+'</summary><p class="mu">'+esc(option.d)+'</p>'+details.map((item,i)=>button('adv:'+option.k+':'+i,esc(item))).join('')+'</details>':
                        '<div>'+button('adv:'+option.k,esc(option.t))+'<small class="mu">'+esc(option.d)+'</small></div>';
                }
            }else html+='<p class="mu">Scelta di '+participant(roles.advantage)+'.</p>';
        }else html+='<p><strong>'+esc(optLabel(a.kind))+'</strong>'+(a.detail?' · '+esc(a.detail):'')+'</p>';
        if(a){
            html+='<h4>Scenario</h4>';
            if(sc)html+='<p><strong>'+esc(sc.mode==='none'?'Senza scenario':names[sc.index-1])+'</strong>'+(sc.mode==='dice'?' · D6 '+sc.table+' / '+sc.roll:'')+'</p>';
            else if(roles.scenario===state.role&&available){
                const dieSelect=(id,value)=>'<select id="'+id+'">'+[1,2,3,4,5,6].map(n=>'<option value="'+n+'"'+(n===value?' selected':'')+'>'+n+'</option>').join('')+'</select>';
                html+='<label for="bcSetupScenario">Scenario ufficiale</label><select id="bcSetupScenario"><option value="0">Scegli scenario</option>'+names.map((n,i)=>'<option value="'+(i+1)+'"'+(scenarioIndex===i+1?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select>'+button('scenario:manual','Conferma scenario','pri')+
                    '<div class="bc-lobby-dice"><label>Tabella D6'+dieSelect('bcSetupTable',tableDie)+'</label><label>Risultato D6'+dieSelect('bcSetupRoll',resultDie)+'</label></div>'+
                    button('scenario:dice','Usa i risultati')+button('scenario:random','Dadi virtuali')+button('scenario:none','Prosegui senza scenario')+
                    '<small class="mu">Gli scenari personalizzati restano disponibili nella modalità locale.</small>';
            }else html+='<p class="mu">In attesa della scelta di '+participant(roles.scenario)+'.</p>';
        }
        if(a&&sc){
            html+='<h4>Conferma della preparazione</h4><div class="bc-lobby-ready"><span>Giocatore 1: '+(setup.hostReady?'✓ Confermato':'In attesa')+'</span><span>Giocatore 2: '+(setup.guestReady?'✓ Confermato':'In attesa')+'</span></div>';
            if(setup.locked){
                html+='<p class="bc-lobby-on" role="status">Entrambi avete confermato. Preparazione completata.</p>';
                if(!state.match&&state.role==='host'&&available&&state.hostOnline&&state.guestOnline)html+='<label for="bcMatchMode">Modalità tempo</label><select id="bcMatchMode"><option value="up"'+(matchMode==='up'?' selected':'')+'>Cronometro</option><option value="down"'+(matchMode==='down'?' selected':'')+'>Timer</option></select>'+ (matchMode==='down'?'<label for="bcMatchMinutes">Durata (minuti)</label><select id="bcMatchMinutes">'+[15,30,45,60,90,120,180,240].map(n=>'<option value="'+n+'"'+(n===matchMinutes?' selected':'')+'>'+n+'</option>').join('')+'</select>':'')+button('match:start','Inizia battaglia online','pri');
                else if(!state.match)html+='<p class="mu">In attesa che il creatore avvii la battaglia.</p>';
            }
            else if(available&&!(state.role==='host'?setup.hostReady:setup.guestReady))html+=button('ready','Conferma preparazione','pri');
        }
        if(state.role==='host'&&state.connected&&!setup.locked&&!busy)html+=button('reprepare','Riapri preparazione','warn');
        return html+'</section>';
    }
    async function planAction(action){
        if(!session||!state?.connected||state.closed||busy)return;
        if(action!=='reprepare'&&!companyMatches())return;
        const target=session,id=state.setup?.id;
        let operation;
        if(action==='prepare')operation=()=>target.startSetup();
        else if(action==='ready')operation=()=>target.confirmSetup(id);
        else if(action==='reprepare')operation=()=>target.resetSetup(id);
        else if(action.startsWith('adv:')){
            const [,kind,i]=action.split(':'),detail=kind==='tk'?root.BCOnlineSetup.kits[Number(i)]:kind==='wd'?root.BCOnlineSetup.wanderers[Number(i)]:'';
            operation=()=>target.selectAdvantage(id,kind,detail);
        }else if(action.startsWith('scenario:')){
            const mode=action.split(':')[1];
            if(mode==='manual'&&!scenarioIndex){error='Scegli uno scenario.';paint();return;}
            if(mode==='dice'||mode==='random'){
                const table=mode==='random'?root.BCOnlineSetup.d6(b=>crypto.getRandomValues(b)):tableDie;
                const roll=mode==='random'?root.BCOnlineSetup.d6(b=>crypto.getRandomValues(b)):resultDie;
                operation=()=>target.selectScenario(id,'dice',root.BCOnlineSetup.indexFromDice(table,roll),table,roll);
            }else operation=()=>target.selectScenario(id,mode,mode==='manual'?scenarioIndex:0);
        }
        if(!operation)return;
        busy=true;error='';hint='';paint();
        try{await operation();}
        catch(e){if(session===target)error='Operazione non riuscita. Verifica la connessione e le scelte già confermate.';}
        finally{if(session===target){busy=false;paint();syncCompany();}}
    }
    function matchHTML(){
        const m=state?.match;if(!m||state.closed)return '';
        const api=root.BCOnlineMatch,c=m.clock,owner=state.role==='host',available=state.connected&&!state.closed&&companyMatches()&&!busy;
        const score=(role,value)=>'<div class="bc-lobby-player"><strong>'+esc((role==='host'?state.hostCompany:state.guestCompany)?.name)+(state.role===role?' (tu)':'')+'</strong><b class="bc-match-score">'+value.points+'</b>'+(available&&state.role===role?'<div class="bc-match-controls">'+(value.points>0?button('match:minus','−'):'')+(value.points<999?button('match:plus','+'):'')+'</div>':'')+'</div>';
        return '<section class="bc-lobby-plan bc-match"><h3>Battaglia online</h3><div class="bc-match-time"><span class="mu">'+(c.mode==='up'?'Cronometro':'Timer')+' · '+(api.running(c)?'In corso':'In pausa')+'</span><b data-bc-match-time>'+api.format(c,Date.now()+state.offset)+'</b>'+(available&&owner?button(api.running(c)?'match:pause':'match:play',api.running(c)?'Pausa':'Avvia','pri'):'')+'</div><div class="bc-match-turn"><strong>Turno '+c.turn+'</strong>'+(available&&owner?'<div class="bc-match-controls">'+(c.turn>1?button('match:prev','Indietro'):'')+(c.turn<999?button('match:next','Turno successivo'):'')+'</div>':'')+'</div><h4>Punti vittoria</h4><div class="bc-lobby-players">'+score('host',m.hostScore)+score('guest',m.guestScore)+'</div><p class="mu">'+(state.connected?'Il creatore gestisce tempo e turni. Ogni giocatore può aggiornare i propri PV.':'Connessione interrotta: tempo stimato, controlli sospesi.')+'</p><p class="mu">Plancia condivisa di collaudo: non assegna XP, vantaggi o risultati alle compagnie locali.</p></section>';
    }
    async function matchAction(action){
        if(!session||!state?.connected||state.closed||busy||!companyMatches())return;
        const target=session;
        busy=true;error='';hint='';paint();
        try{
            if(action==='start')await target.startMatch(state.setup.id,matchMode,matchMode==='down'?matchMinutes*60000:0);
            else if(action==='plus'||action==='minus')await target.scoreAction(action==='plus'?1:-1);
            else await target.clockAction(action);
        }catch(_){if(session===target)error='Operazione non confermata. Controlla la connessione e riprova dopo la sincronizzazione.';}
        finally{if(session===target){busy=false;paint();}}
    }
    setInterval(()=>{
        const el=document.querySelector('[data-bc-match-time]');
        if(el&&state?.match)el.textContent=root.BCOnlineMatch.format(state.match.clock,Date.now()+state.offset);
    },250);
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
        return '<h3>✦ '+(state?.match&&!closed?'Partita condivisa':'Sala d’attesa')+'</h3>'+message+
            '<div class="bc-lobby-players">'+player('Giocatore 1',true,!!state?.hostOnline,state?.role==='host',state?.hostCompany)+
            player('Giocatore 2',!!state?.guestJoined,!!state?.guestOnline,state?.role==='guest',state?.guestCompany)+'</div>'+
            (state?.match&&!closed?matchHTML()+planHTML():comparison()+planHTML())+
            (selectionWarning?'<p role="status" class="warn">'+esc(selectionWarning)+'</p>':'')+
            (publishing?'<p role="status" class="mu">Aggiornamento compagnia in corso…</p>':'')+
            (companyError?'<p role="status" class="warn">'+esc(companyError)+'</p>'+button('sync','Riprova sincronizzazione'):'')+
            (!closed&&!state?.match?'<div class="bc-lobby-invite"><label>Codice di invito</label><strong class="bc-lobby-code">'+pretty(session.code)+'</strong>'+
             button('copy','Copia codice')+(qr?'<img class="bc-lobby-qr" alt="QR Code per entrare nella stanza" src="'+esc(qr)+'">':'')+
             '<p class="mu">L’avversario può scansionare il QR con la fotocamera e aprire la PWA, oppure inserire il codice nell’app. Il primo accesso è possibile entro 24 ore.</p></div>':'')+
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
            session=opened;state=session.snapshot();publishedCompany=ownCompany();remember(code,pinnedArmy);hint='';error='';qr='';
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
    document.addEventListener('change',event=>{
        const el=event.target;
        if(el.id==='bcSetupScenario')scenarioIndex=Number(el.value);
        if(el.id==='bcSetupTable')tableDie=Number(el.value);
        if(el.id==='bcSetupRoll')resultDie=Number(el.value);
        if(el.id==='bcMatchMode'){matchMode=el.value;paint();}
        if(el.id==='bcMatchMinutes')matchMinutes=Number(el.value);
    });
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
        if(action==='reprepare'){
            const cb=()=>planAction(action);
            if(typeof root.confirmBox==='function')root.confirmBox('Riaprire la preparazione? Le scelte e le eventuali conferme verranno azzerate.',cb);
            else if(root.confirm('Riaprire la preparazione?'))cb();
            return;
        }
        if(action.startsWith('match:')){matchAction(action.split(':')[1]);return;}
        if(action==='prepare'||action==='ready'||action.startsWith('adv:')||action.startsWith('scenario:')){planAction(action);return;}
        if(action==='copy'&&session){
            const code=pretty(session.code);
            Promise.resolve().then(()=>navigator.clipboard.writeText(code)).then(()=>{hint='Codice copiato.';paint();},()=>{hint='Seleziona il codice visualizzato e copialo.';paint();});
        }
    },true);
})(typeof window==='undefined'?globalThis:window);
