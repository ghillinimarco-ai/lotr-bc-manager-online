/* Step 24.2 — local-only reference adapter. Never accesses account or Firebase. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.BCCampaignDemo=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const KEY='bc:campaign-demo:v1', OWNER='demo-founder';
  const labels=Object.freeze({preparation:'In preparazione',active:'In corso',suspended:'Sospesa',concluded:'Conclusa',archived:'Archiviata'});
  const transitions={preparation:['active','concluded'],active:['suspended','concluded'],suspended:['active','concluded'],concluded:['archived'],archived:[]};
  const covers={journey:'Il viaggio',battle:'Il campo di battaglia',chronicle:'Le cronache'};
  const defaults={name:'',description:'',cover:'journey',mode:'free',limit:20,founderPlayer:false,entry:'approval',lateJoin:false,companyApproval:true,companies:'both',visibility:'summary',spectators:false,matching:'free',battlesPerTurn:1,scenario:'manual',dice:'free',ranking:'total',scoreMode:'3',points:[0,1,3],importPrevious:false,replacement:false,replacementPoints:'keep',avoidRepeat:false,bestN:3,narrative:''};
  const choice=(v,allowed)=>allowed.includes(v);
  function config(input){
    const c={...defaults,...input};
    const out={};
    for(const [k,v] of Object.entries(defaults)){
      if(typeof v==='boolean'&&typeof c[k]!=='boolean')throw Error('Opzione non valida: '+k);
      out[k]=c[k];
    }
    for(const [k,limit] of [['name',80],['description',500],['narrative',3000]]){
      if(typeof c[k]!=='string'||c[k].trim().length>limit)throw Error('Testo non valido: '+k);
      out[k]=c[k].trim();
    }
    if(!out.name)throw Error('Inserisci il nome della campagna.');
    const enums={cover:Object.keys(covers),mode:['free','turns'],entry:['direct','approval'],companies:['new','existing','both'],visibility:['summary','middle','full'],matching:['free','manual','random'],scenario:['manual','random','assigned'],dice:['free','virtual','supervised'],ranking:['total','average','best'],scoreMode:['3','5'],replacementPoints:['keep','reset']};
    for(const [k,vals] of Object.entries(enums))if(!choice(out[k],vals))throw Error('Opzione non valida: '+k);
    for(const [k,max] of [['limit',20],['battlesPerTurn',20],['bestN',20]])if(!Number.isInteger(out[k])||out[k]<1||out[k]>max)throw Error('Valore non valido: '+k);
    if(!Array.isArray(out.points)||out.points.length!==Number(out.scoreMode)||!out.points.every(n=>Number.isSafeInteger(n)&&n>=-100&&n<=100))throw Error('Punti campagna non validi.');
    out.points=[...out.points];
    return out;
  }
  // Fictional identities only; actor switching is not authentication.
  const profiles=[{id:OWNER,name:'Fondatore demo',verified:true},...Array.from({length:24},(_,i)=>({id:'demo-player-'+(i+1),name:'Giocatore demo '+(i+1),verified:true})),{id:'demo-guest',name:'Ospite demo',verified:false},{id:'demo-unverified',name:'Account non verificato',verified:false}];
  const profile=id=>profiles.find(p=>p.id===id);
  const playerCount=c=>c.members.filter(m=>m.state==='active'&&m.kind==='player').length;
  const activeMember=(c,id)=>c.members.find(m=>m.id===id&&m.state==='active');
  const admin=(c,id)=>!!activeMember(c,id)?.admin;
  const role=(c,id)=>c.owner===id?'Fondatore':admin(c,id)?'Amministratore':activeMember(c,id)?.kind==='observer'?'Osservatore':'Giocatore';
  const openForEntry=c=>c.status==='preparation'||(c.status==='active'&&c.settings.lateJoin);
  const mutable=c=>['preparation','active','suspended'].includes(c.status);
  const reasonText=s=>{if(typeof s!=='string'||!s.trim()||s.trim().length>240)throw Error('Inserisci una motivazione (massimo 240 caratteri).');return s.trim()};
  const nameOf=id=>profile(id)?.name||'Profilo demo';
  function adapter(storage,{actor=OWNER,uuid=()=>globalThis.crypto.randomUUID(),now=()=>new Date().toISOString(),makeCode=()=>globalThis.crypto.randomUUID().replace(/-/g,'').toUpperCase()}={}){
    const verified=()=>{if(!profile(actor)?.verified)throw Error('Serve un account personale verificato (simulato).')};
    function read(){const raw=storage.getItem(KEY);if(raw===null)return {version:1,campaigns:[]};let db;try{db=JSON.parse(raw)}catch{throw Error('Archivio demo non leggibile. Nessun dato è stato sovrascritto.')}if(db?.version!==1||!Array.isArray(db.campaigns))throw Error('Archivio demo incompatibile.');for(const c of db.campaigns){
      if(!c.members)c.members=[{id:c.owner,kind:c.settings.founderPlayer?'player':'organizer',admin:true,state:'active',date:c.createdAt}];
      c.invites??=[];c.requests??=[];
      for(const e of c.events){e.readBy??=e.read?[c.owner]:[];}
    }return db;}
    function write(db){storage.setItem(KEY,JSON.stringify(db));}
    function find(db,id){verified();const c=db.campaigns.find(x=>x.id===id&&activeMember(x,actor));if(!c)throw Error('Campagna non disponibile.');return c;}
    function guard(c){if(!admin(c,actor)||!mutable(c))throw Error('Operazione amministrativa non consentita.')}
    function event(c,text,targets){const date=now();c.updatedAt=date;c.events.push({text,date,read:false,readBy:[],targets});}
    function admins(c){return c.members.filter(m=>m.state==='active'&&m.admin).map(m=>m.id)}
    function notify(c,text,target){event(c,text,[...new Set([...admins(c),target])]);}
    function events(c){return c.events.filter(e=>!e.targets||e.targets.includes(actor)).map(e=>({...e,read:e.readBy.includes(actor)}))}
    function project(c){const isAdmin=admin(c,actor);return {...c,events:events(c),invites:isAdmin?c.invites:[],requests:isAdmin?c.requests:[],members:isAdmin?c.members:c.members.filter(m=>m.state==='active').map(({id,kind,admin,state,date})=>({id,kind,admin,state,date}))};}
    function eligibility(c,kind){if(!openForEntry(c))throw Error('Iscrizioni non disponibili in questo stato.');if(kind==='observer'&&!c.settings.spectators)throw Error('Osservatori non abilitati.');if(kind==='player'&&playerCount(c)>=c.settings.limit)throw Error('Limite dei giocatori raggiunto.');}
    function admit(c,id,kind){eligibility(c,kind);const old=c.members.find(m=>m.id===id);if(old&&['active','expelled'].includes(old.state))throw Error('Profilo già iscritto o escluso.');const m={id,kind,admin:false,state:'active',date:now()};if(old)Object.assign(old,m);else c.members.push(m);notify(c,nameOf(id)+' ammesso come '+(kind==='player'?'giocatore':'osservatore'),id);}
    function statusInvite(v){return v.state==='open'&&Date.parse(v.expires)<=Date.parse(now())?'expired':v.state}
    return {
      actor, list:()=>profile(actor)?.verified?read().campaigns.filter(c=>activeMember(c,actor)).map(project):[],
      get:id=>project(find(read(),id)),
      create(input){verified();const settings=config(input);const db=read();if(db.campaigns.length>=50)throw Error('Limite locale di 50 campagne demo.');const id=uuid(),date=now();const c={id,owner:actor,status:'preparation',settings,ruleVersion:1,createdAt:date,updatedAt:date,events:[{status:'preparation',date,read:false,readBy:[]}],members:[{id:actor,kind:settings.founderPlayer?'player':'organizer',admin:true,state:'active',date}],invites:[],requests:[]};db.campaigns.push(c);write(db);return project(c);},
      transition(id,to){const db=read(),c=find(db,id);if(!admin(c,actor)||!transitions[c.status]?.includes(to))throw Error('Cambio di stato non consentito.');c.status=to;c.updatedAt=now();c.events.push({status:to,date:c.updatedAt,read:false,readBy:[]});write(db);return project(c);},
      invite(id,kind,days=1){const db=read(),c=find(db,id);guard(c);if(!['player','observer'].includes(kind)||![1,7,30].includes(days))throw Error('Invito non valido.');eligibility(c,kind);if(c.invites.length>=100)throw Error('Limite demo inviti raggiunto.');const code='CP-'+makeCode();if(!/^CP-[A-F0-9]{32}$/.test(code)||db.campaigns.some(x=>x.invites.some(v=>v.code===code)))throw Error('Codice non valido o duplicato.');const v={code,kind,state:'open',createdAt:now(),expires:new Date(Date.parse(now())+days*86400000).toISOString(),by:actor};c.invites.push(v);event(c,'Invito creato',admins(c));write(db);return {...v};},
      revokeInvite(id,code){const db=read(),c=find(db,id);guard(c);const v=c.invites.find(v=>v.code===code);if(!v||statusInvite(v)!=='open')throw Error('Invito non revocabile.');v.state='revoked';event(c,'Invito revocato',admins(c));write(db);},
      join(code){verified();code=String(code).trim().toUpperCase();const db=read();const c=db.campaigns.find(x=>x.invites.some(v=>v.code===code));const v=c?.invites.find(v=>v.code===code);if(!v||statusInvite(v)!=='open')throw Error('Invito non valido, scaduto o già utilizzato.');if(c.members.some(m=>m.id===actor&&['active','expelled'].includes(m.state)))throw Error('Profilo già iscritto o escluso.');if(c.requests.some(r=>r.id===actor&&r.state==='pending'))throw Error('Richiesta già in attesa.');eligibility(c,v.kind);v.state='used';v.usedBy=actor;
        if(c.settings.entry==='approval'){c.requests.push({id:actor,kind:v.kind,state:'pending',date:now(),code:v.code});notify(c,nameOf(actor)+' ha richiesto l’iscrizione',actor);}
        else admit(c,actor,v.kind);
        write(db);return {id:c.id,state:c.settings.entry==='approval'?'pending':'active'};},
      myRequests:()=>profile(actor)?.verified?read().campaigns.flatMap(c=>c.requests.filter(r=>r.id===actor).map(r=>({name:c.settings.name,id:c.id,kind:r.kind,state:r.state,date:r.date,reason:r.reason}))):[],
      decide(id,uid,approve,reason=''){const db=read(),c=find(db,id);guard(c);const r=c.requests.find(r=>r.id===uid&&r.state==='pending');if(!r)throw Error('Richiesta non disponibile.');if(approve===true){admit(c,uid,r.kind);r.state='approved';}else if(approve===false){r.reason=reasonText(reason);r.state='rejected';notify(c,'Richiesta di '+nameOf(uid)+' rifiutata: '+r.reason,uid);}else throw Error('Decisione non valida.');write(db);},
      setAdmin(id,uid,on){const db=read(),c=find(db,id);guard(c);if(c.owner!==actor||uid===actor||typeof on!=='boolean')throw Error('Solo il fondatore può modificare gli amministratori.');const m=activeMember(c,uid);if(!m||m.kind!=='player'||m.admin===on)throw Error('Ruolo non modificabile.');m.admin=on;notify(c,nameOf(uid)+(on?' nominato amministratore':' non è più amministratore'),uid);write(db);},
      expel(id,uid,reason){const db=read(),c=find(db,id);guard(c);const m=activeMember(c,uid);if(!m||uid===c.owner||uid===actor||m.admin)throw Error('Partecipante non espellibile. Revoca prima il ruolo amministrativo.');m.reason=reasonText(reason);m.state='expelled';notify(c,nameOf(uid)+' espulso: '+m.reason,uid);write(db);},
      withdraw(id){const db=read(),c=find(db,id),m=activeMember(c,actor);if(c.owner===actor||!mutable(c))throw Error('Il fondatore deve trasferire la proprietà o concludere la campagna.');m.state='retired';m.admin=false;notify(c,nameOf(actor)+' si è ritirato',actor);write(db);},
      noticeList(){if(!profile(actor)?.verified)return [];return read().campaigns.flatMap(c=>events(c).filter(e=>activeMember(c,actor)||e.targets?.includes(actor)).map(e=>({...e,name:c.settings.name})))},
      markRead(){const db=read();for(const c of db.campaigns)for(const e of c.events)if((activeMember(c,actor)&&!e.targets)||e.targets?.includes(actor)){if(!e.readBy.includes(actor))e.readBy.push(actor);if(actor===c.owner)e.read=true;}write(db);},
      inviteState:statusInvite
    };
  }
  return {KEY,OWNER,labels,covers,defaults,config,adapter,transitions,profiles,nameOf,playerCount,admin,role,mutable};
});
