# Step 24.10C+D — Calendario, abbinamenti e sorteggio
28/12/2026 — B approvato integralmente. Su richiesta dell'utente, C e D costituiscono un'unica candidata e un unico gate.
## Perimetro
- Calendario per ogni turno, date facoltative per incontro, consultabile da membri attivi e osservatori; posti utilizzati per compagnia nel turno corrente.
- Idoneità: solo giocatori attivi con compagnia approvata; esclusi osservatori, ritirati, espulsi e compagnie in attesa.
- Modalità Manuali: amministratore seleziona due giocatori distinti, data facoltativa, limite pari allo snapshot del turno. Rivincite manuali consentite.
- Modalità Liberi: un giocatore propone un abbinamento con data facoltativa, il destinatario accetta o rifiuta; il mittente può ritirare. Una proposta in uscita per giocatore; non consuma posti fino all'accettazione. Solo accettazione reciproca prenota contemporaneamente i due posti. Amministratore non impone abbinamento libero.
- Modalità Casuali: sorteggio amministrativo unico sull'insieme dei giocatori idonei (almeno 2), una corsia per ogni posto configurato; matching di costo minimo per corsia, priorità a evitare coppie già in calendario dei turni precedenti o nella stessa generazione, rivincite quando inevitabili. Ordine casuale a parità di costo. Se dispari, un riposo per corsia, ruotando tra chi ne ha avuti meno, senza risultato o punti. I riposi occupano un posto programmabile, non sono battaglie giocate.
- Condivisione delle date; modifica amministrativa delle date (anche rimozione) per incontri del turno aperto; calendario già archiviato in sola lettura.
- La prenotazione dei posti (non la prenotazione ufficiale delle compagnie) è atomica con il record incontro, e impedisce superamento cap, slot orfani, doppio impiego concorrente, modifica partecipanti o cancellazione.
- L'equità del sorteggio è nel client; le regole impongono idoneità, ruoli, turno aperto e cap, non certificano la casualità. Nessuna generazione punti né avvio battaglia. La gestione delle partite aperte, annullamenti, proroghe e chiusure non vuote arriverà in E/F; nessuna campagna reale sulla candidata. Gli incontri ufficiali a turni rimangono bloccati.
## Sicurezza
Nuovo percorso campaignTurnFixturesV1, con slot immutabili per giocatore da s1 a sN. Unico cambiamento cloud al perimetro precedente: la chiusura del turno vuoto verifica anche l'assenza di fixture nello stato futuro atomico. Regole cloud/combined 253723 byte. Regole remote 249716 byte (12428 residui), SHA256 54425b7325dbe910008e0afc243c563122d9809597c30dd167a175baf6170689. Compattazione remote: rimozione dei soli congiunti positivi auth!=null ed email_verified==true già garantiti dal gate esterno; rinomina iniettiva reversibile delle wildcard, senza toccare stringhe o regex. Allowlist e divisione test/produzione invariate. Suite completa obbligatoria per modifiche trasversali alle regole.
## Gate manuale congiunto (dopo esito CI e deploy isolato)
1. Crea campagna a turni manuali, con due giocatori idonei e un limite di 1 posto (in alternativa usa i 2 account già autorizzati); avvia e apri il turno.
2. Admin aggiunge incontro con data facoltativa; entrambi consultano l'identico calendario e il contatore 1/1.
3. Verifica blocco secondo incontro per giocatore al limite; verifica che non si possa selezionare un giocatore privo di compagnia approvata o osservatore.
4. Admin modifica o rimuove la data; l'altro account aggiorna e vede la nuova data, senza form amministrativi.
5. Crea campagna a turni Liberi; un giocatore propone una partita all'altro.
6. Rifiuta una proposta, ripeti e accetta: nessun posto usato prima dell'accettazione, due posti reciproci dopo, stesso incontro/data.
7. Verifica che il mittente possa ritirare una proposta in attesa, che il limite blocchi nuovi abbinamenti e la chiusura del turno vuoto non sia disponibile con incontri.
8. Crea campagna a turni Casuali con due compagnie approvate e due posti a testa; sorteggia una volta, verifica due incontri (rivincita inevitabile), nessun secondo sorteggio.
9. Se possibile con un numero dispari di account di test, verifica riposi distribuiti e nessun punto; l'emulatore testa separatamente 3 giocatori con 3 posti.
10. Riapri e aggiorna i calendari su entrambi i dispositivi, verifica storico e classifica invariata; nessuna battaglia ufficiale a turni attivata.
11. Verifica una campagna libera preesistente (senza sezione turni) e una battaglia amichevole.
Nessuna pubblicazione ufficiale, nessun APK. Attesa approvazione C+D prima di E.
