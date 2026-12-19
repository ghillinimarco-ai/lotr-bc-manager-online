# Step 13 — Tutorial capitolo 8: Battaglia online

Stato: Step 13 approvato: 12/12 controlli confermati dall'utente il 19 dicembre 2026. Step 14 approvato: 4/4 controlli in produzione confermati dall'utente il 19 dicembre 2026. Release stabile multiplayer v13 definitivamente approvata.

## Design

Il capitolo è disponibile singolarmente e come ultimo capitolo del tutorial completo. 31 fumetti, 21 azioni guidate. Gli esempi sono deterministici: le schermate riprendono lo stile della lobby e della plancia online, ma non hanno i controlli reali della stanza. Nessuna camera, appunti, rete, invito effettivo, salvataggio della battaglia o modifica reale. Il QR è un segnaposto non scansionabile. I dadi dimostrativi animati hanno risultati prefissati. Il sandbox e i checkpoint esistenti gestiscono Esci / Indietro; il completamento è registrato separatamente dal database della compagnia. I progressi dei capitoli 1–7 conservano le versioni esistenti.

## Build candidate e verifiche

- [PWA #19](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50397837437) pubblicata; [APK #12 (1.0.12)](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50397904716#artifacts) compilato e firmato, pubblicazione release stabile saltata per il ramo candidato.
- 59/59 validazioni, 334/334 test regole e 44/44 test online in entrambi i workflow; 0 vulnerabilità npm nell'APK, firma e integrità confermate. Nessuna differenza nei file tra i commit PWA e APK.
- Collaudo browser della PWA #18: attraversati tutti i 31 passaggi, selezione PV e completamento, ripristino dell'armata originale e progresso 1/8 verificati. La correzione #25 allinea il valore e il nome della compagnia dimostrativa; non modifica il flusso. PWA #19 ripete le suite automatiche; verifica finale reale PWA/APK e navigazione Indietro confermate dall'utente il 19 dicembre 2026.

## Checklist manuale (12)

- [x] Aprire il menu tutorial con e senza un'armata selezionata: compare 08 Battaglia online, totale 8 capitoli, progressi precedenti invariati.
- [x] Avviare il capitolo 8 singolarmente anche senza connessione: verificare i fumetti e la compagnia di prova.
- [x] Scegliere Battaglia online; controllare che la spiegazione inviti, scansione QR e compagnia selezionata sia chiara; non deve aprirsi la fotocamera.
- [x] Simulare ingresso ospite, creazione, invito e connessione avversaria senza copiare un link reale né creare una stanza Firebase.
- [x] Preparare la partita, scegliere vantaggio e lanciare i dadi di scenario; verificare la doppia conferma e l'avvio.
- [x] Provare turno successivo, 1 PV e dadi condivisi; verificare le animazioni dimostrative e il risultato.
- [x] Provare la modifica di Might nella scheda privata; nessun dato della compagnia reale deve cambiare.
- [x] Simulare disconnessione, uscita e rientro; verificare il flusso di recupero.
- [x] Selezionare MVP, mettere in pausa, confermare e registrare il risultato; attendere l'avversario e ritorno alla preparazione online simulata.
- [x] Provare Indietro, Mostra/Nascondi ed Esci durante le azioni; altri controlli devono rimanere bloccati, la compagnia reale invariata.
- [x] Completare il capitolo: appare Completato; ripeterlo e verificare che parta da zero. Nel tutorial completo, dopo il capitolo 7 si apre l'8 e il messaggio finale indica otto capitoli.
- [x] Provare PWA e APK su smartphone/tablet: fumetti leggibili, pulsanti raggiungibili, battaglia reale offline e online ancora funzionanti dopo l'uscita.


## Aggiornamento stabile — 19 dicembre 2026

- [Release Android v13 (1.0.13)](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/releases/tag/v13) · [Build APK #13](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50501782143): 437/437 controlli automatici, APK firmato e checksum SHA-256 pubblicati.
- [PWA #19](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50397837437) già pubblicata, con lo stesso codice applicativo della release; nessun nuovo deploy richiesto. Solo documentazione modificata dopo la candidata approvata.

### Step 14 — Verifica finale in produzione (4/4)

Tutti e quattro i controlli confermati dall'utente il 19 dicembre 2026.

- [x] Installare APK 1.0.13 sopra la versione precedente senza disinstallarla; verificare versione e conservazione delle armate.
- [x] Aprire il capitolo 8 nell'APK, completarlo e verificare la conservazione del progresso e dei dati reali.
- [x] Aprire il capitolo 8 nella PWA e verificare la conservazione dei dati reali.
- [x] Dopo il tutorial, verificare rapidamente che la battaglia offline e quella online reale siano ancora accessibili e funzionanti.

**Esito finale:** 437/437 controlli automatici, 12/12 controlli Step 13 e 4/4 controlli Step 14; 453/453 verifiche complessive. Nessuna modifica applicativa, nessuna nuova compilazione o pubblicazione necessaria.
