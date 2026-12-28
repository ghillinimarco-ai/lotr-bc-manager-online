// Explicitly test-only. Restrict every client read/write to two administrator-
// provisioned email slots; the slots themselves are invisible to all clients.
// Rules deliberately omit ordinary rooms to reduce test attack surface.
import fs from 'node:fs';
const source=JSON.parse(fs.readFileSync('tests/campaign/cloud.rules.json','utf8')).rules;
const allow="auth!=null&&auth.token.email_verified==true&&(auth.token.email==root.child('testAccess/a').val()||auth.token.email==root.child('testAccess/b').val())";
const compact=expression=>expression.replace(/('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\/(?:\\.|[^/\\\n])+\/[a-z]*)|[ \t\r\n]+/g,(raw,literal)=>literal||'');
// The outer allowlist implies both clauses below. Substitute only this
// exact conjunction, within executable tokens (not string or regex values).
// Whenever allow is false, both old and new expressions deny; when true,
// the removed conjuncts are true even in nested boolean expressions.
const removeRedundant=s=>s.replace(/('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\/(?:\\.|[^/\\\n])+\/[a-z]*)|auth!=null&&auth\.token\.email_verified==true&&|auth!=null&&/g,(raw,literal)=>literal||'');
const visit=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,(k==='.read'||k==='.write')&&typeof v==='string'?'('+allow+')&&('+removeRedundant(compact(v))+')':typeof v==='string'?compact(v):v&&typeof v==='object'?visit(v):v]));
// Alpha-renaming only: keep wildcard bindings distinct and never rename
// strings or regular expressions. The inverse must recover the full tree.
const names={'$cid':'$c','$from':'$f','$to':'$t','$uid':'$u','$roomId':'$r','$id':'$i','$slot':'$s','$ver':'$v','$op':'$o','$turn':'$n','$token':'$k','$other':'$x'};
const reverse=Object.fromEntries(Object.entries(names).map(([k,v])=>[v,k]));
const wildcardTokens=/('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\/(?:\\.|[^/\\\n])+\/[a-z]*)|\$[A-Za-z][A-Za-z0-9_]*/g;
function rename(o,map){
 return Object.fromEntries(Object.entries(o).map(([k,v])=>[map[k]||k,typeof v==='string'?v.replace(wildcardTokens,(raw,literal)=>literal||map[raw]||raw):v&&typeof v==='object'?rename(v,map):v]));
}
const qualified={rules:{...visit(source),testAccess:{'.read':false,'.write':false}}};
const result=rename(qualified,names);
if(JSON.stringify(rename(result,reverse))!==JSON.stringify(qualified))throw Error('Wildcard rename not reversible');
const content=JSON.stringify(result)+'\n';
console.log('Calculated bytes:',Buffer.byteLength(content));
if(Buffer.byteLength(content)>256*1024)throw Error('Remote rules exceed 256 KiB');
fs.writeFileSync('tests/campaign/remote.rules.json',content);
console.log('Remote test-only rules bytes:',fs.statSync('tests/campaign/remote.rules.json').size);
