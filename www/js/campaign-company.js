/* Step 24.4 — independent roster snapshot, projections and revision contract.
 * Demo adapter only. No Firebase, personal DB or battle engine writes. */
(function(root,factory){
  const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BCCampaignCompany=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const MAX_BYTES=256*1024;
  const unsafe=new Set(['__proto__','constructor','prototype']);
  const privateKeys=new Set(['img','image','images','photo','photos','logo','bg','notes','note','privatenotes','bgo','bgb','bgt','c1','c2','cauto','bvc']);
  const transient=new Set(['adv','tm','sc','bx','tdirty','recruitlocked','recruitment','companybaseline','campaignid','companyid','owner','revision','campaignpoints','customcompanydraft']);
  const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  const clone=v=>JSON.parse(JSON.stringify(v));
  function text(v,max=60){if(typeof v!=='string'||!v.trim()||v.trim().length>max)throw Error('Nome o testo non valido.');return v.trim();}
  function clean(v,depth=0){
    if(depth>32)throw Error('Struttura armata troppo complessa.');
    if(v===null||typeof v==='boolean')return v;
    if(typeof v==='number'){if(!Number.isFinite(v))throw Error('Valore non valido.');return v;}
    if(typeof v==='string'){if(v.length>16000)throw Error('Testo troppo lungo.');return /(?:data:image\/|^blob:|^img:)/i.test(v)?'':v;}
    if(Array.isArray(v)){if(v.length>2000)throw Error('Archivio troppo grande.');return v.map(x=>clean(x,depth+1));}
    if(!record(v))throw Error('Dati armata non validi.');
    const out={};for(const [k,x] of Object.entries(v)){if(unsafe.has(k))throw Error('Proprietà non consentita.');if(privateKeys.has(k.toLowerCase())||transient.has(k.toLowerCase()))continue;out[k]=clean(x,depth+1);}return out;
  }
  function unitValid(u){return record(u)&&typeof u.name==='string'&&typeof u.model==='string'&&record(u.g)&&Object.values(u.g).every(a=>Array.isArray(a)&&a.every(x=>x===null||['string','number','boolean'].includes(typeof x)))&&(!u.mod||Array.isArray(u.mod)&&u.mod.length===9&&u.mod.every(Number.isFinite))&&(!u.mfw||Array.isArray(u.mfw)&&u.mfw.length===3&&u.mfw.every(Number.isFinite));}
  function snapshot(a){
    if(!record(a)||!record(a.data))throw Error('Armata non valida.');
    const name=text(a.name),d=a.data;
    if(typeof d.bc!=='string'||!d.bc.trim()||d.customCompanyDraft===true||d.adv||d.tm?.run||d.tm?.acc)throw Error('Compagnia non confermata o attività in corso.');
    if(!Array.isArray(d.h)||!Array.isArray(d.t)||d.h.length+d.t.length>200||![...d.h,...d.t].every(unitValid)||![...d.h,...d.t].some(u=>u.model.trim()))throw Error('Profili armata non validi.');
    if(!Number.isSafeInteger(d.infl)||d.infl<0||d.infl>100000||d.oro!=null&&(!Number.isSafeInteger(d.oro)||d.oro<0||d.oro>100000))throw Error('Risorse armata non valide.');
    const all=clean(d);const prior={battles:Array.isArray(all.campaignHistory)?all.campaignHistory:[],events:Array.isArray(all.campaignEvents)?all.campaignEvents:[]};
    delete all.campaignHistory;delete all.campaignEvents;
    const value={name,data:all,prior};
    if(new TextEncoder().encode(JSON.stringify(value)).length>MAX_BYTES)throw Error('Armata troppo grande per la candidata.');
    return value;
  }
  function realStarter(name,experienced=false){
    // Six model starting sample using the engine's Minas Tirith profiles.
    const models=['Warrior of Minas Tirith with Shield','Warrior of Minas Tirith with Spear & Shield','Warrior of Minas Tirith with Bow'];
    const gears=[['Heavy Armour','1H Weapon','Shield'],['Heavy Armour','1H Weapon','Spear','Shield'],['Heavy Armour','1H Weapon','Bow']];
    const make=(i,hero)=>{
      const g={bw:gears[i%3].slice(),aw:[],eq:[],inj:[],tk:[]};
      if(hero)Object.assign(g,{mn:[],sp:[],cu:[],spl:[],ha:[]});
      return {name:['Capitano','Sergente I','Sergente II','Esploratore','Guardiano','Sentinella'][i],model:models[i%3],rank:hero?(i===0?'Leader':'Sargente'):'',mod:Array(9).fill(0),g,xp:experienced?(hero?5:2):'',miss:false,...(hero?{mfw:[1,1,1],path:'Combat'}:{})};
    };
    return {name:text(name),data:{bc:'Minas_Tirith',infl:experienced?4:0,oro:experienced?2:4,wand:'',h:[0,1,2].map(i=>make(i,true)),t:[3,4,5].map(i=>make(i,false)),campaignHistory:[],campaignEvents:[]}};
  }
  function starter(name,faction,experienced=false){
    if(faction==='Minas_Tirith')return realStarter(name,experienced);
    const mk=(n,model,rank,xp)=>({name:n,model,rank,mod:Array(9).fill(0),g:{bw:['Equipaggiamento demo'],aw:[],eq:[],inj:[],tk:[]},xp:xp||'',miss:false});
    return {name:text(name),data:{bc:text(faction,60),infl:experienced?4:0,oro:experienced?2:0,wand:'',h:[{...mk('Capitano','Eroe demo','Leader',experienced?5:0),mfw:[0,0,0],path:''}],t:[mk('Esploratore','Guerriero demo','',experienced?2:0),mk('Guardiano','Guerriero demo','',0)],campaignHistory:[],campaignEvents:[]}};
  }
  function projection(c,level,full=false){
    const r=c.roster,d=r.data,units=[...d.h.filter(u=>u.model),...d.t.filter(u=>u.model)];
    const out={id:c.id,owner:c.owner,campaignId:c.campaignId,state:c.state,revision:c.revision,origin:c.origin,name:r.name,faction:d.bc,heroes:d.h.filter(u=>u.model).length,troops:d.t.filter(u=>u.model).length,campaignPoints:c.campaignPoints};
    if(full||level==='middle'||level==='full')out.units=units.map(u=>({name:u.name,model:u.model,rank:u.rank||'',miss:!!u.miss}));
    if(full||level==='full'){out.roster=clone(r);out.priorCounts={battles:c.prior.battles.length,events:c.prior.events.length};}
    if(full){out.journal=clone(c.journal);if(c.reason)out.reason=c.reason;}
    return out;
  }
  function changeName(company,name,base,operationId,now){
    if(typeof operationId!=='string'||!operationId||operationId.length>128||!Number.isSafeInteger(base)||base<1)throw Error('Bozza non valida.');
    if(company.journal.some(e=>e.operationId===operationId))return 'already-applied';
    if(company.revision!==base)return 'conflict';
    const old=company.roster.name;company.roster.name=text(name);company.revision++;company.journal.push({type:'rename',operationId,from:base,to:company.revision,old,name:company.roster.name,date:now});return 'applied';
  }
  const exportRoster=c=>({name:c.roster.name,data:{...clone(c.roster.data),campaignHistory:clone(c.prior.battles),campaignEvents:clone(c.prior.events)}});

  // A portable individual roster is deliberately not a campaign archive.
  // Earlier battles/events are kept apart from the destination's official history.
  const historyKeys=['battles','events'];
  function mergeHistory(current,previous){
    const out={};
    for(const k of historyKeys){
      if(!Array.isArray(current?.[k])||!Array.isArray(previous?.[k]))throw Error('Storico compagnia non valido.');
      const seen=new Map(),rows=[];
      for(const row of [...current[k],...previous[k]]){
        if(!record(row)||typeof row.id!=='string'||!row.id)throw Error('Voce storico non valida.');
        if(seen.has(row.id)){if(JSON.stringify(seen.get(row.id))!==JSON.stringify(row))throw Error('Storico duplicato incompatibile.');continue;}
        seen.set(row.id,row);rows.push(clone(row));
      }
      out[k]=rows;
    }
    return out;
  }
  function fullHistory(snap){
    return mergeHistory(snap.prior,snap.data.previousCampaignRecords??{battles:[],events:[]});
  }
  function portable(snap,dataVersion){
    const {previousCampaignRecords,...data}=clone(snap.data),prior=fullHistory(snap);
    return {app:'lotr-bc-roster',version:1,dataVersion,exportedAt:new Date().toISOString(),
      armies:[{name:snap.name,data:{...data,campaignHistory:prior.battles,campaignEvents:prior.events}}]};
  }
  function parsePortable(txt){
    if(typeof txt!=='string'||new TextEncoder().encode(txt).length>4*MAX_BYTES)throw Error('File compagnia troppo grande o non valido.');
    let parsed;try{parsed=JSON.parse(txt);}catch{throw Error('Formato JSON non valido.');}
    if(!record(parsed)||parsed.app!=='lotr-bc-roster'||parsed.version!==1||!Array.isArray(parsed.armies)||parsed.armies.length!==1)throw Error('Seleziona un JSON portabile contenente una sola compagnia, non un archivio campagna.');
    // Check unsafe keys even outside the roster (metadata is not adopted).
    clean(parsed);
    const raw=parsed.armies[0]?.data;
    if(!record(raw)||['campaignHistory','campaignEvents'].some(k=>raw[k]!=null&&!Array.isArray(raw[k])))throw Error('Storico compagnia non valido.');
    const snap=snapshot(parsed.armies[0]),prior=fullHistory(snap),{previousCampaignRecords,...data}=snap.data;
    const army={name:snap.name,data:{...data,campaignHistory:prior.battles,campaignEvents:prior.events}};
    snapshot(army);return army;
  }
  function transferData(snap){
    const {previousCampaignRecords,...data}=clone(snap.data),prior=fullHistory(snap);
    if(prior.battles.length||prior.events.length)data.previousCampaignRecords=prior;
    // Re-check the canonical payload limit after introducing the separate history.
    snapshot({name:snap.name,data});return data;
  }
  return {MAX_BYTES,clone,text,snapshot,starter,projection,changeName,exportRoster,portable,parsePortable,transferData,fullHistory};
});
