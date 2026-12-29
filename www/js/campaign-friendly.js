/* Campaign friendly engine, in an opaque-origin sandbox. The only input is a
 * detached roster copy; nothing (including battle results) is returned. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else api.boot(root);
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const clone=v=>JSON.parse(JSON.stringify(v));
  const heroGear={bw:5,aw:5,eq:6,mn:4,sp:5,cu:1,spl:6,ha:5,inj:2,tk:12};
  const troopGear={bw:6,aw:6,eq:6,inj:2,tk:12};
  const sample=['Warrior of Minas Tirith','Warrior of Minas Tirith','Warrior of Minas Tirith'];
  const sampleGear=[['Heavy Armour','1H Weapon','Shield'],['Heavy Armour','1H Weapon','Spear','Shield'],['Heavy Armour','1H Weapon','Bow']];
  function memoryStorage(onWrite=()=>{}){
    const m=new Map();
    return {get length(){return m.size},key:i=>Array.from(m.keys())[i]??null,getItem:k=>m.get(String(k))??null,setItem:(k,v)=>{m.set(String(k),String(v));onWrite(String(k),String(v));},removeItem:k=>m.delete(String(k)),clear:()=>m.clear()};
  }
  function prepare(copy,database,deferProfiles=false){
    if(copy?.temporary!==true||typeof copy.roster?.name!=='string'||!Number.isSafeInteger(copy.sourceRevision))throw Error('Copia amichevole non valida.');
    const r=clone(copy.roster),d=r.data;
    if(!d||!Array.isArray(d.h)||!Array.isArray(d.t)||d.h.length+d.t.length>200||d.adv||d.customCompanyDraft||d.tm?.run||d.tm?.acc)throw Error('Compagnia non disponibile per l’amichevole.');
    const units=[...d.h,...d.t].filter(u=>u.model);
    if(!units.length)throw Error('La compagnia è vuota.');
    // Only the old synthetic demo profiles get a temporary mapping. Do not
    // silently substitute an unrecognized real imported profile.
    const legacy=units.every(u=>['Eroe demo','Guerriero demo'].includes(u.model));
    if(legacy)d.bc='Minas_Tirith';
    if(!database.bcs.some(b=>b.id===d.bc))throw Error('Fazione non riconosciuta dal motore di gioco.');
    function normalize(u,isHero,i){
      if(!u||typeof u!=='object'||!u.g||typeof u.model!=='string')throw Error('Profilo non valido.');
      if(legacy&&u.model){u.model=sample[i%sample.length];u.g.bw=sampleGear[i%sampleGear.length].slice();if(isHero){u.mfw=[1,1,1];u.path='Combat';}}
      if(!deferProfiles&&u.model&&!Object.hasOwn(database.profiles,u.model)&&!Object.keys(database.profiles).some(base=>u.model.startsWith(base+' with ')))throw Error('Profilo non riconosciuto: '+u.model);
      if(!u.model&&u.name)throw Error('Profilo senza modello.');
      for(const [k,n] of Object.entries(isHero?heroGear:troopGear)){
        const a=u.g[k]||[];
        if(!Array.isArray(a)||a.some(x=>typeof x!=='string'&&x!==null))throw Error('Equipaggiamento non valido.');
        u.g[k]=a.map(x=>x||'');while(u.g[k].length<n)u.g[k].push('');
      }
      if(!Array.isArray(u.mod)||u.mod.length!==9||!u.mod.every(Number.isFinite))throw Error('Statistiche non valide.');
      if(isHero&&(!Array.isArray(u.mfw)||u.mfw.length!==3||!u.mfw.every(Number.isFinite)))throw Error('Contatori eroe non validi.');
      delete u.bt;delete u.bx;delete u.kl;delete u.img;
      return u;
    }
    d.h=d.h.map((u,i)=>normalize(u,true,i));d.t=d.t.map((u,i)=>normalize(u,false,i+1));
    if(!deferProfiles&&d.wand&&!Object.hasOwn(database.profiles,d.wand))throw Error('Wanderer non riconosciuto.');
    d.notes='';d.companyLocked=true;delete d.companyBaseline;
    d.campaignHistory=[];d.campaignEvents=[];
    delete d.tm;delete d.sc;delete d.adv;
    return {legacy,db:{cur:'friendly-session',list:[{id:'friendly-session',name:r.name,data:d}]}};
  }
  const modules=['state-storage','advancement-data','advancement-promotions','advancement','rating','cards','battle','render','app','ring-inscription','company-init','roster-extensions','battle-extensions','navigation','graphics-effects','mfw-ui','faction-icons','interface-guards','custom-scenarios','custom-scenario-library','custom-scenario-editor','custom-scenario-library-ui','post-battle'];
  function boot(w){
    // Refuse to run when opened directly or with an origin-capable sandbox.
    const status=w.document.getElementById('friendly-status');
    if(w.parent===w||w.origin!=='null'){status.textContent='Sessione isolata non disponibile.';return;}
    status.textContent='Motore isolato pronto, attendo la compagnia…';
    let accepted=false;
    const load=(name,code)=>{if(typeof code!=='string'||!code)throw Error('Modulo non disponibile: '+name);const script=w.document.createElement('script');script.textContent=code;w.document.head.append(script);};
    w.addEventListener('message',async event=>{
      if(event.source!==w.parent||event.data?.type!=='bc-friendly-init'||accepted)return;
      accepted=true;
      try{
        const prepared=prepare(event.data.copy,D,true);
        const online=event.data.online===true,scheduled=event.data.scheduled,inspection=event.data.inspection===true,gearMode=inspection&&event.data.gear===true;
        if(inspection){
          if(online||scheduled||event.ports?.length!==(gearMode?1:0)||prepared.legacy)throw Error('Consultazione non disponibile per questa copia.');
          const prior=event.data.copy.prior;
          if(!Array.isArray(prior?.battles)||!Array.isArray(prior?.events))throw Error('Storico non valido.');
          prepared.db.list[0].data.campaignHistory=clone(prior.battles);
          prepared.db.list[0].data.campaignEvents=clone(prior.events);
          w.document.documentElement.dataset.rosterInspection='1';
        }
        if(scheduled&&(online||event.ports?.length!==1||! /^[a-f0-9]{32}$/.test(scheduled.id)))throw Error('Prenotazione offline non valida.');
        if(online&&(prepared.legacy||event.ports?.length!==1))throw Error('Sessione online non valida.');
        // No real storage, SDK, worker or cloud account in this realm.
        const official=online&&event.data.official===true;
        let connected=null,postSeq=0,postAck=0,lastText=null,postFailed=false,postWaiters=[],committing=false,committed=false;
        const restored=official?event.data.post:null;
        if(restored){prepared.db.list[0].data=JSON.parse(restored.text);lastText=JSON.stringify(prepared.db.list[0].data);}
        let draftPort=null,draftSeq=0,draftAck=0,draftOK=false,draftText=null,draftReady=false,waitFlush=new Map();
        if(scheduled?.checkpoint){prepared.db=clone(scheduled.checkpoint);}
        const banner=w.document.createElement('span');banner.id='bcPostStatus';banner.setAttribute('role','status');
        const showPost=label=>{banner.textContent=' · '+label;if(!banner.isConnected)status.after(banner);};
        const sendDraft=(db,force=false)=>{
          if(!draftReady)return;
          const d=db?.list?.[0]?.data;
          const progress=d?.campaignHistory?.length===1?{
            rating:rH()+rT()+rW(),ready:!w.advPendingInj?.()&&!w.BCAdvancement.commandPending(S)&&!w.BCAdvancement.hasPending(S)&&!w.BCRecruitment?.pending(S)
          }:null;
          const text=JSON.stringify({db,progress});
          if(!force&&text===draftText&&draftOK)return;
          if(!force&&text===draftText&&draftSeq!==draftAck)return;
          draftText=text;draftOK=false;draftSeq++;
          showPost('Salvataggio bozza locale in corso…');
          draftPort.postMessage({type:'checkpoint',seq:draftSeq,...JSON.parse(text)});
          return draftSeq;
        };
        if(scheduled){
          draftPort=event.ports[0];
          draftPort.onmessage=e=>{
            const m=e.data;
            if(m?.type==='ack'){
              if(m.seq===draftSeq){draftAck=m.seq;draftOK=m.ok===true;showPost(draftOK?'Bozza locale salvata':'Bozza non salvata — riprova prima di uscire');}
              if(waitFlush.has(m.seq)){draftPort.postMessage({type:'flushed',request:waitFlush.get(m.seq),ok:m.ok===true});waitFlush.delete(m.seq);}
            }else if(m?.type==='flush'&&draftReady){waitFlush.set(sendDraft(DB,true),m.request);}
          };
          w.addEventListener('click',e=>{
            if(e.target?.closest?.('#endb,#tgo,#trs')&&S?.campaignHistory?.length){e.stopImmediatePropagation();e.preventDefault();w.infoBox?.(['Battaglia già conclusa in questa bozza. Completa il dopobattaglia.']);}
          },true);
        }
        const sendPost=(db,force=false)=>{
          const m=connected?.session.snapshot()?.match,d=db?.list?.[0]?.data;
          if(committed||!official||!m?.finish?.host||!m.finish.guest||!d?.campaignHistory?.some(r=>r.id==='online-'+m.id))return;
          const text=JSON.stringify(d);
          if(!force&&text===lastText)return;
          lastText=text;postFailed=false;postSeq++;
          showPost('Salvataggio bozza locale in corso…');
          connected.savePost(m.id,text,postSeq);
        };
        const receivePost=m=>{
          if(m.seq!==postSeq)return;
          postAck=m.seq;postFailed=!m.ok;
          showPost(m.ok?'Bozza locale salvata':'Bozza non salvata — riprova prima di uscire');
          for(const resolve of postWaiters.splice(0))resolve(m.ok===true);
        };
        const flushPost=()=>{
          if(postFailed)return false;
          if(postSeq===postAck)return true;
          return new Promise(resolve=>postWaiters.push(resolve));
        };
        const local=memoryStorage((key,text)=>{const id=/^bc\.online\.units\.v1\.([a-f0-9]{32})$/.exec(key)?.[1];if(official&&id&&connected)connected.saveDraft(id,text);});
        const draft=event.data.draft;
        if(official&&/^[a-f0-9]{32}$/.test(draft?.id)&&typeof draft.text==='string'&&draft.text.length<=250000)local.setItem('bc.online.units.v1.'+draft.id,draft.text);local.setItem('bc.online.audio.choice','skip');local.setItem('bc.online.audio.muted','1');
        Object.defineProperty(w,'localStorage',{value:local});
        Object.defineProperty(w,'sessionStorage',{value:memoryStorage()});
        w.BCStorageRuntime=Object.freeze({active:true,takeInitial:()=>prepared.db,persist:db=>inspection?undefined:scheduled?sendDraft(db):sendPost(db),status:()=>({active:true})});
        if(scheduled){
          w.BCCampaignOfflineOpponentRating=scheduled.opponent.rating;
          if(scheduled.customScenarioPayload)w.BCCampaignOfflineCustom={definition:JSON.parse(scheduled.customScenarioPayload),role:scheduled.customRole};
          if(scheduled.scenarioIndex!==undefined){
            if(!Number.isInteger(scheduled.scenarioIndex)||scheduled.scenarioIndex<1||scheduled.scenarioIndex>18||typeof scheduled.scenarioName!=='string')throw Error('Scenario concordato non valido.');
            w.BCCampaignOfflineScenario=scheduled.scenarioName;
          }
        }
        for(const name of modules)load(name,event.data.code?.[name]);
        if(w.BCCampaignOfflineScenario&&(w.BCScenarios.names()[scheduled.scenarioIndex-1]!==w.BCCampaignOfflineScenario||S.adv?.scenarioChosen&&(S.adv.scenario!==w.BCCampaignOfflineScenario||S.adv.customScenario!=null)||S.campaignHistory?.some(h=>h.scenario!==w.BCCampaignOfflineScenario||h.customScenario!=null)))throw Error('Scenario non corrispondente alla prenotazione.');
        if(w.BCCampaignOfflineCustom){
          const c=w.BCCustomScenarios.battleSnapshot(w.BCCampaignOfflineCustom.definition,w.BCCampaignOfflineCustom.role);
          if(JSON.stringify(c.definition)!==scheduled.customScenarioPayload||S.adv?.scenarioChosen&&JSON.stringify(S.adv.customScenario)!==JSON.stringify(c)||S.campaignHistory?.some(h=>JSON.stringify(h.customScenario)!==JSON.stringify(c)))throw Error('Scenario personalizzato non corrispondente.');
          w.BCCampaignOfflineCustom=c;
        }
        // company-init extends D with canonical equipment variants. Validate only
        // after that catalogue is complete, before connecting the lobby.
        for(const u of [...S.h,...S.t])if(u.model&&!Object.hasOwn(D.profiles,u.model))throw Error('Profilo non riconosciuto: '+u.model);
        if(S.wand&&!Object.hasOwn(D.profiles,S.wand))throw Error('Wanderer non riconosciuto.');
        if(online){
          for(const name of ['online-company','online-setup','online-match','online-units','campaign-friendly-bridge','online-lobby'])load(name,event.data.code?.[name]);
          w.BCFriendlySandbox=Object.freeze({active:true});
          connected=w.BCCampaignFriendlyBridge.attachChild(event.ports[0],official,receivePost,flushPost);
          if(official){
            const blockers=()=>[
              ...(w.advPendingInj?.()?['Risolvi le ferite pendenti.']:[]),
              ...(w.BCAdvancement.commandPending(S)?['Completa la successione di comando.']:[]),
              ...(w.BCAdvancement.hasPending(S)?['Completa gli avanzamenti in sospeso.']:[]),
              ...(w.BCRecruitment?.pending(S)?['Concludi il reclutamento in corso.']:[])
            ];
            const commit=async()=>{
              if(committing||committed)return;
              const issues=blockers();if(issues.length){w.infoBox?.(issues);return;}
              // Capture every last change before asking the parent to commit.
              committing=true;
              try{
                sendPost(DB,true);
                if(!await Promise.race([flushPost(),new Promise(resolve=>setTimeout(()=>resolve(false),4000))]))throw Error('Bozza non salvata.');
                showPost('Registrazione definitiva in corso…');
                await connected.session.commitPost(rH()+rT()+rW(),S.wand?1:0);
                committed=true;showPost('Dopobattaglia registrato. Compagnia liberata.');
              }catch(_){showPost('Registrazione non confermata. Conserva la bozza: torna alle battaglie e usa Verifica registrazione dopo la riconnessione, prima di riprovare.');}
              finally{committing=false;}
            };
            for(const type of ['click','change','input','keydown'])w.addEventListener(type,e=>{if(committing||committed){e.preventDefault();e.stopImmediatePropagation();}},true);
            w.BCPostDraft=Object.freeze({retry:()=>sendPost(DB,true),commit:()=>{if(!committing&&!committed)w.confirmBox('Registrare definitivamente il dopobattaglia e liberare la compagnia? Non potrai più modificarlo da questa schermata.',commit);}});
          }
          w.BCLobby.attachFriendly(connected.session);
        }
        if(scheduled){
          const end=w.endBattle;
          w.endBattle=function(){
            if(S.campaignHistory?.length)return w.toast('Battaglia già conclusa in questa bozza.');
            if(!S.adv?.scenarioChosen)return w.infoBox(['Completa la scelta dello scenario prima di concludere.']);
            if(w.BCCampaignOfflineScenario&&(S.adv.scenario!==w.BCCampaignOfflineScenario||S.adv.customScenario!=null))return w.infoBox(['Lo scenario deve corrispondere alla prenotazione.']);
            if(w.BCCampaignOfflineCustom&&JSON.stringify(S.adv.customScenario)!==JSON.stringify(w.BCCampaignOfflineCustom))return w.infoBox(['Definizione dello scenario non corrispondente.']);
            if(w.BCCampaignOfflineCustom&&JSON.stringify(S.sc)!==JSON.stringify(w.BCCustomScenarios.battleTotals(w.BCCampaignOfflineCustom,S.adv.scenarioPoints||{})))return w.infoBox(['Usa i punteggi dei criteri concordati prima di concludere.']);
            S.adv.historyId='offline-'+scheduled.id;
            return end.apply(this,arguments);
          };
        }
        if(typeof window.BCBattleTransaction!=='function'||typeof window.BCHistory?.html!=='function'||typeof window.BCAdvancement?.addXP!=='function')throw Error('Motore di gioco incompleto.');
        if(inspection){
          // Original card renderers and calculators, no mutable parent channel.
          // Render may normalize the detached in-memory copy; never persist it.
          const pages=[['sum','Panoramica'],['h','Eroi'],['t','Truppe'],['hist','Storico']];
          const nav=w.document.createElement('div');nav.className='bc-inspection-nav';nav.setAttribute('role','navigation');nav.setAttribute('aria-label','Schede compagnia');
          for(const [id,label] of pages){const b=w.document.createElement('button');b.type='button';b.className='btn';b.dataset.inspectionPage=id;b.textContent=label;nav.append(b);}
          let revision=event.data.copy.sourceRevision,waiting=false,blocked=false,sequence=0,dialog=null,timer;
          const gearPort=gearMode?event.ports[0]:null;
          const gearField=el=>gearMode&&el?.tagName==='SELECT'&&/^([ht])\.(\d+)\.g\.(aw|eq)\.(\d+)$/.test(el.dataset.p||'')&&!!S[el.dataset.p[0]]?.[Number(el.dataset.p.split('.')[1])]?.model;
          const gearStatus=message=>{status.textContent=message;};
          const lockAfterError=message=>{clearTimeout(timer);waiting=false;blocked=true;protect();gearStatus(message+' · Torna alla compagnia e riapri le schede.');w.infoBox?.([message,'Torna alla compagnia e riapri le schede.']);};
          const closeChoice=()=>{dialog?.remove();dialog=null;};
          const chooseGear=el=>{
            const [,kind,i,slot,p]=/^([ht])\.(\d+)\.g\.(aw|eq)\.(\d+)$/.exec(el.dataset.p),index=Number(i),position=Number(p);
            const expected=S[kind][index].g[slot][position]||'',item=el.value;
            el.value=expected;if(waiting||blocked||dialog||expected===item)return;
            const operation={kind,index,slot,position,expected,item};
            let quote;try{quote=w.BCCampaignEquipment.quote(S,operation);}catch(e){gearStatus(e.message);w.infoBox?.([e.message]);return;}
            dialog=w.document.createElement('div');dialog.className='mdl';const content=w.document.createElement('div');content.className='mb';content.setAttribute('role','dialog');content.setAttribute('aria-modal','true');
            const title=w.document.createElement('p');title.textContent=item?'Confermi '+item+(expected?' al posto di '+expected:'')+'?':'Rimuovere '+expected+'? Nessun rimborso.';content.append(title);
            const actions=w.document.createElement('div');
            const button=(label,fn)=>{const b=w.document.createElement('button');b.type='button';b.className='btn';b.textContent=label;b.addEventListener('click',fn);actions.append(b);return b;};
            button('Annulla',()=>{closeChoice();el.focus();});
            for(const choice of quote.choices)button(choice.currency==='none'?'Conferma':('Conferma · '+choice.cost+' '+(choice.currency==='oro'?'oro':'influenza')),()=>{
              if(waiting||blocked)return;closeChoice();waiting=true;protect();const id=++sequence;
              gearStatus('Salvataggio online in corso…');timer=setTimeout(()=>lockAfterError('Risposta non verificata'),65000);
              gearPort.postMessage({type:'gear-edit',id,revision,operation:{...operation,currency:choice.currency}});
            });
            content.append(actions);dialog.append(content);w.document.body.append(dialog);actions.firstChild.focus();
          };
          if(gearPort)gearPort.onmessage=e=>{
            const m=e.data;if(!waiting||m?.id!==sequence)return;
            clearTimeout(timer);
            if(m.type==='gear-error'){lockAfterError(m.message||'Modifica non verificata');return;}
            if(m.type!=='gear-result')return;
            try{
              const result=m.result,c=result.copy;if(c.sourceRevision!==revision+1||!Array.isArray(c.prior?.battles)||!Array.isArray(c.prior?.events))throw Error();
              const fresh=prepare(c,D,true);if(fresh.legacy)throw Error();
              fresh.db.list[0].data.campaignHistory=clone(c.prior.battles);fresh.db.list[0].data.campaignEvents=clone(c.prior.events);
              army().data=S=fresh.db.list[0].data;applyAlias(S);raceTheme(S);revision=c.sourceRevision;waiting=false;
              render();protect();gearStatus('Salvato · Revisione '+revision+' · '+result.rating+' pt · Oro: '+(S.oro??0)+' · Influenza: '+S.infl);
            }catch{lockAfterError('Salvataggio non verificato');}
          };
          const protect=()=>{
            for(const control of w.document.querySelectorAll('#app :is(button,input,select,textarea),#bcAppHeader :is(button,input,select,textarea)')){
              if(control.dataset.inspectionPage)continue;
              if(gearField(control)){control.disabled=waiting||blocked;continue;}
              if(control.tagName==='INPUT'&&['text','number'].includes(control.type)||control.tagName==='TEXTAREA')control.readOnly=true;
              else control.disabled=true;
            }
            for(const b of nav.querySelectorAll('button')){if(b.dataset.inspectionPage===tab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}
          };
          const capture=e=>{
            if(gearField(e.target)){
              if(e.type==='change'){e.preventDefault();e.stopImmediatePropagation();chooseGear(e.target);return;}
              if(!waiting&&!blocked&&['click','keydown','input'].includes(e.type)){e.stopImmediatePropagation();return;}
            }
            const target=e.target?.closest?.('[data-inspection-page]');if(e.type==='click'&&target&&nav.contains(target)){
            e.preventDefault();e.stopImmediatePropagation();tab=target.dataset.inspectionPage;render();protect();w.scrollTo(0,0);return;
          }if(['click','keydown'].includes(e.type)&&e.target?.closest?.('summary')&&!e.target?.closest?.('button,input,select,textarea,a'))return;
          if(e.type==='keydown'&&(target&&nav.contains(target)||!['Enter',' '].includes(e.key)))return;
          if(e.target?.closest?.('#app')||e.target?.closest?.('#bcAppHeader')){
            e.preventDefault();e.stopImmediatePropagation();
          }};
          for(const type of ['click','change','input','submit','keydown'])w.addEventListener(type,capture,true);
          w.document.getElementById('bcAppHeader').append(nav);
          tab='h';render();protect();
          new w.MutationObserver(protect).observe(w.document.getElementById('app'),{childList:true,subtree:true});
        }else{tab='bat';render();}
        if(scheduled){draftReady=true;draftPort.postMessage({type:'ready'});sendDraft(DB,true);}
        if(restored&&postSeq===0)showPost('Bozza locale recuperata');
        w.document.getElementById('bcAppHeader').hidden=false;
        w.document.getElementById('app').hidden=false;
        status.textContent=inspection?'Schede originali · '+prepared.db.list[0].name+(gearMode?' · Modifica equipaggiamento · Revisione '+event.data.copy.sourceRevision+' · Oro: '+(S.oro??0)+' · Influenza: '+S.infl:' · Consultazione della revisione '+event.data.copy.sourceRevision+' · Nessun salvataggio'):scheduled?'Bozza ufficiale offline · '+prepared.db.list[0].name+' · Avversario: '+scheduled.opponent.name+' ('+scheduled.opponent.rating+' pt) · Non convalidata online':official?'Battaglia ufficiale · '+prepared.db.list[0].name+' · Dati battaglia condivisi, schede locali':(online?'Amichevole ONLINE · ':'')+'Copia TEMPORANEA · '+prepared.db.list[0].name+' · revisione '+event.data.copy.sourceRevision+(prepared.legacy?' · Vecchi profili demo convertiti solo nella copia in modelli di Minas Tirith.':'')+' · Nessun salvataggio ufficiale.';
      }catch(error){if(event.data.scheduled)event.ports?.[0]?.postMessage({type:'fatal'});status.textContent='Impossibile avviare: '+error.message;status.setAttribute('role','alert');console.error(error);}
    });
    w.parent.postMessage({type:'bc-friendly-ready'},'*');
  }
  return {prepare,memoryStorage,modules,boot};
});
