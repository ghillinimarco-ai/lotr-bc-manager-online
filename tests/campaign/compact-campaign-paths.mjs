// Test-only rules: $cid is the actual single RTDB wildcard path segment,
// never a user-supplied path. Combining adjacent child calls with that
// segment preserves the referenced node. No auth.uid or arbitrary
// expression is concatenated. Quotes and regex literals stay opaque.
const segment = '[A-Za-z0-9_]+(?:/[A-Za-z0-9_]+)*';
const chain = new RegExp(
  "\\.child\\('("+segment+")'\\)\\.child\\(\\$cid\\)(?:\\.child\\('("+segment+")'\\))?", 'g'
);
const quotedOrRegex = /'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\/(?:\\.|[^/\\\n])+\/[a-z]*/g;
const scanner = new RegExp(chain.source+'|('+quotedOrRegex.source+')','g');
function compactCidPaths(expression) {
  return expression.replace(scanner,(raw,before,after,literal)=>
    literal ?? ".child('"+before+"/'+$cid"+(after?"+'/"+after+"'":"")+")"
  );
}
// Exact inverse for the intentionally narrow grammar; used in generation
// and tests to prevent any unintended alteration of expressions.
const compressed = new RegExp(
  "\\.child\\('("+segment+")/'\\+\\$cid(?:\\+'/("+segment+")')?\\)", 'g'
);
const reverseScanner = new RegExp(compressed.source+'|('+quotedOrRegex.source+')','g');
function expandCidPaths(expression) {
  return expression.replace(reverseScanner,(raw,before,after,literal)=>
    literal ?? ".child('"+before+"').child($cid)"+(after?".child('"+after+"')":"")
  );
}
// 24.10A: also combine adjacent *actual wildcard keys* in match paths,
// optionally followed by one static path. No auth UID or record values are
// concatenated. Each wildcard matches one nonempty RTDB key (no slash).
const wildcard = "\\$(?:from|to|roomId|uid|id|turn|slot|op|ver)";
const wildcardChild = "\\.child\\(("+wildcard+")\\)";
const tailChildren = "(?:\\.child\\("+wildcard+"\\))*(?:\\.child\\('"+segment+"'\\))?";
const matchChain = new RegExp(wildcardChild+"("+tailChildren+")", "g");
const matchScanner = new RegExp(matchChain.source+"|("+quotedOrRegex.source+")","g");
export function compactMatchPaths(expression) {
  return expression.replace(matchScanner,(raw,first,tail,literal)=>{
    if(literal!==undefined||!tail)return raw;
    const tokens=[first,...Array.from(tail.matchAll(/\.child\(([^)]+)\)/g),m=>m[1])];
    return ".child("+tokens.reduce((path,token)=>path+(token.startsWith("'")?"+'/"+token.slice(1):"+'/'+"+token),tokens.shift())+")";
  });
}
const expandedMatchChain = new RegExp("\\.child\\(("+wildcard+")((?:\\+'/'\\+"+wildcard+")*(?:\\+'/("+segment+")')?)\\)","g");
const expandedMatchScanner = new RegExp(expandedMatchChain.source+"|("+quotedOrRegex.source+")","g");
export function expandMatchPaths(expression) {
  return expression.replace(expandedMatchScanner,(raw,first,tail,after,literal)=>{
    if(literal!==undefined||!tail)return raw;
    const keys=Array.from(tail.matchAll(new RegExp("\\+'/'\\+("+wildcard+")","g")),m=>m[1]);
    return ".child("+first+")"+keys.map(key=>".child("+key+")").join("")+(after?".child('"+after+"')":"");
  });
}

// Join a literal prefix with an already compacted wildcard chain.
const prefixChain=new RegExp("\\.child\\('("+segment+")'\\)\\.child\\(("+wildcard+"(?:\\+'/'\\+"+wildcard+")*(?:\\+'/("+segment+")')?)\\)","g");
const prefixScanner=new RegExp(prefixChain.source+"|("+quotedOrRegex.source+")","g");
const reversePrefix=new RegExp("\\.child\\('("+segment+")/'\\+("+wildcard+"(?:\\+'/'\\+"+wildcard+")*(?:\\+'/("+segment+")')?)\\)","g");
const reversePrefixScanner=new RegExp(reversePrefix.source+"|("+quotedOrRegex.source+")","g");
const compactPrefix=s=>s.replace(prefixScanner,(raw,prefix,tail,after,literal)=>literal??".child('"+prefix+"/'+"+tail+")");
const expandPrefix=s=>s.replace(reversePrefixScanner,(raw,prefix,tail,after,literal)=>literal??".child('"+prefix+"').child("+tail+")");

// Join a compacted campaign prefix to a chain of actual wildcard keys.
const cidMatch=new RegExp("\\.child\\('("+segment+")/'\\+\\$cid(?:\\+'/("+segment+")')?\\)\\.child\\(("+wildcard+"(?:\\+'/'\\+"+wildcard+")*(?:\\+'/("+segment+")')?)\\)","g");
const cidMatchScanner=new RegExp(cidMatch.source+"|("+quotedOrRegex.source+")","g");
const cidMatchReverse=new RegExp("\\.child\\('("+segment+")/'\\+\\$cid\\+'/(?:("+segment+")/)?'\\+("+wildcard+"(?:\\+'/'\\+"+wildcard+")*(?:\\+'/("+segment+")')?)\\)","g");
const cidMatchReverseScanner=new RegExp(cidMatchReverse.source+"|("+quotedOrRegex.source+")","g");
const compactCidMatch=s=>s.replace(cidMatchScanner,(raw,prefix,middle,tail,after,literal)=>literal??".child('"+prefix+"/'+$cid+'/"+(middle?middle+"/":"")+"'+"+tail+")");
const expandCidMatch=s=>s.replace(cidMatchReverseScanner,(raw,prefix,middle,tail,after,literal)=>literal??".child('"+prefix+"/'+$cid"+(middle?"+'/"+middle+"'":"")+").child("+tail+")");

export function compactCampaignPaths(expression) {
  return compactCidMatch(compactPrefix(compactMatchPaths(compactCidPaths(expression))));
}
export function expandCampaignPaths(expression) {
  return expandCidPaths(expandMatchPaths(expandPrefix(expandCidMatch(expression))));
}
export function checkedCompactCampaignPaths(expression) {
  const result=compactCampaignPaths(expression);
  if(expandCampaignPaths(result)!==expression)throw Error('Compattazione percorso campagna non reversibile');
  return result;
}
