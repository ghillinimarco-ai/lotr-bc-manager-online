const test=require('node:test'),assert=require('node:assert/strict');
global.window={};require('../www/js/campaign-cloud-ui.js');
const {parseCampaignInvite,narrativePage}=window.BCCampaignCloudUI;
const code='a'.repeat(32)+'.'+'b'.repeat(32),ordinary='CP-ABC-DEF';
test('unified campaign invite routing exact narrative token, ordinary preserved, link parsed once',()=>{
 assert.deepEqual(parseCampaignInvite(' '+code+' '),{code,narrative:true});
 assert.deepEqual(parseCampaignInvite('https://test.invalid/#campaign-invite='+encodeURIComponent(code)),{code,narrative:true});
 assert.deepEqual(parseCampaignInvite(ordinary),{code:ordinary,narrative:false});
 assert.deepEqual(parseCampaignInvite('https://test.invalid/#campaign-invite='+ordinary),{code:ordinary,narrative:false});
 assert.equal(parseCampaignInvite(code+'-wrong').narrative,false);
});
const row={id:'a'.repeat(32),title:'Percorso',mode:'narrative',revision:4,role:'admin',status:'active'};
test('verified narrative page maps status into shared home without importing private metadata',()=>{
 const r=narrativePage({items:[{...row,private:'never'},{...row,id:'b'.repeat(32),status:'completed'}],next:5},0);
 assert.deepEqual(r,{items:[{id:row.id,meta:{name:'Percorso',mode:'narrative',status:'active'}},{id:'b'.repeat(32),meta:{name:'Percorso',mode:'narrative',status:'concluded'}}],next:5});
 assert.equal(narrativePage({items:[],next:null},30).next,null);
});
test('malformed, duplicate, unexpected pagination and foreign modes rejected',()=>{
 for(const page of [{items:[row,row],next:null},{items:[{...row,status:'unknown'}],next:null},{items:[{...row,id:'../../'}],next:null},{items:[{...row,mode:'free'}],next:null},{items:[row],next:0},{items:[row],next:10},{items:[{...row,revision:0}],next:null},{items:[{...row,role:'owner'}],next:null}]){
  assert.throws(()=>narrativePage(page,0));
 }
});
