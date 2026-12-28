// Canonical old-data paths are shortened only using the actual rule path.
// Each matched prefix is an identical static key or bound wildcard, never
// a user-supplied record value. data.parent() walks the pre-write snapshot.
const literal=/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\/(?:\\.|[^/\\\n])+\/[a-z]*/g;
const path=/root\.child\((?:'[A-Za-z0-9_\/]*'|\$[A-Za-z][A-Za-z0-9_]*|\+)+\)/g;
const scan=new RegExp(path.source+'|('+literal.source+')','g');
function segments(raw){
 const s=raw.slice(11,-1), parts=s.split('+');
 if(parts.some(p=>!/^'[A-Za-z0-9_/]*'$|^\$\w+$/.test(p)))return null;
 const joined=parts.map(p=>p.startsWith("'")?p.slice(1,-1):p).join('');
 if(!joined||joined.startsWith('/')||joined.endsWith('/')||joined.includes('//'))return null;
 const keys=joined.split('/');
 if(keys.some(k=>!/^\$\w+$|^[A-Za-z0-9_]+$/.test(k)))return null;
 // Reject concatenations within a key (e.g. 's'+$slot).
 if(parts.some(p=>p.startsWith('$')&&!keys.includes(p)))return null;
 return keys;
}
function asChild(keys){
 if(!keys.length)return '';
 let expr='',buf='';
 for(const k of keys){
  if(expr||buf)buf+='/';
  if(k.startsWith('$')){if(buf){expr+=(expr?'+':'')+"'"+buf+"'";buf='';}expr+=(expr?'+':'')+k;}
  else buf+=k;
 }
 if(buf)expr+=(expr?'+':'')+"'"+buf+"'";
 return '.child('+expr+')';
}
export function compactRelative(expression,rulePath){
 return expression.replace(scan,(raw,quoted)=>{
  if(quoted!==undefined)return raw;
  const keys=segments(raw);if(!keys||'root'+asChild(keys)!==raw)return raw;
  let common=0;while(common<keys.length&&common<rulePath.length&&keys[common]===rulePath[common])common++;
  if(!common)return raw;
  const candidate='data'+'.parent()'.repeat(rulePath.length-common)+asChild(keys.slice(common));
  return candidate.length<raw.length?candidate:raw;
 });
}
// Firebase Auth UID is a nonempty string supplied by the authenticated
// token, never a record value or a user-controlled rule wildcard. A child
// path with a literal suffix has the same segments as consecutive child()
// calls. We only combine adjacent static path + Auth UID (+ static suffix).
const authPath=/\.child\(('[A-Za-z0-9_/]+'(?:\+\$[A-Za-z][A-Za-z0-9_]*\+'[A-Za-z0-9_/]+')?)\)\.child\(auth\.uid\)(?:\.child\('([A-Za-z0-9_/]+)'\))?/g;
const authScan=new RegExp(authPath.source+'|('+literal.source+')','g');
export function compactAuthPath(s){
 return s.replace(authScan,(raw,prefix,suffix,quoted)=>quoted!==undefined?raw:".child("+prefix.slice(0,-1)+"/'+auth.uid"+(suffix?"+'/"+suffix+"'":"")+")");
}
