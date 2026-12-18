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
test('Database rules deny all writes and allow diagnostic only for own UID',()=>{
    const rules=JSON.parse(fs.readFileSync('database.rules.json')).rules;
    assert.equal(rules['.read'],false);
    assert.equal(rules['.write'],false);
    assert.deepEqual(Object.keys(rules),['.read','.write','connectionChecks']);
    assert.deepEqual(rules.connectionChecks,{'$uid':{'.read':'auth != null && auth.uid === $uid'}});
    assert.equal(JSON.parse(fs.readFileSync('firebase.json')).database.rules,'database.rules.json');
});
test('SDK uses Firebase auth and connection checks without a gameplay write',()=>{
    const src=fs.readFileSync('src/online-sdk.mjs','utf8');
    assert.match(src,/signInAnonymously\(auth\)/);
    assert.match(src,/\.info\/connected/);
    assert.match(src,/get\(ref\(database, 'connectionChecks\/' \+ user.uid\)\)/);
    assert.match(src,/finally\s*\{[^}]*goOffline\(database\)/);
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
