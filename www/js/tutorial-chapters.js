/* Chapter catalogue. Individual lessons become available as they are migrated. */
(function(){
 const chapters=[
 ['company','Crea la tua compagnia','Creazione, panoramica, rating e gerarchia'],
 ['characters','Gestisci i personaggi','Eroi, truppe, equipaggiamento e caratteristiche'],
 ['battle','La tua prima battaglia','Scenari, vantaggi, cronometro e punti vittoria'],
 ['aftermath','Il dopobattaglia','Ferite, cure, ricompense e influenza'],
 ['advancement','Esperienza e avanzamenti','Dadi virtuali, promozioni e Path'],
 ['recruitment','Recluta nuovi guerrieri','Reinforcement Chart, Special Chart e limiti'],
 ['campaign','La tua campagna','Storico, statistiche, salvataggi e backup']
 ].map(([id,title,description],i)=>Object.freeze({id,title,description,number:i+1,version:({company:6,characters:4,battle:2,aftermath:4,recruitment:3})[id]||1,ready:i<7}));
 const modal=(title,body)=>({mode:'modal',title,body});
 const spot=(title,body,sel,tab)=>({mode:'spot',advance:'next',title,body,sel,autoTab:tab,scroll:'center',gap:12});
 const dialogControls={faction:'.bcui-dialog button,.mdl [data-q]',command:'#bcCommandModal select,#bcCommandModal [data-command-action]',battleStart:'#advMdl #advOpp,#advMdl [data-a="ok"],#advMdl [data-a="no"],#advMdl [data-a="o:rr"],#advMdl #bcScenarioSelect,#advMdl #bcScenarioTable,#advMdl #bcScenarioRoll,#advMdl [data-a="dice"],#advMdl .bc-dice-trigger,#bcDiceModal [data-dice]'};
 dialogControls.battleEnd='.mdl [data-m="ok"],.mdl [data-m="no"]';
 const task=(title,body,sel,check,tab)=>({...spot(title,body,sel,tab),advance:'action',task:check,dialogAllow:dialogControls[check]||null});
 const lessons={
 company:[
 modal('Crea la tua compagnia','Questa è una nuova armata dimostrativa. Puoi scegliere liberamente una fazione: i tuoi dati reali non cambieranno.'),
 task('Scegli una compagnia','Seleziona una fazione dal menu e conferma la composizione iniziale.','.bcui-btn','faction'),
 spot('Rating totale','Il rating misura il valore della compagnia. Cambia quando recluti, acquisti equipaggiamento o migliori i personaggi.','.tile.big','panoramica'),
 task('Fondazione della compagnia','Tocca Scegli Leader e Sergenti iniziali. Scegli tre personaggi diversi e i loro Path, poi conferma. Se la fazione ha requisiti particolari, rispettali.','[data-command-open="found"]','command','panoramica'),
 spot('Compagnia fondata!','Il Leader e i due Sergenti guidano la compagnia. La panoramica mostra i loro nomi; una perdita definitiva può richiedere una successione.','.bc-overview-actions .bc-summary-tile .bc-rank-names','panoramica'),
 spot('Influenza','L’influenza è un saldo di sola lettura: l’app applica automaticamente ricompense e spese. Si usa per reclutare, acquistare equipaggiamento e curare i feriti.','.bc-balance-infl','panoramica'),
 spot('Oro','Anche l’oro è un saldo protetto, disponibile per gli acquisti previsti. Entrambi i saldi sono nella riga superiore accanto al rating.','.bc-balance-oro','panoramica'),
 spot('Wanderers','Puoi acquistare un Wanderer permanente per 9 influenza (70 oro se disponibile). Vale 70 punti di rating e non guadagna XP. Il vantaggio da rating è invece temporaneo. Puoi averne uno solo.','.bc-overview-wanderers','panoramica'),
 {mode:'spot',advance:'next',title:'Limiti della compagnia',body:'Controlla i posti occupati, le armi da tiro, la cavalleria e le eventuali eccezioni della fazione.',titles:['LIMITI DELLA COMPAGNIA'],sel:'.card',match:'contains',first:true,scroll:'center',gap:12,autoTab:'panoramica'},
 modal('Battle company già avviata','Se hai già una campagna fuori dall’app, scegli Battle company già avviata nello schieramento Bene o Male, poi seleziona la compagnia di riferimento. Nelle schede puoi aggiungere personaggi, equipaggiamenti e miglioramenti gratis, promuovere truppe senza dadi, impostare il valore di lancio degli incantesimi e inserire l’esperienza già maturata. Le battaglie restano bloccate. Quando sei pronto premi Conferma armata: da quel momento valgono le normali regole. Questa è una spiegazione, non modifica la compagnia dimostrativa.'),
 modal('Capitolo completato','Hai creato e organizzato la tua prima compagnia. Puoi ripetere questo capitolo quando vuoi.')
 ],
 characters:[
 modal('Gestisci i personaggi','Partiamo da una compagnia dimostrativa di Minas Tirith con tre eroi e tre truppe già pronti.'),
 {mode:'spot',advance:'next',title:'Profilo della truppa',body:'Il profilo base e le caratteristiche sono gestiti da reclutamento e promozioni. Puoi personalizzare liberamente nome e foto.',titles:['PROFILO BASE'],sel:'.card',match:'contains',first:true,autoTab:'truppe',half:'top',scroll:'center',gap:12},
 task('Personalizza una truppa','Cambia il nome della prima truppa dimostrativa: scegli un nome a piacere.','[data-p="t.0.name"]','rename','truppe'),
 {mode:'spot',advance:'next',title:'Wargear ed equipaggiamento',body:'Il wargear di base è di sola lettura e dipende dal modello. Puoi acquistare wargear aggiuntivo ed equipaggiamento compatibile pagando il costo previsto.',titles:['PROFILO BASE'],sel:'.card',match:'contains',first:true,autoTab:'truppe',half:'bottom',scroll:'center',gap:12},
 {mode:'spot',advance:'next',title:'Eroi e modificatori',body:'I modificatori delle caratteristiche, le regole speciali e le azioni eroiche sono di sola lettura: vengono aggiornati dai risultati degli avanzamenti. La modifica libera è disponibile soltanto nella ricostruzione di una Battle company già avviata, prima della conferma.',find:'modifiers',autoTab:'eroi',scroll:'center',gap:12},
 {mode:'spot',advance:'next',title:'Might, Will e Fate',body:'I valori permanenti di Might, Will e Fate sono consultabili qui e cambiano solo con avanzamenti o altri esiti previsti dalle regole. Durante la battaglia si utilizzano i contatori temporanei. Gli XP si assegnano automaticamente a fine battaglia.',find:'mwf',autoTab:'eroi',scroll:'center',gap:12},
 modal('Salta la prossima partita','Quando ferite o cure impongono al personaggio di saltare la prossima partita, compare un avviso rosso a tutta larghezza sulla sua scheda. Se il personaggio è disponibile, non compare alcun avviso. Lo vedrai nel capitolo dedicato al dopobattaglia.'),
 modal('Capitolo completato','Ora sai leggere e personalizzare le schede di eroi e truppe. Gli avanzamenti e il reclutamento saranno trattati nei capitoli dedicati.')
 ],
 battle:[
 modal('La tua prima battaglia','La compagnia dimostrativa è pronta. Imparerai a impostare il rating avversario, scegliere lo scenario e registrare gli eventi della partita.'),
 spot('Cronometro e conto alla rovescia','Puoi misurare il tempo trascorso oppure impostare una durata. Il cronometro parte dopo la scelta dello scenario.','.tm','battaglia'),
 task('Avvia la battaglia','Premi Inizio battaglia per preparare la partita.','#endb','battleStart','battaglia'),
 {...task('Rating avversario','Inserisci un rating avversario superiore di almeno 30 punti al tuo e premi Conferma.','#advOpp','battleRating'),dialogStep:true,dialogAllow:'#advOpp,#advMdl [data-a="ok"]'},
 {...task('Vantaggio da rating','La compagnia con rating inferiore può ottenere un vantaggio. In questa esercitazione scegli Reroll, che concede due rilanci.','#advMdl [data-a="o:rr"]','battleAdvantage'),dialogStep:true,dialogAllow:'#advMdl [data-a="o:rr"]'},
 {...modal('I tuoi scenari personalizzati','Nelle partite normali seleziona Scenario personalizzato e premi Personalizza scenario. Da I miei scenari puoi creare, modificare, duplicare, eliminare, importare o esportare scenari JSON. L’archivio è condiviso fra le tue armate, ma resta locale al dispositivo.'),dialogExplanation:true},
 {...modal('Configura uno scenario','Nell’editor definisci nome, descrizione, fine partita, regole speciali e criteri PV fissi, progressivi, cumulativi o per turno. Assegna i criteri a entrambi i giocatori oppure a un ruolo. Verifica la simulazione e salva.'),dialogExplanation:true},
 {...modal('Influenza e storico','Personalizza le ricompense in influenza con tre o cinque esiti. Gli esiti maggiori richiedono più del doppio dei PV avversari. Premi Gioca e scegli Attaccante o Difensore. Lo storico conserva una copia dello scenario. Questa spiegazione non modifica il tuo archivio reale.'),dialogExplanation:true},
 {...task('Come scegliere lo scenario','Puoi selezionarlo dal menu, inserire due D6 reali (tabella e scenario), oppure usare i dadi virtuali. Per questa prova premi Dadi virtuali.','#advMdl .bc-dice-trigger','battleDice'),dialogStep:true,dialogAllow:'#advMdl .bc-dice-trigger,#bcDiceModal [data-dice]'},
 {...task('Conferma lo scenario','I due dadi hanno determinato lo scenario. Consulta il risultato e premi Inizia battaglia.','#advMdl [data-a="ok"]','battleConfirm'),dialogStep:true,dialogAllow:'#advMdl [data-a="ok"]'},
 spot('Scenario e obiettivi','La scheda scenario contiene obiettivi, criteri dei punti vittoria, eventuali ricompense e avanzamenti bonus. Gli scenari ufficiali sono già configurati; gli scenari personalizzati si gestiscono separatamente.','.bc-scenario-guide','battaglia'),
 task('Vista compatta','Premi Vista compatta per visualizzare più guerrieri contemporaneamente.','[data-vw="1"]','compact','battaglia'),
 task('Vista completa','Torna alla vista completa per consultare tutte le caratteristiche.','[data-vw="0"]','expanded','battaglia'),
 {...task('Spendi un punto Might','Premi il meno del contatore Might del primo eroe. Questo modifica il valore temporaneo, non quello permanente.','[data-bt="h.0.0.-1"]','might','battaglia'),highlightParent:'.ctr,.cc'},
 task('Registra esperienza aggiuntiva','Apri la sezione Esperienza aggiuntiva del primo eroe.','details[data-k="bx.h.0"] summary','xpOpen','battaglia'),
 task('Scegli il MVP','Spunta MVP per il primo eroe. Il giocatore deve indicare un MVP prima di concludere la partita.','label:has(input[data-bx="h.0.3"]),input[data-bx="h.0.3"]','mvp','battaglia'),
 task('Apri il calcolo dei PV','Apri Obiettivi, regole e punti vittoria.','details.bc-scenario-guide summary','scoreOpen','battaglia'),
 task('Calcola i punti vittoria','Seleziona un punteggio positivo per un criterio raggiunto.','[data-scenario-point]','scoreSelect','battaglia'),
 task('Conferma i punti vittoria','Premi Usa questi punteggi per trasferire il risultato al punteggio di partita.','[data-scenario-score-apply]','scoreApply','battaglia'),
 spot('Punteggio manuale','Puoi anche inserire direttamente i punti vittoria tuoi e dell’avversario. L’app calcola l’esito e l’influenza di base.','.scbox','battaglia'),
 task('Concludi la battaglia','Premi Concludi battaglia e conferma il risultato. L’app assegna l’esperienza e prepara il dopobattaglia.','#endb','battleEnd','battaglia'),
 modal('Capitolo completato','Hai avviato e concluso una battaglia dimostrativa. Ferite, ricompense e avanzamenti saranno approfonditi nei capitoli successivi.')
 ],
 aftermath:[
 modal('Il dopobattaglia','Due personaggi della compagnia dimostrativa sono usciti dal combattimento. Risolveremo le ferite prima di iniziare una nuova partita. Nessun dato reale verrà modificato.'),
 task('Ferite della truppa','Premi la croce rossa sulla prima truppa. Il risultato della tabella delle ferite si ottiene con due D6.','[data-injx="t.0"]','troopInjury','truppe'),
 {...task('Tiro delle ferite','Per questa prova inserisci 5 e conferma: la truppa dovrà saltare la prossima battaglia.','#injIn','troopInjuryRoll'),dialogStep:true,dialogAllow:'#injIn,#injMdl [data-a="ok"]'},
 {...task('Esito della ferita','Leggi il risultato e premi OK. Sulla scheda della truppa comparirà automaticamente l’avviso rosso Salta la prossima partita.','#injMdl [data-a="ok"]','troopInjuryNotice'),dialogStep:true,dialogAllow:'#injMdl [data-a="ok"]'},
 task('Cura la truppa','Puoi spendere un punto influenza per rimuovere questa ferita. Premi Cura ferita.','[data-injcare="t.0"]','troopCare','truppe'),
 {...task('Conferma la cura','Premi Cura · 1 influenza. La truppa potrà partecipare alla prossima partita.','#injMdl [data-a="heal"]','troopCareApply'),dialogStep:true,dialogAllow:'#injMdl [data-a="heal"]'},
 {...task('Cura completata','Il punto influenza è stato scalato dal saldo dimostrativo. Premi OK.','#injMdl [data-a="ok"]','troopCareNotice'),dialogStep:true,dialogAllow:'#injMdl [data-a="ok"]'},
 task('Ferite degli eroi','Premi la croce rossa sul secondo eroe. Gli esiti possono modificare caratteristiche, equipaggiamento e disponibilità del personaggio.','[data-injx="h.1"]','heroInjury','eroi'),
 {...task('Tiro delle ferite eroe','Per questa prova inserisci 4 e conferma: otterrai una ferita alla gamba.','#injIn','heroInjuryRoll'),dialogStep:true,dialogAllow:'#injIn,#injMdl [data-a="ok"]'},
 {...task('Ferita permanente','La ferita alla gamba riduce il Movimento di 1. Premi OK.','#injMdl [data-a="ok"]','heroInjuryNotice'),dialogStep:true,dialogAllow:'#injMdl [data-a="ok"]'},
 spot('Trattamento degli eroi','Puoi tentare una cura spendendo influenza oppure inviare l’eroe dai guaritori, facendogli saltare una partita.','[data-injcare="h.1"]','eroi'),
 spot('Influenza disponibile','L’influenza guadagnata in battaglia può essere spesa per cure, reclute ed equipaggiamenti.','.bc-balance-infl','panoramica'),
 modal('Ricompense dello scenario','Alcuni scenari ufficiali conferiscono ricompense specifiche, ad esempio equipaggiamento gratuito o un modificatore al reclutamento. Verifica le ricompense disponibili nella tua compagnia.'),
 modal('Capitolo completato','Hai risolto le ferite della truppa e dell’eroe e curato la truppa. Nel prossimo capitolo vedremo esperienza, avanzamenti e promozioni.')
 ],
 advancement:[
 modal('Esperienza e avanzamenti','Ogni 5 XP maturi un avanzamento. Lo scudo lampeggiante indica che devi risolverlo prima della prossima battaglia. Questa compagnia dimostrativa ha due avanzamenti pendenti.'),
 task('Avanzamento della truppa','Tocca lo scudo lampeggiante della prima truppa.','[data-lv="t.0"]','advTroopOpen','truppe'),
 {...task('Tiro della truppa','Con un D6 puoi ottenere nessun cambiamento, una promozione di profilo o la possibilità di diventare eroe. Per questa prova scegli 6 e conferma.','#bcTroopRoll','advTroopRoll'),dialogStep:true,dialogAllow:'#bcTroopRoll,#bcTroopModal [data-troop-advance="roll"]'},
 {...task('Promuovi a eroe','Il risultato 6 permette di scegliere la promozione a eroe. Premi Promuovi a eroe.','#bcTroopModal [data-troop-advance="hero"]','advPromote'),dialogStep:true,dialogAllow:'#bcTroopModal [data-troop-advance="hero"]'},
 {...task('Scegli il Path','Scegli un Path a piacere e conferma la promozione. Il nuovo eroe riceve 1 Might, 1 Will e 1 Fate.','#bcHeroPath','advPath'),dialogStep:true,dialogAllow:'#bcHeroPath,#bcPathModal [data-path-action="confirm"]'},
 modal('Un nuovo eroe','La truppa è stata trasferita nella sezione eroi con il suo profilo e il Path scelto. Gli avanzamenti vengono consumati solo quando risolti.'),
 task('Avanzamento di un eroe','Apri lo scudo lampeggiante del primo eroe, Aldor. Il suo Path è Combat.','[data-lv="h.0"]','advHeroOpen','eroi'),
 {...task('Due risultati da 2D6','Per ogni avanzamento di un eroe inserisci due risultati da 2D6. Per questa prova scegli 6 e 9, poi premi Conferma risultati.','#bcHeroRoll0','advHeroRoll'),dialogStep:true,dialogAllow:'#bcHeroRoll0,#bcHeroRoll1,#bcHeroAdvanceModal [data-hero-advance="confirm-rolls"]'},
 {...task('Scegli un miglioramento','I risultati disponibili dipendono dal Path e dai limiti delle caratteristiche. Scegli un miglioramento da uno dei due risultati e premi Applica risultato.','#bcHeroAdvanceModal .bc-hero-options','advHeroApply'),dialogStep:true,dialogAllow:'#bcHeroAdvanceModal .bc-hero-option,#bcHeroAdvanceModal [data-hero-advance^="apply:"]'},
 spot('Caratteristiche aggiornate','Il miglioramento è stato applicato automaticamente. Il rating e lo scudo del personaggio si aggiornano.','[data-lv="h.0"]','eroi'),
 modal('Dadi virtuali e limiti','Nelle partite normali puoi usare i dadi virtuali al posto di quelli reali. Se un risultato è esaurito, il motore richiede un nuovo tiro. Alcuni esiti consentono di conservare anche il secondo risultato.'),
 modal('Capitolo completato','Hai promosso una truppa a eroe, scelto un Path e risolto un avanzamento eroe. La compagnia reale non è stata modificata.')
 ],
 recruitment:[
 modal('Recluta nuovi guerrieri','La compagnia dimostrativa ha sei personaggi e 15 punti influenza. Prima di reclutare occorre risolvere ferite, avanzamenti e successione.'),
 task('Apri il reclutamento','Nella Panoramica trovi i posti occupati, il costo base e il pulsante Recluta rinforzi. Premi il pulsante.','[data-bc-recruit="1"]','recOpen','panoramica'),
 {...task('Reinforcement Chart','La tabella indica i rinforzi associati a ciascun risultato. Per questa prova inserisci 4 nel D6 e conferma.','#bcRecruitRoll','recRoll'),dialogStep:true,dialogAllow:'#bcRecruitRoll,#bcRecruitModal [data-a="ok"]'},
 {...task('Modifica il risultato','Puoi aumentare il tiro fino a tre punti spendendo influenza. Seleziona la riga 6: vedrai +2 influenza e il costo totale di 5.','#bcRecruitModal [data-a="result-6"]','recBoost'),dialogStep:true,dialogAllow:'#bcRecruitModal [data-a="result-6"]'},
 {...task('Accedi alla Special Chart','Conferma il risultato 6. La spesa base e i due punti aggiuntivi verranno scalati una sola volta.','#bcRecruitModal [data-a="ok"]','recSpecial'),dialogStep:true,dialogAllow:'#bcRecruitModal [data-a="ok"]'},
 {...task('Tiro sulla tabella speciale','La Special Chart contiene rinforzi diversi dalla tabella normale. Per questa prova inserisci 3 e conferma.','#bcRecruitRoll','recSpecialRoll'),dialogStep:true,dialogAllow:'#bcRecruitRoll,#bcRecruitModal [data-a="ok"]'},
 {...task('Scegli il rinforzo','Seleziona Knight of Minas Tirith tra le opzioni del risultato 3.','#bcRecruitModal [data-a="pick-0-0"]','recPick'),dialogStep:true,dialogAllow:'#bcRecruitModal [data-a="pick-0-0"]'},
 {...task('Conferma il reclutamento','Premi Conferma risultato. Il nuovo guerriero viene aggiunto con il suo equipaggiamento base; i limiti della compagnia vengono verificati.','#bcRecruitModal [data-a="ok"]','recApply'),dialogStep:true,dialogAllow:'#bcRecruitModal [data-a="ok"]'},
 {...task('Rinforzi reclutati','Premi OK per chiudere la conferma.','.mdl [data-m="ok"]','recNotice'),dialogStep:true,dialogAllow:'.mdl [data-m="ok"]'},
 spot('Posti occupati','La compagnia ora ha sette personaggi. Il reclutamento verifica i posti disponibili e le restrizioni della fazione.','.bc-overview-actions .bc-summary-tile:has([data-bc-recruit="1"])','panoramica'),
 spot('Influenza residua','Sono stati spesi cinque punti influenza: tre per il tiro base e due per aumentarlo. Rimangono dieci punti.','.bc-balance-infl','panoramica'),
 modal('Altre possibilità','Nelle partite normali puoi scegliere i dadi virtuali, acquistare unità speciali quando disponibili e riprendere un reclutamento in sospeso. Un tiro naturale di 1 può impedire altri tentativi fino alla prossima battaglia.'),
 modal('Capitolo completato','Hai utilizzato la Reinforcement Chart, modificato il tiro, consultato la Special Chart e reclutato un nuovo guerriero. La compagnia reale non è stata modificata.')
 ],
 campaign:[
 modal('La tua campagna','Questa compagnia dimostrativa contiene 14 battaglie e due eventi. Imparerai a consultare lo storico senza modificare i tuoi dati reali.'),
 task('Apri lo Storico','Premi Storico nella barra di navigazione.','[data-tab="hist"]','histOpen','panoramica'),
 spot('Statistiche della campagna','Qui trovi il numero di battaglie, vittorie, pareggi, sconfitte, influenza ed esperienza ottenute.','.bc-history-stats','storico'),
 spot('Andamento del rating','Il grafico mostra il rating registrato prima di ogni battaglia e il valore attuale.','.bc-history-chart','storico'),
 spot('Eventi della compagnia','Qui vengono registrati reclutamenti, promozioni e altri eventi della campagna.','#bcHistoryEvents','storico'),
 task('Esplora una battaglia','Apri Dettagli della battaglia nella prima scheda per consultare i personaggi e l’esperienza ottenuta.','.bc-history-entry:first-child details summary','histDetails','storico'),
 task('Scorri le battaglie','Lo storico è suddiviso in pagine. Premi Succ. per vedere le battaglie precedenti.','#bcHistoryBattles [data-history-page="battle:1"]','histNext','storico'),
 task('Filtra i risultati','Seleziona Vittorie nel menu Esito per visualizzare soltanto le battaglie vinte. Se non hai ancora vinto una battaglia, la lista sarà vuota.','#bcHistoryFilter','histFilter','storico'),
 spot('Esporta il diario','Il pulsante Esporta diario JSON salva una copia dello storico e degli eventi. Non equivale a un backup completo dell’armata. Durante questa prova non verrà creato alcun file.','[data-history-export]','storico'),
 modal('Salvataggi e backup','Le modifiche alla compagnia vengono salvate localmente. Usa l’esportazione JSON dell’armata per conservarne un backup e l’importazione per recuperarlo. Il diario della campagna è invece destinato alla consultazione e alla condivisione.'),
 modal('Scenari personalizzati','L’archivio degli scenari personalizzati è separato dalle armate: esportalo dal menu I miei scenari per conservarne una copia. Le battaglie registrate mantengono la definizione dello scenario utilizzato.'),
 modal('Capitolo completato','Hai consultato statistiche, rating, eventi, dettagli e filtri dello storico. Ora conosci anche la differenza tra diario, backup dell’armata e archivio degli scenari. Nessun dato reale è stato modificato.')
 ]
 };
 // Full course reuses the same lessons with explicit continuity adjustments.
 function fullLesson(id){
  const steps=lessons[id].map(s=>({...s}));
  const edit=(title,body)=>{const s=steps.find(x=>x.title===title);if(s)s.body=body};
  if(id==='company'){
   edit('Crea la tua compagnia','In questo percorso utilizzerai Minas Tirith. La stessa compagnia dimostrativa ti accompagnerà fino allo storico. I dati reali resteranno inalterati.');
   edit('Scegli una compagnia','Seleziona Minas Tirith e conferma la composizione iniziale.');
   edit('Fondazione della compagnia','Scegli tre personaggi diversi e il Path of Combat per ciascuno, poi conferma. In questo modo le esercitazioni successive useranno la stessa tabella.');
  }
  if(id==='characters')edit('Gestisci i personaggi','Continuiamo con la compagnia che hai appena fondato. Il nome che assegnerai alla truppa rimarrà nelle esercitazioni successive.');
  if(id==='battle'){
   const i=steps.findIndex(s=>s.task==='battleEnd');
   steps.splice(i,0,
    task('Truppa fuori combattimento','Per simulare una perdita, riduci a zero le Ferite della prima truppa.','[data-bt="t.0.3.-1"]','fullTroopOut','battaglia'),
    task('Eroe fuori combattimento','Riduci a zero le Ferite del secondo eroe. Dopo la battaglia risolveremo entrambe le ferite.','[data-bt="h.1.3.-1"]','fullHeroOut','battaglia'));
  }
  if(id==='advancement'){
   edit('Esperienza e avanzamenti','Per esercitarti, il tutorial aggiunge ai due personaggi dimostrativi l’esperienza necessaria al prossimo avanzamento, senza azzerare quella guadagnata nella battaglia.');
   edit('Avanzamento di un eroe','Apri lo scudo lampeggiante del primo eroe. Il suo Path è Combat.');
  }
  if(id==='recruitment'){
   edit('Recluta nuovi guerrieri','Continuiamo con la stessa compagnia. Se necessario, il tutorial aggiunge una dotazione dimostrativa di influenza sufficiente per esercitarti.');
   edit('Influenza residua','Sono stati spesi cinque punti influenza: tre per il tiro base e due per aumentarlo. Controlla il saldo rimasto.');
  }
  if(id==='campaign'){
   edit('La tua campagna','Ora consulterai lo storico della battaglia che hai appena giocato e gli eventi prodotti dalla tua compagnia dimostrativa.');
   const i=steps.findIndex(s=>s.task==='histNext');
   steps[i]=modal('Scorri le battaglie','Quando lo storico contiene più di dodici battaglie, i pulsanti Prec. e Succ. permettono di consultare le altre pagine. Nel capitolo individuale puoi provare la paginazione su una campagna più lunga.');
  }
  if(id!=='campaign')steps.at(-1).body+=' Premi Avanti per continuare con la stessa compagnia.';
  else{steps.at(-1).title='Tutorial completo!';steps.at(-1).body='Hai completato tutti e sette i capitoli con la stessa compagnia dimostrativa. Tornerai ora alla tua armata reale, rimasta inalterata.';}
  return steps;
 }
 window.BCTutorialFullLesson=fullLesson;
 window.BCTutorialLessons=Object.freeze(lessons);
 window.BCTutorialChapters=Object.freeze(chapters);
})();
