# Step 24.12N3B — API narrativa isolata

N3A approvato il 30 dicembre 2026. Questa candidata tecnica non abilita ancora la modalità narrativa ordinaria. Il Worker separato `lotr-bc-campaign-story-test` accetta solo il progetto e l'origine isolati, verifica l'identità Firebase e il marcatore di chiusura, e usa una seconda identità Firebase dedicata, senza privilegi amministrativi. Il servizio equipaggiamento rimane invariato.

API diagnostica: crea progetti sintetici, leggi, invito monouso 24 ore (hash conservato), adesione, revisione futura con verifica della revisione e ETag atomico, archiviazione senza cancellazione. Vista amministratore completa e giocatore progressiva o completa; nessun invito o UID esposto a chi non è autorizzato. La diagnostica è copiata esclusivamente nella candidata PWA isolata; non in APK o PWA ufficiale. Nessuna modifica alle compagnie, alle battaglie o alle campagne ordinarie. Nessuna immagine personale condivisa in questo sottopasso.

Limite: il controllo della revoca dell'account e l'ETag del record sono su radici distinte; il secondo controllo immediatamente prima della scrittura riduce, ma non elimina, la finestra di corsa. Non è una garanzia atomica tra revoca e salvataggio. Nessuna progressione o punteggio reale ancora abilitato. N3C tratterà l'integrazione con campagne, iscrizioni e schieramenti; N4 e N5 gli incontri e la progressione.

Gate: suite completa, verifica emulatore Auth/RTDB, bundle Worker, controlli sicurezza. Solo dopo esito positivo: predisposizione del Worker Free separato, identità dedicata, regole isolate e grant `testAccess/n` (non alterare `a`, `b`, `g`), verifica effettiva e collaudo con due account. Nessuna pubblicazione ufficiale, nessun servizio a pagamento. Stato: candidata tecnica, non ancora distribuita.

## Gate tecnico
Workflow [#162](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52760344677), commit `c5b7ef5741cbbf98739c4c2559282e552047f720`: 2031/2031 controlli, inclusi 15 locali nuovi e 33 API emulatore; 79/79 validazioni; browser multiplayer superato; audit 0 vulnerabilità. Bundle Worker verificato. Autorizzata la fase bootstrap del solo nuovo servizio, senza grant RTDB.

## Infrastruttura isolata — 30 dicembre 2026
- Worker separato `lotr-bc-campaign-story-test` creato, identità dedicata `YZaG9sswoyelzd9AWya45hXeGz62` e quattro binding confermati. [Bootstrap](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52760995727): verifica finale iniziale non JSON, senza ripetere la creazione. Quattro letture RTDB protette negate prima del grant. [Verifica successiva senza scritture](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52761388597) riuscita: GET 405, POST anonimo 401, origine estranea 403, OPTIONS 204. Il test live di accesso con due account rimane da eseguire.
- Regole `remote.rules.json` isolate pubblicate sulla console Firebase; confronto con versione precedente conferma esclusivamente la compattazione equivalente e la nuova radice narrativa; rilettura dopo ricarica identica alla candidata da 262121 byte (23 byte residui). Piano Spark confermato. Nessuna modifica alle radici dati esistenti o a `testAccess/a,b,g`.
- Grant `testAccess/n` non ancora inserito, in attesa di autorizzazione puntuale all'identità nuova. Candidata PWA #162, artefatto 18245615605 SHA-256 `4108f036c1c279d938d02fa3bc26b5fd37efae2a68c3c18d7aeb50aacb45572c`, verificato e preparato, non ancora pubblicato: revisione 71 resta attiva.
- Main verificato identico a `916b8880dfcd4d6c040ca89614429f9ba4b3aee5`. Nessuna produzione, nessun APK, nessun servizio a pagamento. N3B non ancora approvabile; completare il grant, pubblicare revisione candidata e verificare due account. N3C non avviato.

## Attivazione e pubblicazione candidata — 30 dicembre 2026
Marco ha autorizzato esplicitamente il grant. Dalla console del solo progetto `lotr-bc-campaign-test` è stato aggiunto `testAccess/n` con l'identità tecnica indicata sopra; confermato il valore persistito, senza alterare `a`, `b`, `g`. Non sono state modificate ulteriormente le regole. Artefatto #162 verificato SHA-256 e pubblicato sulla PWA isolata (accesso custom invariato), revisione **72**, deployment `appgdep_6b350c50d044819184bd47fce4bd6674` riuscito. Sorgente Site `9c0b47bfe915b1f33f91eef69bd4633dc070a9c3`. Il browser non autenticato è stato indirizzato al login del sito riservato: il test con due account Firebase spetta a Marco. Nessuna pubblicazione ufficiale, nessun APK, nessun costo attivato. Main verificato identico prima della pubblicazione. N3C non ancora avviato.

### Collaudo manuale candidato (8 test)
Aprire la PWA di prova su due dispositivi o profili browser separati; accedere rispettivamente con i due account Firebase autorizzati, poi aprire [diagnostica narrativa](https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/story-probe.html) su entrambi. Se viene chiesto il login ChatGPT, accedere al sito riservato prima dell'account applicativo.

1. [ ] A crea un progetto di esempio e vede tutti e sei i nodi; annotare ID.
2. [ ] B tenta di aprire l'ID prima dell'invito: accesso negato.
3. [ ] A genera invito, B lo accetta e vede solo il nodo iniziale, senza comandi amministrativi; il codice non è riutilizzabile.
4. [ ] Ricaricare entrambe le pagine e riaprire lo stesso ID: dati, ruoli e visibilità sono conservati.
5. [ ] A revisiona un finale futuro; il titolo del finale cambia per A, B non vede i rami futuri; la revisione dell'archivio aumenta.
6. [ ] A esegue Prova revisione concorrente: esattamente una modifica accettata, seconda rifiutata.
7. [ ] A crea secondo esempio ad albero completo, genera nuovo invito e B lo accetta: B vede tutti e sei i nodi, senza comandi admin. Il primo progetto è indipendente.
8. [ ] A archivia entrambi i progetti sintetici; riaprendoli risultano archiviati, senza comandi di modifica. Tornare all'app e verificare che compagnie e campagne ordinarie siano invariate.

Stato: candidata 72 pubblicata, collaudo manuale ancora da eseguire; approvazione N3B sospesa fino al suo esito.

## Revisione R1 — avvio smartphone
Segnalato blocco su «Verifica account…» della rev. 72. Correzione esclusivamente alla diagnostica isolata: bundle classic IIFE autonomo, inizializzazione Firebase Auth con persistenza esplicita e senza iframe di popup, accesso email/password esplicito se assente, timeout e watchdog visibile, passaggio diretto al Worker senza connessione RTDB dal browser, esclusione diagnostica dal fallback navigazione service worker della candidata. Il Worker mantiene tutte le verifiche di accesso, la UI non modifica compagnie o campagne. Compatibilità timeout HTTP tramite AbortController. Test browser mobile con rete intercettata e credenziali sintetiche. Nessuna modifica alle regole o ai Worker distribuiti. In attesa del collaudo CI e della candidata corretta.


### Chiusura tecnica R1 — candidata 73
- Commit applicativo `72696bf5f1be4124514056c50322e571a081e325`; correzione callback del test `cc2c898c0327c102d0303577fb2ec4b9809c0835`. Workflow #165 fallito esclusivamente nel nuovo test browser per arità callback di intercettazione; [workflow #166](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52771429955) completato con successo, audit npm 0 vulnerabilità. Nuovo test browser mobile sintetico passato: login, svuotamento password, operazione autenticata, logout, bundle indisponibile, origine errata, nessuna richiesta RTDB. Nessun dispositivo fisico collaudato dal test automatico; causa precisa del blocco precedente non dimostrata sul dispositivo.
- Artefatto ZIP SHA-256 `235e55b9b131550b38a16e0e46e9b0cfb35fa7d3effeb94337e8b5c7386b8767` verificato. Candidata 73 pubblicata esclusivamente su Site isolato, sorgente `74376760cee7a0105facc6c114123bb444667ecc`, deployment `appgdep_6b3517d48ee88191bf4e5bf67f0ba2e8` riuscito. Main invariato `916b8880dfcd4d6c040ca89614429f9ba4b3aee5`; nessun aggiornamento Firebase/Worker, nessun APK, nessuna modifica produzione.
- Ripetere apertura smartphone: https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/story-probe.html?r=73 ; se necessario aprire in Chrome e ricaricare. Accedere solo con credenziali test nell'app; confermare presenza pulsanti prima degli 8 test già indicati. N3B resta in collaudo; N3C non avviato.


## Approvazione definitiva N3B — 30 dicembre 2026
Marco conferma «ok funziona tutto e ho anche effettuato i controlli che avevi citato prima. possimao procedere». Revisione 73: apertura, accesso e creazione su smartphone confermati; gli 8 controlli manuali precedenti confermati. N3B definitivamente approvato. Autorizzato avvio N3C; non equivale ad approvazione N3 nel suo complesso né autorizzazione a pubblicare in produzione.
