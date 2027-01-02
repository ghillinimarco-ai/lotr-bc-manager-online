'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {createClient,validConfig}=require('../www/js/online-client.js');
const config={apiKey:'example-test-key',authDomain:'test.firebaseapp.com',projectId:'test',appId:'test-app',databaseURL:'https://test.europe-west1.firebasedatabase.app'};
const fail=()=>{throw Error('Network operation must not run');};

test('Unconfigured build has no network operations',async()=>{
    const c=createClient(null,fail,fail);
    assert.equal(c.snapshot().status,'unconfigured');
    assert.equal((await c.check()).status,'unconfigured');
});
test('Rejects partial and non-Firebase configuration',()=>{
    assert.ok(validConfig(config));
    assert.ok(!validConfig({...config,apiKey:''}));
    assert.ok(!validConfig({...config,databaseURL:'https://unrelated.example'}));
    assert.ok(!validConfig({...config,databaseURL:'http://test.firebaseio.com'}));
});
test('Offline skips SDK and anonymous authentication',async()=>{
    const c=createClient(config,fail,()=>false);
    assert.equal((await c.check()).status,'offline');
});
test('Configured startup is local, user action runs one shared diagnostic',async()=>{
    const changes=[];let calls=0;
    const c=createClient(config,async()=>({testConnection:async value=>{calls++;assert.equal(value,config);}}),()=>true,state=>changes.push(state.status));
    assert.equal(c.snapshot().status,'idle');
    assert.equal(calls,0);
    const first=c.check(),second=c.check();
    assert.equal(first,second);
    assert.equal((await first).status,'verified');
    assert.equal(calls,1);
    assert.deepEqual(changes,['checking','verified']);
});
test('SDK and auth errors do not prevent local play and can be retried',async()=>{
    let calls=0;
    const c=createClient(config,async()=>{if(++calls===1)throw Error('SDK unavailable');return {testConnection:async()=>{}};},()=>true);
    assert.equal((await c.check()).status,'failed');
    assert.equal((await c.check()).status,'verified');
});
test('Rejected Firebase connection is not displayed as verified',async()=>{
    const c=createClient(config,async()=>({testConnection:async()=>{throw Error('permission denied');}}),()=>true);
    assert.equal((await c.check()).status,'failed');
});
test('Database rules deny generic access and allow diagnostic only for own UID',()=>{
    const rules=JSON.parse(fs.readFileSync('database.rules.json')).rules;
    assert.equal(rules['.read'],false);
    assert.equal(rules['.write'],false);
    assert.deepEqual(Object.keys(rules),['.read','.write','accountBackups','connectionChecks','rooms']);
    assert.deepEqual(rules.connectionChecks,{'$uid':{'.read':'auth != null && auth.uid === $uid'}});
    assert.equal(JSON.parse(fs.readFileSync('firebase.json')).database.rules,'database.rules.json');
});
test('SDK uses Firebase auth and connection checks without a gameplay write',()=>{
    const src=fs.readFileSync('src/online-sdk.mjs','utf8');
    assert.match(src,/signInAnonymously\(auth\)/);
    assert.match(src,/\.info\/connected/);
    assert.match(src,/get\(ref\(database, 'connectionChecks\/' \+ uid\)\)/);
    assert.match(src,/finally\s*\{\s*goOffline\(database\)/);
});
test('PWA and Android build generate the same SDK and cache it in the Online shell',()=>{
    for(const workflow of ['pages','build-apk']){
        const yml=fs.readFileSync('.github/workflows/'+workflow+'.yml','utf8');
        assert.match(yml,/npm run build:online/);
        assert.match(yml,/npm run test:online/);
    }
    const sw=fs.readFileSync('www/sw.js','utf8');
    for(const asset of ['online-client.js','online-config.js','online-sdk.mjs'])assert.ok(sw.includes("'js/"+asset+"'"));
});

test('Online build targets only the dedicated Firebase project',()=>{
    const vm=require('node:vm');
    const context={window:{}};
    vm.runInNewContext(fs.readFileSync('www/js/online-config.js','utf8'),context);
    const config=context.window.BCOnlineConfig;
    assert.ok(validConfig(config));
    assert.equal(config.projectId,'lotr-bc-manager-online');
    assert.equal(config.authDomain,'lotr-bc-manager-online.firebaseapp.com');
    assert.equal(config.databaseURL,'https://lotr-bc-manager-online-default-rtdb.europe-west1.firebasedatabase.app');
    assert.equal(Object.keys(config).some(k=>/private|secret|password|token/i.test(k)),false);
});


const lobby=require('../www/js/online-lobby.js');
test('Invite codes are 16 characters, human-friendly and normalized',()=>{
    const code=lobby.generateCode(bytes=>{bytes.fill(31);return bytes;});
    assert.equal(code,'ZZZZZZZZZZZZZZZZ');
    assert.equal(lobby.normalizeCode('abcd-efgh-jkmn-pqrs'),'ABCDEFGHJKMNPQRS');
    assert.equal(lobby.normalizeCode('OOOO-LLLL-1111-2222'),'0000111111112222');
    assert.equal(lobby.normalizeCode('short'),null);
    assert.equal(lobby.normalizeCode('UUUU-UUUU-UUUU-UUUU'),null);
    assert.equal(lobby.pretty(code),'ZZZZ-ZZZZ-ZZZZ-ZZZZ');
});
test('Invite URLs stay on the Online PWA and prefill only valid codes',()=>{
    const code='ABCDEFGHJKMNPQRS';
    const link=new URL(lobby.inviteLink(code));
    assert.equal(link.origin,'https://ghillinimarco-ai.github.io');
    assert.equal(link.pathname,'/lotr-bc-manager-online/');
    assert.equal(lobby.inviteFromHash(link.hash),code);
    assert.equal(lobby.inviteFromHash('#bc-room=<script>'),null);
});
test('Lobby status distinguishes waiting, connected, disconnected and closed',()=>{
    assert.match(lobby.roomStatus({connected:true,guestJoined:false}),/attesa/i);
    assert.match(lobby.roomStatus({connected:true,guestJoined:true,hostOnline:true,guestOnline:true}),/Entrambi/);
    assert.match(lobby.roomStatus({connected:true,guestJoined:true,hostOnline:true,guestOnline:false}),/non è connesso/);
    assert.match(lobby.roomStatus({connected:false}),/riconnessione/);
    assert.match(lobby.roomStatus({closed:true}),/chiusa/);
});
test('Database rules restrict rooms to members, creation and atomic guest claim',()=>{
    const rules=JSON.parse(fs.readFileSync('database.rules.json')).rules;
    const room=rules.rooms.$roomId;
    assert.equal(rules.rooms['.read'],undefined);
    assert.match(room['.read'],/hostUid.*auth.uid.*guestUid.*auth.uid/);
    assert.match(room['.write'],/!data.exists\(\).*hostUid.*!newData.child\('guestUid'\).exists\(\)/);
    assert.match(room.guestUid['.write'],/!data.exists\(\) && newData.val\(\) === auth.uid/);
    assert.match(room.guestUid['.write'],/state'\).val\(\) === 'open'/);
    assert.equal(room.$other['.validate'],false);
    assert.match(room.state['.write'],/hostUid.*auth.uid.*'closed'/);
    assert.match(room.presence.$uid.$connection['.write'],/auth.uid === \$uid/);
    assert.equal(room.presence.$uid.$connection['.validate'],'newData.val() === true');
});
test('Lobby code preserves local flow and tutorial and uses protected presence',()=>{
    const battle=fs.readFileSync('www/js/battle.js','utf8');
    const ui=fs.readFileSync('www/js/online-lobby.js','utf8');
    const sdk=fs.readFileSync('src/online-sdk.mjs','utf8');
    assert.match(battle,/BCLobby\?\.isActive\(\)\)return BCLobby.html\(\)/);
    assert.match(ui,/isActive:\(\)=>active&&!root.__tutOpen/);
    assert.match(sdk,/await bounded\(onDisconnect\(presenceRef\).remove\(\)\)/);
    assert.ok(sdk.indexOf('onDisconnect(presenceRef).remove()')<sdk.indexOf('set(presenceRef, true)'));
    assert.match(sdk,/QRCode.toDataURL/);
});

const company=require('../www/js/online-company.js');
const sample={name:'Company A',faction:'Faction A',rating:100,hasWanderer:false};
test('Company projection shares only the four permitted summary fields',()=>{
    const result=company.makeSummary({...sample,name:'  Company A  ',roster:[{}],photos:['private'],armyId:'private',gold:10});
    assert.deepEqual(result,sample);
    assert.ok(Object.isFrozen(result));
    assert.equal(company.makeSummary({...sample,name:'a'.repeat(121)}).name.length,120);
    assert.equal(company.readSummary({...sample,roster:[]}),null);
    assert.deepEqual(company.readSummary(sample),sample);
});
test('Invalid ratings, fields and missing summaries are rejected',()=>{
    for(const value of [-1,1.5,NaN,Infinity,'100',1000001])assert.throws(()=>company.makeSummary({...sample,rating:value}));
    for(const patch of [{name:''},{faction:' '},{hasWanderer:1}])assert.throws(()=>company.makeSummary({...sample,...patch}));
    assert.equal(company.readSummary(null),null);
    assert.equal(company.readSummary({...sample,name:' padded '}),null);
    assert.ok(company.sameSummary(sample,{...sample}));
    assert.ok(!company.sameSummary(sample,{...sample,rating:101}));
});
test('Shared battle rating policy drives live summary comparison',()=>{
    const vm=require('node:vm');
    const source=fs.readFileSync('www/js/post-battle.js','utf8');
    const context={window:{}};
    vm.runInNewContext(source.slice(source.indexOf('var OPTS='),source.indexOf('var short=')),context);
    const policy=context.window.BCBattleRating;
    const compare=(rating,hasWanderer=false)=>company.compare({...sample,hasWanderer},{...sample,rating},policy);
    for(const [rating,count] of [[100,0],[114,0],[115,2],[129,2],[130,5],[169,5],[170,6]])assert.equal(compare(rating).options.length,count);
    assert.equal(compare(170,true).options.length,5);
    assert.equal(compare(80).beneficiary,'guest');
    assert.equal(compare(115).beneficiary,'host');
    assert.equal(compare(114).beneficiary,null);
    assert.equal(company.compare(sample,null,policy),null);
});
test('Rules require own membership and validate exactly the four summary fields',()=>{
    const room=JSON.parse(fs.readFileSync('database.rules.json')).rules.rooms.$roomId;
    assert.match(room['.write'],/!newData.child\('companies'\).exists\(\)/);
    const member=room.companies.$uid;
    assert.match(member['.write'],/auth.uid === \$uid.*hostUid.*guestUid.*'open'.*newData.exists/);
    assert.deepEqual(Object.keys(member).filter(k=>!k.startsWith('.')&&!k.startsWith('$')).sort(),['faction','hasWanderer','name','rating']);
    assert.equal(member.$other['.validate'],false);
    assert.match(member.rating['.validate'],/% 1 === 0/);
});
test('Local persistence and pinned identity protect against unintended summary replacement',()=>{
    const ui=fs.readFileSync('www/js/online-lobby.js','utf8');
    const save=fs.readFileSync('www/js/state-storage.js','utf8');
    assert.match(ui,/local.armyId!==pinnedArmy/);
    assert.match(ui,/savedRoom&&local.armyId!==savedRoom.armyId/);
    assert.match(ui,/__tutOpen\|\|root.BCTutorialSandbox\?\.active/);
    assert.match(ui,/rating:rH\(\)\+rT\(\)\+rW\(\)/);
    assert.match(save,/save.lastError='';[\s\S]{1,250}BCLobby\?\.syncCompany/);
    assert.match(fs.readFileSync('www/sw.js','utf8'),/js\/online-company.js/);
});

test('Online branding is used by both launchers without changing app identity',()=>{
    const manifest=JSON.parse(fs.readFileSync('www/manifest.webmanifest','utf8'));
    const capacitor=JSON.parse(fs.readFileSync('capacitor.config.json','utf8'));
    const sw=fs.readFileSync('www/sw.js','utf8');
    const page=fs.readFileSync('.github/workflows/pages.yml','utf8');
    const apk=fs.readFileSync('.github/workflows/build-apk.yml','utf8');
    const html=fs.readFileSync('www/index.html','utf8');
    assert.equal(manifest.id,'/lotr-bc-manager-online/');
    assert.equal(capacitor.appId,'it.ghillinimarco.bcmanager.online');
    assert.deepEqual(manifest.icons.map(i=>i.src),['icon-online-192.png','icon-online-512.png']);
    for(const size of [180,192,512]){
        assert.ok(sw.includes("'icon-online-"+size+".png'"));
        assert.ok(page.includes('icon-online-'+size+'.png'));
    }
    assert.ok(page.includes('site/icon-online-$s.png'));
    assert.ok(html.includes('rel="icon" type="image/png" sizes="192x192" href="icon-online-192.png"'));
    assert.ok(apk.includes('P=$((F * 86 / 100))'));
    assert.ok(apk.includes('ic_launcher_foreground.png'));
    const icon=fs.readFileSync('icon-only.png');
    assert.equal(icon.readUInt32BE(16),1024);
    assert.equal(icon.readUInt32BE(20),1024);
});

const setupUtils=require('../www/js/online-setup.js');
const setupId='a'.repeat(32);
test('Online scenario mapping uses the same 18 official scenarios and dice tables as local play',()=>{
    const source=fs.readFileSync('www/js/post-battle.js','utf8');
    const vm=require('node:vm');
    const context={window:{}};
    vm.runInNewContext(source.slice(source.indexOf('var SCENARIOS='),source.indexOf('var SCENARIO_GUIDES='))+
        source.slice(source.indexOf('function scenarioFromDice('),source.indexOf('function rewardState('))+'window.names=SCENARIOS.flat();window.fromDice=scenarioFromDice;',context);
    assert.equal(context.window.names.length,18);
    for(let table=1;table<=6;table++)for(let roll=1;roll<=6;roll++){
        const index=setupUtils.indexFromDice(table,roll);
        assert.equal(context.window.names[index-1],context.window.fromDice(table,roll));
        assert.equal(setupUtils.scenario(setupId,'dice',index,table,roll).index,index);
    }
    assert.throws(()=>setupUtils.scenario(setupId,'dice',1,5,6));
    assert.throws(()=>setupUtils.scenario(setupId,'manual',19));
    assert.equal(setupUtils.scenario(setupId,'none').index,0);
    const draws=[255,252,11];
    assert.equal(setupUtils.d6(b=>{b[0]=draws.shift();return b}),6);
});
test('Advantage details match the existing toolkit and Wanderer catalogues',()=>{
    const source=fs.readFileSync('www/js/post-battle.js','utf8');
    const kits=source.slice(source.indexOf('var KITS='),source.indexOf('var OPTS='));
    const vm=require('node:vm'), context={};vm.runInNewContext(kits,context);
    assert.deepEqual(setupUtils.kits,Object.keys(context.KITS));
    const data=fs.readFileSync('www/js/database.js','utf8');
    const match=data.match(/"wanderers":(\[[^\]]+\])/);
    assert.deepEqual(setupUtils.wanderers,JSON.parse(match[1]));
    for(const kit of setupUtils.kits)assert.equal(setupUtils.advantage(setupId,'tk',kit).detail,kit);
    assert.throws(()=>setupUtils.advantage(setupId,'wd','Other'));
    assert.throws(()=>setupUtils.advantage(setupId,'rr','extra'));
});
test('Preparation choices are immutable, double acknowledgement is versioned and Ambush follows the beneficiary',()=>{
    assert.deepEqual(setupUtils.choiceRoles({beneficiary:'guest'},{kind:'amb'}),{advantage:'guest',scenario:'guest'});
    assert.deepEqual(setupUtils.choiceRoles({beneficiary:'guest'},{kind:'rr'}),{advantage:'guest',scenario:'host'});
    assert.deepEqual(setupUtils.choiceRoles({beneficiary:null},null),{advantage:'host',scenario:'host'});
    const raw={version:1,id:setupId,advantage:setupUtils.advantage(setupId,'rr'),scenario:setupUtils.scenario(setupId,'manual',3),ready:{h:setupId,g:'b'.repeat(32)}};
    assert.equal(setupUtils.readSetup(raw,'h','g').locked,false);
    raw.ready.g=setupId;
    assert.equal(setupUtils.readSetup(raw,'h','g').locked,true);
    raw.scenario.id='b'.repeat(32);
    assert.equal(setupUtils.readSetup(raw,'h','g').locked,false);
    const room=JSON.parse(fs.readFileSync('database.rules.json')).rules.rooms.$roomId;
    assert.match(room.companies.$uid['.write'],/!root.child\('rooms'\).child\(\$roomId\).child\('setup'\).exists\(\)/);
    assert.match(room.setup.advantage['.write'],/!data.exists\(\)/);
    assert.match(room.setup.scenario['.write'],/!data.exists\(\)/);
    assert.match(room.setup.ready.$uid['.write'],/auth.uid === \$uid/);
    assert.equal(room.setup.$other['.validate'],false);
    assert.match(fs.readFileSync('www/js/online-lobby.js','utf8'),/state\.setup\)return/);
});

test('Shared clock uses authoritative timestamps and preserves elapsed time across pauses',()=>{
    const m=require('../www/js/online-match.js'),id='a'.repeat(32);
    let c=m.initial(id,'down',60000).clock;
    assert.equal(m.format(c,1000),'00:01:00');
    c=m.nextClock(c,'play',1000);
    assert.equal(m.format(c,6000),'00:00:55');
    c=m.nextClock(c,'pause',6000);
    assert.equal(m.elapsed(c,25000),5000);
    c=m.nextClock(c,'play',25000);
    assert.equal(c.acc,5000);
    assert.equal(m.elapsed(c,30000),10000);
    c=m.nextClock(c,'next',null);
    assert.equal(c.turn,2);assert.equal(c.start,25000);
    assert.equal(m.format(c,90000),'-00:00:10');
});
test('Shared match validates configuration, scores and generation',()=>{
    const m=require('../www/js/online-match.js'),id='b'.repeat(32),b=m.initial(id,'up',0);
    assert.deepEqual(m.read(b,id),{...b,finish:{},applied:{},dice:[]});
    assert.equal(m.read(b,'a'.repeat(32)),null);
    assert.equal(m.read({...b,hostScore:{rev:1,points:-1}},id),null);
    assert.throws(()=>m.initial(id,'down',12345));
    assert.throws(()=>m.nextScore(b.guestScore,-1));
    assert.deepEqual(m.nextScore(b.guestScore,1),{rev:1,points:1});
    assert.throws(()=>m.nextClock(b.clock,'prev',0));
    assert.throws(()=>m.nextClock(b.clock,'pause',0));
});

test('Online unit drafts start clean, preserve the original roster and persist only battle data',()=>{
    const api=require('../www/js/online-units.js');
    const base={bc:'Test',bvc:true,h:[{id:'one',model:'Hero',img:'data:large-image',bt:[0,0,0,0],bx:[true],kl:8,g:{tk:['old'],eq:[]}}],t:[{model:'Troop',g:{tk:[]}}],ex:{w:{bt:[0,0,0,0],img:'private-photo'}}};
    const before=JSON.stringify(base),d=api.initial('army',base);
    assert.ok(api.compatible(d,'army',base));assert.ok(!api.compatible(d,'another',base));
    assert.deepEqual(d.h[0].bt,[]);assert.ok(!JSON.stringify(d).includes('large-image'));assert.ok(!JSON.stringify(d).includes('private-photo'));
    const p=api.projection(base,d,{kind:'wd',wd:'Wandering Sage'});
    p.h[0].bt=[0,1,1,0];p.h[0].bx=[true,false,false,true];p.h[0].kl=2;p.ex.aw={bt:[1,1,1,0]};
    api.collect(p,d);const restored=api.projection(base,JSON.parse(JSON.stringify(d)),{kind:'wd',wd:'Wandering Sage'});
    assert.deepEqual(restored.h[0].bt,[0,1,1,0]);assert.equal(restored.h[0].kl,2);assert.equal(restored.ex.aw.bt[3],0);
    assert.equal(JSON.stringify(base),before);
    assert.ok(!api.compatible(d,'army',{...base,h:[{...base.h[0],model:'Different'}]}));
});
test('MVP and toolkit allocation are isolated, bounded and role-aware',()=>{
    const api=require('../www/js/online-units.js'),base={bc:'Test',h:[{model:'Hero',g:{tk:[]}}],t:[{model:'Troop',g:{tk:[]}},{model:'Absent',miss:true,g:{tk:[]}}]};
    const d=api.initial('army',base);
    assert.equal(api.selectedMvp(d,base),null);
    assert.ok(api.mvp(d,base,'h',0,true));assert.equal(api.selectedMvp(d,base),base.h[0]);assert.ok(api.mvp(d,base,'t',0,true));assert.equal(d.h[0].bx[3],false);assert.equal(d.t[0].bx[3],true);
    assert.equal(api.mvp(d,base,'t',1,true),false);
    assert.equal(api.selectedMvp(d,base),base.t[0]);
    d.h[0].bx[3]=true;assert.equal(api.selectedMvp(d,base),null);d.h[0].bx[3]=false;
    d.t[0].bx[3]=false;d.t[1].bx[3]=true;assert.equal(api.selectedMvp(d,base),null);d.t[1].bx[3]=false;
    api.mvp(d,base,'t',0,true);
    const def=[['Herbs (Hero Only)',1],['Weapon (Evil Only)',2]];
    assert.equal(api.assignKit(d,base,def,def[0][0],'t',0,true),false);
    assert.ok(api.assignKit(d,base,def,def[0][0],'h',0,true));assert.equal(api.assignKit(d,base,def,def[0][0],'h',0,true),false);
    assert.equal(api.assignKit(d,base,def,def[1][0],'t',0,false),false);assert.ok(api.assignKit(d,base,def,def[1][0],'t',0,true));
    const p=api.projection(base,d,{kind:'tk'});assert.deepEqual(p.h[0].g.tk,[def[0][0]]);assert.deepEqual(base.h[0].g.tk,[]);
});

test('Real battle card renderer supports online draft without local timer, score or end controls',()=>{
    const vm=require('node:vm'),noop=()=>{},ctx=vm.createContext({console,document:{createElement:()=>({}),head:{appendChild:noop},addEventListener:noop},addEventListener:noop});
    ctx.window=ctx;ctx.render=noop;ctx.save=noop;
    const run=s=>vm.runInContext(s,ctx);
    for(const f of ['database','advancement-data','rating','cards','battle','online-units'])run(fs.readFileSync('www/js/'+f+'.js','utf8'));
    const storage=fs.readFileSync('www/js/state-storage.js','utf8');
    run(storage.slice(0,storage.indexOf('/* SAFE DATABASE INITIALIZATION */')));
    run("let S=fresh();const OP={};S.bc='Minas_Tirith';S.h[0].model='Warrior of Minas Tirith with Shield';S.h[0].name='Hero Test';S.h[0].rank='Leader';S.h[0].mfw=[1,1,1];S.t[0].model='Warrior of Minas Tirith with Bow';S.t[0].name='Troop Test';function scoreSec(){return '<div id=local-score></div>'};");
    run(fs.readFileSync('www/js/post-battle.js','utf8'));
    const local=run("battleCards()");
    assert.match(local,/id="endb"/);assert.match(local,/id="tgo"/);assert.match(local,/local-score/);
    const online=run("const original=S,draft=BCOnlineUnits.initial('test',S);const before=JSON.stringify(S);S=BCOnlineUnits.projection(S,draft,{kind:'wd',wd:'Wandering Sage',scenario:'Show of Strength'});const online=battleCards(draft);S=original;online");
    assert.match(online,/Hero Test/);assert.match(online,/Troop Test/);assert.match(online,/data-bt="h\.0\.0\.-1"/);assert.match(online,/data-bt="x\.aw\.0\.-1"/);assert.match(online,/data-bc-online-detail="bx.h.0"/);assert.match(online,/data-scenario-might/);
    assert.doesNotMatch(online,/id="endb"|id="tgo"|local-score/);
    assert.equal(run("JSON.stringify(S)===before"),true);
});

test('Lobby unit action handlers persist isolated counters and never reach legacy actions',async()=>{
    const vm=require('node:vm'),noop=()=>{},records=new Map(),docEvents={},winEvents={};
    const panel={innerHTML:'',_bcUnitStamp:''},lobbyPanel={innerHTML:'',querySelector:()=>null};
    const ctx=vm.createContext({console,document:{createElement:()=>({}),head:{appendChild:noop},addEventListener:(name,fn)=>(docEvents[name]??=[]).push(fn),querySelector:s=>s==='[data-bc-online-units]'?panel:s==='[data-bc-lobby-panel]'?lobbyPanel:null},addEventListener:(name,fn)=>(winEvents[name]??=[]).push(fn),setInterval:noop,localStorage:{getItem:k=>records.get(k)||null,setItem:(k,v)=>records.set(k,v),removeItem:k=>records.delete(k)},location:{hash:''},navigator:{onLine:true},crypto:{getRandomValues:b=>{b.fill(3);return b;}}});
    ctx.window=ctx;ctx.render=noop;ctx.save=noop;ctx.BCOnline={snapshot:()=>({configured:true})};ctx.BCOnlineConfig={};
    const run=s=>vm.runInContext(s,ctx);
    for(const f of ['database','advancement-data','rating','cards','battle','online-units','online-company','online-setup','online-match'])run(fs.readFileSync('www/js/'+f+'.js','utf8'));
    const storage=fs.readFileSync('www/js/state-storage.js','utf8');run(storage.slice(0,storage.indexOf('/* SAFE DATABASE INITIALIZATION */')));
    run("let S=fresh();const OP={};S.bc='Minas_Tirith';S.h[0].model='Warrior of Minas Tirith with Shield';S.h[0].name='Hero Test';S.h[0].rank='Leader';S.h[0].mfw=[1,1,1];S.t[0].model='Warrior of Minas Tirith with Bow';const selected={id:'army-test',name:'Test',data:S};const army=()=>selected;function scoreSec(){return ''};const baseline=JSON.stringify(S)");
    run(fs.readFileSync('www/js/post-battle.js','utf8'));
    const id='a'.repeat(32);
    let closes=0,joins=[],confirmations=0,notices=[],animations=[],scenarioAnimations=[],scenarioWrites=[],closedAnimation=null;ctx.infoBox=lines=>notices.push(lines);
    ctx.BCDice={showShared:(faces,label,onClose,options)=>{if(options?.scenario){scenarioAnimations.push({faces,label,scenario:options.scenario});return noop;}animations.push({faces,label});closedAnimation=onClose;return onClose;}};
    ctx.mockSDK={inviteQR:async()=> 'data:image/png;base64,TEST',openRoom:async(config,code,action,options)=>{
        joins.push({code,action,company:options.company.name,...(options.personalUid?{personalUid:options.personalUid}:{})});
        const state={role:'host',connected:true,closed:false,guestJoined:true,hostOnline:true,guestOnline:true,hostCompany:options.company,guestCompany:{name:'Opp',faction:'F',rating:options.company.rating+80,hasWanderer:false},setup:{id,locked:true,hostReady:true,guestReady:true,advantage:{kind:'wd',detail:'Wandering Sage'},scenario:{mode:'manual',index:2}},match:{id,clock:{rev:0,turn:1,mode:'up',duration:0,acc:0,start:0,stop:0},hostScore:{rev:0,points:0},guestScore:{rev:0,points:0}},offset:0};
        let notify;ctx.simulatedState=state;ctx.simulate=(changes)=>{Object.assign(state,changes);notify(state)};
        state.match.dice=[];
        return {code,snapshot:()=>state,subscribe:fn=>{notify=fn;fn(state)},leave:async()=>{},close:async()=>{closes++;state.closed=true;notify(state)},selectScenario:async(id,mode,index,table,roll)=>{scenarioWrites.push({id,mode,index,table,roll});state.setup.scenario={id,mode,index,table,roll};notify(state)},confirmFinish:async()=>{confirmations++;state.match.finish={...state.match.finish,[state.role]:ctx.BCOnlineMatch.confirmation(state.match)};notify(state)},cancelFinish:async()=>{state.match.finish={};notify(state)},scoreCriterion:async(row,value)=>{state.match.hostScore=ctx.BCOnlineMatch.nextCriterion(state.match.hostScore,2,row,value);notify(state)},rollDice:async count=>{state.match.dice=[{role:'host',key:'0001',faces:'6'.repeat(count),at:1234}];notify(state)}};
    }};
    // Only the SDK import is replaced, to supply a deterministic connected test room.
    const source=fs.readFileSync('www/js/online-lobby.js','utf8'),instrumented=source.replaceAll("await import('./online-sdk.mjs')","mockSDK");
    assert.notEqual(source,instrumented);run(instrumented);
    run("tab='sum';BCLobby.openMode('online')");assert.equal(run('tab'),'bat');assert.equal(run('BCLobby.isActive()'),true);
    let consumed=false;
    const event=(dataset,checked=false)=>{const target={dataset,checked,closest:()=>target};return {target,preventDefault:noop,stopImmediatePropagation:()=>{consumed=true;}}};
    docEvents.click.at(-1)(event({bcLobby:'create'}));await new Promise(r=>setImmediate(r));
    assert.match(panel.innerHTML,/Hero Test/);assert.match(panel.innerHTML,/Wandering Sage/);
    // No visible invitation in a connected lobby or match; pending writes do not reveal it.
    assert.doesNotMatch(lobbyPanel.innerHTML,/bc-lobby-invite|bc-lobby-qr|Codice per il rientro/);
    const originalMatch=ctx.simulatedState.match,originalSetup=ctx.simulatedState.setup;
    ctx.simulate({match:null,setup:{...originalSetup,scenario:null,locked:false}});
    docEvents.click.at(-1)(event({bcLobby:'scenario:random'}));await new Promise(r=>setImmediate(r));
    assert.equal(scenarioWrites.length,1);assert.deepEqual([scenarioWrites[0].table,scenarioWrites[0].roll],[4,4]);
    assert.equal(scenarioAnimations.length,1);assert.equal(scenarioAnimations[0].faces,'44');assert.equal(scenarioAnimations[0].scenario,ctx.BCScenarios.names()[scenarioWrites[0].index-1]);
    ctx.simulate({setup:{...originalSetup,scenario:null,locked:false}});
    docEvents.click.at(-1)(event({bcLobby:'scenario:dice'}));await new Promise(r=>setImmediate(r));assert.equal(scenarioWrites.length,2);assert.equal(scenarioAnimations.length,1);
    ctx.simulate({match:null,setup:originalSetup,guestJoined:false,guestOnline:false});
    assert.match(lobbyPanel.innerHTML,/Codice di invito/);assert.match(lobbyPanel.innerHTML,/bc-lobby-qr/);
    ctx.simulate({guestJoined:true,guestOnline:true});
    assert.doesNotMatch(lobbyPanel.innerHTML,/bc-lobby-invite|bc-lobby-qr/);
    ctx.simulate({guestOnline:false});
    assert.match(lobbyPanel.innerHTML,/Codice per il rientro/);assert.match(lobbyPanel.innerHTML,/bc-lobby-qr/);
    ctx.simulate({guestOnline:true,match:originalMatch,pending:true});
    assert.doesNotMatch(lobbyPanel.innerHTML,/bc-lobby-invite|bc-lobby-qr/);
    ctx.simulate({pending:false});
    assert.match(lobbyPanel.innerHTML,/Seleziona un solo MVP/);
    docEvents.click.at(-1)(event({bcLobby:'match:finish'}));await new Promise(r=>setImmediate(r));
    assert.equal(confirmations,0);assert.match(notices.at(-1).join(' '),/MVP/);
    const key='bc.online.units.v1.'+id;
    const click=dataset=>{consumed=false;winEvents.click.at(-1)(event(dataset));assert.equal(consumed,true);};
    const change=(dataset,checked)=>{consumed=false;winEvents.change.at(-1)(event(dataset,checked));assert.equal(consumed,true);};
    click({bt:'h.0.0.-1'});click({bt:'t.0.3.-1'});click({bt:'x.aw.0.-1'});change({bx:'h.0.3'},true);click({kl:'h.0.1'});click({vw:'1'});
    const saved=JSON.parse(records.get(key));
    assert.equal(saved.h[0].bt[0],0);assert.equal(saved.t[0].bt[3],0);assert.ok(Array.isArray(saved.ex.aw));assert.equal(saved.h[0].bx[3],true);assert.equal(saved.h[0].kl,1);assert.equal(saved.compact,true);
    assert.equal(run('JSON.stringify(S)===baseline'),true);
    assert.match(panel.innerHTML,/data-cmp="h.0"/);
    assert.match(lobbyPanel.innerHTML,/Dadi virtuali condivisi/);
    assert.match(lobbyPanel.innerHTML,/Scenario · Show of Strength/);
    assert.match(lobbyPanel.innerHTML,/data-bc-online-criterion="0"/);
    assert.doesNotMatch(lobbyPanel.innerHTML,/match:plus/);
    docEvents.change.at(-1)({target:{dataset:{bcOnlineCriterion:'0'},value:'4'}});await new Promise(r=>setImmediate(r));
    assert.equal(ctx.simulatedState.match.hostScore.points,4);
    assert.match(lobbyPanel.innerHTML,/4 – 0/);
    assert.equal(run('JSON.stringify(S)===baseline'),true);
    docEvents.click.at(-1)(event({bcLobby:'match:roll'}));await new Promise(r=>setImmediate(r));
    assert.match(lobbyPanel.innerHTML,/Ultimo lancio condiviso/);assert.match(lobbyPanel.innerHTML,/aria-label="Dado: 6"/);
    assert.deepEqual(animations.map(r=>r.faces),['6']);
    // Repaints do not replay, and simultaneous new events queue behind the current modal.
    ctx.simulate({});assert.equal(animations.length,1);
    originalMatch.dice=[{role:'guest',key:'0001',faces:'123456',at:1235},...originalMatch.dice];
    ctx.simulate({match:originalMatch});assert.equal(animations.length,1);
    closedAnimation();assert.deepEqual(animations.map(r=>r.faces),['6','123456']);assert.equal(animations[1].label,'Opp');
    closedAnimation();ctx.simulate({});assert.equal(animations.length,2);

    assert.equal(run('JSON.stringify(S)===baseline'),true);
    const beforeDisconnect=records.get(key);
    ctx.simulate({connected:false});
    originalMatch.dice=[{role:'guest',key:'0002',faces:'22',at:1236},...originalMatch.dice];
    assert.match(lobbyPanel.innerHTML,/Sincronizzazione sospesa/);assert.match(lobbyPanel.innerHTML,/bc-lobby-qr/);
    assert.match(panel.innerHTML,/sola lettura/);
    click({bt:'h.0.0.1'});assert.equal(records.get(key),beforeDisconnect);
    assert.doesNotMatch(lobbyPanel.innerHTML,/data-bc-lobby="match:roll"/);
    ctx.simulate({connected:true,guestOnline:false});assert.equal(animations.length,2);
    assert.match(lobbyPanel.innerHTML,/Avversario non connesso/);assert.match(lobbyPanel.innerHTML,/bc-lobby-qr/);
    assert.doesNotMatch(lobbyPanel.innerHTML,/data-bc-lobby="match:roll"/);
    ctx.simulate({guestOnline:true,pending:true});assert.match(panel.innerHTML,/sola lettura/);
    ctx.simulate({pending:false});assert.match(lobbyPanel.innerHTML,/data-bc-lobby="match:roll"/);
    assert.equal(records.get(key),beforeDisconnect);
    assert.equal(JSON.parse(records.get('bc.online.recent-rooms.v2'))[0].armyId,'army-test');
    assert.doesNotMatch(lobbyPanel.innerHTML,/bc-lobby-invite|bc-lobby-qr/);
    // Opponent confirms first; shared score freezes, but own MVP remains selectable.
    change({bx:'h.0.3'},false);assert.match(lobbyPanel.innerHTML,/Seleziona un solo MVP/);
    originalMatch.finish={guest:ctx.BCOnlineMatch.confirmation(originalMatch)};
    ctx.simulate({match:originalMatch});
    assert.doesNotMatch(panel.innerHTML,/<fieldset[^>]* disabled/);
    assert.match(lobbyPanel.innerHTML,/data-bc-online-criterion="0" disabled/);
    docEvents.click.at(-1)(event({bcLobby:'match:finish'}));await new Promise(r=>setImmediate(r));
    assert.equal(confirmations,0);assert.match(notices.at(-1).join(' '),/MVP/);
    change({bx:'t.0.3'},true);
    assert.match(lobbyPanel.innerHTML,/MVP: Warrior of Minas Tirith with Bow/);
    docEvents.click.at(-1)(event({bcLobby:'match:finish'}));await new Promise(r=>setImmediate(r));
    assert.equal(confirmations,1);assert.match(lobbyPanel.innerHTML,/Risultato definitivo/);
    assert.match(panel.innerHTML,/<fieldset[^>]* disabled/);
    const confirmed=records.get(key);change({bx:'t.0.3'},false);assert.equal(records.get(key),confirmed);
    assert.equal(run('JSON.stringify(S)===baseline'),true);
    originalMatch.applied={host:true};ctx.simulate({match:originalMatch});
    await new Promise(r=>setImmediate(r));assert.equal(closes,0);
    originalMatch.applied.guest=true;ctx.simulate({match:originalMatch});
    await new Promise(r=>setImmediate(r));assert.equal(closes,1);
    assert.equal(run('BCLobby.isActive()'),true);assert.equal(run('tab'),'bat');
    assert.match(run('BCLobby.html()'),/Crea battaglia online/);
    assert.equal(JSON.parse(records.get('bc.online.recent-rooms.v2')||'[]').length,0);
    ctx.history={replaceState(){ctx.location.hash='';}};
    ctx.location.hash='#bc-room=0123456789ABCDEF';
    const beforeInvite=joins.length;
    run("BCLobby.openMode('online')");await new Promise(r=>setImmediate(r));
    assert.equal(joins.length,beforeInvite,'External invitations must not automatically claim the guest slot');
    assert.match(run('BCLobby.html()'),/Inquadra QR Code/);
    assert.match(run('BCLobby.html()'),/Unisciti con la compagnia selezionata/);
    run("selected.id='army-second';selected.name='Seconda armata'");
    docEvents.click.at(-1)(event({bcLobby:'join'}));await new Promise(r=>setImmediate(r));
    assert.deepEqual(joins.at(-1),{code:'0123456789ABCDEF',action:'join',company:'Seconda armata'});
    assert.match(run('BCLobby.html()'),/Esci e torna alla battaglia online/);
    let approveExit;
    ctx.confirmBox=(_,confirm)=>{approveExit=confirm};
    ctx.simulate({pending:true});
    docEvents.click.at(-1)(event({bcLobby:'leave-room'}));await new Promise(r=>setImmediate(r));
    assert.match(run('BCLobby.html()'),/Partita condivisa/);
    assert.equal(typeof approveExit,'function');approveExit();await new Promise(r=>setImmediate(r));
    assert.equal(run('BCLobby.isActive()'),true);assert.equal(run('tab'),'bat');
    assert.match(run('BCLobby.html()'),/Crea battaglia online/);
    assert.match(run('BCLobby.html()'),/Inquadra QR Code/);
    assert.match(run('BCLobby.html()'),/Stanze da recuperare/);
    assert.match(run('BCLobby.html()'),/Stanza lasciata/);
    assert.equal(closes,1,'Leaving must not close a recoverable room');
    assert.equal(JSON.parse(records.get('bc.online.recent-rooms.v2'))[0].armyId,'army-second');
    docEvents.click.at(-1)(event({bcLobby:'resume:0123456789ABCDEF'}));await new Promise(r=>setImmediate(r));
    assert.deepEqual(joins.at(-1),{code:'0123456789ABCDEF',action:'resume',company:'Seconda armata'});
    docEvents.click.at(-1)(event({bcLobby:'leave-room'}));await new Promise(r=>setImmediate(r));
    assert.equal(run('BCLobby.isActive()'),true);
    assert.match(run('BCLobby.html()'),/Crea battaglia online/);
    assert.equal(closes,1);

    run("BCLobby.openMode('offline')");await new Promise(r=>setImmediate(r));
    assert.equal(run('BCLobby.isActive()'),false);assert.equal(run('tab'),'bat');assert.equal(run('JSON.stringify(S)===baseline'),true);

    // Step 20: select an account before joining, and keep local recovery separated.
    run("BCLobby.openMode('online')");
    ctx.BCAccountMultiplayer={identity:async()=>({uid:'personal-a',verified:false,displayName:'Marco'})};
    docEvents.click.at(-1)(event({bcLobby:'identity-personal'}));await new Promise(r=>setImmediate(r));
    assert.match(run('BCLobby.html()'),/email verificata/);
    ctx.BCAccountMultiplayer.identity=async()=>({uid:'personal-a',verified:true,displayName:'<Marco>'});
    docEvents.click.at(-1)(event({bcLobby:'identity-personal'}));await new Promise(r=>setImmediate(r));
    assert.match(run('BCLobby.html()'),/&lt;Marco&gt;/);assert.doesNotMatch(run('BCLobby.html()'),/0123-4567-89AB-CDEF/);
    docEvents.click.at(-1)(event({bcLobby:'create'}));await new Promise(r=>setImmediate(r));
    assert.equal(joins.at(-1).personalUid,'personal-a');assert.equal(run('BCLobby.usesPersonalAccount()'),true);
    const personalCode=joins.at(-1).code;
    ctx.simulate({identityLost:true,connected:false});
    assert.match(run('BCLobby.html()'),/Account personale non più disponibile/);
    assert.doesNotMatch(run('BCLobby.html()'),/Riprova connessione/);
    docEvents.click.at(-1)(event({bcLobby:'leave-room'}));await new Promise(r=>setImmediate(r));
    assert.equal(run('BCLobby.usesPersonalAccount()'),false);
    assert.equal(JSON.parse(records.get('bc.online.recent-rooms.v2')).find(r=>r.code===personalCode).personalUid,'personal-a');
    docEvents.click.at(-1)(event({bcLobby:'identity-guest'}));await new Promise(r=>setImmediate(r));
    const previousCount=joins.length;
    docEvents.click.at(-1)(event({bcLobby:'resume:'+personalCode}));await new Promise(r=>setImmediate(r));
    assert.equal(joins.length,previousCount);
    assert.match(run('BCLobby.html()'),/identità originale/);
    run("BCLobby.forgetAccount('personal-a')");
    assert.ok(!JSON.parse(records.get('bc.online.recent-rooms.v2')).some(r=>r.personalUid==='personal-a'));
    assert.match(run('BCLobby.html()'),/0123-4567-89AB-CDEF/);
    run("BCLobby.openMode('offline')");await new Promise(r=>setImmediate(r));

    // In-app scanner pins the currently selected company and joins without typing.
    let cameraStopped=0,dialogRemoved=false;
    const video={srcObject:null,play:async()=>{},readyState:2,videoWidth:100,videoHeight:100};
    const status={},cancel={addEventListener:noop},dialog={open:false,innerHTML:'',setAttribute:noop,addEventListener:noop,querySelector:s=>s==='video'?video:s==='.bc-scan-status'?status:cancel,showModal(){this.open=true},close(){this.open=false},remove(){dialogRemoved=true}};
    ctx.document.body={appendChild:noop};
    ctx.document.createElement=name=>name==='dialog'?dialog:name==='canvas'?{getContext:()=>({drawImage:noop,getImageData:()=>({data:new Uint8ClampedArray(4),width:1,height:1})})}:{};
    ctx.clearTimeout=clearTimeout;ctx.setTimeout=setTimeout;
    ctx.navigator.mediaDevices={getUserMedia:async()=>({getTracks:()=>[{stop(){cameraStopped++}}]})};
    ctx.mockSDK.decodeInviteFrame=()=> 'ABCDEF0123456789';
    run("BCLobby.openMode('online')");
    docEvents.click.at(-1)(event({bcLobby:'scan'}));await new Promise(r=>setImmediate(r));
    assert.deepEqual(joins.at(-1),{code:'ABCDEF0123456789',action:'join',company:'Seconda armata'});
    assert.equal(cameraStopped,1);assert.equal(dialogRemoved,true);
    run("BCLobby.openMode('offline')");await new Promise(r=>setImmediate(r));


});

test('Final result is immutable by revision and mirrored for each role',()=>{
    const api=require('../www/js/online-match.js'),id='c'.repeat(32),b=api.initial(id,'up',0);
    b.clock=api.nextClock(b.clock,'play',1000);
    assert.throws(()=>api.confirmation(b));
    b.clock=api.nextClock(b.clock,'pause',12000);
    b.hostScore=api.nextScore(b.hostScore,1);
    const ack=api.confirmation(b);
    b.finish={host:ack};
    assert.equal(api.locked(api.read(b,id)),true);assert.equal(api.final(api.read(b,id)),false);
    assert.throws(()=>api.result(api.read(b,id),'host'));
    assert.equal(api.read({...b,guestScore:{rev:1,points:1}},id),null);
    b.finish.guest=ack;
    assert.deepEqual(api.result(api.read(b,id),'host'),{id:'online-'+id,score:[1,0],duration:11000});
    assert.deepEqual(api.result(api.read(b,id),'guest'),{id:'online-'+id,score:[0,1],duration:11000});
    b.applied={host:true};assert.equal(api.read(b,id).applied.host,true);
    assert.equal(api.read({...b,finish:{host:ack}},id),null);
});
test('Commit candidate preserves base and transfers private reward facts and final score',()=>{
    const api=require('../www/js/online-units.js');
    const base={bc:'Test',h:[{model:'Hero',g:{},xp:4}],t:[],tm:{run:false,acc:0},campaignHistory:[]};
    const draft=api.initial('army',base);draft.h[0].bx=[true];draft.rewardFacts={survived:true};
    const id='online-'+'c'.repeat(32),res={id,score:[2,1],duration:1234};
    const p=api.forCommit(base,draft,{scenario:'Rescue'},res);
    assert.deepEqual(p.sc,[2,1]);assert.equal(p.tm.acc,1234);assert.equal(p.adv.historyId,id);assert.equal(p.adv.rewardFacts.survived,true);
    assert.equal(p.h[0].id,undefined);assert.equal(base.h[0].bx,undefined);assert.equal(base.adv,undefined);
    assert.throws(()=>api.forCommit({...base,adv:{}},draft,{},res));
    assert.throws(()=>api.forCommit({...base,campaignHistory:[{id}]},draft,{},res));
});

test('Real post-battle pipeline persists XP, injuries, scenario reward and history atomically; retries do not duplicate',()=>{
    const vm=require('node:vm'),noop=()=>{},ctx=vm.createContext({console:{...console,error:noop},document:{createElement:()=>({}),head:{appendChild:noop},addEventListener:noop},addEventListener:noop});
    ctx.window=ctx;ctx.render=noop;ctx.toast=noop;ctx.infoBox=noop;
    const run=s=>vm.runInContext(s,ctx);
    for(const f of ['database','advancement-data','rating','cards','battle','online-units','advancement'])run(fs.readFileSync('www/js/'+f+'.js','utf8'));
    const storage=fs.readFileSync('www/js/state-storage.js','utf8');run(storage.slice(0,storage.indexOf('/* SAFE DATABASE INITIALIZATION */')));
    run("let S=fresh();const OP={};S.bc='Minas_Tirith';S.infl=5;S.h[0].model='Warrior of Minas Tirith';S.h[0].name='Hero Test';S.h[0].rank='Leader';S.h[0].mfw=[1,1,1];S.h[0].xp=0;S.t[0].model='Warrior of Minas Tirith';S.t[0].name='Troop Test';const selected={id:'army-test',name:'Test',data:S};const army=()=>selected;function scoreSec(){return ''};let failWrite=true,writes=0;function save(){if(window.BCBattleTransactionActive?.deferSave)return true;if(failWrite)return false;writes++;return true}");
    const ext=fs.readFileSync('www/js/battle-extensions.js','utf8').replace(/\r/g,'');
    // Load the actual influence wrapper in isolation from unrelated layout patches.
    const influence=ext.slice(ext.indexOf('window.BCBattleInfluence='),ext.indexOf('/* ----- [16/36]'));
    const begin=ext.indexOf('var _eb=window.endBattle;',ext.indexOf('/* ----- [16/36]')),end=ext.indexOf('render();\n})();',begin);
    assert.ok(begin>=0&&end>begin);
    run(influence+'\n(function(){'+ext.slice(begin,end)+'})();');
    run(fs.readFileSync('www/js/post-battle.js','utf8'));
    run("BCAdvancement.showLevelUpNotice;const id='online-'+'e'.repeat(32),original=JSON.stringify(S),draft=BCOnlineUnits.initial('army-test',S);draft.h[0].bx=[true];draft.t[0].bt=[0,0,0,0];draft.rewardFacts={cargo:true};const result={id,score:[3,1],duration:1234};const candidate=()=>BCOnlineUnits.forCommit(S,draft,{kind:'infl',mineLow:true,mine:70,opp:100,scenario:'Baggage Train',scenarioChosen:true},result)");
    assert.equal(run('BCCommitOnlineBattle(candidate())'),false);
    assert.equal(run('JSON.stringify(S)===original'),true);
    assert.equal(run('writes'),0);
    run('failWrite=false');
    assert.equal(run('BCCommitOnlineBattle(candidate())'),true);
    assert.equal(run('S.h[0].xp'),2);
    assert.equal(run('S.t[0].inj'),1);
    assert.equal(run('S.infl'),12); // 4 win + 2 rating bonus + 1 scenario
    assert.equal(run('S.campaignHistory[0].id'), 'online-'+'e'.repeat(32));
    assert.equal(run('S.campaignHistory[0].duration'),1234);
    assert.equal(run('S.campaignHistory.length'),1);
    assert.equal(run('writes'),1);
    assert.throws(()=>run('candidate()'));
});

test('Shared D6 rolls use unbiased random bytes and enforce 1–12 dice',()=>{
    const api=require('../www/js/online-match.js');
    const bytes=[252,0,1,2,3,4,5,255,251];
    assert.equal(api.rollFaces(7,b=>{b[0]=bytes.shift();return b}),'1234566');
    assert.throws(()=>api.rollFaces(0,b=>b));
    assert.throws(()=>api.rollFaces(13,b=>b));
    assert.throws(()=>api.rollFaces(1.5,b=>b));
});
test('Shared roll journal validates faces, timestamp, keys, ownership and orders concurrent rolls',()=>{
    const api=require('../www/js/online-match.js');
    const raw={host:{'0001':{faces:'116',at:10},'0002':{faces:'5',at:30}},guest:{'0001':{faces:'2',at:20}}};
    const rolls=api.readDice(raw);
    assert.deepEqual(rolls.map(r=>[r.role,r.key,r.faces]),[['host','0002','5'],['guest','0001','2'],['host','0001','116']]);
    assert.equal(api.nextRollKey(rolls,'host'),'0003');
    assert.equal(api.nextRollKey(rolls,'guest'),'0002');
    assert.throws(()=>api.nextRollKey([{role:'host',key:'9999'}],'host'));
    for(const invalid of [{faces:'0',at:10},{faces:'7',at:10},{faces:'1'.repeat(13),at:10},{faces:'2',at:0},{faces:'2',at:10,fake:true}])assert.equal(api.readDice({host:{'0001':invalid}}),null);
    assert.equal(api.readDice({outsider:{'0001':{faces:'1',at:10}}}),null);
    assert.equal(api.readDice({host:{'0000':{faces:'1',at:10}}}),null);
    assert.deepEqual(api.readDice(undefined),[]);
    const id='a'.repeat(32),b=api.initial(id,'up',0);
    assert.deepEqual(api.read({...b,dice:raw},id).dice,rolls);
});

test('Uncertain Firebase write stays gated after timeout until actual acknowledgement',async()=>{
    const {createWriteGate}=await import('../src/online-sdk.mjs');
    let resolve, calls=0, flips=0;
    const gate=createWriteGate(()=>flips++,()=>Promise.reject(Error('timeout')));
    await assert.rejects(()=>gate.run(()=>{calls++;return new Promise(r=>resolve=r)}),/timeout/);
    assert.ok(gate.pending);
    await assert.rejects(()=>gate.run(()=>{calls++}),/precedente/);assert.equal(calls,1);
    resolve(true);await new Promise(r=>setImmediate(r));
    assert.equal(gate.pending,null);assert.equal(flips,2);
});
test('Failed write clears gate; success returns the original server response',async()=>{
    const {createWriteGate}=await import('../src/online-sdk.mjs');
    const gate=createWriteGate(()=>{},p=>p);
    await assert.rejects(()=>gate.run(()=>Promise.reject(Error('denied'))),/denied/);
    assert.equal(gate.pending,null);assert.equal(await gate.run(()=>Promise.resolve('ok')),'ok');assert.equal(gate.pending,null);
});
test('Recovery UI distinguishes local connection, pending write and absent opponent',()=>{
    const lobby=require('../www/js/online-lobby.js');
    assert.equal(lobby.ready({connected:true,pending:true}),false);
    assert.match(lobby.roomStatus({connected:true,pending:true}),/verifica/);
    assert.equal(lobby.together({connected:true,pending:false,hostOnline:true,guestOnline:false}),false);
    assert.equal(lobby.together({connected:true,hostOnline:true,guestOnline:true}),true);
    assert.equal(lobby.ready({connected:true,closed:true}),false);
});

test('All 18 online scenario score options match the offline guide; totals and invalid values are checked',()=>{
    const vm=require('node:vm'),source=fs.readFileSync('www/js/post-battle.js','utf8'),ctx={};
    vm.runInNewContext(source.slice(source.indexOf('var SCENARIOS='),source.indexOf('function scenarioGuide')),ctx);
    const api=require('../www/js/online-match.js'),id='e'.repeat(32);
    ctx.SCENARIOS.flat().forEach((name,i)=>{
        const rows=ctx.SCENARIO_GUIDES[name][1],index=i+1,m=api.initial(id,'up',0);
        rows.forEach((row,j)=>{
            assert.deepEqual(api.options(index,j),Array.from(row[1]));
            m.hostScore=api.nextCriterion(m.hostScore,index,j,Math.max(...row[1]));
        });
        assert.equal(m.hostScore.points,rows.reduce((n,r)=>n+Math.max(...r[1]),0));
        assert.deepEqual(api.read(m,id,index).hostScore,m.hostScore);
        assert.equal(api.read({...m,hostScore:{...m.hostScore,points:m.hostScore.points+1}},id,index),null);
        assert.throws(()=>api.nextCriterion(m.hostScore,index,0,999));
        assert.throws(()=>api.nextScore(m.hostScore,1));
        assert.equal(api.read(m,id,0),null);
    });
});

test('Shared 3D presenter uses authoritative faces, waits three seconds and closes without reroll',()=>{
    const vm=require('node:vm');
    const noop=()=>{},frames=[],timers=[],selectors=new Map();
    function node(){return {textContent:'',innerHTML:'',disabled:false,children:[],classList:{add:noop,remove:noop},style:{setProperty:noop},setAttribute:noop,appendChild(v){this.children.push(v);},addEventListener:noop,focus:noop,remove(){overlay=null;},querySelector(s){if(!selectors.has(s))selectors.set(s,node());return selectors.get(s);}};}
    let overlay=null,closed=0;
    const context={document:{getElementById:()=>overlay,createElement:node,body:{appendChild(v){overlay=v;}}},requestAnimationFrame:fn=>(frames.push(fn),1),cancelAnimationFrame:noop,setTimeout:(fn,ms)=>(timers.push({fn,ms}),2),clearTimeout:noop,crypto:{getRandomValues(){throw Error('Shared presenter must not reroll');}}};
    context.window=context;
    const source=fs.readFileSync('www/js/graphics-effects.js','utf8');
    vm.runInNewContext(source.slice(source.indexOf('/* Virtual dice:')),context);
    assert.equal(context.BCDice.showShared('70','Invalid',noop),null);
    const faces='123456123456',dismiss=context.BCDice.showShared(faces,'Compagnia',()=>closed++);
    assert.equal(typeof dismiss,'function');
    assert.equal(context.BCDice.showShared('1','Concurrent',noop),null);
    const row=selectors.get('.bc-dice-row');
    assert.equal(row.children.length,12);
    row.children.forEach((cell,j)=>assert.match(cell.innerHTML,new RegExp('bc-dice-top" data-face="'+faces[j]+'"')));
    frames[0]();
    assert.equal(timers[0].ms,3000);
    timers[0].fn();
    assert.match(selectors.get('.bc-dice-total').textContent,/= 42$/);
    dismiss();dismiss();assert.equal(closed,1);assert.equal(overlay,null);
    selectors.clear();const scenario=context.BCDice.showShared('46','Selezione dello scenario',noop,{scenario:'Test scenario'});
    frames[1]();timers[1].fn();
    assert.equal(selectors.get('.bc-dice-total').textContent,'Tabella 4 · Risultato 6');
    assert.equal(selectors.get('.bc-dice-result').textContent,'Scenario: Test scenario');scenario();
});

test('Battle navigation submenu chooses exactly one mode and leaves tutorial click unchanged',()=>{
    const vm=require('node:vm'),events={},nodes=new Map(),chosen=[];
    function element(label=''){
        const attrs=new Map(),classes=new Set(),handlers={};
        return {id:'',textContent:label,style:{},children:[],classList:{contains:k=>classes.has(k),toggle:(k,on)=>on?classes.add(k):classes.delete(k)},setAttribute:(k,v)=>attrs.set(k,v),getAttribute:k=>attrs.get(k),querySelector:s=>s==='span'?{textContent:label}:null,getBoundingClientRect:()=>({left:290,bottom:80}),addEventListener:(k,fn)=>handlers[k]=fn,appendChild(n){this.children.push(n);if(n.id)nodes.set(n.id,n);},remove(){nodes.delete(this.id);},click(){handlers.click?.({stopPropagation(){}});}};
    }
    const bat=element('Battaglia'),heroes=element('Eroi'),troops=element('Truppe'),nav=element();
    nav.querySelectorAll=()=>[heroes,troops,bat];nav.querySelector=s=>s==='[data-tab="bat"]'?bat:null;nav.insertBefore=n=>nodes.set(n.id,n);
    const context={window:null,innerWidth:360,render(){},BCLobby:{isActive:()=>false,openMode:mode=>chosen.push(mode)},document:{querySelector:s=>s==='header nav'?nav:null,getElementById:id=>nodes.get(id)||null,createElement:()=>element(),body:element(),addEventListener:(k,fn)=>(events[k]??=[]).push(fn)}};
    context.window=context;
    const source=fs.readFileSync('www/js/navigation.js','utf8');
    vm.runInNewContext(source.slice(source.indexOf('/*NAV-GC v41*/'),source.indexOf("}catch(e){console.error('[NAV-GC v41]'")),context);
    let consumed=false;
    const click={target:{closest:s=>s==='#nav [data-tab="bat"]'?bat:null},preventDefault(){},stopImmediatePropagation(){consumed=true;}};
    events.click.forEach(fn=>fn(click));
    assert.equal(consumed,true);
    let menu=nodes.get('gcmenu');assert.deepEqual(menu.children.map(n=>n.textContent),['Battaglia offline','Battaglia online']);assert.equal(bat.getAttribute('aria-expanded'),'true');
    menu.children[1].click();assert.deepEqual(chosen,['online']);assert.equal(nodes.has('gcmenu'),false);
    events.click.forEach(fn=>fn(click));nodes.get('gcmenu').children[0].click();assert.deepEqual(chosen,['online','offline']);
    consumed=false;context.__tutOpen=true;events.click.forEach(fn=>fn(click));assert.equal(consumed,false);assert.equal(nodes.has('gcmenu'),false);
});


test('Invitation accepts raw codes and trusted links; Android intent targets only the online APK',()=>{
    const api=require('../www/js/online-lobby.js'),code='0123456789ABCDEF',link=api.inviteLink(code);
    assert.equal(api.inviteFromValue('0123-4567-89AB-CDEF'),code);
    assert.equal(api.inviteFromValue(link),code);
    assert.equal(api.inviteFromValue('bcmanageronline://join/'+code),code);
    assert.equal(api.inviteFromValue('https://unrelated.example/#bc-room='+code),null);
    assert.equal(api.inviteFromValue('invalid'),null);
    assert.match(api.androidInvite(code),/package=it\.ghillinimarco\.bcmanager\.online/);
    assert.ok(api.androidInvite(code).includes(encodeURIComponent(link)));
    assert.equal(api.bothApplied({finish:{host:true,guest:true},applied:{host:true}}),false);
    assert.equal(api.bothApplied({finish:{host:true,guest:true},applied:{host:true,guest:true}}),true);
});

test('Camera scanner stops on valid code, rejects unrelated QR, and releases a late permission result',async()=>{
    const api=require('../www/js/online-lobby.js');
    let stopped=0,joined=[],errors=[],statuses=[],frames=0;
    const stream={getTracks:()=>[{stop(){stopped++}}]},video={srcObject:null,play:async()=>{},readyState:2,videoWidth:100,videoHeight:100};
    const canvas={getContext:()=>({drawImage(){},getImageData(){return {data:new Uint8ClampedArray(4),width:1,height:1}}})};
    const expected='0123456789ABCDEF';
    const scanner=api.createScanner({media:{getUserMedia:async options=>{assert.equal(options.audio,false);assert.equal(options.video.facingMode.ideal,'environment');return stream}},video,canvas,
        loadDecoder:async()=>()=>++frames===1?'https://unrelated.example/':api.inviteLink(expected),parse:api.inviteFromValue,
        onCode:code=>joined.push(code),onError:e=>errors.push(e),onStatus:s=>statuses.push(s)});
    await scanner.start();
    assert.equal(joined.length,0);assert.match(statuses.at(-1),/QR non valido/);
    await new Promise(r=>setTimeout(r,240));
    assert.deepEqual(joined,[expected]);assert.equal(stopped,1);assert.equal(video.srcObject,null);assert.deepEqual(errors,[]);
    let grant;
    const canceled=api.createScanner({media:{getUserMedia:()=>new Promise(r=>grant=r)},video,canvas,loadDecoder:async()=>()=>expected,parse:api.inviteFromValue,onCode:code=>joined.push(code),onError:e=>errors.push(e)});
    const pending=canceled.start();canceled.stop();grant(stream);await pending;
    assert.equal(stopped,2);assert.deepEqual(joined,[expected]);assert.equal(video.srcObject,null);
    const denied=api.createScanner({media:{getUserMedia:async()=>{throw Error('Permission denied')}},video,canvas,loadDecoder:async()=>()=>expected,parse:api.inviteFromValue,onCode:code=>joined.push(code),onError:e=>errors.push(e)});
    await denied.start();assert.match(errors.at(-1).message,/Permission denied/);assert.equal(joined.length,1);
});

test('Local QR decoding reads the exact generated invitation without a network request',async()=>{
    const {decodeInviteFrame}=await import('../src/online-sdk.mjs');
    const QRCode=require('qrcode'),code='0123456789ABCDEF',link=require('../www/js/online-lobby.js').inviteLink(code);
    const qr=QRCode.create(link,{errorCorrectionLevel:'M'}).modules,scale=5,margin=4,size=(qr.size+margin*2)*scale;
    const pixels=new Uint8ClampedArray(size*size*4).fill(255);
    for(let row=0;row<qr.size;row++)for(let col=0;col<qr.size;col++)if(qr.get(row,col))for(let y=0;y<scale;y++)for(let x=0;x<scale;x++){
        const i=(((row+margin)*scale+y)*size+(col+margin)*scale+x)*4;pixels[i]=pixels[i+1]=pixels[i+2]=0;
    }
    assert.equal(decodeInviteFrame(pixels,size,size),link);
});

// Step 15: the injected Auth adapter exercises the account lifecycle without
// network requests, real credentials or changes to the multiplayer session.
const {validate:validateAccount,message:accountMessage}=require('../www/js/account.js');
async function accountFixture(){
    const {createAccountAuth,ACCOUNT_APP_NAME}=await import('../src/account-auth.mjs');
    const room={name:'bc-manager-online'}, roomAuth={currentUser:{uid:'room',isAnonymous:true}};
    const calls=[],apps=[room],auth={currentUser:null,authStateReady:async()=>{}},adapter={
        getApps:()=>apps,initializeApp:(config,name)=>{const a={name};apps.push(a);return a;},
        getAuth:a=>{assert.equal(a.name,ACCOUNT_APP_NAME);return auth;},
        onAuthStateChanged:(a,fn)=>{fn(a.currentUser);return ()=>{};},
        createUserWithEmailAndPassword:async(a,email)=>{calls.push('register');return {user:a.currentUser={uid:'personal',email,emailVerified:false}};},
        signInWithEmailAndPassword:async(a,email)=>{calls.push('login');return {user:a.currentUser={uid:'personal',email,emailVerified:true}};},
        sendEmailVerification:async()=>{calls.push('verify');},sendPasswordResetEmail:async()=>{calls.push('reset');},
        signOut:async a=>{calls.push('logout');a.currentUser=null;},reload:async u=>{calls.push('reload');u.emailVerified=true;},updateProfile:async(u,patch)=>{calls.push('profile');Object.assign(u,patch);}
    };
    return {account:createAccountAuth(config,adapter),auth,adapter,roomAuth,calls,apps,createAccountAuth,ACCOUNT_APP_NAME};
}
test('Account app is separate from the room and reuses its own Firebase app',async()=>{
    const f=await accountFixture();assert.equal(f.apps.length,2);f.createAccountAuth(config,f.adapter);assert.equal(f.apps.length,2);
    assert.equal(await f.account.ready(),null);assert.equal(f.roomAuth.currentUser.uid,'room');assert.deepEqual(f.calls,[]);
});
test('Registration sends verification and never changes multiplayer identity',async()=>{
    const f=await accountFixture();const v=await f.account.register('example@example.test','test-password');
    assert.deepEqual(v,{user:{uid:'personal',email:'example@example.test',verified:false,displayName:''},verificationSent:true});assert.deepEqual(f.calls,['register','verify']);assert.equal(f.roomAuth.currentUser.isAnonymous,true);
});
test('Verification delivery failure leaves a usable account and allows resend',async()=>{
    const f=await accountFixture();f.adapter.sendEmailVerification=async()=>{throw Error('offline');};
    assert.equal((await f.account.register('example@example.test','test-password')).verificationSent,false);
    f.adapter.sendEmailVerification=async()=>{f.calls.push('resend');};await f.account.verify();assert.equal(f.calls.at(-1),'resend');
    assert.equal((await f.account.refresh()).verified,true);
});
test('Account sign-in, session restoration and logout are independent of room identity',async()=>{
    const f=await accountFixture();await f.account.login('example@example.test','test-password');assert.equal((await f.account.ready()).verified,true);
    assert.equal((await f.createAccountAuth(config,f.adapter).ready()).email,'example@example.test');
    await f.account.logout();assert.equal(await f.account.ready(),null);assert.equal(f.roomAuth.currentUser.uid,'room');
});
test('Account reset treats unknown email like a successful request',async()=>{
    const f=await accountFixture();await f.account.reset('example@example.test');f.adapter.sendPasswordResetEmail=async()=>{throw {code:'auth/user-not-found'};};await f.account.reset('missing@example.test');
    f.adapter.sendPasswordResetEmail=async()=>{throw {code:'auth/network-request-failed'};};await assert.rejects(f.account.reset('example@example.test'),{code:'auth/network-request-failed'});
});
test('Account operations reject concurrent requests and never overwrite a signed-in identity',async()=>{
    const f=await accountFixture();let release;f.adapter.signInWithEmailAndPassword=async a=>new Promise(resolve=>{release=()=>resolve({user:a.currentUser={email:'a@example.test'}});});
    const pending=f.account.login('a@example.test','test-password');await assert.rejects(f.account.logout(),{code:'auth/busy'});await new Promise(setImmediate);release();await pending;
    await assert.rejects(f.account.register('b@example.test','test-password'),{code:'auth/already-signed-in'});
});
test('Account form validates registration, login and password recovery',()=>{
    assert.ok(validateAccount('register','bad','abcdefgh','abcdefgh'));assert.ok(validateAccount('register','a@example.test','abc','abc'));assert.ok(validateAccount('register','a@example.test','abcdefgh','abcdefgi'));
    assert.equal(validateAccount('register','a@example.test','abcdefgh','abcdefgh'),'');assert.equal(validateAccount('login','a@example.test','legacy',''),'');assert.equal(validateAccount('reset','a@example.test','',''),'');
    assert.equal(accountMessage({code:'auth/user-not-found'}),accountMessage({code:'auth/wrong-password'}));assert.ok(!accountMessage({message:'secret password'}).includes('secret'));
});
test('Account UI is optional, cached for PWA, and does not invoke local army storage',()=>{
    const html=fs.readFileSync('www/index.html','utf8'),sw=fs.readFileSync('www/sw.js','utf8'),ui=fs.readFileSync('www/js/account.js','utf8');
    assert.doesNotMatch(html,/id="bcAccountOpen"/);assert.match(fs.readFileSync('www/js/render.js','utf8'),/id="bcAccountOpen"/);assert.match(html,/id="bcAccountDialog"/);assert.match(html,/type="password"/);
    for(const file of ['js/account.js','css/account.css']){assert.ok(html.includes(file));assert.ok(sw.includes(file));}
    assert.doesNotMatch(ui,/localStorage|indexedDB|sessionStorage|signInAnonymously/);assert.match(ui,/if\(root\.__tutOpen\|\|dialog\.open\)return/);
});

// Step 16: authenticated nickname and a local-only, per-UID import plan.
const personalProfile=require('../www/js/account-profile.js');
const profileArchive={list:[{id:'one',name:'Prima armata',data:{bc:'mordor',h:[],t:[],img:'PRIVATE_IMAGE',notes:'PRIVATE_NOTE'}},{id:'two',name:'Seconda armata',data:{bc:'gondor',h:[],t:[]}},{id:'empty',name:'Vuota',data:{bc:'',h:[],t:[]}},{id:'draft',name:'Bozza',data:{bc:'gondor',customCompanyDraft:true,h:[],t:[]}}]};
function memoryStore(){const values=new Map();return {values,getItem:k=>values.has(k)?values.get(k):null,setItem:(k,v)=>values.set(k,v)};}
test('Profile nickname is validated and persisted only through the verified personal Auth user',async()=>{
    const f=await accountFixture();await f.account.login('example@example.test','test-password');
    const result=await f.account.profileName('  Marco  ','personal');assert.equal(result.displayName,'Marco');assert.equal((await f.account.ready()).displayName,'Marco');assert.equal(f.roomAuth.currentUser.uid,'room');assert.deepEqual(f.calls,['login','profile']);
    await assert.rejects(f.account.profileName('X','personal'),{code:'auth/invalid-display-name'});await assert.rejects(f.account.profileName('a'.repeat(41),'personal'),{code:'auth/invalid-display-name'});await assert.rejects(f.account.profileName('ab\ncd','personal'),{code:'auth/invalid-display-name'});
});
test('Profile changes reject unverified, signed-out or mismatched identities',async()=>{
    const f=await accountFixture();await assert.rejects(f.account.profileName('Player','personal'),{code:'auth/no-current-user'});
    await f.account.register('example@example.test','test-password');await assert.rejects(f.account.profileName('Player','personal'),{code:'auth/profile-unavailable'});
    await f.account.refresh();await assert.rejects(f.account.profileName('Player','other'),{code:'auth/profile-unavailable'});assert.ok(!f.calls.includes('profile'));
});
test('Failed nickname update does not report a saved new nickname',async()=>{
    const f=await accountFixture();await f.account.login('example@example.test','test-password');f.adapter.updateProfile=async()=>{throw {code:'auth/network-request-failed'};};
    await assert.rejects(f.account.profileName('Player','personal'),{code:'auth/network-request-failed'});assert.equal((await f.account.ready()).displayName,'');
});
test('Local army projection excludes personal details and does not mutate archive',()=>{
    const before=JSON.stringify(profileArchive);const list=personalProfile.listArmies(profileArchive);
    assert.deepEqual(list.map(a=>[a.id,a.eligible]),[['one',true],['two',true],['empty',false],['draft',false]]);
    assert.ok(!JSON.stringify(list).includes('PRIVATE'));assert.equal(JSON.stringify(profileArchive),before);
    assert.deepEqual(personalProfile.listArmies(null),[]);assert.equal(personalProfile.listArmies({list:[profileArchive.list[0],profileArchive.list[0]]}).length,1);
});
test('Local selection stores only unique eligible IDs, without copying army data',()=>{
    const storage=memoryStore(), store=personalProfile.createStore(storage), armies=personalProfile.listArmies(profileArchive);
    assert.deepEqual(store.read('uidA',armies),{ids:[],missing:0});assert.deepEqual(store.save('uidA',['one','one','two'],armies),['one','two']);
    assert.deepEqual([...storage.values.values()],['["one","two"]']);assert.deepEqual(store.read('uidA',armies),{ids:['one','two'],missing:0});
    assert.deepEqual(personalProfile.reconcile(['one','empty','draft','missing'],armies),['one']);assert.throws(()=>store.save('uidA',['draft'],armies));assert.throws(()=>store.save('uidA',['missing'],armies));
});
test('Local import plans remain separate between personal accounts',()=>{
    const store=personalProfile.createStore(memoryStore()), armies=personalProfile.listArmies(profileArchive);
    store.save('uidA',['one'],armies);assert.deepEqual(store.read('uidB',armies),{ids:[],missing:0});store.save('uidB',['two'],armies);assert.deepEqual(store.read('uidA',armies).ids,['one']);
    store.save('uidB',[],armies);assert.deepEqual(store.read('uidB',armies).ids,[]);assert.deepEqual(store.read('uidA',armies).ids,['one']);assert.throws(()=>store.read('',armies));
});
test('Deleted or unconfirmed armies are reported without resaving or overwriting local archive',()=>{
    const storage=memoryStore(),store=personalProfile.createStore(storage), armies=personalProfile.listArmies(profileArchive);
    store.save('uidA',['one','two'],armies);assert.deepEqual(store.read('uidA',armies.filter(a=>a.id!=='two')),{ids:['one'],missing:1});
    assert.deepEqual([...storage.values.values()],['["one","two"]']);assert.throws(()=>store.save('uidA',['two'],[]));
});
test('Corrupt selection and blocked or silent storage failures are not treated as successful saves',()=>{
    const s=memoryStore(),store=personalProfile.createStore(s),armies=personalProfile.listArmies(profileArchive);
    store.save('uidA',['one'],armies);const k=[...s.values.keys()][0];s.values.set(k,'broken');assert.throws(()=>store.read('uidA',armies));assert.equal(s.values.get(k),'broken');
    assert.throws(()=>personalProfile.createStore({getItem:()=>null,setItem:()=>{throw Error('quota');}}).save('uidA',['one'],armies));
    assert.throws(()=>personalProfile.createStore({getItem:()=>null,setItem:()=>{}}).save('uidA',['one'],armies));
});
test('Profile and selection UI are in PWA shell, use textContent and guard tutorial/sandbox',()=>{
    const html=fs.readFileSync('www/index.html','utf8'),sw=fs.readFileSync('www/sw.js','utf8'),ui=fs.readFileSync('www/js/account.js','utf8');
    assert.ok(html.includes('js/account-profile.js')&&sw.includes('js/account-profile.js'));assert.ok(html.includes('bcAccountSelectionSave'));
    assert.match(ui,/BCTutorialSandbox\?\.active/);assert.match(ui,/name\.textContent=a\.name/);assert.match(ui,/current\?\.uid!==expected/);assert.doesNotMatch(ui,/DB\s*=(?!=)|DB\.list\s*=(?!=)|save\(\)|innerHTML/);
});

// Step 17: bounded manual cloud backup, authenticated account only.
const cloudBackup=require('../www/js/account-backup.js');
const cloudArchive={list:[{id:'one',name:'Prima',data:{bc:'mordor',h:[{name:'Hero',g:{bw:['Sword']},img:'data:image/png;base64,SECRET'}],t:[],logo:'img:secret',bg:'blob:secret',ex:{a:{img:'SECRET_EXTRA'}},notes:'note',campaignHistory:[]}}, {id:'two',name:'Seconda',data:{bc:'gondor',h:[],t:[]}}, {id:'draft',name:'Bozza',data:{bc:'gondor',customCompanyDraft:true,h:[],t:[]}}]};
test('Cloud backup round trip includes selected game data only and strips all media without mutating source',()=>{
    const original=JSON.stringify(cloudArchive),payload=cloudBackup.prepare(cloudArchive,['one']);
    const result=cloudBackup.decode(payload);
    assert.equal(result.armies.length,1);assert.equal(result.armies[0].data.h[0].g.bw[0],'Sword');
    assert.equal(result.armies[0].data.notes,'note');assert.deepEqual(result.armies[0].data.campaignHistory,[]);
    assert.doesNotMatch(payload,/SECRET|img:|blob:|data:image/);assert.equal(JSON.stringify(cloudArchive),original);
    assert.equal(JSON.parse(cloudBackup.portable(payload)).app,'lotr-bc-roster');
});
test('Cloud backup rejects empty, duplicated, stale, draft and ongoing battle selections',()=>{
    for(const ids of [[],['one','one'],['missing'],['draft']])assert.throws(()=>cloudBackup.prepare(cloudArchive,ids),{code:'backup/selection'});
    const active=structuredClone(cloudArchive);active.list[0].data.adv={scenario:'Battle'};
    assert.throws(()=>cloudBackup.prepare(active,['one']),{code:'backup/selection'});
});
test('Cloud backup enforces UTF-8 size and army count',()=>{
    const archive=structuredClone(cloudArchive);archive.list[0].data.notes='é'.repeat(140000);
    assert.throws(()=>cloudBackup.prepare(archive,['one']),{code:'backup/size'});
    assert.throws(()=>cloudBackup.prepare(archive,Array.from({length:31},(_,i)=>String(i))),{code:'backup/selection'});
});
test('Cloud restore rejects malformed, unsafe, versioned and media-bearing payloads',()=>{
    const payload=cloudBackup.prepare(cloudArchive,['one']);
    for(const value of ['broken',payload.replace('"version":1','"version":2'),payload.replace('"notes":"note"','"__proto__":{}'),payload.replace('"notes":"note"','"img":"PRIVATE"'),payload.replace('"notes":"note"','"notes":"data:image/png;base64,PRIVATE"')])assert.throws(()=>cloudBackup.decode(value),{code:'backup/invalid'});
});
test('Remote schema recognizes no backup and deleted snapshot while preserving revision',()=>{
    assert.equal(cloudBackup.parseRemote(null).revision,0);
    const value=cloudBackup.parseRemote({version:1,revision:2,updatedAt:123,payload:''});assert.equal(value.revision,2);assert.deepEqual(value.armies,[]);
    assert.throws(()=>cloudBackup.parseRemote({version:2,revision:2,updatedAt:123,payload:''}));
});
test('Backup transport uses personal token and UID, never queues requests, and increments revision',async()=>{
    const {createBackupTransport}=await import('../src/account-backup.mjs');
    const requests=[],payload=cloudBackup.prepare(cloudArchive,['one']);
    const api=createBackupTransport(config,async(url,options)=>{
        requests.push({url,options});return {ok:true,json:async()=>options.method==='GET'?null:{...JSON.parse(options.body),updatedAt:123}};
    });
    const user={uid:'personal',getIdToken:async force=>{assert.equal(force,true);return 'test-token';}};
    assert.equal((await api.read(user)).revision,0);
    assert.equal((await api.write(user,payload,0)).payload,payload);
    assert.equal((await api.write(user,'',1)).revision,2);
    for(const r of requests){const u=new URL(r.url);assert.equal(u.pathname,'/accountBackups/personal.json');assert.equal(u.searchParams.get('auth'),'test-token');assert.equal(r.options.cache,'no-store');assert.equal(r.options.redirect,'error');}
    assert.deepEqual(JSON.parse(requests[1].options.body),{version:1,revision:1,updatedAt:{'.sv':'timestamp'},payload});
});
test('Backup transport rejects invalid host, UID and stale or denied write without retry',async()=>{
    const {createBackupTransport}=await import('../src/account-backup.mjs');
    let calls=0;const user={uid:'personal',getIdToken:async()=> 'test-token'};
    const api=createBackupTransport(config,async()=>{calls++;return {ok:false,status:403};});
    await assert.rejects(api.write(user,'',1),{code:'backup/denied'});assert.equal(calls,1);
    await assert.rejects(api.read({...user,uid:'../other'}),{code:'backup/auth'});assert.equal(calls,1);
    await assert.rejects(createBackupTransport({...config,databaseURL:'https://evil.example.com'},()=>{throw Error('must not fetch')}).read(user),{code:'backup/config'});
});
test('Backup operations cannot use anonymous, unverified or mismatched identity',async()=>{
    const f=await accountFixture(),calls=[];
    const account=f.createAccountAuth(config,f.adapter,{read:async u=>{calls.push(u.uid);return {}},write:async u=>{calls.push(u.uid);return {}}});
    await assert.rejects(account.backupRead('personal'),{code:'auth/no-current-user'});
    await account.register('a@example.test','test-password');await assert.rejects(account.backupWrite('personal','',0),{code:'auth/profile-unavailable'});
    await account.refresh();await assert.rejects(account.backupRead('other'),{code:'auth/profile-unavailable'});
    await account.backupRead('personal');assert.deepEqual(calls,['personal']);assert.equal(f.roomAuth.currentUser.uid,'room');
});
test('Cloud rules are closed by default, require verified password UID, monotonic revisions and capped payload',()=>{
    const rules=JSON.parse(fs.readFileSync('database.rules.json')).rules,owner=rules.accountBackups.$uid;
    assert.equal(rules.accountBackups['.read'],undefined);assert.equal(rules.accountBackups['.write'],undefined);
    for(const key of ['.read','.write']){assert.match(owner[key],/auth.uid === \$uid/);assert.match(owner[key],/auth.token.email_verified === true/);assert.match(owner[key],/auth.token.firebase.sign_in_provider === 'password'/);}
    assert.match(owner['.validate'],/data.child\('revision'\).val\(\) \+ 1/);assert.match(owner.payload['.validate'],/length <= 262144/);
    assert.equal(owner.$other['.validate'],false);assert.match(owner.updatedAt['.validate'],/=== now/);
});
test('Cloud UI is cached, requires saved selection, explicit confirmation and uses portable restore',()=>{
    const html=fs.readFileSync('www/index.html','utf8'),sw=fs.readFileSync('www/sw.js','utf8'),ui=fs.readFileSync('www/js/account.js','utf8'),storage=fs.readFileSync('www/js/state-storage.js','utf8');
    assert.ok(html.includes('js/account-backup.js')&&sw.includes('js/account-backup.js'));assert.match(ui,/JSON.stringify\(saved.ids\)!==JSON.stringify\(selection\)/);
    assert.match(ui,/root.confirm\(/);assert.match(storage,/importText\(window.BCAccountBackup.portable\(payload\)\)/);assert.match(storage,/DB.list=oldList;DB.cur=oldCur;S=oldS/);
});

// Step 18: opt-in automatic upload, acknowledged baseline and explicit conflicts.
const accountSync=require('../www/js/account-sync.js');
const syncBasePayload=cloudBackup.prepare(cloudArchive,['one']);
const syncChangedPayload=cloudBackup.prepare({list:[{...cloudArchive.list[0],name:'Modificata'}]},['one']);
const syncOtherPayload=cloudBackup.prepare({list:[{...cloudArchive.list[0],name:'Altra versione'}]},['one']);
const syncRemote=(payload=syncBasePayload,revision=1)=>({payload,revision,updatedAt:123,armies:payload?cloudBackup.decode(payload).armies:[]});
function syncMemory(){const values=new Map();return {getItem:k=>values.has(k)?values.get(k):null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k),values};}
test('Sync opt-in requires matching acknowledged cloud and saves no army content',async()=>{
    await assert.rejects(accountSync.baseline(['one'],syncRemote('',0),syncBasePayload));
    const state=await accountSync.baseline(['one'],syncRemote(),syncBasePayload);
    const memory=syncMemory(),store=accountSync.createStore(memory);
    assert.equal(store.activeUid(),null);store.enable('alice',state);assert.equal(store.activeUid(),'alice');assert.deepEqual(store.read('alice'),state);assert.equal(store.read('bob'),null);
    assert.doesNotMatch(JSON.stringify([...memory.values]),/Hero|Sword|Prima|notes/);
    store.disable('alice');assert.equal(store.activeUid(),null);assert.equal(store.read('alice'),null);
});
test('Sync metadata is strictly isolated per account and rejects corrupt baseline',async()=>{
    const store=accountSync.createStore(syncMemory()),state=await accountSync.baseline(['one'],syncRemote(),syncBasePayload);
    store.enable('alice',state);store.enable('bob',state);store.disable('alice');assert.equal(store.activeUid(),'bob');assert.deepEqual(store.read('bob'),state);
    assert.throws(()=>store.enable('bob',{...state,hash:'invalid'}));assert.throws(()=>store.read('../alice'));
});
test('Sync uploads local changes only when cloud revision and fingerprint match',async()=>{
    const state=await accountSync.baseline(['one'],syncRemote(),syncBasePayload);
    assert.equal((await accountSync.plan(state,['one'],syncChangedPayload,syncRemote())).kind,'upload');
    assert.equal((await accountSync.plan(state,['one'],syncBasePayload,syncRemote())).kind,'current');
    assert.equal((await accountSync.plan(state,['one'],syncChangedPayload,syncRemote(syncOtherPayload,1))).kind,'conflict');
});
test('Sync treats remote updates or deletion as conflicts and never resurrects backup',async()=>{
    const state=await accountSync.baseline(['one'],syncRemote(),syncBasePayload);
    for(const remote of [syncRemote(syncOtherPayload,2),syncRemote('',2),syncRemote('',0)]){
        assert.equal((await accountSync.plan(state,['one'],syncChangedPayload,remote)).kind,'conflict');
        assert.equal((await accountSync.plan(state,['one'],syncBasePayload,remote)).kind,'conflict');
    }
    const match=await accountSync.plan(state,['one'],syncChangedPayload,syncRemote(syncChangedPayload,2));assert.equal(match.kind,'current');assert.equal(match.revision,2);
});
test('Sync pauses changed selection and persisted conflict without network request',async()=>{
    const state=await accountSync.baseline(['one'],syncRemote(),syncBasePayload),auth={backupRead:async()=>{throw Error('unexpected network')}};
    assert.equal((await accountSync.tick({uid:'alice',state,ids:['two'],payload:syncChangedPayload,auth,stillCurrent:()=>true})).kind,'selection');
    assert.equal((await accountSync.tick({uid:'alice',state:{...state,state:'conflict'},ids:['one'],payload:syncChangedPayload,auth,stillCurrent:()=>true})).kind,'conflict');
});
test('Sync tick uploads once and advances only on exact server confirmation',async()=>{
    const state=await accountSync.baseline(['one'],syncRemote(),syncBasePayload),calls=[];
    const auth={backupRead:async uid=>{calls.push(['read',uid]);return syncRemote()},backupWrite:async(uid,payload,rev)=>{calls.push(['write',uid,payload,rev]);return syncRemote(payload,rev+1)}};
    const result=await accountSync.tick({uid:'alice',state,ids:['one'],payload:syncChangedPayload,auth,stillCurrent:()=>true});
    assert.equal(result.kind,'synced');assert.equal(result.revision,2);assert.equal(result.hash,await accountSync.hash(syncChangedPayload));assert.equal(calls.length,2);assert.deepEqual(calls[1],['write','alice',syncChangedPayload,1]);
});
test('Sync tick refuses overwrite after remote change and stale server revision',async()=>{
    const state=await accountSync.baseline(['one'],syncRemote(),syncBasePayload);let writes=0;
    const run=auth=>accountSync.tick({uid:'alice',state,ids:['one'],payload:syncChangedPayload,auth,stillCurrent:()=>true});
    const result=await run({backupRead:async()=>syncRemote(syncOtherPayload,2),backupWrite:async()=>{writes++;}});assert.equal(result.kind,'conflict');assert.equal(writes,0);
    const race=await run({backupRead:async()=>syncRemote(),backupWrite:async()=>{writes++;throw {code:'backup/denied'};}});assert.equal(race.kind,'conflict');assert.equal(writes,1);
});
test('Sync timeout or unconfirmed write never advances local baseline',async()=>{
    const state=await accountSync.baseline(['one'],syncRemote(),syncBasePayload);let writes=0;
    const run=auth=>accountSync.tick({uid:'alice',state,ids:['one'],payload:syncChangedPayload,auth,stillCurrent:()=>true});
    assert.equal((await run({backupRead:async()=>syncRemote(),backupWrite:async()=>{writes++;throw Error('timeout')}})).kind,'uncertain');
    assert.equal((await run({backupRead:async()=>syncRemote(),backupWrite:async()=>{writes++;return syncRemote(syncOtherPayload,2)}})).kind,'uncertain');assert.equal(writes,2);
    assert.equal(state.revision,1);
});
test('Sync rechecks identity, selection, visibility and payload before writing',async()=>{
    const state=await accountSync.baseline(['one'],syncRemote(),syncBasePayload);let current=true,writes=0;
    const result=await accountSync.tick({uid:'alice',state,ids:['one'],payload:syncChangedPayload,auth:{backupRead:async()=>{current=false;return syncRemote()},backupWrite:async()=>{writes++;}},stillCurrent:()=>current});
    assert.equal(result.kind,'deferred');assert.equal(writes,0);
});
test('Sync compares with durable archive in both storage formats and ignores photos',()=>{
    const m=syncMemory();m.setItem('lotr_bc_online_v2',JSON.stringify(cloudArchive));const compact=structuredClone(cloudArchive);compact.list[0].data.h[0].img='img:compact-private';m.setItem('lotr_bc_online_v3',JSON.stringify(compact));
    assert.equal(accountSync.persistedPayload(['one'],false,cloudBackup.prepare,m),syncBasePayload);
    assert.equal(accountSync.persistedPayload(['one'],true,cloudBackup.prepare,m),syncBasePayload);
    assert.throws(()=>accountSync.persistedPayload(['one'],false,cloudBackup.prepare,syncMemory()));
});
test('Sync UI is optional, cached and wakes after durable saves and network recovery; manual restore and deletion stop sync',()=>{
    const html=fs.readFileSync('www/index.html','utf8'),sw=fs.readFileSync('www/sw.js','utf8'),ui=fs.readFileSync('www/js/account.js','utf8'),storage=fs.readFileSync('www/js/state-storage.js','utf8');
    assert.ok(html.includes('js/account-sync.js')&&sw.includes('js/account-sync.js'));assert.match(ui,/syncStore\(\).activeUid\(\)/);
    assert.match(ui,/MIN_SYNC_INTERVAL=60000, SYNC_POLL=300000/);assert.match(ui,/addEventListener\('online'/);assert.match(ui,/persistedPayload/);
    assert.match(ui,/stopSync\(uid\);const count=restoreCloudBackup/);assert.match(ui,/stopSync\(uid\);clearCloud\(\);const result=await auth.backupWrite\(uid,''/);
    assert.match(storage,/BCAccountSyncNotify\?\.\(\)/);
});

// Step 19 — authenticated account closure, terminal privacy marker, no room changes.
async function deletionFixture({reauthFails=false,closeFails=false,deleteFails=false,unverified=false}={}){
    const f=await accountFixture(),order=[];
    f.adapter.EmailAuthProvider={credential:(email,password)=>({email,password})};
    f.adapter.reauthenticateWithCredential=async(u,c)=>{order.push('reauth');assert.equal(c.email,u.email);if(reauthFails)throw {code:'auth/invalid-credential'};};
    f.adapter.deleteUser=async u=>{order.push('delete');assert.equal(u,f.auth.currentUser);if(deleteFails)throw Error('network');f.auth.currentUser=null;};
    const transport={close:async u=>{order.push('close');assert.equal(u.uid,'personal');if(closeFails)throw {code:'backup/denied'};return {closed:true};}};
    const account=f.createAccountAuth(config,f.adapter,transport);
    if(unverified)await account.register('a@example.test','test-password');else await account.login('a@example.test','test-password');
    return {...f,account,order,transport};
}
test('Account deletion reauthenticates, stops local automation, closes backup then deletes Auth',async()=>{
    const f=await deletionFixture();assert.deepEqual(await f.account.deleteAccount('personal','test-password',()=>f.order.push('local')),{deleted:true});
    assert.deepEqual(f.order,['reauth','local','close','delete']);assert.equal(await f.account.ready(),null);assert.equal(f.roomAuth.currentUser.uid,'room');
});
test('Incorrect password never touches backup or account',async()=>{
    const f=await deletionFixture({reauthFails:true});await assert.rejects(f.account.deleteAccount('personal','wrong',()=>f.order.push('local')),{code:'auth/invalid-credential'});
    assert.deepEqual(f.order,['reauth']);assert.equal((await f.account.ready()).uid,'personal');
});
test('Wrong identity and anonymous identity cannot delete personal account',async()=>{
    const f=await deletionFixture();await assert.rejects(f.account.deleteAccount('other','test-password'),{code:'auth/invalid-credential'});
    f.auth.currentUser={uid:'room',isAnonymous:true};await assert.rejects(f.account.deleteAccount('room','test-password'),{code:'auth/no-current-user'});assert.deepEqual(f.order,[]);
});
test('Closure denied or uncertain never deletes Auth',async()=>{
    const f=await deletionFixture({closeFails:true});await assert.rejects(f.account.deleteAccount('personal','test-password'),{code:'backup/denied'});
    assert.deepEqual(f.order,['reauth','close']);assert.equal((await f.account.ready()).uid,'personal');
    f.transport.close=async()=>({closed:false});await assert.rejects(f.account.deleteAccount('personal','test-password'),{code:'backup/network'});assert.ok(!f.order.includes('delete'));
});
test('Failed Auth deletion reports partial closure without claiming success',async()=>{
    const f=await deletionFixture({deleteFails:true});await assert.rejects(f.account.deleteAccount('personal','test-password'),{code:'auth/delete-incomplete'});
    assert.deepEqual(f.order,['reauth','close','delete']);assert.equal((await f.account.ready()).uid,'personal');
    f.adapter.deleteUser=async()=>{f.auth.currentUser=null;};assert.equal((await f.account.deleteAccount('personal','test-password')).deleted,true);
});
test('Unverified user can request closure without reading or writing normal backups',async()=>{
    const f=await deletionFixture({unverified:true});assert.equal((await f.account.ready()).verified,false);
    assert.equal((await f.account.deleteAccount('personal','test-password')).deleted,true);
});
test('Identity change or local cleanup failure prevents closure',async()=>{
    const f=await deletionFixture();await assert.rejects(f.account.deleteAccount('personal','test-password',()=>{throw Error('storage');}));assert.deepEqual(f.order,['reauth']);
    f.adapter.reauthenticateWithCredential=async()=>{f.auth.currentUser={uid:'other'};};await assert.rejects(f.account.deleteAccount('personal','test-password'));assert.ok(!f.order.includes('close'));
});
test('Terminal backup marker contains no payload and blocks automatic sync',async()=>{
    assert.deepEqual(cloudBackup.parseRemote({closed:true}),{closed:true,revision:0,updatedAt:0,payload:'',armies:[]});
    assert.throws(()=>cloudBackup.parseRemote({closed:true,payload:'secret'}));
    const baseline=await accountSync.baseline(['one'],syncRemote(),syncBasePayload);
    assert.deepEqual(await accountSync.plan(baseline,['one'],syncBasePayload,cloudBackup.parseRemote({closed:true})),{kind:'conflict'});
});
test('Closure transport sends only terminal marker using current personal token',async()=>{
    const {createBackupTransport}=await import('../src/account-backup.mjs');
    const transport=createBackupTransport(config,async(url,o)=>{assert.equal(new URL(url).pathname,'/accountBackups/personal.json');assert.equal(o.method,'PUT');assert.deepEqual(JSON.parse(o.body),{closed:true});return {ok:true,json:async()=>({closed:true})};});
    assert.equal((await transport.close({uid:'personal',getIdToken:async force=>{assert.equal(force,true);return 'token';}})).closed,true);
});
test('Account deletion removes only that account selection and sync metadata',()=>{
    const storage=syncMemory(),profile=personalProfile.createStore(storage),armies=personalProfile.listArmies(profileArchive);
    profile.save('uidA',['one'],armies);profile.save('uidB',['one'],armies);storage.setItem('lotr_bc_online_v3','army data');profile.remove('uidA');
    assert.deepEqual(profile.read('uidA',armies).ids,[]);assert.deepEqual(profile.read('uidB',armies).ids,['one']);assert.equal(storage.getItem('lotr_bc_online_v3'),'army data');
});
test('Delete UI requires typed confirmation, password and explicit click with secrets cleared',()=>{
    const html=fs.readFileSync('www/index.html','utf8'),ui=fs.readFileSync('www/js/account.js','utf8');
    assert.match(html,/id="bcAccountDeletePassword" type="password"/);assert.match(html,/id="bcAccountDeleteSubmit" type="button"/);assert.match(ui,/phrase!=='ELIMINA'/);assert.match(ui,/clearSecrets\(\);\s*perform\(async auth=>\{/);
});

// Step 20: no account UID substitution or implicit guest fallback.
test('Personal room identity must be verified, non-anonymous and exact',async()=>{
    const {matchesPersonalIdentity}=await import('../src/online-sdk.mjs');
    const valid={uid:'a',isAnonymous:false,emailVerified:true};
    assert.equal(matchesPersonalIdentity(valid,'a'),true);
    for(const user of [null,{...valid,uid:'b'},{...valid,emailVerified:false},{...valid,isAnonymous:true}])assert.equal(matchesPersonalIdentity(user,'a'),false);
    assert.equal(matchesPersonalIdentity(valid,null),false);
});
test('Recovery records partition by guest or exact personal identity',()=>{
    const {sameOwner}=require('../www/js/online-lobby.js');
    assert.equal(sameOwner({},null),true);
    assert.equal(sameOwner({personalUid:'a'},{uid:'a'}),true);
    assert.equal(sameOwner({personalUid:'a'},{uid:'b'}),false);
    assert.equal(sameOwner({personalUid:'a'},null),false);
    assert.equal(sameOwner({}, {uid:'a'}),false);
});

test('v2 rating wire validates maximal combinations, roles, assigned scenario and permanent wanderer',()=>{
 const h={rating:100,hasWanderer:false},g={rating:180,hasWanderer:false};
 const a=setupUtils.advantage(setupId,'multi',setupUtils.encode(80,{infl:1,rr:2,xp:1}));
 assert.equal(a.c,75);assert.equal(setupUtils.validateChoice(a,2,h,g,'host'),true);
 assert.equal(setupUtils.validateChoice(a,2,h,g,'guest'),false);
 assert.equal(setupUtils.validateChoice(setupUtils.advantage(setupId,'rr'),2,h,g,'host'),false);
 assert.equal(setupUtils.validateChoice(setupUtils.advantage(setupId,'rr'),1,h,g,'host'),true);
 const raw={version:2,id:setupId,advantage:a,scenario:setupUtils.scenario(setupId,'manual',1),ready:{h:setupId,g:setupId}};
 assert.ok(setupUtils.readSetup(raw,'h','g').locked);
 assert.equal(setupUtils.readSetup({...raw,advantage:{...a,c:80}},'h','g').locked,false);
 const wd=setupUtils.advantage(setupId,'multi',setupUtils.encode(100,{wd:1,rr:2},'',setupUtils.wanderers[0]));
 assert.equal(setupUtils.validateChoice(wd,2,h,{...g,rating:200},'host'),true);
 assert.equal(setupUtils.validateChoice(wd,2,{...h,hasWanderer:true},{...g,rating:200},'host'),false);
 const amb=setupUtils.advantage(setupId,'multi',setupUtils.encode(80,{amb:1,rr:3}));
 assert.equal(setupUtils.validateChoice(amb,2,h,g,'host',true),false);
 assert.equal(setupUtils.choiceRoles({beneficiary:'guest'},amb).scenario,'guest');
 const u=require('../www/js/online-units.js'),d={rrUsed:0},adv={kind:'multi',mineLow:true,counts:{rr:2}};
 for(let i=0;i<4;i++)assert.equal(u.useReroll(d,adv),true);
 assert.equal(u.useReroll(d,adv),false);assert.equal(d.rrUsed,4);
});
