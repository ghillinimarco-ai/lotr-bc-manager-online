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

test('anti-repeat pool excludes played indices, deduplicates and falls back only on exhaustion',async()=>{
 const {standardDrawPool,drawFromStandardPool}=await api;
 assert.deepEqual(standardDrawPool([1,1,18]),{pool:Array.from({length:16},(_,i)=>i+2),playedCount:2,fallback:false});
 const all=Array.from({length:18},(_,i)=>i+1),last=standardDrawPool(all.slice(0,17));
 assert.deepEqual(last,{pool:[18],playedCount:17,fallback:false});assert.equal(drawFromStandardPool(last.pool,()=>255),18);
 assert.deepEqual(standardDrawPool(all),{pool:all,playedCount:18,fallback:true});
 assert.throws(()=>standardDrawPool([0]));assert.throws(()=>drawFromStandardPool([1,1]));
});
test('anti-repeat draw is uniform over the remaining subset',async()=>{
 const {drawFromStandardPool}=await api,pool=[2,7,18],counts=[0,0,0];
 for(let byte=0;byte<255;byte++)counts[pool.indexOf(drawFromStandardPool(pool,()=>byte))]++;
 assert.deepEqual(counts,[85,85,85]);let i=0;assert.equal(drawFromStandardPool(pool,()=>[255,2][i++]),18);
});
test('only mutually confirmed standard online matches count, not reservations or cancelled matches',async()=>{
 const {confirmedStandardIndex}=await api,r={state:'reserved',from:'a',to:'b'},room={setup:{scenario:{mode:'manual',index:9}},battle:{finish:{host:{},guest:{}}}};
 assert.equal(await confirmedStandardIndex(r,room),9);
 assert.equal(await confirmedStandardIndex({...r,cancelFrom:true},room),null);
 assert.equal(await confirmedStandardIndex({...r,state:'cancelled'},room),null);
 assert.equal(await confirmedStandardIndex(r,{...room,battle:{finish:{host:{}}}}),null);
 assert.equal(await confirmedStandardIndex(r,{...room,setup:{scenario:{mode:'none',index:0}}}),null);
});
test('offline anti-repeat distinguishes confirmed standard from custom names and discordant or partial results',async()=>{
 const {confirmedStandardIndex}=await api;
 const scenario='Chance Encounter',hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify({definition:null,scenario})))),n=>n.toString(16).padStart(2,'0')).join('');
 const a={scenario,scenarioKey:hash,scoreFor:5,scoreAgainst:3},b={...a,scoreFor:3,scoreAgainst:5},r={state:'reserved',from:'a',to:'b'};
 assert.equal(await confirmedStandardIndex({...r,offline:{a,b}},null),1);
 assert.equal(await confirmedStandardIndex({...r,offline:{a}},null),null);
 assert.equal(await confirmedStandardIndex({...r,offline:{a,b:{...b,scoreFor:4}}},null),null);
 assert.equal(await confirmedStandardIndex({...r,offline:{a:{...a,scenarioKey:'a'.repeat(64)},b:{...b,scenarioKey:'a'.repeat(64)}}},null),null);
});

test('standard draw groups are aligned to the three engine tables',async()=>{
 const {standardGroupIndices,STANDARD_SCENARIOS}=await api;
 assert.deepEqual(standardGroupIndices('all'),Array.from({length:18},(_,i)=>i+1));
 const all=['table1','table2','table3'].flatMap(standardGroupIndices);
 assert.deepEqual(all,standardGroupIndices('all'));
 assert.deepEqual(all.map(i=>STANDARD_SCENARIOS[i-1]),STANDARD_SCENARIOS);
 assert.deepEqual(standardGroupIndices('table2'),[7,8,9,10,11,12]);
});
test('custom group is validated, canonical, unique and independent',async()=>{
 const {standardGroupIndices}=await api,input=[18,1,7],group=standardGroupIndices(input);
 assert.deepEqual(group,[1,7,18]);input[0]=4;assert.deepEqual(group,[1,7,18]);
 for(const bad of [[],[1,1],[0],[19],['1'],null,'custom','table4',{},[1.2]])assert.throws(()=>standardGroupIndices(bad),/gruppo/);
});
test('anti-repeat excludes only scenarios in group and fallback stays entirely inside group',async()=>{
 const {standardDrawPool,drawFromStandardPool}=await api;
 assert.deepEqual(standardDrawPool([1,7,8,18],'table2'),{pool:[9,10,11,12],playedCount:2,fallback:false});
 assert.deepEqual(standardDrawPool([1,18],[1,7,18]),{pool:[7],playedCount:2,fallback:false});
 const result=standardDrawPool([1,7,18],[18,1,7]);
 assert.deepEqual(result,{pool:[1,7,18],playedCount:3,fallback:true});
 assert.equal(drawFromStandardPool(result.pool,()=>2),18);
});

test('official custom snapshot preserves canonical definition including roles and rewards',async()=>{
 const {normalizeCampaignScenario,customOfficialScenario}=await api;
 const {definition,maxima}=normalizeCampaignScenario(sample()),payload=JSON.stringify(definition);
 assert.deepEqual(customOfficialScenario({customScenarioSlot:'s1',customScenarioPayload:payload}),{slot:'s1',definition,maxima});
 assert.equal(customOfficialScenario({scenarioIndex:1}),null);
 assert.equal(customOfficialScenario({}),null);
});
test('custom snapshot fails closed for mixed, incomplete, malformed or noncanonical definitions',async()=>{
 const {normalizeCampaignScenario,customOfficialScenario}=await api;
 const payload=JSON.stringify(normalizeCampaignScenario(sample()).definition);
 for(const r of [{customScenarioSlot:'s1'},{customScenarioPayload:payload},{customScenarioSlot:'s41',customScenarioPayload:payload},{customScenarioSlot:'s1',customScenarioPayload:'{}'},{customScenarioSlot:'s1',customScenarioPayload:' '+payload},{customScenarioSlot:'s1',customScenarioPayload:payload,scenarioIndex:1}])assert.throws(()=>customOfficialScenario(r));
});
test('mixed groups allow only published valid slots and preserve fallback',async()=>{
 const {mixedDrawPool,drawMixed,normalizeCampaignScenario}=await api;
 const catalogue=[{slot:'s1',definition:normalizeCampaignScenario(sample()).definition},{slot:'s2',invalid:true}];
 assert.deepEqual(mixedDrawPool([1],[1,'custom:s1'],catalogue).pool,['custom:s1']);
 assert.equal(drawMixed(['custom:s1'],()=>0),'custom:s1');
 assert.equal(mixedDrawPool(['custom:s1'],['custom:s1'],catalogue).fallback,true);
 for(const group of [[],['custom:s2'],['custom:s40'],[1,1]])assert.throws(()=>mixedDrawPool([],group,catalogue));
});
test('custom online scores enforce role, criterion and exact total',()=>{
 const C=require('../www/js/custom-scenarios.js'),M=require('../www/js/online-match.js'),d=C.normalize(sample());
 const s=M.nextCustomCriterion({rev:0,points:0},d,'attacker',0,4,C);
 assert.deepEqual(M.customScore(s,d,'attacker',C),[4,0,0]);assert.equal(M.customScore(s,d,'defender',C),null);
 assert.equal(M.customScore({...s,points:5},d,'attacker',C),null);
 assert.throws(()=>M.nextCustomCriterion(s,d,'attacker',1,3,C));
 assert.throws(()=>M.nextCustomCriterion(s,d,'attacker',2,4,C));
});
