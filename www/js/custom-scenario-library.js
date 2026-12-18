/* Independent, validated local scenario archive. No army database writes. */
(function(){
 'use strict';
 const C=window.BCCustomScenarios,KEY='bc.online.custom.scenarios.v1',MAX=200;
 function createLibrary(storage){
  function read(){
   const raw=storage.getItem(KEY);if(raw===null)return [];
   const a=JSON.parse(raw);
   if(!Array.isArray(a)||a.length>MAX)throw Error('Archivio scenari non valido');
   const seen=new Set();return a.map(v=>{const s=C.normalize(v);if(seen.has(s.id))throw Error('ID duplicato nell’archivio');seen.add(s.id);return s});
  }
  function write(a){
   if(a.length>MAX)throw Error('Archivio pieno: massimo '+MAX+' scenari');
   if(window.__tutOpen)throw Error('Archivio non modificabile durante il tutorial');
   storage.setItem(KEY,JSON.stringify(a));return true;
  }
  function save(v,{replace=false}={}){
   const s=C.normalize(v),a=read(),i=a.findIndex(x=>x.id===s.id);
   if(i>=0&&!replace)throw Error('Scenario già presente');
   if(i>=0)a[i]=s;else a.push(s);write(a);return C.normalize(s);
  }
  function remove(id){const a=read(),next=a.filter(s=>s.id!==id);if(next.length===a.length)return false;return write(next)}
  function duplicate(id){
   const a=read(),s=a.find(x=>x.id===id);if(!s)throw Error('Scenario non trovato');
   let n=1,newId;do{newId='copy-'+Date.now().toString(36)+'-'+n++}while(a.some(x=>x.id===newId));
   s.id=newId;s.name=s.name.slice(0,110)+' (copia)';return save(s);
  }
  function exportAll(){return JSON.stringify({format:'bc-custom-scenario-library',version:1,scenarios:read()},null,2)}
  function importText(text){
   if(window.__tutOpen)throw Error('Archivio non modificabile durante il tutorial');
   if(typeof text!=='string'||text.length>20000000)throw Error('File non valido o troppo grande');
   const raw=JSON.parse(text);
   const source=raw?.format==='bc-custom-scenario-library'&&raw.version===1?raw.scenarios:[raw];
   if(!Array.isArray(source)||!source.length||source.length>MAX)throw Error('Archivio importato non valido o vuoto');
   const incoming=source.map(C.normalize),seen=new Set();
   for(const s of incoming){if(seen.has(s.id))throw Error('ID duplicati nel file');seen.add(s.id)}
   const a=read(),ids=new Set(a.map(s=>s.id));let added=0,copies=0,skipped=0;
   for(const s of incoming){
    if(ids.has(s.id)){
     const old=a.find(x=>x.id===s.id);
     if(JSON.stringify(old)===JSON.stringify(s)){skipped++;continue}
     const base='import-'+Date.now().toString(36);let i=1,id;
     do{id=base+'-'+i++}while(ids.has(id)||seen.has(id));
     s.id=id;s.name=s.name.slice(0,105)+' (importato)';copies++;
    }
    ids.add(s.id);a.push(s);added++;
   }
   if(added)write(a);
   return {added,copies,skipped};
  }
  return Object.freeze({list:read,get:id=>read().find(s=>s.id===id)||null,save,remove,duplicate,exportAll,importText});
 }
 window.BCScenarioLibraryFactory=createLibrary;
 window.BCScenarioLibrary=createLibrary({getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)});
})();
