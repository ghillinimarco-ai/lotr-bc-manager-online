/* N4C3A. Structural validation of the declared offline postbattle, after
 * reciprocal result confirmation. Offline dice/choices are player declarations,
 * not server-replayed events (same trust model as ordinary offline battles).
 * No arbitrary import is approved by this function. */
import {verifyNarrativeTransition} from './campaign-story-roster-transition.mjs';
import {verifyNarrativeBattleRoster} from './campaign-story-battle.mjs';
import {narrativeSummary} from './campaign-story-rating.mjs';
import {portableCandidate} from './campaign-story-import.mjs';
import company from '../www/js/campaign-company.js';
const canonical=v=>JSON.stringify(v,(_k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
function validatePost({binding,side,base,post,result,ratingAllowance},source,diagnostic=null){
 try{
  if(binding.source!==source||!['good','evil'].includes(side)||base.data.bc!==post.bc||binding[side].faction!==post.bc)return false;
  const row=post.campaignHistory?.[0],other=side==='good'?'evil':'good';
  if(row?.score?.[0]!==result[side+'Points']||row.score[1]!==result[other+'Points']||post.campaignHistory.length!==1)return false;
  // Imported historic data cannot be silently edited or installed via a
  // postbattle. Current-match history is handled by the immutable repository.
  if(canonical(base.data.previousCampaignRecords??null)!==canonical(post.previousCampaignRecords??null))return false;
  const snap=company.snapshot({name:base.name,data:post});
  portableCandidate({app:'lotr-bc-roster',version:1,armies:[{name:snap.name,data:{...snap.data,campaignHistory:snap.prior.battles,campaignEvents:snap.prior.events}}]},{postbattle:true});
  return verifyNarrativeTransition({binding,side,base,post,result,ratingAllowance},diagnostic);
 }catch(e){if(typeof diagnostic==='function')diagnostic(e);return false}
}

export const validateNarrativeOfflinePost=(value,diagnostic=null)=>validatePost(value,'offline',diagnostic);
export const validateNarrativeOnlinePost=(value,diagnostic=null)=>validatePost(value,'online',diagnostic);

// Called only by the authenticated Worker with immutable snapshots and private
// finalized room evidence. Offline choices remain declarations, not replayed dice;
// their upper bound is derived from frozen ratings (legacy single-bonus floor).
export async function validateTrustedNarrativePost(value,{db,room}){
 try{
  const {binding,side,base}=value;
  let ratingAllowance;
  if(binding.source==='online')ratingAllowance=await room.ratingAllowance(binding,side);
  else{
   const other=side==='good'?'evil':'good',opponent=await verifyNarrativeBattleRoster(binding,other,(await db.get(binding[other].snapshotId)).raw);
   const gap=Math.max(0,narrativeSummary(opponent).rating-narrativeSummary(base).rating);
   ratingAllowance={infl:Math.max(1,Math.floor(gap/15)),xp:Math.floor(gap/30),exact:false};
  }
  return validatePost({...value,ratingAllowance},binding.source);
 }catch(_){return false}
}
