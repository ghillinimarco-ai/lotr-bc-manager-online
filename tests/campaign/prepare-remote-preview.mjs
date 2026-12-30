import fs from 'node:fs';
import path from 'node:path';
import {buildSync} from 'esbuild';
const target=process.argv[2];
if(!target||path.resolve(target)===path.resolve('www')||path.resolve(target)===path.resolve('.'))throw Error('Passare una cartella di build separata.');
const base=path.resolve(target);
if(!fs.existsSync(path.join(base,'index.html')))throw Error('Candidata PWA mancante.');
const config=fs.readFileSync('tests/campaign/online-test-config.js','utf8');
if(!config.includes('lotr-bc-campaign-test-default-rtdb.europe-west1.firebasedatabase.app'))throw Error('Ambiente di test non valido.');
fs.writeFileSync(path.join(base,'js/online-config.js'),config);
const index=path.join(base,'index.html');
let html=fs.readFileSync(index,'utf8');
html=html.replace('</body>','<div id="bcCampaignTestBanner" style="position:fixed;bottom:0;left:0;z-index:1000;background:#342b19;color:#fff4d8;padding:3px 7px;font:12px system-ui;pointer-events:none">COLLAUDO CAMPAGNA · ACCOUNT DI TEST</div></body>');
fs.writeFileSync(index,html);
const manifestFile=path.join(base,'manifest.webmanifest');
const manifest=JSON.parse(fs.readFileSync(manifestFile,'utf8'));
manifest.name='BC Manager — Test campagna';manifest.short_name='BC Test';fs.writeFileSync(manifestFile,JSON.stringify(manifest,null,2)+'\n');
console.log('Preview isolated from production Firebase configuration.');

// N1 lab is present only in the isolated preview, not production/APK.
for(const filename of ['narrative-lab.html','narrative-lab.js','narrative-fixtures.js'])fs.copyFileSync(path.join('tests/campaign',filename),path.join(base,filename));
if(!fs.existsSync(path.join(base,'js/campaign-narrative.js')))throw Error('Modello narrativo N1 mancante.');

// N3B diagnostics only, never included in official/APK output.
for(const filename of ['story-probe.html','story-probe-start.js','story-probe.css'])fs.copyFileSync(path.join('tests/campaign',filename),path.join(base,filename));

// Standalone classic IIFE for mobile browsers; no dependency on a cached SDK module.
buildSync({entryPoints:['tests/campaign/story-probe.js'],bundle:true,format:'iife',platform:'browser',target:'es2020',minify:true,outfile:path.join(base,'story-probe-mobile.js')});
// Diagnostics require network and must never be redirected to cached index.html.
const sw=path.join(base,'sw.js');let source=fs.readFileSync(sw,'utf8');const nav="if(request.mode==='navigate'){";if(!source.includes(nav))throw Error('Gestore navigazione PWA inatteso.');source=source.replace(nav,"if(request.mode==='navigate'&&url.pathname===new URL('story-probe.html',SCOPE).pathname)return;\n\n    "+nav);fs.writeFileSync(sw,source);

// N3C3A UI only in the isolated preview; no official HTML changes.
const mainHtml=fs.readFileSync(index,'utf8');
const cloudTag='<script src="js/campaign-cloud-ui.js"></script>';
if(!mainHtml.includes(cloudTag))throw Error('Punto di integrazione campagne mancante.');
fs.writeFileSync(index,mainHtml.replace(cloudTag, '<script src="js/custom-scenarios.js"></script>\n<script src="js/campaign-narrative.js"></script>\n<script src="js/campaign-narrative-online.js"></script>\n'+cloudTag));
if(!fs.existsSync(path.join(base,'js/campaign-narrative-online.js')))throw Error('UI narrativa mancante.');
const cache=fs.readFileSync(sw,'utf8');
const anchor="    'js/campaign-narrative.js',";
if(!cache.includes(anchor))throw Error('Cache narrativa mancante.');
fs.writeFileSync(sw,cache.replace(anchor,anchor+"\n    'js/campaign-narrative-online.js',"));
