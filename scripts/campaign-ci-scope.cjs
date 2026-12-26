'use strict';
const {execFileSync}=require('node:child_process');
const fs=require('node:fs');

// Every unknown path, removal, critical/shared code or uncertain base => full.
// Only permit independently tested domain modules and campaign presentation.
const domain=new Set([
  'www/js/campaign-rule-presets.js',
  'scripts/test-campaign-rule-presets.cjs'
]);
const presentation=new Set(['www/css/campaign.css','www/css/campaign-friendly.css']);
const tests=new Set([
  'scripts/test-campaign-core.mjs','scripts/test-campaign-demo.cjs',
  'scripts/test-campaign-members.cjs','scripts/test-campaign-qr.cjs',
  'scripts/test-campaign-company.cjs','scripts/test-campaign-friendly-bridge.cjs',
  'scripts/test-campaign-offline.cjs','scripts/test-campaign-ranking.cjs'
]);
const docs=p=>p.startsWith('docs/')||p==='README.md'||p==='CHANGELOG.md';
function classify({ref,event,basePassed,changes}){
  if(ref!=='refs/heads/feature/campaign-step24'||event!=='push'||!basePassed||!Array.isArray(changes)||!changes.length)return 'full';
  let ui=false,known=false;
  for(const [status,path] of changes){
    if(!['A','M'].includes(status)||typeof path!=='string')return 'full';
    if(docs(path))continue;
    if(presentation.has(path)){ui=true;known=true;continue;}
    if(domain.has(path)||tests.has(path)){known=true;continue;}
    return 'full';
  }
  return !known?'full':ui?'campaign-ui':'campaign-domain';
}
function select(env=process.env){
  try{
    if(env.GITHUB_REF!=='refs/heads/feature/campaign-step24'||env.GITHUB_EVENT_NAME!=='push')return 'full';
    const payload=JSON.parse(fs.readFileSync(env.GITHUB_EVENT_PATH,'utf8'));
    const before=payload.before,after=env.GITHUB_SHA;
    if(payload.forced||payload.created||payload.deleted||!(/^[a-f0-9]{40}$/.test(before)&&/^[a-f0-9]{40}$/.test(after))||before===after||/^0+$/.test(before))return 'full';
    const run=(cmd,args)=>execFileSync(cmd,args,{encoding:'utf8',timeout:30000,stdio:['ignore','pipe','pipe']});
    run('git',['merge-base','--is-ancestor',before,after]);
    const url='repos/'+env.GITHUB_REPOSITORY+'/actions/workflows/pages.yml/runs?head_sha='+before+'&branch=feature%2Fcampaign-step24&per_page=10';
    const runs=JSON.parse(run('gh',['api',url])).workflow_runs;
    const basePassed=Array.isArray(runs)&&runs.length>0&&runs[0].head_sha===before&&runs[0].conclusion==='success';
    const raw=run('git',['diff','--name-status','--no-renames','-z',before,after]).split('\0');
    if(raw.pop()!==''||raw.length%2)return 'full';
    const changes=[];for(let i=0;i<raw.length;i+=2)changes.push([raw[i],raw[i+1]]);
    return classify({ref:env.GITHUB_REF,event:env.GITHUB_EVENT_NAME,basePassed,changes});
  }catch(error){console.error('Scope uncertain; full suite required:',error.message);return 'full';}
}
if(require.main===module)console.log(select());
module.exports={classify,select};
