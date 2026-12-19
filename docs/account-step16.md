# Step 16 — Profilo giocatore e preparazione delle armate da importare

Candidata: piano Spark invariato, stesso Firebase del multiplayer, nessuna nuova dipendenza o servizio attivato. Lo Step 15 è approvato (12/12 APK, 8/8 PWA #21 il 19 dicembre 2026). Il nome giocatore è l'unico nuovo dato sincronizzato nel cloud, tramite `updateProfile` di Firebase Authentication. Non si introduce Firestore né Storage.

## Comportamento

Aprire Account con email verificata. Il nome giocatore (2–40 caratteri, senza caratteri di controllo) è salvato sull'identità personale; Aggiorna profilo recupera l'ultima versione. La verifica email è necessaria per preparare le armate e modificare il nome. L'identità anonima multiplayer non viene modificata. Un account non verificato o disconnesso non apre questa sezione.

L'utente sceglie in modo esplicito, individualmente o tramite Seleziona tutte, le compagnie locali confermate da preparare per il futuro backup. Il piano di importazione è una lista di ID armata, persistita localmente per UID personale dopo Salva selezione locale; non copia né altera armate, immagini, storico o altri dati. Le armate senza compagnia e le bozze personalizzate non confermate non sono selezionabili. Una selezione vuota è valida; riaprendo Account si recupera l'ultima selezione salvata, non le modifiche non confermate. Armate eliminate o non più idonee sono segnalate e non riassociate automaticamente. Nessuna interferenza con tutorial, sandbox o transazioni di gioco. Le selezioni sono locali a ciascun dispositivo e distinte per account, non rappresentano isolamento di tutte le armate sul dispositivo condiviso. L'upload effettivo con regole di sicurezza per UID e il ripristino saranno Step 17.

## Checklist manuale (12)

- [ ] Aggiornare APK candidato sopra la precedente versione; armate, foto e storico conservati.
- [ ] Accedere con account verificato; visualizzare email, nome giocatore e lista armate locali.
- [ ] Salvare un nome/soprannome e riaprire Account; il nome resta memorizzato.
- [ ] Provare nome vuoto/corto, correggere e salvare; nessun successo falso.
- [ ] Con account non verificato, profilo e selezione non accessibili; dopo verifica diventano disponibili.
- [ ] Selezionare una sola armata e salvare; chiudere/rientrare e verificare la selezione.
- [ ] Selezionare tutte e deselezionare tutte, salvare e controllare il contatore; le armate originali restano identiche.
- [ ] Chiudere senza salvare dopo una modifica; riaprire e ritrovare l'ultima selezione salvata.
- [ ] Con una nuova armata senza compagnia o una bozza non confermata, controllare che non sia selezionabile.
- [ ] Con un secondo account di prova, controllare che la selezione dell'altro account non appaia; tornare al primo e ritrovarla.
- [ ] Offline con sessione già aperta: salvare selezione locale, tentare modifica nome (errore chiaro), tornare a giocare.
- [ ] Verificare che tutorial, battaglie offline e multiplayer restino funzionanti; nessun upload di armate o foto.

## Verifica PWA dopo l'approvazione APK

Profilo con stesso account (nome condiviso dopo Aggiorna profilo), selezione locale distinta tra APK/PWA, salvataggi preesistenti invariati, aggiornamento, interfaccia e funzionamento offline/multiplayer. Il deploy della candidata pubblica richiede approvazione separata; niente release Android stabile in questa fase.

**Approvazione:** 19 dicembre 2026, 12/12 APK e 8/8 PWA ufficiale #23. Step 16 definitivamente approvato (476 verifiche su 476).
