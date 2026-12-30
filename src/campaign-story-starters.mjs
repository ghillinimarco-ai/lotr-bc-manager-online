import catalogue from './campaign-story-starter-data.mjs';
import company from '../www/js/campaign-company.js';
import {sideForFaction} from './campaign-story-domain.mjs';
const troopSlots={bw:6,aw:6,eq:6,inj:2,tk:12};
const heroSlots={bw:5,aw:5,eq:6,mn:4,sp:5,cu:1,spl:6,ha:5,inj:2,tk:12};
function unit(hero){
 return {name:'',model:'',rank:'',...(hero?{path:''}:{}),mod:Array(9).fill(0),...(hero?{mfw:[0,0,0]}:{}),g:Object.fromEntries(Object.entries(hero?heroSlots:troopSlots).map(([k,n])=>[k,Array(n).fill('')])),xp:'',miss:false};
}
export function starter(name,faction){
 sideForFaction(faction);
 if(!Object.hasOwn(catalogue,faction))throw Error('Fazione non disponibile');
 const {gold,units}=catalogue[faction],t=[];
 for(const [model,count,gear] of units)for(let i=0;i<count;i++){
  const u=unit(false);u.model=model;u.pre=1;
  if(gear){gear.forEach((g,j)=>{u.g.bw[j]=g});u.bwa=1}
  t.push(u);
 }
 const s=company.snapshot({name,data:{bc:faction,infl:0,oro:gold,wand:'',h:Array.from({length:3},()=>unit(true)),t}});
 return {name:s.name,data:s.data};
}
export function validateStarter({origin,roster}){
 if(origin!=='new')return false;
 try{return JSON.stringify(starter(roster.name,roster.data.bc))===JSON.stringify(roster)}catch{return false}
}
