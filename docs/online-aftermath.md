# Step 5C — Conclusione condivisa e dopobattaglia

1. I giocatori completano i contatori e i punti vittoria, compresi gli eventuali requisiti di ricompensa dello scenario.
2. Il creatore mette in pausa il cronometro. Ciascuno può confermare il risultato: la prima conferma blocca tempo, turni, punteggi e schede. Prima della seconda conferma ciascuno può annullare la proposta e correggere i dati.
3. Il server accetta le conferme solo per la stessa revisione di cronometro e punteggi. Dopo entrambe le conferme il risultato è definitivo e non modificabile.
4. Ciascun giocatore preme **Registra nella mia compagnia** sul dispositivo con il registro privato originale. L'app verifica la conferma sul server e applica il flusso locale esistente in una transazione: XP, avanzamenti pendenti, ferite da risolvere, influenza, vantaggi e ricompense scenario, pulizia dei vantaggi temporanei e storico.
5. Il diario usa un ID derivato dall'ID partita, univoco nella compagnia. Se la scrittura locale fallisce, la compagnia resta nello stato precedente. Se fallisce la notifica al server dopo la scrittura locale, si può riprovare senza riassegnare premi. Il creatore può chiudere una partita definitivamente confermata solo quando entrambi hanno notificato la registrazione.

I dettagli delle unità, fotografie, XP e ferite non vengono inviati al server; non è un salvataggio cloud. Per recuperare una partita, utilizzare lo stesso profilo/dispositivo e compagnia. Non cancellare i dati del browser durante la partita. Le ferite e gli avanzamenti vengono segnalati come pendenti e risolti nelle schede come nelle partite locali.

Prima della conferma finale i giocatori possono annullare il blocco; la chiusura senza conferme equivale ad abbandonare la stanza senza ricompense. La sincronizzazione richiede connessione a Firebase. Se la compagnia è stata modificata o ha una battaglia locale in corso, la registrazione è sospesa.

## Collaudo
- Due giocatori, due profili indipendenti PWA, stesso codice.
- Provare conferma, annullamento, conferma reciproca, rientro e registrazione separata; verificare storico, XP, influenza, ferite, vantaggi e premi scenario. Verificare che non si generino doppie registrazioni.
- Solo PWA; APK v5 invariato. Le regole nel file database.rules.json devono essere pubblicate sul progetto Firebase Online prima del rilascio.
