/* Tutorial catalogue and dialogue revision, 16 December 2026.
 * Each dialogueId traces the editorial source; guided tasks keep their selectors.
 * Read-only parts of split action dialogues never unlock the action early. */
(function(){
 const chapterImages=[
  'navigation/panoramica-generale.webp','navigation/gestione-bc.webp','navigation/battaglia.webp',
  'campaign/offline.jpg','campaign/ranking.jpg','campaign/company.jpg','navigation/storico.webp',
  'campaign/battles.jpg','campaign/notifications.jpg','campaign/join.jpg','campaign/manage.jpg'
 ];
 const chapters=[
  {
    "id": "company",
    "title": "Crea la tua compagnia",
    "description": "Creazione, nome armata, rating e gerarchia",
    "number": 1,
    "version": 8,
    "ready": true
  },
  {
    "id": "characters",
    "title": "Gestisci i personaggi",
    "description": "Eroi, truppe, equipaggiamento e caratteristiche",
    "number": 2,
    "version": 5,
    "ready": true
  },
  {
    "id": "battle",
    "title": "La tua prima battaglia",
    "description": "Scenari, vantaggi, cronometro e punti vittoria",
    "number": 3,
    "version": 3,
    "ready": true
  },
  {
    "id": "aftermath",
    "title": "Il dopobattaglia",
    "description": "Ferite, cure, ricompense e influenza",
    "number": 4,
    "version": 5,
    "ready": true
  },
  {
    "id": "advancement",
    "title": "Esperienza e avanzamenti",
    "description": "Dadi virtuali, promozioni e Path",
    "number": 5,
    "version": 3,
    "ready": true
  },
  {
    "id": "recruitment",
    "title": "Recluta nuovi guerrieri",
    "description": "Reinforcement Chart, Special Chart e limiti",
    "number": 6,
    "version": 4,
    "ready": true
  },
  {
    "id": "campaign",
    "title": "La tua campagna",
    "description": "Storico, statistiche, salvataggi e backup",
    "number": 7,
    "version": 2,
    "ready": true
  },
  {
    "id": "online",
    "title": "Battaglia online",
    "description": "Inviti, identità, partita condivisa e recupero",
    "number": 8,
    "version": 2,
    "ready": true
  },
  {
    "id": "account",
    "title": "Account e salvataggi online",
    "description": "Profilo, backup, sincronizzazione e sicurezza",
    "number": 9,
    "version": 1,
    "ready": true
  }
  ,{"id":"campaign-player","title":"Campagne online — Giocatore","description":"Iscrizione, compagnia, incontri e percorso narrativo","number":10,"version":1,"ready":false},
  {"id":"campaign-admin","title":"Campagne online — Amministrazione","description":"Creazione, partecipanti, gestione e conclusione","number":11,"version":1,"ready":false}
 ].map(c=>Object.freeze({...c,image:chapterImages[c.number-1]}));
 const lessons={
 company:[
  {"mode":"modal","title":"Crea la tua compagnia","body":"Benvenuto! Qui puoi fondare un'armata di prova e sperimentare senza pensieri.\nScegli pure la fazione che ti incuriosisce di più: i tuoi dati reali resteranno esattamente come sono.","dialogueId":"01.01"},
  {"mode":"spot","advance":"action","title":"Scegli una compagnia","body":"Ogni compagnia parte da una fazione. Apri il menu, scegli quella che vuoi guidare e conferma la composizione iniziale.","sel":".bcui-btn","scroll":"center","gap":12,"task":"faction","dialogAllow":".bcui-dialog button,.mdl [data-q]","dialogueId":"01.02"},
  {"mode":"spot","advance":"action","title":"Dai un nome alla tua armata","body":"Ogni compagnia merita un nome! Tocca il campo Nome armata in alto, scegli un nome a tuo piacere e conferma con Invio o Fine sulla tastiera. Il nome verrà aggiornato automaticamente.","sel":"#aname","autoTab":"panoramica","gap":12,"task":"renameArmy","dialogAllow":null,"dialogueId":"01.NOME"},
  {"mode":"spot","advance":"next","title":"Rating totale","body":"Questo è il rating, cioè il valore complessivo della tua compagnia.\nLo vedrai cambiare ogni volta che recluti qualcuno, acquisti equipaggiamento o migliori i tuoi personaggi.","sel":".tile.big","autoTab":"panoramica","scroll":"center","gap":12,"dialogueId":"01.03"},
  {"mode":"spot","advance":"next","title":"Fondazione della compagnia","body":"Ogni compagnia ha bisogno di qualcuno che la guidi: un Leader e due Sergenti, tre personaggi diversi, ciascuno con il proprio Path.","sel":"[data-command-open=\"found\"]","autoTab":"panoramica","scroll":"center","gap":12,"dialogueId":"01.04.1"},
  {"mode":"spot","advance":"action","title":"Scegli i tuoi comandanti","body":"Tocca Scegli Leader e Sergenti iniziali, assegna i ruoli e i Path, poi conferma. Se la tua fazione ha requisiti particolari, ricordati di rispettarli.","sel":"[data-command-open=\"found\"]","autoTab":"panoramica","scroll":"center","gap":12,"task":"command","dialogAllow":"#bcCommandModal select,#bcCommandModal [data-command-action]","dialogueId":"01.04.2"},
  {"mode":"spot","advance":"next","title":"Compagnia fondata!","body":"Complimenti, la tua compagnia è nata! Nella panoramica trovi i nomi del Leader e dei due Sergenti che la guidano.\nTienili d'occhio: se ne perdi uno in via definitiva, potresti dover nominare un successore.","sel":".bc-overview-actions .bc-summary-tile .bc-rank-names","autoTab":"panoramica","scroll":"center","gap":12,"dialogueId":"01.05"},
  {"mode":"spot","advance":"next","title":"Influenza","body":"L'influenza è la risorsa che ti serve per reclutare, comprare equipaggiamento e curare i feriti.\nNon devi fare conti né modificarla a mano: ricompense e spese vengono applicate automaticamente dall'app.","sel":".bc-balance-infl","autoTab":"panoramica","scroll":"center","gap":12,"dialogueId":"01.06"},
  {"mode":"spot","advance":"next","title":"Oro","body":"Accanto trovi l'oro, da usare per gli acquisti che lo prevedono. Anche questo saldo è protetto e non si può modificare a mano.","sel":".bc-balance-oro","autoTab":"panoramica","scroll":"center","gap":12,"dialogueId":"01.07"},
  {"mode":"spot","advance":"next","title":"Wanderers","body":"Ti serve un aiuto in più? Puoi ingaggiare un Wanderer permanente per 9 influenza. Ogni compagnia può averne al massimo uno.","sel":".bc-overview-wanderers","autoTab":"panoramica","scroll":"center","gap":12,"dialogueId":"01.08.1"},
  {"mode":"spot","advance":"next","title":"Cosa sapere sul Wanderer","body":"Il Wanderer permanente vale 70 punti di rating e non guadagna esperienza. Quello ottenuto come vantaggio da rating (vedi sezione \"battaglia\"), invece, ti accompagna solo temporaneamente.","sel":".bc-overview-wanderers","autoTab":"panoramica","scroll":"center","gap":12,"dialogueId":"01.08.2"},
  {"mode":"spot","advance":"next","title":"Limiti della compagnia","body":"Qui controlli quanto spazio ti resta per nuove reclute: posti occupati, armi da tiro e cavalleria.\nDai un'occhiata anche alle eventuali eccezioni previste per la tua fazione.","titles":["LIMITI DELLA COMPAGNIA"],"sel":".card","match":"contains","first":true,"scroll":"center","gap":12,"autoTab":"panoramica","dialogueId":"01.09"},
  {"mode":"modal","title":"Battle company già avviata","body":"Stai già giocando una campagna fuori dall'app? Non devi ricominciare da zero: nello schieramento Bene o Male scegli Battle company già avviata e seleziona la tua compagnia di riferimento.","dialogueId":"01.10.1"},
  {"mode":"modal","title":"Ricostruisci la tua compagnia","body":"Nelle schede puoi aggiungere gratis personaggi, equipaggiamenti e miglioramenti, promuovere truppe, impostare il valore di lancio degli incantesimi e inserire l'esperienza già maturata. In questa fase le battaglie restano bloccate.","dialogueId":"01.10.2"},
  {"mode":"modal","title":"Conferma l'armata","body":"Quando tutto corrisponde, premi Conferma armata: da quel momento valgono le normali regole. Tranquillo, questa è solo una spiegazione e la compagnia di prova non cambia.","dialogueId":"01.10.3"},
  {"mode":"modal","title":"Capitolo completato","body":"Ottimo lavoro! La tua prima compagnia è creata, organizzata e pronta a partire.\nPuoi ripetere questo capitolo tutte le volte che vuoi dalla voce \"Tutorial\" del menù.","dialogueId":"01.11"}
 ],
 characters:[
  {"mode":"modal","title":"Gestisci i personaggi","body":"Ora conosciamo meglio i tuoi guerrieri. Per farlo useremo una compagnia di prova di Minas Tirith, con tre eroi e tre truppe già pronti.","dialogueId":"02.01"},
  {"mode":"spot","advance":"next","title":"Profilo della truppa","body":"Questa è la scheda di una truppa. Nome e foto puoi personalizzarli come preferisci, per darle un'identità.\nProfilo base e caratteristiche cambiano invece solo con reclutamento e promozioni.","titles":["PROFILO BASE"],"sel":".card","match":"contains","first":true,"autoTab":"truppe","half":"top","scroll":"center","gap":12,"dialogueId":"02.02"},
  {"mode":"spot","advance":"action","title":"Personalizza una truppa","body":"Un guerriero con un nome si ricorda meglio! Cambia il nome della prima truppa scegliendone uno a tuo piacere.","sel":"[data-p=\"t.0.name\"]","autoTab":"truppe","scroll":"center","gap":12,"task":"rename","dialogAllow":null,"dialogueId":"02.03"},
  {"mode":"spot","advance":"next","title":"Wargear ed equipaggiamento","body":"Il wargear di base dipende dal modello e non si può modificare.\nPuoi però potenziare il guerriero, acquistando wargear aggiuntivo ed equipaggiamento compatibile al costo indicato.","titles":["PROFILO BASE"],"sel":".card","match":"contains","first":true,"autoTab":"truppe","half":"bottom","scroll":"center","gap":12,"dialogueId":"02.04"},
  {"mode":"spot","advance":"next","title":"Eroi e modificatori","body":"Negli eroi trovi anche modificatori, regole speciali e azioni eroiche. Si aggiornano da soli in base agli avanzamenti ottenuti.","find":"modifiers","autoTab":"eroi","scroll":"center","gap":12,"dialogueId":"02.05.1"},
  {"mode":"spot","advance":"next","title":"Un'eccezione","body":"La modifica libera è possibile solo mentre ricostruisci una Battle company già avviata, prima di confermare l'armata.","find":"modifiers","autoTab":"eroi","scroll":"center","gap":12,"dialogueId":"02.05.2"},
  {"mode":"spot","advance":"next","title":"Might, Will e Fate","body":"Qui vedi i valori permanenti di Might, Will e Fate: cambiano solo con gli avanzamenti o altri esiti previsti dalle regole.","find":"mwf","autoTab":"eroi","scroll":"center","gap":12,"dialogueId":"02.06.1"},
  {"mode":"spot","advance":"next","title":"In battaglia","body":"Durante la partita userai dei contatori temporanei che non andranno ad alterare i valori di base. Agli XP non devi pensare: vengono assegnati automaticamente a fine battaglia.","find":"mwf","autoTab":"eroi","scroll":"center","gap":12,"dialogueId":"02.06.2"},
  {"mode":"modal","title":"Salta la prossima partita","body":"A volte ferite o cure costringono un personaggio a saltare la prossima partita. In quel caso sulla sua scheda compare un grande avviso rosso.","dialogueId":"02.07"},
  {"mode":"modal","title":"Capitolo completato","body":"Ben fatto! Ora sai leggere e personalizzare le schede di eroi e truppe.\nAvanzamenti e reclutamento ti aspettano nei prossimi capitoli.","dialogueId":"02.08"}
 ],
 battle:[
  {"mode":"modal","title":"La tua prima battaglia","body":"La compagnia è schierata: è ora di combattere!\nImparerai a inserire il rating avversario, scegliere lo scenario e registrare ciò che accade durante la partita.","dialogueId":"03.01"},
  {"mode":"spot","advance":"next","title":"Cronometro e Timer","body":"Vuoi tenere d'occhio il tempo? Puoi misurare quanto dura la partita oppure impostare un conto alla rovescia.\nIl cronometro parte dopo la scelta dello scenario.","sel":".tm","autoTab":"battaglia","scroll":"center","gap":12,"dialogueId":"03.02"},
  {"mode":"spot","advance":"action","title":"Avvia la battaglia","body":"Tutto pronto? Premi Inizio battaglia per preparare la partita.","sel":"#endb","autoTab":"battaglia","scroll":"center","gap":12,"task":"battleStart","dialogAllow":"#advMdl #advOpp,#advMdl [data-a=\"ok\"],#advMdl [data-a=\"no\"],#advMdl [data-a=\"o:rr\"],#advMdl #bcScenarioSelect,#advMdl #bcScenarioTable,#advMdl #bcScenarioRoll,#advMdl [data-a=\"dice\"],#advMdl .bc-dice-trigger,#bcDiceModal [data-dice]","dialogueId":"03.03"},
  {"mode":"spot","advance":"action","title":"Rating avversario","body":"Ora indica quanto è forte il tuo avversario. Per questo tutorial inserisci un rating che superi il tuo di almeno 30 punti e premi Conferma.","sel":"#advOpp","scroll":"center","gap":12,"task":"battleRating","dialogAllow":"#advOpp,#advMdl [data-a=\"ok\"]","dialogStep":true,"dialogueId":"03.04"},
  {"mode":"spot","advance":"action","title":"Vantaggio da rating","body":"Quando una compagnia ha un rating inferiore, può ricevere un aiuto per riequilibrare lo scontro.\nPer questa prova scegli Reroll.","sel":"#advMdl [data-a=\"o:rr\"]","scroll":"center","gap":12,"task":"battleAdvantage","dialogAllow":"#advMdl [data-a=\"o:rr\"]","dialogStep":true,"dialogueId":"03.05"},
  {"mode":"modal","title":"I tuoi scenari personalizzati","body":"Nelle partite normali puoi anche giocare scenari inventati da te: scegli Scenario personalizzato e premi Personalizza scenario.","dialogExplanation":true,"dialogueId":"03.06.1"},
  {"mode":"modal","title":"I miei scenari","body":"Dalla sezione \"I miei scenari\" puoi creare, modificare, duplicare, eliminare, importare o esportare scenari.","dialogExplanation":true,"dialogueId":"03.06.2"},
  {"mode":"modal","title":"Configura uno scenario","body":"Nell'editor dai forma al tuo scenario: nome, descrizione, condizione di fine partita e regole speciali.","dialogExplanation":true,"dialogueId":"03.07.1"},
  {"mode":"modal","title":"Punti vittoria","body":"Scegli criteri fissi, progressivi, cumulativi o per turno e assegnali a entrambi i giocatori oppure a un ruolo. Infine controlla la simulazione e salva.","dialogExplanation":true,"dialogueId":"03.07.2"},
  {"mode":"modal","title":"Influenza e storico","body":"Puoi personalizzare le ricompense in influenza, con tre o cinque esiti possibili. Per gli esiti maggiori servono più del doppio dei punti dell'avversario.","dialogExplanation":true,"dialogueId":"03.08.1"},
  {"mode":"modal","title":"Gioca il tuo scenario","body":"Premi Gioca e scegli se sarai Attaccante o Difensore.","dialogExplanation":true,"dialogueId":"03.08.2"},
  {"mode":"spot","advance":"action","title":"Come scegliere lo scenario","body":"Puoi scegliere lo scenario in diversi modi: dal menu, inserire i risultati a mano nell'apposita sezione oppure affidarti ai dadi virtuali.\nProviamo così: premi Dadi virtuali.","sel":"#advMdl .bc-dice-trigger","scroll":"center","gap":12,"task":"battleDice","dialogAllow":"#advMdl .bc-dice-trigger,#bcDiceModal [data-dice]","dialogStep":true,"dialogueId":"03.09"},
  {"mode":"spot","advance":"action","title":"Conferma lo scenario","body":"I dadi hanno parlato! Leggi quale scenario ti è toccato e premi Inizia battaglia.","sel":"#advMdl [data-a=\"ok\"]","scroll":"center","gap":12,"task":"battleConfirm","dialogAllow":"#advMdl [data-a=\"ok\"]","dialogStep":true,"dialogueId":"03.10"},
  {"mode":"spot","advance":"next","title":"Scenario e obiettivi","body":"Nella scheda dello scenario trovi tutto ciò che serve: obiettivi, criteri per i punti vittoria ed eventuali ricompense.\nGli scenari ufficiali sono già pronti, mentre quelli personalizzati si gestiscono a parte.","sel":".bc-scenario-guide","autoTab":"battaglia","scroll":"center","gap":12,"dialogueId":"03.11"},
  {"mode":"spot","advance":"action","title":"Vista compatta","body":"Vuoi avere più guerrieri sott'occhio? Premi Vista compatta.","sel":"[data-vw=\"1\"]","autoTab":"battaglia","scroll":"center","gap":12,"task":"compact","dialogAllow":null,"dialogueId":"03.12"},
  {"mode":"spot","advance":"action","title":"Vista completa","body":"Se ti servono tutti i dettagli, puoi tornare indietro in qualsiasi momento passando alla vista completa per rivedere tutte le caratteristiche.","sel":"[data-vw=\"0\"]","autoTab":"battaglia","scroll":"center","gap":12,"task":"expanded","dialogAllow":null,"dialogueId":"03.13"},
  {"mode":"spot","advance":"action","title":"Spendi un punto Might","body":"Il tuo eroe compie un'impresa! Premi il \"-\" sul contatore Might del primo eroe.\nQuesto valore verrà ripristinato a fine battaglia.","sel":"[data-bt=\"h.0.0.-1\"]","autoTab":"battaglia","scroll":"center","gap":12,"task":"might","dialogAllow":null,"highlightParent":".ctr,.cc","dialogueId":"03.14"},
  {"mode":"spot","advance":"action","title":"Registra esperienza aggiuntiva","body":"Durante lo scontro un eroe può guadagnare esperienza extra. Apri la sezione Esperienza aggiuntiva del primo eroe.","sel":"details[data-k=\"bx.h.0\"] summary","autoTab":"battaglia","scroll":"center","gap":12,"task":"xpOpen","dialogAllow":null,"dialogueId":"03.15"},
  {"mode":"spot","advance":"action","title":"Scegli il MVP","body":"Chi si è distinto di più? Prima di concludere la partita devi indicare un MVP.\nSpunta MVP sul primo eroe.","sel":"label:has(input[data-bx=\"h.0.3\"]),input[data-bx=\"h.0.3\"]","autoTab":"battaglia","scroll":"center","gap":12,"task":"mvp","dialogAllow":null,"dialogueId":"03.16"},
  {"mode":"spot","advance":"action","title":"Apri il calcolo dei PV","body":"È il momento di fare i conti. Apri Obiettivi, regole e punti vittoria.","sel":"details.bc-scenario-guide summary","autoTab":"battaglia","scroll":"center","gap":12,"task":"scoreOpen","dialogAllow":null,"dialogueId":"03.17"},
  {"mode":"spot","advance":"action","title":"Calcola i punti vittoria","body":"Per questo tutorial scegli un criterio che hai raggiunto e seleziona un punteggio positivo.","sel":"[data-scenario-point]","autoTab":"battaglia","scroll":"center","gap":12,"task":"scoreSelect","dialogAllow":null,"dialogueId":"03.18"},
  {"mode":"spot","advance":"action","title":"Conferma i punti vittoria","body":"Tutto corretto? Premi Usa questi punteggi per riportare il totale nel punteggio di partita.","sel":"[data-scenario-score-apply]","autoTab":"battaglia","scroll":"center","gap":12,"task":"scoreApply","dialogAllow":null,"dialogueId":"03.19"},
  {"mode":"spot","advance":"next","title":"Punteggio manuale","body":"Se preferisci, puoi inserire direttamente i tuoi punti vittoria e quelli dell'avversario.\nAl resto pensa l'app, che calcola l'esito e l'influenza di base.","sel":".scbox","autoTab":"battaglia","scroll":"center","gap":12,"dialogueId":"03.20"},
  {"mode":"spot","advance":"action","title":"Concludi la battaglia","body":"La battaglia è finita! Premi Concludi battaglia e conferma il risultato.\nL'app assegnerà l'esperienza e preparerà il dopobattaglia.","sel":"#endb","autoTab":"battaglia","scroll":"center","gap":12,"task":"battleEnd","dialogAllow":".mdl [data-m=\"ok\"],.mdl [data-m=\"no\"]","dialogueId":"03.21"},
  {"mode":"modal","title":"Capitolo completato","body":"Hai combattuto la tua battaglia di prova, dall'inizio alla fine!\nNei prossimi capitoli scoprirai cosa succede con ferite, ricompense e avanzamenti.","dialogueId":"03.22"}
 ],
 aftermath:[
  {"mode":"modal","title":"Il dopobattaglia","body":"Il fumo si dirada, ma due dei tuoi sono rimasti a terra. Prima della prossima partita dobbiamo scoprire come stanno.","dialogueId":"04.01"},
  {"mode":"spot","advance":"action","title":"Ferite della truppa","body":"Cominciamo dalla truppa: premi la croce rossa sulla sua scheda.\nLa sua sorte si decide con due D6 sulla tabella delle ferite.","sel":"[data-injx=\"t.0\"]","autoTab":"truppe","scroll":"center","gap":12,"task":"troopInjury","dialogAllow":null,"dialogueId":"04.02"},
  {"mode":"spot","advance":"action","title":"Tiro delle ferite","body":"Per questa prova inserisci 5 e conferma. Con questo risultato la truppa dovrà saltare la prossima battaglia.","sel":"#injIn","scroll":"center","gap":12,"task":"troopInjuryRoll","dialogAllow":"#injIn,#injMdl [data-a=\"ok\"]","dialogStep":true,"dialogueId":"04.03"},
  {"mode":"spot","advance":"action","title":"Esito della ferita","body":"Leggi l'esito e premi OK. Sulla scheda della truppa comparirà da solo l'avviso rosso Salta la prossima partita.","sel":"#injMdl [data-a=\"ok\"]","scroll":"center","gap":12,"task":"troopInjuryNotice","dialogAllow":"#injMdl [data-a=\"ok\"]","dialogStep":true,"dialogueId":"04.04"},
  {"mode":"spot","advance":"action","title":"Cura la truppa","body":"Non vuoi rinunciare a questo guerriero? Con un punto influenza puoi rimetterlo in sesto. Premi Cura ferita.","sel":"[data-injcare=\"t.0\"]","autoTab":"truppe","scroll":"center","gap":12,"task":"troopCare","dialogAllow":null,"dialogueId":"04.05"},
  {"mode":"spot","advance":"action","title":"Conferma la cura","body":"Conferma la spesa premendo Cura · 1 influenza: la truppa tornerà disponibile per la prossima partita.","sel":"#injMdl [data-a=\"heal\"]","scroll":"center","gap":12,"task":"troopCareApply","dialogAllow":"#injMdl [data-a=\"heal\"]","dialogStep":true,"dialogueId":"04.06"},
  {"mode":"spot","advance":"action","title":"Cura completata","body":"Il guerriero è di nuovo in forze e il punto è stato scalato dal totale dell'influenza. Premi OK.","sel":"#injMdl [data-a=\"ok\"]","scroll":"center","gap":12,"task":"troopCareNotice","dialogAllow":"#injMdl [data-a=\"ok\"]","dialogStep":true,"dialogueId":"04.07"},
  {"mode":"spot","advance":"action","title":"Ferite degli eroi","body":"Ora tocca all'eroe: premi la croce rossa sul secondo eroe.\nPer lui le conseguenze possono riguardare caratteristiche, equipaggiamento e disponibilità.","sel":"[data-injx=\"h.1\"]","autoTab":"eroi","scroll":"center","gap":12,"task":"heroInjury","dialogAllow":null,"dialogueId":"04.08"},
  {"mode":"spot","advance":"action","title":"Tiro delle ferite eroe","body":"Per questa prova inserisci 4 e conferma: il tuo eroe subirà una ferita alla gamba.","sel":"#injIn","scroll":"center","gap":12,"task":"heroInjuryRoll","dialogAllow":"#injIn,#injMdl [data-a=\"ok\"]","dialogStep":true,"dialogueId":"04.09"},
  {"mode":"spot","advance":"action","title":"Ferita permanente","body":"La ferita lascia il segno: il Movimento dell'eroe si riduce di 1. Premi OK.","sel":"#injMdl [data-a=\"ok\"]","scroll":"center","gap":12,"task":"heroInjuryNotice","dialogAllow":"#injMdl [data-a=\"ok\"]","dialogStep":true,"dialogueId":"04.10"},
  {"mode":"spot","advance":"next","title":"Trattamento degli eroi","body":"Per i tuoi eroi hai due possibilità: tentare una cura spendendo influenza, oppure mandarli dai guaritori rinunciando a schierarli per una partita.","sel":"[data-injcare=\"h.1\"]","autoTab":"eroi","scroll":"center","gap":12,"dialogueId":"04.11"},
  {"mode":"spot","advance":"next","title":"Influenza disponibile","body":"Tieni d'occhio l'influenza guadagnata in battaglia: ti servirà per cure, nuove reclute ed equipaggiamenti, quindi spendila con criterio.","sel":".bc-balance-infl","autoTab":"panoramica","scroll":"center","gap":12,"dialogueId":"04.12"},
  {"mode":"modal","title":"Ricompense dello scenario","body":"Alcuni scenari ufficiali offrono premi speciali, come equipaggiamento gratuito o un modificatore al reclutamento.\nControlla nella tua compagnia quali ricompense hai a disposizione.","dialogueId":"04.13"},
  {"mode":"modal","title":"Capitolo completato","body":"Ottimo! Hai scoperto la sorte dei feriti e rimesso in piedi la tua truppa.\nNel prossimo capitolo parleremo di esperienza, avanzamenti e promozioni.","dialogueId":"04.14"}
 ],
 advancement:[
  {"mode":"modal","title":"Esperienza e avanzamenti","body":"I tuoi guerrieri crescono combattendo: ogni 5 XP maturano un avanzamento.","dialogueId":"05.01.1"},
  {"mode":"modal","title":"Lo scudo lampeggiante","body":"Quando vedi lo scudo lampeggiare, c'è un avanzamento da risolvere prima della prossima battaglia. In questa compagnia di prova ce ne sono due in attesa.","dialogueId":"05.01.2"},
  {"mode":"spot","advance":"action","title":"Avanzamento della truppa","body":"Partiamo dalla truppa: tocca lo scudo lampeggiante sulla prima.","sel":"[data-lv=\"t.0\"]","autoTab":"truppe","scroll":"center","gap":12,"task":"advTroopOpen","dialogAllow":null,"dialogueId":"05.02"},
  {"mode":"spot","advance":"action","title":"Tiro della truppa","body":"Si tira un D6, avremo tre possibili esiti: può non succedere nulla, il profilo può essere promosso oppure la truppa può avere l'occasione di diventare un eroe.\nPer questa prova scegli 6 e conferma.","sel":"#bcTroopRoll","scroll":"center","gap":12,"task":"advTroopRoll","dialogAllow":"#bcTroopRoll,#bcTroopModal [data-troop-advance=\"roll\"]","dialogStep":true,"dialogueId":"05.03"},
  {"mode":"spot","advance":"action","title":"Promuovi a eroe","body":"Un 6! La tua truppa ha la possibilità di diventare un eroe. Conferma la promozione ad eroe.","sel":"#bcTroopModal [data-troop-advance=\"hero\"]","scroll":"center","gap":12,"task":"advPromote","dialogAllow":"#bcTroopModal [data-troop-advance=\"hero\"]","dialogStep":true,"dialogueId":"05.04"},
  {"mode":"spot","advance":"action","title":"Scegli il Path","body":"Ora decidi quale strada percorrerà: scegli il Path che preferisci e conferma.\nIl nuovo eroe riceverà 1 Might, 1 Will e 1 Fate.","sel":"#bcHeroPath","scroll":"center","gap":12,"task":"advPath","dialogAllow":"#bcHeroPath,#bcPathModal [data-path-action=\"confirm\"]","dialogStep":true,"dialogueId":"05.05"},
  {"mode":"modal","title":"Un nuovo eroe","body":"Eccolo tra gli eroi, con il suo profilo e il Path che hai scelto!\nRicorda che un avanzamento di livello si consuma solo quando lo risolvi.","dialogueId":"05.06"},
  {"mode":"spot","advance":"action","title":"Avanzamento di un eroe","body":"Ora facciamo crescere un veterano. Tocca lo scudo lampeggiante di Aldor, il tuo primo eroe, che segue il Path of Combat.","sel":"[data-lv=\"h.0\"]","autoTab":"eroi","scroll":"center","gap":12,"task":"advHeroOpen","dialogAllow":null,"dialogueId":"05.07"},
  {"mode":"spot","advance":"action","title":"Due risultati da 2D6","body":"Per gli eroi la scelta è più ricca: a ogni avanzamento si inseriscono due risultati di 2D6.\nPer questa prova scegli 6 e 9, poi premi Conferma risultati.","sel":"#bcHeroRoll0","scroll":"center","gap":12,"task":"advHeroRoll","dialogAllow":"#bcHeroRoll0,#bcHeroRoll1,#bcHeroAdvanceModal [data-hero-advance=\"confirm-rolls\"]","dialogStep":true,"dialogueId":"05.08"},
  {"mode":"spot","advance":"action","title":"Scegli un miglioramento","body":"Le opzioni dipendono dal Path dell'eroe e dai limiti delle sue caratteristiche. Scegli un miglioramento da uno dei due risultati. Se le opzioni sono molte, apri il sottomenù, scegli una voce e premi Usa selezione. Poi premi Applica risultato.","sel":"#bcHeroAdvanceModal .bc-hero-options","scroll":"center","gap":12,"task":"advHeroApply","dialogAllow":"#bcHeroAdvanceModal .bc-hero-option,#bcHeroAdvanceModal [data-hero-menu],#bcHeroAdvanceModal [data-hero-menu-search],#bcHeroAdvanceModal [data-hero-advance^=\"apply:\"]","dialogStep":true,"dialogueId":"05.09"},
  {"mode":"spot","advance":"next","title":"Caratteristiche aggiornate","body":"Fatto! Il miglioramento è già registrato nella scheda, e anche il rating si aggiorna di conseguenza e lo scudo del personaggio smette di lampeggiare.","sel":"[data-lv=\"h.0\"]","autoTab":"eroi","scroll":"center","gap":12,"dialogueId":"05.10"},
  {"mode":"modal","title":"Dadi virtuali e limiti","body":"Nelle partite normali, se non hai i dadi a portata di mano, puoi usare quelli virtuali.","dialogueId":"05.11.1"},
  {"mode":"modal","title":"Risultati esauriti","body":"Se un risultato non è più disponibile (valore massimo raggiunto), l'app ti chiede di tirare di nuovo. Alcuni esiti, inoltre, permettono di utilizzare entrambi i risultati.","dialogueId":"05.11.2"},
  {"mode":"modal","title":"Capitolo completato","body":"La tua compagnia è cresciuta! Hai promosso una truppa, scelto il suo Path e risolto l'avanzamento di un eroe.","dialogueId":"05.12"}
 ],
 recruitment:[
  {"mode":"modal","title":"Recluta nuovi guerrieri","body":"È tempo di rinforzi! La compagnia di prova conta sei personaggi e ha 15 punti influenza.\nRicorda: prima di reclutare vanno risolti ferite, avanzamenti e successione.","dialogueId":"06.01"},
  {"mode":"spot","advance":"action","title":"Apri il reclutamento","body":"Nella Panoramica vedi i posti occupati e il costo base del reclutamento. Premi Recluta rinforzi.","sel":"[data-bc-recruit=\"1\"]","autoTab":"panoramica","scroll":"center","gap":12,"task":"recOpen","dialogAllow":null,"dialogueId":"06.02"},
  {"mode":"spot","advance":"action","title":"Reinforcement Chart","body":"La Reinforcement Chart stabilisce chi risponde alla chiamata in base al tiro.\nPer questa prova inserisci 4 nel D6 e conferma.","sel":"#bcRecruitRoll","scroll":"center","gap":12,"task":"recRoll","dialogAllow":"#bcRecruitRoll,#bcRecruitModal [data-a=\"ok\"]","dialogStep":true,"dialogueId":"06.03"},
  {"mode":"spot","advance":"action","title":"Modifica il risultato","body":"Il risultato non ti convince? Spendendo influenza puoi aumentarlo fino a tre punti.\nSeleziona la riga 6: vedrai il supplemento di 2 influenza, per un costo totale di 5.","sel":"#bcRecruitModal [data-a=\"result-6\"]","scroll":"center","gap":12,"task":"recBoost","dialogAllow":"#bcRecruitModal [data-a=\"result-6\"]","dialogStep":true,"dialogueId":"06.04"},
  {"mode":"spot","advance":"action","title":"Accedi alla Special Chart","body":"Conferma il 6 per accedere alla tabella speciale. Il costo base e i due punti extra verranno scalati una sola volta.","sel":"#bcRecruitModal [data-a=\"ok\"]","scroll":"center","gap":12,"task":"recSpecial","dialogAllow":"#bcRecruitModal [data-a=\"ok\"]","dialogStep":true,"dialogueId":"06.05"},
  {"mode":"spot","advance":"action","title":"Tiro sulla tabella speciale","body":"La Special Chart offre rinforzi che nella tabella normale non trovi.\nPer questa prova inserisci 3 e conferma.","sel":"#bcRecruitRoll","scroll":"center","gap":12,"task":"recSpecialRoll","dialogAllow":"#bcRecruitRoll,#bcRecruitModal [data-a=\"ok\"]","dialogStep":true,"dialogueId":"06.06"},
  {"mode":"spot","advance":"action","title":"Scegli il rinforzo","body":"Ecco chi è disposto a unirsi a te: tra le opzioni del risultato 3, seleziona Knight of Minas Tirith.","sel":"#bcRecruitModal [data-a=\"pick-0-0\"]","scroll":"center","gap":12,"task":"recPick","dialogAllow":"#bcRecruitModal [data-a=\"pick-0-0\"]","dialogStep":true,"dialogueId":"06.07"},
  {"mode":"spot","advance":"action","title":"Conferma il reclutamento","body":"Premi Conferma risultato per accoglierlo in compagnia. Arriverà con il suo equipaggiamento base, mentre l'app controlla che i limiti siano rispettati.","sel":"#bcRecruitModal [data-a=\"ok\"]","scroll":"center","gap":12,"task":"recApply","dialogAllow":"#bcRecruitModal [data-a=\"ok\"]","dialogStep":true,"dialogueId":"06.08"},
  {"mode":"spot","advance":"action","title":"Rinforzi reclutati","body":"Benvenuto alla nuova recluta! Premi OK.","sel":".mdl [data-m=\"ok\"]","scroll":"center","gap":12,"task":"recNotice","dialogAllow":".mdl [data-m=\"ok\"]","dialogStep":true,"dialogueId":"06.09"},
  {"mode":"spot","advance":"next","title":"Posti occupati","body":"La compagnia ora conta sette personaggi.\nA ogni reclutamento vengono controllati i posti disponibili e le restrizioni della fazione.","sel":".bc-overview-actions .bc-summary-tile:has([data-bc-recruit=\"1\"])","autoTab":"panoramica","scroll":"center","gap":12,"dialogueId":"06.10"},
  {"mode":"spot","advance":"next","title":"Influenza residua","body":"In totale hai speso cinque punti influenza, tre per il tiro base e due per aumentarlo. Te ne restano comunque dieci.","sel":".bc-balance-infl","autoTab":"panoramica","scroll":"center","gap":12,"dialogueId":"06.11"},
  {"mode":"modal","title":"Altre possibilità","body":"Nelle partite normali puoi usare i dadi virtuali, acquistare unità speciali quando disponibili e riprendere un reclutamento lasciato in sospeso.","dialogueId":"06.12.1"},
  {"mode":"modal","title":"Attento all'1","body":"Un 1 naturale sul dado può impedirti di fare altri tentativi fino alla fine della prossima battaglia.","dialogueId":"06.12.2"},
  {"mode":"modal","title":"Capitolo completato","body":"Rinforzi arrivati! Hai usato la Reinforcement Chart e accolto un nuovo guerriero. Ora sei pronto per altre epiche battaglie.","dialogueId":"06.13"}
 ],
 campaign:[
  {"mode":"modal","title":"La tua campagna","body":"Ogni campagna ha una storia da raccontare. Questa compagnia di prova ha già alle spalle 14 battaglie e due eventi.\nScopriamo come ripercorrerli.","dialogueId":"07.01"},
  {"mode":"spot","advance":"action","title":"Apri lo Storico","body":"Per rivivere le imprese della compagnia, premi Storico nella barra di navigazione.","sel":"[data-tab=\"hist\"]","autoTab":"panoramica","scroll":"center","gap":12,"task":"histOpen","dialogAllow":null,"dialogueId":"07.02"},
  {"mode":"spot","advance":"next","title":"Statistiche della campagna","body":"Ecco la campagna in cifre: battaglie, vittorie, pareggi e sconfitte, oltre all'influenza e all'esperienza ottenute.","sel":".bc-history-stats","autoTab":"storico","scroll":"center","gap":12,"dialogueId":"07.03"},
  {"mode":"spot","advance":"next","title":"Andamento del rating","body":"Questo grafico racconta come è cambiata la forza della compagnia: mostra il rating prima di ogni battaglia e quello attuale.","sel":".bc-history-chart","autoTab":"storico","scroll":"center","gap":12,"dialogueId":"07.04"},
  {"mode":"spot","advance":"next","title":"Eventi della compagnia","body":"Qui trovi il diario degli avvenimenti: reclutamenti, promozioni e gli altri eventi della campagna.","sel":"#bcHistoryEvents","autoTab":"storico","scroll":"center","gap":12,"dialogueId":"07.05"},
  {"mode":"spot","advance":"action","title":"Esplora una battaglia","body":"Vuoi sapere come è andata? Nella prima scheda apri Dettagli della battaglia: vedrai i personaggi e l'esperienza ottenuta.","sel":".bc-history-entry:first-child details summary","autoTab":"storico","scroll":"center","gap":12,"task":"histDetails","dialogAllow":null,"dialogueId":"07.06"},
  {"mode":"spot","advance":"action","title":"Scorri le battaglie","body":"Le battaglie sono divise in pagine. Premi Succ. per andare a quelle più vecchie.","sel":"#bcHistoryBattles [data-history-page=\"battle:1\"]","autoTab":"storico","scroll":"center","gap":12,"task":"histNext","dialogAllow":null,"dialogueId":"07.07"},
  {"mode":"spot","advance":"action","title":"Filtra i risultati","body":"Cerchi solo i momenti di gloria? Nel menu Esito seleziona Vittorie.\nSe non hai ancora vinto, la lista sarà vuota: ci sarà tempo per rifarsi!","sel":"#bcHistoryFilter","autoTab":"storico","scroll":"center","gap":12,"task":"histFilter","dialogAllow":null,"dialogueId":"07.08"},
  {"mode":"spot","advance":"next","title":"Esporta il diario","body":"Con Esporta diario salvi una copia dello storico e degli eventi. Attenzione: non è un backup completo dell'armata.","sel":"[data-history-export]","autoTab":"storico","scroll":"center","gap":12,"dialogueId":"07.09"},
  {"mode":"modal","title":"Salvataggi e backup","body":"Le modifiche alla compagnia vengono salvate su questo dispositivo. Per metterla al sicuro, esporta l'armata e in caso di necessità con l'importazione potrai recuperarla.","dialogueId":"07.10.1"},
  {"mode":"modal","title":"Diario o backup?","body":"Il diario della campagna serve a un altro scopo: consultare e condividere la tua storia.","dialogueId":"07.10.2"},
  {"mode":"modal","title":"Scenari personalizzati","body":"Anche gli scenari personalizzati hanno un archivio a parte, separato dalle armate: per conservarne una copia, esportali dal menu I miei scenari.\nLe battaglie già registrate mantengono lo scenario con cui sono state giocate.","dialogueId":"07.11"},
  {"mode":"modal","title":"Capitolo completato","body":"Ora sai consultare statistiche, rating, eventi, dettagli e filtri, e distinguere tra diario, backup dell'armata e archivio degli scenari.","dialogueId":"07.12"}
 ],
 online:[
  {"mode":"modal","title":"Battaglia online","body":"Pronto a sfidare un amico? Con la modalità online potete tenere il conto della stessa battaglia sui vostri dispositivi.\nQui giocheremo contro un avversario di prova: non serve Internet e non toccheremo nessuna stanza o armata reale.","onlineView":"menu","dialogueId":"08.01"},
  {"mode":"spot","advance":"action","title":"Scegli come giocare","body":"Dal menu Battaglia puoi scegliere se giocare da solo con la modalità offline oppure condividere la partita con il tuo avversario. Tocca Battaglia online!","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"menu","dialogueId":"08.02","task":"online-menu","onlineAction":"click"},
  {"mode":"spot","advance":"next","title":"La compagnia giusta","body":"Prima di entrare controlla il nome, la fazione e il rating della compagnia. Se hai più armate, scegli quella giusta dalla Panoramica generale prima di aprire Battaglia online.\nCondividerai solo nome, fazione, rating e presenza di un Wanderer: le schede della battaglia e le foto restano sul tuo dispositivo. I backup personali sono gestiti separatamente.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"company","dialogueId":"08.03"},
  {"mode":"spot","advance":"next","title":"Ospite o account personale?","body":"Puoi giocare come ospite, anche senza registrazione. Se hai un account con email verificata, scegli Usa account personale prima di creare o raggiungere una stanza. Il tuo avversario può usare tranquillamente un'altra modalità.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"identity","dialogueId":"08.03-ID"},
  {"mode":"spot","advance":"action","title":"Entra nella stanza","body":"Se il tuo amico ha già creato la stanza, premi Inquadra QR Code dopo aver scelto l’armata. Puoi anche incollare il link o il codice e premere Unisciti alla battaglia.\nProviamo lo scanner di esempio!","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"join","dialogueId":"08.04","task":"online-join","onlineAction":"click"},
  {"mode":"spot","advance":"action","title":"Una scansione senza errori","body":"Nella partita vera autorizza la fotocamera e inquadra il QR del tuo amico. Funziona anche dalla PWA installata! Se apri un link o un QR dall’esterno, controlla bene la compagnia prima di confermare.\nQui non apriremo la fotocamera: simula la lettura.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"scan","dialogueId":"08.05","task":"online-scan","onlineAction":"click"},
  {"mode":"spot","advance":"action","title":"Sei entrato!","body":"Eccoti nella sala d’attesa come ospite. Il giocatore che crea la stanza avvia la preparazione. Ora torniamo all’inizio e proviamo a essere noi il creatore.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"guest","dialogueId":"08.06","task":"online-guest","onlineAction":"click"},
  {"mode":"spot","advance":"action","title":"Crea una battaglia","body":"Se invece sei tu a invitare l’avversario, premi Crea battaglia online. Diamo vita alla nostra stanza di prova!","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"create","dialogueId":"08.07","task":"online-create","onlineAction":"click"},
  {"mode":"spot","advance":"action","title":"Invita il tuo avversario","body":"Condividi il link, fai inquadrare il QR oppure copia il codice. Non c’è bisogno di digitare tutto! Il primo accesso è possibile entro 24 ore.\nIl codice qui sotto è solo dimostrativo. Premi Copia link di invito per simulare l’invito.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"invite","dialogueId":"08.08","task":"online-invite","onlineAction":"click"},
  {"mode":"spot","advance":"next","title":"Ci siamo tutti e due!","body":"Quando l’avversario entra, vedrai entrambe le compagnie e il confronto dei rating. Il codice e il QR spariscono per lasciare spazio alla partita: torneranno quando serve il rientro.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"connected","dialogueId":"08.09"},
  {"mode":"spot","advance":"action","title":"Prepariamo la sfida","body":"Il creatore può bloccare i rating e iniziare la preparazione soltanto quando entrambi sono connessi. Premi Prepara battaglia.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"prepare","dialogueId":"08.10","task":"online-prepare","onlineAction":"click"},
  {"mode":"spot","advance":"action","title":"Vantaggio da rating","body":"Il sistema confronta i rating e propone il vantaggio al giocatore che ne ha diritto. In questo esempio i rating sono uguali: prosegui senza vantaggio!","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"advantage","dialogueId":"08.11","task":"online-advantage","onlineAction":"click"},
  {"mode":"spot","advance":"action","title":"Scegli lo scenario","body":"Puoi scegliere uno scenario ufficiale dal menu, inserire due D6 con Usa i risultati, tirare i Dadi virtuali oppure giocare senza scenario. Gli scenari personalizzati restano nella modalità offline.\nProviamo i dadi virtuali!","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"scenario","dialogueId":"08.12","task":"online-scenario","onlineAction":"click"},
  {"mode":"spot","advance":"next","title":"I dadi hanno parlato!","body":"Hai ottenuto due risultati di prova: lo scenario è Chance Encounter. La selezione è condivisa: il tuo avversario non deve ripetere il tiro.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"scenario-result","dialogueId":"08.13"},
  {"mode":"spot","advance":"action","title":"Siete pronti?","body":"Controlla vantaggio e scenario e premi Conferma preparazione. La battaglia potrà partire solo dopo la conferma di entrambi.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"ready","dialogueId":"08.14","task":"online-ready","onlineAction":"click"},
  {"mode":"spot","advance":"action","title":"È ora di combattere!","body":"Il creatore sceglie Cronometro o Timer con conto alla rovescia e avvia la partita quando entrambi hanno confermato. Premi Inizia battaglia online.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"start","dialogueId":"08.15","task":"online-start","onlineAction":"click"},
  {"mode":"spot","advance":"action","title":"Tempo e turni condivisi","body":"Il creatore gestisce il tempo e il numero del turno per entrambi. Facciamo avanzare il turno: tocca Turno successivo.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"turn","dialogueId":"08.16","task":"online-turn","onlineAction":"click"},
  {"mode":"spot","advance":"action","title":"Segna i tuoi punti vittoria","body":"Ognuno aggiorna i propri PV nella sezione dello scenario. Il totale dell’avversario si aggiorna automaticamente; per i criteri alternativi scegli solo il valore più alto applicabile.\nPer questa prova scegli 1 PV.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"points","dialogueId":"08.17","task":"online-points","onlineAction":"change"},
  {"mode":"spot","advance":"action","title":"Lancia i dadi insieme","body":"Scegli quanti D6 lanciare, fino a 12. Il risultato animato è condiviso fra i giocatori e puoi consultare gli ultimi lanci. I dadi non modificano da soli le caratteristiche. Prova a lanciare!","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"dice","dialogueId":"08.18","task":"online-dice","onlineAction":"click"},
  {"mode":"spot","advance":"next","title":"Un solo risultato per tutti","body":"Ecco il nostro lancio dimostrativo! Nella battaglia reale entrambi vedrete le stesse facce e lo stesso totale, senza bisogno di ripetere il tiro.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"dice-result","dialogueId":"08.19"},
  {"mode":"spot","advance":"action","title":"Le tue schede rimangono tue","body":"Proprio come offline, puoi segnare Might, Will, Fate, ferite, eliminazioni ed esperienza sulle tue schede. L’avversario non può vedere o modificare questi dati.\nProviamo a spendere un punto Might.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"units","dialogueId":"08.20","task":"online-units","onlineAction":"click"},
  {"mode":"spot","advance":"next","title":"Il tuo amico si è scollegato?","body":"Niente panico! I controlli condivisi sono sospesi e il tempo non si ferma automaticamente. Il creatore può metterlo in pausa; il codice e il QR possono ricomparire per agevolare il rientro.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"disconnect","dialogueId":"08.21"},
  {"mode":"spot","advance":"action","title":"Esci senza perdere la partita","body":"Se devi uscire, usa Esci e torna alla battaglia online. Non chiude la stanza: puoi recuperarla più tardi. Proviamo!","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"leave","dialogueId":"08.22","task":"online-leave","onlineAction":"click"},
  {"mode":"spot","advance":"action","title":"Ritrova la tua battaglia","body":"Torna su Battaglia online con la stessa identità (ospite o account personale) e la compagnia originale sullo stesso dispositivo, poi premi Rientra nell’ultima stanza. Ritroverai i turni, i punteggi, le schede e i lanci.\nSimuliamo il rientro.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"recover","dialogueId":"08.23","task":"online-recover","onlineAction":"click"},
  {"mode":"spot","advance":"action","title":"Chi è stato il più valoroso?","body":"Prima di confermare, ogni giocatore deve selezionare un solo MVP nelle proprie schede. Scegli Aldor come MVP della nostra compagnia di prova.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"mvp","dialogueId":"08.24","task":"online-mvp","onlineAction":"click"},
  {"mode":"spot","advance":"action","title":"Tempo scaduto, o battaglia finita?","body":"Prima di confermare il risultato, il creatore mette in pausa il cronometro. Verifica anche le schede e i punti vittoria. Premi Pausa.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"pause","dialogueId":"08.25","task":"online-pause","onlineAction":"click"},
  {"mode":"spot","advance":"action","title":"Conferma il risultato","body":"Quando hai scelto l’MVP e tutto è corretto, premi Conferma risultato. Il punteggio e il tempo si bloccano. L’altro giocatore deve ancora confermare il suo risultato.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"finish","dialogueId":"08.26","task":"online-finish","onlineAction":"click"},
  {"mode":"spot","advance":"next","title":"Aspetta il tuo avversario","body":"Finché manca la seconda conferma, il risultato non è definitivo. Se avete sbagliato, potete usare Annulla conferma prima della doppia conferma.\nAttendiamo ora la conferma simulata dell’avversario.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"waiting","dialogueId":"08.27"},
  {"mode":"spot","advance":"action","title":"Registra nella tua compagnia","body":"Ora avete confermato entrambi! Premi Registra nella mia compagnia per assegnare XP, influenza, ferite e ricompense in base all’esito. Ogni giocatore deve registrare i dati sul proprio dispositivo.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"apply","dialogueId":"08.28","task":"online-apply","onlineAction":"click"},
  {"mode":"spot","advance":"next","title":"Ancora un piccolo passo","body":"La tua registrazione è conclusa. L’app aspetta che anche l’avversario registri il suo risultato e non lo assegna due volte. Solo allora la stanza viene chiusa automaticamente.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"applied","dialogueId":"08.29"},
  {"mode":"spot","advance":"next","title":"Una nuova battaglia ti aspetta","body":"Siete di nuovo nella preparazione online, pronti per un’altra sfida! Per risolvere eventuali ferite e avanzamenti torna nelle schede della compagnia, come hai imparato nei capitoli precedenti.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"done","dialogueId":"08.30"},
  {"mode":"modal","title":"Capitolo completato","body":"Ottimo lavoro! Ora sai invitare un amico, giocare una battaglia condivisa, ritrovarla dopo una disconnessione e salvare il risultato.\nBuone battaglie, comandante!","onlineView":"done","dialogueId":"08.31"}
 ],
 account:[
  {"mode":"modal","title":"Un account per la tua compagnia","body":"Ciao, comandante! Vuoi una copia delle tue armate anche online? Ti mostro come usare l’account personale. Non è obbligatorio per giocare, e qui non ti chiederò nessuna password vera: tutto è simulato.","onlineView":"account-entry","dialogueId":"09.01"},
  {"mode":"spot","advance":"action","title":"Apri il menu Account","body":"Apri il menu con i tre puntini (⋮) accanto a Nuova: lì trovi Account. Premi il pulsante di prova per aprire il tuo rifugio digitale.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"account-entry","task":"account-open","onlineAction":"click","dialogueId":"09.02"},
  {"mode":"spot","advance":"action","title":"Crea il tuo account","body":"Per registrarti ti servono un’email e una password. Se hai già un account, premi Accedi; se dimentichi la password, usa il recupero via email. In questa esercitazione premi Crea un account: non invieremo nulla.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"account-register","task":"account-register","onlineAction":"click","dialogueId":"09.03"},
  {"mode":"spot","advance":"action","title":"Verifica l’email","body":"Prima di usare il profilo e i backup, apri il messaggio di verifica ricevuto, segui il link e torna qui. Premi Ho verificato l’email. Facciamo finta di aver già aperto il messaggio.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"account-verify","task":"account-verify","onlineAction":"click","dialogueId":"09.04"},
  {"mode":"spot","advance":"action","title":"Scegli il tuo nome giocatore","body":"Ogni comandante merita un soprannome! Apri Profilo giocatore, inserisci il nome che preferisci e salvalo. Nel tutorial useremo Aldor.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"account-profile","task":"account-profile","onlineAction":"click","dialogueId":"09.05"},
  {"mode":"spot","advance":"action","title":"Scegli le armate da salvare","body":"Apri Armate da salvare, spunta le compagnie che vuoi conservare e premi Salva selezione locale. Questo passaggio sceglie solo quali armate includere: non le ha ancora inviate online.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"account-select","task":"account-select","onlineAction":"click","dialogueId":"09.06"},
  {"mode":"spot","advance":"action","title":"Fai una copia online","body":"Apri Backup online e premi Salva armate nel cloud. La copia contiene i dati delle armate selezionate, non le fotografie. Il limite iniziale è 30 armate e 256 KiB. Proviamo a salvare la copia dimostrativa.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"account-backup","task":"account-backup","onlineAction":"click","dialogueId":"09.07"},
  {"mode":"spot","advance":"action","title":"Ritrova le tue compagnie","body":"Su un altro dispositivo accedi con lo stesso account, controlla il backup online e scegli Ripristina come nuove armate. L’app aggiunge delle copie: non sovrascrive le tue armate locali. Le foto non sono incluse.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"account-restore","task":"account-restore","onlineAction":"click","dialogueId":"09.08"},
  {"mode":"spot","advance":"action","title":"Lascia fare al backup automatico","body":"Se vuoi, apri Sincronizzazione automatica e premi Attiva sincronizzazione su questo dispositivo. Le modifiche salvate delle armate selezionate verranno inviate quando sei online. Puoi disattivarla quando vuoi.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"account-sync","task":"account-sync","onlineAction":"click","dialogueId":"09.09"},
  {"mode":"spot","advance":"next","title":"Se due dispositivi cambiano il backup","body":"Se il backup online è stato modificato altrove, l’app sospende gli invii e ti chiede di decidere come procedere. Non sostituisce automaticamente le armate locali: controlla le copie prima di scegliere.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"account-conflict","dialogueId":"09.10"},
  {"mode":"spot","advance":"next","title":"I tuoi dati, la tua scelta","body":"Dal menu Backup online puoi eliminare solo la copia nel cloud. In Sicurezza account puoi invece eliminare definitivamente account e backup, con password e conferma esplicita. Le armate e le foto locali restano sul dispositivo; fai prima una copia di ciò che vuoi conservare. Qui non elimineremo nulla.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"account-security","dialogueId":"09.11"},
  {"mode":"spot","advance":"next","title":"Porta l’account in battaglia","body":"Nella preparazione online puoi scegliere Usa account personale oppure Gioca come ospite. Le stanze recuperabili dipendono dall’identità utilizzata. Esci dalla partita prima di disconnettere l’account; la battaglia in corso si recupera sul dispositivo originale.","sel":"[data-tut-online-target]","scroll":"center","gap":12,"onlineView":"identity","dialogueId":"09.12"},
  {"mode":"modal","title":"Capitolo completato","body":"Ben fatto, comandante! Adesso sai gestire il tuo account e proteggere le tue armate. Ricorda: il backup è una copia, non sostituisce automaticamente il tuo salvataggio locale. Buone battaglie!","onlineView":"account-done","dialogueId":"09.13"}

 ]
 };
 const fullOverrides={
 "05.01":[
  {"mode":"modal","title":"Esperienza e avanzamenti","body":"Per farti esercitare, diamo ai due personaggi di prova l'esperienza che manca al prossimo avanzamento.","dialogueId":"05.01-C"}
 ],
 "05.07":[
  {"mode":"spot","advance":"action","title":"Avanzamento di un eroe","body":"Ora facciamo crescere un veterano. Tocca lo scudo lampeggiante del primo eroe.","sel":"[data-lv=\"h.0\"]","autoTab":"eroi","scroll":"center","gap":12,"task":"advHeroOpen","dialogAllow":null,"dialogueId":"05.07-C"}
 ],
 "06.01":[
  {"mode":"modal","title":"Recluta nuovi guerrieri","body":"È tempo di rinforzi! Aumentiamo abbastanza l'influenza di prova per poter reclutare nuove truppe.","dialogueId":"06.01-C"}
 ],
 "07.12":[
  {"mode":"modal","title":"La tua campagna","body":"Bravo, hai completato anche lo storico! Ora manca solo una cosa: sfidare un altro giocatore nella modalità online.","dialogueId":"07.12-C"}
 ],
 "08.31":[
  {"mode":"modal","title":"Battaglia online completata!","body":"Ottimo! Prima di partire per le tue avventure reali, scopriamo come usare un account personale e proteggere i tuoi salvataggi.","onlineView":"done","dialogueId":"08.FINE-C"}
 ],
 "09.13":[
  {"mode":"modal","title":"Tutorial completo!","body":"Ce l’hai fatta: nove capitoli completati! Ora puoi gestire la tua armata reale, giocare offline o online e proteggere i tuoi salvataggi. Puoi ripetere ogni capitolo dal menu tutorial. Buone battaglie, comandante!","onlineView":"account-done","dialogueId":"09.FINE-C"}
 ],
 "01.01":[
  {"mode":"modal","title":"Crea la tua compagnia","body":"Benvenuto! Qui puoi fondare un'armata di prova e sperimentare senza pensieri.\nNel tutorial completo useremo Minas Tirith; i tuoi dati reali resteranno esattamente come sono.","dialogueId":"01.01-C"}
 ],
 "01.02":[
  {"mode":"spot","advance":"action","title":"Scegli una compagnia","body":"Ogni compagnia parte da una fazione. Per il tutorial completo apri il menu, scegli Minas Tirith e conferma la composizione iniziale.","sel":".bcui-btn","scroll":"center","gap":12,"task":"faction","dialogAllow":".bcui-dialog button,.mdl [data-q]","dialogueId":"01.02-C"}
 ]
 };
 const fullCasualties=[
  {"mode":"spot","advance":"action","title":"Truppa fuori combattimento","body":"Non tutti escono indenni da uno scontro. Simuliamo una perdita: porta a zero le Ferite della prima truppa.","sel":"[data-bt=\"t.0.3.-1\"]","autoTab":"battaglia","scroll":"center","gap":12,"task":"fullTroopOut","dialogAllow":null,"dialogueId":"03.C21"},
  {"mode":"spot","advance":"action","title":"Eroe fuori combattimento","body":"Anche gli eroi possono cadere. Porta a zero le Ferite del secondo eroe: dopo la battaglia scopriremo la sorte di entrambi.","sel":"[data-bt=\"h.1.3.-1\"]","autoTab":"battaglia","scroll":"center","gap":12,"task":"fullHeroOut","dialogAllow":null,"dialogueId":"03.C22"}
 ];
 const campaignIntro={"mode":"modal","title":"Un'armata di prova","body":"La tua compagnia appena fondata non ha abbastanza esperienza per esplorare le funzioni di questa sezione. Useremo per il capitolo questa Armata di prova.","dialogueId":"07.INTRO-C"};
 function fullLesson(id){
  const steps=[];
  const inserted=new Set();
  for(const s of lessons[id]){
   const key=s.dialogueId.split('.').slice(0,2).join('.');
   if(fullOverrides[key]){
    if(!inserted.has(key)){steps.push(...fullOverrides[key].map(x=>({...x})));inserted.add(key);}
   }else steps.push({...s});
  }
  if(id==='battle'){
   const i=steps.findIndex(s=>s.task==='battleEnd');
   steps.splice(i,0,...fullCasualties.map(s=>({...s})));
  }
  if(id==='online'||id==='account'||id==='campaign-player'||id==='campaign-admin')steps[0].prepareFixture=id;
  if(id==='campaign'){
   steps[0].prepareFixture='campaign';
   steps.unshift({...campaignIntro});
  }
  return steps;
 }
 // Small local rehearsal for F; actual player/admin lessons follow in G/H.
 const campaignPreview=(id,admin)=>[
  {mode:'modal',title:admin?'Sandbox amministrazione':'Sandbox giocatore',body:'Anteprima tecnica locale. Tutti i dati sono dimostrativi e nessun comando apre servizi online.',campaignView:'home',dialogueId:id+'.01'},
  {mode:'spot',advance:'action',title:'Apri la campagna di prova',body:'Tocca la campagna dimostrativa: nessun accesso a campagne reali.',sel:'#bcTutorialCampaignDemo [data-tut-campaign-action]',task:id+'-open',campaignView:'home',campaignAction:'click',scroll:'center',gap:12,dialogueId:id+'.02'},
  {mode:'spot',advance:'action',title:admin?'Gestione':'Compagnia',body:admin?'Apri Gestione nella simulazione.':'Apri Compagnia nella simulazione.',sel:'#bcTutorialCampaignDemo [data-tut-campaign-action]',task:id+'-section',campaignView:'overview',campaignAction:'click',scroll:'center',gap:12,dialogueId:id+'.03'},
  {mode:'spot',advance:'action',title:admin?'Partecipanti di prova':'Compagnia di prova',body:admin?'Conferma una convalida esclusivamente didattica.':'Conferma la lettura del riepilogo dimostrativo.',sel:'#bcTutorialCampaignDemo [data-tut-campaign-action]',task:id+'-confirm',campaignView:'section',campaignAction:'click',scroll:'center',gap:12,dialogueId:id+'.04'},
  {mode:'modal',title:'Anteprima terminata',body:'Puoi tornare indietro o uscire. Nessun progresso del capitolo viene registrato in questa anteprima.',campaignView:'done',dialogueId:id+'.05'}
 ];
 lessons['campaign-player']=campaignPreview('10',false);
 lessons['campaign-admin']=campaignPreview('11',true);
 window.BCTutorialFullLesson=fullLesson;
 window.BCTutorialLessons=Object.freeze(lessons);
 window.BCTutorialChapters=Object.freeze(chapters);
})();
