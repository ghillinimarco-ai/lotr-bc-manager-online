# Step 24.12N3C2B2 — trasporto autenticato di preparazione
30 dicembre 2026 — B1 approvato dall'utente.

## Candidata tecnica (non pubblicata)
- API POST /v2/narrative con autenticazione del progetto isolato, verifica account e marker, origine esatta, schema richieste chiuso, dimensione massima, risposte senza errori interni e cache disattivata.
- Creazione idempotente, elenco privato, inviti generati sul server con digest separato, ingresso tramite codice, revoca, versionamento progetto, proposta/ritiro/revisione, copia propria, nomina/revoca amministratore mediante repository privato ETag.
- Il server costruisce le compagnie nuove secondo i preset effettivi PR/PRU, ORO e BW/B dell'app: 38 fazioni. Riproduce il preset iniziale con tre schede eroi vuote, truppe predefinite, zero influenza, oro iniziale, equipaggiamento base se previsto. Non completa la successiva designazione dei tre eroi; non accetta campi XP/risorse dal client. Catalogo rigenerabile e verificato dai test.
- L'origine existing rimane nel repository interno; non esposta via HTTP finché non sarà definito il validatore dei profili e della provenienza. Non si presume che un JSON importato sia una prova di progressioni legittime.
- Nessuna attivazione di /v2/narrative: flag STORY_MEMBERSHIP_ENABLED assente, default 404. Nessuna pubblicazione Worker, PWA, APK o Firebase. /v1/story invariato.
- Non ancora operativi: gestione completa eroi/compagnie già avviate ed importazione, verifica chiusura account di terzi e azioni amministrative del ciclo di vita (ritiro, espulsione, trasferimento, deleghe), avvio/risultati ufficiali e interfaccia. Non dichiarare conclusa N3.

## Verifiche
- Test locali mirati membership/repository/API: 48/48.
- Bundle Worker esbuild: riuscito.
- Test con adapter HTTP + reale persistenza ETag nell'emulatore aggiunti alla suite narrativa.
- CI di regressione riuscita sul commit 94c516e3ec029013610ca09e96cb543e6ae52d0a (run 52813136915): 2115/2115 controlli automatici, 79/79 validazioni codice, 78/78 controlli namespace narrativo, multiplayer a due client superato, zero vulnerabilità npm; deploy ufficiale saltato. Nessun collaudo manuale richiesto per questa API disattivata.
