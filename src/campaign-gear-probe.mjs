/* Temporary authenticated C2 live diagnostic. Only the candidate origin and
 * Firebase test project may enable it. Mutations target freshly created
 * synthetic campaigns; never read the personal roster or accept campaign IDs. */
import company from '../www/js/campaign-company.js';
export const GEAR_PROBE_ORIGIN='https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site';
const DB='https://lotr-bc-campaign-test-default-rtdb.europe-west1.firebasedatabase.app';
const WORKER='https://lotr-bc-campaign-validator-test.ghillini-marco.workers.dev/v1/equipment';
const ID=/^[a-f0-9]{32}$/,UID=/^[A-Za-z0-9_-]{1,128}$/;
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
class ProbeError extends Error{}
const assert=(condition,label)=>{if(!condition)throw new ProbeError(label);};
const spear={kind:'h',index:0,slot:'aw',position:0,expected:'',item:'Spear',currency:'oro'};
const backpack={...spear,slot:'eq',item:'Backpack',currency:'infl'};
const clone=company.clone;
export function gearProbeEnabled(config,origin){
 return origin===GEAR_PROBE_ORIGIN&&config?.projectId==='lotr-bc-campaign-test'&&config?.databaseURL===DB&&config?.authDomain==='lotr-bc-campaign-test.firebaseapp.com';
}
export async function runGearDiagnostic({cloud,uid,rest,send,identityValid,report=()=>{}}){
 let step='Avvio',checks=0;
 const need=()=>assert(identityValid(),'Identità non più valida.');
 const pass=(label)=>{checks++;report({label,checks});};
 const check=(v,label)=>{assert(v,label);pass(label);};
 const fixture=async name=>{
  need();const id=await cloud.create({name,founderPlayer:true,companyApproval:false,companies:'existing',limit:2},'Collaudo C2');
  assert(ID.test(id),'ID non valido');report({label:'Creata '+name,checks});
  const army=company.starter('Sentinelle C2','Minas_Tirith',true);
  await cloud.submitCompany(id,army,{name:army.name,faction:'Minas Tirith',rating:101,hasWanderer:false},'existing');
  return id;
 };
 const get=async path=>{need();const r=await rest(path);assert(r.status===200,'Lettura Firebase HTTP '+r.status);return r.value;};
 const root=id=>'campaignCloudV1/'+id;
 const read=async id=>({raw:await get(root(id)+'/rosters/'+uid),record:await get(root(id)+'/companies/'+uid)});
 const request=(id,revision,operation)=>{need();return send({campaignId:id,revision,operation});};
 try{
  need();assert(UID.test(uid),'Identità non valida');
  const suffix=new Date().toISOString().replace(/[:.]/g,'-');
  step='Creazione simulazioni';const a=await fixture('TEST C2 - '+suffix),b=await fixture('TEST C2 controllo - '+suffix);
  await cloud.changeStatus(a,'active');
  const old=await read(a),untouched=await read(b);
  check(a!==b&&old.record.revision===1&&untouched.record.revision===1&&old.raw===untouched.raw,'Due copie sintetiche indipendenti');
  const base=JSON.parse(old.raw);assert(base.data.oro===2&&base.data.infl===4&&old.record.summary.rating===101,'Fixture inattesa');
  const expected=clone(base);expected.data.h[0].g.aw[0]='Spear';expected.data.oro=1;
  const nextRecord={...old.record,revision:2,summary:{...old.record.summary,rating:102}};
  step='Rifiuto scrittura diretta';need();const denial=await rest(root(a),'PATCH',{['rosters/'+uid]:JSON.stringify(expected),['companies/'+uid]:nextRecord,['meta/gear/'+uid+'/2']:{'.sv':'timestamp'}});
  check([401,403].includes(denial.status),'Scrittura diretta del giocatore negata');
  const afterDenial=await read(a);check(afterDenial.raw===old.raw&&afterDenial.record.revision===1,'Nessuna variazione dopo il rifiuto');
  step='Acquisto reale Wargear';const first=await request(a,1,spear);
  check(first.status===200&&first.value?.changed===true&&first.value.revision===2&&first.value.rating===102&&first.value.payment?.currency==='oro'&&first.value.payment.cost===1,'Worker: acquisto reale, oro -1, rating 102');
  const saved=await read(a);check(equal(JSON.parse(saved.raw),expected)&&saved.record.revision===2&&saved.record.summary.rating===102,'Firebase: roster e rating persistiti, altri dati invariati');
  check(Number.isFinite(await get(root(a)+'/meta/gear/'+uid+'/2')),'Audit revisione 2 presente');
  step='Replay obsoleto';const stale=await request(a,1,spear);check(stale.status===409,'Replay della revisione obsoleta negato');
  step='Equipaggiamento proibito';const illegal=await request(a,2,{...backpack,item:'__BC_INVALID_TEST__'});check(illegal.status===422,'Equipaggiamento inesistente negato');
  step='Concorrenza';const pair=await Promise.all([request(a,2,backpack),request(a,2,backpack)]);
  check(equal(pair.map(r=>r.status).sort(),[200,409]),'Due richieste concorrenti: una sola accettata');
  const final=await read(a),success=pair.find(x=>x.status===200).value;
  expected.data.h[0].g.eq[0]='Backpack';expected.data.infl=3;
  check(equal(JSON.parse(final.raw),expected)&&success?.revision===3&&success.payment?.currency==='infl'&&success.payment.cost===1&&final.record.revision===3&&final.record.summary.rating===success.rating,'Secondo acquisto persistito: influenza -1 una sola volta');
  check(Number.isFinite(await get(root(a)+'/meta/gear/'+uid+'/3')),'Audit revisione 3 presente');
  step='Sospensione';await cloud.changeStatus(a,'suspended');
  const removal=await request(a,3,{...spear,expected:'Spear',item:'',currency:'none'});
  check(removal.status===409,'Campagna sospesa: modifica negata');
  const suspended=await read(a);check(suspended.raw===final.raw&&equal(suspended.record,final.record),'Nessuna variazione da sospesa');
  const untouchedAfter=await read(b);
  check(untouchedAfter.raw===untouched.raw&&equal(untouchedAfter.record,untouched.record),'Seconda campagna completamente invariata');
  step='Archiviazione delle sole campagne di prova';for(const id of [a,b]){need();await cloud.changeStatus(id,'concluded');await cloud.changeStatus(id,'archived');check(await get(root(id)+'/meta/status')==='archived','Campagna sintetica archiviata');}
  return {ok:true,checks};
 }catch(e){return {ok:false,checks,error:step+': '+(e instanceof ProbeError?e.message:'Operazione non verificata; controllare le campagne di prova.').slice(0,180)};}
}
export function makeLiveGearProbe({config,origin,cloud,auth,uid,identityValid,fetcher=fetch}){
 if(!gearProbeEnabled(config,origin))return null;
 let running=false;
 return async report=>{
  if(running||!identityValid())return {ok:false,checks:0,error:'Sessione non disponibile.'};
  running=true;
  try{
   const user=auth.currentUser;if(!user||user.uid!==uid)return {ok:false,checks:0,error:'Account cambiato.'};
   const token=await user.getIdToken();
   const transport=async(url,method,body,headers)=>{
    if(!identityValid())throw Error('Account cambiato.');
    try{
     const r=await fetcher(url,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(20000)});
     let value=null;if(r.status===200)try{value=await r.json();}catch{}
     return {status:r.status,value};
    }catch{throw new ProbeError('Risposta di rete non verificata: non ripetere automaticamente.');}
   };
   const rest=(path,method='GET',body)=>transport(DB+'/'+path.split('/').map(encodeURIComponent).join('/')+'.json?auth='+encodeURIComponent(token),method,body,method==='PATCH'?{'Content-Type':'application/json'}:{});
   const send=body=>transport(WORKER,'POST',body,{'Authorization':'Bearer '+token,'Content-Type':'application/json'});
   return await runGearDiagnostic({cloud,uid,rest,send,identityValid,report});
  }catch{return {ok:false,checks:0,error:'Sessione o risposta non verificata.'};}
  finally{running=false;}
 };
}
