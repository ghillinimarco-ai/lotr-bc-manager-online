# Step 24.12N1 — Modello narrativo e validazione del grafo locale
30 dicembre 2026. E definitivamente approvato (3/3 E2); riferimento progettuale [N0](STEP-24.12N-PROGETTAZIONE-CAMPAGNE-NARRATIVE.md). Main 916b8880dfcd4d6c040ca89614429f9ba4b3aee5; sviluppo 21fed84d0f87a8abd13643ab0df68d54238c7fd7; candidata precedente 67.

## Perimetro
Modulo puro `www/js/campaign-narrative.js` utilizzato in Node e browser. Non importa SDK, non tocca account, storage, roster, campagne o regole, non crea partite. La modalità narrative non è ancora attivabile nel repository cloud: N2 editor, N3 backend/autorizzazioni/schieramenti, N4 incontri/aggregazione/pareggi/eccezioni, N5 percorso condiviso, N6 regressione. Nessun APK o deploy ufficiale.

## Schema locale v1
Manifest format bc-campaign-narrative-project, version 1 (schema), revision intera crescente (versione progetto), title, visibility full/progressive, root, nodes. Identificatori stabili, posizioni intere, titoli e introduzioni testuali; finale good/evil/neutral senza collegamenti. Incontro: numero totale battaglie, abbinamenti free/manual/random, limite per giocatore, ripetizione coppie, aggregazione wins/narrativePoints/victoryPoints, tie branch/extraBattle/admin. Spareggi maxExtra e fallback branch/admin; collegamenti good/evil e draw soltanto quando necessario, testi esito omologhi. Scenario standard indice 1–18, custom snapshot canonico col motore esistente e revisione, manual/random secondo futuro regolamento congelato alla prenotazione; opzione override per fixture. rulesText descrittivo, non nuovo automatismo. Asset integrato da allowlist, none o riferimento locale digest SHA-256 (nessun dato immagine, URL o condivisione). Le tabelle punti narrativi 3/5 esiti sono distinte dalla classifica e validate come valori non decrescenti, soglia maggiore configurabile; default proposto nel modello dimostrativo 0/1/3, vittorie come aggregazione predefinita. Il modello non calcola esiti di battaglie in N1.
Grafo DAG: radice unica incontro, ID univoci, nessun link mancante/ciclo/orfano, tutti i percorsi finiscono; convergenza e successori condivisi ammessi. Normalizzazione canonica senza mutare input. Revisione attiva consecutiva con percorso ordinato fornito dal chiamante: nodi raggiunti e non futuri immutabili, non riattivare rami saltati, nuovi nodi solo futuri. L'autorità del percorso e il congelamento transazionale sono obbligo N3, non attestati dalla validazione locale.
Limiti iniziali proposti: 64 nodi, 1–40 battaglie/incontro, 1–5 spareggi, 1–N battaglie per giocatore, 256 KiB progetto, 32 KiB scenario e <=999 PV per ruolo, 80 caratteri titolo, 1500 per ciascun testo narrativo, posizioni ±10000, punti narrativi -99…99. ID 1–64 caratteri ASCII sicuri. Limiti tecnici da verificare N3 (quote, schema fisico, regole); nessuna promessa di capacità o storage gratuito.

## Collaudo
69/69 unit test locali Node: inclusi grafi validi/invalidi, scenari, asset, versionamento, bounds e indipendenza. Workflow invariato: nuovi percorsi e test grafico trasversale selezionano full in modo conservativo. Laboratorio N1 solo nella candidata isolata tramite prepare-remote-preview, con CSP connect-src none, senza SDK, account o storage. Eseguibile offline dopo apertura; non precache di ricarica offline in N1. Test Playwright aggiunto ai controlli già esistenti: 10 esempi fittizi, esecuzione offline, nessuna richiesta esterna o storage, validazione JSON errato e reflow. Candidata 67 invariata fino al successo.

## Esito tecnico N1
- Commit applicativo `6784ee55bb740da6c996defc53a75eb4bf6b0fae`; [workflow #153](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52648675330) full riuscito, 1882/1882 controlli numericamente riportati (69 nuovi di N1, 383 dominio campagne), 75/75 validazioni, 40 reflow e grafica a due client superati, laboratorio 10/10 casi eseguiti offline con controllo assenza richieste esterne e storage, 0 vulnerabilità npm. Deploy ufficiale saltato.
- Artefatto ZIP `18197693089` verificato (hash modulo e 3 file laboratorio, SW, isolamento Firebase). Differenze da candidata 67 solo questi quattro nuovi file, SW versionato, icone PNG rigenerate pixel identici; app esistente invariata. Candidata privata **68** pubblicata; main, Firebase, Worker, APK e PWA ufficiale invariati. [Laboratorio N1](https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/narrative-lab.html).

## Collaudo manuale N1 (attesa approvazione)
- [ ] 1. Aprire il laboratorio, caso 1: progetto valido, 3 incontri/3 finali, 8 collegamenti e tre metodi di aggregazione; caso 2: percorso lineare valido.
- [ ] 2. Casi 3–7: rifiuto ciclo, nodo isolato, destinazione mancante, duplicato e assenza ramo pareggio; messaggi comprensibili.
- [ ] 3. Casi 8–10: futura accettata, raggiunto e non seguito rifiutati.
- [ ] 4. Dopo caricamento disattivare rete, premere Esegui tutti i 10 casi: 10/10. Riattivare rete; nessuna richiesta di login Firebase o modifica dei dati. Non serve ricaricare in offline.
- [ ] 5. Rientrare nell’app privata: campagne libere/a turni e grafica approvata inalterate (controllo rapido, non ripetere collaudi precedenti).
Non procedere a N2 prima dell'approvazione manuale.

## Approvazione definitiva N1 — 30/12/2026
Marco conferma tutti e 5 i test manuali superati, approva N1 e autorizza N2. Candidata 68 approvata. Non ripetere i collaudi dedicati N1. Prima di implementare la grafica importante N2 viene presentata una proposta visiva separata, non modificando la candidata.
