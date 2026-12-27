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
export function compactCampaignPaths(expression) {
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
export function expandCampaignPaths(expression) {
  return expression.replace(reverseScanner,(raw,before,after,literal)=>
    literal ?? ".child('"+before+"').child($cid)"+(after?".child('"+after+"')":"")
  );
}
export function checkedCompactCampaignPaths(expression) {
  const result=compactCampaignPaths(expression);
  if(expandCampaignPaths(result)!==expression)throw Error('Compattazione percorso campagna non reversibile');
  return result;
}
