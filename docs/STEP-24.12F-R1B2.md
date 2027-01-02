# Step 24.12F-R1B2 — Vantaggi cumulabili sincronizzati

R1B1: 10/10 test manuali superati, approvato il 2 gennaio 2027. R1B2 estende il budget a battaglie ordinarie, amichevoli, ufficiali libere/a turni e stanze narrative. Non iniziare i tutorial prima dell'ulteriore modifica segnalata dall'autore.

## Protocollo
- Nuove preparazioni versione 2; compatibilità con preparazioni versione 1 e relativo percorso singolo già esistenti (il server continua a leggere/accettare v1 per i client legacy; nuovi client avviano v2). La scelta v2 è immutabile e vincolata al giocatore con rating inferiore, con budget effettivo dai rating bloccati, conteggi interi, dettagli kit/mercenario ammessi, costo calcolato e massimo raggiungibile. Nessuna opzione per differenza inferiore a 15; nessuna autoassegnazione al giocatore più forte.
- Influenza, Esperienza e Reroll ripetibili; kit, Ambush e Wanderer unici. Ambush escluso con scenario assegnato (per nuove preparazioni); senza scenario assegnato consegna alla compagnia beneficiaria il diritto di scelta. Wanderer permanente esclude il temporaneo.
- La funzione di budget pura è condivisa da client offline, SDK, interfaccia online e Worker narrativo. Il bridge mantiene argomenti primitivi limitati, senza ampliare privilegi. Le regole RTDB verificano indipendentemente tutti i valori. Il Worker convalida la stessa scelta prima del CAS.
- Riepilogo sincronizzato e contatore reroll locale persistente, applicazione cumulabile al motore transazionale precedente. Nessuna modifica agli esiti o ai salvataggi già conclusi; copie temporanee sempre distinte.
- Le regole isolate non includono il percorso ordinario rooms (come già prima); tale percorso è collaudato sui due client dell'emulatore, non si modifica Firebase produzione. Le regole generate rientrano nei 256 KiB (261650 byte); il riferimento ai giocatori immutabili del cammino della stanza sostituisce le letture equivalenti. Restano i vincoli di appartenenza, prenotazione, account, ruoli e immutabilità.

## Stato
349/349 regole di gioco locali, test dominio v2 mirato e 6/6 bridge superati. Il browser/emulatori e le dipendenze SDK non sono disponibili localmente: attendere workflow generale, integrazione emulatori e test grafici prima delle distribuzioni su Firebase/Worker/PWA esclusivamente isolati.

## Checklist manuale (dopo pubblicazione)
- [ ] 1. Entrambi vedono rating bloccati e solo la compagnia più debole seleziona i vantaggi.
- [ ] 2. Differenza 80: combinazione 1 Influenza, 2 Reroll, 1 Esperienza; spesa 75 e residuo 5, conferma bloccata quando manca una scelta.
- [ ] 3. Differenza 100: Wanderer + due acquisti da 15, rispetto delle opzioni uniche; Wanderer permanente escluso.
- [ ] 4. Entrambi vedono l'identica scelta confermata; nessuna modifica successiva senza riapertura della preparazione consentita.
- [ ] 5. Ambush in amichevole assegna la scelta scenario al beneficiario; scenario concordato in campagna non modificabile e Ambush escluso.
- [ ] 6. Quattro reroll disponibili: uso progressivo, rientro e ripristino del contatore; nessun quinto utilizzo.
- [ ] 7. Kit e Wanderer temporanei insieme ad altri bonus, assegnazione/rimozione e pulizia.
- [ ] 8. Dopobattaglia: bonus cumulati solo al beneficiario in vittoria, pareggio o sconfitta; nessuna doppia registrazione.
- [ ] 9. Amichevole: nessuna progressione persistente della compagnia ufficiale.
- [ ] 10. Ufficiale libera/a turni: progressione e copie indipendenti, conferme e classifica invariate.
- [ ] 11. Narrativa: scelta cumulabile, scenario bloccato, conclusione e dopobattaglia sincronizzati.
- [ ] 12. Ripetere rapida regressione offline e rientro in preparazione già salvata.

## Candidata isolata — 2 gennaio 2027

- Commit applicativo `f858f9d3da8ab6971a61f792b6dc66ea2b3035be` (prima integrazione `24f00e797792203c771d6be1059ae0f75dac1a6e`). Il primo workflow #228 ha rilevato tre regressioni di test del protocollo/sandbox/impronta regole: corrette le asserzioni e aggiunto il controllo server dei bonus narrativi. Nessuna pubblicazione dal primo tentativo.
- Per il dopobattaglia narrativo online il Worker ricava la quota Influenza/XP dalla stanza privata conclusa, non da una dichiarazione client; per offline usa i rating delle copie congelate come limite superiore, mantenendo la compatibilità legacy e la natura dichiarativa dei tiri. Validazione strutturale e controllo delle ricevute restano invariati.
- [Workflow generale #229](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/53266539789) riuscito: 349/349 regole di gioco, 96/96 connessione online, 767/767 dominio campagne, 39/39 SDK amichevoli, 689/689 SDK cloud, 111/111 regole private narrative, 123/123 API narrative emulatore, test grafico due client e regressioni mobile/offline riusciti. Audit npm: zero vulnerabilità.
- Regole remote 261650 byte (494 di margine), SHA256 `50d52e45a1afa94626d8dd3bb25303a1885a9aefcfe6bcb1e12b313d99b63ab6`; pubblicate esclusivamente su `lotr-bc-campaign-test` dopo i test emulatori, rilette dopo reload identiche byte per byte.
- [Workflow Worker isolato](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/53266969354) riuscito: sei gate e quattro secret conservati, endpoint e rifiuto delle richieste non autorizzate verificati. Attenzione ai limiti CPU reali Free durante il collaudo.
- Artifact PWA 18452268598, SHA256 `f61feb5fe785de37e1d0adcaeb1ea7b5665fb5bec0c637ee6407c105e1e5d0e8` verificato (config isolata identica a rev88, sorgenti client corrispondenti, SW allineato e pixel icone identici).
- [PWA isolata](https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/) revisione **89**, pubblicata con esito succeeded. L'ordinario multiplayer su Firebase produzione non è oggetto di deploy; è verificato su emulatore. Main invariato `916b8880dfcd4d6c040ca89614429f9ba4b3aee5`, nessun APK, nessun intervento produzione.
- R1B2 in attesa di collaudo manuale; R1B1 10/10 approvato. Non avviare i tutorial: attendere l'ulteriore modifica dell'autore.
