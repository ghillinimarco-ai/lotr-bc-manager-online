# Step 24.8A — Cronache derivate, filtri e paginazione
26 dicembre 2026: 24.7C2 approvato (10/10). Primo sottopasso 24.8 (diario e audit condiviso). Narrazioni, notifiche e PDF seguiranno dopo collaudo; non sono esposte come operative.

- Nuova sezione Cronache nella navigazione campagna, consultabile da membri attivi autorizzati (anche osservatori) e in campagne archiviate. Diario: creazione, ingressi datati, risultati ufficiali finali del ledger già condiviso con punteggi originali della versione applicata, bonus/penalità solo approvati al momento decisione. Audit condiviso: pubblicazioni regolamento, proposte e decisioni distinte (dirette in un evento), chiusura forzata motivata. Il motivo resta visibile nell'audit condiviso come già nel registro 24.7C2; non è un audit amministrativo privato.
- Nessun nuovo record o scrittura: proiezione con ID derivati univoci per tipo/fonte, deduplica esatta, dati incoerenti bloccati, ordinamento data decrescente e ID stabile. Nessun evento inventato per operazioni senza data persistita (ritiri, espulsioni, nomine, cambi stato ordinari, progressioni e battaglie precedenti al ledger): saranno integrati quando esisterà registrazione autorizzata. Niente amichevoli, bozze, stanze, inviti, backup, roster, valori privati o email. Nessuna regola Firebase modificata.
- Filtri tipo/partecipante combinabili e paginazione locale 10 eventi; un solo caricamento dei registri già condivisi per visita/aggiornamento. Cambio pagina o filtro verifica nuovamente accesso e connessione, senza listener in background o duplicazione dei dati persistenti; non è paginazione server e non riduce il download iniziale. Snapshot temporaneo in memoria scartato uscendo, aggiornamento manuale. Valutazione carico e paginazione server in 24.13.
- Test di dominio integrati nella suite classifica e browser a due client su emulatore. Nessun APK, main o produzione.

## Collaudo manuale
1. Aprire Cronache di una campagna esistente: ingresso/fondazione con date, nessun errore. Verificare anche campagna nuova.
2. Verificare un risultato ufficiale su entrambi i dispositivi prima/dopo dopobattaglia: una sola voce, PV e punti campagna/versione originali. Amichevoli e bozze escluse.
3. Registrare bonus/penalità a un altro giocatore: voce nel diario solo approvata. Proporre rettifica propria: audit sì, diario no; approvare/rifiutare da secondo admin e verificare esiti e date.
4. Pubblicare una nuova versione del regolamento: audit con autore, data e V; nessuna modifica dei punteggi storici. Controllare motivazioni nell'audit, non nel diario.
5. Filtrare per tipo e partecipante, anche combinati; provare risultati zero, cambio vista, reset filtri con Aggiorna.
6. In campagna con più di 10 eventi, navigare avanti/indietro; ordine cronologico, nessuna duplicazione, max 10 per pagina. Aggiornando riportarsi alla prima pagina.
7. Come giocatore semplice/secondo account, consultare entrambe le viste; nessuna azione amministrativa o dato privato (email, note, schede riservate). Se offline, richiesta di nuovo accesso/aggiornamento.
8. Concludere forzatamente/archiviare una campagna di prova: audit chiusura con motivo, cronache storiche in sola lettura; rientrare da altro dispositivo. Regressione classifica, battaglie, gestione e storico personale.
