/* Default-deny interaction policy for guided tutorial steps. */
(function(){
 'use strict';
 function allowed(state,target){
  if(!state.open)return true;
  if(!target||!target.closest)return false;
  if(target.closest('.tut-out'))return false;
  if(target.closest('.tut-scene,.tut-ov,.tut-pop-scene'))return true;
  const st=state.step;
  if(!st)return false;
  // The faction picker closes its modal before dispatching a change on the hidden select.
  if(state.eventType==='change'&&state.factionPick&&target.closest('select[data-p="bc"]')&&(st.task==='faction'&&state.armed))return true;
  if(state.dialog){
   if(!state.dialog.contains(target))return false;
   if(st.task==='battleDice'&&state.eventType==='click'&&state.dialog.id==='advMdl'&&state.dialog.dataset?.tutorialDiceReady==='1'&&target.closest('[data-a="dice"]'))return true;
   if(st.task)return !!(st.dialogAllow&&target.closest(st.dialogAllow));
   return false;
  }
  if(st.mode!=='spot'||st.advance!=='action')return false;
  if(st.task)return !!(state.armed&&st.sel&&target.closest(st.sel));
  return false;
 }
 window.BCTutorialGuard=Object.freeze({allowed});
})();
