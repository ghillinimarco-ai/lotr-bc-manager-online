const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),ctx=vm.createContext({window:{}});
const read=name=>fs.readFileSync(path.join(root,'www/js',name+'.js'),'utf8');
for(const name of ['advancement-data','advancement-promotions'])vm.runInContext(fs.readFileSync(path.join(root,'www/js',name+'.js'),'utf8'),ctx,{filename:name,timeout:5000});
const tables=JSON.parse(vm.runInContext('JSON.stringify({paths:window.BCAdvancementData.paths,promotions:window.BCPromotionData})',ctx));
const equip=read('roster-extensions'),init=read('company-init');
for(const key of ['IC_W','IC_E','IC_T','GOLD_EQ']){const raw=equip.match(new RegExp('var '+key+'=(\\{[^;]+\\});'))?.[1];if(!raw)throw Error('Missing '+key);tables[key]=JSON.parse(raw)}
const recruitment=init.match(/window\.BCRecruitmentData\s*=\s*(\{[\s\S]*?\n\});/)?.[1];if(!recruitment)throw Error('Missing recruitment tables');
const rec=JSON.parse(recruitment);tables.recruitment=Object.fromEntries(Object.entries(rec.tables).map(([k,v])=>[k,Math.min(v[0],rec.special[k]?.[1]??v[0])]));
const value=JSON.stringify(tables);
const out='// Generated from the approved advancement tables.\nexport default '+value+';\n',dst=path.join(root,'src/campaign-story-transition-data.mjs');
if(process.argv.includes('--check')){if(fs.readFileSync(dst,'utf8')!==out)throw Error('Narrative transition tables out of date')}else fs.writeFileSync(dst,out);
