# Step 11 — Collaudo generale multiplayer PWA / Android

Stato: **in attesa di accettazione manuale**. Step 10C: 4/4 controlli confermati dall'utente il 18 dicembre 2026; Step 10 e 10B funzionamento confermato dall'utente. Il presente collaudo non introduce modifiche applicative né alle regole Firebase.

## Candidata congelata

- Commit PWA: `c1e6d594d26d8ffd0161fb233f5fd3c7d9461ee7` ([Deploy PWA #17](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50389961149), successo).
- Commit APK: `72aeb82fe03026582358fe7cf5fcdd3f9c3d8ca8` ([Build APK #9](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50390069565#artifacts), successo, APK 1.0.9). Il confronto tra i commit non mostra differenze nei file: il successivo commit è il merge della PR #19.
- Validazione codice: 58/58; regole di gioco: 327/327; suite online: 44/44, in entrambi i workflow. Non conteggiare due volte le suite ripetute.
- Audit npm completo e produzione: 0 vulnerabilità rilevate; firma, Application ID `it.ghillinimarco.bcmanager.online`, versione e checksum APK verificati dal workflow.
- L'APK stabile v5 resta invariato; la candidata è disponibile nell'artifact, non nelle release stabili.

## Preparazione

Usare compagnie di prova, backup JSON e due identità indipendenti (due schede nello stesso profilo condividono l'identità). Non cancellare i dati durante una partita. Per APK/APK servono due dispositivi; indicare esplicitamente non eseguito se non disponibili, senza contarlo come superato. Alternare creatore e ospite. Registrare eventuali errori con piattaforma, passaggio e screenshot.

## Checklist manuale (30 controlli)

### 1. Installazione e integrità

- [ ] Aggiornare l'APK alla 1.0.9 senza disinstallare (se già installato, verificare versione e dati); armate, foto e storico restano presenti.
- [ ] Aggiornare la PWA alla build #17; verificare che sia possibile riaprirla dopo la chiusura del browser.
- [ ] Verificare che l'app offline indipendente e l'app online siano distinte, con i propri dati.
- [ ] Con rete assente, la gestione locale, le schede e una battaglia offline restano utilizzabili sulla PWA e sull'APK.
- [ ] Con rete assente, la preparazione online avvisa o impedisce l'accesso, senza perdere i salvataggi locali.

### 2. Inviti e identità

- [ ] Creare una stanza da PWA e unirsi da APK con lo scanner interno; scegliere prima un'armata diversa dalla prima in elenco.
- [ ] Invertire i ruoli (APK creatore, PWA ospite) usando link o QR; confermare esplicitamente la compagnia se il link è esterno.
- [ ] Provare una stanza PWA/PWA in due profili indipendenti e verificare riepiloghi e presenza.
- [ ] Se disponibili due dispositivi Android, provare APK/APK con codice o QR e verificare il corretto ingresso di entrambi.
- [ ] Un terzo profilo non può occupare una stanza già piena; codice errato o stanza chiusa non consentono l'ingresso.

### 3. Preparazione e plancia

- [ ] Rating, fazioni e Wanderer coincidono con le compagnie scelte; controllare eventuale vantaggio previsto.
- [ ] Selezionare uno scenario mediante dadi virtuali: popup animato sul dispositivo che lancia e scenario uguale su entrambi.
- [ ] Provare selezione manuale dello scenario e doppia conferma; non avviare prima che entrambi siano pronti.
- [ ] Avviare, mettere in pausa e riprendere il cronometro; scorrere i turni e verificare il timer in conto alla rovescia in una seconda stanza.
- [ ] Modificare i PV scenario da entrambi i dispositivi; verificare totale e punteggio avversario.

### 4. Dadi e schede private

- [ ] Lanciare 1 D6 e poi più dadi, fino a 12: animazione, facce e totale coincidono sui due dispositivi.
- [ ] Lanciare dadi da entrambi quasi contemporaneamente; verificare che tutti i risultati siano registrati una volta sola.
- [ ] Modificare i contatori di un eroe e di una truppa; verificare che l'avversario non modifichi né veda le schede private.
- [ ] Provare vista compatta e completa su smartphone/tablet e verificare che comandi e testi siano leggibili.
- [ ] Verificare che senza MVP non sia possibile confermare; selezionarne uno per ciascuna compagnia.

### 5. Disconnessione e recupero

- [ ] Scollegare temporaneamente un dispositivo: azioni condivise bloccate, QR/codice di rientro visibile quando previsto; riconnettere.
- [ ] Verificare che il timer non si fermi automaticamente per una disconnessione e torni sincronizzato.
- [ ] Uscire con il pulsante Esci: ritorno alla preparazione online, stanza recuperabile e armata invariata.
- [ ] Riaprire l'app e rientrare con stesso profilo/installazione e compagnia: punteggi, turni, dadi e schede private conservati.
- [ ] Provare a recuperare la stanza con un'altra compagnia: ingresso bloccato; selezionare quella originale e rientrare.

### 6. Conclusione, salvataggi e regressioni

- [ ] Confermare il risultato da un solo lato e poi annullare prima della doppia conferma; verificare blocco e successivo sblocco.
- [ ] Confermare entrambi e registrare il risultato prima da un lato, poi dall'altro; la stanza si chiude solo dopo entrambi i salvataggi e torna alla preparazione.
- [ ] Confrontare XP, influenza, ferite, MVP e storico con il risultato atteso della battaglia; nessuna ricompensa duplicata.
- [ ] Verificare che avanzamenti pendenti e ferite siano risolvibili e che il recupero della stanza chiusa non duplici le registrazioni.
- [ ] Avviare una nuova partita online e una battaglia offline con una compagnia di prova; verificare che i due percorsi restino indipendenti.

## Chiusura

Dopo esito manuale e risoluzione di eventuali anomalie: aggiornare changelog, eseguire il workflow APK sul main per pubblicare la release stabile, verificare installazione e PWA effettivamente distribuite e registrare l'approvazione. Solo dopo si passerà al progetto delle campagne multiplayer condivise.
