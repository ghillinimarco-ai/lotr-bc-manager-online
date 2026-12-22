/* Step 24.4 — local-only reference adapter. Never accesses account or Firebase. */
(function(root,factory){
  const api=factory(typeof module==='object'&&module.exports?require('./campaign-company.js'):root.BCCampaignCompany);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.BCCampaignDemo=api;
})(typeof globalThis==='object'?globalThis:this,function(C){
  'use strict';
  const KEY='bc:campaign-demo:v1', OWNER='demo-founder';
  const labels=Object.freeze({preparation:'In preparazione',active:'In corso',suspended:'Sospesa',concluded:'Conclusa',archived:'Archiviata'});
  const transitions={preparation:['active','concluded'],active:['suspended','concluded'],suspended:['active','concluded'],concluded:['archived'],archived:[]};
  const covers={journey:'Il viaggio',battle:'Il campo di battaglia',chronicle:'Le cronache'};
  const defaults={name:'',description:'',cover:'journey',mode:'free',limit:20,founderPlayer:false,entry:'direct',lateJoin:false,companyApproval:true,companies:'both',visibility:'summary',spectators:false,matching:'free',battlesPerTurn:1,scenario:'manual',dice:'free',ranking:'total',scoreMode:'3',points:[0,1,3],importPrevious:false,replacement:false,replacementPoints:'keep',avoidRepeat:false,bestN:3,narrative:''};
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
    out.entry='direct'; // invited profiles are admitted directly; legacy requests remain reviewable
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
  function adapter(storage,{actor=OWNER,uuid=()=>globalThis.crypto.randomUUID(),now=()=>new Date().toISOString(),makeCode=()=>globalThis.crypto.randomUUID().replace(/-/g,'').toUpperCase(),device='A',online=true}={}){
    const verified=()=>{if(!profile(actor)?.verified)throw Error('Serve un account personale verificato (simulato).')};
    function read(){const raw=storage.getItem(KEY);if(raw===null)return {version:1,campaigns:[],personal:[],drafts:[],cache:[]};let db;try{db=JSON.parse(raw)}catch{throw Error('Archivio demo non leggibile. Nessun dato è stato sovrascritto.')}if(db?.version!==1||!Array.isArray(db.campaigns))throw Error('Archivio demo incompatibile.');for(const c of db.campaigns){
      if(!c.members)c.members=[{id:c.owner,kind:c.settings.founderPlayer?'player':'organizer',admin:true,state:'active',date:c.createdAt}];
      c.invites??=[];c.requests??=[];c.companies??=[];
      for(const v of c.invites){v.maxUses??=1;v.redeemedBy??=v.usedBy?[v.usedBy]:[];} // old codes retain single-use semantics
      for(const e of c.events){e.readBy??=e.read?[c.owner]:[];}
    }db.personal??=[];db.drafts??=[];db.cache??=[];return db;}
    function write(db){storage.setItem(KEY,JSON.stringify(db));}
    function find(db,id){verified();const c=db.campaigns.find(x=>x.id===id&&activeMember(x,actor));if(!c)throw Error('Campagna non disponibile.');return c;}
    function guard(c){if(!admin(c,actor)||!mutable(c))throw Error('Operazione amministrativa non consentita.')}
    function event(c,text,targets){const date=now();c.updatedAt=date;c.events.push({text,date,read:false,readBy:[],targets});}
    function admins(c){return c.members.filter(m=>m.state==='active'&&m.admin).map(m=>m.id)}
    function notify(c,text,target){event(c,text,[...new Set([...admins(c),target])]);}
    function events(c){return c.events.filter(e=>!e.targets||e.targets.includes(actor)).map(e=>({...e,read:e.readBy.includes(actor)}))}
    function project(c){const isAdmin=admin(c,actor);return {...c,companies:[],events:events(c),invites:isAdmin?c.invites:[],requests:isAdmin?c.requests:[],members:isAdmin?c.members:c.members.filter(m=>m.state==='active').map(({id,kind,admin,state,date})=>({id,kind,admin,state,date}))};}
    function eligibility(c,kind){if(!openForEntry(c))throw Error('Iscrizioni non disponibili in questo stato.');if(kind==='observer'&&!c.settings.spectators)throw Error('Osservatori non abilitati.');if(kind==='player'&&playerCount(c)>=c.settings.limit)throw Error('Limite dei giocatori raggiunto.');}
    function admit(c,id,kind){eligibility(c,kind);const old=c.members.find(m=>m.id===id);if(old&&['active','expelled'].includes(old.state))throw Error('Profilo già iscritto o escluso.');const m={id,kind,admin:false,state:'active',date:now()};if(old)Object.assign(old,m);else c.members.push(m);notify(c,nameOf(id)+' ammesso come '+(kind==='player'?'giocatore':'osservatore'),id);}
    function statusInvite(v){if(v.state!=='open')return v.state;if(Date.parse(v.expires)<=Date.parse(now()))return 'expired';if((v.redeemedBy?.length??0)>=(v.maxUses??1))return 'used';return 'open';}
    function net(){verified();if(!online)throw Error('Operazione disponibile quando torni online.');}
    function player(c){if(activeMember(c,actor)?.kind!=='player')throw Error('Solo un giocatore attivo può iscrivere una compagnia.');}
    function rosterEditable(c){if(!['preparation','active'].includes(c.status))throw Error('Compagnia in sola consultazione.');}
    function current(c,uid=actor){return c.companies.find(x=>x.owner===uid&&['pending','approved'].includes(x.state));}
    function owned(c,id){player(c);const x=c.companies.find(x=>x.id===id&&x.owner===actor&&x.state==='approved');if(!x)throw Error('Compagnia non disponibile o non approvata.');return x;}
    function ensurePersonal(db){if(!db.personal.some(x=>x.owner===actor)){db.personal.push({id:'starter-'+actor,owner:actor,kind:'new',roster:C.starter('Sentinelle del Nord','Compagnia demo',false)},{id:'veteran-'+actor,owner:actor,kind:'existing',roster:C.starter('Custodi della Valle','Compagnia demo',true)});}return db.personal.filter(x=>x.owner===actor);}
    function scope(c,id){return actor+':'+c+':'+id+':'+device;}
    function cache(db,c,x){const key=scope(c.id,x.id);const v={key,campaignId:c.id,id:x.id,view:C.projection(x,c.settings.visibility,true),exported:C.exportRoster(x)};db.cache=db.cache.filter(y=>y.key!==key);db.cache.push(v);}
    function source(db,c,kind,sourceId,name,faction){
      if(kind==='new'){if(c.settings.companies==='existing')throw Error('Sono ammesse solo compagnie già avviate.');return C.snapshot(C.starter(name,faction));}
      if(kind==='personal'){const a=ensurePersonal(db).find(x=>x.id===sourceId);if(!a)throw Error('Armata personale non disponibile.');if(c.settings.companies!=='both'&&c.settings.companies!==a.kind)throw Error('Armata non ammessa dal regolamento.');return C.snapshot(a.roster);}
      if(c.settings.companies==='new')throw Error('Sono ammesse solo compagnie nuove.');
      if(kind==='previous'){if(!c.settings.importPrevious)throw Error('Importazione da campagne precedenti non consentita.');const old=db.campaigns.find(y=>y.id!==c.id&&['concluded','archived'].includes(y.status)&&activeMember(y,actor)&&y.companies.some(x=>x.owner===actor&&x.id===sourceId&&x.state==='approved'));if(!old)throw Error('Compagnia precedente non disponibile.');const x=old.companies.find(x=>x.id===sourceId);return C.snapshot(C.exportRoster(x));}
      throw Error('Origine non valida.');
    }
    return {
      actor, list:()=>profile(actor)?.verified?read().campaigns.filter(c=>activeMember(c,actor)).map(project):[],
      get:id=>project(find(read(),id)),
      create(input){verified();const settings=config(input);const db=read();if(db.campaigns.length>=50)throw Error('Limite locale di 50 campagne demo.');const id=uuid(),date=now();const c={id,owner:actor,status:'preparation',settings,ruleVersion:1,createdAt:date,updatedAt:date,events:[{status:'preparation',date,read:false,readBy:[]}],members:[{id:actor,kind:settings.founderPlayer?'player':'organizer',admin:true,state:'active',date}],invites:[],requests:[],companies:[]};db.campaigns.push(c);write(db);return project(c);},
      transition(id,to){const db=read(),c=find(db,id);if(!admin(c,actor)||!transitions[c.status]?.includes(to))throw Error('Cambio di stato non consentito.');c.status=to;c.updatedAt=now();c.events.push({status:to,date:c.updatedAt,read:false,readBy:[]});write(db);return project(c);},
      invite(id,kind,days=1,maxUses=20){net();const db=read(),c=find(db,id);guard(c);if(!['player','observer'].includes(kind)||![1,7,30].includes(days)||!Number.isInteger(maxUses)||maxUses<1||maxUses>20)throw Error('Invito non valido.');eligibility(c,kind);if(c.invites.length>=100)throw Error('Limite demo inviti raggiunto.');const code='CP-'+makeCode();if(!/^CP-[A-F0-9]{32}$/.test(code)||db.campaigns.some(x=>x.invites.some(v=>v.code===code)))throw Error('Codice non valido o duplicato.');const v={code,kind,state:'open',maxUses,redeemedBy:[],createdAt:now(),expires:new Date(Date.parse(now())+days*86400000).toISOString(),by:actor};c.invites.push(v);event(c,'Invito creato',admins(c));write(db);return {...v};},
      revokeInvite(id,code){net();const db=read(),c=find(db,id);guard(c);const v=c.invites.find(v=>v.code===code);if(!v||statusInvite(v)!=='open')throw Error('Invito non revocabile.');v.state='revoked';event(c,'Invito revocato',admins(c));write(db);},
      join(code){net();code=String(code).trim().toUpperCase();const db=read();const c=db.campaigns.find(x=>x.invites.some(v=>v.code===code));const v=c?.invites.find(v=>v.code===code);if(!v||statusInvite(v)!=='open')throw Error('Invito non valido, scaduto, revocato o esaurito.');if(c.members.some(m=>m.id===actor&&['active','expelled'].includes(m.state)))throw Error('Profilo già iscritto o escluso.');if(v.redeemedBy.includes(actor))throw Error('Hai già utilizzato questo invito.');const pending=c.requests.find(r=>r.id===actor&&r.state==='pending');if(pending&&pending.kind!==v.kind)throw Error('Esiste una richiesta precedente per un ruolo diverso.');eligibility(c,v.kind);admit(c,actor,v.kind);v.redeemedBy.push(actor);if(v.redeemedBy.length>=v.maxUses)v.state='used';if(pending){pending.state='approved';pending.resolvedBy='invite';}write(db);return {id:c.id,state:'active'};},
      myRequests:()=>profile(actor)?.verified?read().campaigns.flatMap(c=>c.requests.filter(r=>r.id===actor).map(r=>({name:c.settings.name,id:c.id,kind:r.kind,state:r.state,date:r.date,reason:r.reason}))):[],
      decide(id,uid,approve,reason=''){net();const db=read(),c=find(db,id);guard(c);const r=c.requests.find(r=>r.id===uid&&r.state==='pending');if(!r)throw Error('Richiesta non disponibile.');if(approve===true){admit(c,uid,r.kind);r.state='approved';}else if(approve===false){r.reason=reasonText(reason);r.state='rejected';notify(c,'Richiesta di '+nameOf(uid)+' rifiutata: '+r.reason,uid);}else throw Error('Decisione non valida.');write(db);},
      setAdmin(id,uid,on){const db=read(),c=find(db,id);guard(c);if(c.owner!==actor||uid===actor||typeof on!=='boolean')throw Error('Solo il fondatore può modificare gli amministratori.');const m=activeMember(c,uid);if(!m||m.kind!=='player'||m.admin===on)throw Error('Ruolo non modificabile.');m.admin=on;notify(c,nameOf(uid)+(on?' nominato amministratore':' non è più amministratore'),uid);write(db);},
      expel(id,uid,reason){const db=read(),c=find(db,id);guard(c);const m=activeMember(c,uid);if(!m||uid===c.owner||uid===actor||m.admin)throw Error('Partecipante non espellibile. Revoca prima il ruolo amministrativo.');m.reason=reasonText(reason);m.state='expelled';notify(c,nameOf(uid)+' espulso: '+m.reason,uid);write(db);},
      withdraw(id){const db=read(),c=find(db,id),m=activeMember(c,actor);if(c.owner===actor||!mutable(c))throw Error('Il fondatore deve trasferire la proprietà o concludere la campagna.');m.state='retired';m.admin=false;notify(c,nameOf(actor)+' si è ritirato',actor);write(db);},
      noticeList(){if(!profile(actor)?.verified)return [];return read().campaigns.flatMap(c=>events(c).filter(e=>activeMember(c,actor)||e.targets?.includes(actor)).map(e=>({...e,name:c.settings.name})))},
      markRead(){const db=read();for(const c of db.campaigns)for(const e of c.events)if((activeMember(c,actor)&&!e.targets)||e.targets?.includes(actor)){if(!e.readBy.includes(actor))e.readBy.push(actor);if(actor===c.owner)e.read=true;}write(db);},
      personalList(){verified();const db=read(),before=db.personal.length,list=ensurePersonal(db);if(db.personal.length!==before)write(db);return C.clone(list);},
      importPersonal(raw){verified();if(typeof raw!=='string'||raw.length>C.MAX_BYTES)throw Error('File non valido o troppo grande.');let parsed;try{parsed=JSON.parse(raw)}catch{throw Error('JSON non valido.');}if(parsed?.app!=='lotr-bc-roster'||parsed.version!==1||!Array.isArray(parsed.armies)||parsed.armies.length!==1)throw Error('Esporta una sola armata in formato JSON.');const snap=C.snapshot(parsed.armies[0]),db=read();ensurePersonal(db);const a={id:uuid(),owner:actor,kind:'existing',roster:{name:snap.name,data:{...snap.data,campaignHistory:snap.prior.battles,campaignEvents:snap.prior.events}}};db.personal.push(a);write(db);return C.clone(a);},
      personalRename(id,name){verified();const db=read(),x=ensurePersonal(db).find(x=>x.id===id);if(!x)throw Error('Armata personale non disponibile.');x.roster.name=C.text(name);write(db);},
      previousList(id){const db=read(),c=find(db,id);if(!c.settings.importPrevious)return [];return db.campaigns.filter(y=>y.id!==c.id&&['concluded','archived'].includes(y.status)&&activeMember(y,actor)).flatMap(y=>y.companies.filter(x=>x.owner===actor&&x.state==='approved').map(x=>({id:x.id,name:x.roster.name,campaign:y.settings.name})));},
      companyList(id){const db=read(),c=find(db,id);if(!online)return db.cache.filter(x=>x.key===scope(id,x.id)&&x.campaignId===id).map(x=>C.clone(x.view));return c.companies.filter(x=>x.state==='approved'&&activeMember(c,x.owner)||x.owner===actor||admin(c,actor)).map(x=>C.projection(x,c.settings.visibility,x.owner===actor||admin(c,actor)&&x.state==='pending'));},
      enrollCompany(id,{kind,sourceId,name,faction}){
        net();const db=read(),c=find(db,id);player(c);rosterEditable(c);if(current(c))throw Error('Hai già una compagnia iscritta o in approvazione.');
        const snap=source(db,c,kind,sourceId,name,faction),x={id:uuid(),owner:actor,campaignId:id,state:c.settings.companyApproval?'pending':'approved',origin:kind,roster:{name:snap.name,data:snap.data},prior:snap.prior,revision:1,campaignPoints:0,journal:[{type:'enroll',date:now()}]};c.companies.push(x);notify(c,'Compagnia iscritta: '+snap.name,actor);write(db);return C.projection(x,c.settings.visibility,true);
      },
      decideCompany(id,companyId,approve,reason=''){net();const db=read(),c=find(db,id);guard(c);rosterEditable(c);const x=c.companies.find(x=>x.id===companyId&&x.state==='pending'&&activeMember(c,x.owner)?.kind==='player');if(!x||x.owner===actor)throw Error('Serve un altro amministratore per approvare la propria compagnia.');if(typeof approve!=='boolean')throw Error('Decisione non valida.');if(!approve)x.reason=reasonText(reason);x.state=approve?'approved':'rejected';x.journal.push({type:x.state,by:actor,date:now(),...(approve?{}:{reason:x.reason})});notify(c,approve?'Compagnia approvata':'Compagnia rifiutata: '+x.reason,x.owner);write(db);},
      companyView(id,companyId){const db=read(),c=find(db,id);if(!online){const cached=db.cache.find(y=>y.key===scope(id,companyId));if(!cached)throw Error('Nessuna copia scaricata su questo dispositivo.');return C.clone(cached.view);}const x=c.companies.find(x=>x.id===companyId);if(!x||x.owner!==actor&&(!activeMember(c,x.owner)||x.state!=='approved')&&!admin(c,actor))throw Error('Compagnia non disponibile.');if(x.owner===actor&&x.state==='approved'){cache(db,c,x);write(db);}return C.projection(x,c.settings.visibility,x.owner===actor||admin(c,actor)&&x.state==='pending');},
      saveDraft(id,companyId,name,base){const db=read(),c=find(db,id);rosterEditable(c);const x=owned(c,companyId);const cached=db.cache.find(y=>y.key===scope(id,companyId));if(!cached||base!==cached.view.revision)throw Error('Scarica prima la revisione della compagnia.');const key=scope(id,companyId),draft={key,id:companyId,campaignId:id,base,name:C.text(name),operationId:uuid()};db.drafts=db.drafts.filter(y=>y.key!==key);db.drafts.push(draft);write(db);return C.clone(draft);},
      getDraft(id,companyId){const db=read(),c=find(db,id);owned(c,companyId);return C.clone(db.drafts.find(y=>y.key===scope(id,companyId))||null);},
      syncDraft(id,companyId){net();const db=read(),c=find(db,id);rosterEditable(c);const x=owned(c,companyId),key=scope(id,companyId),draft=db.drafts.find(y=>y.key===key);if(!draft)throw Error('Nessuna bozza.');const result=C.changeName(x,draft.name,draft.base,draft.operationId,now());if(result==='conflict')return result;db.drafts=db.drafts.filter(y=>y.key!==key);cache(db,c,x);write(db);return result;},
      discardDraft(id,companyId){const db=read(),c=find(db,id);owned(c,companyId);db.drafts=db.drafts.filter(y=>y.key!==scope(id,companyId));write(db);},
      exportCompany(id,companyId){const db=read(),c=find(db,id);const x=owned(c,companyId);ensurePersonal(db);const cached=!online&&db.cache.find(y=>y.key===scope(id,companyId));if(!online&&!cached)throw Error('Scarica prima la compagnia.');const a={id:uuid(),owner:actor,kind:'existing',roster:online?C.exportRoster(x):C.clone(cached.exported)};db.personal.push(a);write(db);return C.clone(a);},
      friendly(id,companyId){const db=read(),c=find(db,id);rosterEditable(c);const x=owned(c,companyId),cached=!online&&db.cache.find(y=>y.key===scope(id,companyId));if(!online&&!cached)throw Error('Scarica prima la compagnia.');return {temporary:true,roster:C.clone(online?x.roster:cached.view.roster),sourceRevision:online?x.revision:cached.view.revision};},
      artwork(id,companyId,value){const db=read(),c=find(db,id);owned(c,companyId);const key='bc:campaign-art:v1:'+scope(id,companyId);if(value===undefined)return storage.getItem(key)||'';if(value===''){storage.removeItem(key);return '';}if(typeof value!=='string'||value.length>280000||!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value))throw Error('Scegli una foto PNG, JPEG o WebP fino a circa 200 KB.');storage.setItem(key,value);return value;},
      inviteState:statusInvite
    };
  }
  return {KEY,OWNER,labels,covers,defaults,config,adapter,transitions,profiles,nameOf,playerCount,admin,role,mutable};
});
