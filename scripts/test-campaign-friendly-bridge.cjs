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
