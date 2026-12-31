/* Local narrative drafts only. Never accepts or accesses real campaign data. */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory(require('./campaign-narrative.js'));else root.BCNarrativeDraft=factory(root.BCCampaignNarrative);})(globalThis,function(N){
'use strict';
const copy=v=>JSON.parse(JSON.stringify(v)), KEY='bc.narrative.drafts.v1',MAX_DRAFTS=8, MAX_BYTES=N.LIMITS.bytes;
const id=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(s)&&!['__proto__','prototype','constructor'].includes(s);
const newId=p=>{let i=1;while(p.nodes.some(n=>n.id==='n'+i))i++;return 'n'+i};
const draw=t=>t.mode==='branch'||t.mode==='extraBattle'&&t.fallback==='branch';
function finale(id,x=350,y=40){return {id,type:'finale',title:'Nuovo finale',intro:'',image:{kind:'none'},position:{x,y},winner:'neutral'}}
function encounter(id,x=24,y=40){return {id,type:'encounter',title:'Nuovo incontro',intro:'',image:{kind:'none'},position:{x,y},battles:1,perPlayer:1,pairing:'free',repeatPairs:false,aggregation:{mode:'wins'},tie:{mode:'branch'},scenario:{mode:'manual',allowFixtureOverride:false},rulesText:'',next:{good:'',evil:'',draw:''},outcomes:{good:'',evil:'',draw:''}}}
function blank(){return {format:N.FORMAT,version:N.VERSION,revision:1,title:'Nuovo progetto narrativo',visibility:'progressive',root:'n1',nodes:[encounter('n1')]}}
function setTie(n,t){n.tie=copy(t);if(draw(t)){n.next.draw??='';n.outcomes.draw??=''}else{delete n.next.draw;delete n.outcomes.draw}}
function setPosition(n,x,y){if(!Number.isFinite(x)||!Number.isFinite(y))throw Error('Posizione non valida');n.position={x:Math.max(-10000,Math.min(10000,Math.round(x))),y:Math.max(-10000,Math.min(10000,Math.round(y)))}}
function add(p,type,source){if(p.nodes.length>=N.LIMITS.nodes)throw Error('Massimo 64 nodi');if(!['encounter','finale'].includes(type))throw Error('Tipo non valido');const k=newId(p),n=source?copy(source):type==='encounter'?encounter(k):finale(k);n.id=k;if(source){n.title=(source.title.slice(0,72)+' (copia)').slice(0,80);setPosition(n,source.position.x+210,source.position.y+50)}else{let x=24+(p.nodes.length%5)*218,y=40+Math.floor(p.nodes.length/5)*155;while(p.nodes.some(a=>Math.abs(a.position.x-x)<190&&Math.abs(a.position.y-y)<125))y+=155;setPosition(n,x,y)}p.nodes.push(n);return k}
function impact(p,k){const node=p.nodes.find(n=>n.id===k);if(!node)throw Error('Nodo inesistente');return {node,incoming:p.nodes.filter(n=>n.id!==k).flatMap(n=>Object.entries(n.next||{}).filter(([,v])=>v===k).map(([outcome])=>({id:n.id,outcome}))),outgoing:Object.values(node.next||{}).filter(Boolean).length,roots:p.nodes.filter(n=>n.id!==k&&n.type==='encounter')}}
function remove(p,k,newRoot){const a=impact(p,k);if(k===p.root&&!a.roots.some(n=>n.id===newRoot))throw Error('Selezionare un altro incontro iniziale');if(k===p.root)p.root=newRoot;for(const n of p.nodes)if(n.id!==k&&n.next)for(const edge of Object.keys(n.next))if(n.next[edge]===k)n.next[edge]='';p.nodes=p.nodes.filter(n=>n.id!==k);return a}
// Drafts may be incomplete, cyclic or orphaned, but every field and reference
// shape is checked against the canonical N1 schema using isolated valid graphs.
function checked(p){
 if(!p||typeof p!=='object'||!Array.isArray(p.nodes)||p.nodes.length<1||p.nodes.length>N.LIMITS.nodes||p.revision!==1||new TextEncoder().encode(JSON.stringify(p)).length>MAX_BYTES)throw Error('Bozza non valida o troppo grande');
 const ids=new Set(p.nodes.map(n=>n.id));if(ids.size!==p.nodes.length||!p.nodes.every(n=>id(n.id))||!p.nodes.some(n=>n.id===p.root&&n.type==='encounter'))throw Error('Identificativi o radice non validi');
 for(const n of p.nodes){const sample=copy(n);let a='dummy-a',b='dummy-b';while(ids.has(a))a+='-';while(ids.has(b))b+='-';let nodes,root;
  if(n.type==='encounter'){if(!n.next||Object.values(n.next).some(v=>typeof v!=='string'||(v!==''&&!ids.has(v))))throw Error('Riferimento non valido');for(const k of Object.keys(sample.next))sample.next[k]=b;nodes=[sample,finale(b)];root=n.id;}
  else{const start=encounter(a);for(const k of Object.keys(start.next))start.next[k]=n.id;nodes=[start,sample];root=a;}
  N.normalize({...p,root,nodes});
 }
 return copy(p);
}
// Scoped local archive for the integrated, authenticated creation flow. The
// standalone editor retains its original device-local archive.
function scopedStore(store,uid){
 if(typeof uid!=='string'||!uid||uid.length>128)throw Error('Account non valido');
 const key=KEY+'.account.'+encodeURIComponent(uid);
 return {getItem:k=>{if(k!==KEY)throw Error('Chiave non valida');return store.getItem(key)},setItem:(k,v)=>{if(k!==KEY)throw Error('Chiave non valida');store.setItem(key,v)}};
}
function load(store){const s=store.getItem(KEY);if(s===null)return {active:null,drafts:[]};if(s.length>MAX_BYTES*MAX_DRAFTS+4096)throw Error('Archivio bozze troppo grande');const v=JSON.parse(s);if(!v||!Array.isArray(v.drafts)||v.drafts.length>MAX_DRAFTS||new Set(v.drafts.map(d=>d.id)).size!==v.drafts.length||v.drafts.some(d=>!id(d.id))||v.active!==null&&!v.drafts.some(d=>d.id===v.active))throw Error('Archivio bozze non valido');return {active:v.active,drafts:v.drafts.map(d=>({id:d.id,project:checked(d.project)}))}}
function save(store,archive){const raw=JSON.stringify(archive);if(raw.length>MAX_BYTES*MAX_DRAFTS+4096)throw Error('Archivio bozze troppo grande');store.setItem(KEY,raw)}
function create(archive,p=blank()){if(archive.drafts.length>=MAX_DRAFTS)throw Error('Massimo 8 bozze su questo dispositivo');let i=1;while(archive.drafts.some(d=>d.id==='d'+i))i++;archive.active='d'+i;archive.drafts.push({id:archive.active,project:checked(p)});return archive.active}
return Object.freeze({KEY,MAX_DRAFTS,blank,encounter,finale,add,remove,impact,setTie,setPosition,checked,scopedStore,load,save,create,copy});
});
