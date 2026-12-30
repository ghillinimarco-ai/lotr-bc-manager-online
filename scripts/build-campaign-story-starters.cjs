const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const src=fs.readFileSync(path.join(root,'www/js/company-init.js'),'utf8');
const read=n=>JSON.parse(src.match(new RegExp('var '+n+'=(\\{[\\s\\S]*?\\});'))[1]);
const PR=read('PR'),ORO=read('ORO'),PRU=read('PRU'),BW=read('BW'),B=read('B');
const gear={...B,...BW};
if(gear['Rivendell Warrior with Elf bow'])gear['High Elf Warrior with Elf bow']=gear['Rivendell Warrior with Elf bow'];
const rows={};
for(const id of Object.keys(ORO).sort()){
 const units=PRU[id]||PR[id][1].split(';').map(s=>{const [m,n]=s.split(':');return[m,Number(n)]});
 rows[id]={gold:ORO[id],units:units.map(([m,n])=>{return[m,n,gear[m]?gear[m].split('|').filter(Boolean).slice(0,6):null]})};
}
const value='// Generated from the existing offline preset, gold and wargear tables.\nexport default '+JSON.stringify(rows)+';\n';
const dst=path.join(root,'src/campaign-story-starter-data.mjs');
if(process.argv.includes('--check')){if(fs.readFileSync(dst,'utf8')!==value)throw Error('Starter catalogue out of date')}else fs.writeFileSync(dst,value);
