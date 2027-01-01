# Step 24.12N7A–B — navigazione e sottomenù Libera/A turni

Proposta approvata da Marco. N7A: resolver condiviso di navigazione per ruolo, modalità, stato e delega, esclusivamente di presentazione. 87 verifiche mirate locali superate. N7B: applicazione alle campagne Libere e a turni: Compagnia è la destinazione personale unica; Gestione è riservata agli amministratori; Convalide delegate si presenta soltanto quando applicabile; Incontri include il calendario consultabile, Gestione conserva gli strumenti amministrativi. Regolamento, scenari e partecipanti consultabili in Panoramica. Il motore narrativo non è modificato in questo sottopasso.

Test browser esistenti aggiornati ai percorsi, senza rimuovere i controlli funzionali. Verifica CI e collaudo manuale da completare prima della pubblicazione/approvazione rispettivamente. Nessuna modifica alle regole Firebase, al Worker, alla produzione o agli APK.

## Collaudo manuale previsto (solo dopo CI e candidata isolata)
1. Fondatore/giocatore: Compagnia e Gestione entrambe visibili, ruolo combinato, una sola fila.
2. Giocatore semplice: Compagnia e Incontri, non Gestione; consultazione partecipanti, regole e scenari dalla Panoramica.
3. Organizzatore/fondatore non giocante e osservatore: Compagnia assente; Gestione soltanto per amministratore autorizzato.
4. Panoramica senza scheda, iscrizione, storico personale duplicati; iscrizione e stato in Compagnia.
5. Compagnia: schede, equipaggiamento, storico, export e rientro; rettifiche/sostituzioni personali senza duplicati.
6. Gestione: inviti, ruoli, approvazioni altrui, regole, organizzazione, proprietà/archivio secondo ruolo.
7. Convalida delegata: richiesta esplicita, scheda limitata, nessuna autoapprovazione; rientro sicuro dopo decisione.
8. A turni: calendario in Incontri, configurazione e decisioni in Gestione, proposta e avvio incontro autorizzati.
9. Notifiche: destinazione canonica e rientro, nessuna funzione amministrativa non autorizzata.
10. Campagna conclusa/archiviata: consultazione e storico; sole operazioni autorizzate; nessuna regressione libera/turni.
11. Smartphone/tablet: fila orizzontale, scorrimento, titoli leggibili, pulsante selezionato e uscita.
12. Narrative: precedente comportamento intatto; N7C sarà dedicato alla nuova navigazione narrativa.
