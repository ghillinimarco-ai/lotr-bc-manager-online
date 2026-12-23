const assert=require('node:assert/strict');
const {test}=require('node:test');
const {MessageChannel}=require('node:worker_threads');
const bridge=require('../www/js/campaign-friendly-bridge.js');
const fake=(temporary=true)=>{
 const calls=[];
 return {temporary,calls,snapshot:()=>({connected:true}),subscribe(fn){fn({connected:true});},async leave(){calls.push('leave');},
    selectScenario(...args){calls.push(args);},verifiedResult(){return {id:'friendly-'+'a'.repeat(32),score:[1,0],duration:0,temporary:true};},
    updateCompany(){throw Error('must never be called');}};
};
test('ordinary session rejected at bridge boundary',()=>{const {port1,port2}=new MessageChannel();try{assert.throws(()=>bridge.attachParent(port1,fake(false)));}finally{port1.close();port2.close();}});
test('isolated message channel forwards only fixed methods and temporary results',async()=>{
 const {port1,port2}=new MessageChannel(),session=fake(),parent=bridge.attachParent(port1,session),child=bridge.attachChild(port2);
 try{
    assert.equal(child.session.updateCompany,undefined);
    assert.equal(child.session.temporary,true);
    await child.session.selectScenario('a'.repeat(32),'manual',1);
    assert.deepEqual(session.calls[0],['a'.repeat(32),'manual',1]);
    const v=await child.session.verifiedResult();assert.equal(v.temporary,true);assert.match(v.id,/^friendly-/);
    await assert.rejects(()=>child.session.selectScenario('a'.repeat(32),'manual',{}));
    assert.equal(bridge.validArgs('set',['accountBackups/x',true]),false);
 }finally{child.dispose();await parent.dispose();}
 assert.ok(session.calls.includes('leave'));
});
test('bridge rejects result intended for ordinary registration',async()=>{
 const {port1,port2}=new MessageChannel(),session=fake();
 session.verifiedResult=()=>({id:'online-'+'a'.repeat(32),score:[1,0],duration:0});
 const parent=bridge.attachParent(port1,session),child=bridge.attachChild(port2);
 try{await assert.rejects(()=>child.session.verifiedResult());}finally{child.dispose();await parent.dispose();}
});
test('official bridge stores only its scoped unit draft and refuses application/closure',async()=>{
 const {port1,port2}=new MessageChannel(),session=fake(),id='b'.repeat(32),key='bc.campaign.official.draft.v1/test';
 session.official=true;session.snapshot=()=>({connected:true,match:{id}});session.confirmFinish=()=>session.calls.push('finish');
 const old=global.localStorage,values=new Map();
 Object.defineProperty(global,'localStorage',{configurable:true,value:{setItem:(k,v)=>values.set(k,v),getItem:k=>values.get(k)||null}});
 const parent=bridge.attachParent(port1,session,key),child=bridge.attachChild(port2,true);
 try{
    await assert.rejects(()=>child.session.confirmFinish());
    child.saveDraft('c'.repeat(32),JSON.stringify({v:1,h:[],t:[]}));
    await assert.rejects(()=>child.session.confirmFinish());
    const text=JSON.stringify({v:1,h:[{}],t:[]});child.saveDraft(id,text);
    await child.session.confirmFinish();
    assert.deepEqual(JSON.parse(values.get(key)),{id,text});
    assert.equal(values.size,1);
    await assert.rejects(()=>child.session.markApplied());
    await assert.rejects(()=>child.session.close());
    await assert.rejects(()=>child.session.verifiedResult());
    assert.deepEqual(session.calls,['finish']);
 }finally{child.dispose();await parent.dispose();Object.defineProperty(global,'localStorage',{configurable:true,value:old});}
});
test('official postbattle checkpoint is final-only, scoped, resumable and never authorizes cloud writes',async()=>{
 const {port1,port2}=new MessageChannel(),session=fake(),id='a'.repeat(32),key='bc.campaign.official.draft.v1/post-test',context={revision:1,faction:'Minas_Tirith'};
 let final=false;
 session.official=true;session.snapshot=()=>({connected:true,role:'host',match:{id,hostScore:{points:5},guestScore:{points:3},finish:final?{host:{},guest:{}}:{host:{}}}});
 const old=global.localStorage,values=new Map();
 Object.defineProperty(global,'localStorage',{configurable:true,value:{setItem:(k,v)=>values.set(k,v),getItem:k=>values.get(k)??null}});
 const acks=[];let resolveAck;const ack=()=>new Promise(r=>resolveAck=r);
 const parent=bridge.attachParent(port1,session,key,context),child=bridge.attachChild(port2,true,m=>{acks.push(m);resolveAck?.(m);});
 const data={bc:context.faction,h:[{name:'Hero',model:'Warrior',g:{}}],t:[],campaignHistory:[{id:'online-'+id,score:[5,3]}]};
 const text=JSON.stringify(data);
 try{
    child.saveDraft(id,JSON.stringify({v:1,h:[{}],t:[]}));
    await assert.rejects(()=>child.session.verifiedResult());
    let pending=ack();child.savePost(id,text,1);assert.equal((await pending).ok,false);
    final=true;
    assert.equal((await child.session.verifiedResult()).id,'friendly-'+id);
    pending=ack();child.savePost(id,JSON.stringify({...data,campaignHistory:[{id:'online-'+id,score:[3,5]}]}),2);assert.equal((await pending).ok,false);
    pending=ack();child.savePost(id,text,3);assert.equal((await pending).ok,true);
    assert.deepEqual(bridge.readPost(session,key,context),{id,revision:1,text});
    await assert.rejects(()=>child.session.verifiedResult());
    await assert.rejects(()=>child.session.markApplied());await assert.rejects(()=>child.session.close());
    values.set(key+'/post',JSON.stringify({id,revision:1,text:JSON.stringify({...data,infl:4})}));
    pending=ack();child.savePost(id,JSON.stringify({...data,infl:5}),4);assert.equal((await pending).ok,false);
    assert.equal(JSON.parse(bridge.readPost(session,key,context).text).infl,4);
    assert.equal(await parent.flush(),true);
 }finally{child.dispose();await parent.dispose();Object.defineProperty(global,'localStorage',{configurable:true,value:old});}
});
test('official commit uses acknowledged checkpoint only and rejects repeat/cross-context application',async()=>{
 const {port1,port2}=new MessageChannel(),session=fake(),id='a'.repeat(32),key='bc.campaign.official.draft.v1/commit-test';
 session.official=true;session.snapshot=()=>({connected:true,role:'host',match:{id,hostScore:{points:5},guestScore:{points:3},finish:{host:{},guest:{}}}});
 const old=global.localStorage,values=new Map();
 Object.defineProperty(global,'localStorage',{configurable:true,value:{setItem:(k,v)=>values.set(k,v),getItem:k=>values.get(k)??null,removeItem:k=>values.delete(k)}});
 let commits=0,resolveAck;
 const context={revision:1,faction:'Minas_Tirith',commit:async(post,rating,wand)=>{assert.equal(post.id,id);assert.equal(rating,101);assert.equal(wand,false);commits++;return {matchId:id,revision:2};}};
 const parent=bridge.attachParent(port1,session,key,context),child=bridge.attachChild(port2,true,m=>resolveAck(m));
 const text=JSON.stringify({bc:context.faction,h:[{name:'Hero',model:'Warrior',g:{}}],t:[],campaignHistory:[{id:'online-'+id,score:[5,3]}]});
 try{
   await assert.rejects(()=>child.session.commitPost(101,0));
   const pending=new Promise(r=>resolveAck=r);child.savePost(id,text,1);assert.equal((await pending).ok,true);
   const result=await child.session.commitPost(101,0);
   assert.equal(result.revision,2);assert.equal(values.has(key+'/post'),false);
   await assert.rejects(()=>child.session.commitPost(101,0));assert.equal(commits,1);
 }finally{child.dispose();await parent.dispose();Object.defineProperty(global,'localStorage',{configurable:true,value:old});}
});
