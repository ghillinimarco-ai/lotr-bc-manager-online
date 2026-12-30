// Explicitly test-only. Restrict every client read/write to two administrator-
// provisioned email slots; the slots themselves are invisible to all clients.
// Rules deliberately omit ordinary rooms to reduce test attack surface.
import fs from 'node:fs';
const source=expandRemoteWildcards(JSON.parse(fs.readFileSync('tests/campaign/cloud.rules.json','utf8'))).rules;
const allow="auth!=null&&auth.token.email_verified==true&&(auth.token.email==root.child('testAccess/a').val()||auth.token.email==root.child('testAccess/b').val())";
const compact=expression=>expression.replace(/('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\/(?:\\.|[^/\\\n])+\/[a-z]*)|[ \t\r\n]+/g,(raw,literal)=>literal||'');
import {removeRedundant,compactNarrativeRemoteWildcards,expandRemoteWildcards} from './remote-rule-compaction.mjs';
const visit=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,(k==='.read'||k==='.write')&&typeof v==='string'?allow+'&&('+removeRedundant(compact(v))+')':typeof v==='string'?compact(v):v&&typeof v==='object'?visit(v):v]));
const qualified={rules:{...visit(source),testAccess:{'.read':false,'.write':false}}};
// C2: a dormant, test-only service UID configured by the database owner.
// It has no read grant and no ordinary test allowlist membership. Only a
// revision-checked roster + rating update with an immutable audit timestamp
// can pass these additional grants. The service must not write middle because
// equipment edits do not change that projection.
const node=qualified.rules.campaignCloudV1.$cid;
const tech="auth!=null&&auth.uid==root.child('testAccess/g').val()";
const old="data.parent().parent()",fresh="newData.parent().parent()";
const rev=p=>p+".child('companies/'+$uid+'/revision').val()";
node.rosters.$uid['.write']+='||('+tech+'&&newData.exists()&&'+rev(fresh)+'=='+rev(old)+'+1)';
node.companies.$uid['.write']+='||('+tech+"&&auth.uid!=$uid&&data.child('state').val()=='approved'&&newData.child('state').val()=='approved'&&newData.child('revision').val()==data.child('revision').val()+1&&"+old+".child('members/'+$uid+'/state').val()=='active'&&"+old+".child('members/'+$uid+'/kind').val()=='player'&&root.child('accountBackups/'+$uid+'/closed').val()!=true&&!root.child('campaignOfficialControlV1/'+$cid+'/locks/'+$uid).exists()&&"+old+".child('meta/status').val().matches(/^(active|preparation)$/)&&"+fresh+".child('rosters/'+$uid).val()!="+old+".child('rosters/'+$uid).val()&&newData.child('origin').val()==data.child('origin').val()&&newData.child('reason').val()==data.child('reason').val()&&newData.child('summary/name').val()==data.child('summary/name').val()&&newData.child('summary/faction').val()==data.child('summary/faction').val()&&newData.child('summary/hasWanderer').val()==data.child('summary/hasWanderer').val()&&"+fresh+".child('meta/gear/'+$uid+'/'+newData.child('revision').val()).val()==now)";
const auditNew="newData.parent().parent().parent().parent()",auditOld="data.parent().parent().parent().parent()";
node.meta.gear={$uid:{$ver:{'.write':tech+'&&newData.exists()','.validate':"!data.exists()&&newData.val()==now&&"+rev(auditNew)+"+''==$ver&&"+rev(auditNew)+"=="+rev(auditOld)+"+1"}}};
// Creation of a campaign cannot create an audit event, because its parent
// create grant requires companies absent and audit validation needs a new revision.
// N3A: the allowlist is a conjunction; its enclosing parentheses are
// redundant with the following && (including the C2 || service clause).
// Keep the inner email OR and the entire original rule expression grouped.
// Narrative projects are private to a *different* service principal.
// No client, including an administrator, can read the hidden graph directly.
// testAccess/n is not provisioned by this commit.
const narrativeService="auth!=null&&auth.uid==root.child('testAccess/n').val()";
qualified.rules.campaignStoryV1={$cid:{'.read':narrativeService,'.write':narrativeService+"&&$cid.matches(/^[a-f0-9]{32}$/)&&newData.isString()&&newData.val().length<=327680"}};
// N3C2B4: the narrative service may read only the terminal account marker.
// No read of parent, backup payload, or write grant.
qualified.rules.accountBackups.$uid.closed['.read']=narrativeService;
const result=compactNarrativeRemoteWildcards(qualified);
if(JSON.stringify(expandRemoteWildcards(result))!==JSON.stringify(qualified))throw Error('Wildcard rename not reversible');
const content=JSON.stringify(result)+'\n';
console.log('Calculated bytes:',Buffer.byteLength(content));
if(Buffer.byteLength(content)>256*1024)throw Error('Remote rules exceed 256 KiB');
fs.writeFileSync('tests/campaign/remote.rules.json',content);
console.log('Remote test-only rules bytes:',fs.statSync('tests/campaign/remote.rules.json').size);
