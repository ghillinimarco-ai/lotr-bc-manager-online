/* Authenticated, candidate-only equipment transport. No credentials enter
 * the opaque card sandbox. Never retry a write with an unknown outcome. */
import company from '../www/js/campaign-company.js';
import {gearProbeEnabled} from './campaign-gear-probe.mjs';
const DB='https://lotr-bc-campaign-test-default-rtdb.europe-west1.firebasedatabase.app';
const ENDPOINT='https://lotr-bc-campaign-validator-test.ghillini-marco.workers.dev/v1/equipment';
const keys=['kind','index','slot','position','expected','item','currency'];
export const validGearOperation=o=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k))&&['h','t'].includes(o.kind)&&['aw','eq'].includes(o.slot)&&Number.isSafeInteger(o.index)&&o.index>=0&&o.index<200&&Number.isSafeInteger(o.position)&&o.position>=0&&o.position<(o.kind==='h'&&o.slot==='aw'?5:6)&&[o.expected,o.item].every(v=>typeof v==='string'&&v.length<=160)&&o.expected!==o.item&&['oro','infl','none'].includes(o.currency);
const uncertain=()=>Error('Salvataggio non verificato. Torna alla compagnia e riapri le schede prima di riprovare.');
export function makeGearClient({config,origin,auth,uid,identityValid,fetcher=fetch}){
 if(!gearProbeEnabled(config,origin))return null;
 let busy=false;
 return async (campaignId,revision,operation)=>{
  if(busy||!identityValid()||typeof uid!=='string'||! /^[A-Za-z0-9_-]{1,128}$/.test(uid)||! /^[a-f0-9]{32}$/.test(campaignId)||!Number.isSafeInteger(revision)||revision<1||revision>=2147483647||!validGearOperation(operation))throw Error('Modifica non disponibile.');
  busy=true;
  const requireIdentity=()=>{if(!identityValid()||auth.currentUser?.uid!==uid)throw uncertain();};
  try{
   requireIdentity();const token=await auth.currentUser.getIdToken();requireIdentity();
   const opts={cache:'no-store',credentials:'omit',redirect:'error'};
   const request=(url,options={})=>fetcher(url,{...opts,...options,signal:AbortSignal.timeout(20000)});
   const response=await request(ENDPOINT,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({campaignId,revision,operation})});
   if(response.status===422)throw Error('Operazione non consentita o risorse insufficienti. Riapri le schede per verificare.');
   if(response.status===409)throw Error('Compagnia aggiornata, sospesa o impegnata. Riapri le schede.');
   if(response.status===401||response.status===403)throw Error('Accesso non disponibile. Riapri le schede.');
   if(response.status!==200)throw uncertain();
   const receipt=await response.json();
   if(receipt?.changed!==true||receipt.revision!==revision+1||!Number.isSafeInteger(receipt.rating)||receipt.rating<0||receipt.rating>1000000||receipt.payment?.currency!==operation.currency||!Number.isSafeInteger(receipt.payment.cost)||receipt.payment.cost<0)throw uncertain();
   requireIdentity();
   const read=async path=>{const r=await request(DB+'/campaignCloudV1/'+campaignId+'/'+path+'.json?auth='+encodeURIComponent(token));if(r.status!==200)throw uncertain();return r.json();};
   const [record,raw,audit]=await Promise.all([read('companies/'+uid),read('rosters/'+uid),read('meta/gear/'+uid+'/'+receipt.revision)]);
   const after=await read('companies/'+uid);requireIdentity();
   if(record?.state!=='approved'||record.revision!==receipt.revision||after?.revision!==receipt.revision||record.summary?.rating!==receipt.rating||!Number.isFinite(audit)||typeof raw!=='string')throw uncertain();
   const roster=company.snapshot(JSON.parse(raw));
   if(roster.name!==record.summary.name||(roster.data[operation.kind]?.[operation.index]?.g?.[operation.slot]?.[operation.position]??'')!==operation.item)throw uncertain();
   return {copy:{temporary:true,sourceRevision:receipt.revision,roster:{name:roster.name,data:roster.data},prior:roster.prior},rating:receipt.rating,payment:receipt.payment};
  }catch(e){if(e instanceof Error&&['Operazione non consentita o risorse insufficienti. Riapri le schede per verificare.','Compagnia aggiornata, sospesa o impegnata. Riapri le schede.','Accesso non disponibile. Riapri le schede.'].includes(e.message))throw e;throw uncertain();}
  finally{busy=false;}
 };
}
