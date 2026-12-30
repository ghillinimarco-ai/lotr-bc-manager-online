/* Compile the official faction IDs directly from the app's SIDES catalogue.
 * No runtime eval, guessing based on faction label, or user input. */
const fs=require('node:fs'),path=require('node:path');
function compile(source){
 const m=source.match(/^var SIDES=(\{[\s\S]*?\});\s*$/m);
 if(!m)throw Error('Missing canonical SIDES JSON literal');
 const catalogue=JSON.parse(m[1]);
 if(Object.keys(catalogue).sort().join(',')!=='Bene,Male')throw Error('Unexpected factions catalogue');
 const entries=[];
 for(const [label,side] of [['Bene','good'],['Male','evil']]){
  for(const ids of Object.values(catalogue[label])){
   if(!Array.isArray(ids)||!ids.length)throw Error('Invalid faction group');
   for(const id of ids){if(typeof id!=='string'||!/^[A-Za-z0-9_]+$/.test(id)||entries.some(([x])=>x===id))throw Error('Invalid or duplicate faction ID');entries.push([id,side]);}
  }
 }
 return '// Generated from www/js/company-init.js SIDES — do not edit.\nexport default Object.freeze('+JSON.stringify(Object.fromEntries(entries.sort(([a],[b])=>a<b?-1:a>b?1:0)))+');\n';
}
if(require.main===module){
 const root=path.resolve(__dirname,'..'),generated=compile(fs.readFileSync(path.join(root,'www/js/company-init.js'),'utf8')),dest=path.join(root,'src/campaign-story-sides.mjs');
 fs.writeFileSync(dest,generated);console.log('Narrative faction catalogue generated.');
}
module.exports={compile};
