// Step 24.1: pure domain foundation; not loaded by production application.
export const SCHEMA_VERSION = 1, PROTOCOL_VERSION = 1, MAX_PLAYERS = 20;
const transitions = Object.freeze({
  preparation:['active','concluded'], active:['suspended','concluded'],
  suspended:['active','concluded'], concluded:['archived'], archived:[]
});
export const isVersionCompatible = (s,p) => s===SCHEMA_VERSION && p===PROTOCOL_VERSION;
export function canTransition(from,to){return Object.hasOwn(transitions,from)&&transitions[from].includes(to);}
export function canAdmit({count,limit,verified,anonymous}){
  return verified===true&&anonymous===false&&Number.isInteger(count)&&count>=0&&Number.isInteger(limit)&&limit>=1&&limit<=MAX_PLAYERS&&count<limit;
}
const id = x => typeof x==='string' && /^[A-Za-z0-9_-]{1,128}$/.test(x);
export function createResult(){return {revision:0,scoreA:-1,scoreB:-1,ackA:false,ackB:false};}
export const isFinal = r => r.revision>0&&r.ackA===true&&r.ackB===true;
function validResult(r){
  return r&&Number.isSafeInteger(r.revision)&&r.revision>=0&&r.revision<=2147483647&&typeof r.ackA==='boolean'&&typeof r.ackB==='boolean'&&
    (r.revision===0?r.scoreA===-1&&r.scoreB===-1&&!r.ackA&&!r.ackB:[r.scoreA,r.scoreB].every(v=>Number.isSafeInteger(v)&&v>=0&&v<=999));
}
export function propose(r,expectedRevision,a,b){
  if(!validResult(r)||isFinal(r)||expectedRevision!==r.revision||r.revision===2147483647||![a,b].every(v=>Number.isSafeInteger(v)&&v>=0&&v<=999))throw Error('Invalid or stale proposal');
  return {revision:r.revision+1,scoreA:a,scoreB:b,ackA:false,ackB:false};
}
export function confirm(r,role,expectedRevision){
  if(!validResult(r)||r.revision===0||expectedRevision!==r.revision||!['A','B'].includes(role))throw Error('Invalid or stale confirmation');
  return {...r,['ack'+role]:true};
}
export function revisionDecision({base,current,operationId,appliedIds}){
  if(!id(operationId)||!Number.isSafeInteger(base)||base<0||!Number.isSafeInteger(current)||current<0||!Array.isArray(appliedIds))throw Error('Invalid revision context');
  if(appliedIds.includes(operationId))return 'already-applied';
  return base===current?'ready':'conflict';
}
export function cacheKey(uid,campaignId,companyId){
  if(![uid,campaignId,companyId].every(id))throw Error('Invalid cache scope');
  return 'campaign:v1:'+uid+':'+campaignId+':'+companyId;
}
