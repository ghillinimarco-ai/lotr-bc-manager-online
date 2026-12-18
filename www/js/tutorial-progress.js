/* Tutorial progress is independent of the army database. Only completed lessons are stored. */
(function(){
 'use strict';
 const KEY='bc.online.tutorial.progress.v1';
 function createProgress(storage,chapters){
  const valid=new Map(chapters.map(c=>[c.id,c]));
  function read(){
   const out=Object.create(null);
   try{
    const raw=JSON.parse(storage.getItem(KEY)||'{}');
    if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;
    for(const [id,v] of Object.entries(raw)){
     if(valid.has(id)&&v&&Number.isSafeInteger(v.version)&&v.version>0&&typeof v.completedAt==='string'&&Number.isFinite(Date.parse(v.completedAt)))out[id]={version:v.version,completedAt:v.completedAt};
    }
   }catch(e){}
   return out;
  }
  function status(id){
   const c=valid.get(id);if(!c)return 'unknown';
   const v=read()[id];return !v?'new':v.version===c.version?'completed':'updated';
  }
  function complete(id){
   const c=valid.get(id);if(!c||!c.ready)return false;
   try{const data=read();data[id]={version:c.version,completedAt:new Date().toISOString()};storage.setItem(KEY,JSON.stringify(data));return true}catch(e){return false}
  }
  function summary(){
   const data=read(),completed=chapters.filter(c=>data[c.id]?.version===c.version).length,updated=chapters.filter(c=>data[c.id]&&data[c.id].version!==c.version).length;
   return {completed,updated,total:chapters.length};
  }
  return Object.freeze({status,complete,summary});
 }
 window.BCTutorialProgressFactory=createProgress;
 window.BCTutorialProgress=createProgress({getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)},BCTutorialChapters);
})();
