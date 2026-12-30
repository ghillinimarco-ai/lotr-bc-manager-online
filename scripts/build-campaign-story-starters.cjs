const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
// Only trusted, checked-in application code is executed at build/test time.
// No user input, filesystem or network exposed to the VM.
const errors=[];
const sandbox={S:{bc:'',h:[],t:[]},render(){},save(){},document:{addEventListener(){},querySelector(){return null}},console:{error(...args){errors.push(args.map(String).join(' '))}},setTimeout(){},setInterval(){},requestAnimationFrame(){},MutationObserver:class{observe(){}},addEventListener(){},BCRingInscription:{circle:()=>'<svg />',strip:()=>''}};
sandbox.window=sandbox;
const context=vm.createContext(sandbox);
for(const n of ['database','advancement-promotions','company-init','advancement'])vm.runInContext(fs.readFileSync(path.join(root,'www/js',n+'.js'),'utf8'),context,{filename:n,timeout:5000});
if(errors.length)throw Error(errors.join('\n'));
const out=JSON.parse(vm.runInContext(`JSON.stringify((()=>{
 const sorted=xs=>[...new Set(xs)].sort();
 const rows={}, factions={};
 for(const b of D.bcs.slice().sort((a,b)=>a.id.localeCompare(b.id))){
  const p=D.presets[b.id];if(!p)throw Error('Missing preset '+b.id);
  rows[b.id]={gold:p.o,units:p.u.map(([m,n])=>[m,n,D.bwbase[m]?.slice(0,6)??null])};
  const models={};
  for(const m of sorted(b.models)){
   if(!D.profiles[m])continue;
   const a={bc:b.id},u={model:m,g:{bw:[],aw:[]}};
   models[m]={layouts:BCLegality.loadouts(a,u),hero:BCLegality.heroOptions(a,u),beast:BCLegality.beast(m)};
  }
  factions[b.id]={models,companyRules:b.comp||[],foundingEligible:p.u.flatMap(([m,n])=>Array(n).fill(!BCAdvancement.ownPath({model:m,g:{bw:D.bwbase[m]||[],aw:[]}})))};
 }
 return {rows,importData:{factions,paths:Object.keys(D.paths),heroic:D.heroic,spells:D.spells,wither:D.spells.find(x=>x.startsWith('Wither (')),eq:{troop:sorted(Object.keys(D.eq.troop)),hero:sorted([...Object.keys(D.eq.heroHi),...Object.keys(D.eq.heroLo),...Object.keys(D.creatures)])},minor:D.minor,injuries:D.injuries,wanderers:D.wanderers,pathRules:sorted(Object.values(D.paths).flat()),gear:sorted(Object.values(D.wg).flatMap(Object.keys))}};
})())`,context,{timeout:5000}));
function write(name,value){
 const output='// Generated from the patched application catalogue. Do not edit by hand.\nexport default '+JSON.stringify(value)+';\n';
 const dst=path.join(root,'src',name+'.mjs');
 if(process.argv.includes('--check')){if(fs.readFileSync(dst,'utf8')!==output)throw Error(name+' out of date')}else fs.writeFileSync(dst,output);
}
write('campaign-story-starter-data',out.rows);
write('campaign-story-import-data',out.importData);
// Reuse the offline backup's history schema verbatim, without its UI or data
// storage. Only the custom-scenario dependency is changed to an ESM import.
const storage=fs.readFileSync(path.join(root,'www/js/state-storage.js'),'utf8').replace(/\r\n/g,'\n');
const history=storage.match(/function validateCampaignData\(d\)\{[\s\S]*?\n\}\n\nfunction importText\(/)?.[0];
if(!history)throw Error('Missing portable history validator');
const generated="// Generated from state-storage.js validateCampaignData.\nimport customScenarios from '../www/js/custom-scenarios.js';\nexport "+history.replace(/\n\nfunction importText\($/,'').replaceAll('window.BCCustomScenarios','customScenarios')+'\n';
const dst=path.join(root,'src/campaign-story-import-history.mjs');
if(process.argv.includes('--check')){if(fs.readFileSync(dst,'utf8')!==generated)throw Error('History validator out of date')}else fs.writeFileSync(dst,generated);
