# Step 24.10E — Incontri ufficiali collegati al calendario
28/12/2026. C+D approvati 11/11. Ramo feature/campaign-step24, main e produzione invariati.
## Perimetro
- Incontri ufficiali in campagne a turni esclusivamente da fixture corrente con due giocatori approvati. Nessuna sfida diretta fuori calendario; riposi non giocabili.
- Da calendario o Battaglie, entrambi i partecipanti possono proporre scenario standard, personalizzato condiviso o sorteggiato. Scenario obbligatorio per i turni, data identica a calendario, necessaria per offline; senza data solo online.
- Proposta e collegamento fixtures/game/link atomici, partecipanti in entrambe le direzioni, una sola proposta vigente per fixture, protezione concorrenza. Dopo rifiuto, ritiro o annullamento reciproco si può riproporre lo stesso appuntamento con nuovo ID, senza consumare un altro posto. Dopo il risultato non è possibile ripetere l'incontro.
- La data non è modificabile dopo il primo collegamento: proroghe e risoluzione degli incompleti saranno trattate in F. Se invito in attesa ha revisioni obsolete, rifiutare/ritirare e riproporre.
- Prenotazione con pubblicazione regolamento classifica obbligatoria per turni; congela versione, scenario concordato e revisioni effettive delle compagnie al momento della prenotazione, così il dopobattaglia precedente non rende inutilizzabile un incontro già concordato. Nelle campagne libere rimangono i controlli precedenti su revisioni dell'invito.
- Identico flusso ufficiale online/offline, lock reciproci e una sola prenotazione per compagnia. Conferma reciproca e ledger esistente, progressioni e ricevute indipendenti. Calendario mostra risultato condiviso da ledger e stato privato per partecipanti, altri membri vedono il collegamento o risultato senza dettagli privati. Aggiornamento del calendario su richiesta; lista inviti resta in ascolto.
- F: chiusura turni non vuoti, proroghe, incompleti, notifiche/cronache specifiche e gestione avanzata delle eccezioni. Non avviare campagne reali sulla candidata.
## Regole/test
Cloud e combined 257886 byte, remote 253886 byte (8258 residui), SHA256 14f3a571e384c34883e80a3eeb405ac2d1c5dced3a44854ff3fdb4269bf6a603. Regole di produzione intatte; suite completa obbligatoria. Le autorizzazioni successive (stanza, offline, ricevute) derivano soltanto da prenotazione valida; il link atomico non può essere sostituito dopo conferma. Nessun APK.
## Gate manuale dopo CI e deploy isolato
1. Crea/riapri una campagna a turni con due compagnie approvate; pubblica il regolamento classifica; apri il turno e crea due incontri (almeno uno con data futura).
2. In calendario avvia la proposta di uno degli incontri; verifica avversario/data bloccati, scenario obbligatorio. Verifica assenza di proposte generiche fuori calendario.
3. Il secondo account vede scenario/data e rifiuta; aggiorna calendario, riproponi lo stesso incontro; prova con entrambi i dispositivi, non devono comparire due proposte vigenti per lo stesso incontro.
4. Accetta e prepara: entrambe le compagnie impegnate, il secondo incontro non può essere prenotato contemporaneamente. Verifica lo scenario concordato.
5. Avvia battaglia ufficiale online da entrambi i dispositivi; doppia conferma, classifica e calendario con risultato. Non si può riproporre lo stesso incontro confermato.
6. Registra i due dopobattaglia separatamente, verifica revisioni e rilascio dei lock; punti non duplicati.
7. Prepara il secondo incontro con data per giocare offline; verifica le copie e scenario. Declara e convalida i risultati speculari; un solo risultato nel ledger dopo doppia conferma.
8. Registra i dopobattaglia offline, ricarica app: storico e classifica coerenti, nessun doppio conteggio, calendario sincronizzato su aggiornamento.
9. In un altro incontro di prova non ancora avviato, annulla consensualmente la prenotazione; aggiorna e riproponi stesso posto, senza duplicare slot.
10. Verifica riposo o giocatore non partecipante (se disponibile), nessuna azione di avvio, e regressione di una campagna libera/amichevole.
