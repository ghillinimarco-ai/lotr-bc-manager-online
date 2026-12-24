# Step 24.7B1 — Regolamento classifica condiviso e versionato
24 dicembre 2026: 24.7A approvato (7/7). Suddivisione 24.7B in configurazione/snapshot (B1) e ledger risultati definitivi/classifica (B2).

- In Gestisci campagna > Regolamento classifica, tutti i membri attivi possono consultare la versione corrente e lo storico; solo amministratori attivi possono pubblicare in preparazione o in corso. Nessuna modifica in sospensione, conclusione o archivio.
- Punteggi 3/5 esiti, soglia maggiore, totale/media/migliori N, minimo partite, spareggi e politica punti alla sostituzione. I limiti del simulatore approvato restano invariati. Disabilitati i campi non rilevanti dal calcolo (canonizzati nel salvataggio).
- Una scrittura atomica pubblica una versione immutabile con sequence, autore, timestamp e aggiorna il puntatore. Il server impone validità campi, monotonia dei punti, spareggi distinti e avanzamento di una sola versione. Una modifica concorrente richiede rilettura; massimo tecnico 1000 versioni per campagna.
- Le nuove prenotazioni memorizzano l'identificativo immutabile della versione corrente, indicato nella scheda della battaglia. Le vecchie prenotazioni non vengono aggiornate. Se nessuna configurazione è stata pubblicata, non si inventa una versione retroattiva: gli incontri restano senza regolamento classifica e non attribuiscono punti in questa candidata. L'eventuale recupero di risultati storici richiederà uno specifico percorso verificabile e decisione esplicita.
- Non sono ancora pubblicati risultati né punti reali. Lo Step 24.7B2 collegherà il ledger a convalide ufficiali online/offline, con regole che ne verifichino l'origine. Lo Step 24.7C curerà statistiche, rettifiche e albo.
- Regole combinate e remote candidate test-only: nuovo percorso campaignRankingV1, snapshot sulla prenotazione; compattazione delle espressioni remote (stessa semantica, allowlist invariata) per il limite di 256 KiB. Regole di produzione invariate. Deploy remoto solo dopo CI/emulatori e autorizzazione esplicita.
- Nessun APK, nessuna modifica a main, PWA ufficiale o dati personali.

## Collaudo manuale (dopo pubblicazione autorizzata)
1. Amministratore: Gestisci campagna > Regolamento classifica, pubblicare versione 1 con cinque risultati, soglia 3 e vittoria maggiore 7. Verificare conferma, autore e data.
2. Uscire e rientrare da un altro dispositivo/account membro: consultare lo stesso regolamento; membro non amministratore e osservatore non possono pubblicare.
3. Provare una tabella incoerente e uno spareggio duplicato: salvataggio rifiutato, versione corrente invariata.
4. Preparare una battaglia ufficiale dopo avere pubblicato V1; verificare la versione 1 sulla scheda della prenotazione.
5. Pubblicare V2 con punteggi o ordinamento diversi. Verificare storico V1 invariato e incontro prenotato ancora V1 (anche dopo rientro). Completare l'incontro o annullarlo consensualmente, prenotare un nuovo incontro e verificare versione 2.
6. Due amministratori: aprire V2 su entrambi, pubblicare V3 da uno e tentare la modifica dall'altro senza aggiornare. Seconda pubblicazione respinta; dopo aggiornamento può pubblicare V4.
7. Campagna non configurata / incontro precedente a V1: nessuna versione retroattiva e nessun punto assegnato. Campagna conclusa: configurazione e storico consultabili ma non modificabili.
8. Regressione: simulatore 24.7A, battaglie amichevoli, dopobattaglia indipendente e storico, armate personali. Nessuna classifica reale ancora attiva.
