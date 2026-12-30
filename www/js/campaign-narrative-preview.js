/* Local hypothetical outcome simulation. Not official scoring or authorization. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./campaign-narrative.js'));
 else root.BCNarrativePreview=factory(root.BCCampaignNarrative);
})(globalThis,function(N){
 'use strict';
 const copy=x=>JSON.parse(JSON.stringify(x));
 function create(source){
  const p=N.normalize(source),byId=new Map(p.nodes.map(n=>[n.id,n]));
  let id=p.root,history=[],extra=0,phase='result',visibility=p.visibility;
  const node=()=>byId.get(id);
  function restart(){id=p.root;history=[];extra=0;phase='result'}
  function setVisibility(v){if(!['full','progressive'].includes(v))throw Error('Visibilità non valida');visibility=v}
  function advance(outcome){
   const n=node(),next=n.next[outcome];
   if(!next)throw Error('Esito non previsto');
   history.push({from:id,to:next,outcome,text:n.outcomes[outcome],extra,administrative:phase==='admin'});
   id=next;extra=0;phase=node().type==='finale'?'finale':'result';
  }
  function choose(outcome){
   if(!['good','evil','draw'].includes(outcome)||phase==='finale'||phase==='admin'&&outcome==='draw')throw Error('Esito non consentito');
   const n=node();
   if(phase==='extra')extra++;
   if(outcome!=='draw'){advance(outcome);return}
   if(n.tie.mode==='branch'){advance('draw');return}
   if(n.tie.mode==='admin'){phase='admin';return}
   if(extra<n.tie.maxExtra){phase='extra';return}
   if(n.tie.fallback==='branch')advance('draw');else phase='admin';
  }
  function view(){
   const visited=new Set(history.map(h=>h.from)),reachable=new Set();
   function walk(k){if(reachable.has(k))return;reachable.add(k);Object.values(byId.get(k).next||{}).forEach(walk)}
   walk(id);
   const visible=visibility==='full'?p.nodes:[...history.map(h=>byId.get(h.from)),node()];
   const nodes=visible.map(n=>{
    const chosen=history.find(h=>h.from===n.id);
    return {...n,next:visibility==='full'?n.next:chosen?{[chosen.outcome]:chosen.to}:undefined,
     // Do not include unchosen outcome descriptions in the progressive view.
     outcomes:visibility==='full'?n.outcomes:chosen?{[chosen.outcome]:chosen.text}:undefined,
     status:n.id===id?'current':visited.has(n.id)?'visited':reachable.has(n.id)?'future':'excluded'};
   });
   return copy({title:p.title,root:p.root,id,phase,extra,visibility,nodes,history});
  }
  return Object.freeze({view,choose,restart,setVisibility});
 }
 return Object.freeze({create});
});
