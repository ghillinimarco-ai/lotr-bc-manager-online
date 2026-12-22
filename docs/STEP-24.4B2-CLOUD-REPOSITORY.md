# Step 24.4B2 — Repository cloud e ponte grafico

Il repository canonico `campaignCloudV1`, l'indice privato per account `campaignIndexV1` e i percorsi `campaignFriendlySessionsV1` / `campaignFriendlyRoomsV1` sono integrati nel banco Auth + RTDB. Nessuna campagna nel nuovo test viene creata con privilegi amministrativi dell'emulatore: fondatore, invitati e revisori sono normali account verificati creati dall'SDK.

## Funzioni collaudate
- Creazione, indice personale, invito condivisibile con numero di utilizzi e scadenza, iscrizione diretta atomica; due contendenti per l'ultimo posto non possono superare il limite. Organizzatore non giocatore, fondatore giocatore, osservatori (contatore separato con tetto tecnico 20), più amministratori.
- Approvazione facoltativa, rifiuto motivato e nuova iscrizione a revisione successiva, auto-approvazione esclusa quando richiesta la revisione amministrativa. Il fondatore giocatore può nominare un altro admin per la propria approvazione.
- Visibilità riepilogo/intermedia/completa, roster privato non enumerabile, fotografie e note rimosse dalla copia generata dall'SDK. Ritiro/espulsione liberano un posto e revocano gli accessi, storico di stato conservato.
- Recupero con un'app Firebase separata autenticata con le stesse credenziali nell'emulatore. Sfida con i partecipanti effettivi della campagna appena creata e le loro compagnie approvate: nessuna fixture di autorizzazione. Risultato definitivo temporaneo, roster cloud immutato.
- Le regole riconoscono l'identità personale verificata, verificano le transizioni e le revisioni e separano il gameplay dal roster. Non calcolano lato server la legalità né il rating dell'armata: il riepilogo proviene dal motore client, da verificare nel flusso grafico e da sottoporre a revisione se prevista. Nel test SDK il rating è sintetico.

## Ponte grafico
`campaign-friendly-bridge.js` usa un MessageChannel con un insieme chiuso di operazioni di una singola stanza già autorizzata. Non accetta percorsi Firebase, token, modifiche del roster o salvataggi del genitore. `campaign-friendly-mount.js` monta lo stesso motore in iframe a origine opaca con CSP senza rete; il genitore gestisce la connessione. `online-lobby.js` accetta una sessione amichevole soltanto nel contenitore isolato, nasconde inviti ordinari, e converte l'ID del risultato esclusivamente nella copia in memoria per consentire il dopobattaglia esistente. Il percorso personale normale rifiuta ancora il risultato amichevole. Il motore offline B1 conserva il percorso originario.

## Test e limiti
- 58/58 test di repository cloud con account indipendenti reali nell'emulatore; 3/3 test del ponte; 130/130 test precedenti di dominio/demo. La suite sicurezza precedente e la suite trasporto v25 rimangono nel workflow.
- Il test browser a due contesti autentici è in `scripts/test-campaign-browser.py`, con harness esclusivamente sotto `tests/campaign/browser`. Si esegue in una cartella temporanea, con Chrome/Chromium e Playwright, senza pubblicare l'harness. Il tentativo locale non ha potuto avviare Chromium (binario mancante nell'ambiente); il workflow del ramo di sviluppo esegue la prova su runner ospitato. Non dichiarare superata la prova grafica senza il suo esito effettivo.
- I parametri del regolamento ancora non collegati al repository includono eventi, punteggi, turni, sostituzioni autorizzate e rettifiche amministrative, trasferimento proprietà, delegato non admin, bozze/cache offline e modelli. Il repository implementa il nucleo necessario alle amichevoli, non tutto Step 24.
- Le schermate di elenco campagne effettive, gestione, iscrizione dal selettore armate personali, notifiche sfide ed effettiva integrazione nel menu della PWA sono ancora da collegare; il mount non è ancora invocato dal menu. Nessuna migrazione automatica delle campagne demo.
- SDK e regole del nuovo repository limitati all'emulatore; il file produzione non è modificato. La suite cloud usa regole di test separate (non comprende il subtree ordinario rooms per ridurre la dimensione); il precedente banco verifica coesistenza della stanza ordinaria. Prima della candidata remota servono integrazione del ruleset combinato, limiti anti-abuso/scadenza e pulizia dei record, ambiente remoto autorizzato e revisione. Nessun APK o deploy ufficiale.

Il collaudo umano resta sospeso fino a PWA privata utilizzabile da due dispositivi.
