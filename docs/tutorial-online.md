# Step 13 — Tutorial capitolo 8: Battaglia online

Stato: candidata da collaudare. La release v10 rimane approvata; il nuovo capitolo è una modifica separata.

## Design

Il capitolo è disponibile singolarmente e come ultimo capitolo del tutorial completo. 31 fumetti, 21 azioni guidate. Gli esempi sono deterministici: le schermate riprendono lo stile della lobby e della plancia online, ma non hanno i controlli reali della stanza. Nessuna camera, appunti, rete, invito effettivo, salvataggio della battaglia o modifica reale. Il QR è un segnaposto non scansionabile. I dadi dimostrativi animati hanno risultati prefissati. Il sandbox e i checkpoint esistenti gestiscono Esci / Indietro; il completamento è registrato separatamente dal database della compagnia. I progressi dei capitoli 1–7 conservano le versioni esistenti.

## Checklist manuale (12)

- [ ] Aprire il menu tutorial con e senza un'armata selezionata: compare 08 Battaglia online, totale 8 capitoli, progressi precedenti invariati.
- [ ] Avviare il capitolo 8 singolarmente anche senza connessione: verificare i fumetti e la compagnia di prova.
- [ ] Scegliere Battaglia online; controllare che la spiegazione inviti, scansione QR e compagnia selezionata sia chiara; non deve aprirsi la fotocamera.
- [ ] Simulare ingresso ospite, creazione, invito e connessione avversaria senza copiare un link reale né creare una stanza Firebase.
- [ ] Preparare la partita, scegliere vantaggio e lanciare i dadi di scenario; verificare la doppia conferma e l'avvio.
- [ ] Provare turno successivo, 1 PV e dadi condivisi; verificare le animazioni dimostrative e il risultato.
- [ ] Provare la modifica di Might nella scheda privata; nessun dato della compagnia reale deve cambiare.
- [ ] Simulare disconnessione, uscita e rientro; verificare il flusso di recupero.
- [ ] Selezionare MVP, mettere in pausa, confermare e registrare il risultato; attendere l'avversario e ritorno alla preparazione online simulata.
- [ ] Provare Indietro, Mostra/Nascondi ed Esci durante le azioni; altri controlli devono rimanere bloccati, la compagnia reale invariata.
- [ ] Completare il capitolo: appare Completato; ripeterlo e verificare che parta da zero. Nel tutorial completo, dopo il capitolo 7 si apre l'8 e il messaggio finale indica otto capitoli.
- [ ] Provare PWA e APK su smartphone/tablet: fumetti leggibili, pulsanti raggiungibili, battaglia reale offline e online ancora funzionanti dopo l'uscita.
