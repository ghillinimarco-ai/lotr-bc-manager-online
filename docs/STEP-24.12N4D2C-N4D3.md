# Step 24.12N4D — API e interfaccia amministrativa (candidata in verifica)

Prerequisiti: N4D1, N4D2A, N4D2B. Le quattro nuove azioni HTTP richiedono il gate isolato `STORY_RESOLUTION_ENABLED` oltre alle capacità active/offline/online e membership. Le richieste sono a campi esatti, revisione obbligatoria, identificativo dell'incontro (null soltanto per esclusione senza coppia), motivazione e limiti. Budget ponderato: 15 unità per mutazione amministrativa; non aumentato il limite giornaliero. Verifica autorità, account, CAS e prove reali invariati.

- Riprogrammazione e sostituzione di un incontro non ancora avviato: archiviano il precedente abbinamento e consensi, liberano le copie, riaprono lo slot per nuova proposta e nuovi consensi; non introducono un calendario in questo step.
- Esclusione o punteggio amministrativo: non simulano battaglie, non attribuiscono XP/influenza, non modificano le copie. Nei casi già avviati ma senza esito ufficiale, preservano le dichiarazioni offline; online sigillano la stanza mediante CAS prima della scrittura campagna. Una stanza con doppia conferma non può essere scartata. Un conflitto fra i due CAS può lasciare la stanza sigillata: ricaricare e ripetere l'operazione autorizzata; il sigillo è durevole e la risoluzione non viene duplicata.
- Spareggio: nuovo slot ufficiale, stessi vincoli e stesso motore; cap configurato e fallback. Le coppie archiviate per esclusione rimangono conservativamente conteggiate nel controllo pianificazione N4A; non si superano i limiti impostati. Se una coppia non è disponibile, l'amministratore può escludere lo spareggio e applicare il fallback. Da rivalutare prima della release definitiva.
- Nodo concluso: esito e aggregazione derivati, non avanzamento effettivo dell'albero (step successivo). Il dopobattaglia ufficiale resta indipendente.
- UI: riepilogo punti e stati, azioni solo admin con conferma esplicita, audit motivazioni e storico riprogrammazioni, punti amministrativi consultabili; nessun ramo futuro rivelato ai giocatori con visibilità progressiva.
- Nessuna modifica delle regole Firebase, nessuna distribuzione in produzione; schema 4 richiede il gate anche in lettura. Non disabilitare il gate dopo scritture schema 4 senza strategia compatibile.

Verifiche locali: 149/149 test narrativi mirati. Nuovo test interfaccia smartphone con handler reale e CAS sintetico, da eseguire in CI (Chromium locale non installato correttamente). Suite completa e pubblicazione isolate ancora da verificare. 

Link di collaudo da utilizzare dopo pubblicazione: https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/?narrative-preparation=1


## Candidata pubblicata — 31 dicembre 2026

- Commit applicativo `df4553e41fd570128e9b165c35d2758fd5d659b6`; main invariato `916b8880dfcd4d6c040ca89614429f9ba4b3aee5`.
- Workflow generale [#199](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/53045293545) concluso con successo: 653/653 test dominio campagne, 106/106 verifiche API narrative su emulatore, validazione codice, zero vulnerabilità, test grafici mobile reali online/offline e risoluzione superati.
- Worker isolato [distribuzione](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/53045867602) riuscita: cinque gate attivi, quattro secret conservati, nessuna modifica alle regole Firebase.
- PWA isolata revisione **78**, pubblicazione verificata, SHA256 ZIP `93fc5746b5e96ffbce51bfcd63d3a0addb38f7f34b268e2c89a9941b445970c9`. Link con parametro obbligatorio per ambiente test: https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/?narrative-preparation=1
- Nessuna modifica alla PWA ufficiale o APK. N4D in attesa di collaudo manuale, non ancora approvato.

### Checklist manuale

Preparare una campagna narrativa di prova con due giocatori Bene/Male, fondatore anche giocante, ripetizione coppie consentita, limite giocatore sufficiente. Per spareggi usare un nodo da una battaglia e criterio punti vittoria, pareggio con spareggio, massimo 1 o 2, fallback amministrativo. Per diverse politiche usare campagne separate o progetti duplicati. Tenere conto del budget giornaliero e delle chiamate ponderate, senza forzare retry.

1. [ ] Creazione narrativa ancora presente, accesso a campagne esistenti, riepilogo nodo e ruoli.
2. [ ] Riprogrammazione motivata di incontro prenotato: archiviazione e rilascio, nuova proposta e due consensi.
3. [ ] Sostituzione motivata: riapertura dello slot, niente vecchi consensi riutilizzati.
4. [ ] Esclusione motivata di incontro riservato: contatore esclusi, nessuna ricompensa, copie libere.
5. [ ] Esito amministrativo con punteggio Bene/Male: contatore e aggregazione corretti; nessun XP, influenza o dopobattaglia.
6. [ ] Pareggio ufficiale: dopo tutti gli esiti compare spareggio, nuovo incontro ufficiale con nuova prenotazione; completare dopobattaglia originali prima di avviare lo spareggio.
7. [ ] Risultato decisivo dello spareggio: nodo concluso coerentemente e nessun nuovo slot; dopobattaglia reali indipendenti.
8. [ ] Pareggio dopo massimo spareggi o tutti esclusi: decisione amministrativa motivata dove prevista, senza falso risultato.
9. [ ] Giocatore non admin non vede comandi; risultato amministrativo leggibile, aggiornamento su entrambi i dispositivi.
10. [ ] Battaglia avviata senza doppio risultato: esclusione motivata, nessuna ricompensa; se già doppio risultato ufficiale, non è più escludibile. Ricaricamento senza duplicazioni.
11. [ ] Regressione Libera/A turni e isolamento delle copie personali; navigazione leggibile su smartphone.

La scelta del ramo è determinata, ma l'avanzamento e rivelazione del nodo successivo non sono ancora implementati (step seguente).

## Approvazione definitiva N4D
31 dicembre 2026: il collaudatore conferma «Tutti e 11 i test dello Step 24.12N4D superati. Step approvato. Procedi con il prossimo step.» N4D chiuso, revisione PWA isolata 78. Si avvia N5. Produzione invariata.
