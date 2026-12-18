# Step 11 — Collaudo generale multiplayer PWA / Android

Stato: **accettazione manuale completata: 30/30 controlli confermati dall'utente il 18 dicembre 2026**. Step 10C: 4/4 controlli confermati dall'utente il 18 dicembre 2026; Step 10 e 10B funzionamento confermato dall'utente. Il presente collaudo non introduce modifiche applicative né alle regole Firebase.

## Candidata congelata

- Commit PWA: `c1e6d594d26d8ffd0161fb233f5fd3c7d9461ee7` ([Deploy PWA #17](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50389961149), successo).
- Commit APK: `72aeb82fe03026582358fe7cf5fcdd3f9c3d8ca8` ([Build APK #9](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50390069565#artifacts), successo, APK 1.0.9). Il confronto tra i commit non mostra differenze nei file: il successivo commit è il merge della PR #19.
- Validazione codice: 58/58; regole di gioco: 327/327; suite online: 44/44, in entrambi i workflow. Non conteggiare due volte le suite ripetute.
- Audit npm completo e produzione: 0 vulnerabilità rilevate; firma, Application ID `it.ghillinimarco.bcmanager.online`, versione e checksum APK verificati dal workflow.
- Alla data del collaudo, l'APK stabile era v5; la candidata v9 è disponibile nell'artifact. La nuova release stabile v10 è stata pubblicata il 18 dicembre 2026.

## Preparazione

Usare compagnie di prova, backup JSON e due identità indipendenti (due schede nello stesso profilo condividono l'identità). Non cancellare i dati durante una partita. Per APK/APK servono due dispositivi; indicare esplicitamente non eseguito se non disponibili, senza contarlo come superato. Alternare creatore e ospite. Registrare eventuali errori con piattaforma, passaggio e screenshot.

## Checklist manuale (30 controlli)

### 1. Installazione e integrità

- [x] Aggiornare l'APK alla 1.0.9 senza disinstallare (se già installato, verificare versione e dati); armate, foto e storico restano presenti.
- [x] Aggiornare la PWA alla build #17; verificare che sia possibile riaprirla dopo la chiusura del browser.
- [x] Verificare che l'app offline indipendente e l'app online siano distinte, con i propri dati.
- [x] Con rete assente, la gestione locale, le schede e una battaglia offline restano utilizzabili sulla PWA e sull'APK.
- [x] Con rete assente, la preparazione online avvisa o impedisce l'accesso, senza perdere i salvataggi locali.

### 2. Inviti e identità

- [x] Creare una stanza da PWA e unirsi da APK con lo scanner interno; scegliere prima un'armata diversa dalla prima in elenco.
- [x] Invertire i ruoli (APK creatore, PWA ospite) usando link o QR; confermare esplicitamente la compagnia se il link è esterno.
- [x] Provare una stanza PWA/PWA in due profili indipendenti e verificare riepiloghi e presenza.
- [x] Se disponibili due dispositivi Android, provare APK/APK con codice o QR e verificare il corretto ingresso di entrambi.
- [x] Un terzo profilo non può occupare una stanza già piena; codice errato o stanza chiusa non consentono l'ingresso.

### 3. Preparazione e plancia

- [x] Rating, fazioni e Wanderer coincidono con le compagnie scelte; controllare eventuale vantaggio previsto.
- [x] Selezionare uno scenario mediante dadi virtuali: popup animato sul dispositivo che lancia e scenario uguale su entrambi.
- [x] Provare selezione manuale dello scenario e doppia conferma; non avviare prima che entrambi siano pronti.
- [x] Avviare, mettere in pausa e riprendere il cronometro; scorrere i turni e verificare il timer in conto alla rovescia in una seconda stanza.
- [x] Modificare i PV scenario da entrambi i dispositivi; verificare totale e punteggio avversario.

### 4. Dadi e schede private

- [x] Lanciare 1 D6 e poi più dadi, fino a 12: animazione, facce e totale coincidono sui due dispositivi.
- [x] Lanciare dadi da entrambi quasi contemporaneamente; verificare che tutti i risultati siano registrati una volta sola.
- [x] Modificare i contatori di un eroe e di una truppa; verificare che l'avversario non modifichi né veda le schede private.
- [x] Provare vista compatta e completa su smartphone/tablet e verificare che comandi e testi siano leggibili.
- [x] Verificare che senza MVP non sia possibile confermare; selezionarne uno per ciascuna compagnia.

### 5. Disconnessione e recupero

- [x] Scollegare temporaneamente un dispositivo: azioni condivise bloccate, QR/codice di rientro visibile quando previsto; riconnettere.
- [x] Verificare che il timer non si fermi automaticamente per una disconnessione e torni sincronizzato.
- [x] Uscire con il pulsante Esci: ritorno alla preparazione online, stanza recuperabile e armata invariata.
- [x] Riaprire l'app e rientrare con stesso profilo/installazione e compagnia: punteggi, turni, dadi e schede private conservati.
- [x] Provare a recuperare la stanza con un'altra compagnia: ingresso bloccato; selezionare quella originale e rientrare.

### 6. Conclusione, salvataggi e regressioni

- [x] Confermare il risultato da un solo lato e poi annullare prima della doppia conferma; verificare blocco e successivo sblocco.
- [x] Confermare entrambi e registrare il risultato prima da un lato, poi dall'altro; la stanza si chiude solo dopo entrambi i salvataggi e torna alla preparazione.
- [x] Confrontare XP, influenza, ferite, MVP e storico con il risultato atteso della battaglia; nessuna ricompensa duplicata.
- [x] Verificare che avanzamenti pendenti e ferite siano risolvibili e che il recupero della stanza chiusa non duplici le registrazioni.
- [x] Avviare una nuova partita online e una battaglia offline con una compagnia di prova; verificare che i due percorsi restino indipendenti.

## Chiusura

Accettazione della candidata: 30/30, confermata il 18 dicembre 2026. Changelog aggiornato, APK stabile pubblicato e collaudo finale completato. La fase battaglie 1 contro 1 è chiusa; le campagne multiplayer condivise costituiscono la fase successiva.


## Step 12 — Verifica finale della distribuzione stabile v10

- [Release v10 / 1.0.10](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/releases/tag/v10); [Build APK #10](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50393661209), entrambi i job conclusi con successo.
- 58/58 validazioni, 327/327 test regole, 44/44 test online; zero vulnerabilità npm complete e produzione. Firma permanente, identificativo, versione e checksum confermati anche nella release.
- La PWA #17 resta distribuita: dal commit collaudato sono cambiati solamente documenti, non il codice applicativo. Nessuna nuova distribuzione PWA necessaria.
- Stato: **release v10 definitivamente approvata: 6/6 controlli in produzione confermati dall'utente il 18 dicembre 2026**.

### Controlli finali in produzione (6)

- [x] Scaricare l'APK dalla release v10 e aggiornare senza disinstallare; verificare versione 1.0.10 e conservazione di armate, foto e storico.
- [x] Aprire la PWA ufficiale (aggiornare se necessario) e verificare accesso con i dati preesistenti.
- [x] Creare una battaglia PWA/APK e unirsi tramite scanner QR interno con una compagnia diversa dalla prima; verificare scenario e dadi animati.
- [x] Verificare sincronizzazione di turni e punteggi, disconnessione e recupero della stanza.
- [x] Completare il risultato con entrambi gli MVP, registrarlo su entrambi e verificare chiusura, storico, assenza di doppie ricompense e ritorno alla preparazione online.
- [x] Avviare una nuova partita online e una battaglia offline; verificare l'indipendenza delle due modalità.

## Esito definitivo

- Step 11: 30/30 controlli manuali.
- Step 12: 6/6 controlli in produzione.
- 429/429 controlli automatici (58 validazioni + 327 test regole + 44 test online, senza duplicare le suite eseguite su più workflow).
- Totale dei controlli sopra elencati: 465/465; nessuna vulnerabilità npm rilevata nei workflow verificati.
- Approvazione definitiva comunicata dall'utente il 18 dicembre 2026. Tag v10, APK pubblicato e PWA #17 invariati. Nessuna nuova compilazione necessaria.
