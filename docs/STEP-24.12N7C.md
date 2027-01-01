# Step 24.12N7C — navigazione narrativa integrata
N7A–B approvati da Marco con 12/12 test manuali. N7C usa il resolver condiviso senza modificare il motore narrativo, le API, le prenotazioni, le regole o la persistenza. La barra illustrata della modalità campagne è condivisa con le campagne Libera/A turni; il profilo non giocante non vede Compagnia, il giocatore semplice non vede Gestione. Convalide è disponibile soltanto per una delega puntuale risultante dalla proiezione autorizzata. Nessuna classifica/notifica narrativa fittizia.

Destinazioni canoniche: Panoramica (stato, partecipanti consultabili, ritiro), Compagnia (fondazione, importazione con convalida indipendente, copia, export, sostituzione personale), Incontri (prenotazioni, consensi, battaglie e dopobattaglia), Percorso (mappa, nodi, finale e prosecuzione), Cronache (passaggi, collegamenti agli incontri passati e audit autorizzato), Gestione (partecipanti, inviti, convalide, calendario amministrativo, eccezioni, regole/progetto e proprietà), Convalide delegate. Le transizioni tra sezioni usano l'ultima proiezione verificata senza nuovo consumo del budget Worker; Ricarica e le operazioni esistenti verificano lo stato aggiornato. In una sottopagina resta il ritorno alla sezione d'origine; la barra non interrompe una battaglia o una procedura in corso. N7D resta il collaudo multiprofilo finale, compresi cambio ruolo/revoca e focus.

Verifica locale: 113/113 test mirati, sintassi JS/Python. Browser locale non disponibile perché il binario Chromium non è installato; collaudi grafici eseguiti tramite CI prima della pubblicazione.

## Checklist manuale (dopo esito CI e pubblicazione candidata isolata)
1. Campagna narrativa aperta dalla home unica: barra illustrata, titolo, ruolo, una fila scorrevole, uscita.
2. Fondatore/giocante: Compagnia più Gestione, nessun duplicato personale in Panoramica/Gestione.
3. Fondatore non giocante, amministratore e osservatore: menu secondo ruolo effettivo, nessuna classifica/notifica narrativa.
4. Compagnia: fondazione, import JSON, anteprima, stato e convalida distinta. Nessuna autoapprovazione.
5. Convalide delegate: solo richiesta effettiva, rientro sicuro dopo decisione/revoca verificata.
6. Incontri: proposta libera, consensi, prenotazione, avvio online/offline, annullamento, risultati e dopobattaglia, incluso arretrato.
7. Gestione: avvio, inviti, partecipanti, convalide altrui, abbinamenti manuali/casuali, decisioni motivate.
8. Percorso: mappa illustrata, nodi cliccabili, rivelazione progressiva; modifica/esportazione progetto soltanto in Gestione autorizzata.
9. Cronache: passaggi narrativi, risultati storici, collegamenti e audit amministrativo.
10. Finale: consultazione percorso, conclusione amministrativa dopo i dopobattaglia, ritorni coerenti, nessun menu duplicato.
11. Smartphone/tablet: navigazione una fila, scorrimento/rotazione, rientro dalle sottopagine e ricarica.
12. Regressione: Libera/A turni mantengono N7A–B approvati e dati inalterati.
