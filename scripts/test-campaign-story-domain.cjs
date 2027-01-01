const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const F=require('../tests/campaign/narrative-fixtures.js'),build=require('./build-campaign-story-sides.cjs');
const domain=import('../src/campaign-story-domain.mjs');
const ctx=(uid='userA',kind='player',admin=false)=>({uid,verified:true,allowlisted:true,accountClosed:false,member:{state:'active',kind,admin}});
const approved=bc=>({state:'approved',roster:{name:'Company',data:{bc}}});
const A={context:ctx(),approved:approved('Minas_Tirith'),side:'good'},B={context:ctx('userB'),approved:approved('Mordor'),side:'evil'};
const history=[{from:'passo',outcome:'good',to:'ponte'}];
test('faction catalogue regenerated from canonical source',()=>assert.equal(build.compile(fs.readFileSync('www/js/company-init.js','utf8')),fs.readFileSync('src/campaign-story-sides.mjs','utf8')));
test('catalogue rejects duplicate IDs',()=>assert.throws(()=>build.compile('var SIDES={"Bene":{"x":["A"]},"Male":{"y":["A"]}};')));
test('all canonical factions are exact good or evil IDs',async()=>{const d=await domain,s=(await import('../src/campaign-story-sides.mjs')).default;assert.equal(Object.keys(s).length,38);for(const [id,side] of Object.entries(s))assert.equal(d.sideForFaction(id),side);});
test('unknown, label, inherited key and non-string rejected',async()=>{const d=await domain;for(const x of ['Minas Tirith','__proto__','constructor','MORDOR',null,7])assert.throws(()=>d.sideForFaction(x));});
test('only active verified allowlisted open accounts',async()=>{const d=await domain;assert.equal(d.authorize(ctx()).kind,'player');for(const patch of [{verified:false},{allowlisted:false},{accountClosed:true},{accountClosed:undefined},{member:null},{member:{state:'withdrawn',kind:'player'}},{member:{state:'active',kind:'invalid'}},{uid:'bad/path'}])assert.throws(()=>d.authorize({...ctx(),...patch}));});
test('admin access uses authoritative role not client claim',async()=>{const d=await domain;assert.throws(()=>d.authorize({...ctx(),admin:true},true));assert.ok(d.authorize(ctx('owner','organizer',true),true).admin)});
test('player side derived from approved roster',async()=>{const d=await domain;assert.equal(d.fixedSide(ctx(),approved('Mordor')),'evil');assert.equal(d.fixedSide(ctx(),{...approved('Minas_Tirith'),side:'evil'}),'good')});
test('pending roster and observers denied',async()=>{const d=await domain;assert.throws(()=>d.fixedSide(ctx(),{...approved('Mordor'),state:'pending'}));assert.throws(()=>d.fixedSide(ctx('o','observer'),approved('Mordor')))});
test('same side replacement permitted; faction switch denied',async()=>{const d=await domain;assert.equal(d.fixedSide(ctx(),approved('Rohan'),'good'),'good');assert.throws(()=>d.fixedSide(ctx(),approved('Mordor'),'good'));assert.throws(()=>d.fixedSide(ctx(),approved('Rohan'),'unknown'))});
test('opposing official players approved',async()=>{const d=await domain;assert.deepEqual(d.officialOpponents(A,B),{first:'good',second:'evil'})});
test('same-side and same-player pairing denied',async()=>{const d=await domain;assert.throws(()=>d.officialOpponents(A,{...B,approved:approved('Rohan'),side:'good'}));assert.throws(()=>d.officialOpponents(A,{...B,context:A.context}))});
test('stale or absent fixed alignment denied',async()=>{const d=await domain;assert.throws(()=>d.officialOpponents(A,{...B,side:null}));assert.throws(()=>d.officialOpponents(A,{...B,side:'good'}))});
test('graph invalid refused; local asset cannot be published yet',async()=>{const d=await domain;assert.throws(()=>d.remoteProject(F.cases.cycle()));const p=F.sample();p.nodes[0].image={kind:'local',digest:'1'.repeat(64)};assert.throws(()=>d.remoteProject(p),/immagini personali/)});
test('progressive root projection prevents future title and links',async()=>{const d=await domain,v=d.projectView(ctx(),F.sample(),[]);assert.deepEqual(v.nodes.map(n=>n.id),['passo']);assert.ok(!('next' in v.nodes[0]));assert.ok(!('outcomes' in v.nodes[0]));assert.ok(!JSON.stringify(v).includes('Il ponte delle nebbie'));assert.ok(!('project' in v))});
test('progressive reached path only, chosen edge and text only',async()=>{const d=await domain,v=d.projectView(ctx(),F.sample(),history);assert.deepEqual(v.nodes.map(n=>n.id),['passo','ponte']);assert.deepEqual(v.nodes[0].next,{good:'ponte'});assert.deepEqual(Object.keys(v.nodes[0].outcomes),['good']);assert.ok(!('next' in v.nodes[1]));assert.ok(!JSON.stringify(v).includes('torre'))});
test('active observer gets same restricted projection; admin full',async()=>{const d=await domain;assert.equal(d.projectView(ctx('o','observer'),F.sample(),history).nodes.length,2);assert.equal(d.projectView(ctx('owner','organizer',true),F.sample(),history).project.nodes.length,6)});
test('full visibility allows whole graph for active members',async()=>{const d=await domain,p=F.sample();p.visibility='full';assert.equal(d.projectView(ctx(),p,history).project.nodes.length,6)});
test('invalid path, extra fields, false outcome and skipped steps denied',async()=>{const d=await domain;for(const h of [[{from:'ponte',outcome:'good',to:'luce'}],[{from:'passo',outcome:'evil',to:'ponte'}],[{...history[0],private:'secret'}],[...history,{from:'ponte',outcome:'draw',to:'tregua'}]])assert.throws(()=>d.projectView(ctx(),F.sample(),h))});
test('inactive account cannot get even full project',async()=>{const d=await domain,p=F.sample();p.visibility='full';assert.throws(()=>d.projectView({...ctx(),accountClosed:true},p,[]))});
test('revision requires admin and only future nodes editable',async()=>{const d=await domain,owner=ctx('owner','organizer',true);assert.throws(()=>d.reviseProject(ctx(),F.sample(),F.cases.revisionFuture(),history));assert.equal(d.reviseProject(owner,F.sample(),F.cases.revisionFuture(),history).revision,2);assert.throws(()=>d.reviseProject(owner,F.sample(),F.cases.revisionReached(),history));assert.throws(()=>d.reviseProject(owner,F.sample(),F.cases.revisionBypassed(),history))});
test('view is isolated from source, no mutation or future leakage through reference',async()=>{const d=await domain,p=F.sample(),original=JSON.stringify(p);const v=d.projectView(ctx(),p,history);v.nodes[0].title='Changed';v.history[0].outcome='evil';assert.equal(JSON.stringify(p),original);assert.equal(history[0].outcome,'good')});
test('remote rules preserve pinned policy including revised company enrollment and private namespace',()=>{
 const raw=fs.readFileSync('tests/campaign/remote.rules.json','utf8'),j=JSON.parse(raw);
 assert.ok(Buffer.byteLength(raw)<=262144);
 const grant="auth!=null&&auth.uid==root.child('testAccess/n').val()";
 assert.deepEqual(j.rules.campaignStoryV1,{$c:{'.read':grant,'.write':grant+"&&$c.matches(/^[a-f0-9]{32}$/)&&newData.isString()&&newData.val().length<=327680"}});
 delete j.rules.campaignStoryV1;
 assert.equal(j.rules.accountBackups.$u.closed['.read'],grant);
 delete j.rules.accountBackups.$u.closed['.read'];
 // Reverse only the two added alpha-renames before checking the pinned baseline digest.
 function restore(o){for(const [k,v] of Object.entries(o)){if(v&&typeof v==='object')restore(v);else if(typeof v==='string')o[k]=v.replace(/\$q\b/g,'$rollId').replace(/\$z\b/g,'$connection');if(k==='$q'||k==='$z'){const entries=Object.entries(o).map(([a,b])=>[a==='$q'?'$rollId':a==='$z'?'$connection':a,b]);for(const a of Object.keys(o))delete o[a];Object.assign(o,Object.fromEntries(entries));}}}
 restore(j);
 const allow="auth!=null&&auth.token.email_verified==true&&(auth.token.email==root.child('testAccess/a').val()||auth.token.email==root.child('testAccess/b').val())";
 const prefix=allow+'&&(';let n=0;
 function visit(o){for(const [k,v] of Object.entries(o)){if(v&&typeof v==='object')visit(v);else if((k==='.read'||k==='.write')&&typeof v==='string'&&v.startsWith(prefix)){o[k]='('+allow+')&&('+v.slice(prefix.length);n++}}}
 visit(j);assert.equal(n,98);
 const digest=crypto.createHash('sha256').update(JSON.stringify(j)+'\n').digest('hex');
 // N7D-R1: verified JSON diff changes only companies/$u .write and .validate,
 // rosters/$u .write and middle/$u .write. Pin the new normalized policy.
 assert.equal(digest,'f920de8a5bcae96782c392ee4bce3fcb9dec8ad4450ec32c3bbe463bd1c8948e');
});
test('canonical text envelope preserves null threshold and empty history',async()=>{const d=await domain,p=F.sample(),state={revision:1,project:p,history:[]};const raw=d.serializeStory(state),v=d.parseStory(raw);assert.equal(v.project.nodes.find(n=>n.id==='ponte').aggregation.threshold,null);assert.deepEqual(v.history,[]);assert.equal(d.serializeStory(v),raw)});
test('stored story rejects malformed, oversize, wrong revision, unknown fields and invalid history',async()=>{const d=await domain,p=F.sample();for(const raw of [null,{},'invalid',' '.repeat(320*1024+1),JSON.stringify({revision:0,project:p,history:[]}),JSON.stringify({revision:1,project:p,history:[],account:'x'}),JSON.stringify({revision:1,project:p,history:[{from:'passo',outcome:'evil',to:'ponte'}]})])assert.throws(()=>d.parseStory(raw));});
