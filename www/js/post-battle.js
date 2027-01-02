/* ----- [37/37] RATING-ADV v90 (vantaggi da differenza di rating) ----- */
try{
(function(){
var KITS={
"Healer's Kit":[["Wondrous Cram",5],["Healing Herbs (Hero Only)",2]],
"Explorer's Kit":[["Scroll of Hidden Paths (Hero Only)",1],["Mountain Boots",3],["Woodland Belt",3],["Map (Hero Only)",1]],
"Scholar's Kit":[["Ring of Warding",1],["Badge of Courage",1],["Lucky Talisman (Hero Only)",1],["Seeing Stone (Unique, Hero Only)",1]],
"Hunter's Kit":[["Envenom Weapon (Evil Only)",5],["Trophy Pelt",1],["Concealing Cloak",1]],
"Raider's Kit":[["Torching Brand",5],["Climbing ropes",5],["Dwarven Brew",1]]};
var OPTS=[
{k:'infl',min:15,t:'Influenza',d:'+2 punti influenza in caso di vittoria, +1 in caso di pareggio o sconfitta.'},
{k:'rr',min:15,t:'Reroll',d:'Due rilanci, ciascuno utilizzabile in qualsiasi momento per rilanciare un singolo dado o nei tiri dopo la partita.'},
{k:'xp',min:30,t:'Esperienza',d:'+2 XP aggiuntivi per ogni modello in caso di vittoria, +1 XP per tutti i modelli in caso di sconfitta o pareggio.'},
{k:'tk',min:30,t:'Tool kit',d:'Scegli uno dei 5 kit di equipaggiamento.'},
{k:'amb',min:30,t:'Ambush!',d:'Scegli tu lo scenario.'},
{k:'wd',min:70,t:'Wanderers',d:'Recluti temporaneamente un mercenario per la partita.'}];
function availableRatingOptions(diff,hasWanderer){
 return OPTS.filter(function(o){return diff>=o.min&&!(hasWanderer&&o.k==='wd')}).map(o=>Object.freeze({...o}));
}
// A rating allowance is a budget, not a single option. Preserve the legacy
// singleton representation for battles already saved and the existing tutorial.
var CUMULABLE=new Set(['infl','rr','xp']);
function ratingPlan(diff,hasWanderer,counts,assignedScenario){
 if(!Number.isSafeInteger(diff)||diff<0||diff>1000000||!counts||typeof counts!=='object'||Array.isArray(counts))return null;
 var options=availableRatingOptions(diff,hasWanderer).filter(o=>!(assignedScenario&&o.k==='amb'));
 var allowed=new Set(options.map(o=>o.k)),cost=0;
 for(var k of Object.keys(counts)){
  var n=counts[k],o=OPTS.find(o=>o.k===k);
  if(!o||!Number.isSafeInteger(n)||n<0||(!CUMULABLE.has(k)&&n>1)||(n&&!allowed.has(k)))return null;
  cost+=n*o.min;if(!Number.isSafeInteger(cost)||cost>diff)return null;
 }
 var target=15*Math.floor(diff/15);
 if(allowed.has('wd'))target=Math.max(target,70+15*Math.floor((diff-70)/15));
 return Object.freeze({cost,remaining:diff-cost,target,complete:cost===target});
}
function ratingCount(a,k){
 if(!a)return 0;
 if(a.kind!=='multi')return a.kind===k?1:0;
 var n=a.counts&&a.counts[k];
 return OPTS.some(o=>o.k===k)&&Number.isSafeInteger(n)&&n>=0&&(CUMULABLE.has(k)||n<=1)?n:0;
}
window.BCBattleRating=Object.freeze({
 available:availableRatingOptions,
 plan:ratingPlan,
 count:ratingCount,
 repeatable:k=>CUMULABLE.has(k),
 kitItems:name=>(KITS[name]||[]).map(x=>x.slice()),
 compare(first,second,firstHasWanderer,secondHasWanderer){
  const difference=Math.abs(first-second);
  const beneficiary=difference<15?null:first<second?'host':'guest';
  return Object.freeze({difference,beneficiary,options:Object.freeze(beneficiary?availableRatingOptions(difference,beneficiary==='host'?firstHasWanderer:secondHasWanderer):[])});
 }
});
var short=function(n){return String(n).replace(/\s*\(.*\)\s*$/,'')};
var kitTxt=function(n){return KITS[n].map(function(x){return x[1]+'× '+short(x[0])}).join(' · ')};
var lastOpp=Number.isSafeInteger(window.BCCampaignOfflineOpponentRating)?String(window.BCCampaignOfflineOpponentRating):'';
var css=document.createElement('style');
css.textContent='#advMdl .mb{max-height:88vh;overflow:auto}#advMdl h3{margin:0 0 8px}#advMdl .advo{display:block;width:100%;text-align:left;margin:6px 0;padding:10px 12px;white-space:normal}#advMdl .advo small{display:block;font-weight:500;opacity:.78;margin-top:3px;line-height:1.3}#advMdl .advwho{padding:8px 10px;border-radius:10px;margin:8px 0;font-size:14px}#advMdl .advwho.me{background:rgba(18,184,134,.16)}#advMdl .advwho.op{background:rgba(224,49,49,.14)}#advMdl .advrow{display:flex;gap:8px;margin-top:12px}#advMdl .advrow .btn{flex:1;margin:0}#tkPanel{position:sticky;top:6px;z-index:6;margin-bottom:10px}#tkPanel .tkc{display:inline-block;margin:3px 6px 3px 0;padding:4px 9px;border-radius:999px;border:1px solid var(--bd);font-size:13px}#tkPanel .tkc.done{opacity:.55;text-decoration:line-through}.tkrow{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.tkrow .btn{margin:0}.tkchip{display:inline-block;padding:3px 8px;border-radius:999px;border:1px dashed var(--bd);font-size:12px}';
document.head.appendChild(css);

function myRating(){try{return rH()+rT()+rW()}catch(e){return 0}}
function modal(html,onAct){
closeM();
var o=document.createElement('div');o.className='mdl';o.id='advMdl';
o.innerHTML='<div class="mb" role="dialog" aria-modal="true">'+html+'</div>';
o.addEventListener('click',function(e){e.stopPropagation();var b=e.target.closest&&e.target.closest('[data-a]');if(b)onAct(b.dataset.a,o)});
document.body.appendChild(o);return o}
function closeM(){var m=document.getElementById('advMdl');if(m)m.remove()}
function notice(lines,cb){
modal('<h3>Vantaggio da rating</h3>'+lines.map(function(l){return '<p>'+esc(l)+'</p>'}).join('')+'<div class="advrow"><button class="btn pri" data-a="ok">OK</button></div>',function(){closeM();if(cb)cb()})}
var SCENARIOS=[
 ['Chance Encounter','Show of Strength','The Wolves Attack','Fog of War','Tame the Beast','Rescue'],
 ['Relic of Ages Past','Seize Ground','Sites of Power','Plunder the Supplies','Hoard of Treasures','Scavenge the Battlefield'],
 ['Secure the Area','Stand Your Ground','Hold the Line','Defend the Gate','Seize the Outpost','Baggage Train']
];
var SCENARIO_GUIDES={"Chance Encounter":["Fine al termine del turno in cui una compagnia scende al 25% dei modelli iniziali o meno.",[["Leader nemico: ferito / rimasto a 1 Ferita dopo essere stato ferito / eliminato",[0,1,3,5]],["Nemico Broken / solo il nemico Broken",[0,3,5]],["Nessun Command Support nemico",[0,2]],["Command Support proprio: almeno uno / più del nemico",[0,1,2]],["Nemico ridotto al 25% dei modelli iniziali",[0,3]],["Eroi nemici eliminati (max 3 PV)",[0,1,2,3]]],"Rendezvous: il vincitore può modificare di ±1 il primo tiro Reinforcement del dopobattaglia."],"Show of Strength":["Fine al termine del turno in cui una compagnia scende al 25% dei modelli iniziali o meno. Se manca il Leader, usa il Sergente con rating maggiore.",[["Uccisioni del Leader: superiori / almeno doppie / almeno triple o esclusivamente proprie",[0,4,8,12]],["Leader nemico: ferito / ferito dal proprio Leader / ucciso dal proprio Leader",[0,1,3,5]],["Nemico Broken / solo il nemico Broken",[0,1,3]]],"Il Leader recupera 1 Might già speso ogni volta che elimina un Eroe o un modello con più Ferite."],"The Wolves Attack":["Le compagnie collaborano contro 24 Fell Wargs. Fine quando tutti i Wargs sono eliminati o entrambe le compagnie annientate.",[["Wargs uccisi dal Leader: più / almeno il doppio / almeno il triplo o esclusivamente propri",[0,2,4,6]],["Wargs uccisi dalla compagnia: più / almeno il doppio / almeno il triplo o esclusivamente propri",[0,2,4,6]],["Leader proprio: vivo / senza Ferite perse / senza Ferite perse né Fate speso",[0,1,3,5]],["Nemico Broken / solo il nemico Broken",[0,1,3]]],"Con rating complessivo oltre 400, i Wargs ricevono i benefici della cavalleria senza gli svantaggi."],"Fog of War":["Dopo che una compagnia è Broken, a fine turno il gioco termina con D6 1–2. Scegli in segreto un eroe proprio, uno nemico e un elemento di terreno nella metà avversaria.",[["Eroe proprio scelto: vivo / illeso / illeso e senza Fate speso",[0,1,3,5]],["Eroe nemico scelto: ferito / eliminato / eliminato in combattimento da un proprio modello",[0,1,3,5]],["Terreno scelto: maggioranza / almeno 2 modelli e il doppio / almeno 2 e nessun nemico",[0,1,3,5]],["Leader nemico: ferito / eliminato",[0,1,2]],["Nemico Broken / solo il nemico Broken",[0,1,3]]],""],"Tame the Beast":["Elimina il mostro (di norma un Cave Troll). Fine quando il mostro è eliminato o nessun altro modello rimane sul campo.",[["Ferite al mostro: almeno una / almeno il doppio dell'avversario / tutte le Ferite",[0,4,8,12]],["Leader nemico: ferito / eliminato",[0,1,3]],["Nemico Broken / solo il nemico Broken",[0,1,3]],["Nessun Command Support nemico",[0,2]]],"Il mostro è una terza parte neutrale passiva; applicare Something Lurks in the Shadows secondo il manuale."],"Rescue":["Dividi le compagnie in due forze di rating simile. Fine quando l'eroe bersaglio è eliminato o una compagnia scende sotto il 25%.",[["Leader nemico: ferito / rimasto a 1 Ferita dopo essere stato ferito / eliminato",[0,1,3,5]],["Nemico Broken / solo il nemico Broken",[0,3,5]],["Nessuno stendardo di compagnia nemico",[0,2]],["Command Support proprio: almeno uno / più del nemico",[0,1,2]],["Eroe di rating maggiore della forza secondaria nemica eliminato",[0,3]],["Eroi propri entro 3 pollici dal centro (max 3 PV)",[0,1,2,3]]],"Survival of the Fittest: ogni Leader non rimosso dal campo ottiene 1 XP extra."],"Relic of Ages Past":["Trova la reliquia tra sei segnalini ed esci dal campo con essa. Fine all'uscita della reliquia o al raggiungimento del 25% di una compagnia.",[["Reliquia: maggioranza entro 3 pollici senza possesso / possesso",[0,4,8]],["Falsi obiettivi scoperti",[0,1,2,3,4,5]],["Nemico Broken / solo il nemico Broken",[0,1,3]],["Leader nemico: ferito / eliminato",[0,1,2]],["Command Support proprio: almeno uno / più del nemico",[0,1,2]]],"A Final Blessing: chi possiede la reliquia a fine partita ottiene Fortify Spirit nella partita seguente."],"Seize Ground":["Fine al termine del turno in cui una compagnia scende al 25% dei modelli iniziali o meno.",[["Obiettivo 1: maggioranza / almeno il doppio / nessun nemico entro 3 pollici",[0,1,2,3]],["Obiettivo 2: maggioranza / almeno il doppio / nessun nemico entro 3 pollici",[0,1,2,3]],["Obiettivo 3: maggioranza / almeno il doppio / nessun nemico entro 3 pollici",[0,1,2,3]],["Obiettivo 4: maggioranza / almeno il doppio / nessun nemico entro 3 pollici",[0,1,2,3]],["Obiettivo 5: maggioranza / almeno il doppio / nessun nemico entro 3 pollici",[0,1,2,3]],["Leader nemico: ferito / eliminato",[0,1,2]],["Nemico Broken / solo il nemico Broken",[0,1,3]]],""],"Sites of Power":["Fine al termine del turno in cui una compagnia scende al 25% dei modelli iniziali o meno.",[["Obiettivo 1: maggioranza / almeno il doppio / nessun nemico entro 3 pollici",[0,1,2,3]],["Obiettivo 2: maggioranza / almeno il doppio / nessun nemico entro 3 pollici",[0,1,2,3]],["Obiettivo 3: maggioranza / almeno il doppio / nessun nemico entro 3 pollici",[0,1,2,3]],["Obiettivo 4: maggioranza / almeno il doppio / nessun nemico entro 3 pollici",[0,1,2,3]],["Leader nemico: ferito / eliminato",[0,1,3]],["Nemico Broken / solo il nemico Broken",[0,1,3]],["Nemico di rating massimo escluso Leader: ferito / eliminato",[0,1,2]]],"Strange Aura: D6 a inizio turno: 1–2 Oblivious to Pain; 3–4 Fearless; 5–6 ripeti gli 1 per ferire in Strikes, entro 3 pollici dagli obiettivi."],"Plunder the Supplies":["Fine al termine del turno in cui una compagnia scende al 25% dei modelli iniziali o meno.",[["Rifornimenti nemici distrutti (3 PV ciascuno)",[0,3,6,9]],["Rifornimenti nemici intatti controllati (1 PV ciascuno)",[0,1,2,3]],["Più rifornimenti distrutti dell'avversario",[0,1]],["Leader nemico: ferito / eliminato",[0,1,3]],["Nemico Broken / solo il nemico Broken",[0,1,3]],["Nessun Command Support nemico",[0,2]],["Command Support proprio: almeno uno / più del nemico",[0,1,2]]],"Distruzione dei rifornimenti: applicare le condizioni di fine turno del regolamento."],"Hoard of Treasures":["Fine al termine del turno in cui una compagnia scende al 25% dei modelli iniziali o meno.",[["Artefatti posseduti (2 PV ciascuno)",[0,2,4,6,8,10,12]],["Leader nemico: ferito / eliminato",[0,1,3]],["Nemico Broken / solo il nemico Broken",[0,1,3]],["Modelli interamente entro 12 pollici dal bordo avversario: almeno 1 / almeno 3",[0,1,2]]],"Per liberare un artefatto serve un test di Intelligenza, senza spendere Might."],"Scavenge the Battlefield":["Fine al termine del turno in cui una compagnia scende al 25% dei modelli iniziali o meno.",[["Obiettivi posseduti (2 PV ciascuno)",[0,2,4,6,8,10,12]],["Obiettivi non posseduti controllati entro 3 pollici",[0,1,2,3,4,5,6]],["Leader nemico: ferito / eliminato",[0,1,3]],["Nemico Broken / solo il nemico Broken",[0,1,3]],["Command Support proprio: almeno uno / più del nemico",[0,1,2]]],"Se una compagnia ottiene tutti i sei segnalini può ricevere un equipaggiamento gratuito fino a 2 influenza."],"Secure the Area":["Dopo che una compagnia è Broken, a fine turno il gioco termina con D6 1–2.",[["Modelli entro 6 pollici dall'obiettivo: più / almeno doppi / almeno tripli o esclusivamente propri",[0,4,8,12]],["Leader nemico: ferito / eliminato",[0,1,3]],["Nemico Broken / solo il nemico Broken",[0,1,3]],["Nessun Command Support nemico",[0,2]]],"Vantage Point: il vincitore può modificare di ±1 il secondo D6 della prossima estrazione scenario."],"Stand Your Ground":["Difendere o conquistare la collina. Fine all'ottavo turno.",[["Turno 2: maggioranza / almeno il doppio dei modelli nella zona",[0,1,2]],["Turno 3: maggioranza / almeno il doppio dei modelli nella zona",[0,1,2]],["Turno 4: maggioranza / almeno il doppio dei modelli nella zona",[0,1,2]],["Turno 5: maggioranza / almeno il doppio dei modelli nella zona",[0,1,2]],["Turno 6: maggioranza / almeno il doppio dei modelli nella zona",[0,1,2]],["Turno 7: maggioranza / almeno il doppio dei modelli nella zona",[0,1,2]],["Turno 8: maggioranza / almeno il doppio dei modelli nella zona",[0,1,2]],["Leader nemico: ferito / eliminato",[0,1,2]],["Nemico Broken / solo il nemico Broken",[0,1,2]],["Nessun Command Support nemico",[0,2]]],"I modelli sulla collina non effettuano test di Coraggio per Broken."],"Hold the Line":["Attaccante: uscire dal bordo nord. Dopo che l'attaccante è Broken, fine turno con D6 1–2.",[["Solo attaccante: alcuni / almeno metà / tutti i modelli usciti a nord",[0,4,8,12]],["Solo difensore: eroi attaccanti eliminati (2 PV, max 6)",[0,2,4,6]],["Leader nemico: ferito / eliminato",[0,1,3]],["Solo difensore: attaccante Broken / solo attaccante Broken",[0,3,6]]],""],"Defend the Gate":["Dopo che una compagnia è Broken, a fine turno il gioco termina con D6 1–2.",[["Modelli entro 6 pollici dal cancello: più / almeno doppi / almeno tripli o esclusivamente propri",[0,4,8,12]],["Leader nemico: ferito / eliminato",[0,1,3]],["Nemico Broken / solo il nemico Broken",[0,1,3]],["Nessun Command Support nemico",[0,2]]],"I difensori entro 6 pollici dal cancello superano automaticamente i test di Coraggio."],"Seize the Outpost":["Quando i difensori neutrali scendono al 50% o meno, fine a ogni turno con D6 1–2.",[["Modelli nell'avamposto: più / almeno doppi / almeno tripli o esclusivamente propri",[0,4,8,12]],["Leader nemico: ferito / eliminato",[0,1,3]],["Nemico Broken / solo il nemico Broken",[0,1,3]],["Nessun Command Support nemico",[0,2]]],"I difensori neutrali non lasciano l'avamposto; oltre 400 rating combinato ottengono Blades of the Dead e Fearless."],"Baggage Train":["Difensore: mettere in salvo il carico dei cinque pony. Quando non rimangono pony sul campo, fine turno con D6 1–2.",[["Solo difensore: carichi posseduti o sui pony (1 PV)",[0,1,2,3,4,5]],["Solo difensore: carichi usciti (3 PV)",[0,3,6,9,12,15]],["Solo attaccante: carichi non posseduti (1 PV)",[0,1,2,3,4,5]],["Solo attaccante: carichi posseduti (3 PV)",[0,3,6,9,12,15]],["Leader nemico: ferito / eliminato",[0,1,2]],["Nemico Broken / solo il nemico Broken",[0,1,3]]],"Chi ottiene tutto il carico riceve 1 influenza bonus."]};
function scenarioGuide(name){
 var g=Object.prototype.hasOwnProperty.call(SCENARIO_GUIDES,name)?SCENARIO_GUIDES[name]:null;if(!g)return '';
 return '<div class="bc-scenario-guide"><p><b>Obiettivi e fine partita</b><br>'+esc(g[0])+'</p>'+(g[2]?'<p><b>Regole e ricompense</b><br>'+esc(g[2])+'</p>':'')+'</div>';
}
function scenarioTotals(name,points){
 var g=Object.prototype.hasOwnProperty.call(SCENARIO_GUIDES,name)?SCENARIO_GUIDES[name]:null,tot=[0,0];if(!g)return tot;
 g[1].forEach(function(row,i){for(var side=0;side<2;side++){var v=Number(points&&points[i]&&points[i][side]);if(row[1].includes(v))tot[side]+=v}});
 return tot;
}
function scoreRows(a){
 if(a.customScenario){
  const b=a.customScenario,C=BCCustomScenarios,other=b.role==='attacker'?'defender':'attacker';
  return C.normalize(b.definition).criteria.map(c=>[c.label,[C.scoreOptions(c,b.role),C.scoreOptions(c,other)]]);
 }
 const g=Object.prototype.hasOwnProperty.call(SCENARIO_GUIDES,a.scenario)?SCENARIO_GUIDES[a.scenario]:null;
 return g?g[1].map(row=>[row[0],[0,1].map(()=>row[1].map(v=>({value:v,label:String(v)})))]):null;
}
function battleScenarioTotals(a){
 return a.customScenario?BCCustomScenarios.battleTotals(a.customScenario,a.scenarioPoints):scenarioTotals(a.scenario,a.scenarioPoints);
}
function customScenarioDescription(b){
 const s=b.definition,e=s.ending;
 const ending=e.type==='turns'?e.turns+' turni':e.type==='quarter'?'Compagnia ridotta al 25%':e.type==='broken'?'Broken e D6 da 1 a '+e.d6:e.text;
 return '<p><b>'+esc(s.name)+'</b> · Ruolo: '+(b.role==='attacker'?'Attaccante':'Difensore')+'</p><p>'+esc(s.description)+'</p><p><b>Fine partita:</b> '+esc(ending)+'</p>'+(s.rules?'<p><b>Regole speciali:</b> '+esc(s.rules)+'</p>':'');
}
function scenarioScoreHTML(a){
 var rows=scoreRows(a);if(!rows)return '';
 var points=a.scenarioPoints||{},tot=battleScenarioTotals(a);
 return '<details class="bc-scenario-guide"><summary>Obiettivi, regole e punti vittoria</summary>'+ (a.customScenario?customScenarioDescription(a.customScenario):scenarioGuide(a.scenario))+'<p class="mu">Seleziona i PV effettivamente ottenuti per ciascun criterio (0 se non raggiunto). Per criteri alternativi scegli solo il valore più alto applicabile.</p><div class="bc-scenario-score"><div class="bc-scenario-score-row"><b>Criterio</b><b>Tu</b><b>Avv.</b></div>'+rows.map(function(row,i){return '<div class="bc-scenario-score-row"><label>'+esc(row[0])+'</label>'+[0,1].map(function(side){return '<select aria-label="'+esc(row[0]+' · '+(side?'Avversario':'Tu'))+'" data-scenario-point="'+i+'.'+side+'">'+row[1][side].map(function(o){return '<option value="'+o.value+'"'+(o.value===Number(points[i]?.[side]||0)?' selected':'')+'>'+esc(o.label)+'</option>'}).join('')+'</select>'}).join('')+'</div>'}).join('')+'</div><p class="bc-scenario-totals">Totale calcolato: <span id="bcScenarioTotals">'+tot.join(' – ')+'</span></p><button class="btn pri" data-scenario-score-apply="1">Usa questi punteggi</button></details>';
}
window.addEventListener('change',function(e){
 var el=e.target;if(!el||!el.dataset||el.dataset.scenarioPoint===undefined)return;
 e.stopImmediatePropagation();var a=S.adv,rows=a&&scoreRows(a);if(!rows)return;
 var q=el.dataset.scenarioPoint.split('.').map(Number),v=Number(el.value);
 if(!rows[q[0]]||![0,1].includes(q[1])||!rows[q[0]][1][q[1]].some(o=>o.value===v))return;
 a.scenarioPoints=a.scenarioPoints||{};var old=(a.scenarioPoints[q[0]]||[0,0]).slice(),row=old.slice();row[q[1]]=v;a.scenarioPoints[q[0]]=row;
 if(!save()){a.scenarioPoints[q[0]]=old;el.value=String(old[q[1]]);return toast('Punteggio non salvato.')}
 var out=document.getElementById('bcScenarioTotals');if(out)out.textContent=battleScenarioTotals(a).join(' – ');
},true);
window.addEventListener('click',function(e){
 var b=e.target.closest&&e.target.closest('[data-scenario-score-apply]');if(!b)return;
 e.stopImmediatePropagation();e.preventDefault();var a=S.adv;if(!a||!scoreRows(a))return;
 var old=S.sc;S.sc=battleScenarioTotals(a);
 if(!save()){S.sc=old;return toast('Punteggio non salvato.')}
 var y=scrollY;render();scrollTo(0,y);toast('Punteggio scenario: '+S.sc.join(' – '));
},true);
function scenarioFromDice(a,b){
 return Number.isInteger(a)&&Number.isInteger(b)&&a>=1&&a<=6&&b>=1&&b<=6?SCENARIOS[Math.floor((a-1)/2)][b-1]:'';
}
function rewardState(a){return a.scenarioRewards&&a.scenarioRewards.bc===a.bc?a.scenarioRewards:{bc:a.bc}}
function rewardHTML(){
 var a=S.adv;if(!a||!a.scenario)return '';
 var h='',v=a.rewardFacts||{};
 if(a.scenario==='Rescue')h='<label><input type="checkbox" data-scenario-fact="survived"'+(v.survived?' checked':'')+'> Leader non rimosso dal campo</label>';
 if(a.scenario==='Baggage Train')h='<label><input type="checkbox" data-scenario-fact="cargo"'+(v.cargo?' checked':'')+'> Tutti e cinque i carichi ottenuti</label>';
 if(a.scenario==='Scavenge the Battlefield')h='<label><input type="checkbox" data-scenario-fact="markers"'+(v.markers?' checked':'')+'> Tutti e sei gli obiettivi ottenuti</label>';
 if(a.scenario==='Relic of Ages Past')h='<label>Possessore della reliquia a fine partita<select data-scenario-fact="relic"><option value="">Nessuno</option>'+['h','t'].flatMap(k=>S[k].map((u,i)=>u.model&&!u.miss?'<option value="'+k+'.'+i+'"'+(v.relic===k+'.'+i?' selected':'')+'>'+esc(u.name||u.model)+'</option>':'')).join('')+'</select></label>';
 return h?'<div class="bc-scenario-guide"><b>Ricompensa dello scenario</b><p class="mu">Conferma la condizione effettivamente ottenuta sul campo.</p>'+h+'</div>':'';
}
// Influence prices are distinct from the rating values in D.eq.
var rewardEquipment={
 'Backpack':[1,'L'],'Badge of Courage':[2,'S'],'Barding':[2,'L'],'Climbing ropes':[1,'S'],
 'Company Drum':[3,'L'],'Company Horn':[3,'S'],'Company Standard':[3,'L'],'Concealing Cloak':[2,'S'],
 'Dwarven Brew':[1,'L'],'Envenom Weapon (Evil Only)':[1,'S'],'Healing Herbs (Hero Only)':[2,'S'],
 'Small Shield':[1,'S'],'Lucky Talisman (Hero Only)':[2,'S'],'Map (Hero Only)':[1,'S'],
 'Ring of Warding':[1,'S'],'Scroll of Courage (Hero Only)':[1,'S'],'Scroll of Hidden Paths (Hero Only)':[1,'S'],
 'Torching Brand':[1,'L'],'Traps & Snares':[4,'L'],'Trophy Pelt':[2,'L'],'Mountain Boots':[1,'L'],
 'Wondrous Cram':[2,'S'],'Seeing Stone (Unique, Hero Only)':[4,'S'],'Woodland Belt':[1,'S']
};
function rewardOptions(a,u,isHero){
 if(!u||!u.model||!u.g||!Array.isArray(u.g.eq)||!u.g.eq.includes(''))return [];
 var held=u.g.eq.filter(Boolean),allowed=window.BCLegality.options(a,u,isHero,'eq',u.g.eq.indexOf(''));
 // Unknown equipment capacity is handled manually rather than guessed.
 if(held.some(x=>!rewardEquipment[x]))return [];
 var large=held.filter(x=>rewardEquipment[x][1]==='L').length,small=held.length-large;
 return Object.keys(rewardEquipment).filter(n=>{
  var [price,size]=rewardEquipment[n];
  if(price>2||!allowed.includes(n)||held.includes(n)||/Evil Only/.test(n))return false;
  if(n==='Barding'&&!BCLegality.isCavalry(u))return false;
  if(n==='Small Shield'&&[...(u.g.bw||[]),...(u.g.aw||[])].some(x=>/shield|pavise/i.test(x)))return false;
  if(size==='L')return large===0;
  return small<(held.includes('Backpack')?4:1);
 });
}
function redeemEquipment(a,r){
 if(S!==a||rewardState(a)!==r||!r.equipment)return;
 if(a.adv||a.tm?.run||tmNow()>0)return toast('Riscatta la ricompensa dopo la battaglia.');
 var rows=['h','t'].flatMap(k=>a[k].map((u,i)=>({u,k,i,options:rewardOptions(a,u,k==='h')}))).filter(x=>x.options.length&&!x.u.inj);
 var o=modal('<h3>Equipaggiamento gratuito</h3><p>Una ricompensa · valore massimo 2 influenza · nessun punto speso.</p><label>Personaggio</label><select id="bcGiftUnit"><option value="">Scegli personaggio</option>'+rows.map((x,i)=>'<option value="'+i+'">'+esc(x.u.name||x.u.model)+'</option>').join('')+'</select><label>Equipaggiamento</label><select id="bcGiftItem"><option value="">Scegli equipaggiamento</option></select><p class="mu">Sono disponibili le opzioni verificate. Per casi particolari usa il riscatto manuale.</p><div class="advrow"><button class="btn" data-a="close">Più tardi</button><button class="btn pri" data-a="ok">Assegna</button></div><button class="btn" data-a="manual">Riscatto manuale</button>',function(action,el){
 if(S!==a||rewardState(a)!==r||!r.equipment)return;
 if(action==='close'){closeM();return}
 if(action==='manual'){closeM();confirmBox('Confermi di aver aggiunto manualmente un equipaggiamento consentito del valore massimo di 2 influenza?',function(){if(S!==a||rewardState(a)!==r||!r.equipment)return;var old=r.equipment;r.equipment--;if(!save()){r.equipment=old;return toast('Ricompensa non salvata.')}render()});return}
 if(action!=='ok')return;
 var idx=el.querySelector('#bcGiftUnit').value,x=idx===''?null:rows[Number(idx)],item=el.querySelector('#bcGiftItem').value;
 if(!x||a[x.k][x.i]!==x.u||!rewardOptions(a,x.u,x.k==='h').includes(item))return toast('Scegli un personaggio e un equipaggiamento consentito.');
 var slot=x.u.g.eq.indexOf(''),old=r.equipment;x.u.g.eq[slot]=item;r.equipment--;
 if(!save()){x.u.g.eq[slot]='';r.equipment=old;return toast('Ricompensa non salvata.')}
 closeM();render();infoBox(['Equipaggiamento assegnato!',(x.u.name||x.u.model)+' · '+item,'Influenza spesa: 0']);
 });
 o.querySelector('#bcGiftUnit').addEventListener('change',function(e){var x=e.target.value===''?null:rows[Number(e.target.value)];o.querySelector('#bcGiftItem').innerHTML='<option value="">Scegli equipaggiamento</option>'+(x?x.options.map(n=>'<option value="'+esc(n)+'">'+esc(n)+' · valore '+rewardEquipment[n][0]+' influenza</option>').join(''):'')});
}
function battleRewardBadge(u){
 var a=S.adv;if(!a||!u)return '';
 var h=a.blessingActive&&u.id===a.blessingActive?'<div class="bc-battle-reward"><b>Fortify Spirit</b><small>Beneficio temporaneo della reliquia · anche senza Will residuo</small></div>':'';
 var leader=S.h.find(x=>x.model&&!x.miss&&x.rank==='Leader')||S.h.filter(x=>x.model&&!x.miss&&['Sargente','Sergeant'].includes(x.rank)).sort((x,y)=>hero(y).c.rating-hero(x).c.rating)[0];
 if(a.scenario==='Show of Strength'&&u===leader)h+='<div class="bc-battle-reward"><b>The Last Stand</b><small>Recupera 1 Might speso per ogni eroe o modello con più Ferite eliminato dal comandante.</small><button class="btn sm" data-scenario-might="1">Conferma eliminazione · +1 Might</button></div>';
 return h;
}
window.addEventListener('click',function(e){
 var b=e.target.closest&&e.target.closest('[data-scenario-might]');if(!b)return;
 e.stopImmediatePropagation();e.preventDefault();
 var a=S,adv=a.adv;if(!adv||adv.scenario!=='Show of Strength'||(!a.tm?.run&&tmNow()<=0))return;
 var u=a.h.find(x=>x.model&&!x.miss&&x.rank==='Leader')||a.h.filter(x=>x.model&&!x.miss&&['Sargente','Sergeant'].includes(x.rank)).sort((x,y)=>hero(y).c.rating-hero(x).c.rating)[0];
 if(!u||cur(u,'h',3)<=0||cur(u,'h',0)>=mx(u,'h',0))return toast('Nessun Might speso da recuperare.');
 confirmBox('Confermi una nuova eliminazione valida per The Last Stand?',function(){
  if(S!==a||a.adv!==adv||!a.h.includes(u)||cur(u,'h',3)<=0||cur(u,'h',0)>=mx(u,'h',0))return;
  var old=u.bt;u.bt=Array.isArray(old)?old.slice():[];u.bt[0]=Math.min(mx(u,'h',0),cur(u,'h',0)+1);
  if(!save()){u.bt=old;return toast('Recupero non salvato.')}
  var y=scrollY;render();scrollTo(0,y);toast('The Last Stand: +1 Might recuperato');
 });
},true);
function pendingRewardHTML(a){
 
 var r=rewardState(a),items=[];
 if(r.rendezvous)items.push('Rendezvous · ±1 al prossimo tiro rinforzi');
 if(r.vantage)items.push('Vantage Point · ±1 al secondo D6 scenario');
 if(r.blessing){var u=a.h.concat(a.t).find(u=>u.id===r.blessing);if(u)items.push('Fortify Spirit · '+(u.name||u.model)+' · prossima battaglia')}
 if(r.equipment)items.push('Equipaggiamento gratuito fino a 2 influenza · '+r.equipment+' da riscattare');
 return items.length?'<section class="card"><h3>Ricompense scenario</h3>'+items.map(x=>'<p>'+esc(x)+'</p>').join('')+(r.equipment?'<button class="btn" data-scenario-redeem="1">Riscatta equipaggiamento</button>':'')+'</section>':'';
}
window.addEventListener('change',function(e){
 var el=e.target,k=el?.dataset?.scenarioFact;if(!k||!S.adv)return;
 e.stopImmediatePropagation();var a=S.adv;a.rewardFacts=a.rewardFacts||{};var old=a.rewardFacts[k];a.rewardFacts[k]=el.type==='checkbox'?el.checked:el.value;
 if(!save()){a.rewardFacts[k]=old;if(el.type==='checkbox')el.checked=!!old;else el.value=old||'';toast('Ricompensa non salvata.')}
},true);
window.addEventListener('click',function(e){
 var b=e.target.closest&&e.target.closest('[data-scenario-redeem]');if(!b)return;
 e.stopImmediatePropagation();e.preventDefault();var a=S,r=rewardState(a);if(!r.equipment)return;
 redeemEquipment(a,r);
},true);
function settleRewards(a,res){
 if(!a||!a.scenarioChosen)return;
 var r={...rewardState(S)},v=a.rewardFacts||{},notices=[];
 // Expire the previous post-battle reinforcement window and previous battle blessing.
 delete r.rendezvous;
 if(a.blessingActive)delete r.blessing;
 if(a.scenario==='Chance Encounter'&&res==='w'){r.rendezvous=true;notices.push('Rendezvous')}
 if(a.scenario==='Secure the Area'&&res==='w'){r.vantage=true;notices.push('Vantage Point')}
 if(a.scenario==='Baggage Train'&&v.cargo){S.infl=(+S.infl||0)+1;notices.push('+1 influenza')}
 if(a.scenario==='Scavenge the Battlefield'&&v.markers){r.equipment=(+r.equipment||0)+1;notices.push('Equipaggiamento gratuito')}
 if(a.scenario==='Relic of Ages Past'&&v.relic){var q=v.relic.split('.'),u=['h','t'].includes(q[0])&&S[q[0]][+q[1]];if(u&&u.model&&!u.miss){if(!u.id)u.id=uid();r.blessing=u.id;notices.push('Fortify Spirit · '+(u.name||u.model))}}
 S.scenarioRewards=r;if(notices.length)toast('Ricompense: '+notices.join(' · '));
}
function scenarioDialog(draft){
 var armyData=S,adv=S.adv;
 var lockedCustom=window.BCCampaignOfflineCustom,assigned=lockedCustom?'Scenario personalizzato':window.BCCampaignOfflineScenario||'',names=assigned?[assigned]:SCENARIOS.flat().concat('Scenario personalizzato'),reward=rewardState(S),usedDice=false;
 var o=modal(assigned?'<h3>Scenario concordato</h3><p>Lo scenario è fissato dalla prenotazione.</p><label>Scenario<select id="bcScenarioSelect" disabled><option value="'+esc(assigned)+'">'+esc(lockedCustom?lockedCustom.definition.name:assigned)+'</option></select></label><div class="advrow"><button class="btn pri" data-a="ok">Inizia battaglia</button></div>':'<h3>Scenario della battaglia</h3><p>Seleziona lo scenario oppure determina la tabella e il risultato con due D6.</p><label>Scenario manuale</label><select id="bcScenarioSelect"><option value="">Scegli scenario</option>'+names.map(function(n){return '<option value="'+esc(n)+'">'+esc(n)+'</option>'}).join('')+'</select><div class="two bc-dialog-dice-pair"><div><label for="bcScenarioTable">Tabella (D6)</label><input id="bcScenarioTable" type="number" inputmode="numeric" min="1" max="6" step="1"></div><div><label for="bcScenarioRoll">Scenario (D6)</label><input id="bcScenarioRoll" type="number" inputmode="numeric" min="1" max="6" step="1"></div></div>'+(reward.vantage?'<label>Vantage Point · modificatore gratuito<select id="bcVantage"><option value="0">0</option><option value="-1">−1</option><option value="1">+1</option></select></label>':'')+'<div class="advrow"><button class="btn" data-a="dice">Usa i due risultati</button></div><div class="advrow"><button class="btn" data-a="skip">Senza scenario</button><button class="btn pri" data-a="ok">Inizia battaglia</button></div>',function(action,el){
 if(S!==armyData||S.adv!==adv)return;
 var sel=el.querySelector('#bcScenarioSelect');
 if(assigned&&(action!=='ok'||sel.value!==assigned))return toast('Scenario concordato non modificabile.');
 if(action==='dice'){
  if(sel.value==='Scenario personalizzato')return;
  var raw=Number(el.querySelector('#bcScenarioRoll').value),mod=Number(el.querySelector('#bcVantage')?.value||0);
  if(!Number.isInteger(raw)||raw<1||raw>6||![-1,0,1].includes(mod)||raw+mod<1||raw+mod>6)return toast('Risultato modificato non valido.');
  var name=scenarioFromDice(Number(el.querySelector('#bcScenarioTable').value),raw+mod);
  if(!name)return toast('Inserisci due risultati da 1 a 6.');
  usedDice=true;sel.value=name;syncScenarioButton(el);return;
 }
 if(action!=='ok'&&action!=='skip')return;
 if(window.__tutChapter==='battle'&&(action!=='ok'||sel.value==='Scenario personalizzato'||el.dataset.tutorialDiceReady!=='1'||!usedDice))return toast('Per questa esercitazione scegli uno scenario ufficiale.');
 if(action==='ok'&&!names.includes(sel.value))return toast('Scegli uno scenario oppure prosegui senza scenario.');
 if(lockedCustom){
  if(window.BCLegality&&BCLegality.violations(S).length)return toast('Correggi la composizione prima di iniziare.');
  const before={...adv},oldReward=S.scenarioRewards;
  adv.scenario='Scenario personalizzato';adv.customScenario=BCCustomScenarios.battleSnapshot(lockedCustom.definition,lockedCustom.role);adv.scenarioChosen=true;adv.scenarioPoints={};adv.blessingActive=reward.blessing||'';
  S.scenarioRewards={...reward};delete S.scenarioRewards.rendezvous;
  if(!save()){S.scenarioRewards=oldReward;for(const k of Object.keys(adv))delete adv[k];Object.assign(adv,before);return toast('Scenario non salvato.')}
  closeM();startTimer();return;
 }
 if(action==='ok'&&sel.value==='Scenario personalizzato'&&window.BCScenarioLibraryUI){closeM();BCScenarioLibraryUI.open({draft,onBack:function(next){if(S===armyData&&S.adv===adv)scenarioDialog(next)},onPlay:function(definition,role){
  if(S!==armyData||S.adv!==adv)return false;
  if(window.BCLegality&&BCLegality.violations(S).length){toast('Correggi la composizione prima di iniziare.');return false}
  const before={...adv},oldReward=S.scenarioRewards;
  adv.scenario='Scenario personalizzato';adv.customScenario=BCCustomScenarios.battleSnapshot(definition,role);adv.scenarioChosen=true;adv.scenarioPoints={};adv.blessingActive=reward.blessing||'';
  S.scenarioRewards={...reward};delete S.scenarioRewards.rendezvous;
  if(!save()){S.scenarioRewards=oldReward;for(const k of Object.keys(adv))delete adv[k];Object.assign(adv,before);toast('Scenario non salvato.');return false}
  startTimer();return true;
 }});return;}
 var oldReward=S.scenarioRewards;
 adv.scenario=action==='skip'?'':sel.value;adv.scenarioChosen=true;adv.blessingActive=reward.blessing||'';
 S.scenarioRewards={...reward};delete S.scenarioRewards.rendezvous;if(action==='ok'&&usedDice)delete S.scenarioRewards.vantage;
 if(!save()){S.scenarioRewards=oldReward;delete adv.scenario;delete adv.scenarioChosen;delete adv.scenarioBonus;delete adv.blessingActive;return toast('Scenario non salvato.')}
 closeM();startTimer();
 });
 function syncScenarioButton(el){
  const custom=el.querySelector('#bcScenarioSelect').value==='Scenario personalizzato';
  el.querySelector('[data-a="ok"]').textContent=lockedCustom?'Inizia battaglia':custom?'Personalizza scenario':'Inizia battaglia';
  const controls=[el.querySelector('#bcScenarioTable')?.closest('.two'),el.querySelector('#bcVantage')?.closest('label'),el.querySelector('[data-a="dice"]')?.closest('.advrow'),el.querySelector('.bc-dice-launcher')];
  for(const node of controls)if(node){node.hidden=custom;node.style.display=custom?'none':'';}
  for(const id of ['bcScenarioTable','bcScenarioRoll','bcVantage']){const field=el.querySelector('#'+id);if(field){field.disabled=custom;if(custom)field.value=id==='bcVantage'?'0':''}}
  for(const selector of ['[data-a="dice"]','.bc-dice-trigger']){const btn=el.querySelector(selector);if(btn)btn.disabled=custom}
 }
 o.querySelector('#bcScenarioSelect').addEventListener('change',function(){usedDice=false;syncScenarioButton(o)});
 if(window.__tutChapter==='battle'){const custom=Array.from(o.querySelector('#bcScenarioSelect').options).find(x=>x.value==='Scenario personalizzato');if(custom)custom.disabled=true;}
 if(!assigned){if(draft&&!window.__tutOpen)o.querySelector('#bcScenarioSelect').value='Scenario personalizzato';}syncScenarioButton(o);
 if(!assigned&&window.BCDice)BCDice.attach(o,[{selector:'#bcScenarioTable',count:1},{selector:'#bcScenarioRoll',count:1}]);
 syncScenarioButton(o);
}
function scenarioHTML(){
 var a=S.adv;if(!a||!a.scenario||!a.scenarioChosen)return '';
 if(a.scenario==='Scenario personalizzato')return '<section class="card"><h3>'+esc(a.customScenario?.definition?.name||'Scenario personalizzato')+'</h3>'+ (a.customScenario?scenarioScoreHTML(a):'')+'</section>';
 // The Beta 1.0 scenario chapter grants no free advancement rolls.
 // Specific scenario rewards (including Rescue's extra XP) remain available.
 return '<section class="card"><h3>Scenario · '+esc(a.scenario)+'</h3>'+scenarioScoreHTML(a)+rewardHTML()+'</section>';
}
window.BCScenarios=Object.freeze({names:()=>SCENARIOS.flat(),scoreRows:name=>scoreRows({scenario:name}),guide:scenarioGuide,fromDice:scenarioFromDice,html:scenarioHTML,totals:scenarioTotals,rewards:pendingRewardHTML,battleBadge:battleRewardBadge});
function startTimer(){
if(window.BCLegality){var issues=window.BCLegality.violations(S);if(issues.length){infoBox(['⚠ Battaglia non consentita','Correggi la composizione della compagnia prima di iniziare.',...window.BCLegality.explain(issues)]);return}}
if(S.adv&&!S.adv.scenarioChosen){scenarioDialog();return}
var m=S.tm=S.tm||{run:false,t0:0,acc:0,fired:false};
if(!m.run){m.t0=Date.now();m.run=true;S.sc=[0,0]}
try{save()}catch(e){}render();scrollTo(0,0)}

/* 1) punteggio avversario */
function step1(){
var mine=myRating();
modal('<h3>Inserisci il punteggio dell\'avversario</h3><p class="mu" style="margin:0 0 8px">Il tuo rating: <b>'+mine+'</b></p><input id="advOpp" type="number" inputmode="numeric" min="0" max="1000000" step="1" value="'+esc(lastOpp)+'" placeholder="Rating avversario" style="width:100%;box-sizing:border-box;font-size:20px;text-align:center"><div class="advrow"><button class="btn" data-a="no">Annulla</button><button class="btn pri" data-a="ok">Conferma</button></div>',function(a,o){
if(a==='no'){closeM();return}
var inp=document.getElementById('advOpp'),v=Number(inp.value);
if(!inp.value.trim()||!Number.isSafeInteger(v)||v<0||v>1000000){inp.focus();inp.style.outline='2px solid #e03131';return}

if(window.__tutChapter==='battle'&&v<mine+30){toast('Per questa esercitazione inserisci almeno '+(mine+30)+' punti.');return}
lastOpp=String(v);closeM();
var diff=Math.abs(mine-v);
if(diff<15){S.adv={kind:'none',opp:v,mine:mine,diff:diff};toast('Differenza di '+diff+' punti: nessun vantaggio');startTimer();return}
step2(mine,v,diff)});
setTimeout(function(){var i=document.getElementById('advOpp');if(i)i.focus()},50)}

/* 2) scelta del vantaggio */
function step2(mine,opp,diff){
var own=mine<opp,av=availableRatingOptions(diff,!!(own&&S.wand));
if(!window.__tutOpen){
 if(own){budgetDialog(mine,opp,diff);return}
 modal('<h3>Vantaggio da rating</h3><p>Differenza: <b>'+diff+'</b> punti (tu '+mine+' · avversario '+opp+')</p><p>Il vantaggio appartiene alla compagnia avversaria. Nessuna modifica verrà applicata alla tua armata.</p><div class="advrow"><button class="btn" data-a="no">Annulla</button><button class="btn pri" data-a="ok">Continua</button></div>',function(a){if(a==='no')closeM();else if(a==='ok')pick('none',mine,opp,diff,false)});return;
}
modal('<h3>Vantaggio da rating</h3><p style="margin:0">Differenza: <b>'+diff+'</b> punti (tu '+mine+' · avversario '+opp+')</p><p class="advwho '+(own?'me':'op')+'">Il vantaggio è <b>'+(own?'tuo':'dell\'avversario')+'</b> (rating più basso).'+(own?'':'<br><b>Nessuna modifica verrà applicata alla tua armata.</b>')+'</p><p class="mu" style="margin:0 0 4px">Scegli 1 opzione:</p>'+av.map(function(o){return '<button class="btn advo" data-a="o:'+o.k+'"><b>'+o.t+'</b><small>'+o.d+'</small></button>'}).join('')+'<div class="advrow"><button class="btn" data-a="no">Annulla</button></div>',function(a){
if(a==='no'){closeM();return}
if(window.__tutOpen&&a!=='o:rr')return;
pick(a.slice(2),mine,opp,diff,own)})}

function budgetDialog(mine,opp,diff){
 var armyData=S,hasWanderer=!!S.wand,assigned=!!(window.BCCampaignOfflineCustom||window.BCCampaignOfflineScenario);
 var counts={},kit='',wanderer='';
 var options=availableRatingOptions(diff,hasWanderer).filter(o=>!(assigned&&o.k==='amb'));
 function plan(c){return ratingPlan(diff,hasWanderer,c,assigned)}
 function draw(){
  var p=plan(counts);if(!p)return;
  var detailsOK=(!counts.tk||kit)&&(!counts.wd||wanderer);
  var html='<h3>Vantaggi da rating</h3><p>Tu '+mine+' · avversario '+opp+' · differenza '+diff+'</p><p class="advwho me" aria-live="polite"><b>Spesi '+p.cost+' / '+diff+' pt</b> · residui '+p.remaining+' pt<br>Rating compensato: '+(mine+p.cost)+' / '+opp+' · obiettivo '+p.target+' pt di vantaggi</p><p>Scegli liberamente la combinazione fino al massimo raggiungibile, senza superare il rating avversario.</p>';
  if(assigned)html+='<p class="mu">Ambush! non disponibile: lo scenario è già concordato.</p>';
  html+=options.map(function(o){
   var n=counts[o.k]||0,can=!!plan({...counts,[o.k]:n+1});
   return '<div class="card" style="margin:6px 0;padding:10px"><b>'+o.t+' · '+o.min+' pt</b><p class="mu" style="margin:4px 0">'+o.d+'</p><div class="advrow" style="align-items:center;margin-top:6px"><button class="btn" aria-label="Rimuovi '+o.t+'" data-a="minus:'+o.k+'"'+(!n?' disabled':'')+'>−</button><b aria-label="Quantità '+o.t+'">'+n+'</b><button class="btn" aria-label="Aggiungi '+o.t+'" data-a="plus:'+o.k+'"'+(!can?' disabled':'')+'>+</button></div>'+
   (o.k==='tk'&&n?'<label>Kit<select id="advBudgetKit"><option value="">Scegli kit</option>'+Object.keys(KITS).map(k=>'<option value="'+esc(k)+'"'+(kit===k?' selected':'')+'>'+esc(k)+' · '+esc(kitTxt(k))+'</option>').join('')+'</select></label>':'')+
   (o.k==='wd'&&n?'<label>Wanderer<select id="advBudgetWanderer"><option value="">Scegli wanderer</option>'+D.wanderers.map(k=>'<option value="'+esc(k)+'"'+(wanderer===k?' selected':'')+'>'+esc(k)+'</option>').join('')+'</select></label>':'')+'</div>';
  }).join('');
  if(p.cost!==p.target)html+='<p class="mu">Se non puoi aggiungere altri vantaggi, modifica le quantità per raggiungere '+p.target+' pt.</p>';
  html+='<div class="advrow"><button class="btn" data-a="no">Annulla</button><button class="btn pri" data-a="confirm"'+(!(p.complete&&detailsOK)?' disabled':'')+'>Conferma vantaggi</button></div>';
  var old=document.getElementById('advMdl'),scroll=old?.querySelector('.mb')?.scrollTop||0;
  var el=modal(html,function(action){
   if(S!==armyData||S.adv)return closeM();
   if(action==='no')return closeM();
   if(action==='confirm'){
    var checked=plan(counts);
    if(!checked?.complete||!!S.wand!==hasWanderer||(counts.tk&&!Object.hasOwn(KITS,kit))||(counts.wd&&!D.wanderers.includes(wanderer)))return;
    var a={...base('multi',mine,opp,diff,true),counts:{...counts},cost:checked.cost,rrUsed:0};
    if(counts.wd){a.wd=wanderer;a.wdn=wanderer}
    if(counts.tk){a.kit=kit;a.phase='tk';a.need={};KITS[kit].forEach(x=>a.need[x[0]]=x[1])}
    S.adv=a;closeM();
    if(counts.tk){if(!save()){S.adv=null;return toast('Vantaggi non salvati.')}tab='h';render();scrollTo(0,0);toast('Assegna gli elementi del '+kit+' a eroi o truppe');return}
    startTimer();return;
   }
   var [op,k]=action.split(':');if(!options.some(o=>o.k===k)||!['plus','minus'].includes(op))return;
   var next={...counts,[k]:(counts[k]||0)+(op==='plus'?1:-1)};
   if(!plan(next))return;
   counts=next;if(!counts.tk)kit='';if(!counts.wd)wanderer='';draw();
  });
  el.querySelector('.mb').scrollTop=scroll;
  el.querySelector('#advBudgetKit')?.addEventListener('change',e=>{kit=e.target.value;draw()});
  el.querySelector('#advBudgetWanderer')?.addEventListener('change',e=>{wanderer=e.target.value;draw()});
 }
 draw();
}

function base(k,mine,opp,diff,own){return{kind:k,opp:opp,mine:mine,diff:diff,mineLow:own}}
function pick(k,mine,opp,diff,own){
if(!own){S.adv={kind:'none',opp:opp,mine:mine,diff:diff};closeM();toast('Vantaggio dell\'avversario: nessuna modifica alla tua armata');startTimer();return}
var who=own?[]:['(Vantaggio dell\'avversario: nessuna modifica per il tuo roster.)'];
if(k==='infl'||k==='xp'){S.adv=base(k,mine,opp,diff,own);closeM();notice(['I modificatori saranno applicati a fine partita.'].concat(who),startTimer)}
else if(k==='rr'){S.adv=base(k,mine,opp,diff,own);S.adv.rr=[0,0];closeM();if(window.__tutOpen){startTimer();return}notice(['In fondo trovi le caselle spuntabili per tenere traccia dell\'utilizzo.'],startTimer)}
else if(k==='amb'){S.adv=base(k,mine,opp,diff,own);closeM();notice([own?'Perfetto, scegli tu lo scenario!':'L\'avversario sceglie lo scenario.'],startTimer)}
else if(k==='tk'){
modal('<h3>Tool kit</h3><p class="mu" style="margin:0 0 4px">Scegli il kit:</p>'+Object.keys(KITS).map(function(n,i){return '<button class="btn advo" data-a="k:'+i+'"><b>'+n+'</b><small>'+kitTxt(n)+'</small></button>'}).join('')+'<div class="advrow"><button class="btn" data-a="back">Indietro</button><button class="btn" data-a="no">Annulla</button></div>',function(a){
if(a==='no'){closeM();return}if(a==='back'){step2(mine,opp,diff);return}
var name=Object.keys(KITS)[+a.slice(2)];S.adv=base('tk',mine,opp,diff,own);S.adv.kit=name;closeM();
if(!own){notice(['Kit scelto dall\'avversario: '+name+'.'].concat(who),startTimer);return}
S.adv.phase='tk';S.adv.need={};KITS[name].forEach(function(x){S.adv.need[x[0]]=x[1]});
try{save()}catch(e){}tab='h';render();scrollTo(0,0);toast('Assegna gli elementi del '+name+' a eroi o truppe')})}
else if(k==='wd'){
modal('<h3>Wanderers</h3><p class="mu" style="margin:0 0 4px">Scegli il wanderer:</p>'+D.wanderers.map(function(n,i){return '<button class="btn advo" data-a="w:'+i+'"><b>'+esc(n)+'</b></button>'}).join('')+'<div class="advrow"><button class="btn" data-a="back">Indietro</button><button class="btn" data-a="no">Annulla</button></div>',function(a){
if(a==='no'){closeM();return}if(a==='back'){step2(mine,opp,diff);return}
var name=D.wanderers[+a.slice(2)];S.adv=base('wd',mine,opp,diff,own);S.adv.wdn=name;closeM();
if(!own){notice(['Wanderer dell\'avversario: '+name+'.'].concat(who),startTimer);return}
S.adv.wd=name;notice([name+' è stato aggiunto alla sezione Eroi e verrà rimosso a fine battaglia.'],startTimer)})}}

/* intercetta "Inizio battaglia" e il play del cronometro PRIMA delle altre patch */
window.addEventListener('click',function(e){
var t=e.target&&e.target.closest?e.target.closest('#endb,#tgo'):null;if(!t)return;
if(S.customCompanyDraft===true){e.stopImmediatePropagation();e.preventDefault();infoBox(['Armata non confermata','Conferma l’armata già avviata prima di iniziare una battaglia.']);return}
var m=S.tm||{};if(m.run||tmNow()>0)return;
if(window.BCLegality){var issues=window.BCLegality.violations(S);if(issues.length){e.stopImmediatePropagation();e.preventDefault();infoBox(['⚠ Battaglia non consentita','Correggi la composizione della compagnia prima di iniziare.',...window.BCLegality.explain(issues)]);return}}
if(window.advPendingInj&&advPendingInj()){e.stopImmediatePropagation();e.preventDefault();infoBox(['Ferite pendenti','Non puoi iniziare una nuova battaglia. Risolvi prima le ferite e i trattamenti pendenti sulle schede.']);return}
if(BCAdvancement.commandPending(S)){e.stopImmediatePropagation();e.preventDefault();BCAdvancement.openSuccession();return}
if(BCAdvancement.hasPending(S)){e.stopImmediatePropagation();e.preventDefault();BCAdvancement.showPendingAdvancementsNotice();return}
if(window.BCRecruitment&&BCRecruitment.pending(S)){e.stopImmediatePropagation();e.preventDefault();BCRecruitment.open();return}
if(t.id==='tgo'&&S.adv){
 if(!S.adv.scenarioChosen&&S.adv.phase!=='tk'){e.stopImmediatePropagation();e.preventDefault();startTimer()}
 return;
}
e.stopImmediatePropagation();e.preventDefault();
if(S.adv&&S.adv.phase==='tk'){tab='h';render();return}
step1()},true);

/* assegnazione degli elementi del kit */
function totNeed(a){var n=0;for(var k in a.need)n+=a.need[k];return n}
function tkHTML(k,u,i){
var a=S.adv,list=((u.g&&u.g.tk)||[]).filter(Boolean),ph=a&&a.phase==='tk';
if(!list.length&&!ph)return '';
var h='<div class="tkrow">';
if(ph&&(u.model||u.name)&&!u.miss)KITS[a.kit].forEach(function(x,idx){var r=a.need[x[0]];if(r>0&&(k==='h'||!/Hero Only/.test(x[0])))h+='<button class="btn sm" data-tkadd="'+k+'.'+i+'.'+idx+'">＋ '+esc(short(x[0]))+' <b>'+r+'</b></button>'});
list.forEach(function(n,j){h+=ph?'<button class="btn sm" data-tkdel="'+k+'.'+i+'.'+j+'" title="Rimuovi">🎒 '+esc(short(n))+' ✕</button>':'<span class="tkchip">🎒 '+esc(short(n))+'</span>'});
return h+'</div>'}
function wrapCard(name,k){var f=window[name];window[name]=function(u,i){var s=f.apply(this,arguments);try{var x=tkHTML(k,u,i);if(x){var m=s.match(/^\s*<div class="card[^>]*>/);return m?s.replace(m[0],m[0]+x):s+x}}catch(e){}return s}}
wrapCard('heroCard','h');wrapCard('troopCard','t');
function finishKit(){
S.adv.phase='done';tab='bat';toast('Kit assegnato completamente');startTimer()}
window.addEventListener('click',function(e){
var b=e.target&&e.target.closest?e.target.closest('[data-tkadd],[data-tkdel],[data-tkcancel],[data-tab]'):null;if(!b)return;
var a=S.adv;if(!a||a.phase!=='tk')return;
if(b.dataset.tab){if(b.dataset.tab!=='h'&&b.dataset.tab!=='t'){e.stopImmediatePropagation();e.preventDefault();toast('Assegna prima tutti gli elementi del kit (puoi spostarti solo tra Eroi e Truppe)')}return}
e.stopImmediatePropagation();e.preventDefault();
var y=scrollY;
if(b.dataset.tkcancel!==undefined){confirmBox('Annullare la preparazione? Tutti i vantaggi e gli elementi già assegnati verranno rimossi e la battaglia non inizierà.',function(){S.h.concat(S.t).forEach(function(u){if(u.g)u.g.tk=Array(12).fill('')});S.adv=null;tab='bat';try{save()}catch(e2){}render();scrollTo(0,0)});return}
var q=(b.dataset.tkadd||b.dataset.tkdel).split('.'),u=(q[0]==='h'?S.h:S.t)[+q[1]];if(!u)return;
u.g=u.g||{};u.g.tk=(u.g.tk||[]).filter(Boolean);
if(b.dataset.tkadd!==undefined){var nm=KITS[a.kit][+q[2]][0];if(!(a.need[nm]>0))return;if(q[0]!=='h'&&/Hero Only/.test(nm))return;u.g.tk.push(nm);a.need[nm]--}
else{var nm2=u.g.tk.splice(+q[2],1)[0];if(nm2)a.need[nm2]=(a.need[nm2]||0)+1}
try{save()}catch(e3){}
if(totNeed(a)===0){finishKit();return}
render();scrollTo(0,y)},true);
function mountPanel(){
var old=document.getElementById('tkPanel');if(old)old.remove();
var a=S.adv;if(!a||a.phase!=='tk'||(tab!=='h'&&tab!=='t'))return;
var app=document.getElementById('app');if(!app)return;
var d=document.createElement('div');d.id='tkPanel';d.className='card';
d.innerHTML='<h3 style="margin:0 0 6px">🎒 '+esc(a.kit)+' · da assegnare ('+totNeed(a)+')</h3>'+KITS[a.kit].map(function(x){var r=a.need[x[0]];return '<span class="tkc'+(r===0?' done':'')+'">'+esc(short(x[0]))+' <b>'+r+'</b>/'+x[1]+'</span>'}).join('')+'<div style="margin:6px 0 8px;font-size:13px;opacity:.8">Tocca ＋ sulle schede di eroi e truppe (gli oggetti Hero Only solo sugli eroi). Puoi muoverti solo tra Eroi e Truppe; la battaglia inizia appena hai assegnato tutto.</div><button class="btn sm" data-tkcancel="1">✕ Annulla kit</button>';
app.insertBefore(d,app.firstChild)}
var _r=window.render;
window.render=function(){if(S&&S.adv&&S.adv.phase==='tk'&&tab!=='h'&&tab!=='t')tab='h';var x=_r.apply(this,arguments);try{mountPanel()}catch(e){}return x};

/* wanderer temporaneo come scheda extra (senza +70 pt) */
var _ex=window.extras;
window.extras=function(){
var E=_ex.apply(this,arguments);
try{var a=S.adv;if(a&&a.wd&&!S.wand){var w=wandererExtra(a.wd,true);if(w)E.h.push(w)}}catch(e){}
return E};

/* riepilogo vantaggio + caselle reroll, prima del punteggio di partita */
function advCard(){
var a=S.adv;if(!a||a.kind==='none')return '';
var nm={infl:'Influenza',xp:'Esperienza',rr:'Reroll',tk:'Tool kit'+(a.kit?' · '+a.kit:''),amb:'Ambush!',wd:'Wanderers'+(a.wdn?' · '+a.wdn:'')}[a.kind]||'';
if(a.kind==='multi')nm=OPTS.filter(o=>ratingCount(a,o.k)).map(o=>ratingCount(a,o.k)+'× '+o.t+(o.k==='tk'&&a.kit?' · '+a.kit:o.k==='wd'&&a.wdn?' · '+a.wdn:'')).join(' · ');
var h='<div class="card" style="margin-top:12px"><h3>⚖ Vantaggio da rating</h3><p class="mu" style="margin:0 0 4px">Tu '+a.mine+' · avversario '+a.opp+' · vantaggio '+(a.mineLow?'tuo':'dell\'avversario')+'</p><p style="margin:0;font-weight:700">'+esc(nm)+'</p>';
if(a.kind==='multi'){
 var total=2*ratingCount(a,'rr'),used=Math.max(0,Math.min(total,Number(a.rrUsed)||0));
 h+='<p class="mu">Compensazione: '+a.cost+' / '+a.diff+' pt · rating compensato '+(a.mine+a.cost)+'</p>';
 if(total)h+='<p>Reroll disponibili: <b>'+(total-used)+' / '+total+'</b></p><button class="btn" data-advrruse="1"'+(used>=total?' disabled':'')+'>Segna un reroll utilizzato</button>';
}
if(a.kind==='rr')h+=[0,1].map(function(i){return '<label class="tgl" style="display:flex;gap:8px;align-items:center;margin:8px 0 0"><input type="checkbox" data-advrr="'+i+'"'+(a.rr[i]?' checked disabled':'')+'> Reroll '+(i+1)+(a.mineLow?'':' (avversario)')+'</label>'}).join('');
return h+'</div>'}
var _ss=window.scoreSec;
window.scoreSec=function(){return advCard()+_ss.apply(this,arguments)};
window.addEventListener('change',function(e){
var el=e.target;if(!el||!el.dataset||el.dataset.advrr===undefined)return;
e.stopImmediatePropagation();
var a=S.adv;if(!a||!a.rr)return;
if(el.checked){a.rr[+el.dataset.advrr]=1;try{save()}catch(e2){}var y=scrollY;render();scrollTo(0,y)}else{el.checked=true}},true);

window.addEventListener('click',function(e){
 var el=e.target?.closest?.('[data-advrruse]');if(!el)return;
 e.stopImmediatePropagation();e.preventDefault();
 var a=S.adv,total=2*ratingCount(a,'rr'),old=Number(a?.rrUsed)||0;
 if(!a||a.kind!=='multi'||!a.mineLow||old>=total)return;
 a.rrUsed=old+1;if(!save()){a.rrUsed=old;return toast('Reroll non salvato.')}
 var y=scrollY;render();scrollTo(0,y);
},true);

/* fine battaglia: applica modificatori, poi pulisce tutto il temporaneo */
var _eb=window.endBattle;
window.endBattle=function(){
var a=S.adv,m=+(S.sc&&S.sc[0])||0,o=+(S.sc&&S.sc[1])||0,res=m>o?'w':(m===o?'d':'l');
var r=_eb.apply(this,arguments);
try{
var ups=[];
settleRewards(a,res);
if(a&&a.mineLow&&ratingCount(a,'infl')){var g=(res==='w'?2:1)*ratingCount(a,'infl');S.infl=(+S.infl||0)+g;toast('Vantaggio Influenza: +'+g+' punti influenza')}
if(a&&a.mineLow&&ratingCount(a,'xp')){var bn=(res==='w'?2:1)*ratingCount(a,'xp'),n=0;

 S.h.concat(S.t).forEach(function(u){
     if((u.model||u.name)&&!u.miss){
         if(BCAdvancement.addXP(u,bn)>0){
             ups.push(u);
         }
         n++;
     }
 });
toast('Vantaggio Esperienza: +'+bn+' XP a '+n+' unità')}
S.h.concat(S.t).forEach(function(u){if(u.g&&u.g.tk)u.g.tk=Array(12).fill('')});
// Only Against the Odds hire expires; an Armoury wanderer and its state persist.
if(S.ex)delete S.ex.aw;
S.adv=null;
try{save()}catch(e){}
render();
if(ups.length)BCAdvancement.showLevelUpNotice(ups)
}catch(e){if(window.BCBattleTransactionActive)throw e;console.error('[RATING-ADV end]',e)}
return r};
})();
}catch(e){console.error('[RATING-ADV v90]',e)}
;/* ----- [38/38] INJURIES v91 (gestione ferite a fine battaglia) ----- */
try{
(function(){
function fateCap(u){
var data=window.BCAdvancementData, p=data&&data.paths&&data.paths[u.path];
var global=data&&data.globalLimits&&data.globalLimits.Fate;
var cap=global&&Number.isFinite(global.absolute)?global.absolute:3;
var limit=p&&p.limits&&p.limits.Fate;
return limit&&Number.isFinite(limit.absolute)?Math.min(cap,limit.absolute):cap
}
var CAP={arm:2,leg:2,hon:3};
var NAME={arm:'Ferita al braccio',leg:'Ferita alla gamba',hon:'Onore infranto'};
var css=document.createElement('style');
css.textContent='.card.hasinj{position:relative}.card.hasinj>h3{padding-right:46px}.injx{position:absolute;top:8px;right:8px;z-index:4;width:34px;height:34px;padding:0;border-radius:50%;border:2px solid #d6001c;background-color:#fff;background-image:linear-gradient(#d6001c,#d6001c),linear-gradient(#d6001c,#d6001c);background-size:16px 5px,5px 16px;background-position:center;background-repeat:no-repeat;cursor:pointer;animation:injPulse 1.1s ease-in-out infinite}.injx::after{content:"";position:absolute;inset:-2px;border-radius:50%;border:2px solid #d6001c;animation:injRing 1.1s ease-out infinite;pointer-events:none}@keyframes injPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.14)}}@keyframes injRing{0%{opacity:.8;transform:scale(1)}100%{opacity:0;transform:scale(1.9)}}.hinj{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.hinj .hij{padding:4px 9px;border-radius:999px;border:1px solid #d6001c;font-size:13px}.hinj .hij b{color:#d6001c}.hinjn{margin:6px 0;padding:6px 9px;border-radius:8px;border:1px dashed #d6001c;font-size:12px;line-height:1.35}#injMdl .mb{max-height:88vh;overflow:auto}#injMdl h3{margin:0 0 8px}#injMdl .advrow{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}#injMdl .advrow .btn{flex:1;margin:0;min-width:120px}#injMdl .advo{display:block;width:100%;text-align:left;margin:6px 0;padding:10px 12px;white-space:normal}#injMdl .advo small{display:block;font-weight:500;opacity:.78;margin-top:3px;line-height:1.3}';
document.head.appendChild(css);

/* ---- stato/utilità ---- */
function hi(u){return u.hi=u.hi||{arm:0,leg:0,hon:0}}
function nm(u){return u.name||u.model||'Unità'}
function kindOf(u){return S.h.indexOf(u)>=0?'h':'t'}
function wnd(u,k){var m=+(k==='h'?hero(u).tot[6]:troop(u).p[6])||0;var c=u.bt&&u.bt[3]!=null?Math.min(u.bt[3],m):m;return{c:c,m:m}}
window.advPendingInj=function(){return S.h.concat(S.t,S.wand&&S.ex?.w?[S.ex.w]:[]).some(function(u){return u.inj||treatmentPending(u)})};
var shieldNo=function(n){return !/Shield/.test(n)};

/* ---- ferita al braccio: lo scudo non dà il +1 a Difesa ---- */
var _hero=window.hero;
window.hero=function(h){
var r=_hero.apply(this,arguments);
try{if(h&&h.hi&&h.hi.arm>0){var d=shieldLoss(h.g);if(d)r.tot[4]-=d}}catch(e){}
try{if(h&&h.hi&&h.hi.leg>0&&h.model&&!h.miss){var cp=CST[0]*h.hi.leg;r.c.stat+=cp;r.c.rating+=cp}}catch(e){}
return r};
function shieldLoss(g){var g2={aw:g.aw.filter(shieldNo),bw:g.bw.filter(shieldNo)};return dm(g,1)-dm(g2,1)}
function shieldNote(u){if(!(u.hi&&u.hi.arm>0))return '';var d=0;try{d=shieldLoss(u.g)}catch(e){}
return '<div class="hinjn">⚠ Ferita al braccio: lo scudo non fornisce il +1 a Difesa'+(d>1?' (bonus effettivo dello scudo: −'+d+')':'')+'; statistica ridotta come se lo scudo non fosse equipaggiato.</div>'}
window.hinjHTML=function(u){
var h=u.hi;if(!h||!(h.arm||h.leg||h.hon))return '';
return '<div class="hinj">'+['arm','leg','hon'].filter(function(x){return h[x]>0}).map(function(x){return '<span class="hij">🩹 '+NAME[x]+' <b>'+h[x]+'</b>/'+CAP[x]+(x==='hon'&&h[x]>=2?' · Timore':'')+'</span>'}).join('')+'</div>'};

/* ---- croce rossa + contatori sulle schede ---- */
function cross(k,i){return '<button class="injx" data-injx="'+k+'.'+i+'" aria-label="Gestisci ferite" title="Gestisci ferite"></button>'}
function addCross(s,k,i,u){
if(!u.inj)return s;
var m=s.match(/^\s*<div class="card[^"]*"/);if(!m)return s;
var open=s.indexOf('>',m[0].length)+1;
return s.slice(0,m[0].length-1)+' hasinj"'+s.slice(m[0].length,open)+cross(k,i)+s.slice(open)}
window.injWrap=function(k,i,u,s){
try{
if(k!=='h'&&k!=='t')return s;
if(k==='h'&&!/cmpc/.test(s.slice(0,60))){
s=s.replace(/(<div class="st bst">[\s\S]*?<\/div>)/,'$1'+shieldNote(u));
var ij=hinjHTML(u);if(ij){var p=s.lastIndexOf('</div>');s=s.slice(0,p)+ij+s.slice(p)}}
return addCross(s,k,i,u)}catch(e){return s}};
function wrapCard(name,k){var f=window[name];window[name]=function(u,i){var s=f.apply(this,arguments);try{
if(k==='h')s=s.replace('Riga evidenziata: totali</div>','Riga evidenziata: totali</div>'+shieldNote(u));
var care=treatmentHTML(k,i,u);if(care){var p=s.lastIndexOf('</div>');s=s.slice(0,p)+care+s.slice(p)}
return addCross(s,k,i,u)}catch(e){return s}}}
wrapCard('heroCard','h');wrapCard('troopCard','t');

/* ---- popup ---- */
function closeM(){var m=document.getElementById('injMdl');if(m)m.remove()}
function modal(html,on){closeM();var o=document.createElement('div');o.className='mdl';o.id='injMdl';o.innerHTML='<div class="mb" role="dialog" aria-modal="true">'+html+'</div>';o.addEventListener('click',function(e){e.stopPropagation();var b=e.target.closest&&e.target.closest('[data-a]');if(b)on(b.dataset.a,o)});document.body.appendChild(o);return o}
function notice(lines){modal('<h3>Ferite</h3>'+lines.map(function(l){return '<p>'+esc(l)+'</p>'}).join('')+'<div class="advrow"><button class="btn pri" data-a="ok">OK</button></div>',closeM)}
function askNum(title,text,min,max,cb){
modal('<h3>'+esc(title)+'</h3><p>'+esc(text)+'</p><input id="injIn" type="number" inputmode="numeric" min="'+min+'" max="'+max+'" step="1" placeholder="'+min+'–'+max+'" style="width:100%;box-sizing:border-box;font-size:20px;text-align:center"><div class="advrow"><button class="btn" data-a="no">Annulla</button><button class="btn pri" data-a="ok">Conferma</button></div>',function(a){
if(a==='no'){if(window.__tutOpen)return;closeM();return}
var inp=document.getElementById('injIn'),v=parseInt(inp.value,10);
if(isNaN(v)||v<min||v>max){inp.focus();inp.style.outline='2px solid #e03131';return}

if(window.__tutChapter==='aftermath'&&title.indexOf('Ferite')===0){const st=window.BCTutorialCurrentStep?.();var expected=st?.task==='troopInjuryRoll'?5:4;if(v!==expected){toast('Per questa prova inserisci '+expected);return}}
closeM();cb(v)});
if(window.BCDice)window.BCDice.attach(document.getElementById('injMdl'),[{selector:'#injIn',count:max===12?2:1}]);
if(!window.__tutOpen)setTimeout(function(){var i=document.getElementById('injIn');if(i)i.focus()},50)}

/* ---- trattamento delle ferite (manuale p. 24) ---- */
function treatmentBalance(){return Math.max(0,Math.floor(Number(S.infl)||0))}
function treatmentActive(){return !!(S.adv||(S.tm&&S.tm.run)||tmNow()>0)}
function treatmentKeys(u){return ['arm','leg','hon'].filter(x=>u.hi&&u.hi[x]>0)}
function treatmentPending(u){return !!(u.injTreatment&&treatmentKeys(u).includes(u.injTreatment.key)&&Number.isInteger(u.injTreatment.roll)&&u.injTreatment.roll>=1&&u.injTreatment.roll<=6)}
function treatmentAvailable(k,u){
return !u.inj&&(k!=='t'?(treatmentKeys(u).length>0||treatmentPending(u)):!!(u.injSkip&&u.miss))
}
function cureOne(u,key){
if(!treatmentKeys(u).includes(key))return false;
u.hi[key]--;
if(key==='leg'){u.mod=u.mod||[];u.mod[0]=(+u.mod[0]||0)+1}
return true
}
function treatmentHTML(k,i,u){
if((window.__tutOpen&&window.__tutChapter!=='aftermath')||!treatmentAvailable(k,u))return '';
return '<section class="bc-treatment-row"><button type="button" class="btn bc-treatment-button" data-injcare="'+k+'.'+i+'">'+(treatmentPending(u)?'Completa trattamento':k==='t'?'Cura ferita · 1 influenza':'Cura ferite')+'</button></section>'
}
function treatmentDone(lines){
save();render();notice(lines)
}
function openTreatment(k,i){
var army=S,u=k==='w'?(S.wand&&S.ex?.w):(k==='h'?S.h:S.t)[i];
if(!u||!treatmentAvailable(k,u))return;
function valid(){return S===army&&(k==='w'?S.wand&&S.ex?.w===u:S[k].includes(u))&&!treatmentActive()&&treatmentAvailable(k,u)}
function canPay(cost){return valid()&&treatmentBalance()>=cost}
function reject(){closeM();notice(['Trattamento non disponibile: verifica la compagnia, le ferite, la battaglia e i punti influenza.'])}
function cancelButton(){return '<div class="advrow"><button type="button" class="btn" data-a="no">Annulla</button></div>'}
function balance(){return '<p>Influenza disponibile: <b>'+treatmentBalance()+'</b></p>'}
function option(action,label,description){return '<button type="button" class="btn advo" data-a="'+esc(action)+'"><b>'+esc(label)+'</b><small>'+esc(description)+'</small></button>'}
function settleRoll(){
if(!valid()||!treatmentPending(u))return reject();
var p=u.injTreatment,need=Math.max(0,5-p.roll);
if(!need){
cureOne(u,p.key);delete u.injTreatment;
return treatmentDone([nm(u)+': tiro '+p.roll+' — cura riuscita.','Guarita: '+NAME[p.key]+'.','Costo: 1 influenza.'])
}
modal('<h3>Esito trattamento</h3><p>'+esc(nm(u))+' · '+esc(NAME[p.key])+'</p><p>D6: <b>'+p.roll+'</b> · successo con 5+</p><p>1 influenza già spesa.</p>'+balance()+
(treatmentBalance()>=need?option('boost','Spendi '+need+' influenza','Risultato finale 5: cura riuscita.'):'<p>Influenza insufficiente per raggiungere 5.</p>')+
option('fail','Accetta il risultato','La ferita rimane; il costo del tentativo non viene restituito.'),function(a){
if(!valid()||!treatmentPending(u)||u.injTreatment!==p)return reject();
if(a==='boost'){if(!canPay(need))return reject();S.infl=treatmentBalance()-need;cureOne(u,p.key);delete u.injTreatment;return treatmentDone([nm(u)+': cura riuscita.','Guarita: '+NAME[p.key]+'.','Costo totale: '+(1+need)+' influenza.'])}
if(a==='fail'){delete u.injTreatment;return treatmentDone([nm(u)+': cura fallita.','La ferita rimane. Costo: 1 influenza.'])}
})
}
if(treatmentActive())return notice(['Le cure si effettuano tra una battaglia e la successiva.']);
if(treatmentPending(u))return settleRoll();
if(!treatmentBalance())return notice(['Influenza insufficiente: serve almeno 1 punto.']);
if(k==='t'){
return modal('<h3>Cura truppa</h3><p>'+esc(nm(u))+' deve saltare la prossima battaglia per una ferita.</p>'+balance()+option('heal','Cura · 1 influenza','Rimuove la condizione Ferito: può partecipare alla prossima battaglia.')+cancelButton(),function(a){
if(a==='no')return closeM();
if(a!=='heal'||!canPay(1)||!u.injSkip||!u.miss)return reject();
S.infl=treatmentBalance()-1;u.injSkip=false;u.miss=false;
treatmentDone([nm(u)+': guarigione completata.','Può partecipare alla prossima battaglia.','Costo: 1 influenza.'])
})
}
modal('<h3>Cura eroe</h3><p>'+esc(nm(u))+' · scegli la ferita da trattare.</p>'+balance()+treatmentKeys(u).map(key=>option('select:'+key,NAME[key],'Attuale: '+u.hi[key]+'/'+CAP[key])).join('')+cancelButton(),function(a){
if(a==='no')return closeM();
var key=a.slice(7);
if(!a.startsWith('select:')||!valid()||!treatmentKeys(u).includes(key))return reject();
modal('<h3>Trattamento ferita</h3><p>'+esc(nm(u))+' · '+esc(NAME[key])+'</p>'+balance()+
option('roll','Tentativo di cura · 1 influenza','D6: successo con 5+. Puoi spendere ulteriore influenza per aumentare il tiro.')+
option('healer','Invia dai guaritori · 1 influenza','Rimuove una ferita, ma l’eroe salta la prossima battaglia.')+cancelButton(),function(a){
if(a==='no')return closeM();
if(!canPay(1)||!treatmentKeys(u).includes(key)||treatmentPending(u))return reject();
if(a==='healer'){
S.infl=treatmentBalance()-1;cureOne(u,key);skipNext(u);
return treatmentDone([nm(u)+': inviato dai guaritori.','Guarita: '+NAME[key]+'.','Salta la prossima battaglia. Costo: 1 influenza.'])
}
if(a==='roll')askNum('Tentativo di cura','Inserisci il D6 (1–6). Il costo di 1 influenza sarà addebitato alla conferma del tiro.',1,6,function(v){
if(!canPay(1)||!treatmentKeys(u).includes(key)||treatmentPending(u))return reject();
S.infl=treatmentBalance()-1;u.injTreatment={key:key,roll:v};save();render();settleRoll()
})
})
})
}

/* ---- effetti ---- */
function skipNext(u){u.miss=true;u.injSkip=true}
function finish(u,lines){u.inj=0;try{save()}catch(e){}render();notice(lines)}
function retire(k,u,why){
if(S.wand&&S.ex?.w===u){const name=S.wand;S.wand='';delete S.ex.w;if(window.BCHistory)BCHistory.record(S,why==='Morto.'?'death':'retire',[{name,model:name}],why);save();render();notice([name+': '+why]);return;}
var i=S[k==='h'?'h':'t'].indexOf(u),n=nm(u);
if(i>=0){var a=k==='h'?'h':'t';if(k==='h'&&!window.__tutOpen)BCAdvancement.noteCommandLoss(S,u);S[a].splice(i,1);if(window.BCHistory)BCHistory.record(S,why==='Morto.'?'death':'retire',[u],why);Object.keys(OP).forEach(function(x){if(x.indexOf(a+'.')===0)delete OP[x]})}
try{save()}catch(e){}render();notice([n+': '+why,'L\'unità e tutti i suoi equipaggiamenti sono stati rimossi dal roster.'].concat(S.commandSuccession?['Completa la successione nella Panoramica dopo aver risolto tutte le ferite.']:[]))}
function recovery(u,lines){
var h=hi(u),av=['arm','leg','hon'].filter(function(x){return h[x]>0});
if(!av.length){finish(u,lines.concat(['Recupero completo: può giocare la prossima partita come al solito.']));return}
modal('<h3>Recupero completo</h3><p>'+esc(nm(u))+' può guarire una ferita già ottenuta. Vuoi guarirne una?</p>'+av.map(function(x){return '<button class="btn advo" data-a="h:'+x+'"><b>'+NAME[x]+'</b><small>Attuale: '+h[x]+'/'+CAP[x]+'</small></button>'}).join('')+'<button class="btn advo" data-a="no"><b>Nessuna</b></button>',function(a){
closeM();var l=lines.concat(['Recupero completo: può giocare la prossima partita come al solito.']);
if(a!=='no'){var x=a.slice(2);cureOne(u,x);l.push('Guarita: '+NAME[x]+' ('+h[x]+'/'+CAP[x]+').')}
finish(u,l)})}
function heroRes(u,r,rr){
var h=hi(u);
if(r===2)return retire('h',u,'Morto.');
if(r===3){h.arm++;if(h.arm>=CAP.arm)return retire('h',u,'Seconda ferita al braccio: ritiro forzato.');return finish(u,['Ferita al braccio ('+h.arm+'/'+CAP.arm+').','Non può più beneficiare di uno scudo, usare armi a due mani, picche, archi o balestre. Può portare lo Standard con le normali penalità e combattere con un\'arma a mano.'])}
if(r===4){h.leg++;if(h.leg>=CAP.leg)return retire('h',u,'Seconda ferita alla gamba: ritiro forzato.');u.mod=u.mod||[];u.mod[0]=(+u.mod[0]||0)-1;return finish(u,['Ferita alla gamba ('+h.leg+'/'+CAP.leg+').','Movimento permanentemente ridotto di 1" (applicato ai modificatori).'])}
if(r===5){h.hon++;if(h.hon>=CAP.hon)return retire('h',u,'Terzo onore infranto: ritiro forzato.');return finish(u,['Onore infranto ('+h.hon+'/'+CAP.hon+').','Non può più offrire "Resisti!" né influenzare i membri della compagnia con le Azioni Eroiche.'].concat(h.hon>=2?['Ottiene la regola speciale Timore.']:[]))}
if(r===6){
if(rr){skipNext(u);return finish(u,['Risultato 6 dopo il rilancio: salta la prossima partita.'])}
return modal('<h3>È solo un graffio</h3><p>Risultato 6: '+esc(nm(u))+' deve saltare la prossima partita. In alternativa puoi rilanciare: il secondo risultato si applicherà in ogni caso, anche se peggiore.</p><div class="advrow"><button class="btn" data-a="keep">Mantieni il risultato</button><button class="btn pri" data-a="re">Rilancia</button></div>',function(a){
if(a==='keep'){closeM();skipNext(u);finish(u,['È solo un graffio: salta la prossima partita.'])}
else{closeM();askNum('Secondo tiro','Inserisci il risultato del nuovo tiro sulla tabella delle ferite eroi (2–12). Verrà applicato in ogni caso.',2,12,function(r2){heroRes(u,r2,true)})}})}
if(r<=10)return recovery(u,[]);
if(r===11){var l=[],FATE_CAP=fateCap(u);if((u.mfw[2]|0)<FATE_CAP){u.mfw[2]=(u.mfw[2]|0)+1;l.push('Protezione dei Valar: +1 punto Fato (massimo '+FATE_CAP+').')}else l.push('Protezione dei Valar: punti Fato già al massimo ('+FATE_CAP+').');return recovery(u,l)}
return askNum('Ferite di un Eroe','Risultato 12: inserisci il risultato del D6 per i Punti Influenza extra (1–6).',1,6,function(d){S.infl=(+S.infl||0)+d;recovery(u,['L\'armata ottiene '+d+' punti influenza extra.'])})}
function warRes(u,r){
if(r<=3)return retire('t',u,'Morto.');
if(r<=5){skipNext(u);return finish(u,['Ferito: salta la prossima partita a cui partecipa l\'armata.'])}
if(r<=11)return finish(u,['Guarigione completa: può combattere nella prossima battaglia come al solito.']);
askNum('Lezione appresa','Risultato 12: inserisci il risultato del tiro per l\'esperienza (D3, inserisci il valore del dado 1–6: verrà dimezzato per eccesso).',1,6,function(v){
var d3=Math.ceil(v/2),x0=Math.max(0,parseInt(u.xp)||0),l=['Lezione appresa: guarigione completa.','Esperienza ottenuta: +'+d3+' (dado '+v+' → D3 = '+d3+').'];

 if(BCAdvancement.addXP(u,d3)>0){
     l.push('Attenzione: '+nm(u)+' è salito di livello');
 }
finish(u,l)})}
function openInj(k,i){
var u=k==='w'?(S.wand&&S.ex?.w):(k==='h'?S.h:S.t)[i];if(!u||!u.inj)return;
askNum('Ferite · '+nm(u),'Inserisci il risultato del tiro sulla tabella delle ferite '+(k!=='t'?'degli eroi':'dei guerrieri')+' (2–12).',2,12,function(r){k!=='t'?heroRes(u,r,false):warRes(u,r)})}
window.addEventListener('click',function(e){
var b=e.target&&e.target.closest?e.target.closest('[data-injx],[data-injcare]'):null;if(!b)return;
if(window.__tutChapter==='aftermath'&&window.BCTutorialGuard){const st=window.BCTutorialCurrentStep?.();if(!st?.task||!b.matches(st.sel)){e.stopImmediatePropagation();e.preventDefault();return}}
e.stopImmediatePropagation();e.preventDefault();
if(b.dataset.injcare){var c=b.dataset.injcare.split('.');openTreatment(c[0],+c[1]);return}
var q=b.dataset.injx.split('.');openInj(q[0],+q[1])},true);

window.BCWandererInjuryHTML=function(u){
 if(!S.wand||!S.ex?.w)return '';
 return hinjHTML(u)+(u.miss?'<div class="bc-skip-notice">⚠ Salta la prossima partita</div>':'')+(u.inj?'<button class="btn pri bc-wanderer-buy" data-injx="w.0">Gestisci ferite del Wanderer</button>':treatmentHTML('w',0,u));
};
/* ---- fine battaglia: segna chi è a 0 ferite, libera i "salta partita" automatici ---- */
var _eb=window.endBattle;
window.endBattle=function(){
var zero=[];
var permanent=S.wand&&S.ex?.w;
var wandererOut=!!(permanent&&!permanent.miss&&permanent.bt?.[3]===0);
try{S.h.concat(S.t).forEach(function(u){if((u.model||u.name)&&!u.miss){var k=kindOf(u),w=wnd(u,k);if(w.m>0&&w.c===0)zero.push(u)}})}catch(e){if(window.BCBattleTransactionActive)throw e}
var r=_eb.apply(this,arguments);
try{
S.h.concat(S.t).forEach(function(u){if(u.injSkip||u.miss){u.miss=false;u.injSkip=false}});
zero.forEach(function(u){u.inj=1});
if(permanent){if(permanent.injSkip||permanent.miss){permanent.miss=false;permanent.injSkip=false;}if(wandererOut){permanent.model=S.wand;permanent.name=S.wand;permanent.mfw=permanent.mfw||[...(D.wmwf?.[S.wand]||[1,1,1])];permanent.inj=1;}}
S.recruitLocked=false;
try{save()}catch(e){}
render();
if(zero.length)toast(zero.length+(zero.length===1?' unità a 0 ferite':' unità a 0 ferite')+': tocca la croce rossa sulla scheda')
}catch(e){if(window.BCBattleTransactionActive)throw e;console.error('[INJURIES end]',e)}
return r};
})();
}catch(e){console.error('[INJURIES v91]',e)}
;

/* Step 17 — Campaign history, per-company immutable match snapshots. */
(function(){
 const history=a=>Array.isArray(a.campaignHistory)?a.campaignHistory.filter(v=>v&&typeof v==='object'&&typeof v.id==='string'):[];
 const num=v=>Number.isFinite(Number(v))?Number(v):0;
 const events=a=>Array.isArray(a.campaignEvents)?a.campaignEvents.filter(v=>v&&typeof v==='object'&&typeof v.id==='string'):[];
 function record(a,type,units,detail=''){
  if(window.__tutOpen&&(!window.__tutFull||!window.BCTutorialSandbox?.active))return;
  const names=units.map(u=>({name:String(u.name||u.model||'Senza nome'),model:String(u.model||'')}));
  if(!names.length)return;
  a.campaignEvents=[{id:uid(),date:new Date().toISOString(),type,units:names,detail:String(detail),rating:rH()+rT()+rW()},...events(a)];
 }
 const PAGE_SIZE=12,viewStates=new WeakMap();
 function view(a){if(!viewStates.has(a))viewStates.set(a,{battle:0,event:0,filter:'all',eventsOpen:false});return viewStates.get(a)}
 function page(rows,index,size=PAGE_SIZE){
  const count=Math.max(1,Math.ceil(rows.length/size)),current=Math.max(0,Math.min(count-1,Number.isSafeInteger(index)?index:0));
  return {rows:rows.slice(current*size,(current+1)*size),index:current,count,total:rows.length};
 }
 function pager(p,kind){
  if(p.count<=1)return '';
  return '<div class="bc-history-pager"><button class="btn" data-history-page="'+kind+':-1" '+(p.index===0?'disabled':'')+'>‹ Prec.</button><span>Pagina '+(p.index+1)+' / '+p.count+' · '+p.total+'</span><button class="btn" data-history-page="'+kind+':1" '+(p.index===p.count-1?'disabled':'')+'>Succ. ›</button></div>';
 }
 function sampleRating(values,limit=120){
  if(values.length<=limit)return values.map((v,i)=>({v,i}));
  // Keep the first/last values and local extrema in chronological order.
  const out=[{v:values[0],i:0}],bins=Math.max(1,Math.floor((limit-2)/2));
  for(let b=0;b<bins;b++){
   const start=1+Math.floor(b*(values.length-2)/bins),end=1+Math.floor((b+1)*(values.length-2)/bins);
   if(end<=start)continue;
   let lo=start,hi=start;for(let i=start+1;i<end;i++){if(values[i]<values[lo])lo=i;if(values[i]>values[hi])hi=i}
   for(const i of [...new Set([lo,hi])].sort((a,b)=>a-b))out.push({v:values[i],i});
  }
  out.push({v:values[values.length-1],i:values.length-1});return out;
 }
 function ratingChart(a,rows){
  const values=rows.slice().reverse().map(v=>num(v.rating));values.push(rH()+rT()+rW());
  const min=values.reduce((m,v)=>Math.min(m,v),Infinity),max=values.reduce((m,v)=>Math.max(m,v),-Infinity),span=Math.max(1,max-min),w=300,h=100;
  const sampled=sampleRating(values),points=sampled.map(({v,i})=>[12+(w-24)*i/Math.max(1,values.length-1),h-12-(h-24)*(v-min)/span]);
  return '<section class="card"><h3>Andamento rating</h3><p>Rating attuale: <b>'+values[values.length-1]+' pt</b></p>'+(rows.length?'<svg class="bc-history-chart" viewBox="0 0 300 100" role="img" aria-label="Andamento rating per battaglia"><polyline fill="none" stroke="currentColor" stroke-width="2.5" points="'+points.map(x=>x.join(',')).join(' ')+'"/>'+points.map((x,i)=>'<circle cx="'+x[0]+'" cy="'+x[1]+'" r="3" fill="currentColor"><title>'+sampled[i].v+' pt</title></circle>').join('')+'</svg><div class="bc-history-range"><span>Prima battaglia: '+values[0]+' pt</span><span>Oggi: '+values[values.length-1]+' pt</span></div><p class="mu">Rating registrato prima di ciascuna battaglia e valore attuale.</p>':'<p class="mu">Il grafico apparirà dopo la prima battaglia.</p>')+'</section>';
 }
 function eventHTML(a){
  const names={recruit:'Reclutamento',hero:'Promozione a eroe',promotion:'Promozione truppa',death:'Caduto',retire:'Ritiro definitivo'};
  const all=events(a),state=view(a),p=page(all,state.event);state.event=p.index;
  const open=state.eventsOpen||(window.__tutOpen&&window.__tutChapter==='campaign');
  return '<details class="card bc-history-events" id="bcHistoryEvents"'+(open?' open':'')+'><summary class="bc-history-events-heading"><span>Eventi della compagnia</span><span class="bc-history-event-count">'+all.length+' '+(all.length===1?'evento':'eventi')+'</span><span class="bc-history-events-arrow" aria-hidden="true"></span></summary><div class="bc-history-events-body">'+(all.length?p.rows.map(v=>'<div class="bc-history-event"><small>'+esc(date(v.date))+'</small><b>'+esc(names[v.type]||v.type)+'</b><span>'+esc((Array.isArray(v.units)?v.units.filter(u=>u&&typeof u==='object'):[]).map(u=>u.name+(u.name!==u.model?' · '+u.model:'')).join(', '))+'</span>'+(v.detail?'<small>'+esc(v.detail)+'</small>':'')+'<small>Rating: '+num(v.rating)+' pt</small></div>') .join(''):'<p class="mu">Nessun evento registrato.</p>')+pager(p,'event')+'</div></details>';
 }
 async function exportDiary(a){
  const data=JSON.stringify({format:'bc-campaign-diary',version:1,company:army().name,faction:a.bc,exportedAt:new Date().toISOString(),currentRating:rH()+rT()+rW(),notes:a.notes||'',battles:history(a),events:events(a)},null,2);
  const filename='diario-campagna-'+new Date().toISOString().slice(0,10)+'.json';
  try{
   if(window.BCNativeExport?.isNative()){await BCNativeExport.save(filename,data);return}
   const url=URL.createObjectURL(new Blob([data],{type:'application/json'})),link=document.createElement('a');
   link.href=url;link.download=filename;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
  }catch(e){toast('Esportazione diario non riuscita.');console.error(e)}
 }
 function refreshSection(id){
  const old=document.getElementById(id);if(!old)return;
  // Refresh only the history view, avoiding render() and its implicit database save.
  const host=document.createElement('div');host.innerHTML=html(S);
  const next=host.querySelector('#'+id);if(!next)return;
  old.replaceWith(next);next.scrollIntoView({block:'nearest'});
  next.querySelector('button:not(:disabled),select')?.focus({preventScroll:true});
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-history-export],[data-history-page]');if(!b)return;
  e.stopImmediatePropagation();e.preventDefault();
  if(window.__tutOpen){const st=window.__tutChapter==='campaign'&&window.BCTutorialCurrentStep?.();if(st?.task!=='histNext'||!b.matches(st.sel))return;}
  if(b.hasAttribute('data-history-export')){exportDiary(S);return}
  const [kind,delta]=b.dataset.historyPage.split(':');if(!['battle','event'].includes(kind)||!['-1','1'].includes(delta)||b.disabled)return;
  const state=view(S);state[kind]=Math.max(0,state[kind]+Number(delta));refreshSection(kind==='battle'?'bcHistoryBattles':'bcHistoryEvents');
 },true);
 document.addEventListener('toggle',e=>{
  const el=e.target;
  if(el.id!=='bcHistoryEvents'||!el.isConnected||window.__tutOpen||document.getElementById('bcHistoryEvents')!==el)return;
  view(S).eventsOpen=el.open;
 },true);
 document.addEventListener('change',e=>{
  if(e.target.id!=='bcHistoryFilter')return;
  if(window.__tutOpen&&(window.__tutChapter!=='campaign'||window.BCTutorialCurrentStep?.()?.task!=='histFilter'))return;
  e.stopImmediatePropagation();const state=view(S);state.filter=['all','w','d','l'].includes(e.target.value)?e.target.value:'all';state.battle=0;refreshSection('bcHistoryBattles');
 },true);
 const label=u=>String(u.name||u.model||'Senza nome');
 const snapshot=a=>{
  const adv=a.adv||{},score=[num(a.sc?.[0]),num(a.sc?.[1])];
  const units=['h','t'].flatMap(k=>a[k].filter(u=>u.model&&!u.miss).map(u=>({u,k,name:label(u),model:u.model,xp:num(u.xp),pending:BCAdvancement.pending(u),mvp:!!u.bx?.[3],out:mx(u,k,3)>0&&cur(u,k,3)<=0})));
  return {id:adv.historyId||uid(),date:new Date().toISOString(),scenario:adv.customScenario?.definition?.name||adv.scenario||'Senza scenario',...(adv.customScenario?{customScenario:BCCustomScenarios.battleSnapshot(adv.customScenario.definition,adv.customScenario.role)}:{}),duration:Math.max(0,num(tmNow())),rating:Number.isFinite(adv.mine)?adv.mine:rH()+rT()+rW(),opponentRating:Number.isFinite(adv.opp)?adv.opp:null,score,result:score[0]>score[1]?'w':score[0]===score[1]?'d':'l',infl:num(a.infl),units};
 };
 function complete(a,b){
  const entries=b.units.map(x=>({name:x.name,model:x.model,kind:x.k,xp:Math.max(0,num(x.u.xp)-x.xp),advances:Math.max(0,BCAdvancement.pending(x.u)-x.pending),mvp:x.mvp,out:x.out}));
  const row={id:b.id,date:b.date,scenario:b.scenario,...(b.customScenario?{customScenario:b.customScenario}:{}),duration:b.duration,rating:b.rating,opponentRating:b.opponentRating,score:b.score,result:b.result,influence:num(a.infl)-b.infl,xp:entries.reduce((s,u)=>s+u.xp,0),units:entries};
  if(history(a).some(x=>x.id===row.id))return;
  a.campaignHistory=[row,...history(a)];
  // The outer battle transaction persists history together with the other effects.
 }
 // Synchronous transaction around the real battle pipeline; no intermediate durable writes.
 function transaction(adapter){
  let before;
  try{before=adapter.snapshot()}catch(error){return {ok:false,error}}
  try{
   adapter.begin();
   const value=adapter.apply();
   if(!adapter.commit())throw Error('Salvataggio finale non riuscito');
   return {ok:true,value};
  }catch(error){
   adapter.rollback(before);
   return {ok:false,error};
  }finally{adapter.end()}
 }
 window.BCBattleTransaction=transaction;
 const previous=window.endBattle;
 let closing=false,onlineCandidate=null;
 window.BCCommitOnlineBattle=function(candidate){
  if(closing||window.__tutOpen||!candidate?.adv?.historyId?.startsWith('online-'))return false;
  onlineCandidate=candidate;
  try{return window.endBattle()}finally{onlineCandidate=null}
 };
 window.endBattle=function(){
  if(window.__tutOpen&&(!window.__tutFull||!window.BCTutorialSandbox?.active))return previous.apply(this,arguments);
  if(closing)return;
  const original=S,a=onlineCandidate||S;
  if(!a.adv&&!a.tm?.run&&tmNow()<=0)return toast('Nessuna battaglia in corso.');
  if(a.adv?.historyId&&history(a).some(x=>x.id===a.adv.historyId))return toast('Battaglia già registrata.');
  closing=true;
  try{
   // Individual/full tutorials retain their validated in-memory progression.
   if(window.__tutOpen){
    const b=snapshot(a);
    if(a.adv)a.adv.historyId=b.id;
    const result=previous.apply(this,arguments);
    if(S===a)complete(a,b);
    render();return result;
   }
   const originalRender=window.render,originalToast=window.toast,context=this,args=arguments;
   const tx={deferSave:true,notices:new Set()},messages=[];
   const result=transaction({
    snapshot:()=>JSON.parse(JSON.stringify(original)),
    begin:()=>{window.BCBattleTransactionActive=tx;window.render=()=>{};window.toast=m=>messages.push(m)},
    apply:()=>{
     if(onlineCandidate)army().data=S=a;
     const b=snapshot(a);
     if(a.adv)a.adv.historyId=b.id;
     const value=previous.apply(context,args);
     if(S!==a||a.adv||a.tm?.run||tmNow()>0)throw Error('Conclusione della battaglia incompleta');
     complete(a,b);return value;
    },
    commit:()=>{tx.deferSave=false;return save()},
    rollback:before=>{army().data=S=before},
    end:()=>{window.render=originalRender;window.toast=originalToast;delete window.BCBattleTransactionActive}
   });
   // Refresh UI without an additional storage write, even on failure.
   window.BCBattleTransactionActive={deferSave:true};
   try{render()}finally{delete window.BCBattleTransactionActive}
   if(!result.ok){
    console.error('[BATTLE-TRANSACTION]',result.error);
    infoBox(['Battaglia non salvata','La battaglia è stata ripristinata. Esperienza, influenza, ferite e storico non sono stati applicati. Verifica lo spazio disponibile e riprova.']);
    return false;
   }
   messages.forEach(m=>toast(m));
   if(tx.notices.size)BCAdvancement.showLevelUpNotice([...tx.notices]);
   return onlineCandidate?true:result.value;
  }finally{closing=false}
 };
 function date(v){const d=new Date(v);return Number.isFinite(d.getTime())?d.toLocaleDateString('it-IT'):'—'}
 function html(a){
  const rows=history(a),wins=rows.filter(v=>v.result==='w').length,draws=rows.filter(v=>v.result==='d').length,losses=rows.filter(v=>v.result==='l').length;
  const stats=[['Battaglie',rows.length],['Vittorie',wins],['Pareggi',draws],['Sconfitte',losses]];
  const state=view(a),filtered=state.filter==='all'?rows:rows.filter(v=>v.result===state.filter),p=page(filtered,state.battle);state.battle=p.index;
  return '<section class="card"><h3>Storico della campagna</h3><div class="bc-history-stats">'+stats.map(([l,v])=>'<div><small>'+l+'</small><b>'+v+'</b></div>').join('')+'</div><p>Vittorie: '+(rows.length?(100*wins/rows.length).toFixed(1):'0')+'%</p><p class="mu">Influenza ottenuta: '+rows.reduce((s,v)=>s+num(v.influence),0)+' · XP ottenuti: '+rows.reduce((s,v)=>s+num(v.xp),0)+'</p><button class="btn pri" data-history-export="1">Esporta diario</button></section>'+ratingChart(a,rows)+eventHTML(a)+
  '<section id="bcHistoryBattles"><div class="card bc-history-toolbar"><h3>Battaglie</h3><label for="bcHistoryFilter">Esito</label><select id="bcHistoryFilter">'+[['all','Tutte'],['w','Vittorie'],['d','Pareggi'],['l','Sconfitte']].map(([k,l])=>'<option value="'+k+'" '+(state.filter===k?'selected':'')+'>'+l+'</option>').join('')+'</select><small>'+filtered.length+' / '+rows.length+' battaglie</small></div><div class="bc-history-battle-grid">'+
  (p.rows.length?p.rows.map((v,i)=>{
   const score=Array.isArray(v.score)?v.score:[0,0],units=Array.isArray(v.units)?v.units.filter(u=>u&&typeof u==='object'):[],mvp=units.filter(u=>u.mvp).map(u=>u.name),out=units.filter(u=>u.out).map(u=>u.name);
   const result=v.customScenario?BCCustomScenarios.resolveInfluence(v.customScenario.definition.influence,score[0],score[1]).label:v.result==='w'?'Vittoria':v.result==='d'?'Pareggio':'Sconfitta';
   return '<section class="card bc-history-entry"><div class="bc-history-head"><div><small>'+esc(date(v.date))+'</small><h3>'+esc(v.scenario)+'</h3></div><b class="bc-history-result '+(v.result==='w'?'win':v.result==='l'?'loss':'draw')+'">'+result+'</b></div><div class="bc-history-score">'+num(score[0])+' – '+num(score[1])+'</div><p>Rating: '+num(v.rating)+' / '+(v.opponentRating==null?'—':num(v.opponentRating))+' · Durata: '+fmt(Math.max(0,num(v.duration)))+'</p><p>Influenza: +'+num(v.influence)+' · XP: +'+num(v.xp)+'</p><p>MVP: '+esc(mvp.join(', ')||'—')+'</p><details><summary>Dettagli della battaglia</summary>'+(v.customScenario?'<p>Scenario personalizzato · '+(v.customScenario.role==='attacker'?'Attaccante':'Difensore')+'</p><p>Influenza base scenario: +'+BCCustomScenarios.resolveInfluence(v.customScenario.definition.influence,score[0],score[1]).influence+'</p><p>'+esc(v.customScenario.definition.description)+'</p>':'')+'<p>Fuori combattimento: '+esc(out.join(', ')||'Nessuno')+'</p>'+units.map(u=>'<div class="ro"><span style="flex:1">'+esc(u.name)+' <small>'+esc(u.model)+'</small></span><b>+'+num(u.xp)+' XP'+(u.advances?' · '+num(u.advances)+' avanz.':'')+'</b></div>').join('')+'</details></section>';
  }).join(''):'<section class="card"><p class="mu">'+(rows.length?'Nessuna battaglia per questo filtro.':'Nessuna battaglia registrata. Le prossime partite concluse verranno salvate automaticamente.')+'</p></section>')+'</div>'+pager(p,'battle')+'</section>';
 }
 window.BCHistory=Object.freeze({html,history,record,events,page,sampleRating,eventHTML});
})();
