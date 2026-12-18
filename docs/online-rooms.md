# Step 2 — Stanze private per due giocatori

## Uso

- Selezionare una compagnia e aprire Battaglia.
- **Battaglia locale** mantiene l'interfaccia attuale; con **Battaglia online** si entra nella sala d'attesa.
- Un giocatore crea la stanza. L'invito è composto da 16 caratteri casuali (80 bit), visualizzati in quattro gruppi, e un QR Code generato localmente nell'app.
- Il secondo giocatore può inserire il codice oppure scansionare il QR con la fotocamera di sistema, che apre la PWA Online con il codice precompilato. Se la PWA non è ancora pubblicata, usare il codice nell'app. Lo scanner interno all'APK non è implementato in questo step.
- Entrambi vedono la presenza in tempo reale. Il primo accesso del secondo giocatore è possibile entro 24 ore; i due membri possono rientrare fino alla chiusura usando la stessa identità anonima.
- Uscire dalla stanza interrompe la connessione locale senza liberare il posto già assegnato. Il creatore può chiudere la stanza per entrambi.
- La battaglia locale e i suoi dati restano indipendenti. Dallo Step 3 si sincronizza il riepilogo delle compagnie ([dettagli](online-company-ratings.md)), dallo Step 4 anche la preparazione ([dettagli](online-battle-setup.md)). Cronometri, punteggi e stato della partita non sono ancora sincronizzati.

## Modello Firebase

`rooms/<codice>` contiene versione, identificatori anonimi del creatore e dell'ospite, stato e timestamp server di creazione. La presenza usa nodi effimeri per ciascuna connessione del membro; viene registrata l'operazione onDisconnect prima di attribuire la presenza, anche dopo una riconnessione.

Le regole non permettono di enumerare le stanze. Solo il creatore può creare o chiudere la propria stanza; un solo ospite può occupare atomicamente il posto utilizzando il codice. Soltanto i membri possono leggere la stanza e aggiornare la propria presenza e il proprio riepilogo. Le regole negano campi imprevisti e la sovrascrittura di una stanza aperta. La chiusura conserva i metadati e i riepiloghi della stanza, che può essere eliminato dal creatore dopo la chiusura; una politica di conservazione per campagne e partite sarà definita prima della gestione condivisa dei dati di gioco. Le regole correnti sono già pubblicate nel progetto Firebase dedicato.

## Collaudo

- Validazione codice, regressione del gioco, test online con `npm run test:online`.
- Test di integrazione opt-in: `BC_LIVE_TEST=1 node scripts/test-rooms-live.mjs` (usa Firebase reale, crea solamente una stanza e account anonimi temporanei che rimuove al termine).
- 16 controlli sul Firebase reale superati: creazione e presenza host, concorrenza per unico ospite, presenza reciproca, accessi vietati a terzi, elenco protetto, chiusura non autorizzata, presenza altrui protetta, sovrascrittura vietata, campi imprevisti vietati, generazione QR, disconnessione, riconnessione, uscita, rientro, chiusura e rientro negato dopo chiusura.
- La stanza e gli account di prova sono stati rimossi.

Rimane il collaudo dell'interfaccia su due dispositivi reali (APK/PWA), dopo la compilazione e pubblicazione della nuova versione Online.
