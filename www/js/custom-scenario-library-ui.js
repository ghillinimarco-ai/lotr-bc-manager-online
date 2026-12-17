/* Local scenario archive, editor navigation and explicit deletion confirmation. */
(function(){
 'use strict';
 function open({draft,onBack,onPlay}={}){
  if(window.__tutOpen||document.getElementById('bcScenarioLibrary'))return;
  const L=window.BCScenarioLibrary,C=window.BCCustomScenarios;
  const root=document.createElement('div');root.className='mdl';root.id='bcScenarioLibrary';
  const box=document.createElement('section');box.className='mb bc-scenario-library';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','bcScenarioLibraryTitle');root.append(box);
  function node(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e}
  function btn(label,fn,primary=false){const b=node('button',label,'btn'+(primary?' pri':''));b.type='button';b.addEventListener('click',fn);return b}
  const title=node('h3','I miei scenari');title.id='bcScenarioLibraryTitle';box.append(title,node('p','Archivio locale, indipendente dalle armate.','mu'));
  const actions=node('div',undefined,'bc-se-row');box.append(actions);
  const status=node('p','', 'bc-se-status');status.setAttribute('role','status');
  const list=node('div',undefined,'bc-sl-list');box.append(list,status);
  function reopen(next){open({draft:next||draft,onBack,onPlay})}
  function edit(s,existing){root.remove();BCScenarioEditor.open({draft:s,existing,onBack:reopen,onSave:()=>open({onBack,onPlay})})}
  actions.append(btn('Nuovo scenario',()=>edit(undefined,false),true),btn('Torna alla scelta',()=>{root.remove();onBack?.(draft)}));
  if(draft)actions.append(btn('Riprendi bozza',()=>edit(draft,false)));
  let exporting=false,importing=false;
  async function exportFile(filename,data){
   if(exporting)return;exporting=true;
   try{
    if(window.BCNativeExport?.isNative()){
     const result=await BCNativeExport.save(filename,data);
     status.textContent=result?.ok?'Esportazione completata.':result?.cancelled?'Esportazione annullata.':'Esportazione non completata.';
    }else{
     const url=URL.createObjectURL(new Blob([data],{type:'application/json'})),a=document.createElement('a');
     a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
     status.textContent='Download avviato.';
    }
   }catch(e){status.textContent='Esportazione non riuscita: '+e.message}finally{exporting=false}
  }
  const input=node('input');input.type='file';input.accept='.json,application/json';input.hidden=true;box.append(input);
  input.addEventListener('change',async()=>{
   const file=input.files?.[0];input.value='';if(!file||importing)return;importing=true;
   try{if(file.size>20000000)throw Error('File troppo grande');const txt=await file.text();if(!root.isConnected)return;const r=L.importText(txt);draw();status.textContent='Importati: '+r.added+' · copie per conflitto: '+r.copies+' · già presenti: '+r.skipped}
   catch(e){status.textContent='Importazione non riuscita: '+e.message}finally{importing=false}
  });
  actions.append(btn('Importa JSON',()=>{if(!importing)input.click()}),btn('Esporta archivio',()=>{try{exportFile('scenari-'+new Date().toISOString().slice(0,10)+'.json',L.exportAll())}catch(e){status.textContent=e.message}}));
  function run(fn){try{fn();draw()}catch(e){status.textContent=e.message}}
  function draw(){
   list.replaceChildren();status.textContent='';
   let a;try{a=L.list()}catch(e){status.textContent='Impossibile leggere l’archivio: '+e.message;return}
   if(!a.length)list.append(node('p','Non hai ancora salvato scenari.','mu'));
   for(const s of a){
    const row=node('article',undefined,'bc-sl-card'),m=C.maxima(s);row.append(node('h4',s.name),node('p',s.criteria.length+' criteri · PV massimi '+m.attacker+' / '+m.defender,'mu'));
    const controls=node('div',undefined,'bc-se-row');
    controls.append(btn('Modifica',()=>edit(s,true)),btn('Duplica',()=>run(()=>L.duplicate(s.id))),btn('Esporta',()=>exportFile('scenario-'+s.id+'.json',C.serialize(s))),btn('Elimina',()=>{
      controls.replaceChildren(node('span','Eliminare definitivamente questo scenario?'),btn('Annulla',draw),btn('Conferma eliminazione',()=>run(()=>L.remove(s.id)),true));
    }));
    if(onPlay)controls.prepend(btn('Gioca',()=>{
      const role=node('div',undefined,'bc-se-row');role.append(node('strong','Quale ruolo ricopri?'));
      function play(side){try{if(onPlay(C.normalize(s),side)!==false)root.remove()}catch(e){status.textContent=e.message}}
      role.append(btn('Attaccante',()=>play('attacker'),true),btn('Difensore',()=>play('defender'),true),btn('Annulla',draw));controls.replaceChildren(role);
    },true));
    row.append(controls);list.append(row);
   }
  }
  draw();document.body.append(root);
 }
 window.BCScenarioLibraryUI=Object.freeze({open});
})();
