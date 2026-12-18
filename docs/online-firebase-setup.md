# Step 1 — Collegamento a Firebase

La configurazione riguarda esclusivamente il repository **lotr-bc-manager-online**.
Android e PWA usano lo stesso SDK JavaScript, incluso nelle rispettive compilazioni.
L’app locale non inizializza Firebase e non invia armate o fotografie al server.
Il pulsante **Verifica connessione** nella scheda Battaglia attiva una diagnostica su richiesta.

## Configurazione iniziale dalla console

1. Aprire https://console.firebase.google.com/ e creare un progetto dedicato (piano Spark gratuito; nessun account di fatturazione).
2. Disattivare Google Analytics se proposto: non serve al collegamento.
3. In Authentication, attivare il provider Anonymous.
4. In Realtime Database, creare il database in europe-west1 (Belgio), in modalità bloccata.
5. Nel tab Rules, pubblicare il contenuto di `database.rules.json`. Le regole negano ogni scrittura, permettendo solo la lettura diagnostica del proprio UID autenticato.
6. Registrare un'app Web nel progetto e copiare il relativo oggetto di configurazione. Aggiungere `databaseURL` copiandolo dalla pagina Realtime Database se non è già presente.
7. Sostituire `null` in `www/js/online-config.js` con l'oggetto pubblico Firebase Web (apiKey, authDomain, projectId, appId, databaseURL e gli eventuali altri campi forniti dalla console). Non inserire chiavi private, password, token amministrativi o file service account.
8. Se necessario, in Authentication > Settings > Authorized domains aggiungere `ghillinimarco-ai.github.io`. L'app Android usa il web runtime di Capacitor. Non è richiesta la registrazione di un'app Android Firebase per il solo SDK Web usato qui.

## Compilazione e verifiche

I workflow eseguono `npm ci`, `npm run test:online` e `npm run build:online`.
Il bundle generato (www/js/online-sdk.mjs) non è committato; viene creato durante ogni compilazione e incluso nel service worker della PWA.
Per una prova locale servire www tramite HTTP dopo la generazione del bundle.

- Prima di configurare Firebase il pulsante rimane disattivato. La modalità locale è comunque utilizzabile.
- Con Firebase configurato, premere **Verifica connessione**. La diagnostica autentica anonimamente, apre una connessione e prova a leggere il percorso protetto `connectionChecks/<uid>`. In caso positivo mostra il messaggio di verifica.
- La diagnostica non scrive nel database e chiude la connessione dopo la prova. L'identità anonima può essere riutilizzata dalla stessa installazione.
- Ripetere la prova da PWA e APK reali, con e senza connessione Internet. Controllare che la modalità locale continui a funzionare.

La sincronizzazione di partite, punteggi, cronometro e campagne sarà implementata negli step successivi con regole dedicate all'accesso dei membri.
Non attivare le regole pubbliche di test.
