/* Fictional narrative fixtures shared by the test suite and isolated lab. */
(function(root,factory){
 'use strict';
 if(typeof module==='object'&&module.exports)module.exports=factory(require('../../www/js/campaign-narrative.js'));
 else root.BCNarrativeFixtures=factory(root.BCCampaignNarrative);
})(globalThis,function(N){
 'use strict';
 const finale=(id,title,winner,x,y)=>({id,type:'finale',title,intro:'La storia si conclude.',image:{kind:'builtIn',asset:'chronicle'},position:{x,y},winner});
 const encounter=(id,title,next,x,y,extra={})=>({id,type:'encounter',title,intro:'Incontro narrativo dimostrativo.',image:{kind:'builtIn',asset:'battles'},position:{x,y},battles:3,pairing:'free',perPlayer:2,repeatPairs:false,aggregation:{mode:'wins'},tie:{mode:'branch'},scenario:{mode:'standard',index:1,allowFixtureOverride:false},rulesText:'',outcomes:Object.fromEntries(Object.keys(next).map(k=>[k,'Il percorso prosegue.'])),next,...extra});
 function sample(){
  return {format:N.FORMAT,version:N.VERSION,revision:1,title:'La via del passo',visibility:'progressive',root:'passo',nodes:[
   encounter('passo','Il passo conteso',{good:'ponte',evil:'torre',draw:'ponte'},0,0),
   encounter('ponte','Il ponte delle nebbie',{good:'luce',evil:'ombra'},1,-1,{tie:{mode:'extraBattle',maxExtra:2,fallback:'admin'},pairing:'manual',aggregation:{mode:'narrativePoints',scale:3,threshold:null,points:{loss:0,draw:1,win:3}}}),
   encounter('torre','La torre silenziosa',{good:'luce',evil:'ombra',draw:'tregua'},1,1,{pairing:'random',aggregation:{mode:'victoryPoints'},scenario:{mode:'random',allowFixtureOverride:false}}),
   finale('luce','Un nuovo giorno','good',2,-1),finale('ombra','La notte sul passo','evil',2,1),finale('tregua','La tregua','neutral',2,2)
  ]};
 }
 const node=(p,k)=>p.nodes.find(n=>n.id===k);
 const copy=p=>JSON.parse(JSON.stringify(p));
 const cases={
  valid:()=>sample(),
  linear:()=>{const p=sample();p.nodes=[node(p,'passo'),node(p,'ponte'),node(p,'luce')];node(p,'passo').next={good:'ponte',evil:'ponte',draw:'ponte'};node(p,'ponte').next={good:'luce',evil:'luce'};return p;},
  cycle:()=>{const p=sample();node(p,'ponte').next.good='passo';return p;},
  orphan:()=>{const p=sample();p.nodes.push(finale('isolato','Finale isolato','neutral',3,0));return p;},
  missing:()=>{const p=sample();node(p,'passo').next.good='inesistente';return p;},
  duplicate:()=>{const p=sample();p.nodes.push(copy(node(p,'passo')));return p;},
  noDraw:()=>{const p=sample();delete node(p,'passo').next.draw;return p;},
  revisionFuture:()=>{const p=sample();p.revision=2;node(p,'luce').title='Un nuovo giorno di pace';return p;},
  revisionReached:()=>{const p=sample();p.revision=2;node(p,'passo').battles=4;return p;},
  revisionBypassed:()=>{const p=sample();p.revision=2;node(p,'torre').title='Torre modificata';return p;}
 };
 return Object.freeze({sample,copy,node,cases});
});
