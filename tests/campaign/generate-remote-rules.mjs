// Explicitly test-only. Restrict every client read/write to two administrator-
// provisioned email slots; the slots themselves are invisible to all clients.
// Rules deliberately omit ordinary rooms to reduce test attack surface.
import fs from 'node:fs';
const source=JSON.parse(fs.readFileSync('tests/campaign/cloud.rules.json','utf8')).rules;
const allow="auth!=null&&auth.token.email_verified==true&&(auth.token.email==root.child('testAccess').child('a').val()||auth.token.email==root.child('testAccess').child('b').val())";
const visit=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,(k==='.read'||k==='.write')&&typeof v==='string'?'('+allow+')&&('+v+')':v&&typeof v==='object'?visit(v):v]));
const result={rules:{...visit(source),testAccess:{'.read':false,'.write':false}}};
fs.writeFileSync('tests/campaign/remote.rules.json',JSON.stringify(result)+'\n');
console.log('Remote test-only rules bytes:',fs.statSync('tests/campaign/remote.rules.json').size);
