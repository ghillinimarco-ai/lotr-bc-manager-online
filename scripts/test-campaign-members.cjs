const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../www/js/campaign-demo.js');
const P=n=>'demo-player-'+n;
function fixture(settings={}){const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};let i=0,time=Date.parse('2026-01-01');const a=(actor=D.OWNER)=>D.adapter(storage,{actor,uuid:()=>String(++i),now:()=>new Date(time).toISOString(),makeCode:()=> (++i).toString(16).padStart(32,'0').toUpperCase()});const owner=a(),c=owner.create({name:'Test',...settings});const invite=(kind='player',days=1,maxUses=1)=>owner.invite(c.id,kind,days,maxUses).code;const join=(n,kind='player')=>a(P(n)).join(invite(kind));return {a,owner,c,invite,join,storage,advance:ms=>time+=ms};}
test('legacy 24.2 archive migrated without losing settings',()=>{const f=fixture({founderPlayer:true});let db=JSON.parse(f.storage.getItem(D.KEY));delete db.campaigns[0].members;delete db.campaigns[0].invites;delete db.campaigns[0].requests;delete db.campaigns[0].events[0].readBy;db.campaigns[0].events[0].read=true;f.storage.setItem(D.KEY,JSON.stringify(db));assert.equal(D.playerCount(f.owner.get(f.c.id)),1);assert.equal(f.owner.get(f.c.id).events[0].read,true);assert.equal(f.owner.get(f.c.id).settings.name,'Test')});
test('direct join consumes code once',()=>{const f=fixture({entry:'direct'}),code=f.invite();assert.equal(f.a(P(1)).join(code).state,'active');assert.throws(()=>f.a(P(2)).join(code));assert.equal(D.playerCount(f.owner.get(f.c.id)),1)});
function legacyPending(f,n,kind='player'){const db=JSON.parse(f.storage.getItem(D.KEY));db.campaigns[0].requests.push({id:P(n),kind,state:'pending',date:'2026-01-01',code:'legacy'});f.storage.setItem(D.KEY,JSON.stringify(db));}
test('legacy approval request private until approved',()=>{const f=fixture();legacyPending(f,1);assert.equal(f.a(P(1)).list().length,0);assert.throws(()=>f.a(P(1)).get(f.c.id));f.owner.decide(f.c.id,P(1),true);assert.equal(f.a(P(1)).list().length,1)});
test('legacy rejection requires reason, visible to requester',()=>{const f=fixture();legacyPending(f,1);assert.throws(()=>f.owner.decide(f.c.id,P(1),false,''));f.owner.decide(f.c.id,P(1),false,'Capienza');assert.equal(f.a(P(1)).myRequests()[0].reason,'Capienza');assert.equal(f.a(P(1)).list().length,0)});
test('expired or revoked code denied',()=>{const f=fixture(),code=f.invite();f.advance(86400000);assert.throws(()=>f.a(P(1)).join(code));const v=f.invite();f.owner.revokeInvite(f.c.id,v);assert.throws(()=>f.a(P(1)).join(v));});
test('unverified and guest cannot join or create',()=>{const f=fixture(),code=f.invite();for(const id of ['demo-guest','demo-unverified']){assert.throws(()=>f.a(id).join(code));assert.throws(()=>f.a(id).create({name:'x'}))}assert.equal(f.a(P(1)).join(code).state,'active')});
test('founder player counts towards capacity',()=>{const f=fixture({founderPlayer:true,limit:1});assert.throws(()=>f.invite());assert.equal(D.playerCount(f.owner.get(f.c.id)),1)});
test('capacity rechecked at redemption',()=>{const f=fixture({entry:'direct',limit:1}),v=f.invite(),w=f.invite();f.a(P(1)).join(v);assert.throws(()=>f.a(P(2)).join(w));assert.equal(D.playerCount(f.owner.get(f.c.id)),1)});
test('capacity rechecked at legacy approval',()=>{const f=fixture({limit:1});legacyPending(f,1);legacyPending(f,2);f.owner.decide(f.c.id,P(1),true);assert.throws(()=>f.owner.decide(f.c.id,P(2),true));assert.equal(f.owner.get(f.c.id).requests[1].state,'pending')});
test('absolute twenty-player cap',()=>{const f=fixture({entry:'direct',founderPlayer:true});for(let i=1;i<=19;i++)f.join(i);assert.equal(D.playerCount(f.owner.get(f.c.id)),20);assert.throws(()=>f.invite())});
test('observer does not consume player seat',()=>{const f=fixture({entry:'direct',spectators:true,limit:1,founderPlayer:true});f.join(1,'observer');assert.equal(D.playerCount(f.owner.get(f.c.id)),1);assert.equal(D.role(f.a(P(1)).get(f.c.id),P(1)),'Osservatore')});
test('observer disabled',()=>{const f=fixture();assert.throws(()=>f.invite('observer'))});
test('late entry disabled after start',()=>{const f=fixture({entry:'direct'}),code=f.invite();f.owner.transition(f.c.id,'active');assert.throws(()=>f.a(P(1)).join(code));assert.throws(()=>f.invite())});
test('late entry enabled but suspended blocked',()=>{const f=fixture({entry:'direct',lateJoin:true}),code=f.invite();f.owner.transition(f.c.id,'active');f.a(P(1)).join(code);const v=f.invite();f.owner.transition(f.c.id,'suspended');assert.throws(()=>f.a(P(2)).join(v))});
test('player cannot administer',()=>{const f=fixture({entry:'direct'});f.join(1);const p=f.a(P(1));assert.throws(()=>p.invite(f.c.id,'player'));assert.throws(()=>p.transition(f.c.id,'active'));assert.throws(()=>p.setAdmin(f.c.id,P(1),true));assert.deepEqual(p.get(f.c.id).invites,[])});
test('founder nominates and revokes several admins',()=>{const f=fixture({entry:'direct'});f.join(1);f.join(2);f.owner.setAdmin(f.c.id,P(1),true);f.owner.setAdmin(f.c.id,P(2),true);const p=f.a(P(1));assert.ok(D.admin(p.get(f.c.id),P(1)));p.invite(f.c.id,'player');assert.throws(()=>p.setAdmin(f.c.id,P(2),false));f.owner.setAdmin(f.c.id,P(1),false);assert.throws(()=>p.invite(f.c.id,'player'))});
test('observer remains read only',()=>{const f=fixture({entry:'direct',spectators:true});f.join(1,'observer');assert.throws(()=>f.owner.setAdmin(f.c.id,P(1),true));assert.throws(()=>f.a(P(1)).invite(f.c.id,'player'))});
test('founder and other administrators protected from expulsion',()=>{const f=fixture({entry:'direct'});f.join(1);f.join(2);f.owner.setAdmin(f.c.id,P(1),true);f.owner.setAdmin(f.c.id,P(2),true);assert.throws(()=>f.a(P(1)).expel(f.c.id,D.OWNER,'why'));assert.throws(()=>f.owner.expel(f.c.id,P(2),'why'))});
test('expulsion revokes read access and preserves reason',()=>{const f=fixture({entry:'direct'});f.join(1);assert.throws(()=>f.owner.expel(f.c.id,P(1),''));f.owner.expel(f.c.id,P(1),'Motivo');assert.throws(()=>f.a(P(1)).get(f.c.id));assert.equal(f.owner.get(f.c.id).members[1].reason,'Motivo');assert.throws(()=>f.join(1))});
test('retirement frees seat and keeps history',()=>{const f=fixture({entry:'direct',limit:1});f.join(1);f.a(P(1)).withdraw(f.c.id);assert.equal(f.owner.get(f.c.id).members[1].state,'retired');assert.equal(D.playerCount(f.owner.get(f.c.id)),0);f.join(2);assert.equal(f.a(P(1)).list().length,0)});
test('founder cannot simply withdraw',()=>{const f=fixture();assert.throws(()=>f.owner.withdraw(f.c.id))});
test('concluded campaigns are read-only',()=>{const f=fixture({entry:'direct'});f.join(1);f.owner.transition(f.c.id,'concluded');assert.throws(()=>f.owner.setAdmin(f.c.id,P(1),true));assert.throws(()=>f.owner.expel(f.c.id,P(1),'why'));assert.throws(()=>f.invite());});
test('unread notifications isolated by profile',()=>{const f=fixture({entry:'direct'});f.join(1);f.a(P(1)).markRead();assert(f.a(P(1)).noticeList().every(e=>e.read));assert(f.owner.noticeList().some(e=>!e.read));assert.deepEqual(f.a(P(2)).noticeList(),[])});
test('multiple campaigns per profile',()=>{const f=fixture({entry:'direct'});f.join(1);const second=f.owner.create({name:'Second',entry:'direct'});f.a(P(1)).join(f.owner.invite(second.id,'player').code);assert.equal(f.a(P(1)).list().length,2)});
test('duplicate member cannot consume second invite',()=>{const f=fixture();f.join(1);const code=f.invite();assert.throws(()=>f.a(P(1)).join(code));assert.equal(f.owner.get(f.c.id).invites.find(v=>v.code===code).state,'open')});
test('unauthorized member cannot approve or revoke invitations',()=>{const f=fixture();f.join(1);legacyPending(f,2);const code=f.invite();const p=f.a(P(1));assert.throws(()=>p.decide(f.c.id,P(2),true));assert.throws(()=>p.revokeInvite(f.c.id,code));assert.deepEqual(p.get(f.c.id).requests,[])});

test('default invite reusable with automatic admission',()=>{const f=fixture({entry:'approval'});const v=f.owner.invite(f.c.id,'player');assert.equal(v.maxUses,20);for(let n=1;n<=3;n++)assert.equal(f.a(P(n)).join(v.code).state,'active');const actual=f.owner.get(f.c.id);assert.equal(D.playerCount(actual),3);assert.equal(actual.invites[0].redeemedBy.length,3);assert.equal(actual.invites[0].state,'open');assert.equal(actual.requests.length,0);assert.equal(f.a(P(1)).get(f.c.id).settings.entry,'direct')});
test('reusable invite exhausted only after distinct profiles',()=>{const f=fixture(),code=f.invite('player',7,2);f.a(P(1)).join(code);assert.throws(()=>f.a(P(1)).join(code));f.a(P(2)).join(code);assert.throws(()=>f.a(P(3)).join(code));assert.equal(f.owner.get(f.c.id).invites[0].state,'used')});
test('shared invite cannot exceed remaining player capacity; failures do not consume use',()=>{const f=fixture({limit:2,founderPlayer:true});const code=f.invite('player',1,20);f.a(P(1)).join(code);assert.throws(()=>f.a(P(2)).join(code));assert.equal(f.owner.get(f.c.id).invites[0].redeemedBy.length,1);assert.equal(D.playerCount(f.owner.get(f.c.id)),2)});
test('revoke partially used shared invite without removing members',()=>{const f=fixture(),code=f.invite('player',1,3);f.a(P(1)).join(code);f.owner.revokeInvite(f.c.id,code);assert.throws(()=>f.a(P(2)).join(code));assert.equal(f.a(P(1)).list().length,1)});
test('expired partially used invite denied',()=>{const f=fixture(),code=f.invite('player',1,3);f.a(P(1)).join(code);f.advance(86400000);assert.throws(()=>f.a(P(2)).join(code));assert.equal(f.owner.inviteState(f.owner.get(f.c.id).invites[0]),'expired')});
test('same retired player cannot reuse shared invitation',()=>{const f=fixture(),code=f.invite('player',1,3);f.a(P(1)).join(code);f.a(P(1)).withdraw(f.c.id);assert.throws(()=>f.a(P(1)).join(code));f.a(P(2)).join(code);assert.equal(f.owner.get(f.c.id).invites[0].redeemedBy.length,2)});
test('shared observer invitation keeps fixed role and no player places',()=>{const f=fixture({spectators:true,founderPlayer:true,limit:1});const code=f.invite('observer',1,3);f.a(P(1)).join(code);f.a(P(2)).join(code);assert.equal(D.playerCount(f.owner.get(f.c.id)),1);assert.equal(D.role(f.a(P(1)).get(f.c.id),P(1)),'Osservatore')});
test('legacy open code remains single-use but joins directly',()=>{const f=fixture();const code=f.invite();const db=JSON.parse(f.storage.getItem(D.KEY));const c=db.campaigns[0];c.settings.entry='approval';delete c.invites[0].maxUses;delete c.invites[0].redeemedBy;f.storage.setItem(D.KEY,JSON.stringify(db));assert.equal(f.a(P(1)).join(code).state,'active');assert.throws(()=>f.a(P(2)).join(code))});
test('new invitation resolves matching legacy pending automatically',()=>{const f=fixture();legacyPending(f,1);const code=f.invite('player',1,4);f.a(P(1)).join(code);assert.equal(f.a(P(1)).myRequests()[0].state,'approved');assert.equal(f.a(P(1)).list().length,1)});
test('max uses invalid rejected and no new code stored',()=>{const f=fixture();for(const n of [0,21,1.5,NaN])assert.throws(()=>f.invite('player',1,n));assert.equal(f.owner.get(f.c.id).invites.length,0)});
test('invitation does not bypass company approval',()=>{const f=fixture({companyApproval:true}),code=f.invite('player',1,2);f.a(P(1)).join(code);const x=f.a(P(1)).enrollCompany(f.c.id,{kind:'new',name:'Ronda',faction:'Demo'});assert.equal(x.state,'pending');assert.throws(()=>f.a(P(1)).friendly(f.c.id,x.id));f.owner.decideCompany(f.c.id,x.id,true);assert.ok(f.a(P(1)).friendly(f.c.id,x.id).temporary)});

// Exercise the actual UI event handlers with a minimal DOM harness, without
// browser-native confirm/prompt (these may be disabled in embedded previews).
function uiHarness(f){
  const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
  let root,modal;
  function element(){
    const node={listeners:{},children:[],dataset:{},innerHTML:'',value:'',
      addEventListener(type,fn){this.listeners[type]=fn},setAttribute(){},focus(){},scrollIntoView(){},
      append(n){this.children.push(n);n.parentNode=this;modal=n},prepend(n){this.append(n)},
      remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(n=>n!==this)},
      showModal(){this.open=true},close(){this.open=false;this.listeners.close?.({stopPropagation(){}})},
      querySelector(sel){return this[sel]??(this[sel]=element())}
    };return node;
  }
  const doc={createElement:()=>element(),body:{append(n){root=n}}};
  const context={window:{BCCampaignDemo:{...D,adapter:(_s,o)=>f.a(o.actor)},BCCampaignCompany:require('../www/js/campaign-company.js'),localStorage:f.storage},document:doc,location:{search:'?campaign-preview=1',hash:''},URLSearchParams,URL};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../www/js/campaign-ui.js'),'utf8'),context);
  context.window.BCCampaignUI.open();
  const body=root.querySelector('main');
  const begin=(cp,extra={})=>root.listeners.click({target:{closest:()=>({dataset:{cp,id:f.c.id,...extra}})}});
  async function accept(pending,reason){assert.ok(modal.open);modal.listeners.submit({preventDefault(){},stopPropagation(){},target:{elements:{reason:{value:reason??''}}}});await pending;}
  async function cancel(pending){modal.querySelector('.cp-cancel').listeners.click();await pending;}
  return {body,begin,accept,cancel};
}
test('legacy membership decisions via app dialog, no native browser prompts',async()=>{
  const f=fixture();legacyPending(f,1);legacyPending(f,2);const u=uiHarness(f);
  await u.begin('invites');assert.match(u.body.innerHTML,/Richieste precedenti \(2\)/);
  await u.cancel(u.begin('approve',{uid:P(1)}));assert.equal(f.a(P(1)).myRequests()[0].state,'pending');
  await u.accept(u.begin('approve',{uid:P(1)}));assert.equal(f.a(P(1)).list().length,1);
  await u.accept(u.begin('reject',{uid:P(2)}),'Motivazione');assert.equal(f.a(P(2)).myRequests()[0].reason,'Motivazione');
});
test('company decisions via visible list actions unlock friendly simulation',async()=>{
  const f=fixture({companyApproval:true});f.join(1);f.join(2);
  const x=f.a(P(1)).enrollCompany(f.c.id,{kind:'new',name:'Ronda',faction:'Demo'});
  const y=f.a(P(2)).enrollCompany(f.c.id,{kind:'new',name:'Seconda',faction:'Demo'});
  const u=uiHarness(f);await u.begin('companies');assert.match(u.body.innerHTML,/Approva compagnia/);
  await u.accept(u.begin('approveCompany',{company:x.id}));assert.equal(f.a(P(1)).companyView(f.c.id,x.id).state,'approved');
  await u.accept(u.begin('rejectCompany',{company:y.id}),'Regolamento');assert.equal(f.a(P(2)).companyView(f.c.id,y.id).state,'rejected');
  assert.ok(f.a(P(1)).friendly(f.c.id,x.id).temporary);
});
test('own pending company explains second admin requirement rather than self approval',async()=>{
  const f=fixture({companyApproval:true,founderPlayer:true});f.owner.enrollCompany(f.c.id,{kind:'new',name:'Ronda',faction:'Demo'});
  const u=uiHarness(f);await u.begin('companies');assert.match(u.body.innerHTML,/altro amministratore/);assert.doesNotMatch(u.body.innerHTML,/data-cp="approveCompany"/);
});
test('legacy approval explicitly blocked while offline',()=>{const f=fixture();legacyPending(f,1);assert.throws(()=>D.adapter(f.storage,{actor:D.OWNER,online:false}).decide(f.c.id,P(1),true),/online/);assert.equal(f.a(P(1)).myRequests()[0].state,'pending')});
