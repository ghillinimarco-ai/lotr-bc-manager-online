const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../www/js/campaign-demo.js'),C=require('../www/js/campaign-company.js');
const P='demo-player-1',Q='demo-player-2';
function fixture(settings={}){const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};let i=0;const a=(actor=D.OWNER,device='A',online=true)=>D.adapter(storage,{actor,device,online,uuid:()=>String(++i),now:()=>new Date(0).toISOString(),makeCode:()=> (++i).toString(16).padStart(32,'0').toUpperCase()});const owner=a(),c=owner.create({name:'Test',entry:'direct',companyApproval:false,...settings});const join=(p=P,kind='player')=>a(p).join(owner.invite(c.id,kind).code);join();const player=a(P),reg=(opts={kind:'new',name:'Ronda',faction:'Fazione demo'})=>player.enrollCompany(c.id,opts);return {a,owner,c,join,player,reg,storage};}
test('legacy registry migrated lazily',()=>{const f=fixture();let db=JSON.parse(f.storage.getItem(D.KEY));delete db.personal;delete db.drafts;delete db.cache;delete db.campaigns[0].companies;f.storage.setItem(D.KEY,JSON.stringify(db));assert.equal(f.reg().revision,1);assert.equal(f.player.personalList().length,2)});
test('initial snapshot independent and points zero',()=>{const f=fixture(),x=f.reg();assert.equal(x.campaignPoints,0);assert.equal(x.revision,1);assert.equal(x.state,'approved');assert.equal(x.roster.name,'Ronda')});
test('single admitted company per player',()=>{const f=fixture();f.reg();assert.throws(()=>f.reg())});
test('personal copy independence both directions',()=>{const f=fixture(),v=f.player.personalList()[1],x=f.reg({kind:'personal',sourceId:v.id});f.player.personalRename(v.id,'New personal');assert.equal(f.player.companyView(f.c.id,x.id).name,'Custodi della Valle');f.player.saveDraft(f.c.id,x.id,'New campaign',1);f.player.syncDraft(f.c.id,x.id);assert.equal(f.player.personalList()[1].roster.name,'New personal')});
test('new only disallows veteran',()=>{const f=fixture({companies:'new'});assert.throws(()=>f.reg({kind:'personal',sourceId:f.player.personalList()[1].id}));assert.equal(f.reg({kind:'personal',sourceId:f.player.personalList()[0].id}).state,'approved')});
test('existing only disallows new',()=>{const f=fixture({companies:'existing'});assert.throws(()=>f.reg());assert.throws(()=>f.reg({kind:'personal',sourceId:f.player.personalList()[0].id}));assert.equal(f.reg({kind:'personal',sourceId:f.player.personalList()[1].id}).state,'approved')});
test('founder organizer cannot enroll',()=>{const f=fixture();assert.throws(()=>f.owner.enrollCompany(f.c.id,{kind:'new',name:'X',faction:'Y'}))});
test('observer cannot enroll; outsider cannot read',()=>{const f=fixture({spectators:true});f.join(Q,'observer');assert.throws(()=>f.a(Q).enrollCompany(f.c.id,{kind:'new',name:'X',faction:'Y'}));assert.throws(()=>f.a('demo-player-3').companyList(f.c.id))});
test('pending company must be approved and cannot export',()=>{const f=fixture({companyApproval:true}),x=f.reg();assert.equal(x.state,'pending');assert.throws(()=>f.player.exportCompany(f.c.id,x.id));f.owner.decideCompany(f.c.id,x.id,true);assert.equal(f.player.companyView(f.c.id,x.id).state,'approved')});
test('self approval denied and other admin may approve',()=>{const f=fixture({companyApproval:true,founderPlayer:true});const x=f.owner.enrollCompany(f.c.id,{kind:'new',name:'X',faction:'Y'});assert.throws(()=>f.owner.decideCompany(f.c.id,x.id,true));f.owner.setAdmin(f.c.id,P,true);f.player.decideCompany(f.c.id,x.id,true);assert.equal(f.owner.companyView(f.c.id,x.id).state,'approved')});
test('rejection with reason permits resubmission',()=>{const f=fixture({companyApproval:true}),x=f.reg();assert.throws(()=>f.owner.decideCompany(f.c.id,x.id,false,''));f.owner.decideCompany(f.c.id,x.id,false,'Regolamento');assert.equal(f.player.companyView(f.c.id,x.id).reason,'Regolamento');assert.notEqual(f.reg().id,x.id)});
test('visibility summary excludes roster and units',()=>{const f=fixture({visibility:'summary'}),x=f.reg();f.join(Q);const v=f.a(Q).companyView(f.c.id,x.id);assert.equal(v.name,'Ronda');assert.equal(v.roster,undefined);assert.equal(v.units,undefined);assert.deepEqual(f.a(Q).get(f.c.id).companies,[])});
test('visibility middle only unit identity',()=>{const f=fixture({visibility:'middle'}),x=f.reg();f.join(Q);const v=f.a(Q).companyView(f.c.id,x.id);assert.equal(v.units.length,3);assert.equal(v.units[0].xp,undefined);assert.equal(v.roster,undefined)});
test('visibility full includes game data but no private notes / image',()=>{const f=fixture({visibility:'full'}),x=f.reg();f.join(Q);const v=f.a(Q).companyView(f.c.id,x.id);assert.ok(v.roster.data.h);assert.equal(v.journal,undefined);assert.equal(v.roster.data.notes,undefined)});
test('pending roster visible only to owner or admin',()=>{const f=fixture({companyApproval:true}),x=f.reg();f.join(Q);assert.throws(()=>f.a(Q).companyView(f.c.id,x.id));assert.ok(f.owner.companyView(f.c.id,x.id).roster);assert.equal(f.a(Q).companyList(f.c.id).length,0)});
test('snapshot strips images, notes, transient state and separates history',()=>{let a=C.starter('X','Y');a.data.notes='secret';a.data.h[0].img='data:image/png;base64,abc';a.data.sc=[2,3];a.data.campaignHistory=[{id:'prev'}];const v=C.snapshot(a);assert.equal(v.data.notes,undefined);assert.equal(v.data.h[0].img,undefined);assert.equal(v.data.sc,undefined);assert.equal(v.data.campaignHistory,undefined);assert.equal(v.prior.battles[0].id,'prev');assert.equal(a.data.notes,'secret')});
test('invalid and unfinished snapshots rejected',()=>{let a=C.starter('X','Y');a.data.adv={};assert.throws(()=>C.snapshot(a));delete a.data.adv;a.data.h[0].g={bw:[{}]};assert.throws(()=>C.snapshot(a));});
test('portable file import separate and sanitized',()=>{const f=fixture();const a=C.starter('Imported','X',true);a.data.notes='secret';const v=f.player.importPersonal(JSON.stringify({app:'lotr-bc-roster',version:1,armies:[a]}));assert.equal(v.roster.data.notes,undefined);assert.equal(f.reg({kind:'personal',sourceId:v.id}).name,'Imported');assert.throws(()=>f.player.importPersonal('{}'))});
test('previous concluded campaign import allowed and independent',()=>{const f=fixture(),x=f.reg();f.owner.transition(f.c.id,'concluded');const second=f.owner.create({name:'Second',entry:'direct',companyApproval:false,importPrevious:true});f.player.join(f.owner.invite(second.id,'player').code);assert.equal(f.player.previousList(second.id).length,1);const v=f.player.enrollCompany(second.id,{kind:'previous',sourceId:x.id});assert.notEqual(v.id,x.id);assert.equal(v.campaignPoints,0)});
test('previous active or disallowed import denied',()=>{const f=fixture(),x=f.reg();const second=f.owner.create({name:'Second',entry:'direct',importPrevious:false});f.player.join(f.owner.invite(second.id,'player').code);assert.throws(()=>f.player.enrollCompany(second.id,{kind:'previous',sourceId:x.id}));});
test('download A and recover online B independently',()=>{const f=fixture(),x=f.reg();assert.throws(()=>f.a(P,'B',false).companyView(f.c.id,x.id));f.player.companyView(f.c.id,x.id);assert.equal(f.a(P,'A',false).companyView(f.c.id,x.id).revision,1);assert.equal(f.a(P,'B').companyView(f.c.id,x.id).revision,1);assert.equal(f.a(P,'B',false).companyView(f.c.id,x.id).revision,1)});
test('draft offline stays local to device and user',()=>{const f=fixture(),x=f.reg();f.player.companyView(f.c.id,x.id);const a=f.a(P,'A',false);a.saveDraft(f.c.id,x.id,'Offline',1);assert.equal(f.a(P,'B').getDraft(f.c.id,x.id),null);assert.equal(f.player.companyView(f.c.id,x.id).name,'Ronda');assert.throws(()=>a.syncDraft(f.c.id,x.id));});
test('online sync increments revision once and clears draft',()=>{const f=fixture(),x=f.reg();f.player.companyView(f.c.id,x.id);f.player.saveDraft(f.c.id,x.id,'New',1);assert.equal(f.player.syncDraft(f.c.id,x.id),'applied');assert.equal(f.player.companyView(f.c.id,x.id).revision,2);assert.equal(f.player.getDraft(f.c.id,x.id),null);assert.throws(()=>f.player.syncDraft(f.c.id,x.id))});
test('two device conflict preserves non-overwritten draft',()=>{const f=fixture(),x=f.reg(),b=f.a(P,'B');f.player.companyView(f.c.id,x.id);b.companyView(f.c.id,x.id);f.player.saveDraft(f.c.id,x.id,'A',1);b.saveDraft(f.c.id,x.id,'B',1);assert.equal(b.syncDraft(f.c.id,x.id),'applied');assert.equal(f.player.syncDraft(f.c.id,x.id),'conflict');assert.equal(f.player.getDraft(f.c.id,x.id).name,'A');assert.equal(f.player.companyView(f.c.id,x.id).name,'B');f.player.discardDraft(f.c.id,x.id);assert.equal(f.player.getDraft(f.c.id,x.id),null)});
test('revision operation idempotency',()=>{let c={revision:1,roster:{name:'A'},journal:[]};assert.equal(C.changeName(c,'B',1,'op','now'),'applied');assert.equal(C.changeName(c,'X',1,'op','now'),'already-applied');assert.equal(c.roster.name,'B')});
test('other participant cannot draft, export or friendly',()=>{const f=fixture(),x=f.reg();f.join(Q);const q=f.a(Q);assert.throws(()=>q.saveDraft(f.c.id,x.id,'X',1));assert.throws(()=>q.exportCompany(f.c.id,x.id));assert.throws(()=>q.friendly(f.c.id,x.id))});
test('concluded frozen; personal export allowed',()=>{const f=fixture(),x=f.reg();f.player.companyView(f.c.id,x.id);f.owner.transition(f.c.id,'concluded');assert.throws(()=>f.player.saveDraft(f.c.id,x.id,'X',1));assert.equal(f.player.exportCompany(f.c.id,x.id).roster.name,'Ronda')});
test('export distinct and cannot mutate campaign',()=>{const f=fixture(),x=f.reg();const v=f.player.exportCompany(f.c.id,x.id);f.player.personalRename(v.id,'Personal');assert.equal(f.player.companyView(f.c.id,x.id).name,'Ronda');assert.notEqual(v.id,x.id)});
test('friendly copy progress never official',()=>{const f=fixture(),x=f.reg();const tmp=f.player.friendly(f.c.id,x.id);tmp.roster.data.h[0].xp=99;assert.equal(f.player.companyView(f.c.id,x.id).roster.data.h[0].xp,'');assert.equal(f.player.companyView(f.c.id,x.id).revision,1)});
test('artwork local by player/device and excluded from export',()=>{const f=fixture(),x=f.reg(),img='data:image/png;base64,AAAA';f.player.artwork(f.c.id,x.id,img);assert.equal(f.a(P,'B').artwork(f.c.id,x.id),'');assert.equal(f.player.artwork(f.c.id,x.id),img);assert(!JSON.stringify(f.player.exportCompany(f.c.id,x.id)).includes(img));assert.throws(()=>f.player.artwork(f.c.id,x.id,'data:image/svg+xml;base64,AAAA'))});
test('expulsion invalidates cache access and draft',()=>{const f=fixture(),x=f.reg();f.player.companyView(f.c.id,x.id);f.owner.expel(f.c.id,P,'Test');assert.throws(()=>f.a(P,'A',false).companyView(f.c.id,x.id));assert.throws(()=>f.player.syncDraft(f.c.id,x.id))});

// Real friendly-engine adapter: verify source roster immutability and the
// same real database used by the game. UI is additionally tested in-browser.
const F=require('../www/js/campaign-friendly.js'),fs=require('node:fs'),vm=require('node:vm');
const gameDatabase=vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../www/js/database.js'),'utf8')+'\nD');
test('real Minas Tirith starter is six independent profiles with known faction',()=>{
  const roster=C.starter('Sentinelle','Minas_Tirith'),original=JSON.stringify(roster);
  const x=F.prepare({temporary:true,sourceRevision:1,roster},gameDatabase);
  assert.equal(x.legacy,false);assert.equal(x.db.list[0].data.h.length,3);assert.equal(x.db.list[0].data.t.length,3);
  assert.equal(x.db.list[0].data.bc,'Minas_Tirith');assert.equal(x.db.list[0].data.h[0].g.sp.length,5);
  x.db.list[0].data.h[0].xp=100;x.db.list[0].data.infl=12;assert.equal(JSON.stringify(roster),original);
});
test('legacy fake profiles mapped only on disposable copy with real stats and equipment',()=>{
  const roster=C.starter('A','Vecchia demo'),before=JSON.stringify(roster),x=F.prepare({temporary:true,sourceRevision:1,roster},gameDatabase);
  assert.equal(x.legacy,true);assert.equal(x.db.list[0].data.bc,'Minas_Tirith');assert.ok(gameDatabase.profiles[x.db.list[0].data.h[0].model]);assert.deepEqual(x.db.list[0].data.h[0].mfw,[1,1,1]);assert.equal(JSON.stringify(roster),before);
});
test('unknown faction and model rejected, never silently remapped real imports',()=>{
  const roster=C.starter('A','Minas_Tirith');roster.data.h[0].model='Unknown model';
  assert.throws(()=>F.prepare({temporary:true,sourceRevision:1,roster},gameDatabase),/Profilo non riconosciuto/);
  const bad=C.starter('A','Minas_Tirith');bad.data.bc='Unknown faction';
  assert.throws(()=>F.prepare({temporary:true,sourceRevision:1,roster:bad},gameDatabase),/Fazione/);
});
test('friendly adapter refuses official, unfinished and invalid revision payloads',()=>{
  const roster=C.starter('A','Minas_Tirith');
  assert.throws(()=>F.prepare({temporary:false,sourceRevision:1,roster},gameDatabase));
  assert.throws(()=>F.prepare({temporary:true,sourceRevision:null,roster},gameDatabase));
  roster.data.adv={active:true};assert.throws(()=>F.prepare({temporary:true,sourceRevision:1,roster},gameDatabase));
});
test('memory-only storage never shares data between sessions',()=>{
  const first=F.memoryStorage(),second=F.memoryStorage();first.setItem('lotr_bc_online_v2','private sandbox');
  assert.equal(first.getItem('lotr_bc_online_v2'),'private sandbox');assert.equal(second.getItem('lotr_bc_online_v2'),null);
  first.clear();assert.equal(first.length,0);
});
test('friendly sandbox has no same-origin, network connection or official cloud module',()=>{
  const html=fs.readFileSync(require('node:path').join(__dirname,'../www/campaign-friendly.html'),'utf8');
  const ui=fs.readFileSync(require('node:path').join(__dirname,'../www/js/campaign-ui.js'),'utf8');
  assert.match(html,/connect-src 'none'/);assert.match(html,/worker-src 'none'/);
  assert.match(ui,/sandbox="allow-scripts"/);assert.doesNotMatch(ui,/sandbox="[^"]*allow-same-origin/);
  assert.ok(F.modules.includes('battle'));assert.ok(F.modules.includes('post-battle'));assert.ok(F.modules.includes('online-setup'));assert.ok(!F.modules.some(x=>x!=='online-setup'&&/account|online|storage-bootstrap|save-local/.test(x)));
});
