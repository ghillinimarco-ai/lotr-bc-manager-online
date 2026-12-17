/* Tutorial sandbox: never persist the demonstration database. */
(function(){
 'use strict';
 const clone=value=>JSON.parse(JSON.stringify(value));
 // Dialogs contain live event closures, not serializable state. Rewind to their opening task.
 const dependentTasks=new Set(['mvp','scoreSelect','scoreApply','histNext','histFilter']);
 function isCheckpoint(step){return !!step&&!step.dialogStep&&!step.dialogExplanation&&!dependentTasks.has(step.task)}
 function createCheckpoints(){
  const entries=new Map();
  return Object.freeze({
   remember(index,value){entries.set(index,clone(value))},
   previous(index){const keys=[...entries.keys()].filter(k=>k<index);if(!keys.length)return null;const at=Math.max(...keys);return {index:at,value:clone(entries.get(at))}},
   truncate(index){for(const k of entries.keys())if(k>index)entries.delete(k)},
   reset(){entries.clear()}
  });
 }
 function createSandbox(adapter){
  let original=null;
  return Object.freeze({
   get active(){return original!==null},
   enter(data){
    if(original!==null)return false;
    if(!adapter.save())return false;
    const demo=adapter.make(data);
    original=adapter.capture();
    try{adapter.install(demo);return true}catch(e){const old=original;adapter.restore(old);original=null;throw e}
   },
   checkpoint(){if(original===null||!adapter.checkpoint)return null;return clone(adapter.checkpoint())},
   rewind(state){if(original===null||!adapter.rewind||!state)return false;adapter.rewind(clone(state));return true},
   exit(){
    if(original===null)return false;
    const old=original;adapter.restore(old);original=null;return true;
   }
  });
 }
 window.BCTutorialCheckpointFactory=createCheckpoints;
 window.BCTutorialIsCheckpoint=isCheckpoint;
 window.BCTutorialSandboxFactory=createSandbox;
 window.BCTutorialSandbox=createSandbox({
  save:()=>save(),
  make:data=>{const id='tutorial-'+uid();return {cur:id,list:[{id,name:'Armata dimostrativa',data:data?JSON.parse(JSON.stringify(data)):fresh()}]}},
  capture:()=>({DB,S,tab,pend,mo,mc,mb,op:{...OP},bx:Array.from(BX)}),
  install:demo=>{DB=demo;S=army().data;tab='sum';pend='';mo=false;mc=false;mb=false;Object.keys(OP).forEach(k=>delete OP[k]);BX.clear()},
  checkpoint:()=>{const data=clone(S);if(data.tm?.run){data.tm.acc=tmNow();data.tm.t0=0}return {data,armyName:army().name,tab,op:{...OP},bx:Array.from(BX)}},
  rewind:state=>{if(state.data.tm?.run)state.data.tm.t0=Date.now();if(typeof state.armyName==='string')army().name=state.armyName;army().data=S=state.data;tab=state.tab;pend='';mo=false;mc=false;mb=false;Object.keys(OP).forEach(k=>delete OP[k]);Object.assign(OP,state.op);BX.clear();state.bx.forEach(k=>BX.add(k))},
  restore:old=>{DB=old.DB;S=old.S;tab=old.tab;pend=old.pend;mo=old.mo;mc=old.mc;mb=old.mb;Object.keys(OP).forEach(k=>delete OP[k]);Object.assign(OP,old.op);BX.clear();old.bx.forEach(k=>BX.add(k))}
 });
})();
