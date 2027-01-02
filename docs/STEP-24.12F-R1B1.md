# Step 24.12F-R1B1 — Budget rating cumulabile, motore e battaglia offline

R1A approvato dall'autore il 2 gennaio 2027. R1B è suddiviso per non introdurre scelte non validate nel protocollo multiplayer:
- R1B1: motore di calcolo comune e interfaccia del motore battaglia offline (anche quando richiamato dalla modalità campagna offline).
- R1B2: convalida condivisa, protocollo, interfaccia e applicazione cumulabile per battaglie sincronizzate; collaudo a due client e verifica autorizzazioni. Non completato in R1B1.

## Regola

Spesa massima raggiungibile senza superare la differenza di rating; 15 per Influenza (+2 vittoria/+1 altri esiti) o Reroll (2 per acquisto), 30 per Esperienza (+2/+1 per modello), tutti ripetibili; Tool kit e Ambush! (30), Wanderer (70) unici. Il Wanderer temporaneo non è disponibile se è presente quello permanente; Ambush non è disponibile se lo scenario offline è già assegnato. Il massimo non è necessariamente un multiplo di 15: con differenza 100, Wanderer + due acquisti da 15 raggiungono 100. Con 80, il massimo è 75. Il budget mostra costi, quantità, residuo e rating compensato; conferma solo a massimo raggiunto e dettagli completi. Annullare la scelta prima della conferma non modifica l'armata. Limite del rating inserito allineato al limite online esistente (1.000.000), solo interi non negativi.

Reroll cumulabili con contatore persistente; toolkit e Wanderer riutilizzano la gestione temporanea esistente. Bonus cumulativi nel motore transazionale di dopobattaglia esistente; nessuna modifica alle battaglie già registrate. Salvataggi anteriori con singolo vantaggio e tutorial guida esistente conservano il formato/il percorso originario.

## Collaudo automatico

- 349/349 regole di gioco in ambiente locale (344 precedenti + 5 nuovi gruppi). Nuovi controlli: massimizzazione per differenze 0–400, combinazioni, budget, unicità, opzioni escluse, conteggi legacy, effettiva applicazione dei bonus e pulizia.
- Test grafico smartphone aggiunto al workflow PWA: selezione multipla, blocco overspend, annullamento, contatore reroll, Wanderer unico, scenario vincolato. Il browser locale non è disponibile (eseguibile Chromium mancante); attendere il workflow prima della pubblicazione.
- Nessuna modifica a Firebase, Worker, APK, produzione.

## Checklist manuale R1B1

- [x] 1. Differenza 0–14: nessun vantaggio; con rating proprio superiore, nessun effetto sulla propria armata.
- [x] 2. Differenza 80: scegliere 1 Influenza, 2 Reroll e 1 Esperienza (75/80). Non si può aggiungere altro; la conferma è disponibile.
- [x] 3. Togliere una scelta: conferma bloccata finché non si raggiunge il massimo; annullare e verificare stato invariato.
- [x] 4. Differenza 100: raggiungere 100 con Wanderer + 2 acquisti da 15, anziché 90; impossibile selezionare due Wanderer.
- [x] 5. Con rating sufficiente, scegliere kit e altri vantaggi; kit unico, equipaggiamento temporaneo correttamente assegnabile e rimosso; annullamento preparazione pulisce tutto.
- [x] 6. Scegliere 2 Reroll (4 disponibili): usarli singolarmente, riaprire l'app, verificare conteggio persistente e limite.
- [x] 7. Scegliere 2 Influenza e 2 Esperienza: verificare bonus +4/+4 per modello idoneo in vittoria, +2/+2 negli altri esiti, senza duplicazioni; storico coerente.
- [x] 8. Con Wanderer già permanente verificare che non sia selezionabile un altro. Il permanente non viene rimosso dal dopobattaglia.
- [x] 9. Quando si usa il motore offline in una campagna con scenario già assegnato, Ambush è escluso e lo scenario non è modificabile; nessun impatto sulle copie personali.
- [x] 10. Verificare su smartphone/tablet e tutorial battaglia precedente. Le battaglie multiplayer conservano per ora l'unica scelta; saranno collaudate in R1B2.

Prima dei tutorial completi: attendere anche la prossima modifica che l'autore segnalerà.

## Candidata di collaudo — 2 gennaio 2027

- Commit applicativo `6de21ab223ac3a5eff5b34645fea9f547ca1210d`.
- Workflow [#227](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/53263118941) concluso con successo: 349/349 regole di gioco, suite campagne, online, emulatori e regressioni grafiche già esistenti superate. Test mobile rating: ottimo, divieto di spesa eccessiva, quattro reroll, Wanderer unico, scenario vincolato e annullamento superati. Zero vulnerabilità npm.
- Artifact `18451722339` (SHA256 `1d847fad7f6280243f6f5905148e8545c256d7119ed9a4855af2a77f4deb8d12`) verificato. Il file JS coincide con il sorgente; versione service worker allineata al commit; configurazione isolata e pixel delle icone identici alla rev87.
- [PWA isolata](https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/) revisione **88** pubblicata con esito succeeded. Nessun aggiornamento Firebase/Worker/APK e nessun deploy produzione.
- In attesa dell'approvazione manuale di R1B1 e della successiva integrazione R1B2. Non iniziare tutorial completi prima dell'ulteriore richiesta dell'autore.

## Approvazione definitiva — 2 gennaio 2027

L’autore conferma **10/10 test superati**. R1B1 definitivamente approvato; autorizzato R1B2. Le limitazioni multiplayer indicate nella checklist R1B1 si riferiscono alla rev88.
