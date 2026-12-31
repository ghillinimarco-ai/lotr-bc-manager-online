/* N4C3A. Structural validation of the declared offline postbattle, after
 * reciprocal result confirmation. Offline dice/choices are player declarations,
 * not server-replayed events (same trust model as ordinary offline battles).
 * No arbitrary import is approved by this function. */
import {verifyNarrativeTransition} from './campaign-story-roster-transition.mjs';
import {portableCandidate} from './campaign-story-import.mjs';
import company from '../www/js/campaign-company.js';
const canonical=v=>JSON.stringify(v,(_k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
function validatePost({binding,side,base,post,result},source,diagnostic=null){
 try{
  if(binding.source!==source||!['good','evil'].includes(side)||base.data.bc!==post.bc||binding[side].faction!==post.bc)return false;
  const row=post.campaignHistory?.[0],other=side==='good'?'evil':'good';
  if(row?.score?.[0]!==result[side+'Points']||row.score[1]!==result[other+'Points']||post.campaignHistory.length!==1)return false;
  // Imported historic data cannot be silently edited or installed via a
  // postbattle. Current-match history is handled by the immutable repository.
  if(canonical(base.data.previousCampaignRecords??null)!==canonical(post.previousCampaignRecords??null))return false;
  const snap=company.snapshot({name:base.name,data:post});
  portableCandidate({app:'lotr-bc-roster',version:1,armies:[{name:snap.name,data:{...snap.data,campaignHistory:snap.prior.battles,campaignEvents:snap.prior.events}}]},{postbattle:true});
  return verifyNarrativeTransition({binding,side,base,post,result},diagnostic);
 }catch(e){if(typeof diagnostic==='function')diagnostic(e);return false}
}

export const validateNarrativeOfflinePost=(value,diagnostic=null)=>validatePost(value,'offline',diagnostic);
export const validateNarrativeOnlinePost=(value,diagnostic=null)=>validatePost(value,'online',diagnostic);
