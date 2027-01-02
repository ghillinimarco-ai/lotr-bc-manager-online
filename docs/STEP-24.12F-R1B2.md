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
