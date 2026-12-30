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

// Foundation choices are indices into the deterministic original preset, not
// client-submitted profiles, equipment, XP, or stats. Ranks follow slot order.
import importData from './campaign-story-import-data.mjs';
const exact=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
export function foundationOptions(faction){
 const {data}=starter('Compagnia',faction);
 const eligible=importData.factions[faction].foundingEligible;
 return {troops:data.t.map((u,index)=>({index,model:u.model,eligible:eligible[index]})),paths:importData.paths.slice()};
}
export function foundedStarter(name,faction,command){
 const s=starter(name,faction),d=s.data,opts=foundationOptions(faction);
 if(!Array.isArray(command)||command.length!==3||!command.every(v=>exact(v,['index','path','name'])&&Number.isSafeInteger(v.index)&&opts.troops[v.index]?.eligible===true&&opts.paths.includes(v.path)&&typeof v.name==='string'&&v.name.length<=60&&!/[\u0000-\u001f\u007f]/.test(v.name))||new Set(command.map(v=>v.index)).size!==3)throw Error('Fondazione non valida');
 d.h=command.map(({index,path,name},slot)=>{
  const t=d.t[index],h={...unit(true),...t};
  h.name=name.trim();h.rank=slot===0?'Leader':'Sargente';h.pre=0;h.mfw=[1,1,1];h.path=path;
  h.g=Object.fromEntries(Object.entries(heroSlots).map(([k,n])=>{
   const values=(t.g[k]||[]).filter(Boolean);while(values.length<n)values.push('');return [k,values];
  }));
  const action='Heroic '+path;
  if(importData.heroic.includes(action))h.g.ha[0]=action;
  if(path==='Channeling'&&importData.wither)h.g.spl[0]=importData.wither;
  h.advPending=0;h.advBonusPending=0;h.lvUp=false;h.kl=0;
  return h;
 });
 const chosen=new Set(command.map(v=>v.index));d.t=d.t.filter((_,i)=>!chosen.has(i));
 const snap=company.snapshot(s);return {name:snap.name,data:snap.data};
}
export function validateFounded({origin,roster},command){
 if(origin!=='new')return false;
 try{return JSON.stringify(foundedStarter(roster.name,roster.data.bc,command))===JSON.stringify(roster)}catch{return false}
}
