/* A portable file is a declaration, not proof of earned progress.
 * The API will only accept this result for independent administrative review.
 * Structural checks use the app catalogue; no retrospective grant of XP. */
import catalogue from './campaign-story-import-data.mjs';
import {validateCampaignData} from './campaign-story-import-history.mjs';
import company from '../www/js/campaign-company.js';
import {sideForFaction} from './campaign-story-domain.mjs';
const ok=(v)=>{if(!v)throw Error('Compagnia importata non valida o non supportata')};
const num=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const safeText=(v,max)=>typeof v==='string'&&v.length<=max&&!/[\u0000-\u001f\u007f]/.test(v);
const keys=new Set(['bw','aw','eq','mn','sp','cu','spl','ha','inj','tk']);
const unique=x=>new Set(x).size===x.length;
const same=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x));
function checkUnit(u,hero,faction,postbattle=false){
 ok(safeText(u.name,120)&&safeText(u.model,160)&&Object.keys(u.g).every(k=>keys.has(k)));
 ok(Object.values(u.g).every(a=>Array.isArray(a)&&a.length<=32&&a.every(x=>safeText(x,240))));
 const g=u.g,bw=(g.bw||[]).filter(Boolean),aw=(g.aw||[]).filter(Boolean),items=[...bw,...aw];
 ok(!u.advPending&&!u.advBonusPending&&!u.lvUp&&!u.inj&&!u.advTroopRoll&&!u.advHeroRolls);
 if(!u.model){ok(!u.name&&!items.length&&!Object.values(g).some(a=>a.some(Boolean))&&!u.rank&&!u.path&&!Number(u.xp)&&(!u.mod||u.mod.every(x=>x===0))&&(!u.mfw||u.mfw.every(x=>x===0)));return false}
 ok(Object.hasOwn(faction.models,u.model));
 const profile=faction.models[u.model];
 ok(u.xp===''||num(u.xp,0,100000)||typeof u.xp==='string'&&/^\d{1,5}$/.test(u.xp));
 ok(Array.isArray(u.mod)&&u.mod.length===9&&u.mod.every(x=>num(x,-100,100)));
 ok(u.miss==null||typeof u.miss==='boolean');
 ok(unique(items));
 if(hero){
  ok(['','Leader','Sargente','Sergeant'].includes(u.rank||'')&&catalogue.paths.includes(u.path));
  ok(Array.isArray(u.mfw)&&u.mfw.length===3&&u.mfw.every(x=>num(x,0,100)));
  ok(bw.every(x=>profile.layouts.some(l=>l.includes(x)))&&aw.every(x=>profile.hero.includes(x)));
 }else{
  ok(!u.rank&&!u.path&&(!u.mfw||u.mfw.every(x=>x===0)));
  ok(profile.layouts.length?profile.layouts.some(l=>same(items,l)):items.length===0);
 }
 const eq=(g.eq||[]).filter(Boolean);
 ok(eq.every(x=>profile.beast?x==='Trophy Pelt':catalogue.eq[hero?'hero':'troop'].includes(x)));
 // Temporary in-battle kit may not be carried into an imported official roster.
 ok(!(g.tk||[]).some(Boolean));
 // Known path/action/spell/minor checks. Special rules can be acquired by
 // distinct tables and still require manual review; no automatic attestation.
 ok((g.ha||[]).filter(Boolean).every(x=>catalogue.heroic.includes(x)));
 ok((g.spl||[]).filter(Boolean).every(x=>catalogue.spells.includes(x)||postbattle&&catalogue.spells.some(original=>{const a=original.match(/^(.*?,\s*)(\d+)\+\)$/),b=x.match(/^(.*?,\s*)(\d+)\+\)$/);return a&&b&&a[1]===b[1]&&Number(b[2])>=2&&Number(b[2])<=Number(a[2])})));
 ok((g.mn||[]).filter(Boolean).every(x=>catalogue.minor.includes(x)));
 ok((g.cu||[]).filter(Boolean).every(x=>faction.companyRules.includes(x)));
 return true;
}
export function portableCandidate(file,{postbattle=false}={}){
 // parsePortable accepts the same single-army envelope used in the offline app.
 const raw=file?.armies?.[0]?.data;
 ok(raw&&!raw.recruitment&&!raw.adv&&!raw.tm?.run&&!raw.tm?.acc);
 const army=company.parsePortable(JSON.stringify(file));validateCampaignData(army.data);
 const snap=company.snapshot(army),d=snap.data;
 sideForFaction(d.bc);const faction=catalogue.factions[d.bc];ok(faction);
 ok(!d.commandSuccession&&!d.recruitment);
 ok(!d.wand||catalogue.wanderers.includes(d.wand));
 ok(!d.h.some(u=>u.model&&u.rank==='Leader')||d.h.filter(u=>u.model&&u.rank==='Leader').length===1);
 ok(d.h.filter(u=>u.model&&['Sargente','Sergeant'].includes(u.rank)).length<=2);
 const units=d.h.map(u=>checkUnit(u,true,faction,postbattle)).concat(d.t.map(u=>checkUnit(u,false,faction,postbattle)));
 ok(units.some(Boolean));
 // Earlier records are explicitly separated from the destination's history.
 return {name:snap.name,data:company.transferData(snap)};
}
