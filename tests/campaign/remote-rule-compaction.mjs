// The outer allowlist implies both clauses below. Substitute only this
// exact conjunction, within executable tokens (not string or regex values).
// Whenever allow is false, both old and new expressions deny; when true,
// the removed conjuncts are true even in nested boolean expressions.
export const removeRedundant=s=>s.replace(/('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\/(?:\\.|[^/\\\n])+\/[a-z]*)|auth!=null&&auth\.token\.email_verified==true&&|auth!=null&&/g,(raw,literal)=>literal||'');
// Alpha-renaming only: keep wildcard bindings distinct and never rename
// strings or regular expressions. The inverse must recover the full tree.
const names={'$cid':'$c','$from':'$f','$to':'$t','$uid':'$u','$roomId':'$r','$id':'$i','$slot':'$s','$ver':'$v','$op':'$o','$turn':'$n','$token':'$k','$other':'$x'};
const narrativeNames={...names,'$rollId':'$q','$connection':'$z'};
const reverse=Object.fromEntries(Object.entries(narrativeNames).map(([k,v])=>[v,k]));
const wildcardTokens=/('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\/(?:\\.|[^/\\\n])+\/[a-z]*)|\$[A-Za-z][A-Za-z0-9_]*/g;
function rename(o,map){
 return Object.fromEntries(Object.entries(o).map(([k,v])=>[map[k]||k,typeof v==='string'?v.replace(wildcardTokens,(raw,literal)=>literal||map[raw]||raw):v&&typeof v==='object'?rename(v,map):v]));
}
export const compactRemoteWildcards=o=>rename(o,names);
export const compactNarrativeRemoteWildcards=o=>rename(o,narrativeNames);
export const expandRemoteWildcards=o=>rename(o,reverse);
