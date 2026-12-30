'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const modulePath='../tests/campaign/compact-campaign-paths.mjs';
test('compatta solo il segmento wildcard della campagna e mantiene i riferimenti',async()=>{
 const {checkedCompactCampaignPaths:compact,expandCampaignPaths:expand}=await import(modulePath);
 const samples=[
  ["root.child('campaignCloudV1').child($cid).child('meta/status').val()", "root.child('campaignCloudV1/'+$cid+'/meta/status').val()"],
  ["newData.parent().child('campaignFriendlyRoomsV1').child($cid).child($match).exists()", "newData.parent().child('campaignFriendlyRoomsV1/'+$cid).child($match).exists()"],
  ["root.child('campaignCloudV1').child($cid).child('members').child(auth.uid).val()==true", "root.child('campaignCloudV1/'+$cid+'/members').child(auth.uid).val()==true"],
  ["root.child('campaignCloudV1').child($cid).exists()&&root.child('campaignCloudV1').child($cid).child('meta').exists()", "root.child('campaignCloudV1/'+$cid).exists()&&root.child('campaignCloudV1/'+$cid+'/meta').exists()"],
 ];
 for(const [a,b] of samples){assert.equal(compact(a),b);assert.equal(expand(b),a);}
});
test('non modifica letterali, regex, chiavi dinamiche non consentite, operatori o chiamate parent',async()=>{
 const {checkedCompactCampaignPaths:compact}=await import(modulePath);
 const unchanged=[
  'newData.val()=="root.child(\'campaignCloudV1\').child($cid)"',
  "newData.val().matches(/\\.child\\('campaignCloudV1'\\)\\.child\\(\\$cid\\)/)",
  "root.child('accountBackups').child(auth.uid).child('closed').val()!=true",
  "root.child('campaignCloudV1').child($other).child('meta').exists()",
  "root.child('campaignCloudV1').child($cid2).exists()",
  "root.child('campaignCloudV1').parent().child($cid).exists()",
  "root.child('campaignCloudV1').child($cid+'x').exists()"
 ];
 for(const a of unchanged)assert.equal(compact(a),a);
});
test('le regole cloud e remote restano entro 256 KiB e mantengono le protezioni radice',async()=>{
 const {compactCampaignPaths:compact,expandCampaignPaths:expand}=await import(modulePath);
 const {expandRemoteWildcards}=await import('../tests/campaign/remote-rule-compaction.mjs');
 for(const name of ['cloud','remote']){
  const raw=fs.readFileSync('tests/campaign/'+name+'.rules.json','utf8');
  assert.ok(Buffer.byteLength(raw)<=256*1024);
  const {rules}=JSON.parse(raw);
  assert.equal(rules['.read'],false);assert.equal(rules['.write'],false);
  let num=0;
  function verify(node){for(const [k,v] of Object.entries(node)){
   if(typeof v==='string'&&['.read','.write','.validate'].includes(k)){
    const expanded=expand(v);assert.equal(compact(expanded),v);if(expanded!==v)num++;
   }else if(v&&typeof v==='object')verify(v);
  }}
  verify(expandRemoteWildcards(rules));assert.ok(num>0);
  if(name==='remote'){assert.deepEqual(rules.testAccess,{'.read':false,'.write':false});}
 }
});
test('compatta le chiavi wildcard degli incontri senza alterare il percorso o i dati',async()=>{
 const {checkedCompactCampaignPaths:compact,expandCampaignPaths:expand}=await import(modulePath);
 const samples=[
  ["root.child('campaignOfficialControlV1').child($cid).child('matches').child($from).child($to).child($id).child('state').val()", "root.child('campaignOfficialControlV1/'+$cid+'/matches/'+$from+'/'+$to+'/'+$id+'/state').val()"],
  ["newData.parent().child($roomId).child('setup/scenario/index').val()", "newData.parent().child($roomId+'/setup/scenario/index').val()"],
  ["root.child('members').child($uid).child('state').val()", "root.child('members/'+$uid+'/state').val()"],
  ["root.child($from).child($to).child(auth.uid).exists()", "root.child($from+'/'+$to).child(auth.uid).exists()"]
 ];
 for(const [a,b] of samples){assert.equal(compact(a),b);assert.equal(expand(b),a);}
});
test('non interpreta wildcard in testo o dati e preserva espressioni dinamiche',async()=>{
 const {checkedCompactCampaignPaths:compact}=await import(modulePath);
 for(const a of [
  'data.val()=="root.child($from).child($to)"',
  "data.val().matches(/\\.child\\(\\$uid\\)\\.child\\(.*\\)/)",
  "root.child($uid2).child('state').val()",
  "root.child($other).child('state').val()",
  "root.child($uid).child(data.val()).exists()",
  "root.child($from).parent().child($to).exists()",
  "root.child(auth.uid).child('state').val()",
  "data.val()==$from+'/'+$to+'/'+$id"
 ])assert.equal(compact(a),a);
});

test('remote alpha renaming is reversible and retains the exact allowlist on every client grant',async()=>{
 const {compactNarrativeRemoteWildcards,expandRemoteWildcards,removeRedundant}=await import('../tests/campaign/remote-rule-compaction.mjs');
 const cloud=expandRemoteWildcards(JSON.parse(fs.readFileSync('tests/campaign/cloud.rules.json','utf8'))).rules;
 const remote=JSON.parse(fs.readFileSync('tests/campaign/remote.rules.json','utf8')).rules;
 const restored=expandRemoteWildcards(remote);
 assert.deepEqual(compactNarrativeRemoteWildcards(restored),remote);
 const gate="auth!=null&&auth.token.email_verified==true&&(auth.token.email==root.child('testAccess/a').val()||auth.token.email==root.child('testAccess/b').val())&&(";
 let grants=0;
 function check(c,r){
  assert.deepEqual(Object.keys(r).sort(),Object.keys(c).sort());
  for(const [k,v] of Object.entries(c)){
   if(typeof v==='string'&&['.read','.write'].includes(k)){
    assert.equal(r[k],gate+removeRedundant(v)+')');grants++;
   }else if(v&&typeof v==='object')check(v,r[k]);
   else assert.equal(r[k],v);
  }
 }
 const {testAccess,campaignStoryV1,...rules}=restored;assert.deepEqual(testAccess,{'.read':false,'.write':false});
 const story="auth!=null&&auth.uid==root.child('testAccess/n').val()";
 assert.deepEqual(campaignStoryV1,{$cid:{'.read':story,'.write':story+"&&$cid.matches(/^[a-f0-9]{32}$/)&&newData.isString()&&newData.val().length<=327680"}});
 // N3C2B4: the only additional account grant is a read of the terminal marker.
 assert.deepEqual(rules.accountBackups.$uid.closed,{'.validate':'newData.val()===true','.read':story});
 delete rules.accountBackups.$uid.closed['.read'];
 // The ONLY other added grants are the dormant technical write branches, restricted
 // to the canonical pair and the revision-tagged audit. Strip precisely these
 // after independent guard checks, then compare EVERY old client grant exactly.
 const tech="auth!=null&&auth.uid==root.child('testAccess/g').val()";
 const node=rules.campaignCloudV1.$cid;
 const roster=node.rosters.$uid,company=node.companies.$uid;
 const split=(n)=>{const delimiter='||('+tech+'&&',i=n['.write'].indexOf(delimiter);assert.ok(i>0);assert.equal(n['.write'].indexOf(delimiter,i+1),-1);const added=n['.write'].slice(i);n['.write']=n['.write'].slice(0,i);return added;};
 assert.equal(split(roster),'||('+tech+"&&newData.exists()&&newData.parent().parent().child('companies/'+$uid+'/revision').val()==data.parent().parent().child('companies/'+$uid+'/revision').val()+1)");
 const added=split(company);
 const expected=["auth.uid!=$uid","data.child('state').val()=='approved'","newData.child('state').val()=='approved'","newData.child('revision').val()==data.child('revision').val()+1","data.parent().parent().child('members/'+$uid+'/state').val()=='active'","data.parent().parent().child('members/'+$uid+'/kind').val()=='player'","root.child('accountBackups/'+$uid+'/closed').val()!=true","!root.child('campaignOfficialControlV1/'+$cid+'/locks/'+$uid).exists()","data.parent().parent().child('meta/status').val().matches(/^(active|preparation)$/)","newData.parent().parent().child('rosters/'+$uid).val()!=data.parent().parent().child('rosters/'+$uid).val()","newData.child('origin').val()==data.child('origin').val()","newData.child('reason').val()==data.child('reason').val()","newData.child('summary/name').val()==data.child('summary/name').val()","newData.child('summary/faction').val()==data.child('summary/faction').val()","newData.child('summary/hasWanderer').val()==data.child('summary/hasWanderer').val()","newData.parent().parent().child('meta/gear/'+$uid+'/'+newData.child('revision').val()).val()==now"];
 assert.equal(added,'||('+tech+'&&'+expected.join('&&')+')');
 assert.deepEqual(node.meta.gear,{$uid:{$ver:{'.write':tech+'&&newData.exists()','.validate':"!data.exists()&&newData.val()==now&&newData.parent().parent().parent().parent().child('companies/'+$uid+'/revision').val()+''==$ver&&newData.parent().parent().parent().parent().child('companies/'+$uid+'/revision').val()==data.parent().parent().parent().parent().child('companies/'+$uid+'/revision').val()+1"}}});
 delete node.meta.gear;
 check(cloud,rules);assert.ok(grants>70);
});
test('remote compact preserves opaque literals and distinct wildcard bindings',async()=>{
 const {compactRemoteWildcards,expandRemoteWildcards,removeRedundant}=await import('../tests/campaign/remote-rule-compaction.mjs');
 const sample={'$cid':{'$uid':{'.write':"auth!=null&&auth.token.email_verified==true&&$uid!=$cid&&data.val()=='$uid'&&data.val().matches(/\\$cid/)"}}};
 const short=compactRemoteWildcards(sample);
 assert.deepEqual(expandRemoteWildcards(short),sample);
 assert.equal(short.$c.$u['.write'],"auth!=null&&auth.token.email_verified==true&&$u!=$c&&data.val()=='$uid'&&data.val().matches(/\\$cid/)");
 assert.equal(removeRedundant(sample.$cid.$uid['.write']),"$uid!=$cid&&data.val()=='$uid'&&data.val().matches(/\\$cid/)");
 assert.equal(removeRedundant("data.val()=='auth!=null&&'"),"data.val()=='auth!=null&&'");
});

test('boolean compaction factors identical leading guards without touching atoms',async()=>{
 const {compactBoolean:c}=await import('../tests/campaign/compact-boolean.mjs');
 assert.equal(c('(A&&B)||(A&&C)'), 'A&&(B||C)');
 assert.equal(c('Z||(A&&B)||(A&&C)'), 'Z||A&&(B||C)');
 assert.equal(c('A&&B&&A'), 'A&&B');
 assert.equal(c("(data.val()=='x&&y'&&A)||(data.val()=='x&&y'&&B)"),"data.val()=='x&&y'&&(A||B)");
 assert.equal(c("(data.val().matches(/^(x|y)&&z$/)&&A)||(data.val().matches(/^(x|y)&&z$/)&&B)"),"data.val().matches(/^(x|y)&&z$/)&&(A||B)");
 assert.equal(c("!(A||B)&&root.child('a/b').val()==true"),"!(A||B)&&root.child('a/b').val()==true");
});
test('boolean compaction agrees on every truth assignment for representative trees',async()=>{
 const {compactBoolean:c}=await import('../tests/campaign/compact-boolean.mjs');
 const cases=['(A&&B)||(A&&C)','(A&&B&&D)||(A&&C&&D)||E','(A||B)&&(A||B)&&C','(A&&(B||C))||(A&&(D||E))','!(A||B)&&((C&&D)||(C&&E))','(A&&A)||(B&&A)','A||(B&&C)||(B&&D)||E'];
 for(const expression of cases)for(let mask=0;mask<32;mask++){
  const values=Array.from({length:5},(_,i)=>!!(mask&(1<<i)));
  const evaluate=x=>Function('A','B','C','D','E','return '+x)(...values);
  assert.equal(evaluate(c(expression)),evaluate(expression));
 }
});
test('relative old-data path compaction uses only exact rule ancestors',async()=>{
 const {compactRelative:c,compactAuthPath:a}=await import('../tests/campaign/compact-relative.mjs');
 const path=['campaignCloudV1','$cid','meta','owner'];
 assert.equal(c("root.child('campaignCloudV1/'+$cid+'/meta/status').val()",path),"data.parent().child('status').val()");
 assert.equal(c("root.child('campaignCloudV1/'+$cid+'/meta/owner').val()",path),"data.val()");
 assert.equal(c("root.child('campaignCloudV1/'+$id+'/meta/status').val()",path),"root.child('campaignCloudV1/'+$id+'/meta/status').val()");
 assert.equal(a("root.child('accountBackups').child(auth.uid).child('closed').val()"),"root.child('accountBackups/'+auth.uid+'/closed').val()");
 assert.equal(a("root.child('accountBackups').child(newData.val()).child('closed').val()"),"root.child('accountBackups').child(newData.val()).child('closed').val()");
});
test('replacement identity separates historical and new results without penalising opponent',()=>{
 const R=require('../www/js/campaign-ranking.js'),newId='a'.repeat(32);
 const table={scale:3,majorThreshold:3,points:{loss:0,draw:1,win:3}},ordering={method:'total',bestN:2,minPlayed:1,tieBreakers:['wins','difference'],replacement:'reset'};
 const players=[{id:'p',companyId:newId,state:'active'},{id:'q',companyId:'q',state:'active'}],versions={v:table};
 const results=R.flattenLedger({p:{q:{m1:{source:'online',matchId:'m1',version:'v',scoreFrom:5,scoreTo:1,at:1},m2:{source:'offline',matchId:'m2',version:'v',scoreFrom:5,scoreTo:1,fromCompany:newId,at:2}}}});
 const data={players,results,versions,ordering};const a=R.calculate(data),rows=[...a.ranked,...a.unranked];assert.equal(rows.find(r=>r.id==='p').played,1);assert.equal(rows.find(r=>r.id==='q').played,2);
 const b=R.calculate({...data,ordering:{...ordering,replacement:'retain'}});assert.equal(b.ranked.find(r=>r.id==='p').played,2);
});

test('F local closed and revoked campaign scopes cannot expose other account drafts',()=>{
 const offline=require('../www/js/campaign-offline.js');
 const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k),key:i=>Array.from(m.keys())[i]??null,get length(){return m.size;}};
 const uid='fg-cache-user',other='fg-cache-user-other',cid='9'.repeat(32);
 storage.setItem('bc.campaign.offline.prep.v1/'+uid+'/'+cid+'/x','old');
 storage.setItem('bc.campaign.offline.prep.v1/'+other+'/'+cid+'/x','other');
 storage.setItem('personal-army','preserve');
 offline.markRevoked(storage,uid,cid);
 assert.equal(offline.createStore(storage,uid).list().invalid,0);
 assert.equal(offline.createStore(storage,other).list().invalid,1);
 offline.markClosed(storage,uid);
 assert.throws(()=>offline.createStore(storage,uid),/Account chiuso/);
 assert.equal(storage.getItem('personal-army'),'preserve');
 assert.equal(storage.getItem('bc.campaign.offline.prep.v1/'+uid+'/'+cid+'/x'),'old');
 assert.equal(offline.isClosed(storage,other),false);
});
