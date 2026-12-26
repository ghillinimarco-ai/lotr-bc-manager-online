# Step 24.8B — Resoconti narrativi delle battaglie ufficiali
26 dicembre 2026: 24.8A approvato (8/8). Sottopasso D13, cronache condivise.

- Ogni giocatore attivo può pubblicare facoltativamente un proprio resoconto di massimo 1500 caratteri su un incontro ufficiale online/offline con risultato definitivo nel ledger 24.7B2. Le due versioni sono indipendenti; nessuna doppia conferma per il testo. Un resoconto per autore e incontro, con identità derivata dal percorso, data server e conferma esplicita. Il testo viene normalizzato in un paragrafo, senza HTML interpretato. Nessun dato personale dovrebbe essere inserito. La pubblicazione è condivisa con tutti i membri attivi (anche osservatori) indipendentemente dal livello di visibilità delle compagnie.
- Nuovo percorso append-only `campaignNarrativesV1/cid/from/to/id/uid`; lettura secondo i permessi già applicati alle cronache, scrittura esclusivamente al giocatore partecipante con campagna attiva, risultato esistente, timestamp server, campi esatti, testo limitato. Nessuna modifica o cancellazione in questo sottopasso, neppure da admin. Replay identico idempotente. Il testo non modifica punteggi, regolamenti, compagnie, progressioni o audit condiviso. Campagne senza resoconti non richiedono migrazione.
- Cronache → Diario di gioco: dalla scheda risultato ufficiale si apre il modulo. Il resoconto compare come evento autonomo (autore, testo, data, incontro, PV, fonte, versione), filtrabile per tipo e partecipante. Gli incontri anteriori al ledger non ricevono resoconti retroattivi. Le campagne concluse e archiviate conservano in sola lettura i testi già pubblicati.
- Nessun APK, modifica main o pubblicazione ufficiale. Le sole regole Firebase di collaudo richiedono consenso esplicito dopo test emulatore; PWA isolata candidata dopo tale consenso.

## Checklist collaudo manuale
1. Aprire Cronache → Diario di gioco di una campagna attiva con risultato ufficiale confermato da entrambi. Solo i due giocatori dell'incontro possono aprire “Scrivi resoconto narrativo”; nessun modulo nelle amichevoli, bozze o risultati non confermati.
2. Scrivere un testo e provare a pubblicare senza conferma, poi con testo vuoto o soli spazi: nessuna pubblicazione. Confermare un resoconto valido: compare una sola voce con autore, data, incontro, PV e versione.
3. Dal secondo account aggiornare le Cronache e leggere il testo del primo; pubblicare il proprio resoconto. Entrambi vedono i due testi distinti, anche prima del dopobattaglia.
4. Aggiornare o rientrare da un altro dispositivo. Nessun duplicato, nessun modulo per l'autore che ha pubblicato. Testo con caratteri di markup visualizzato letteralmente, non interpretato.
5. Filtrare “Resoconto narrativo” e poi partecipante; il diario mostra i resoconti degli incontri in cui il partecipante è coinvolto; l'audit non mostra questi eventi.
6. Verificare che un risultato ufficiale offline con doppia conferma e regolamento versionato permetta lo stesso flusso. Il risultato e la classifica rimangono invariati.
7. Come altro giocatore o osservatore attivo, leggere i testi senza poter scrivere per l'incontro altrui; verificare anche la visibilità Riepilogo. Nessun dato privato aggiunto.
8. Concludere/archiviare una campagna di prova: i resoconti restano consultabili da entrambi; chi non ha pubblicato non può più farlo.
9. Regressione: provare classifica, audit, battaglie, dopobattaglia indipendente e armate personali. Nessun dato alterato dalla pubblicazione narrativa.
