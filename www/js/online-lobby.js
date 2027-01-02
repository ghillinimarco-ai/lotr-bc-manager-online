(function(root){
    'use strict';
    const ALPHABET='0123456789ABCDEFGHJKMNPQRSTVWXYZ';
    const CODE_RE=/^[0-9A-HJKMNP-TV-Z]{16}$/;
    const INVITE_BASE='https://ghillinimarco-ai.github.io/lotr-bc-manager-online/';
    const NATIVE_SCHEME='bcmanageronline:';
    const APK_PACKAGE='it.ghillinimarco.bcmanager.online';
    function inviteFromValue(value){
        const raw=String(value||'').trim();
        if(/^[0-9A-Z\s-]{16,24}$/i.test(raw))return normalizeCode(raw);
        if(raw.startsWith('#'))return inviteFromHash(raw);
        try{
            const u=new URL(raw);
            if(u.protocol==='https:'&&u.origin==='https://ghillinimarco-ai.github.io'&&u.pathname==='/lotr-bc-manager-online/'&&!u.username&&!u.password)return inviteFromHash(u.hash);
            if(u.protocol===NATIVE_SCHEME&&u.hostname==='join'&&!u.search&&!u.hash)return normalizeCode(u.pathname.slice(1));
        }catch(_){}
        return null;
    }
    function androidInvite(code){
        const safe=normalizeCode(code);if(!safe)return '';
        return 'intent://join/'+safe+'#Intent;scheme=bcmanageronline;package='+APK_PACKAGE+';S.browser_fallback_url='+encodeURIComponent(inviteLink(safe))+';end';
    }
    const bothApplied=m=>!!(m?.finish?.host&&m?.finish?.guest&&m?.applied?.host&&m?.applied?.guest);
    const LAST_ROOM='bc.online.last-room.v1';
    const LAST_ARMY='bc.online.last-room-army.v1';
    const RECENT_ROOMS='bc.online.recent-rooms.v2';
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
    const roomOwner=r=>typeof r?.personalUid==='string'&&r.personalUid?r.personalUid:null;
    const sameOwner=(record,identity)=>roomOwner(record)===(identity?.uid||null);
    const ready=state=>!!state?.connected&&!state.pending&&!state.closed&&!state.identityLost&&!state.invalidCustomMatch;
    const together=state=>ready(state)&&state.hostOnline&&state.guestOnline;
    const showInvite=state=>!state?.closed&&(!state?.connected||!state.hostOnline||!state.guestOnline);
    const ownConfirmed=state=>!!state?.match?.finish?.[state.role];
    function roomStatus(state){
        if(!state)return 'Collegamento alla stanza…';
        if(state.identityLost)return 'Account personale non più disponibile. Esci e accedi nuovamente con lo stesso account.';
        if(state.closed)return 'Stanza chiusa.';
        if(state.pending)return 'Operazione in verifica: attendi la conferma del server. Non ripeterla.';
        if(!state.connected)return 'Connessione in corso o interrotta. Attendi la riconnessione.';
        if(!state.guestJoined)return 'In attesa del secondo giocatore.';
        return state.hostOnline&&state.guestOnline?'Entrambi i giocatori sono connessi.':'Un giocatore non è connesso.';
    }
    // Camera frames stay on this device. Stop even if permission resolves after cancellation.
    function createScanner({media,video,canvas,loadDecoder,parse,onCode,onError,onStatus=()=>{}}){
        let running=false,stream=null,timer=null,started=false;
        const release=source=>source?.getTracks?.().forEach(track=>track.stop());
        function stop(){
            running=false;clearTimeout(timer);timer=null;
            release(stream);stream=null;video.srcObject=null;
        }
        async function start(){
            if(started)return;started=true;running=true;
            try{
                if(!media?.getUserMedia)throw Error('Camera unavailable');
                const decoder=Promise.resolve().then(loadDecoder);
                // Attach a rejection handler while waiting for the camera permission prompt.
                decoder.catch(()=>{});
                const captured=await media.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
                if(!running){release(captured);return;}
                stream=captured;video.srcObject=stream;
                await video.play();
                const decode=await decoder;
                if(!running)return;
                const ctx=canvas.getContext('2d',{willReadFrequently:true});
                if(!ctx)throw Error('Camera decoder unavailable');
                onStatus('Inquadra il QR di invito.');
                function tick(){
                    if(!running)return;
                    try{
                        if(video.readyState>=2&&video.videoWidth&&video.videoHeight){
                            const scale=Math.min(1,720/Math.max(video.videoWidth,video.videoHeight));
                            canvas.width=Math.max(1,Math.round(video.videoWidth*scale));
                            canvas.height=Math.max(1,Math.round(video.videoHeight*scale));
                            ctx.drawImage(video,0,0,canvas.width,canvas.height);
                            const frame=ctx.getImageData(0,0,canvas.width,canvas.height);
                            const raw=decode(frame.data,frame.width,frame.height);
                            if(raw){
                                const code=parse(raw);
                                if(code){stop();onCode(code);return;}
                                onStatus('QR non valido. Inquadra un invito di Battle Company Manager Online.');
                            }
                        }
                    }catch(e){stop();onError(e);return;}
                    if(running)timer=setTimeout(tick,180);
                }
                tick();
            }catch(e){if(running){stop();onError(e);}}
        }
        return Object.freeze({start,stop});
    }
    // The exported utilities are also exercised by the Node tests.
    if(typeof module==='object'&&module.exports){
        module.exports={normalizeCode,generateCode,pretty,inviteLink,inviteFromHash,inviteFromValue,androidInvite,bothApplied,roomStatus,ready,together,createScanner,sameOwner};return;
    }

    let personalIdentity=null, identitySwitch=false, friendlyMode=false,officialMode=false;
    const isolatedFriendly=()=>root.origin==='null'&&root.parent!==root&&root.BCFriendlySandbox?.active===true;
    let active=false, busy=false, session=null, state=null, input='', error='', qr='', hint='';
    let incomingInvite=null,autoAttempt='',autoScheduled=false,scanner=null;
    let draftCounts={},draftKit='',draftWanderer='';
    let draftId='',scenarioIndex=0,tableDie=1,resultDie=1,matchMode='up',matchMinutes=60;
    let unitKey='',unitDraft=null,unitIssue='',diceCount=1,showDiceHistory=false,diceSending=false;
    let diceMatch='',diceSeen=new Set(),diceQueue=[],diceDismiss=null;
    let lastRoom=null,lastArmy=null,recentRooms=[],pinnedArmy=null,publishedCompany=null,publishing=false,failedCompany=null,companyError='',selectionWarning='';
    try{
        lastRoom=normalizeCode(localStorage.getItem(LAST_ROOM));lastArmy=localStorage.getItem(LAST_ARMY);
        const saved=JSON.parse(localStorage.getItem(RECENT_ROOMS)||'[]');
        if(Array.isArray(saved))recentRooms=saved.filter(x=>normalizeCode(x?.code)===x.code&&typeof x.armyId==='string').slice(0,8);
        if(lastRoom&&lastArmy&&!recentRooms.some(x=>x.code===lastRoom))recentRooms.unshift({code:lastRoom,armyId:lastArmy});
        recentRooms=recentRooms.slice(0,8);
    }catch(_){}
    function remember(code,armyId=pinnedArmy,remove=false){
        if(friendlyMode)return;
        recentRooms=recentRooms.filter(x=>x.code!==code);
        if(!remove&&code&&armyId)recentRooms.unshift({code,armyId,...(personalIdentity?{personalUid:personalIdentity.uid}:{})});
        persistRecentRooms();
    }
    function persistRecentRooms(){
        recentRooms=recentRooms.slice(0,8);
        lastRoom=recentRooms[0]?.code||null;lastArmy=recentRooms[0]?.armyId||null;
        try{
            localStorage.setItem(RECENT_ROOMS,JSON.stringify(recentRooms));
            if(lastRoom&&!roomOwner(recentRooms[0])){localStorage.setItem(LAST_ROOM,lastRoom);localStorage.setItem(LAST_ARMY,lastArmy);}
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
        if(friendlyMode)return; // summaries are pinned by the campaign revision
        if(scanner&&(!active||localCompany()?.armyId!==scanner.armyId||root.__tutOpen))closeScanner();
        if(!active||!session||state?.closed||root.__tutOpen||root.BCTutorialSandbox?.active||root.BCBattleTransactionActive?.deferSave)return;
        const local=localCompany();
        const warning=!local||local.armyId!==pinnedArmy?'La stanza è associata alla compagnia scelta all’ingresso. Torna a quella compagnia per aggiornare i dati.':state?.setup&&!companyMatches()&&!recorded()?'La compagnia locale è cambiata dopo il blocco dei rating. Ripristina la compagnia o chiedi al creatore di riaprire la preparazione.':'';
        if(state?.setup){companyError='';failedCompany=null;publishedCompany=ownCompany();}
        if(selectionWarning!==warning){selectionWarning=warning;paint();}
        if(warning||!ready(state)||publishing||state.setup)return;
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
        const available=ready(state)&&companyMatches()&&!publishing&&!busy;
        const participant=role=>role===state.role?'tu':esc((role==='host'?state.hostCompany:state.guestCompany)?.name||'avversario');
        if(!setup){draftId='';draftCounts={};draftKit=draftWanderer='';return '<section class="bc-lobby-plan">'+title+'<p class="mu">Blocca i rating per scegliere vantaggio e scenario insieme.</p>'+
            (state.role==='host'&&available&&state.hostOnline&&state.guestOnline?button('prepare','Prepara battaglia','pri'):'<p class="mu">In attesa che il creatore avvii la preparazione e entrambi siano connessi.</p>')+'</section>';}
        if(draftId!==setup.id){draftId=setup.id;scenarioIndex=0;tableDie=1;resultDie=1;draftCounts={};draftKit=draftWanderer='';}
        const names=root.BCScenarios.names(),a=setup.advantage,sc=setup.scenario;
        const optLabel=kind=>kind==='none'?'Nessun vantaggio':comparison.options.find(o=>o.k===kind)?.t||kind;
        let html='<section class="bc-lobby-plan">'+title+'<p class="mu">Rating bloccati per questa preparazione.</p>';
        html+='<h4>Vantaggio da rating</h4>';
        if(!a){
            if(roles.advantage===state.role&&available){
                if(!comparison.beneficiary)html+=button('adv:none','Prosegui senza vantaggio','pri');
                else if(setup.version===2)html+=ratingBudgetHTML(comparison);
                else for(const option of comparison.options){
                    const details=option.k==='tk'?root.BCOnlineSetup.kits:option.k==='wd'?root.BCOnlineSetup.wanderers:null;
                    html+=details?'<details><summary>'+esc(option.t)+'</summary><p class="mu">'+esc(option.d)+'</p>'+details.map((item,i)=>button('adv:'+option.k+':'+i,esc(item))).join('')+'</details>':
                        '<div>'+button('adv:'+option.k,esc(option.t))+'<small class="mu">'+esc(option.d)+'</small></div>';
                }
            }else html+='<p class="mu">Scelta di '+participant(roles.advantage)+'.</p>';
        }else if(a.kind==='multi'){
            const q=root.BCOnlineSetup.counts(a);
            html+='<p><strong>'+esc(comparison.options.filter(o=>q[o.k]).map(o=>q[o.k]+'× '+o.t+(o.k==='tk'?' · '+root.BCOnlineSetup.kits[a.kit-1]:o.k==='wd'?' · '+root.BCOnlineSetup.wanderers[a.hire-1]:'')).join(' · '))+'</strong></p><p>Spesi '+a.c+' / '+a.b+' pt · residui '+(a.b-a.c)+' pt</p>';
        }else html+='<p><strong>'+esc(optLabel(a.kind))+'</strong>'+(a.detail?' · '+esc(a.detail):'')+'</p>';
        if(a){
            html+='<h4>Scenario</h4>';
            if(sc)html+='<p><strong>'+esc(state.customScenario?.name||(sc.mode==='none'?'Senza scenario':names[sc.index-1]))+'</strong>'+(sc.mode==='dice'?' · D6 '+sc.table+' / '+sc.roll:'')+'</p>';
            else if(state.customScenario){
                html+='<p>Scenario personalizzato concordato: <strong>'+esc(state.customScenario.name)+'</strong> · '+(state.role==='host'?'Attaccante':'Difensore')+'</p>';
                html+=roles.scenario===state.role&&available?button('scenario:assigned','Conferma scenario concordato','pri'):'<p class="mu">In attesa della conferma di '+participant(roles.scenario)+'.</p>';
            }else if(state.scenarioIndex){
                html+='<p>Scenario concordato: <strong>'+esc(names[state.scenarioIndex-1])+'</strong></p>';
                html+=roles.scenario===state.role&&available?button('scenario:assigned','Conferma scenario concordato','pri'):'<p class="mu">In attesa della conferma di '+participant(roles.scenario)+'.</p>';
            }else if(roles.scenario===state.role&&available){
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
        if(state.role==='host'&&ready(state)&&!setup.locked&&!busy)html+=button('reprepare','Riapri preparazione','warn');
        return html+'</section>';
    }
    const lockedScenario=()=>!!(state?.customScenario||state?.scenarioIndex);
    function ratingBudget(comparison,counts=draftCounts){
        const low=comparison.beneficiary==='host'?state.hostCompany:state.guestCompany;
        return root.BCOnlineSetup.plan(comparison.difference,!!low?.hasWanderer,counts,lockedScenario());
    }
    function ratingBudgetHTML(comparison){
        const p=ratingBudget(comparison),low=comparison.beneficiary==='host'?state.hostCompany:state.guestCompany;
        if(!p)return '<p class="warn">Budget non disponibile.</p>';
        const opts=comparison.options.filter(o=>!(lockedScenario()&&o.k==='amb'));
        const select=(id,list,current)=>'<select id="'+id+'"><option value="">Scegli…</option>'+list.map(x=>'<option value="'+esc(x)+'"'+(x===current?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select>';
        return '<p class="bc-lobby-on" data-bc-rating-budget>Spesi '+p.cost+' / '+comparison.difference+' pt · residui '+p.remaining+' pt<br>Rating compensato '+(low.rating+p.cost)+' · obiettivo '+p.target+' pt</p>'+
            (lockedScenario()?'<p class="mu">Ambush! non disponibile: scenario già concordato.</p>':'')+
            opts.map(o=>{
                const n=draftCounts[o.k]||0,can=ratingBudget(comparison,{...draftCounts,[o.k]:n+1});
                return '<div class="card"><strong>'+esc(o.t)+' · '+o.min+' pt</strong><small class="mu">'+esc(o.d)+'</small><div class="bc-lobby-ready"><button class="btn" aria-label="Rimuovi '+esc(o.t)+'" data-bc-lobby="adv:minus:'+o.k+'"'+(!n?' disabled':'')+'>−</button><b>'+n+'</b><button class="btn" aria-label="Aggiungi '+esc(o.t)+'" data-bc-lobby="adv:plus:'+o.k+'"'+(!can?' disabled':'')+'>+</button></div>'+
                  (o.k==='tk'&&n?select('bcRatingKit',root.BCOnlineSetup.kits,draftKit):'')+(o.k==='wd'&&n?select('bcRatingWanderer',root.BCOnlineSetup.wanderers,draftWanderer):'')+'</div>';
            }).join('')+'<button class="btn" data-bc-lobby="adv:clear">Azzera scelte</button><button class="btn pri" data-bc-lobby="adv:confirm"'+(!p.complete||draftCounts.tk&&!draftKit||draftCounts.wd&&!draftWanderer?' disabled':'')+'>Conferma vantaggi</button>';
    }
    async function planAction(action){
        if(!session||!ready(state)||busy)return;
        if(action!=='reprepare'&&!companyMatches())return;
        const target=session,id=state.setup?.id;
        let operation,virtualScenario=null;
        if(action==='prepare')operation=()=>target.startSetup();
        else if(action==='ready')operation=()=>target.confirmSetup(id);
        else if(action==='reprepare')operation=()=>target.resetSetup(id);
        else if(action.startsWith('adv:')){
            const [,kind,i]=action.split(':'),comparison=root.BCOnlineCompany.compare(state.hostCompany,state.guestCompany,root.BCBattleRating);
            if(!comparison||state.setup?.advantage||root.BCOnlineSetup.choiceRoles(comparison,null).advantage!==state.role)return;
            if(state.setup?.version===2&&comparison.beneficiary){
                if(kind==='clear'){draftCounts={};draftKit=draftWanderer='';paint();return;}
                if(['plus','minus'].includes(kind)){
                    if(!comparison.options.some(o=>o.k===i))return;
                    const next={...draftCounts,[i]:(draftCounts[i]||0)+(kind==='plus'?1:-1)};
                    if(!ratingBudget(comparison,next))return;
                    draftCounts=next;if(!draftCounts.tk)draftKit='';if(!draftCounts.wd)draftWanderer='';paint();return;
                }
                if(kind!=='confirm'||!ratingBudget(comparison)?.complete)return;
                let detail;try{detail=root.BCOnlineSetup.encode(comparison.difference,draftCounts,draftKit,draftWanderer);}catch(_){return;}
                operation=()=>target.selectAdvantage(id,'multi',detail);
            }else{
                const detail=kind==='tk'?root.BCOnlineSetup.kits[Number(i)]:kind==='wd'?root.BCOnlineSetup.wanderers[Number(i)]:'';
                operation=()=>target.selectAdvantage(id,kind,detail);
            }
        }else if(action.startsWith('scenario:')){
            const mode=action.split(':')[1];
            if(mode==='manual'&&!scenarioIndex){error='Scegli uno scenario.';paint();return;}
            if(mode==='assigned')operation=()=>state.customScenario?target.selectScenario(id,'none',0):target.selectScenario(id,'manual',state.scenarioIndex);
            else if(mode==='dice'||mode==='random'){
                const table=mode==='random'?root.BCOnlineSetup.d6(b=>crypto.getRandomValues(b)):tableDie;
                const roll=mode==='random'?root.BCOnlineSetup.d6(b=>crypto.getRandomValues(b)):resultDie;
                const index=root.BCOnlineSetup.indexFromDice(table,roll);
                if(mode==='random')virtualScenario={table,roll,index};
                operation=()=>target.selectScenario(id,'dice',index,table,roll);
            }else operation=()=>target.selectScenario(id,mode,mode==='manual'?scenarioIndex:0);
        }
        if(!operation)return;
        busy=true;error='';hint='';paint();
        try{
            await operation();
            if(virtualScenario&&session===target&&active&&state?.setup?.id===id&&!state.closed){
                const {table,roll,index}=virtualScenario;
                root.BCDice?.showShared(String(table)+String(roll),'Selezione dello scenario',null,{scenario:root.BCScenarios.names()[index-1]});
            }
        }
        catch(e){if(session===target)error='Operazione non riuscita. Verifica la connessione e le scelte già confermate.';}
        finally{if(session===target){busy=false;paint();syncCompany();}}
    }
    function recorded(){
        try{return army().id===pinnedArmy&&S.campaignHistory?.some(x=>x.id==='online-'+state?.match?.id);}catch(_){return false;}
    }
    function finishHTML(m){
        const api=root.BCOnlineMatch,locked=api.locked(m),final=api.final(m),mine=m.finish?.[state.role],saved=recorded();
        const canConfirm=ready(state)&&!busy&&(companyMatches()||saved);
        const status=role=>'<span>'+ (role==='host'?'Creatore':'Ospite')+': '+(m.finish?.[role]?'✓ Confermato':'In attesa')+(m.applied?.[role]?' · ✓ Registrato':'')+'</span>';
        if(final&&officialMode)return '<section class="card"><h3>Risultato confermato da entrambi</h3><div class="bc-lobby-players">'+status('host')+status('guest')+'</div>'+(saved?'<p>Esperienza e influenza calcolate nella bozza locale. Completa ferite e avanzamenti in Gestione BC e consulta lo Storico.</p>'+button('match:post-save','Salva bozza locale')+button('match:post-commit','Registra dopobattaglia','pri'):'<p>Calcola il dopobattaglia una sola volta nella bozza locale della tua compagnia.</p>'+(canConfirm?button('match:apply','Inizia dopobattaglia','pri'):''))+'<p class="mu">La bozza resta locale fino alla registrazione definitiva. La classifica sarà collegata al regolamento in uno step successivo.</p></section>';
        if(final)return '<section class="card"><h3>Risultato definitivo</h3><div class="bc-lobby-players">'+status('host')+status('guest')+'</div><p class="mu">'+(saved?(m.applied?.[state.role]?(bothApplied(m)?'Entrambi i risultati registrati. Chiusura della stanza in corso…':'Risultato registrato. In attesa della registrazione dell’avversario.'):'Risultato già salvato nello storico della tua compagnia.') :friendlyMode?'Calcola XP, influenza, ferite e ricompense soltanto sulla copia temporanea.':'Registra il risultato per assegnare XP, influenza, ferite e ricompense alla tua compagnia.')+'</p>'+(canConfirm&&!m.applied?.[state.role]?button('match:apply',saved?'Conferma registrazione':friendlyMode?'Registra nella copia temporanea':'Registra nella mia compagnia','pri'):'')+(!saved&&m.applied?.[state.role]?'<p class="warn">Registrazione già confermata da questo account. Controlla il salvataggio originale prima di continuare.</p>':'')+(bothApplied(m)&&ready(state)&&!busy&&(state.role==='host'||!state.hostOnline)?button('complete','Riprova chiusura'):'')+'</section>';
        const ctx=unitContext(),d=ctx&&readUnits(ctx),mvp=d&&root.BCOnlineUnits.selectedMvp(d,ctx.base);
        const mvpStatus='<p class="'+(mvp?'mu':'warn')+'" data-bc-mvp-status>'+(mvp?'✓ MVP: '+esc(mvp.name||mvp.model):'Seleziona un solo MVP nelle schede della tua compagnia prima di confermare.')+'</p>';
        return '<section class="card"><h3>Conclusione battaglia</h3>'+(locked?'<div class="bc-lobby-players">'+status('host')+status('guest')+'</div><p class="mu">Punteggio e timer bloccati. Ogni giocatore può completare le proprie schede fino alla sua conferma.</p>':'<p class="mu">Completa le schede e metti in pausa il cronometro prima di confermare il risultato.</p>')+mvpStatus+(canConfirm&&together(state)&&!api.running(m.clock)&&!mine?button('match:finish','Conferma risultato','pri'):'')+(canConfirm&&locked?button('match:cancel','Annulla conferma'):'')+'</section>';
    }
    function resetDicePresentation(){
        diceMatch='';diceSeen.clear();diceQueue=[];
        const dismiss=diceDismiss;diceDismiss=null;dismiss?.();
    }
    function pumpDice(){
        if(diceDismiss||!diceQueue.length||!root.BCDice?.showShared)return;
        const r=diceQueue[0],label=(r.role==='host'?state?.hostCompany:state?.guestCompany)?.name||'Giocatore';
        const dismiss=root.BCDice.showShared(r.faces,label+(r.role===state?.role?' (tu)':''),()=>{diceDismiss=null;pumpDice();});
        if(dismiss){diceQueue.shift();diceDismiss=dismiss;}
    }
    function syncDicePresentation(){
        if(!active||!session||!state?.connected||state.closed||!state.match||root.__tutOpen){resetDicePresentation();return;}
        if(state.pending)return;
        const id=state.match.id,rolls=(state.match.dice||[]).filter(r=>!diceSending||r.role!==state.role||r.key<=diceSending);
        const key=r=>r.role+':'+r.key;
        // Initial room load/reconnection shows history without replaying it.
        if(diceMatch!==id){resetDicePresentation();diceMatch=id;diceSeen=new Set(rolls.map(key));return;}
        for(const r of [...rolls].reverse()){
            if(diceSeen.has(key(r)))continue;
            diceSeen.add(key(r));diceQueue.push(r);
        }
        pumpDice();
    }
    function diceHTML(m,available){
        const rolls=(m.dice||[]).filter(r=>!diceSending||r.role!==state.role||r.key<=diceSending);
        const label=r=>esc((r.role==='host'?state.hostCompany:state.guestCompany)?.name)+(r.role===state.role?' (tu)':'');
        const faces=r=>'<div class="bc-shared-dice-faces">'+Array.from(r.faces,n=>'<span class="bc-shared-die" aria-label="Dado: '+n+'">'+'⚀⚁⚂⚃⚄⚅'[Number(n)-1]+'</span>').join('')+'</div>';
        const row=r=>'<div class="bc-shared-dice-row"><strong>'+label(r)+'</strong><span class="mu">'+r.faces.length+' D6 · lancio '+Number(r.key)+'</span>'+faces(r)+'</div>';
        const latest=rolls[0];
        return '<section class="bc-lobby-plan bc-shared-dice"><h3>Dadi virtuali condivisi</h3>'+
            (available?'<label for="bcSharedDiceCount">Quanti D6?</label><select id="bcSharedDiceCount">'+Array.from({length:12},(_,i)=>'<option value="'+(i+1)+'"'+(diceCount===i+1?' selected':'')+'>'+(i+1)+'</option>').join('')+'</select>'+button('match:roll','⚄ Lancia i dadi','pri'):'')+
            (diceSending?'<p role="status" class="mu">Invio del lancio…</p>':'')+
            (latest?'<div role="status" aria-live="polite" class="bc-shared-dice-latest"><span class="mu">Ultimo lancio condiviso</span>'+row(latest)+'</div>':'<p class="mu">Nessun lancio condiviso.</p>')+
            (rolls.length>1?'<details data-bc-dice-history'+(showDiceHistory?' open':'')+'><summary>Ultimi lanci ('+Math.min(12,rolls.length)+')</summary>'+rolls.slice(1,12).map(row).join('')+'</details>':'')+
            '<p class="mu">I risultati sono visibili a entrambi. Non modificano automaticamente i contatori.</p></section>';
    }
    function scenarioScoreHTML(m,available){
        if(state.customScenario){
            const d=state.customScenario,C=root.BCCustomScenarios,M=root.BCOnlineMatch,role=state.role==='host'?'attacker':'defender',otherRole=role==='attacker'?'defender':'attacker';
            const mine=m[state.role+'Score'],other=m[(state.role==='host'?'guest':'host')+'Score'],mv=M.customScore(mine,d,role,C),ov=M.customScore(other,d,otherRole,C);
            if(!mv||!ov)return '<p class="warn">Punteggio personalizzato non valido.</p>';
            const end=d.ending.type==='turns'?'Dopo '+d.ending.turns+' turni':d.ending.type==='quarter'?'Riduzione a un quarto':d.ending.type==='broken'?'Rotta · D6 '+d.ending.d6:d.ending.text;
            return '<section class="card bc-online-scenario"><h3>'+esc(d.name)+'</h3><p>'+ (role==='attacker'?'Attaccante':'Difensore')+'</p><details data-bc-scenario-guide><summary>Definizione scenario</summary><p style="white-space:pre-wrap">'+esc(d.description)+'</p><p>'+esc(end)+'</p><p style="white-space:pre-wrap">'+esc(d.rules)+'</p><p>Influenza: '+esc(Object.entries(d.influence.table).map(([k,v])=>k+': '+v).join(' · '))+'</p></details><div class="bc-scenario-score"><div class="bc-scenario-score-row"><b>Criterio</b><b>Tu</b><b>Avv.</b></div>'+d.criteria.map((c,i)=>'<div class="bc-scenario-score-row"><label>'+esc(c.label)+'</label><select data-bc-online-criterion="'+i+'"'+(!available?' disabled':'')+'>'+C.scoreOptions(c,role).map(o=>'<option value="'+o.value+'"'+(mv[i]===o.value?' selected':'')+'>'+esc(o.label)+'</option>').join('')+'</select><output>'+ov[i]+'</output></div>').join('')+'</div><p>Totale sincronizzato: '+mine.points+' – '+other.points+'</p></section>';
        }
        const index=state.setup?.scenario?.index||0,name=root.BCScenarios.names()[index-1],rows=root.BCScenarios.scoreRows(name);
        if(!rows)return '';
        const mine=m[state.role+'Score'],other=m[(state.role==='host'?'guest':'host')+'Score'];
        const legacy=v=>!v.criteria&&v.points>0;
        const rowValue=(v,i)=>v.criteria?.['r'+i]||0;
        const select=(row,i)=>'<select aria-label="'+esc(row[0]+' · Tu')+'" data-bc-online-criterion="'+i+'"'+(!available?' disabled':'')+'>'+row[1][0].map(o=>'<option value="'+o.value+'"'+(o.value===rowValue(mine,i)?' selected':'')+'>'+esc(o.label)+'</option>').join('')+'</select>';
        return '<section class="card bc-online-scenario"><h3>Scenario · '+esc(name)+'</h3><details class="bc-scenario-guide" data-bc-scenario-guide><summary>Obiettivi, regole e ricompense</summary>'+root.BCScenarios.guide(name)+'</details><h4>Punti vittoria</h4><p class="mu">Seleziona i tuoi PV per ogni criterio. Per criteri alternativi scegli solo il valore più alto applicabile.</p>'+
            (legacy(mine)?'<p class="warn">Hai '+mine.points+' PV inseriti manualmente. Il primo criterio selezionato sostituirà il totale precedente, dopo conferma.</p>'+ (available?button('match:scenario-zero','Passa ai criteri (0 PV)'):'')+'':'')+
            (legacy(other)?'<p class="mu">L’avversario ha '+other.points+' PV manuali non ancora ripartiti nei criteri.</p>':'')+
            '<div class="bc-scenario-score"><div class="bc-scenario-score-row"><b>Criterio</b><b>Tu</b><b>Avv.</b></div>'+rows.map((row,i)=>'<div class="bc-scenario-score-row"><label>'+esc(row[0])+'</label>'+select(row,i)+'<output aria-label="'+esc(row[0]+' · Avversario')+'">'+(legacy(other)?'—':rowValue(other,i))+'</output></div>').join('')+'</div><p class="bc-scenario-totals">Totale sincronizzato: <strong>'+mine.points+' – '+other.points+'</strong></p></section>';
    }
    function clockView(c){
        const api=root.BCOnlineMatch,now=Date.now()+state.offset,elapsed=api.elapsed(c,now),remaining=c.duration-elapsed;
        return {text:api.format(c,now),fraction:c.mode==='down'?Math.max(0,Math.min(1,remaining/c.duration)):(elapsed%60000)/60000,over:c.mode==='down'&&remaining<=0};
    }
    function matchHTML(){
        const m=state?.match;if(!m||state.closed)return '';
        const api=root.BCOnlineMatch,c=m.clock,owner=state.role==='host',available=together(state)&&companyMatches()&&!busy&&!api.locked(m),canPause=ready(state)&&companyMatches()&&!busy&&!api.locked(m)&&api.running(c),v=clockView(c),index=state.setup?.scenario?.index||0;
        const score=(role,value)=>'<div class="bc-lobby-player"><strong>'+esc((role==='host'?state.hostCompany:state.guestCompany)?.name)+(state.role===role?' (tu)':'')+'</strong><b class="bc-match-score">'+value.points+'</b>'+(!index&&!state.customScenario&&available&&state.role===role?'<div class="bc-match-controls">'+(value.points>0?button('match:minus','−'):'')+(value.points<999?button('match:plus','+'):'')+'</div>':'')+'</div>';
        const ring='<div class="ringw"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="trk" cx="50" cy="50" r="45"/><circle data-bc-match-ring class="rg'+(v.over?' ov':'')+'" cx="50" cy="50" r="45" style="stroke-dasharray:282.74;stroke-dashoffset:'+282.74*(1-v.fraction)+'"/></svg><div class="tc"><div class="tv'+(v.over?' ov':'')+'" data-bc-match-time>'+v.text+'</div><small data-bc-match-label>'+(v.over?'Tempo scaduto':c.mode==='up'?'Trascorso':'Rimanente')+'</small></div></div>';
        return '<section class="card bc-match"><div class="card bc-match-clock'+(api.running(c)?' on':'')+'"><div class="bc-match-time">'+ring+'<span class="mu">'+(api.running(c)?'In corso':'In pausa')+(!ready(state)?' · ultimo stato ricevuto':'')+'</span>'+((available||canPause)&&owner?button(api.running(c)?'match:pause':'match:play',api.running(c)?'❚❚ Pausa':'▶ Avvia','pri'):'')+'</div><div class="bc-match-turn"><strong>Turno '+c.turn+'</strong>'+(available&&owner?'<div class="bc-match-controls">'+(c.turn>1?button('match:prev','Indietro'):'')+(c.turn<999?button('match:next','Turno successivo'):'')+'</div>':'')+'</div></div><h3>Punti vittoria</h3><div class="bc-lobby-players">'+score(state.role,m[state.role+'Score'])+score(state.role==='host'?'guest':'host',m[(state.role==='host'?'guest':'host')+'Score'])+'</div>'+scenarioScoreHTML(m,available)+'<p class="mu">'+(together(state)?'Il creatore gestisce tempo e turni. Ogni giocatore può aggiornare i propri PV.':ready(state)?'Avversario assente: lanci, PV e turni sospesi. Il creatore può mettere in pausa il tempo.':'Connessione o verifica in corso: tempo stimato, controlli sospesi.')+'</p>'+diceHTML(m,available)+finishHTML(m)+'</section>';
    }
    async function matchAction(action,row,value){
        if(officialMode&&action==='post-commit'){if(recorded())root.BCPostDraft?.commit();return;}
        if(officialMode&&action==='post-save'){if(recorded())root.BCPostDraft?.retry();return;}
        if(officialMode&&action==='apply'&&(!root.BCOnlineMatch.final(state?.match)||recorded()))return;
        if(!session||!ready(state)||busy||(!companyMatches()&&!(action==='apply'&&recorded())))return;
        if(!['pause','cancel','apply'].includes(action)&&!together(state))return;
        const target=session;
        if(action==='finish'){
            const ctx=unitContext(),d=ctx&&readUnits(ctx);
            if(!d||ctx.base.adv||ctx.base.tm?.run||ctx.base.tm?.acc){
                root.infoBox?.(['Schede non disponibili.','Verifica la compagnia e assicurati che non sia in corso una battaglia locale.']);return;
            }
            if(!root.BCOnlineUnits.selectedMvp(d,ctx.base)){
                root.infoBox?.(["Attenzione: scegli un solo MVP prima di concludere la battaglia."]);return;
            }
        }
        if(action==='roll'){
            if(root.BCOnlineMatch.locked(state.match))return;
            // Hide our optimistic Firebase event until the write is acknowledged.
            diceSending=(state.match.dice||[]).filter(r=>r.role===state.role).reduce((max,r)=>r.key>max?r.key:max,'0000');
        }
        busy=true;error='';hint='';paint();
        try{
            if(action==='roll')await target.rollDice(diceCount);
            else if(action==='start')await target.startMatch(state.setup.id,matchMode,matchMode==='down'?matchMinutes*60000:0);
            else if(action==='finish'){
                await target.confirmFinish();
            }
            else if(action==='cancel')await target.cancelFinish();
            else if(action==='apply'){
                const result=await target.verifiedResult();
                if(session!==target||!ready(state)||!root.BCOnlineMatch.final(state.match))throw Error('Risultato non disponibile.');
                if(friendlyMode?(!isolatedFriendly()||target.temporary!==true||result.temporary!==true||result.id!=='friendly-'+state.match.id):result.temporary===true||result.id!=='online-'+state.match.id)throw Error('Risultato non disponibile.');
                if(!recorded()){
                    if(state.match.applied?.[state.role])throw Error('Risultato già registrato su un altro dispositivo.');
                    const ctx=unitContext(),d=ctx&&readUnits(ctx);
                    if(!d)throw Error('Schede non disponibili.');
                    // Translate the temporary ID only inside the opaque, memory-only engine.
                    const candidate=root.BCOnlineUnits.forCommit(ctx.base,d,ctx.adv,friendlyMode?{...result,id:'online-'+state.match.id}:result);
                    if(!root.BCCommitOnlineBattle(candidate)||!recorded())throw Error('Salvataggio non riuscito.');
                }
                if(officialMode){hint='Dopobattaglia calcolato nella bozza locale.';}else{await target.markApplied();hint=friendlyMode?'Risultato registrato solo nella copia temporanea.':'Battaglia registrata nello storico.';}
            }
            else if(action==='criterion')await target.scoreCriterion(row,value);
            else if(action==='plus'||action==='minus')await target.scoreAction(action==='plus'?1:-1);
            else await target.clockAction(action);
        }catch(_){if(session===target)error=action==='roll'?'Lancio non confermato. Controlla il registro dopo la riconnessione prima di ripetere.':'Operazione non confermata. Controlla la connessione e riprova dopo la sincronizzazione.';}
        finally{if(session===target){diceSending=false;busy=false;paint();}}
    }
    setInterval(()=>{
        if(diceQueue.length)pumpDice();
        const el=document.querySelector('[data-bc-match-time]');
        if(el&&state?.match){
            const v=clockView(state.match.clock),ring=document.querySelector('[data-bc-match-ring]'),label=document.querySelector('[data-bc-match-label]');
            el.textContent=v.text;el.classList.toggle('ov',v.over);if(ring){ring.style.strokeDashoffset=282.74*(1-v.fraction);ring.classList.toggle('ov',v.over);}if(label)label.textContent=v.over?'Tempo scaduto':state.match.clock.mode==='up'?'Trascorso':'Rimanente';
        }
    },250);
    function contents(){
        const message='<p role="status" class="mu">'+esc(session&&(!ready(state)||!together(state)&&state?.guestJoined)&&!state?.closed?roomStatus(state):error||hint||roomStatus(state))+'</p>';
        if(!session){
            if(friendlyMode)return officialMode?'<h3>Battaglia ufficiale</h3><p class="mu">Sessione non disponibile. Usa Esci e torna alle battaglie per rientrare nello stesso incontro.</p>':'<h3>Amichevole online</h3><p class="mu">Sessione terminata. Completa il dopobattaglia nella copia temporanea oppure scartala.</p>';
            const local=localCompany(),invite=incomingInvite,visibleRooms=recentRooms.filter(r=>sameOwner(r,personalIdentity));
            const android=!root.Capacitor?.isNativePlatform?.()&&/Android/i.test(navigator.userAgent||'');
            return '<h3>✦ Battaglia online</h3>'+
                (local?'<div class="bc-lobby-comparison"><strong>'+esc(local.summary.name)+'</strong><span class="mu">'+esc(local.summary.faction)+'</span><b>'+local.summary.rating+' pt</b></div>':'<p class="mu">Seleziona e salva una compagnia confermata.</p>')+
                '<section class="bc-lobby-plan bc-lobby-identity"><div><span class="bc-lobby-label">Accesso alla battaglia</span><p>Modalità: <strong>'+ (personalIdentity?'Account personale'+(personalIdentity.displayName?' · '+esc(personalIdentity.displayName):''):'Ospite')+'</strong></p></div>'+button(personalIdentity?'identity-guest':'identity-personal',personalIdentity?'Gioca come ospite':'Usa account personale')+'</section>'+
                '<p class="mu">Crea una stanza privata o inserisci il codice ricevuto dal tuo avversario. Condividerai nome, fazione, rating e presenza di un Wanderer.</p>'+
                '<section class="bc-lobby-plan bc-lobby-start"><h3>Inizia una battaglia</h3>'+(invite?'<section class="bc-lobby-plan"><h3>Invito alla battaglia online</h3><p class="mu">Controlla l’armata indicata sopra. Se non è quella giusta, selezionala dalla Panoramica generale e torna a Battaglia online prima di unirti.</p>'+button('join','Unisciti con la compagnia selezionata','pri')+(android?'<a class="btn" href="'+esc(androidInvite(invite))+'">Apri nell’app Android</a>':'')+button('clear-invite','Annulla invito')+'</section>':button('create','Crea battaglia online','pri'))+
                button('scan','Inquadra QR Code')+
                '<label class="bc-lobby-label" for="bcLobbyCode">Codice o link di invito</label>'+
                '<input id="bcLobbyCode" class="bc-lobby-code-input" maxlength="300" autocomplete="off" autocapitalize="characters" spellcheck="false" value="'+esc(input)+'"'+disabled()+'>'+
                '<div class="bc-lobby-ready">'+button('paste','Incolla invito')+(invite?'':button('join','Unisciti alla battaglia','pri'))+'</div></section>'+
                (visibleRooms.length?'<section class="bc-lobby-plan"><h3>Stanze da recuperare</h3>'+visibleRooms.map((r,i)=>'<div class="bc-lobby-recent"><strong>'+pretty(r.code)+'</strong>'+button('resume:'+r.code,i===0?'Rientra nell’ultima stanza':'Rientra nella stanza')+'</div>').join('')+'<p class="mu">Usa la compagnia originale sullo stesso dispositivo.</p></section>':'')+
                (busy||error||hint?message:'')+
                '<p class="mu">Le schede della battaglia e le fotografie restano sul dispositivo. I backup personali sono gestiti dal menu Account.</p>'+
                (root.BCOnline?.diagnostic?.()||'');
        }
        const closed=state?.closed;
        const status=!closed&&(!ready(state)||!together(state)&&state?.guestJoined)?'<section class="bc-lobby-recovery" role="status"><strong>'+(!ready(state)?'Sincronizzazione sospesa':'Avversario non connesso')+'</strong><p>'+(!ready(state)?'Le modifiche condivise e le schede sono bloccate finché la connessione o la verifica non è completata.':'Il tempo non si ferma automaticamente. Il creatore può metterlo in pausa; attendi il rientro dell’avversario.')+'</p>'+(!ready(state)&&!state?.identityLost?button('reconnect','Riprova connessione'):'')+'</section>':'';
        return '<h3>✦ '+(state?.match&&!closed?'Partita condivisa':'Sala d’attesa')+'</h3><p class="mu">'+(officialMode?'Battaglia ufficiale di campagna':friendlyMode?'Amichevole di campagna · nessuna progressione ufficiale':'Accesso: '+(personalIdentity?'Account personale':'Ospite'))+'</p>'+message+status+
            '<div class="bc-lobby-players">'+player('Giocatore 1',true,!!state?.hostOnline,state?.role==='host',state?.hostCompany)+
            player('Giocatore 2',!!state?.guestJoined,!!state?.guestOnline,state?.role==='guest',state?.guestCompany)+'</div>'+
            (state?.invalidCustomMatch?'<p class="warn">Punteggio personalizzato non valido: controlli bloccati, risultato non confermabile.</p>':state?.match&&!closed?matchHTML()+'<details class="bc-lobby-plan"><summary>Scenario e vantaggio confermati</summary>'+planHTML()+'</details>':comparison()+planHTML())+
            (selectionWarning?'<p role="status" class="warn">'+esc(selectionWarning)+'</p>':'')+
            (publishing?'<p role="status" class="mu">Aggiornamento compagnia in corso…</p>':'')+
            (companyError?'<p role="status" class="warn">'+esc(companyError)+'</p>'+button('sync','Riprova sincronizzazione'):'')+
            (!friendlyMode&&showInvite(state)?'<div class="bc-lobby-invite"><label>'+(state?.guestJoined?'Codice per il rientro':'Codice di invito')+'</label><strong class="bc-lobby-code">'+pretty(session.code)+'</strong>'+
             button('copy','Copia codice')+button('copy-link','Copia link di invito')+button('share','Condividi invito','pri')+(qr?'<img class="bc-lobby-qr" alt="QR Code per entrare nella stanza" src="'+esc(qr)+'">':'')+
             '<p class="mu">'+(state?.guestJoined?'Usa il link o il QR per ritornare nella stessa stanza con la compagnia originale.':'Condividi il link o fai scansionare il QR con la fotocamera. Non è necessario digitare il codice. Il primo accesso è possibile entro 24 ore.')+'</p></div>':'')+
            (!friendlyMode?button('leave-room','← Esci e torna alla battaglia online'):'')+
            (!officialMode&&state?.role==='host'&&ready(state)&&(!root.BCOnlineMatch.locked(state?.match))?button('close','Chiudi stanza','warn'):'');
    }
    function unitContext(){
        if(!active||!session||!state?.match||state.closed||!companyMatches())return null;
        const setup=state.setup,own=ownCompany(),other=state.role==='host'?state.guestCompany:state.hostCompany;
        const mineLow=own.rating<other.rating,chosen=setup.advantage,kind=mineLow?chosen.kind:'none';
        const adv={kind,mine:own.rating,opp:other.rating,diff:Math.abs(own.rating-other.rating),mineLow,scenarioChosen:true,scenario:setup.scenario.mode==='none'?'':root.BCScenarios.names()[setup.scenario.index-1]};
        if(state.customScenario){adv.scenario='Scenario personalizzato';adv.customScenario=root.BCCustomScenarios.battleSnapshot(state.customScenario,state.role==='host'?'attacker':'defender');}
        if(kind==='multi'){
            adv.counts=root.BCOnlineSetup.counts(chosen);adv.cost=chosen.c;
            if(adv.counts.wd)adv.wd=adv.wdn=root.BCOnlineSetup.wanderers[chosen.hire-1];
            if(adv.counts.tk)adv.kit=root.BCOnlineSetup.kits[chosen.kit-1];
        }
        if(kind==='wd')adv.wd=adv.wdn=chosen.detail;
        if(kind==='tk')adv.kit=chosen.detail;
        return {key:'bc.online.units.v1.'+state.match.id,armyId:pinnedArmy,base:S,adv,evil:typeof SIDES!=='undefined'&&Object.values(SIDES.Male||{}).flat().includes(S.bc)};
    }
    function writeUnits(ctx,d){
        try{localStorage.setItem(ctx.key,JSON.stringify(d));unitIssue='';return true;}
        catch(_){unitIssue='Impossibile salvare le schede sul dispositivo. Nessuna modifica applicata. Libera spazio e riprova.';return false;}
    }
    function readUnits(ctx){
        if(unitKey!==ctx.key){unitKey=ctx.key;unitDraft=null;unitIssue='';}
        try{
            if(!unitDraft){
                const raw=localStorage.getItem(ctx.key);
                if(!raw&&!ready(state)){unitIssue='Attendi la sincronizzazione per accedere alle schede.';return null;}
                if(!raw&&ownConfirmed(state)){unitIssue='Schede originali non trovate su questo dispositivo. Rientra dal dispositivo usato durante la battaglia.';return null;}
                unitDraft=raw?JSON.parse(raw):root.BCOnlineUnits.initial(ctx.armyId,ctx.base);
                if(!raw&&!writeUnits(ctx,unitDraft)){unitDraft=null;return null;}
            }
            if(!root.BCOnlineUnits.compatible(unitDraft,ctx.armyId,ctx.base)){unitIssue='La composizione della compagnia è cambiata. Torna alla compagnia iniziale prima di modificare le schede online.';return null;}
            return unitDraft;
        }catch(_){unitIssue='Registro locale della battaglia non leggibile. Nessun dato della compagnia è stato modificato.';return null;}
    }
    function withProjection(ctx,d,fn){
        const original=S;
        try{S=root.BCOnlineUnits.projection(ctx.base,d,ctx.adv);return fn(S);}
        finally{S=original;}
    }
    function kitHTML(ctx,d){
        if(!root.BCBattleRating.count(ctx.adv,'tk'))return '';
        const api=root.BCOnlineUnits,items=root.BCBattleRating.kitItems(ctx.adv.kit);
        return '<section class="card bc-online-kit"><h3>'+esc(ctx.adv.kit)+'</h3>'+items.map(([item,max],i)=>{
            const remaining=max-d.kits.filter(x=>x.item===item).length;
            const options=['h','t'].flatMap(k=>ctx.base[k].flatMap((u,j)=>api.validUnit(u)&&api.kitAllowed(item,k,ctx.evil)?['<option value="'+k+'.'+j+'">'+esc(u.name||u.model)+'</option>']:[]));
            return '<label>'+esc(item)+' · '+remaining+'/'+max+' disponibili</label>'+(remaining>0&&options.length?'<select data-bc-online-kit="'+i+'"><option value="">Assegna a…</option>'+options.join('')+'</select>':'');
        }).join('')+d.kits.map((x,i)=>'<div class="bc-online-kit-row"><span>'+esc(x.item)+' · '+esc(ctx.base[x.kind]?.[x.index]?.name||ctx.base[x.kind]?.[x.index]?.model)+'</span><button type="button" class="btn sm" data-bc-online-remove-kit="'+i+'">Rimuovi</button></div>').join('')+'</section>';
    }
    function unitHTML(){
        if(!state?.match||state.closed)return '';
        if(recorded())return '<p class="mu">Dopobattaglia disponibile nelle sezioni Eroi, Truppe e Storico.</p>';
        const ctx=unitContext();
        if(!ctx)return '<p class="warn">Seleziona la compagnia associata alla stanza per accedere alle tue unità.</p>';
        const d=readUnits(ctx);
        if(!d)return '<p class="warn">'+esc(unitIssue)+'</p>';
        const locked=ownConfirmed(state)||!ready(state)||busy;
        const a=ctx.adv,total=2*root.BCBattleRating.count(a,'rr'),used=Number(d.rrUsed)||0,rr=a.kind==='multi'&&total?'<div class="card"><h3>Reroll</h3><p>Reroll disponibili: <b>'+(total-used)+' / '+total+'</b></p><button class="btn" data-bc-online-rruse="1"'+(used>=total?' disabled':'')+'>Segna un reroll utilizzato</button></div>':a.kind==='rr'?'<div class="card"><h3>Reroll</h3>'+d.rr.map((used,i)=>'<label class="tgl"><input type="checkbox" data-bc-online-rr="'+i+'"'+(used?' checked disabled':'')+'> Reroll '+(i+1)+'</label>').join('')+'</div>':'';
        const bonus=['infl','xp'].filter(k=>root.BCBattleRating.count(a,k)).map(k=>'<p class="mu">'+root.BCBattleRating.count(a,k)+'× '+(k==='infl'?'Influenza':'Esperienza')+': verrà contabilizzato nel dopobattaglia.</p>').join('');
        let cards;try{cards=withProjection(ctx,d,()=>battleCards(d));}catch(_){return '<p class="warn">Schede online non disponibili per questa compagnia. Nessun dato locale modificato.</p>';}
        const facts=d.rewardFacts||{},fact=(k,label)=>'<label class="tgl"><input type="checkbox" data-bc-online-fact="'+k+'"'+(facts[k]?' checked':'')+'> '+label+'</label>';
        const rewards=a.scenario==='Rescue'?fact('survived','Leader non rimosso dal campo'):a.scenario==='Baggage Train'?fact('cargo','Tutti e cinque i carichi ottenuti'):a.scenario==='Scavenge the Battlefield'?fact('markers','Tutti e sei gli obiettivi ottenuti'):a.scenario==='Relic of Ages Past'?'<label>Possessore della reliquia<select data-bc-online-fact="relic"><option value="">Nessuno</option>'+['h','t'].flatMap(k=>ctx.base[k].flatMap((u,i)=>root.BCOnlineUnits.validUnit(u)?['<option value="'+k+'.'+i+'"'+(facts.relic===k+'.'+i?' selected':'')+'>'+esc(u.name||u.model)+'</option>']:[])).join('')+'</select></label>':'';
        return '<h2 class="sec">La tua compagnia</h2><p class="mu">Contatori e selezioni XP conservati su questo dispositivo. Il salvataggio della campagna non cambia.</p>'+(unitIssue?'<p class="warn">'+esc(unitIssue)+'</p>':'')+bonus+(locked?'<p class="mu">'+(!ready(state)?'Schede in sola lettura fino alla sincronizzazione.':(busy?'Operazione in corso.':'Schede bloccate dalla tua conferma.'))+'</p>':'')+'<fieldset style="border:0;padding:0;min-width:0"'+(locked?' disabled':'')+'>'+(rewards?'<section class="card"><h3>Ricompensa dello scenario</h3>'+rewards+'</section>':'')+rr+kitHTML(ctx,d)+cards+'</fieldset>';
    }
    function paintUnits(force=false){
        const panel=document.querySelector('[data-bc-online-units]');
        if(!panel)return;
        const ctx=unitContext(),stamp=ctx?ctx.key+'|'+ready(state)+'|'+ownConfirmed(state)+'|'+busy+'|'+root.BCOnlineUnits.signature(ctx.base):'none|'+!!state?.match+'|'+!!state?.closed;
        if(!force&&panel._bcUnitStamp===stamp)return;
        panel._bcUnitStamp=stamp;
        panel.innerHTML=unitHTML();
    }
    function changeUnits(change,refreshMvp=false){
        const ctx=unitContext();if(!ctx||!ready(state)||ownConfirmed(state)||busy)return;
        const current=readUnits(ctx);if(!current)return;
        const d=JSON.parse(JSON.stringify(current));
        try{
            if(change(ctx,d)!==false&&writeUnits(ctx,d))unitDraft=d;
        }catch(_){unitIssue='Modifica non applicata. Verifica la compagnia e riprova.';}
        paintUnits(true);
        if(refreshMvp)paint();
    }
    function paint(){
        const section=document.querySelector('[data-bc-lobby-panel]');
        if(section){
            const html=contents();
            // The friendly bridge may publish identical snapshots while a pointer
            // is pressing a button. Keep the existing DOM for unchanged content.
            if(!friendlyMode||section._bcFriendlyHtml!==html){
                const wasOpen=section.querySelector('[data-bc-scenario-guide]')?.open;
                section.innerHTML=html;
                section._bcFriendlyHtml=friendlyMode?html:null;
                if(wasOpen){const guide=section.querySelector('[data-bc-scenario-guide]');if(guide)guide.open=true;}
            }
        }
        paintUnits();syncDicePresentation();scheduleCompletion();
    }
    function rerender(){if(typeof root.render==='function')root.render();}
    function scheduleCompletion(force=false){
        if(!active||!session||busy||state?.pending||autoScheduled||!bothApplied(state?.match))return;
        if(!state.closed&&(!ready(state)||state.role==='guest'&&state.hostOnline))return;
        if(!state.closed&&!force&&autoAttempt===state.match.id)return;
        autoScheduled=true;
        Promise.resolve().then(async()=>{
            autoScheduled=false;
            if(!active||!session||busy||state?.pending||!bothApplied(state?.match))return;
            if(state.closed){remember(session.code,pinnedArmy,true);await exit("completed");return;}
            if(!ready(state)||state.role==='guest'&&state.hostOnline)return;
            if(!force&&autoAttempt===state.match.id)return;
            autoAttempt=state.match.id;
            const target=session;
            busy=true;paint();
            try{await target.close();}
            catch(_){if(session===target&&!state?.closed)error='Chiusura della stanza non ancora confermata. Riprova dopo la sincronizzazione.';}
            finally{if(session===target){busy=false;paint();}}
        });
    }
    function receiveInvite(code){
        if(friendlyMode||!code||root.__tutOpen)return;
        if(session||busy){
            if(session?.code===code){active=true;if(typeof tab!=='undefined')tab='bat';rerender();return;}
            root.infoBox?.(['Hai già una stanza o un’operazione online in corso. Esci prima di aprire un altro invito.']);return;
        }
        closeScanner();incomingInvite=code;input=pretty(code);error='';hint='';
        active=true;if(typeof tab!=='undefined')tab='bat';rerender();root.scrollTo?.(0,0);
        // A cold launch may restore a different company. Always ask before claiming the guest slot.
    }
    function readInviteHash(){
        const code=inviteFromHash(location.hash);
        if(!code)return;
        if(root.__tutOpen)return;
        try{root.history?.replaceState(null,'',location.pathname+location.search);}catch(_){}
        receiveInvite(code);
    }
    async function initInvites(){
        readInviteHash();
        root.addEventListener('hashchange',readInviteHash);
        const plugin=root.Capacitor?.Plugins?.BattleInvite;
        if(plugin){
            try{
                await plugin.addListener('invite',e=>receiveInvite(inviteFromValue(e.url)));
                const launch=await plugin.takeInvite();
                if(launch?.url)receiveInvite(inviteFromValue(launch.url));
            }catch(_){}
        }
    }
    function closeScanner(){
        if(!scanner)return;
        const old=scanner;scanner=null;old.controller?.stop();
        if(old.dialog.open)old.dialog.close();
        old.dialog.remove();
    }
    function startScanner(){
        if(scanner||session||busy||!active||root.__tutOpen)return;
        const local=localCompany();
        if(!local||S.adv||S.tm?.run||S.tm?.acc){
            error='Seleziona una compagnia confermata e termina eventuali battaglie o avanzamenti locali prima di scansionare.';paint();return;
        }
        if(!navigator.mediaDevices?.getUserMedia){error='Fotocamera non disponibile. Usa Incolla invito o il codice.';paint();return;}
        const dialog=document.createElement('dialog');dialog.className='bc-qr-scanner';
        dialog.setAttribute('aria-labelledby','bcScanHeading');
        dialog.innerHTML='<h3 id="bcScanHeading">Inquadra QR Code</h3><p class="bc-scan-company">'+esc(local.summary.name)+' · '+esc(local.summary.faction)+'</p><div class="bc-scan-frame"><video autoplay muted playsinline aria-label="Anteprima fotocamera"></video><div class="bc-scan-target" aria-hidden="true"></div></div><p role="status" class="bc-scan-status">Attivazione fotocamera…</p><button class="btn" type="button" data-bc-scan-cancel>Annulla</button>';
        const video=dialog.querySelector('video'),status=dialog.querySelector('.bc-scan-status');
        const current={dialog,armyId:local.armyId,controller:null};
        scanner=current;
        document.body.appendChild(dialog);
        dialog.addEventListener('cancel',e=>{e.preventDefault();closeScanner();});
        dialog.addEventListener('close',()=>{if(scanner===current)closeScanner();});
        dialog.querySelector('[data-bc-scan-cancel]').addEventListener('click',()=>closeScanner());
        try{dialog.showModal();}catch(_){closeScanner();error='Scanner non disponibile. Usa Incolla invito.';paint();return;}
        current.controller=createScanner({
            media:navigator.mediaDevices,video,canvas:document.createElement('canvas'),
            loadDecoder:async()=>{const sdk=await import('./online-sdk.mjs');return sdk.decodeInviteFrame;},
            parse:inviteFromValue,
            onStatus:value=>{status.textContent=value;},
            onCode:code=>{
                if(scanner!==current)return;
                closeScanner();
                if(!active||session||busy||localCompany()?.armyId!==local.armyId||root.__tutOpen||S.adv||S.tm?.run||S.tm?.acc){
                    error='Compagnia cambiata o non disponibile. Ripeti la scansione.';paint();return;
                }
                incomingInvite=code;input=pretty(code);enter('join',code);
            },
            onError:()=>{
                if(scanner!==current)return;
                closeScanner();error='Fotocamera non utilizzabile. Controlla i permessi o usa Incolla invito.';paint();
            }
        });
        current.controller.start();
    }
    async function pasteInvite(){
        try{
            const plug=root.Capacitor?.Plugins?.BattleInvite;
            const text=plug?(await plug.readClipboard()).text:await navigator.clipboard.readText();
            const code=inviteFromValue(text);
            if(!code)throw Error('Invito non valido.');
            input=pretty(code);incomingInvite=code;error='';hint='Invito incollato.';paint();
        }catch(_){error='Impossibile leggere un invito valido. Incolla il codice o il link direttamente nel campo.';paint();}
    }
    async function shareInvite(action){
        if(!session)return;
        const code=pretty(session.code),url=inviteLink(session.code),text=action==='copy'?code:url;
        try{
            if(action==='share'){
                const share=root.Capacitor?.Plugins?.Share;
                if(share){await share.share({title:'Battle Company Manager Online',text:'Unisciti alla mia battaglia online',url});return;}
                if(navigator.share){await navigator.share({title:'Battle Company Manager Online',url});return;}
            }
            const plug=root.Capacitor?.Plugins?.BattleInvite;
            if(plug)await plug.writeClipboard({text});
            else await navigator.clipboard.writeText(text);
            hint=action==='copy'?'Codice copiato.':'Link di invito copiato.';error='';paint();
        }catch(e){if(e?.name==='AbortError')return;hint='Copia manualmente il codice visualizzato.';paint();}
    }
    async function enter(action,code){
        if(friendlyMode||busy||session)return;
        if(navigator.onLine===false){error='Connessione Internet assente.';paint();return;}
        if(!code){error='Inserisci un codice di invito valido.';paint();return;}
        const local=localCompany();
        if(!local){error='Seleziona e salva una compagnia confermata prima di entrare.';paint();return;}
        if(action==='join'&&(S.adv||S.tm?.run||S.tm?.acc)){error='Completa la battaglia o gli avanzamenti locali prima di entrare.';paint();return;}
        const savedRoom=recentRooms.find(r=>r.code===code);
        if(action!=='create'&&savedRoom&&!sameOwner(savedRoom,personalIdentity)){error='Questa stanza è associata a un’altra modalità o account. Seleziona l’identità originale.';paint();return;}
        if(action!=='create'&&savedRoom&&local.armyId!==savedRoom.armyId){error='Per rientrare, seleziona la compagnia associata a questa stanza.';paint();return;}
        pinnedArmy=local.armyId;publishedCompany=null;publishing=false;failedCompany=null;companyError='';selectionWarning='';
        busy=true;error='';hint='Connessione alla stanza…';input=pretty(code);paint();
        let opened=null;
        try{
            const sdk=await import('./online-sdk.mjs');
            if(!active)return;
            opened=await sdk.openRoom(root.BCOnlineConfig,code,action==='join'&&savedRoom?'resume':action,{company:local.summary,...(personalIdentity?{personalUid:personalIdentity.uid}:{})});
            if(!active){await opened.leave();return;}
            session=opened;incomingInvite=null;autoAttempt='';state=session.snapshot();publishedCompany=ownCompany();remember(code,pinnedArmy);hint='';error='';qr='';
            session.subscribe(next=>{
                if(session!==opened)return;
                const recovered=ready(next)&&!ready(state),wasPending=state?.pending;state=next;
                if(!next.connected)autoAttempt='';
                if(next.closed&&!next.identityLost)remember(code,pinnedArmy,true);
                if(recovered){failedCompany=null;if(!busy){error='';hint=wasPending?'Operazione verificata. Dati aggiornati.':'Connessione ripristinata. Dati sincronizzati.';}}
                paint();syncCompany();
            },()=>{if(session===opened){error='Connessione alla stanza interrotta. Attendi, premi Riprova connessione o esci e rientra.';paint();}});
            try{const image=await sdk.inviteQR(inviteLink(code));if(session===opened)qr=image;}catch(_){hint='QR non disponibile: utilizza il codice.';}
        }catch(e){if(opened){await opened.leave();session=null;}if(e?.code==='ROOM_CLOSED')remember(code,pinnedArmy,true);error=e?.code==='ROOM_IDENTITY'?'Account personale non disponibile. Accedi nuovamente e riprova.':'Impossibile accedere alla stanza. Controlla la rete e il codice: la stanza potrebbe essere piena, chiusa o scaduta.';hint='';}
        finally{busy=false;paint();}
    }
    async function exit(destination="offline"){
        if(busy)return;
        closeScanner();busy=true;paint();
        const previous=session,wasClosed=state?.closed,keepOnline=!friendlyMode&&destination!=="offline";
        resetDicePresentation();session=null;state=null;qr='';error='';hint='';active=keepOnline||friendlyMode;input='';incomingInvite=null;autoAttempt='';unitKey='';unitDraft=null;unitIssue='';diceCount=1;showDiceHistory=false;diceSending=false;pinnedArmy=null;publishedCompany=null;publishing=false;failedCompany=null;companyError='';selectionWarning='';
        try{if(previous)await previous.leave();}finally{busy=false;if(keepOnline){hint=destination==='completed'?'Battaglia registrata. Pronto per una nuova battaglia online.':wasClosed?'Stanza chiusa.': 'Stanza lasciata. Puoi recuperarla o iniziare un’altra battaglia online.';if(typeof tab!=='undefined')tab='bat';}rerender();root.scrollTo?.(0,0);}
    }
    function closeRoom(){
        if(officialMode||busy||!session||state?.role!=='host'||!ready(state))return;
        const question=state?.match?(root.BCOnlineMatch.final(state.match)?'Chiudere la stanza? Entrambi i giocatori hanno registrato il risultato.':'Abbandonare la battaglia? Nessuna ricompensa sarà assegnata.'):'Chiudere questa stanza? L’avversario non potrà più rientrare.';
        if(typeof root.confirmBox==='function')root.confirmBox(question,performClosure);
        else if(root.confirm(question))performClosure();
    }
    async function performClosure(){
        if(officialMode||busy||!session||state?.role!=='host'||!ready(state))return;
        busy=true;paint();
        try{await session.close();remember(session.code,pinnedArmy,true);hint='Stanza chiusa.';}
        catch(_){error='Chiusura non riuscita. Riprova quando sei connesso.';}
        finally{busy=false;paint();}
    }
    async function choosePersonal(){
        if(session||busy||identitySwitch)return;
        busy=true;identitySwitch=true;error='';paint();
        try{
            const identity=await root.BCAccountMultiplayer?.identity();
            if(!identity?.verified){error='Accedi a un account personale con email verificata dal menu Account, poi riprova.';return;}
            personalIdentity=identity;hint='Account personale selezionato.';
        }catch(_){error='Account non disponibile. Controlla la connessione e riprova.';}
        finally{busy=false;identitySwitch=false;paint();}
    }
    root.BCLobby=Object.freeze({
        attachFriendly(temporarySession){
            if(!isolatedFriendly()||temporarySession?.temporary!==true||session||busy)throw Error('Sessione amichevole non disponibile.');
            const local=localCompany();if(!local)throw Error('Copia non valida.');
            friendlyMode=true;officialMode=temporarySession.official===true;active=true;session=temporarySession;pinnedArmy=local.armyId;
            state=session.snapshot();if(typeof tab!=='undefined')tab='bat';rerender();
            temporarySession.subscribe(next=>{if(session!==temporarySession)return;state=next;paint();},()=>{if(session===temporarySession){error='Connessione amichevole interrotta.';paint();}});
        },
        usesPersonalAccount:()=>!!personalIdentity&&(!!session||busy),
        forgetAccount(uid){if(typeof uid!=='string'||!uid)return;recentRooms=recentRooms.filter(r=>roomOwner(r)!==uid);persistRecentRooms();},
        accountChanged(value){
            if(!personalIdentity||session||busy)return;
            if(value?.uid!==personalIdentity.uid||!value.verified){personalIdentity=null;error='Account non più disponibile. Modalità ospite selezionata.';if(active)paint();}
        },
        isActive:()=>active&&!root.__tutOpen,
        returnToCampaignBattle(){
            if(!isolatedFriendly()||!friendlyMode||root.__tutOpen)return false;
            active=true;if(typeof tab!=='undefined')tab='bat';
            rerender();root.scrollTo?.(0,0);return true;
        },
        syncCompany,
        openMode(mode){
            if(root.__tutOpen)return;
            if(friendlyMode){if(mode==='online')this.returnToCampaignBattle();return;}
            closeScanner();
            if(busy){root.infoBox?.(['Attendi il completamento dell’operazione online.']);return;}
            if(mode==='online'){
                if(!root.BCOnline?.snapshot().configured){root.infoBox?.(['Modalità online non configurata.']);return;}
                if(typeof tab!=='undefined')tab='bat';
                this.show();root.scrollTo?.(0,0);
            }else if(mode==='offline'){
                const leave=()=>{if(typeof tab!=='undefined')tab='bat';if(active)exit();else rerender();root.scrollTo?.(0,0);};
                if(state?.pending&&typeof root.confirmBox==='function')root.confirmBox('Una modifica online è ancora in verifica. Uscendo, potrebbe arrivare al server più tardi. Rientra per controllarne l’esito. Uscire?',leave);
                else leave();
            }
        },
        html:()=>'<section class="card bc-lobby" data-bc-lobby-panel>'+contents()+'</section><section data-bc-online-units>'+unitHTML()+'</section>',
        show(){
            if(friendlyMode)return;
            if(root.__tutOpen||!root.BCOnline?.snapshot().configured)return;
            active=true;error='';hint='';
            rerender();readInviteHash();
        }
    });
    root.addEventListener('pagehide',closeScanner);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)closeScanner();});
    root.addEventListener('load',()=>{Promise.resolve(root.BCBootReady).then(initInvites).catch(()=>{});});
    // Capture before the legacy battle handlers. Never pass online unit actions to local S.
    const withinUnits=el=>el?.closest?.('[data-bc-online-units]');
    const consume=e=>{e.stopImmediatePropagation();};
    window.addEventListener('click',e=>{
        if(!withinUnits(e.target))return;
        const el=e.target.closest?.('[data-bt],[data-kl],[data-vw],[data-ex],[data-injx],[data-injcare],[data-scenario-might],[data-bc-online-remove-kit],[data-bc-online-rruse]');
        if(!el)return;
        consume(e);e.preventDefault();
        if(el.dataset.injx!==undefined||el.dataset.injcare!==undefined){root.toast?.('Ferite permanenti e cure saranno gestite nel dopobattaglia.');return;}
        if(el.dataset.vw!==undefined){changeUnits((ctx,d)=>{d.compact=el.dataset.vw==='1';});return;}
        if(el.dataset.ex!==undefined){changeUnits((ctx,d)=>{const k=el.dataset.ex;d.expanded=d.expanded.includes(k)?d.expanded.filter(x=>x!==k):[...d.expanded,k];});return;}
        if(el.dataset.bcOnlineRruse!==undefined){changeUnits((ctx,d)=>root.BCOnlineUnits.useReroll(d,ctx.adv));return;}
        if(el.dataset.bcOnlineRemoveKit!==undefined){changeUnits((ctx,d)=>{d.kits.splice(Number(el.dataset.bcOnlineRemoveKit),1);});return;}
        if(el.dataset.kl){const [k,i,delta]=el.dataset.kl.split('.');changeUnits((ctx,d)=>{if(!root.BCOnlineUnits.validUnit(ctx.base[k]?.[i]))return false;d[k][i].kl=Math.max(0,Math.min(999,d[k][i].kl+Number(delta)));});return;}
        if(el.dataset.scenarioMight!==undefined){
            const key=unitContext()?.key;
            const apply=()=>{if(unitContext()?.key!==key)return;changeUnits((ctx,d)=>withProjection(ctx,d,p=>{
                const u=p.h.find(x=>x.model&&!x.miss&&x.rank==='Leader')||p.h.filter(x=>x.model&&!x.miss&&['Sargente','Sergeant'].includes(x.rank)).sort((x,y)=>hero(y).c.rating-hero(x).c.rating)[0];
                if(ctx.adv.scenario!=='Show of Strength'||!u||cur(u,'h',3)<=0||cur(u,'h',0)>=mx(u,'h',0))return false;
                u.bt[0]=cur(u,'h',0)+1;root.BCOnlineUnits.collect(p,d);
            }));};
            if(typeof root.confirmBox==='function')root.confirmBox('Confermi una nuova eliminazione valida per The Last Stand?',apply);else apply();return;
        }
        if(el.dataset.bt){
            const [k,i,j,delta]=el.dataset.bt.split('.');
            changeUnits((ctx,d)=>withProjection(ctx,d,p=>{
                let u;
                if(k==='x'){const ex=exFind(i);if(!ex||ex.miss||ex.hmiss)return false;u=exs(i);u.model=ex.model;u.mfw=ex.mfw;}
                else {u=p[k]?.[i];if(!root.BCOnlineUnits.validUnit(u))return false;}
                const idx=Number(j),max=mx(u,k,idx),previous=cur(u,k,idx);
                if(!Number.isFinite(max)||!Number.isFinite(previous))return false;
                u.bt=u.bt||[];u.bt[idx]=Math.max(0,Math.min(max,previous+Number(delta)));root.BCOnlineUnits.collect(p,d);
            }));
        }
    },true);
    window.addEventListener('change',e=>{
        if(!withinUnits(e.target))return;
        const el=e.target;
        if(el.dataset.bcOnlineFact!==undefined){consume(e);const key=el.dataset.bcOnlineFact,value=el.type==='checkbox'?el.checked:el.value;changeUnits((ctx,d)=>{d.rewardFacts=d.rewardFacts||{};d.rewardFacts[key]=value;});return;}
        if(el.dataset.bx!==undefined){
            consume(e);const [k,i,j]=el.dataset.bx.split('.'),checked=el.checked;
            if(Number(j)===3&&checked){
                const ctx=unitContext(),d=ctx&&readUnits(ctx);
                const already=d&&['h','t'].some(kind=>d[kind].some((u,index)=>u.bx?.[3]&&(kind!==k||index!==Number(i))));
                if(already&&typeof root.confirmBox==='function'){
                    el.checked=false;const key=ctx.key;
                    root.confirmBox('Riassegnare l’MVP a questo modello? Il precedente MVP perderà il relativo +1 XP.',()=>{if(unitContext()?.key===key)changeUnits((c,next)=>root.BCOnlineUnits.mvp(next,c.base,k,Number(i),true),true);});return;
                }
            }
            changeUnits((ctx,d)=>{if(!root.BCOnlineUnits.validUnit(ctx.base[k]?.[i]))return false;if(Number(j)===3)return root.BCOnlineUnits.mvp(d,ctx.base,k,Number(i),checked);d[k][i].bx[Number(j)]=checked;},Number(j)===3);return;
        }
        if(el.dataset.bcOnlineRr!==undefined){consume(e);const i=Number(el.dataset.bcOnlineRr);changeUnits((ctx,d)=>{if(ctx.adv.kind!=='rr'||![0,1].includes(i))return false;d.rr[i]=true;});return;}
        if(el.dataset.bcOnlineKit!==undefined){consume(e);const [k,index]=el.value.split('.');if(!el.value)return;changeUnits((ctx,d)=>{const def=root.BCBattleRating.kitItems(ctx.adv.kit);return root.BCOnlineUnits.assignKit(d,ctx.base,def,def[Number(el.dataset.bcOnlineKit)]?.[0],k,Number(index),ctx.evil);});}
    },true);
    window.addEventListener('toggle',e=>{
        if(e.target.dataset?.bcOnlineDetail===undefined||!withinUnits(e.target))return;
        const ctx=unitContext();if(!ctx||!unitDraft)return;
        const key=e.target.dataset.bcOnlineDetail,open=e.target.open;
        if(!!unitDraft.open[key]===open)return;
        const d=JSON.parse(JSON.stringify(unitDraft));d.open[key]=open;if(writeUnits(ctx,d))unitDraft=d;
    },true);
    document.addEventListener('toggle',event=>{if(event.target.matches?.('[data-bc-dice-history]')&&event.target.isConnected)showDiceHistory=event.target.open;},true);
    document.addEventListener('input',event=>{if(event.target.id==='bcLobbyCode'){input=event.target.value;incomingInvite=null;}});
    document.addEventListener('change',event=>{
        const el=event.target;
        if(el.dataset.bcOnlineCriterion!==undefined){
            const row=Number(el.dataset.bcOnlineCriterion),value=Number(el.value),mine=state?.match?.[state.role+'Score'];
            if(!mine)return;
            if(!state.customScenario&&!mine.criteria&&mine.points>0){
                const id=state.match.id,rev=mine.rev;
                paint();root.confirmBox('Sostituire tutti i PV manuali precedenti con il totale dei criteri dello scenario?',()=>{if(state?.match?.id===id&&state.match[state.role+'Score'].rev===rev)matchAction('criterion',row,value);});
            }else matchAction('criterion',row,value);
            return;
        }
        if(el.id==='bcRatingKit'){draftKit=el.value;paint();}
        if(el.id==='bcRatingWanderer'){draftWanderer=el.value;paint();}
        if(el.id==='bcSetupScenario')scenarioIndex=Number(el.value);
        if(el.id==='bcSetupTable')tableDie=Number(el.value);
        if(el.id==='bcSetupRoll')resultDie=Number(el.value);
        if(el.id==='bcMatchMode'){matchMode=el.value;paint();}
        if(el.id==='bcMatchMinutes')matchMinutes=Number(el.value);
        if(el.id==='bcSharedDiceCount')diceCount=Number(el.value);
    });
    document.addEventListener('click',event=>{
        const el=event.target.closest?.('[data-bc-lobby]');
        if(!el)return;
        event.preventDefault();event.stopImmediatePropagation();
        const action=el.dataset.bcLobby;
        if(action==='show'){root.BCLobby.show();return;}
        if(!active||busy||root.__tutOpen)return;
        if(action==='identity-personal'){choosePersonal();return;}
        if(action==='identity-guest'&&!session){personalIdentity=null;hint='Modalità ospite selezionata.';error='';paint();return;}
        if(action==='create'){enter('create',generateCode(array=>crypto.getRandomValues(array)));return;}
        if(action==='join'){enter('join',inviteFromValue(input));return;}
        if(action==='scan'){startScanner();return;}
        if(action==='paste'){pasteInvite();return;}
        if(action==='clear-invite'){incomingInvite=null;input='';error='';hint='';paint();return;}
        if(action==='complete'){scheduleCompletion(true);return;}
        if(action==='resume'||action.startsWith('resume:')){enter('resume',action==='resume'?recentRooms.find(r=>sameOwner(r,personalIdentity))?.code:normalizeCode(action.slice(7)));return;}
        if(action==='reconnect'){if(session&&navigator.onLine!==false){error='';hint='Riconnessione in corso…';try{session.reconnect()?.catch?.(()=>{error='Riconnessione non riuscita.';paint();});}catch(_){error='Account non disponibile. Esci dalla stanza e accedi nuovamente.';}paint();}else{error='Connessione Internet assente.';paint();}return;}
        if(action==='leave-room'){
            if(friendlyMode)return;
            const leave=()=>exit('online');
            if(state?.pending&&typeof root.confirmBox==='function')root.confirmBox('Una modifica è ancora in verifica. Uscendo, potrebbe arrivare al server più tardi. Rientra per controllarne l’esito. Uscire?',leave);
            else leave();return;
        }
        if(action==='close'){closeRoom();return;}
        if(action==='sync'){syncCompany(true);return;}
        if(action==='reprepare'){
            const cb=()=>planAction(action);
            if(typeof root.confirmBox==='function')root.confirmBox('Riaprire la preparazione? Le scelte e le eventuali conferme verranno azzerate.',cb);
            else if(root.confirm('Riaprire la preparazione?'))cb();
            return;
        }
        if(action==='match:scenario-zero'){
            const id=state?.match?.id,rev=state?.match?.[state.role+'Score']?.rev;
            root.confirmBox('Sostituire tutti i PV manuali precedenti con 0 PV da scenario?',()=>{if(state?.match?.id===id&&state.match[state.role+'Score'].rev===rev)matchAction('criterion',0,0);});return;
        }
        if(action.startsWith('match:')){matchAction(action.split(':')[1]);return;}
        if(action==='prepare'||action==='ready'||action.startsWith('adv:')||action.startsWith('scenario:')){planAction(action);return;}
        if(['copy','copy-link','share'].includes(action))shareInvite(action);
    },true);
})(typeof window==='undefined'?globalThis:window);


