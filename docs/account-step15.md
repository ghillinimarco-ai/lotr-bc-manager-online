# Step 15 — Account personale (approvato)

Piano Firebase Spark: nessun passaggio a Blaze, nessuna nuova dipendenza, nessun servizio a pagamento. L'account è facoltativo e accessibile dal pulsante Account anche senza armata selezionata. Questo step abilita solo autenticazione, non backup/sincronizzazione: IndexedDB, foto e storico rimangono locali. Google Sign-In, eliminazione account e policy di accesso ai dati cloud saranno trattati separatamente; non sono richiesti per email/password.

## Identità e sicurezza

L'app Firebase `bc-manager-personal-account` è distinta da `bc-manager-online` (autenticazione anonima delle stanze). Non vengono collegati, sostituiti o disconnessi gli utenti anonimi durante le operazioni account. Nessuna modifica alle regole RTDB o ai dati delle battaglie; nessun database personale attivato. Firebase gestisce le credenziali e la sessione; la UI non salva password. L'email di verifica fallita non annulla la registrazione: il pulsante permette di reinviarla. Stato della verifica rileggibile esplicitamente. Il reset non rivela se l'indirizzo esiste. Il modulo non richiede rete all'avvio dell'app e può essere chiuso durante un errore o una richiesta. Le email sono in italiano. Abilitare in futuro la protezione degli account e le autorizzazioni per il salvataggio prima di distribuire i dati cloud.

## Configurazione Firebase (necessaria per i test reali)

Nel progetto Firebase già usato per il multiplayer: Authentication → Sign-in method → Email/Password → Enable → Save. Lasciare Anonymous abilitato. Non abilitare Email link (passwordless), SMS, Blaze, Storage o Firestore in questo step. Non modificare eventuali impostazioni condivise della produzione. Verificare che il piano sia Spark. [Guida ufficiale](https://firebase.google.com/docs/auth/web/password-auth).

## Checklist manuale (12)

- [x] Aprire Account senza armata selezionata, chiuderlo e continuare senza registrazione.
- [x] Aprire Account con armate esistenti: nessuna modifica a nome, dati, foto e storico.
- [x] Creazione account: email non valida, password troppo corta, conferma differente e campi vuoti bloccati.
- [x] Registrare un indirizzo di prova reale; controllare lo stato email da verificare.
- [x] Ricevere l'email, verificarla nel browser e premere Ho verificato l’email; stato aggiornato.
- [x] Disconnettersi e accedere con credenziali corrette; account riconosciuto.
- [x] Provare password errata; errore comprensibile, nessuna sessione aperta.
- [x] Richiedere recupero password, aprire email, impostare nuova password e accedere.
- [x] Chiudere e riaprire l'app; aprire Account e verificare la sessione ripristinata.
- [x] In assenza di Internet, controllare che accesso/registrazione non blocchino l'app; una battaglia locale resta disponibile.
- [x] Con account connesso e poi disconnesso, verificare partita online e rientro stanza con lo stesso dispositivo; nessuna modifica all'identità anonima.
- [x] Provare PWA e APK su smartphone/tablet: pulsante, dialogo, tastiera e tutorial; i salvataggi restano locali.

Il collaudo live richiede provider attivo, un indirizzo controllato dal tester e una build candidata. La release v13 resta invariata; nessun deploy sul ramo main prima dell'approvazione.

## Esito definitivo — 19 dicembre 2026

APK #14: 12/12 test confermati. [PWA #21](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50504850719): deploy e 8/8 controlli PWA confermati. 446/446 verifiche automatiche per build; 466/466 verifiche complessive. Firebase Spark: Email/password e Anonimo attivi. Step 15 approvato. Tag Android stabile v13 invariato.
