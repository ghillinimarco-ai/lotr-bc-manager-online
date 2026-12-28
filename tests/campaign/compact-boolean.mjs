// Security-rule boolean compaction. Only factor an identical *leading* AND
// prefix shared by every OR branch. No reordering, coercion or path changes.
// Atom text (including comparisons, quotes, regexes, calls and negation)
// remains opaque. Short-circuit order for distinct operands is preserved.
function tokens(s){
 const out=[];let depth=0,quote='',regex=false,escaped=false,inClass=false;
 for(let i=0;i<s.length;i++){
  const ch=s[i];
  if(quote||regex){if(escaped){escaped=false;continue;}if(ch==='\\'){escaped=true;continue;}
   if(quote){if(ch===quote)quote='';continue;}
   if(ch==='[')inClass=true;else if(ch===']')inClass=false;else if(ch==='/'&&!inClass)regex=false;continue;
  }
  if(ch==="'"||ch==='"'){quote=ch;continue;}
  // Rules regex literals are only used as literal arguments to matches().
  if(ch==='/'&&s.slice(0,i).endsWith('.matches(')){regex=true;inClass=false;continue;}
  if(ch==='('){depth++;continue;}
  if(ch===')'){depth--;if(depth<0)throw Error('Unbalanced expression');if(depth===0)out.push({i,kind:'end'});continue;}
  if(depth===0&&(s.slice(i,i+2)==='&&'||s.slice(i,i+2)==='||')){out.push({i,kind:s.slice(i,i+2)});i++;}
 }
 if(depth||quote||regex)throw Error('Unbalanced expression');
 return out;
}
function parse(s){
 if(!s||s.trim()!==s)throw Error('Expected compact expression');
 const ts=tokens(s);
 if(s[0]==='('&&ts.find(t=>t.kind==='end')?.i===s.length-1)return parse(s.slice(1,-1));
 for(const op of ['||','&&']){
  const cuts=ts.filter(t=>t.kind===op);
  if(cuts.length){let start=0;const items=[];for(const {i} of cuts){items.push(parse(s.slice(start,i)));start=i+2;}items.push(parse(s.slice(start)));
   return {op,items:items.flatMap(n=>n.op===op?n.items:[n])};}
 }
 return {atom:s};
}
const precedence=n=>n.op==='||'?1:n.op==='&&'?2:3;
function render(n,outer=0){
 if(!n.op)return n.atom;
 const level=precedence(n),txt=n.items.map(x=>render(x,level)).join(n.op);
 return level<outer?'('+txt+')':txt;
}
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function compact(n){
 if(!n.op)return n;
 const children=n.items.map(compact).flatMap(x=>x.op===n.op?x.items:[x]);
 if(n.op==='&&'){
  // A repeated conjunct has already returned true on any reached path.
  // Immutable rule snapshots: identical expressions cannot change mid-evaluation.
  const uniques=children.filter((x,i)=>!children.slice(0,i).some(y=>eq(x,y)));
  return uniques.length===1?uniques[0]:{op:n.op,items:uniques};
 }
 const lists=children.map(x=>x.op==='&&'?x.items:[x]), groups=[];
 const branch=xs=>xs.length===1?xs[0]:{op:'&&',items:xs};
 for(let i=0;i<lists.length;){
  let j=i+1;
  if(lists[i].length>1)while(j<lists.length&&lists[j].length>1&&eq(lists[i][0],lists[j][0]))j++;
  if(j===i+1){groups.push(children[i++]);continue;}
  const same=lists.slice(i,j);let k=0;
  while(same.every(x=>x.length>k+1&&eq(x[k],same[0][k])))k++;
  const tails=same.map(x=>x.slice(k)),prefix=same[0].slice(0,k);
  if(!eq(tails.map(t=>[...prefix,...t]),same))throw Error('Boolean factoring proof failed');
  groups.push({op:'&&',items:[...prefix,{op:'||',items:tails.map(branch)}]});i=j;
 }
 return groups.length===1?groups[0]:{op:n.op,items:groups};
}
export function compactBoolean(expression){
 const parsed=parse(expression),result=render(compact(parsed));
 // Re-parsing must recover exactly the rendered expression tree.
 if(render(parse(result))!==result)throw Error('Boolean compaction not stable');
 return result;
}
