# Step 24.11F–G — Privacy, recupero, archivio
28 dicembre 2026. CDE approvati, F e G accorpati. Collaudo esteso obbligatorio per i cambiamenti alle regole. Nessuna cancellazione effettiva di account o campagne reali durante il lavoro.

## F
- Il marcatore terminale `accountBackups/<uid>/closed` introdotto in v25 continua a negare lettura e scrittura delle campagne al vecchio UID, anche con token non ancora scaduto. La nuova registrazione della medesima email non recupera il vecchio UID, ruoli, indice o dati.
- Recupero proprietà: esclusivamente un amministratore già attivo, solo a proprio nome e solo se Firebase verifica il marcatore terminale del precedente fondatore. Nessun recupero per semplice inattività. Passaggio atomico, motivazione, evento immutabile con `recovered:true`; registrato il vero attore nel diario/audit. Stato campagna invariato anche in archivio. Il vecchio profilo e i risultati storici restano. Se non esiste alcun amministratore attivo, nessuna auto-escalation: intervento privilegiato da definire e autorizzare.
- La lista online separa l'indice non accessibile; la pulizia è esplicita, ricontrolla online e rimuove soltanto riferimenti propri. Non elimina alcun dato condiviso. La revoca rilevata online nasconde immediatamente l'archivio locale della campagna su quel dispositivo; il marcatore di chiusura blocca l'archivio offline del vecchio UID. I record locali vengono quarantinati, non distrutti, per preservare dati e bozze; le armate e le foto personali restano intatte. Una copia già scaricata su un dispositivo offline non può essere cancellata/revocata da remoto fino alla verifica online. Cancellazione account nuova: avviso esplicito, conservazione dei riferimenti storici; non si bloccano le cancellazioni v25. Incontri bloccati per account chiusi: forzare la conclusione se necessario, senza inventare esiti.
- I dati storici associati al vecchio UID (nome di gioco, motivazioni, copie ufficiali) non equivalgono a completa anonimizzazione. Nessun dato account privato nuovo viene esposto; nessuna lettura del marcatore di un altro UID dal client. Non promettere conformità legale o rimozione retroattiva di copie scaricate.

## G
- Home con archivio separato e stato read-only già protetto server-side. Il fondatore di una campagna conclusa/archiviata può esportare a richiesta un JSON storico versionato: metadati, partecipanti, copie ufficiali e riepiloghi, snapshot rettifiche/sostituzioni, versioni regolamento, scenari e proposte, risultati, movimenti, narrazioni, turni/calendario ove applicabili, lock storici non risolti. Rilettura autorizzazioni/stato prima di consegna; nessun upload.
- È un archivio storico, non un backup ripristinabile. Esclusi deliberatamente credenziali/backup account, inviti/claim, notifiche private, stanze temporanee, bozze locali. Contiene dati di gioco condivisi/privati amministrabili dal fondatore: conservare con attenzione.
- Eliminazione fisica non eseguibile in sicurezza dal client: il record è distribuito in molte radici e indici degli altri utenti che il fondatore non può cancellare. Nessun nuovo grant di delete. La UI spiega il blocco e propone l'esportazione; una procedura privilegiata richiede autorizzazione esplicita e progetto separato con inventario completo, congelamento e piano di recupero. Non attivare servizi a pagamento. Campagna archiviata resta conservata senza scadenza fissa entro quote.

## Gate manuale unico (10 verifiche)
1. Home campagne: archivio separato, campagne precedenti accessibili; aprire archivio e verificare sola lettura.
2. Fondatore campagna conclusa: esportazione JSON; verificare metadati, copie, regolamenti, storico e assenza di credenziali/inviti/backup.
3. Secondo account non fondatore (anche admin): nessun pulsante export completo; PDF ordinari disponibili secondo ruolo.
4. Archiviare come fondatore ed esportare; verificare avviso “eliminazione definitiva” e che nulla venga eliminato.
5. Con un admin secondario provare recupero proprietà mentre il fondatore è ancora attivo: negato, storico invariato.
6. In campagna di prova ritirare/espellere secondo account: revoca rilevata online e nessuna nuova attività ufficiale.
7. Nella lista del secondo account rimuovere riferimenti non accessibili; verificare che la campagna del fondatore e lo storico siano intatti, e le altre campagne restino.
8. Se già presenti pacchetti offline della campagna revocata, verificare che dopo la revoca online siano nascosti; nessuna perdita di armate personali. Offline prima della verifica resta il limite documentato.
9. Aprire pannello cancellazione account (senza eseguirla sui due account di collaudo): verificare avviso e annullare. Chiusura account, nuova UID e recupero vero già esercitati su emulatori con account sintetici.
10. Verificare armate personali, normali battaglie, campagne, classifiche e PDF come in revisione 50.

Regole remote 260329 byte (1815 byte residui), allowlist invariata. Nessuna modifica a Firebase di produzione o PWA ufficiale.
