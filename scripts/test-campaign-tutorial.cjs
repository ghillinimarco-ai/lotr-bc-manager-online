'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({});ctx.window=ctx;
for(const name of ['tutorial-chapters','tutorial-campaign','tutorial-progress','tutorial-guard'])vm.runInContext(fs.readFileSync('www/js/'+name+'.js','utf8'),ctx);
const {BCTutorialChapters:chapters,BCTutorialLessons:lessons,BCTutorialCampaign:demo,BCTutorialGuard:guard}=ctx;
const ids=Array.from(chapters,c=>c.id);
test('eleven cards have distinct local illustrations already precached',()=>{
 assert.deepEqual(ids,['company','characters','battle','aftermath','advancement','recruitment','campaign','online','account','campaign-player','campaign-admin']);
 const sw=fs.readFileSync('www/sw.js','utf8');assert.equal(new Set(chapters.map(c=>c.image)).size,11);
 for(const c of chapters){assert.ok(fs.existsSync('www/assets/images/'+c.image));assert.ok(sw.includes("'assets/images/"+c.image+"'"))}
 assert.ok(sw.includes("'js/tutorial-campaign.js'"));
});
test('unfinished lessons are isolated previews, not full course chapters',()=>{
 assert.equal(chapters.filter(c=>c.ready).length,9);
 assert.equal(demo.previewAllowed('campaign-player'),false);
 ctx.BCCampaignTestEntry={enabled:()=>false};assert.equal(demo.previewAllowed('campaign-admin'),false);
 ctx.BCCampaignTestEntry={enabled:()=>true};assert.equal(demo.previewAllowed('campaign-player'),true);assert.equal(demo.previewAllowed('campaign-admin'),true);assert.equal(demo.previewAllowed('account'),false);
});
test('preview steps are deterministic and authorize exactly one fictional action',()=>{
 for(const id of Array.from(demo.ids)){
  const lesson=lessons[id];assert.equal(lesson.length,5);
  for(const s of lesson){
   const html=demo.html(id,s.campaignView);assert.equal(html,demo.html(id,s.campaignView));
   assert.ok(html.includes('simulazione locale'));assert.ok(!/data-cloud|data-story|https?:|<form|<input|onclick=/.test(html));
   if(s.task){
    assert.equal(s.campaignAction,'click');assert.equal((html.match(/data-tut-campaign-action/g)||[]).length,1);
    const target={closest:sel=>sel===s.sel?target:null},outside={closest:()=>null};
    const state={open:true,step:s,armed:true,eventType:'click'};
    assert.equal(guard.allowed(state,target),true);assert.equal(guard.allowed(state,outside),false);assert.equal(guard.allowed({...state,armed:false},target),false);
   }
  }
 }
 assert.equal(demo.html('account','home'),'');
 assert.ok(!demo.html('campaign-player','overview').includes('>Gestione<'));
 assert.ok(demo.html('campaign-admin','overview').includes('>Gestione<'));
});
test('previous nine learned chapters remain complete; previews cannot persist progress',()=>{
 const map=new Map(),storage={getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)};
 const old=ctx.BCTutorialProgressFactory(storage,chapters.slice(0,9));for(const id of ids.slice(0,9))assert.equal(old.complete(id),true);
 const before=JSON.stringify([...map]);const now=ctx.BCTutorialProgressFactory(storage,chapters);
 for(const id of ids.slice(0,9))assert.equal(now.status(id),'completed');
 for(const id of ids.slice(9))assert.equal(now.complete(id),false);
 assert.equal(JSON.stringify([...map]),before);assert.equal(now.summary().completed,9);
});
