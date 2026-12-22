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
  function prepare(copy,database){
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
      if(u.model&&!Object.hasOwn(database.profiles,u.model)&&!Object.keys(database.profiles).some(base=>u.model.startsWith(base+' with ')))throw Error('Profilo non riconosciuto: '+u.model);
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
    if(d.wand&&!Object.hasOwn(database.profiles,d.wand))throw Error('Wanderer non riconosciuto.');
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
        const prepared=prepare(event.data.copy,D);
        const online=event.data.online===true;
        if(online&&(prepared.legacy||event.ports?.length!==1))throw Error('Sessione online non valida.');
        // No real storage, SDK, worker or cloud account in this realm.
        const official=online&&event.data.official===true;
        let connected=null;
        const local=memoryStorage((key,text)=>{const id=/^bc\.online\.units\.v1\.([a-f0-9]{32})$/.exec(key)?.[1];if(official&&id&&connected)connected.saveDraft(id,text);});
        const draft=event.data.draft;
        if(official&&/^[a-f0-9]{32}$/.test(draft?.id)&&typeof draft.text==='string'&&draft.text.length<=250000)local.setItem('bc.online.units.v1.'+draft.id,draft.text);local.setItem('bc.online.audio.choice','skip');local.setItem('bc.online.audio.muted','1');
        Object.defineProperty(w,'localStorage',{value:local});
        Object.defineProperty(w,'sessionStorage',{value:memoryStorage()});
        w.BCStorageRuntime=Object.freeze({active:true,takeInitial:()=>prepared.db,persist:()=>{},status:()=>({active:true})});
        for(const name of modules)load(name,event.data.code?.[name]);
        if(online){
          for(const name of ['online-company','online-setup','online-match','online-units','campaign-friendly-bridge','online-lobby'])load(name,event.data.code?.[name]);
          w.BCFriendlySandbox=Object.freeze({active:true});
          connected=w.BCCampaignFriendlyBridge.attachChild(event.ports[0],official);
          w.BCLobby.attachFriendly(connected.session);
        }
        for(const u of [...S.h,...S.t])if(u.model&&!Object.hasOwn(D.profiles,u.model))throw Error('Profilo non riconosciuto: '+u.model);
        if(typeof window.BCBattleTransaction!=='function'||typeof window.BCHistory?.html!=='function'||typeof window.BCAdvancement?.addXP!=='function')throw Error('Motore di gioco incompleto.');
        tab='bat';render();
        w.document.getElementById('bcAppHeader').hidden=false;
        w.document.getElementById('app').hidden=false;
        status.textContent=official?'Battaglia ufficiale · '+prepared.db.list[0].name+' · Dati battaglia condivisi, schede locali':(online?'Amichevole ONLINE · ':'')+'Copia TEMPORANEA · '+prepared.db.list[0].name+' · revisione '+event.data.copy.sourceRevision+(prepared.legacy?' · Vecchi profili demo convertiti solo nella copia in modelli di Minas Tirith.':'')+' · Nessun salvataggio ufficiale.';
      }catch(error){status.textContent='Impossibile avviare: '+error.message;status.setAttribute('role','alert');console.error(error);}
    });
    w.parent.postMessage({type:'bc-friendly-ready'},'*');
  }
  return {prepare,memoryStorage,modules,boot};
});
