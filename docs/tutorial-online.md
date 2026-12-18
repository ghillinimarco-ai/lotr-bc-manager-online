# Step 13 — Tutorial capitolo 8: Battaglia online

Stato: candidata compilata, collaudo manuale dell'utente in attesa. La release v10 rimane approvata; il nuovo capitolo è una modifica separata.

## Design

Il capitolo è disponibile singolarmente e come ultimo capitolo del tutorial completo. 31 fumetti, 21 azioni guidate. Gli esempi sono deterministici: le schermate riprendono lo stile della lobby e della plancia online, ma non hanno i controlli reali della stanza. Nessuna camera, appunti, rete, invito effettivo, salvataggio della battaglia o modifica reale. Il QR è un segnaposto non scansionabile. I dadi dimostrativi animati hanno risultati prefissati. Il sandbox e i checkpoint esistenti gestiscono Esci / Indietro; il completamento è registrato separatamente dal database della compagnia. I progressi dei capitoli 1–7 conservano le versioni esistenti.

## Build candidate e verifiche

- [PWA #19](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50397837437) pubblicata; [APK #12 (1.0.12)](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50397904716#artifacts) compilato e firmato, pubblicazione release stabile saltata per il ramo candidato.
- 59/59 validazioni, 334/334 test regole e 44/44 test online in entrambi i workflow; 0 vulnerabilità npm nell'APK, firma e integrità confermate. Nessuna differenza nei file tra i commit PWA e APK.
- Collaudo browser della PWA #18: attraversati tutti i 31 passaggi, selezione PV e completamento, ripristino dell'armata originale e progresso 1/8 verificati. La correzione #25 allinea il valore e il nome della compagnia dimostrativa; non modifica il flusso. PWA #19 ripete le suite automatiche; verifica finale reale PWA/APK e navigazione Indietro da parte dell'utente in attesa.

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
