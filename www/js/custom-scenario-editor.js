/* Draft-only editor. The persistent library and battle integration are separate steps. */
(function(){
 'use strict';
 const C=window.BCCustomScenarios;
 function blank(){return {format:C.FORMAT,version:C.VERSION,id:'scenario-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10),name:'',description:'',ending:{type:'turns',turns:8},criteria:[{label:'',type:'fixed',side:'both',points:3}],rules:'',influence:C.normalizeInfluence()}}
 function open({draft,onBack,onSave,existing=false}={}){
  if(window.__tutOpen)return;
  if(document.getElementById('bcScenarioEditor'))return;
  let data=draft?JSON.parse(JSON.stringify(draft)):blank();
  const overlay=document.createElement('div');overlay.className='mdl';overlay.id='bcScenarioEditor';
  const box=document.createElement('section');box.className='mb bc-scenario-editor';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','bcScenarioEditorTitle');
  overlay.append(box);
  function node(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e}
  function button(label,fn,primary=false){const b=node('button',label,'btn'+(primary?' pri':''));b.type='button';b.addEventListener('click',fn);return b}
  function field(parent,label,value,onChange,options={}){
   const wrap=node('label',undefined,'bc-se-field');wrap.append(node('span',label));
   const el=node(options.choices?'select':options.long?'textarea':'input');
   if(options.choices){for(const [v,title] of options.choices){const o=node('option',title);o.value=v;el.append(o)}}
   else if(options.numeric){el.type='number';el.min=options.min??1;el.max=options.max||1000;el.step='1';el.inputMode='numeric'}
   else if(!options.long)el.type='text';
   if(options.long)el.rows=3;
   if(options.maxLength)el.maxLength=options.maxLength;
   el.value=String(value??'');el.addEventListener(options.choices?'change':'input',()=>{onChange(options.numeric?(el.value===''?null:Number(el.value)):el.value);refresh()});
   wrap.append(el);parent.append(wrap);return el;
  }
  const header=node('header',undefined,'bc-se-heading'),heading=node('h3','Editor scenario');heading.id='bcScenarioEditorTitle';header.append(heading);box.append(header);
  box.append(node('p','Configura e verifica lo scenario, quindi salvalo nell’archivio. L’utilizzo in battaglia sarà attivato nei prossimi step.','mu'));
  const general=node('section',undefined,'bc-se-section');general.append(node('h4','Informazioni generali'));box.append(general);
  field(general,'Nome scenario',data.name,v=>data.name=v,{maxLength:120});
  field(general,'Descrizione',data.description,v=>data.description=v,{long:true,maxLength:8000});
  const ending=node('section',undefined,'bc-se-section');ending.append(node('h4','Fine partita'));box.append(ending);
  const endFields=node('div');
  field(ending,'Condizione',data.ending.type,v=>{data.ending=v==='turns'?{type:v,turns:8}:v==='broken'?{type:v,d6:2}:v==='quarter'?{type:v}:{type:v,text:''};renderEnding()},{choices:[['turns','Numero di turni'],['quarter','Compagnia ridotta al 25%'],['broken','Broken e tiro D6'],['objective','Obiettivo raggiunto'],['custom','Condizione personalizzata']]});
  ending.append(endFields);
  function renderEnding(){endFields.replaceChildren();let e=data.ending;if(e.type==='turns')field(endFields,'Numero di turni',e.turns,v=>e.turns=v,{numeric:true,max:100});if(e.type==='broken')field(endFields,'Termina con D6 da 1 a',e.d6,v=>e.d6=v,{numeric:true,max:6});if(['objective','custom'].includes(e.type))field(endFields,'Descrivi la condizione',e.text,v=>e.text=v,{long:true,maxLength:2000})}
  const criteria=node('section',undefined,'bc-se-section');criteria.append(node('h4','Criteri dei punti vittoria'));box.append(criteria);
  const rows=node('div',undefined,'bc-se-criteria');criteria.append(rows);
  const add=button('+ Aggiungi criterio',()=>{if(data.criteria.length>=50)return;data.criteria.push({label:'',side:'both',type:'fixed',points:1});renderCriteria();refresh()});criteria.append(add);
  function renderCriteria(){
   rows.replaceChildren();
   data.criteria.forEach((c,i)=>{
    const row=node('section',undefined,'bc-se-criterion'),head=node('div',undefined,'bc-se-row');head.append(node('strong','Criterio '+(i+1)),button('Elimina',()=>{if(data.criteria.length<=1)return;data.criteria.splice(i,1);renderCriteria();refresh()}));head.lastChild.disabled=data.criteria.length<=1;row.append(head);
    field(row,'Descrizione criterio',c.label,v=>c.label=v,{maxLength:240});
    field(row,'Applicabile a',c.side,v=>c.side=v,{choices:[['both','Entrambi'],['attacker','Attaccante'],['defender','Difensore']]});
    field(row,'Tipo',c.type,v=>{data.criteria[i]={label:c.label,side:c.side,type:v,...(v==='progressive'?{levels:[{label:'',points:1},{label:'',points:2}]}:v==='fixed'?{points:1}:{points:1,limit:3})};renderCriteria()},{choices:[['fixed','Fisso'],['progressive','Progressivo'],['cumulative','Cumulativo'],['perTurn','Per turno']]});
    if(c.type==='progressive'){
     c.levels.forEach((l,j)=>{const level=node('div',undefined,'bc-se-level');field(level,'Livello '+(j+1),l.label,v=>l.label=v,{maxLength:240});field(level,'PV',l.points,v=>l.points=v,{numeric:true});const del=button('−',()=>{c.levels.splice(j,1);renderCriteria();refresh()});del.disabled=c.levels.length<=2;del.setAttribute('aria-label','Elimina livello '+(j+1));level.append(del);row.append(level)});
     const more=button('+ Livello',()=>{if(c.levels.length>=30)return;c.levels.push({label:'',points:Math.min(1000,(Number(c.levels.at(-1).points)||0)+1)});renderCriteria();refresh()});more.disabled=c.levels.length>=30;row.append(more)
    }else{
     field(row,c.type==='fixed'?'PV':'PV per '+(c.type==='perTurn'?'turno':'obiettivo'),c.points,v=>c.points=v,{numeric:true});
     if(c.type!=='fixed')field(row,'Numero massimo',c.limit,v=>c.limit=v,{numeric:true,max:100});
    }
    rows.append(row);
   });add.disabled=data.criteria.length>=50;
  }
  const rules=node('section',undefined,'bc-se-section');rules.append(node('h4','Regole speciali'));box.append(rules);
  field(rules,'Testo libero',data.rules,v=>data.rules=v,{long:true,maxLength:12000});
  const influence=node('section',undefined,'bc-se-section');influence.append(node('h4','Ricompensa in punti influenza'));box.append(influence);
  data.influence=C.normalizeInfluence(data.influence);
  const influenceFields=node('div');
  field(influence,'Sistema di esiti',data.influence.mode,v=>{
   const t=data.influence.table;
   data.influence={mode:v,table:v==='extended'?{majorLoss:t.majorLoss??0,loss:t.loss,draw:t.draw,win:t.win,majorWin:t.majorWin??6}:{loss:t.loss,draw:t.draw,win:t.win}};
   renderInfluence();
  },{choices:[['standard','3 esiti'],['extended','5 esiti']]});
  influence.append(node('p','Gli esiti maggiori richiedono più del doppio dei PV avversari. Esattamente il doppio vale come esito ordinario; 0–0 è pareggio. I vantaggi da rating restano aggiuntivi.','mu'),influenceFields);
  function renderInfluence(){
   influenceFields.replaceChildren();
   const labels={majorLoss:'Sconfitta maggiore',loss:'Sconfitta',draw:'Pareggio',win:'Vittoria',majorWin:'Vittoria maggiore'};
   for(const k of Object.keys(labels))if(Object.prototype.hasOwnProperty.call(data.influence.table,k))field(influenceFields,labels[k],data.influence.table[k],v=>data.influence.table[k]=v,{numeric:true,min:0,max:1000});
  }
  const status=node('div',undefined,'bc-se-status');status.setAttribute('role','status');box.append(status);
  const simulation=node('section',undefined,'bc-se-section bc-se-simulation');box.append(simulation);
  simulation.append(node('h4','Simulazione dei punti vittoria'),node('p','Verifica le combinazioni dei PV senza modificare la bozza o una battaglia.','mu'));
  const preview=node('div');simulation.append(preview);
  let previewKey='',previewValues=[];
  function renderSimulation(){
   let s;
   try{s=C.normalize(data)}catch(e){if(previewKey!=='invalid'){previewKey='invalid';preview.replaceChildren(node('p','Completa i campi richiesti per provare il punteggio.','mu'))}return}
   const key=JSON.stringify([s.criteria,s.influence]);
   if(key===previewKey)return;
   previewKey=key;previewValues=s.criteria.map(()=>[0,0]);preview.replaceChildren();
   const table=node('div',undefined,'bc-se-score-grid');
   for(const label of ['Criterio','Attaccante','Difensore'])table.append(node('strong',label));
   const total=node('div',undefined,'bc-se-score-total');
   function update(){const v=C.totals(s,previewValues,'attacker');const r=C.resolveInfluence(s.influence,v[0],v[1]),q=C.resolveInfluence(s.influence,v[1],v[0]);total.textContent='Risultato simulato: '+v[0]+' – '+v[1]+' PV · Attaccante: '+r.label+' (+'+r.influence+' influenza) · Difensore: '+q.label+' (+'+q.influence+' influenza)'}
   s.criteria.forEach((c,i)=>{
    table.append(node('span',c.label));
    ['attacker','defender'].forEach((role,j)=>{
     const select=node('select');select.setAttribute('aria-label',c.label+' · '+(j?'Difensore':'Attaccante'));
     const options=C.scoreOptions(c,role);options.forEach(o=>{const el=node('option',o.label);el.value=String(o.value);select.append(el)});
     select.disabled=options.length===1;
     select.addEventListener('change',()=>{previewValues[i][j]=Number(select.value);update()});table.append(select);
    });
   });
   preview.append(table,total,button('Azzera simulazione',()=>{previewKey='';renderSimulation()}));update();
  }
  const foot=node('div',undefined,'bc-se-row');box.append(foot);
  const back=button('Torna all’archivio',()=>{overlay.remove();if(onBack)onBack(existing?null:data)});
  const verify=button('Verifica bozza',()=>{try{C.normalize(data);refresh();status.textContent+=' · Bozza valida. Non ancora salvata.'}catch(e){status.textContent=e.message;status.dataset.valid='0'}},true);
  const store=button('Salva scenario',()=>{try{const saved=BCScenarioLibrary.save(data,{replace:existing});overlay.remove();onSave?.(saved)}catch(e){status.textContent='Salvataggio non riuscito: '+e.message;status.dataset.valid='0'}},true);
  foot.append(back,verify,store);
  function refresh(){try{const m=C.maxima(data);status.textContent='PV massimi · Attaccante '+m.attacker+' · Difensore '+m.defender+(m.attacker!==m.defender?' · Attenzione: massimi differenti':'');status.dataset.valid='1'}catch(e){status.textContent='Bozza da completare: '+e.message;status.dataset.valid='0'}renderSimulation()}
  renderEnding();renderCriteria();renderInfluence();refresh();document.body.append(overlay);box.querySelector('input')?.focus();
 }
 window.BCScenarioEditor=Object.freeze({open,blank});
})();
