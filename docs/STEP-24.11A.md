# Step 24.11A — Gestione ritiro ed espulsione, audit e archiviazione
28 dicembre 2026. Chiusura 24.10G approvata; suite 1603/1603, validazioni 74/74 e PWA F revisione 47. Sviluppo soltanto feature/campaign-step24. Specifiche E06–E10, A01–A08, B08–B11, matrice ruoli e roadmap 24.11.

## Perimetro e sequenza progressiva
L'inventario del codice 24.10 conferma ruoli, nomina/revoca a opera del fondatore, ritiro/espulsione SDK (non ancora disponibili in UI), revoca accesso e limite giocatori atomici, classifica storica, chiusura forzata e archivio. Non conferma rettifiche delle copie ufficiali, delega puntuale, sostituzione con nuova identità, trasferimento proprietà o eliminazione definitiva; i movimenti punti già sviluppati non sono rettifiche del roster.
- A: ritiro/espulsione e audit immutabile, archiviazione solo fondatore.
- B: margine regole e fattibilità trasferimento/deleghe; trasferimento proprietà e uscita precedente fondatore.
- C: rettifica motivata della compagnia con revisione e vincoli incontri, senza rollback arbitrario.
- D: approvazione distinta e delega circoscritta; rettifiche proprie e revoche.
- E: sostituzione compagnia, storico identità e politica punti.
- F: privacy, gestione account cancellati da v25 e candidata, indici/cache e recupero controllato.
- G: archiviazione/esportazione completa e fattibilità cancellazione definitiva (nessun grant generico di cancellazione; eventuale procedura privilegiata richiede autorizzazione esplicita).
- H: collaudo generale 24.11, chiusura e prompt per riprendere 24.12 in nuova chat.
Suddivisione indicativa: i sottopassi possono essere separati ulteriormente; nessuna funzionalità viene dichiarata completa prima della verifica del codice e del gate manuale. Margine regole remoto dopo A 2601 byte; prima di estensioni rilevanti verificare compattazione conservativa, senza indebolire le regole.

## A implementato
- Nella gestione partecipanti chi non è fondatore può ritirarsi; un amministratore può espellere un altro membro non amministratore, con motivazione e conferma esplicita. Per espellere un amministratore il fondatore deve prima revocargli il ruolo. Il fondatore non può ritirarsi prima di un futuro trasferimento. Le modifiche sono consentite solo in preparazione/in corso, con entrambe le rappresentazioni del lock assenti. Restano le invarianti atomiche di contatori e membri.
- Record opzionale storico departure (autore + timestamp server), obbligatorio per i nuovi ritiri/espulsioni e non riscrivibile. I record precedenti rimangono leggibili; nessuna data o autore inventati. Le motivazioni di espulsione sono condivise, non inserire dati personali.
- UI in italiano, motivazione visibile, audit condiviso e relativo PDF; ritorno alla lista dopo revoca rilevata online. Nessuna cancellazione di storico, armate personali o backup; l'indice dell'account ritirato/espulso resta filtrato dal server, non si modifica l'indice di altri account. Cache già scaricata non revocabile da remoto; policy account/cache è un gate successivo.
- Archiviazione consentita soltanto al fondatore sia nelle regole sia in UI. La conclusione resta amministrativa. Non implementa ancora trasferimento, eliminazione o rettifica roster.
- Regole remote soltanto progetto isolato, entro limite e con allowlist invariata. Suite completa obbligatoria per modifica trasversale alle regole.

## Gate manuale A
1. Crea una campagna di prova e invita un secondo account; verifica che il fondatore non abbia Ritiro e il giocatore non abbia Espelli.
2. Nomina il giocatore amministratore; verifica la protezione dall'espulsione; revoca il ruolo e controlla che Espelli torni disponibile.
3. Prova il ritiro volontario in una campagna senza lock con conferma esplicita: ritorno alle campagne, slot liberato e membro ritirato nella gestione del fondatore.
4. In una seconda campagna prova espulsione motivata con conferma; al secondo account, Aggiorna o riapri e verifica accesso negato. Non può rientrare con un vecchio invito.
5. Con un incontro ufficiale prenotato prova ritiro/espulsione; devono essere bloccati fino alla risoluzione o annullamento reciproco.
6. Verifica audit condiviso, filtro Ritiro/Espulsione e PDF con autore, data e motivazione; storico e risultati già confermati conservati.
7. Concludi una campagna di prova con un admin non fondatore: il pulsante Archivia deve essere disponibile solo al fondatore.
8. Verifica che campagne precedenti, battaglie amichevoli, compagnie personali e dati offline siano invariati.
