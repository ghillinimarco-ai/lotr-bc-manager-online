# Step 24.4B2 — Trasporto multiplayer amichevole e prova a due client

Checkpoint tecnico, non candidata PWA e non chiusura 24.4B2. Le regole di produzione `database.rules.json` restano identiche; tutte le nuove autorizzazioni sono generate esclusivamente in `tests/campaign/database.rules.json`.

## Trasporto

- `src/campaign-friendly-transport.mjs`: richieste private asincrone per coppia mittente/destinatario nella medesima campagna; verifica dell'identità personale, controllo connessione e scritture in verifica; accettazione/rifiuto/annullamento; sottoscrizione alle richieste della coppia, apertura della stanza solo dopo accettazione. Scadenza di sette giorni per l'accettazione e la creazione della stanza.
- `src/online-sdk.mjs`: il protocollo di gioco comune viene riutilizzato attraverso una sessione separata. Il punto di ingresso amichevole è attualmente vincolato a progetto demo, URL HTTP loopback e namespace emulatore espliciti. La modalità ordinaria mantiene i suoi metodi ed il percorso di produzione.
- La stanza amichevole viene creata esclusivamente dal mittente autorizzato; il destinatario è preassegnato: nessun ingresso mediante codice generico e nessuna sostituzione del secondo giocatore. La regola verifica che i due giocatori siano attivi, approvati, nella stessa campagna e con revisioni esatte all'accettazione e alla creazione. Le proiezioni usate dal motore (nome, fazione, rating e Wanderer) sono vincolate ai riepiloghi autorevoli di test; non si invia il roster privato alla stanza.
- Le regole del gameplay (scenario, vantaggio, timer, punteggi per criterio, dadi, conferma reciproca, chiusura) sono derivate dal ruleset ordinario v25 e ristrette al diverso percorso. Le scritture di riepilogo sono vietate dopo la creazione. Le autorizzazioni sono rivalutate ad ogni operazione, anche dopo espulsione, sospensione o chiusura account.
- Risultato `friendly-<id>` e indicatore `temporary:true`: la funzione ordinaria `BCOnlineUnits.forCommit` rifiuta questo identificativo, impedendo il suo impiego accidentale nel flusso di registrazione personale. `markApplied` segnala soltanto il completamento nella stanza di test, non un commit ufficiale. Nessuna espansione dei privilegi di produzione.

## Verifica riproducibile

```sh
npm ci
node tests/campaign/generate-rules.mjs
npx --yes firebase-tools@14.19.1 emulators:exec --config tests/campaign/firebase-online.json --only auth,database --project demo-bc-campaign "node scripts/test-campaign-rules.mjs && node scripts/test-campaign-friendly-online.mjs"
```

La prova utilizza account creati e verificati nell'emulatore Auth, applicazioni Firebase indipendenti e connessioni RTDB SDK reali; non un cambio di profilo localStorage. Include un account esterno ed uno non verificato, accessi diretti non autorizzati, rigetto di risultati destinati al commit personale, disconnessione e riconnessione, verifica dell'archivio immutato e coesistenza della stanza ordinaria. La configurazione è limitata a loopback. Il workflow PWA esegue entrambe le suite in un solo ciclo emulatori; nessun nuovo APK.

## Limiti e gate prima del collaudo umano

- Il repository cloud di campagne e compagnie è ancora da integrare: i partecipanti, le approvazioni e i riepiloghi autorevoli sono fixture di test create dall'emulatore. Non sono stati migrati dati demo né dati personali veri.
- Le schermate di sfida e ricezione notifiche, la selezione delle compagnie reali e la connessione del motore grafico multiplayer al contenitore sandbox B1 sono ancora da integrare.
- MVP, schede locali e dopobattaglia nella copia isolata online devono essere verificati nel motore grafico; il risultato temporaneo non è ancora inoltrato a quel contenitore. Il banco verifica il protocollo condiviso e il rifiuto della registrazione personale, non la conclusione grafica dell'amichevole.
- Per l'ambiente remoto servono inoltre controllo dei limiti e anti-abuso, gestione delle sfide duplicate, pulizia/scadenza, revoca e disponibilità del roster corretto. La scadenza attuale di sette giorni è un parametro tecnico del banco, non una scelta definitiva del regolamento.
- Il collaudo utente successivo resta una PWA privata con due account e due dispositivi, dopo integrazione e prova end-to-end. Nessuna pubblicazione ufficiale né modifica Firebase di produzione in questo checkpoint.

Esito locale del 22 dicembre 2026: 130/130 test di dominio e demo, 134/134 test regole su emulatore, 32/32 test SDK integrati (Auth + RTDB, compresa regressione multiplayer ordinario). Totale 296 controlli superati, non un collaudo grafico né un ambiente produttivo.
