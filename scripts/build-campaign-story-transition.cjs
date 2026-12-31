const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),ctx=vm.createContext({window:{}});
for(const name of ['advancement-data','advancement-promotions'])vm.runInContext(fs.readFileSync(path.join(root,'www/js',name+'.js'),'utf8'),ctx,{filename:name,timeout:5000});
const value=vm.runInContext('JSON.stringify({paths:window.BCAdvancementData.paths,promotions:window.BCPromotionData})',ctx);
const out='// Generated from the approved advancement tables.\nexport default '+value+';\n',dst=path.join(root,'src/campaign-story-transition-data.mjs');
if(process.argv.includes('--check')){if(fs.readFileSync(dst,'utf8')!==out)throw Error('Narrative transition tables out of date')}else fs.writeFileSync(dst,out);
