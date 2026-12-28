# Step 24.11B — Trasferimento proprietà e compattazione conservativa
28 dicembre 2026. A approvato. Specifiche E06, A01–A02 e matrice privilegi: soltanto il titolare corrente può trasferire. Nessun sistema a pagamento e nessuna modifica produzione.

## Implementazione
- In gestione partecipanti, il fondatore corrente può trasferire la proprietà a un altro amministratore attivo già nominato, in preparazione o in corso. Motivazione obbligatoria e conferma esplicita; trasferimento immediato (non è una richiesta di accettazione). Il destinatario deve essere già amministratore, anche al termine dell'aggiornamento atomico; no accesso se account chiuso, no auto-trasferimento. Regole server verificano proprietà, stato, nuovo titolare e record storico collegato; non consentono scrittura separata, replay, cancellazione o riscrittura dello storico.
- Il precedente fondatore conserva ruolo e compagnia, ma perde i privilegi esclusivi del titolare; il nuovo titolare può revocargli l'amministrazione. Un ex fondatore organizzatore non giocatore può ora ritirarsi senza alterare i contatori giocatori/osservatori. Regole sui lock, stato, revoca e motivazione del 24.11A preservate. Nome del fondatore corrente in Gestione; creazione originaria conservata nel diario mediante il primo evento, trasferimenti con autore/destinatario/data/motivazione e collegamento precedente nell'audit/PDF.
- Non sono ancora implementate rettifiche, deleghe puntuali, sostituzioni o cancellazione definitiva. Trasferimenti esclusi nelle campagne concluse/archiviate; nessun dato pregresso riscritto.
- Compattazione booleana sulle regole isolate: rimozione parentesi logiche ridondanti, fattorizzazione soltanto di prefissi AND identici tra rami OR contigui, deduplicazione congiunti identici già verificati. Atomi (percorsi, confronti, regex, stringhe, chiamate e negazioni) opachi, ordine dei controlli distinti conservato; verifica inversa locale, tavole di verità, test emulatori completi e allowlist esattamente invariata. Regole remote 261070 byte, 1074 residui; serve ulteriore recupero di margine prima delle rettifiche/deleghe. Nessuna modifica a database.rules.json produzione.

## Gate manuale B
1. Crea una campagna con fondatore non giocatore e secondo account giocatore: Trasferisci proprietà assente prima della nomina admin.
2. Nomina il secondo account admin: controlla che il trasferimento sia riservato al fondatore e richieda motivazione e conferma.
3. Trasferisci; aggiorna entrambi i client: verifica nuovo fondatore, precedente admin, compagnie/inviti/contatori invariati.
4. Verifica che il precedente fondatore non possa più nominare/revocare admin, trasferire o archiviare; il nuovo può nominare/revocare e il proprio ritiro è bloccato.
5. Revoca il ruolo del precedente fondatore organizzatore, fallo ritirare e verifica accesso negato, contatori invariati e storico conservato.
6. Verifica diario originario e audit/PDF del trasferimento: autore, destinatario, data e motivazione; nessuna modifica ai risultati.
7. Con campagna conclusa verifica che il trasferimento non sia disponibile e soltanto il nuovo fondatore possa archiviare.
8. Verifica una campagna già esistente e battaglia amichevole, modalità offline o ufficiale senza alterazioni.
