const test=require('node:test'),assert=require('node:assert/strict');
const api=import('../src/campaign-scenarios.mjs');
const sample=()=>({format:'bc-custom-scenario',version:1,id:'original',name:'Scenario di prova',description:'Testo <tag>',ending:{type:'turns',turns:6},criteria:[{label:'Obiettivo',side:'attacker',type:'fixed',points:4},{label:'Presenza',side:'defender',type:'progressive',levels:[{label:'Uno',points:1},{label:'Due',points:3}]},{label:'Turni',side:'both',type:'perTurn',points:1,limit:3}],rules:'Testo letterale'});
test('catalogue normalizes legacy definitions independently and calculates both roles',async()=>{const {normalizeCampaignScenario}=await api;const s=sample(),r=normalizeCampaignScenario(s);assert.deepEqual(r.maxima,{attacker:7,defender:6});assert.deepEqual(r.definition.influence,{mode:'standard',table:{loss:2,draw:3,win:4}});s.criteria[0].points=99;assert.equal(r.definition.criteria[0].points,4);});
test('catalogue supports custom influence and all ending/criterion types',async()=>{const {normalizeCampaignScenario}=await api;for(const ending of [{type:'quarter'},{type:'broken',d6:3},{type:'objective',text:'Obiettivo'},{type:'custom',text:'Fine'}]){const r=normalizeCampaignScenario({...sample(),ending,criteria:[{label:'C',side:'both',type:'cumulative',points:2,limit:3}],influence:{mode:'extended',table:{majorLoss:0,loss:1,draw:2,win:3,majorWin:5}}});assert.deepEqual(r.definition.ending,ending);assert.deepEqual(r.maxima,{attacker:6,defender:6});assert.equal(r.definition.influence.table.majorWin,5);}});
test('rejects unknown fields at all levels including prototype keys',async()=>{const {normalizeCampaignScenario,parseCampaignScenario}=await api;for(const v of [{...sample(),email:'private'},{...sample(),ending:{type:'turns',turns:6,code:'bad'}},{...sample(),criteria:[{...sample().criteria[0],x:1}]},{...sample(),criteria:[{...sample().criteria[1],levels:[{label:'a',points:1,x:1},{label:'b',points:2}]}]}])assert.throws(()=>normalizeCampaignScenario(v));assert.throws(()=>parseCampaignScenario(JSON.stringify(sample()).replace('"name":','"__proto__":{},"name":')));});
test('rejects malformed, oversized, future or archive files',async()=>{const {parseCampaignScenario}=await api;for(const raw of ['not json',' '.repeat(32769),JSON.stringify({...sample(),version:2}),JSON.stringify({format:'bc-custom-scenario-library',version:1,scenarios:[sample()]})])assert.throws(()=>parseCampaignScenario(raw));});
test('rejects control characters, incompatible scores, invalid criteria',async()=>{const {normalizeCampaignScenario}=await api;for(const s of [{...sample(),rules:'a\u0001b'},{...sample(),criteria:[{label:'x',side:'both',type:'fixed',points:1000}]},{...sample(),criteria:[]},{...sample(),ending:{type:'turns',turns:0}}])assert.throws(()=>normalizeCampaignScenario(s));});
test('invalid cloud records remain quarantined and occupy slots',async()=>{const {normalizeCampaignScenario,catalogueRows,nextCatalogueSlot}=await api;const d=normalizeCampaignScenario(sample()).definition,r=catalogueRows({'s1':{by:'owner',at:10,payload:JSON.stringify(d)},'s2':{by:'owner',at:10,payload:'{}'}});assert.deepEqual(r[0].definition,d);assert.deepEqual(r[1],{slot:'s2',invalid:true});assert.equal(nextCatalogueSlot(r),'s3');});
test('bounded slots cannot be forged or expanded',async()=>{const {catalogueRows,nextCatalogueSlot}=await api;assert.deepEqual(catalogueRows(null),[]);assert.throws(()=>catalogueRows({'s41':{}}));assert.throws(()=>nextCatalogueSlot(Array.from({length:40},(_,i)=>({slot:'s'+(i+1)}))));});

test('proposal parser preserves pending and decided copies, quarantines invalid metadata',async()=>{const {normalizeCampaignScenario,proposalRows}=await api;const d=normalizeCampaignScenario(sample()).definition, r={by:'player',at:10,payload:JSON.stringify(d)},decision={state:'approved',by:'admin',at:11,slot:'s2',reason:'OK'};assert.equal(proposalRows({s1:r})[0].state,'pending');assert.deepEqual(proposalRows({s1:{...r,decision}})[0].decision,decision);for(const bad of [{...decision,by:'player'},{...decision,slot:''},{...decision,reason:' '},{...decision,state:'rejected'}])assert.equal(proposalRows({s1:{...r,decision:bad}})[0].invalid,true);});
test('reason normalized without allowing blanks, excessive length or controls',async()=>{const {normalizeProposalReason}=await api;assert.equal(normalizeProposalReason('  Va bene  '),'Va bene');for(const r of ['', ' ', 'x'.repeat(241),'a\u0001b'])assert.throws(()=>normalizeProposalReason(r));});

test('standard scenario draw maps every accepted byte uniformly to the 18 indices',async()=>{
 const {drawStandardScenario,STANDARD_SCENARIOS}=await api;
 const counts=Array(STANDARD_SCENARIOS.length).fill(0);
 for(let b=0;b<252;b++)counts[drawStandardScenario(()=>b)-1]++;
 assert.deepEqual(counts,Array(18).fill(14));
});
test('standard scenario draw rejects biased tail, without returning an out-of-range index',async()=>{
 const {drawStandardScenario}=await api;const sequence=[252,253,254,255,17];let calls=0;
 assert.equal(drawStandardScenario(()=>sequence[calls++]),18);assert.equal(calls,5);
 assert.equal(drawStandardScenario(()=>0),1);
});
test('standard scenario draw fails closed for invalid or exhausted entropy',async()=>{
 const {drawStandardScenario}=await api;
 for(const v of [-1,256,1.5,undefined,NaN])assert.throws(()=>drawStandardScenario(()=>v),/Sorteggio/);
 let calls=0;assert.throws(()=>drawStandardScenario(()=>{calls++;return 255}),/Sorteggio/);assert.equal(calls,128);
 assert.ok(Array.from({length:64},()=>drawStandardScenario()).every(i=>i>=1&&i<=18));
});
