# Step 24.10A — Prerequisito tecnico: margine regole turni e calendario
28/12/2026 — Step 24.9S approvato (8/8); Step 24.9 concluso. Specifiche approvate A05–A08, F01 e roadmap 24.10: turni manuali, abbinamenti liberi/manuali/casuali, limiti configurabili, calendario e date, riposo se dispari senza punti automatici, chiusura motivata degli incompleti e conservazione risultati. Il codice 24.9 supporta gli incontri ufficiali nel modo libero; non si abilita semplicemente la modalità turni senza i relativi vincoli.

## 24.10A: nessuna nuova funzionalità visibile
La precedente candidata R/S ha regole remote di 261856 byte (288 residui). Si compattano esclusivamente catene di child() con wildcard reali from/to/roomId/uid/id e un eventuale percorso statico; le wildcard sono singole chiavi RTDB senza slash. Il generatore esprime il percorso match noto in forma canonica prima della compattazione. Non si concatenano auth.uid, valori di record o espressioni dinamiche. Il processo è reversibile con controllo su ogni espressione. Verifica locale con i JSON del commit 134fab7756efe199c4f992866cc005a6df182bae: tutti i percorsi, valori e chiavi identici dopo espansione, 305/305 espressioni cloud e 305/305 remote uguali, in ciascun file 68 espressioni ricodificate. 5/5 test locali, inclusi campioni ed esclusioni. Regole remote 249856 byte (12288 residui, -12000 byte), SHA256 7652636faeb85b5452508221f1181ac594ad04454b38bc56b7c8de85be3131c3; cloud/combined 238497 byte, SHA256 d7210a4e6bf7704d498f23d17dac1614a1b72603643879f81290a4225f12b7ce. La suite CI completa e gli emulatori sono obbligatori prima di qualsiasi deploy isolato. Nessuna modifica alle regole di produzione o alle app già pubblicate.

## Pianificazione progressiva (da verificare a ogni gate)
- A: recupero margine regole, equivalenza e regressione.
- B: configurazione domini e impostazioni turni, apertura/ciclo vita e permessi.
- C: calendario, iscritti eleggibili, abbinamenti liberi/manuali e limiti.
- D: sorteggio, riposo, rivincite e anti-ripetizione.
- E: collegamento ufficiale agli incontri, prenotazioni online/offline, scenario fissato, risultati e dopobattaglia.
- F: proroghe, incompleti e chiusura motivata, cronache/notifiche e conservazione storico.
- G: collaudo generale 24.10.
Suddivisione indicativa: i sottopassi possono essere ulteriormente separati in base alla sicurezza, ai limiti e alle dipendenze; non introdurre automatismi non approvati.

## Gate manuale A (dopo esito automatico e applicazione regole isolate)
1. Accedi con due account autorizzati alla PWA di test e riapri una campagna esistente, verificando partecipanti, compagnie e classifica.
2. Proponi, accetta e annulla consensualmente un incontro ufficiale di prova; verifica i lock e la conservazione dello scenario.
3. Verifica lettura di regolamento, scenari e cronache, e che un non amministratore non possa pubblicare.
4. Verifica una battaglia amichevole o la normale consultazione offline e che non siano alterati dati, storico o risultati già confermati.
Nessun APK e nessuna pubblicazione ufficiale. Proseguire con B dopo approvazione.
