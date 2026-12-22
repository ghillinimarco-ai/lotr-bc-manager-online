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
  function adapter(storage,{actor=OWNER,uuid=()=>globalThis.crypto.randomUUID(),now=()=>new Date().toISOString()}={}){
    function read(){const raw=storage.getItem(KEY);if(raw===null)return {version:1,campaigns:[]};let db;try{db=JSON.parse(raw)}catch{throw Error('Archivio demo non leggibile. Nessun dato è stato sovrascritto.')}if(db?.version!==1||!Array.isArray(db.campaigns))throw Error('Archivio demo incompatibile.');return db;}
    function write(db){storage.setItem(KEY,JSON.stringify(db));}
    function find(db,id){const c=db.campaigns.find(x=>x.id===id&&x.owner===actor);if(!c)throw Error('Campagna non disponibile.');return c;}
    return {
      list:()=>read().campaigns.filter(c=>c.owner===actor),
      get:id=>find(read(),id),
      create(input){if(actor!==OWNER)throw Error('Profilo demo non autorizzato.');const settings=config(input);const db=read();if(db.campaigns.length>=50)throw Error('Limite locale di 50 campagne demo.');const id=uuid(),date=now();const c={id,owner:actor,status:'preparation',settings,ruleVersion:1,createdAt:date,updatedAt:date,events:[{status:'preparation',date,read:false}]};db.campaigns.push(c);write(db);return c;},
      transition(id,to){const db=read(),c=find(db,id);if(!transitions[c.status]?.includes(to))throw Error('Cambio di stato non consentito.');c.status=to;c.updatedAt=now();c.events.push({status:to,date:c.updatedAt,read:false});write(db);return c;},
      markRead(){const db=read();for(const c of db.campaigns.filter(x=>x.owner===actor))for(const e of c.events)e.read=true;write(db);}
    };
  }
  return {KEY,OWNER,labels,covers,defaults,config,adapter,transitions};
});
