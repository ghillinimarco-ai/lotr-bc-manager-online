/* One-match provenance for the existing offline/online engine. Labels are
 * battle-scoped, not trusted identifiers or permanent company fields.
 * Physical dice and kills are player declarations; this checks conservation
 * against the frozen roster and the match's own battle history. */
import custom from '../www/js/custom-scenarios.js';
import tables from './campaign-story-transition-data.mjs';
import catalogue from './campaign-story-import-data.mjs';
import {narrativeCompositionWorsened} from './campaign-story-rating.mjs';
const FIELD='narrativeBattleUnit';
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const ok=v=>{if(!v)throw Error('Transizione compagnia non verificata')};
const xp=u=>Number(u.xp||0);
const names=u=>u.name||u.model||'Senza nome';
const units=d=>['h','t'].flatMap(kind=>d[kind].map((u,i)=>({u,kind,key:kind+':'+i})).filter(x=>x.u.model));
const slots=(u,k)=>(u.g?.[k]||[]).filter(Boolean);
const modelMatches=(name,base)=>name.toLowerCase()===base.toLowerCase()||name.toLowerCase().startsWith(base.toLowerCase()+' with ')||base==='Galadhrim Warrior'&&name.toLowerCase().startsWith('galadhrim warrior elven spear');
// Minimum number of legal profile changes. A promotion cannot switch a hero
// to an unrelated profile or treat an arbitrary faction model as a reward.
function promotionDistance(from,target,faction,limit){
 if(from.model===target)return 0;
 let front=[{model:from.model,gear:slots(from,'bw').concat(slots(from,'aw'))}],seen=new Set();
 const models=catalogue.factions[faction].models;
 for(let i=1;i<=Math.min(limit,8);i++){
  const next=[];
  for(const entry of front)for(const [source,required,dest] of tables.promotions[faction]||[]){
   if(!modelMatches(entry.model,source)||!required.every(k=>entry.gear.includes(k)))continue;
   for(const [model,profile] of Object.entries(models))if(modelMatches(model,dest)){
    if(model===target)return i;
    if(!seen.has(model)){seen.add(model);next.push({model,gear:[...new Set(profile.layouts.flat())]})}
   }
  }
  front=next;
 }
 return Infinity;
}
function abilityCost(from,to,promoted){
 const path=tables.paths[to.path],rules=Object.values(path?.rolls||{}),special=new Set(rules.flatMap(r=>[r.rule,...(r.alternatives||[]).filter(o=>o.type==='specialRule').map(o=>o.rule)]).filter(Boolean));
 let cost=0;
 for(const field of ['mn','ha','cu','sp','spl']){
  const before=slots(from,field),after=slots(to,field);
  ok(new Set(after).size===after.length);
  for(const value of before){if(field!=='spl')ok(after.includes(value));else ok(after.some(v=>v.replace(/\d+\+\)$/,'')===value.replace(/\d+\+\)$/,'')))}
  for(const value of after){
   if(before.includes(value))continue;
   ok(path);
   if(field==='sp')ok(special.has(value));
   if(field==='cu')ok(rules.some(r=>r.allowCompanyUpgrade)&&after.length<=1&&!/\bonly\b/i.test(value));
   if(field==='mn')ok(Number.isInteger(path.minorMax)&&after.length<=path.minorMax);
   if(field==='ha'&&promoted&&value==='Heroic '+to.path)continue;
   if(field==='spl'){
    const old=before.find(v=>v.replace(/\d+\+\)$/,'')===value.replace(/\d+\+\)$/,''));
    if(old){const a=Number(old.match(/(\d+)\+\)$/)?.[1]),b=Number(value.match(/(\d+)\+\)$/)?.[1]);ok(a>b&&b>=2);cost+=a-b;continue}
    if(promoted&&to.path==='Channeling'&&value.startsWith('Wither ('))continue;
   }
   cost++;
  }
 }
 return cost;
}
const added=(from,to,field)=>{const prev=slots(from,field).slice();return slots(to,field).filter(item=>{const i=prev.indexOf(item);if(i<0)return true;prev.splice(i,1);return false})};
const armour=new Set(['Armour','Light Armour','Heavy Armour','Heavy Dwarf Armour','Dwarf Armour']);
function gearCosts(from,to,promoted){
 // A conservative minimum across the two currencies; armour upgrades and
 // profile promotions can grant free kit. An exact transaction log is not
 // yet available, so this must not be used as proof of individual purchases.
 const eq=added(from,to,'eq').map(item=>{ok(Object.hasOwn(tables.IC_E,item));return Math.min(tables.IC_E[item],tables.GOLD_EQ[item]??Infinity)});
 const aw=promoted?[]:added(from,to,'aw').filter(item=>!slots(from,'bw').includes(item)).map(item=>{ok(Object.hasOwn(tables.IC_W,item));return armour.has(item)?0:tables.IC_W[item]});
 return {eq,aw:aw.reduce((a,b)=>a+b,0)};
}
export function labelNarrativeRoster(army){
 const value=JSON.parse(JSON.stringify(army));
 for(const {u,key} of units(value.data))u[FIELD]=key;
 return value;
}
export function stripNarrativeLabels(d){
 const value=JSON.parse(JSON.stringify(d));
 for(const kind of ['h','t'])for(const u of value[kind])delete u[FIELD];
 return value;
}
export function verifyNarrativeTransition({binding,side,base,post,result,ratingAllowance=null},diagnostic=null){
 try{
  const row=post.campaignHistory[0],source=units(base.data),after=units(post),played=source.filter(x=>!x.u.miss),records=new Map();
  ok(Array.isArray(row.units)&&row.units.length===played.length&&row.xp===row.units.reduce((n,u)=>n+u.xp,0));
  const a=row.score[0],b=row.score[1],factor=a>b?2:1;
  const xpLimit=500+factor*(ratingAllowance?.xp??0);
  let mvps=0,outHeroes=0,spent=0,equipment=[];
  for(let i=0;i<played.length;i++){
   const x=played[i],r=row.units[i];
   ok(r.kind===x.kind&&r.model===x.u.model&&r.name===names(x.u)&&int(r.xp,0,xpLimit)&&int(r.advances,0,Math.floor((xp(x.u)+r.xp)/5)-Math.floor(xp(x.u)/5)));
   if(r.mvp)mvps++;if(r.out&&x.kind==='h')outHeroes++;records.set(x.key,r);
  }
  ok(mvps<=1);
  const gain=binding.scenario.mode==='custom'?custom.resolveInfluence(binding.scenario.definition.influence,a,b).influence:a>b?4:a===b?3:2;
  const ratingBonus=factor*(ratingAllowance?.infl??1),scenarioBonus=row.scenario==='Baggage Train'?1:0;
  ok(int(row.influence,gain+(ratingAllowance?.exact?ratingBonus:0),gain+ratingBonus+scenarioBonus));
  ok(int(post.oro??0,0,base.data.oro??0));
  const inflMax=base.data.infl+row.influence+6*(outHeroes+(base.data.wand?1:0));
  ok(int(post.infl,0,inflMax));
  const available=inflMax-post.infl+(base.data.oro??0)-(post.oro??0);
  const rewards=base.data.scenarioRewards?.equipment??0,newRewards=post.scenarioRewards?.equipment??0;
  const maxRewards=rewards+(row.scenario==='Scavenge the Battlefield'?1:0);ok(int(newRewards,0,maxRewards));
  const found=new Set(),recruits=[];
  const old=new Map(source.map(x=>[x.key,x]));
  for(const x of after){
   const key=x.u[FIELD];
   if(key==null){
    // Recruitment creates a new troop, never a trained hero. Promotion into
    // a hero retains the source slot label through Object.assign(newH(),u).
    ok(xp(x.u)===0&&x.u.mod.every(n=>n===0));
    if(x.kind==='h'){ok(post.bc==='Wanderers_in_the_Wild'&&!x.u.rank&&x.u.mfw.every(n=>n===1)&&abilityCost({g:{}},x.u,true)===0)}
    const gear=gearCosts({g:{}},x.u,false);spent+=gear.aw;equipment.push(...gear.eq);recruits.push(x);continue;
   }
   ok(typeof key==='string'&&!found.has(key)&&old.has(key));found.add(key);
   const from=old.get(key),r=records.get(key),extra=from.kind==='t'&&r?.out?3:0;
   ok(!(from.kind==='h'&&x.kind==='t'));
   ok(int(xp(x.u),xp(from.u)+(r?.xp??0),xp(from.u)+(r?.xp??0)+extra));
   const steps=Math.floor(xp(x.u)/5)-Math.floor(xp(from.u)/5);
   const statCost=x.u.mod.reduce((n,m,i)=>n+Math.abs(m-from.u.mod[i]),0);
   const oldM=from.u.mfw??[0,0,0],newM=x.u.mfw??[0,0,0];
   const mfwCost=newM.reduce((n,m,i)=>n+Math.max(0,m-oldM[i]),0);
   // Leg recovery and protection of the Valar can restore one point;
   // command promotion supplies three initial M/W/F and initial path.
   const promoted=from.kind==='t'&&x.kind==='h';
   ok(from.kind==='t'||x.u.model===from.u.model&&x.u.path===from.u.path);
   const modelCost=promotionDistance(from.u,x.u.model,post.bc,steps);ok(modelCost<=steps);
   const skillCost=abilityCost(from.u,x.u,promoted);
   ok(skillCost<=steps*2);
   const gear=gearCosts(from.u,x.u,modelCost>0);spent+=gear.aw;equipment.push(...gear.eq);
   const recovery=(from.u.hi?.leg||0)>0?1:0;
   ok(statCost+mfwCost+skillCost+modelCost<=steps*2+(promoted?5:0)+(r?.out?2:0)+recovery);
  }
  const events=post.campaignEvents??[],recruited=events.filter(e=>e.type==='recruit').flatMap(e=>e.units);
  ok(recruits.length<=recruited.length);
  if(recruits.length)spent+=tables.recruitment[post.bc]??0;
  if(post.wand&&post.wand!==base.data.wand){ok(recruited.some(u=>u.model===post.wand));spent+=9}
  const gifts=maxRewards-newRewards;
  equipment.sort((a,b)=>b-a);let free=gifts;for(const cost of equipment){if(free>0&&cost<=2)free--;else spent+=cost}
  ok(spent<=available);
  for(const x of recruits){const i=recruited.findIndex(u=>u.model===x.u.model);ok(i>=0);recruited.splice(i,1)}
  // Missing originals must be accounted for by a retirement/death record.
  const removed=events.filter(e=>['death','retire'].includes(e.type)).flatMap(e=>e.units);
  for(const x of source.filter(x=>!found.has(x.key))){
   const i=removed.findIndex(u=>u.name===names(x.u)||u.model===x.u.model);ok(i>=0);removed.splice(i,1);
  }
  const surviving={...base.data,h:source.filter(x=>x.kind==='h'&&found.has(x.key)).map(x=>x.u),t:source.filter(x=>x.kind==='t'&&found.has(x.key)).map(x=>x.u),wand:post.wand===base.data.wand?base.data.wand:''};
  ok(!narrativeCompositionWorsened(surviving,post));
  return true;
 }catch(e){if(typeof diagnostic==='function')diagnostic(e);return false}
}
