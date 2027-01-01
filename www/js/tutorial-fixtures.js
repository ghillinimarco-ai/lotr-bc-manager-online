/* Fresh, deterministic demo data for each chapter. Never reads the user's army. */
(function(){
 'use strict';
 function createFixtures(api){
  const models=['Warrior of Minas Tirith with Shield','Warrior of Minas Tirith with Spear & Shield','Warrior of Minas Tirith with Bow'];
  const names=['Aldor','Bereg','Cadan','Doran','Erian','Faron'];
  const ids=['company','characters','battle','aftermath','advancement','recruitment','campaign','online','account','campaign-player','campaign-admin'];
  function create(id){
   if(!ids.includes(id))throw new Error('Capitolo tutorial sconosciuto');
   const a=api.fresh();if(id==='company')return a;
   a.bc='Minas_Tirith';a.oro=4;a.infl=10;
   function unit(hero,i){
    const u=hero?api.newH():api.newT(),model=models[i%3];
    u.model=model;u.name=names[i];u.xp=0;
    const bw=api.gear(model);u.g.bw=bw.slice(0,u.g.bw.length).concat(Array(Math.max(0,u.g.bw.length-bw.length)).fill(''));
    if(hero){u.rank=i===0?'Leader':'Sargente';u.path='Combat';u.mfw=[1,1,1]}
    return u;
   }
   a.h=[0,1,2].map(i=>unit(true,i));a.t=[3,4,5].map(i=>unit(false,i));
   if(id==='aftermath'){
    a.t[0].inj=1;a.h[1].inj=1;a.infl=12;
    a.scenarioRewards={bc:a.bc,equipment:1,rendezvous:true};
   }
   if(id==='advancement'){
    for(const u of [a.h[0],a.t[0]]){u.xp=5;api.pending(u,1)}
   }
   if(id==='recruitment'){a.infl=15;a.recruitLocked=false}
   if(id==='campaign'){
    const scenarios=['Chance Encounter','Rescue','Hold the Line','Baggage Train'];
    a.campaignHistory=Array.from({length:14},(_,i)=>{
     const score=i%3===0?[8,4]:i%3===1?[6,6]:[3,9],result=score[0]>score[1]?'w':score[0]===score[1]?'d':'l';
     return {id:'demo-battle-'+i,date:new Date(Date.UTC(2026,0,14-i)).toISOString(),scenario:scenarios[i%4],duration:3600000,rating:150+(13-i)*4,opponentRating:170,score,result,influence:result==='w'?4:result==='d'?3:2,xp:7,units:[{name:'Aldor',model:models[0],kind:'h',xp:2,advances:0,mvp:true,out:false}]};
    });
    a.campaignEvents=[{id:'demo-event-1',date:'2026-01-13T12:00:00Z',type:'recruit',units:[{name:'Faron',model:models[2]}],detail:'Reclutamento dimostrativo',rating:198},{id:'demo-event-2',date:'2026-01-11T12:00:00Z',type:'promotion',units:[{name:'Doran',model:models[0]}],detail:'Promozione dimostrativa',rating:190}];
    a.notes='Campagna dimostrativa: nessun dato reale.';
   }
   api.theme(a);return a;
  }
  return Object.freeze({create,ids:Object.freeze(ids)});
 }
 window.BCTutorialFixturesFactory=createFixtures;
 window.BCTutorialFixtures=createFixtures({fresh:()=>fresh(),newH:()=>newH(),newT:()=>newT(),gear:model=>D.bwbase[model]||[],pending:(u,n)=>BCAdvancement.setPending(u,n),theme:a=>raceTheme(a)});
})();
