/* C2 calculation contract: actual game database, original price and legality
 * patches. No Firebase credentials, no cloud writes, no UI adapter. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const company=require('../www/js/campaign-company.js');
const src=n=>fs.readFileSync(path.join(__dirname,'../www/js',n+'.js'),'utf8');
const errors=[];
const context=vm.createContext({
 console:{...console,error:(...a)=>errors.push(a.map(String).join(' '))},
 document:{addEventListener(){},querySelector(){return null}},
 render(){},save(){},S:{bc:'Minas_Tirith',h:[],t:[],oro:0,infl:0},esc:String
});
context.window=context;
for(const n of ['database','advancement-data','advancement-promotions','rating','ring-inscription','company-init','roster-extensions'])
 vm.runInContext(src(n),context,{filename:n+'.js'});
assert.deepEqual(errors,[]);
const engine=context.BCCampaignEquipment;
const plain=v=>JSON.parse(JSON.stringify(v));
const fixture=()=>company.starter('Sentinelle','Minas_Tirith',true).data;
const op=(extra={})=>({kind:'h',index:0,slot:'aw',position:0,expected:'',item:'Spear',currency:'oro',...extra});
const quote=(a,c)=>plain(engine.quote(a,c));
const apply=(a,c)=>plain(engine.apply(a,c));
const rating=a=>{context.S=a;return vm.runInContext('rH()+rT()+rW()',context)};
test('wargear costs one gold, original roster and all unrelated fields untouched',()=>{
 const a=fixture(),old=plain(a),r=apply(a,op()),expected=plain(a);
 expected.h[0].g.aw[0]='Spear';expected.oro--;
 assert.deepEqual(r.data,expected);assert.deepEqual(a,old);
 assert.deepEqual(r.payment,{currency:'oro',cost:1});
 assert.ok(rating(r.data)>rating(a));
});
test('wargear defaults to gold when affordable, otherwise influence',()=>{
 const a=fixture();assert.deepEqual(quote(a,op()).choices,[{currency:'oro',cost:1}]);
 assert.throws(()=>apply(a,op({currency:'infl'})),/Valuta/);
 a.oro=0;assert.deepEqual(quote(a,op()).choices,[{currency:'infl',cost:1}]);
 assert.equal(apply(a,op({currency:'infl'})).data.infl,a.infl-1);
});
test('equipment offers real alternative currency costs, not caller supplied cost',()=>{
 const a=fixture();a.oro=20;
 const c=op({slot:'eq',item:'Company Horn'});
 assert.deepEqual(quote(a,c).choices,[{currency:'infl',cost:3},{currency:'oro',cost:15}]);
 assert.equal(apply(a,c).data.oro,5);
 assert.equal(apply(a,{...c,currency:'infl'}).data.infl,1);
 assert.throws(()=>apply(a,{...c,cost:0}),/Operazione/);
});
test('cannot edit XP, base model, base wargear, arbitrary slots or injected keys',()=>{
 const a=fixture();
 for(const x of [{slot:'bw'},{slot:'xp'},{position:5},{position:-1},{kind:'xp'},{index:999},{index:'0'},{rating:1},{infl:0},{data:{}},{item:'<fake>'}])
  assert.throws(()=>apply(a,op(x)));
});
test('duplicates or inappropriate model equipment are not legal choices',()=>{
 const a=fixture();
 assert.throws(()=>apply(a,op({item:'Shield'})),/consentito/);
 assert.throws(()=>apply(a,op({kind:'t',slot:'eq',item:'Map (Hero Only)'})),/consentito/);
});
test('composition limits reject extra bow',()=>{
 const a=fixture();a.h[0].g.aw=['Bow'];
 // Fixture already starts with 2 bows across six models; no third bow allowed.
 assert.throws(()=>apply(a,op({index:1,item:'Bow'})),/Limiti/);
});
test('insufficient funds and invalid balances fail without mutation',()=>{
 const a=fixture();a.oro=0;a.infl=0;
 const old=plain(a);assert.throws(()=>apply(a,op()),/sufficienti/);
 assert.deepEqual(a,old);
 for(const x of [-1,0.5,NaN,Infinity,'10',100001]){
  a.infl=x;assert.throws(()=>apply(a,op()),/risorse/);
 }
});
test('replacement debits full purchase and removal never refunds',()=>{
 let a=fixture();a.oro=20;
 a=apply(a,op()).data;
 a=apply(a,op({expected:'Spear',item:'',currency:'none'})).data;
 assert.equal(a.oro,19);assert.equal(a.h[0].g.aw[0],'');
 assert.throws(()=>apply(a,op({expected:'Spear'})),/cambiato/);
});
test('stale operation and repeated command cannot charge twice',()=>{
 const a=fixture(),c=op(),first=apply(a,c).data;
 assert.throws(()=>apply(first,c),/cambiato/);
 const n=apply(first,op({expected:'Spear',currency:'none'}));
 assert.equal(n.changed,false);assert.deepEqual(n.data,first);
 assert.throws(()=>apply(first,op({expected:'Spear'})),/Valuta/);
});
test('separate copies, history, experience and custom data remain unchanged',()=>{
 const personal=fixture();const A=plain(personal),B=plain(personal);
 A.campaignHistory=[{result:'w',xp:4}];A.campaignEvents=[{type:'advance'}];
 const oldA=plain(A),result=apply(A,op());
 assert.deepEqual(personal,B);assert.deepEqual(A,oldA);
 assert.deepEqual(result.data.campaignHistory,oldA.campaignHistory);
 assert.deepEqual(result.data.campaignEvents,oldA.campaignEvents);
 assert.deepEqual(result.data.h.map(u=>u.xp),oldA.h.map(u=>u.xp));
 assert.equal(B.oro,personal.oro);
});
test('unconfirmed and in-progress companies cannot be used',()=>{
 for(const patch of [{customCompanyDraft:true},{adv:{}},{tm:{run:true}},{bc:'unknown'}])
  assert.throws(()=>apply({...fixture(),...patch},op()),/Compagnia/);
});
test('armor upgrade uses original differential price and rating, not flat wargear cost',()=>{
 const a=fixture();a.bc='City_of_Umbar';a.h=[a.h[0]];a.t=[];
 a.h[0].model='Corsair of Umbar';a.h[0].g.bw=['Light Armour','1H Weapon'];
 a.oro=5;
 const c=op({item:'Heavy Armour'}),r=apply(a,c);
 assert.deepEqual(r.payment,{currency:'oro',cost:2});
 assert.equal(r.data.oro,3);
 assert.equal(rating(r.data)-rating(a),10);
});

const freeWargear=[
 ['Pavise','City_of_Umbar','Black Númenórean',['Heavy Armour','1H Weapon','Shield'],25,26],
 ['Elven Cloak','Halls_of_Thranduil','Mirkwood Cavalry',['Heavy Armour','1H Weapon','Horse'],31,32],
 ['Twin Blades','Harad','Watcher of Kârna',['Light Armour','1H Weapon'],24,25]
];

for(const [item,bc,model,bw,before,after] of freeWargear)test(item+' is free only where legal, charges no resources and retains rating',()=>{
 const a=fixture();a.bc=bc;a.h=[a.h[0]];a.t=[];a.h[0].model=model;a.h[0].g.bw=bw.slice();a.h[0].g.aw=[''];a.oro=a.infl=0;
 const c=op({item,currency:'none'}),old=plain(a);
 assert.deepEqual(quote(a,c).choices,[{currency:'none',cost:0}]);
 assert.throws(()=>apply(a,{...c,currency:'oro'}),/Valuta/);
 assert.throws(()=>apply(a,{...c,currency:'infl'}),/Valuta/);
 const r=apply(a,c),expected=plain(a);expected.h[0].g.aw[0]=item;
 assert.deepEqual(r.data,expected);assert.deepEqual(a,old);assert.equal(rating(a),before);assert.equal(rating(r.data),after);
 assert.throws(()=>apply(fixture(),c),/consentito/);
 assert.deepEqual(apply(r.data,{...c,expected:item,item:''}).data,a);
});
