# Step 24.5B1 — Preparazione ufficiale e blocco atomico

24.5A approvato da Marco (10/10). Questo è il primo incremento di 24.5B.
Il motore ufficiale sarà collegato in 24.5B2; la prenotazione non simula un
risultato e non modifica il roster.

- Per un incontro concordato in campagna libera attiva, uno dei due giocatori
  può preparare la battaglia. Data/ora dell'appuntamento sono informative;
  entrambi hanno già accettato l'incontro. Nessuna scadenza automatica per
  una disconnessione o un orario trascorso.
- Due lock per UID/campagna e record della prenotazione (identità, ID invito,
  revisioni delle compagnie, istante server, versione schema regole 1) sono
  scritti nello stesso update atomico. Il server impone che l'invito sia
  accettato, entrambe le compagnie approvate e libere, con revisioni
  corrispondenti. Non si può creare un lock isolato né sovrascriverlo.
- La prenotazione è persistente: chiusura app, cambiamento dispositivo,
  disconnessione non la fanno scadere. È possibile continuare a concordare
  altre sfide, ma non prepararle finché una compagnia è impegnata.
- Annullamento: una proposta per giocatore, due conferme distinte. La seconda
  conferma chiude il record e libera entrambi i lock nello stesso update.
  Consentito anche in campagna sospesa. Nessuna perdita di storico né punteggio.
  Un incontro annullato non è riutilizzabile.
- Il server rifiuta il ritiro/espulsione di un partecipante impegnato.
  Recupero amministrativo motivato in caso di account definitivamente
  cancellato o non più raggiungibile resta da realizzare prima della release.
- Le amichevoli restano copie temporanee indipendenti e non acquisiscono lock
  ufficiali. Ritiri, classifica, progressioni e scenari non vengono alterati.
- Per rispettare il limite RTDB di 256 KiB, le regole del collaudo campaign-cloud
  includono account, connessione e percorsi campagna; le room ordinarie
  continuano a essere verificate dalle suite produzione separate. Nessuna
  modifica al file di regole di produzione. Progetto remoto con allowlist
  invariata, due account di test e piano gratuito.
- UI: nella sezione Battaglie, dopo Concordato, pulsante Prepara battaglia
  (impegna compagnie), stato condiviso e annullamento consensuale. Gli
  appuntamenti e le amichevoli restano separati.

## Collaudo
1. Preparare una sfida concordata: entrambi vedono Battaglia preparata.
2. Verificare che un secondo incontro concordato non possa essere preparato
   finché la compagnia è impegnata.
3. Chiudere e riaprire la campagna: la prenotazione permane su entrambi.
4. Richiedere annullamento dal primo account: la compagnia resta impegnata.
5. Il secondo account conferma: entrambi vedono compagnie liberate.
6. Verificare che l'incontro annullato non si possa preparare di nuovo.
7. Preparare un altro incontro concordato, annullarlo invertendo i ruoli.
8. Compagnie, rating e dati personali invariati. Nessun risultato ufficiale.
9. Amichevoli offline e online ancora funzionanti e indipendenti.
10. Una campagna a turni resta esclusa dalle prenotazioni ufficiali.
