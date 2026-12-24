// Explicitly test-only. Restrict every client read/write to two administrator-
// provisioned email slots; the slots themselves are invisible to all clients.
// Rules deliberately omit ordinary rooms to reduce test attack surface.
import fs from 'node:fs';
const source=JSON.parse(fs.readFileSync('tests/campaign/cloud.rules.json','utf8')).rules;
const allow="auth!=null&&auth.token.email_verified==true&&(auth.token.email==root.child('testAccess').child('a').val()||auth.token.email==root.child('testAccess').child('b').val())";
const compact=expression=>expression.replace(/('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\/(?:\\.|[^/\\\n])+\/[a-z]*)|[ \t\r\n]+/g,(raw,literal)=>literal||'');
const visit=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,(k==='.read'||k==='.write')&&typeof v==='string'?'('+allow+')&&('+compact(v)+')':typeof v==='string'?compact(v):v&&typeof v==='object'?visit(v):v]));
const result={rules:{...visit(source),testAccess:{'.read':false,'.write':false}}};
const content=JSON.stringify(result)+'\n';
if(Buffer.byteLength(content)>256*1024)throw Error('Remote rules exceed 256 KiB');
fs.writeFileSync('tests/campaign/remote.rules.json',content);
console.log('Remote test-only rules bytes:',fs.statSync('tests/campaign/remote.rules.json').size);
