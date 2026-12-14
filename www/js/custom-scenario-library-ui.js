/* Local scenario archive, editor navigation and explicit deletion confirmation. */
(function(){
 'use strict';
 function open({draft,onBack}={}){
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
  function reopen(next){open({draft:next||draft,onBack})}
  function edit(s,existing){root.remove();BCScenarioEditor.open({draft:s,existing,onBack:reopen,onSave:()=>open({onBack})})}
  actions.append(btn('Nuovo scenario',()=>edit(undefined,false),true),btn('Torna alla scelta',()=>{root.remove();onBack?.(draft)}));
  if(draft)actions.append(btn('Riprendi bozza',()=>edit(draft,false)));
  function run(fn){try{fn();draw()}catch(e){status.textContent=e.message}}
  function draw(){
   list.replaceChildren();status.textContent='';
   let a;try{a=L.list()}catch(e){status.textContent='Impossibile leggere l’archivio: '+e.message;return}
   if(!a.length)list.append(node('p','Non hai ancora salvato scenari.','mu'));
   for(const s of a){
    const row=node('article',undefined,'bc-sl-card'),m=C.maxima(s);row.append(node('h4',s.name),node('p',s.criteria.length+' criteri · PV massimi '+m.attacker+' / '+m.defender,'mu'));
    const controls=node('div',undefined,'bc-se-row');
    controls.append(btn('Modifica',()=>edit(s,true)),btn('Duplica',()=>run(()=>L.duplicate(s.id))),btn('Elimina',()=>{
      controls.replaceChildren(node('span','Eliminare definitivamente questo scenario?'),btn('Annulla',draw),btn('Conferma eliminazione',()=>run(()=>L.remove(s.id)),true));
    }));
    row.append(controls);list.append(row);
   }
  }
  draw();document.body.append(root);
 }
 window.BCScenarioLibraryUI=Object.freeze({open});
})();
