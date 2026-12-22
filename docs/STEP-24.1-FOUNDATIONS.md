# Step 24.1 — Fondamenta tecniche (candidata)
Base main 916b8880dfcd4d6c040ca89614429f9ba4b3aee5; v25 e1d44471bb95e3f7a6177315fc588bd2ece108c6. Main differisce solo in tre documenti.
Autorizzazione 22/12/2026, issue #42. Nessun deploy o cambio regole produzione.

## Implementazione isolata
- src/campaign-core.mjs: versioni, stati base, ammissione, proposta/conferma revisionata, decisione conflitti e chiave cache isolata per UID/campagna/compagnia. Non incluso nel bundle runtime: nessun percorso campagna visibile.
- tests/campaign: regole MINIME di fattibilità, generate deterministicamente, config dedicata, namespace demo-bc-campaign, loopback. Non distribuire: database.rules.json di produzione e firebase.json invariati.
- scripts/test-campaign-core.mjs: 33 test locali superati.
- scripts/test-campaign-rules.mjs: 42 verifiche superate sul vero emulatore RTDB 4.11.2 con firebase-tools 14.19.1, fixture sintetiche e token mock. Accesso verificato/non anonimo e membership; isolamento tra campagne e proiezioni; lock atomico di due compagnie; conferma stessa revisione e immutabilità; marker applicazione, revisione e rilascio atomici; capienza concorrente; revoca vecchio token tramite marker di chiusura account.

## Riproduzione
Da root repository dopo npm ci:
    node --test scripts/test-campaign-core.mjs
    node tests/campaign/generate-rules.mjs
    npx --yes firebase-tools@14.19.1 emulators:exec --config tests/campaign/firebase.json --only database --project demo-bc-campaign "node scripts/test-campaign-rules.mjs"

Eseguire anche regressioni esistenti, test backup su demo-bc-backup e audit nella CI. Workflow APK ufficiale mantiene pubblicazione solo main; il trigger temporaneo della candidata #26 è stato rimosso dopo il collaudo. VersionCode crescente da run_number.

## Decisioni tecniche e confini
- Il prototipo prova aggiornamenti multi-path atomici validati in regole tramite newData.parent(); nessuna concessione di scrittura/lettura ai nodi genitore.
- Lock e match stanno vicino in un sottoalbero di controllo; anagrafiche, schede complete, proiezioni intermedie e audit restano separate. La posizione fisica definitiva sarà raffinata con i flussi delle fasi successive.
- Il risultato finale deriva da due conferme della stessa revisione. Il marker/revisione/rilascio è prova di consistenza, NON ancora applicazione delle ricompense al roster reale; dovrà essere collegato atomicamente all'effettivo nuovo stato della compagnia in 24.6.
- L'ammissione dimostra l'ultimo posto assegnato atomicamente; i partecipanti/eligibilità sono fixture amministrate dal test, non un sistema reale di inviti. Il contatore sintetico parte da 19; non contiene un roster completo di 19 membri.
- Non sono implementati: creazione campagne, membership reale, intermedio e proiezioni coerenti, scadenze/revoche inviti, deleghe, trasferimento proprietà, privacy/cancellazione e pulizia dei riferimenti, annullamento/rilascio consensuale, schema e validazione del roster, persistenza cache/bozze, MVP/istanze regole, integrazione rooms, visualizzazione campagna. Sono gate delle rispettive fasi, non garanzie già dimostrate.
- Le suite non provano anti-cheat dei dadi, né quote/throughput di Firebase reale; misurare prima di abilitare campagne. Nessuna risorsa cloud creata.
- La capacità di eseguire aggiornamenti critici con regole RTDB è dimostrata sul caso isolato: Go per costruire la prossima fase dopo approvazione candidata, non Go per produzione.

## Checklist candidata APK (nessuna funzione campagna esposta in 24.1)
1. Installazione sopra v25 senza disinstallare; armate, foto e preferenze conservate.
2. Avvio offline, selezione compagnia e gestione locale come prima.
3. Account personale: sessione/profilo preesistenti e apertura impostazioni.
4. Backup e sincronizzazione di prova invariati.
5. Multiplayer normale: invito/ingresso e recupero stanza, account/ospite; nessun menu campagna attivo.
6. Tutorial 1–9 e menu esistente invariati.
7. Riavvio e persistenza delle modifiche locali. Nessun prompt di migrazione o perdita dati.

Candidata APK 1.0.26 approvata da Marco (7/7) il 22/12/2026. Per gli step successivi, collaudo ordinario PWA prima e APK solo ai nodi critici; nessuna pubblicazione ufficiale o nuove regole Firebase autorizzate.
