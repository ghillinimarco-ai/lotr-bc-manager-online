'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const N=require('../www/js/campaign-navigation.js');
const uid='self';
const ids=m=>m.entries.map(e=>e.id);
const ordinary=(mode='free',status='active',kind='player',admin=false,owner='other',changes={})=>N.ordinary({mode,status,owner,changes},{kind,state:'active',admin},uid);
const narrative=(role='player',isPlayer=true,isOwner=false,status='active',extra={})=>N.narrative({mode:'narrative',role,isPlayer,isOwner,status,slots:[],...extra},uid);
for(const mode of ['free','turns'])for(const status of ['preparation','active','suspended','concluded','archived'])for(const kind of ['player','organizer','observer'])for(const admin of [false,true])test('ordinary '+[mode,status,kind,admin].join('/'),()=>{
 const m=ordinary(mode,status,kind,admin,uid);
 assert.equal(m.verified,true);assert.equal(N.has(m,'company'),kind==='player');
 assert.equal(N.has(m,'manage'),admin&&kind!=='observer');assert.equal(m.owner,m.admin);
 assert.equal(m.open,['preparation','active'].includes(status));assert.equal(m.terminal,['concluded','archived'].includes(status));
 assert.equal(N.has(m,'path'),false);assert.equal(N.has(m,'ranking'),true);assert.equal(N.has(m,'notifications'),true);
 assert.equal(ids(m).length,new Set(ids(m)).size);
 assert.equal(N.resolve(m,'manage'),m.admin?'manage':'overview');
});
for(const status of ['preparation','active','completed'])for(const [role,player,owner] of [['player',true,false],['observer',false,false],['organizer',false,false],['admin',false,false],['admin',true,false],['admin',false,true],['admin',true,true]])test('narrative '+[status,role,player,owner].join('/'),()=>{
 const m=narrative(role,player,owner,status);
 assert.equal(m.verified,true);assert.equal(N.has(m,'company'),player);assert.equal(N.has(m,'manage'),role==='admin');
 assert.equal(N.has(m,'path'),true);assert.equal(N.has(m,'ranking'),false);assert.equal(N.has(m,'notifications'),false);
 assert.equal(m.owner,owner);assert.equal(m.terminal,status==='completed');
 assert.equal(ids(m).length,new Set(ids(m)).size);
});
test('revocation and invalid roles never retain navigation',()=>{
 for(const member of [null,{state:'withdrawn',kind:'player',admin:true},{state:'expelled',kind:'player',admin:true},{state:'closed',kind:'player',admin:true},{state:'active',kind:'unknown',admin:true}]){
  const m=N.ordinary({mode:'free',status:'active',owner:uid},member,uid);assert.deepEqual(ids(m),['home']);assert.equal(N.resolve(m,'manage'),'home')
 }
 for(const v of [null,{mode:'narrative',role:'owner',isPlayer:true,isOwner:true,status:'active'},{mode:'narrative',role:'observer',isPlayer:true,isOwner:false,status:'active'},{mode:'narrative',role:'player',isPlayer:true,isOwner:true,status:'active'}])assert.deepEqual(ids(N.narrative(v,uid)),['home']);
});
test('ordinary delegation only on current eligible other-company request',()=>{
 const d={delegate:uid,target:'other',decision:null,delegateRevoked:false};
 const m=ordinary('free','active','player',false,'other',{one:d});
 assert.equal(N.has(m,'delegations'),true);assert.equal(N.has(m,'manage'),false);
 for(const x of [{...d,target:uid},{...d,delegate:'other'},{...d,delegateRevoked:true},{...d,decision:{state:'approved'}}])assert.equal(N.has(ordinary('free','active','player',false,'other',{one:x}),'delegations'),false);
 assert.equal(N.has(ordinary('free','archived','player',false,'other',{one:d}),'delegations'),false);
});
test('narrative delegation never permits imported or self approval',()=>{
 const p={uid:'other',snapshotId:'s',origin:'new',previous:1};
 assert.equal(N.has(narrative('player',true,false,'active',{delegatedProposals:[p]}),'delegations'),true);
 for(const x of [{...p,uid},{...p,origin:'existing'},{...p,previous:null},{...p,previous:undefined}])assert.equal(N.has(narrative('player',true,false,'active',{delegatedProposals:[x]}),'delegations'),false);
 assert.equal(N.has(narrative('player',true,false,'completed',{delegatedProposals:[p]}),'delegations'),false);
});
test('role changes and obsolete links resolve to safe canonical destinations',()=>{
 const before=ordinary('turns','active','player',true,uid),after=ordinary('turns','active','player',false,uid);
 assert.equal(N.resolve(before,'manage'),'manage');assert.equal(N.resolve(after,'manage'),'overview');
 assert.equal(N.resolve(after,'turns'),'battles');assert.equal(N.resolve(after,'participants'),'overview');assert.equal(N.resolve(after,'arbitrary'),'overview');
 assert.equal(N.resolve(narrative(),'ranking'),'overview');
 assert.equal(N.resolve(narrative('observer',false),'company'),'overview');
});
test('notification targets are safe and role-specific',()=>{
 const p=ordinary(),a=ordinary('free','active','organizer',true),o=ordinary('free','active','observer');
 assert.equal(N.notificationDestination(p,'companyApproved','manage'),'company');
 assert.equal(N.notificationDestination(a,'companyPending','company'),'manage');
 assert.equal(N.notificationDestination(o,'companyPending','company'),'overview');
 assert.equal(N.notificationDestination(p,'turnOpened','manage'),'battles');
 assert.equal(N.notificationDestination(p,'version','manage'),'overview');
 assert.equal(N.notificationDestination(o,'unknown','manage'),'overview');
});
test('inputs untouched and descriptors frozen',()=>{
 const meta={mode:'free',status:'active',owner:'self'},member={kind:'player',state:'active',admin:true},before=JSON.stringify({meta,member}),m=N.ordinary(meta,member,uid);
 assert.equal(JSON.stringify({meta,member}),before);assert.equal(m.roleLabel,'Fondatore · Giocatore');
 assert.ok(Object.isFrozen(m)&&Object.isFrozen(m.entries)&&m.entries.every(Object.isFrozen));
});

test('management immediately follows campaigns when authorized',()=>{for(const m of [ordinary('free','active','player',true),narrative('admin',false,true)])assert.deepEqual(ids(m).slice(0,3),['home','manage','overview']);});
