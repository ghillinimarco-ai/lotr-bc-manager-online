# Step 24.12N5C3 — compatibilità membership schema 5 (interno)

Adapter opt-in privato per la membership e la scoperta nei propri elenchi: `narrativeJourneyMembershipSupport`. Il parser attuale N4D continua a rifiutare schema 5, il nuovo non è ancora collegato al Worker. Per schema 2–4 riutilizzo invariato del supporto N4D. Per schema 5, stato/revisione, percorso progressivo, cronaca, finale e dopobattaglia propri derivati dal padre.

Il repository membership continua a eseguire le regole già approvate per i ruoli, iscrizioni, indipendenza della revisione JSON, snapshot, deleghe e proprietà. L'eventuale dopobattaglia storico mantiene il blocco sia sulla sostituzione/ritiro sia sulla nuova prenotazione; una volta concluso, le normali operazioni tornano disponibili. Il CAS membership preserva cronaca, pagine ricevute e lock, controlla il capitolo corrente e riserva capienza per annullamenti. Al finale non consente nuove iscrizioni, approvazioni o sostituzioni; non elimina l'accesso a ricevute e copie. La chiusura amministrativa e l'archivio definitivo restano da integrare.

159/159 test narrativi mirati. Nuovo test con repository membership reale: campagna avanzata nell'elenco giocatore, blocco sostituzione/ritiro durante postbattle corrente nello storico, sostituzione successiva con convalida indipendente JSON e nuovo snapshot, lock del secondo giocatore conservato, visibilità progressiva.

Rimane da completare: pubblicazione versionata dei soli nodi futuri preservando versione di piano/binding, instradamento Worker protetto/gate, transizione stanza online a dopobattaglia storico senza regressioni, gestione amministrativa del finale, cronache e UI. Collaudi emulatore e grafici alla candidata completa. Il codice non viene attivato o distribuito in questa fase.
