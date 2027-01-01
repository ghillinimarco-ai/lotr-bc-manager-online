# Step 24.12N7A–B — navigazione e sottomenù Libera/A turni

Proposta approvata da Marco. N7A: resolver condiviso di navigazione per ruolo, modalità, stato e delega, esclusivamente di presentazione. 87 verifiche mirate locali superate. N7B: applicazione alle campagne Libere e a turni: Compagnia è la destinazione personale unica; Gestione è riservata agli amministratori; Convalide delegate si presenta soltanto quando applicabile; Incontri include il calendario consultabile, Gestione conserva gli strumenti amministrativi. Regolamento, scenari e partecipanti consultabili in Panoramica. Il motore narrativo non è modificato in questo sottopasso.

Test browser esistenti aggiornati ai percorsi, senza rimuovere i controlli funzionali. CI completata con successo; candidata isolata pubblicata, collaudo manuale in attesa di Marco. Nessuna modifica alle regole Firebase, al Worker, alla produzione o agli APK.

## Collaudo manuale — candidata isolata revisione 82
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


## Esito 1 gennaio 2027
- Prima CI: test grafico interrotto per mancata navigazione del secondo client da Panoramica a Incontri dopo il controllo dei menu. Corretto il solo harness, mantenendo le asserzioni.
- Commit candidato: `73d5d8181ab4fe4f53187935124e2b6ae4ba4acb`; [workflow completo](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/53150465494) successo.
- 2488/2488 controlli automatici numerati (incluse 87 prove N7A e 119 verifiche API narrative); 81/81 validazioni codice. Test grafico multiplayer e diagnostica narrativa mobile superati; audit npm zero vulnerabilità.
- Artefatto ZIP verificato SHA256 `b009f2143360c7be248dc2bf14ebfd2c8c1a10bb9cc2a32e22694f6cba41d7e1`; service worker identificato dal commit candidato, configurazione Firebase isolata immutata.
- [PWA isolata](https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/) revisione 82, deploy riuscito. In attesa di collaudo manuale N7A–B prima di N7C. N7D resta il collaudo finale multiprofilo.

## Approvazione definitiva
Marco ha confermato 12/12 test manuali superati, N7A e N7B approvati e N7C autorizzato. Revisione 82 approvata.
