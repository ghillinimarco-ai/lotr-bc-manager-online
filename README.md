
# ⚔️ LOTR Battle Company Manager Online

[![Latest Release](https://img.shields.io/github/v/release/ghillinimarco-ai/lotr-bc-manager-online)](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/releases/latest)
![Capacitor](https://img.shields.io/badge/Capacitor-8.6.3-blue)
![Node.js](https://img.shields.io/badge/Node.js-24-green)
![Java](https://img.shields.io/badge/Java-21-orange)
![Android SDK](https://img.shields.io/badge/Android%20SDK-36-green)
![PWA](https://img.shields.io/badge/PWA-Offline-purple)
![Platform](https://img.shields.io/badge/Platform-Android%20%7C%20Web-blue)

Applicazione non ufficiale per la gestione delle compagnie di battaglia
di Middle-earth Strategy Battle Game.

Il progetto permette di creare, gestire e conservare le proprie armate,
sia attraverso un'applicazione Android sia mediante una Progressive
Web App (PWA).


## Accesso all'applicazione Online

- [Versione Web / PWA](https://ghillinimarco-ai.github.io/lotr-bc-manager-online/)
- [Download ultima versione APK Android](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/releases/latest)
- [Repository GitHub](https://github.com/ghillinimarco-ai/lotr-bc-manager-online)
- [GitHub Actions](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions)
- [Versione offline indipendente](https://github.com/ghillinimarco-ai/lotr-bc-manager2)
- [Changelog multiplayer e storico della base offline](CHANGELOG.md)

### Release stabile account e multiplayer v25 (1.0.25)

- **Definitivamente approvata il 21 dicembre 2026.** [Release APK v25](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/releases/tag/v25), [Build APK #25](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50908034532), [Deploy PWA #37](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50907884773), [collaudo finale](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/issues/39).
- Account personali, verifica email, recupero password, profilo, backup selettivi, ripristino come copie, sincronizzazione con gestione conflitti e cancellazione account; integrazione nelle battaglie multiplayer e modalità ospite mantenuta. Menu laterale raggruppato e tutorial contesto online/account (capitoli 8–9).
- 531/531 controlli automatici distinti (63 validazioni, 339 regole, 95 online, 34 sicurezza backup); audit npm completo e produzione senza vulnerabilità rilevate. Firma permanente, Application ID, versione e checksum verificati.
- 40/40 verifiche manuali finali confermate da Marco: Step 22 (30), Step 23A (4), Step 23B in produzione (6). Nessuna nuova compilazione necessaria per la chiusura documentale.
- Commit di produzione `e1d44471bb95e3f7a6177315fc588bd2ece108c6`, contenuti identici alla candidata 1.0.24. Correzione di sicurezza `plist` 5.2.2, Capacitor 8.6.3 invariato. Prossima fase: Step 24, campagna online.

### Release precedente multiplayer v13 (1.0.13)

- [Capitolo 8 Battaglia online](docs/tutorial-online.md): 31 fumetti e 21 esercitazioni simulate; 12/12 controlli manuali confermati il 19 dicembre 2026.
- PWA #19 e APK candidato 1.0.12: 437/437 controlli automatici, nessuna differenza nel codice applicativo. [Release Android v13](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/releases/tag/v13) e [Build APK #13](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50501782143), pubblicati il 19 dicembre 2026. APK ufficiale e SHA-256 disponibili; PWA #19 invariata (stesso codice applicativo). 437/437 controlli automatici della build stabile superati; Step 14: 4/4 controlli in produzione confermati dall'utente il 19 dicembre 2026. Release definitivamente approvata: 437/437 controlli automatici e 16/16 controlli manuali (453/453 complessivi).

### Release precedente multiplayer v10 (1.0.10)

- [Release Android v10](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/releases/tag/v10), pubblicata il 18 dicembre 2026; [Build APK #10](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50393661209) e PWA #17 con lo stesso codice applicativo collaudato.
- [Collaudo generale multiplayer Step 11](docs/online-final-acceptance.md): 30/30 controlli manuali confermati dall'utente il 18 dicembre 2026, 327/327 test regole e 44/44 test online automatici superati.
- [Inviti e scanner QR](docs/online-invitations.md); [APK candidato v9](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50390069565#artifacts).
- Release pubblicata: 58/58 validazioni, 327/327 test regole, 44/44 test online, zero vulnerabilità npm; firma e checksum verificati. Collaudo finale della distribuzione Step 12: 6/6 controlli confermati dall'utente il 18 dicembre 2026. **Release v10 definitivamente approvata** (36/36 controlli manuali nei due step; 429/429 controlli automatici). Fase storica: precede l'introduzione degli account personali.

### Android: v5 (1.0.5), release precedente

- [Release Android v5](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/releases/tag/v5), Step 4 collaudato dall'utente.
- La PWA riceve anticipatamente i passaggi intermedi, a partire dallo [Step 5A](docs/online-match.md), con [schede di battaglia Online (Step 5B)](docs/online-units.md), [conclusione condivisa (Step 5C)](docs/online-aftermath.md), [dadi virtuali condivisi (Step 6)](docs/online-dice.md) e [riconnessione e recupero (Step 8)](docs/online-recovery.md).
- L'APK sarà pubblicato manualmente solo a una milestone approvata; le due app possono quindi avere temporaneamente funzionalità online differenti.

Per scaricare la versione più recente utilizzare sempre
il collegamento all'ultima release.


## Funzionalità principali

- Fondazione guidata, successione e reclutamento secondo le regole implementate.
- Avanzamenti automatici, ferite, cure, dadi virtuali e ricompense scenario.
- Battle company già avviata: ricostruzione libera di una compagnia esistente, seguita da conferma definitiva e gestione automatica.
- Parametri permanenti e saldi protetti nelle compagnie confermate; acquisti e scelte di gioco attraverso le procedure previste.
- Storico della campagna e diario JSON; scenari personalizzati con archivio, criteri PV, ricompense e import/export.
- Tutorial in nove capitoli, ripetibili separatamente o in sequenza, con ambiente dimostrativo isolato. Il capitolo 8 Battaglia online simula l'avversario e le azioni condivise senza collegarsi a Firebase; il capitolo 9 è dedicato all'account personale. [Collaudo capitolo 8](docs/tutorial-online.md).
- Account personali facoltativi, backup online selettivi, ripristino come copie e sincronizzazione controllata; modalità ospite e armate locali mantenute.

- Creazione e gestione di più compagnie di battaglia.
- Gestione dei membri delle compagnie.
- Gestione delle ferite e della progressione.
- Duplicazione delle armate.
- Importazione ed esportazione JSON.
- Esportazione PDF in stile fantasy con fotografie compresse, stemma, rating totale, influenza, oro e gerarchia.
- Gestione delle fotografie.
- Persistenza locale dei dati.
- Archiviazione delle fotografie tramite IndexedDB.
- Salvataggio e condivisione nativa su Android.
- Tutorial integrato.
- Funzionamento offline.
- Gestione degli aggiornamenti della PWA.

## Piattaforme supportate

### Android

L'applicazione Android viene generata tramite Capacitor
e compilata automaticamente mediante GitHub Actions.

Configurazione tecnica di produzione:

- Capacitor 8.
- Android SDK 36.
- Versione minima Android 7.0 (API 24).
- Firma digitale permanente.
- Versionamento automatico.
- Verifica del certificato SHA-256.
- Verifica dell'Application ID.
- Generazione checksum SHA-256 dell'APK.

Gli aggiornamenti devono essere installati senza disinstallare
la versione precedente, utilizzando APK con lo stesso Application ID,
lo stesso certificato e un versionamento compatibile.

### Web / PWA

La versione web viene pubblicata tramite GitHub Pages.

Funzionalità:

- Installazione come Progressive Web App.
- Service Worker versionato.
- Supporto offline dopo il caricamento iniziale.
- Persistenza locale.
- Gestione degli aggiornamenti.

## Stack tecnologico

| Componente | Versione / Tecnologia |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Persistenza | localStorage e IndexedDB |
| Capacitor Core | 8.6.3 |
| Capacitor Android | 8.6.3 |
| Capacitor CLI | 8.6.3 |
| Capacitor Filesystem | 8.1.6 |
| Capacitor Share | 8.0.3 |
| Node.js | 24 |
| Java | 21 |
| Gradle | 8.14.3 |
| Android SDK | 36 |
| CI/CD | GitHub Actions |
| Hosting Web | GitHub Pages |

Le dipendenze npm sono bloccate tramite package-lock.json.

La dipendenza indiretta tar utilizza un override alla versione
8.0.2, verificato durante la migrazione a Capacitor 8.

## Struttura del repository

```text
lotr-bc-manager2/
|
|-- .github/
|   `-- workflows/
|       |-- build-apk.yml
|       |-- pages.yml
|       `-- dependency-audit.yml
|
|-- native-android/
|   |-- MainActivity.java
|   `-- SaveDocumentPlugin.java
|
|-- scripts/
|   `-- validate-code.cjs
|
|-- www/
|   |-- css/
|   |-- js/
|   |-- index.html
|   |-- styles.css
|   |-- manifest.webmanifest
|   `-- sw.js
|
|-- capacitor.config.json
|-- icon-only.png
|-- package.json
|-- package-lock.json
|-- docs/
|   |-- ANALISI-TECNICA.md
|   |-- PIANO-RIORGANIZZAZIONE.md
|   |-- ARCHITECTURE.md
|   |-- BUILD.md
|   |-- MAINTENANCE.md
|   |-- SECURITY.md
|   |-- TESTING.md
|   `-- RECOVERY.md
|-- CHANGELOG.md
`-- README.md
```

Il progetto Android viene generato dinamicamente durante
l'esecuzione del workflow di compilazione.

## Compilazione automatica

La compilazione viene gestita tramite GitHub Actions.

Workflow principali:

| Workflow | Funzione |
|---|---|
| Build APK | Compilazione e firma manuale, solo a milestone approvata |
| Deploy PWA | Pubblicazione automatica su main per i collaudi intermedi |
| Dependency Audit | Analisi diagnostica delle dipendenze npm |

Il workflow Android utilizza:

- Installazione riproducibile con npm ci.
- Cache npm.
- Cache Gradle.
- Validazione del codice applicativo.
- Audit npm completo e di produzione.
- Firma mediante Keystore permanente.
- Controlli automatici di integrità.


La pubblicazione delle release APK e della PWA
è consentita esclusivamente dal branch main.

Le compilazioni eseguite sui branch di sviluppo
producono artifact di collaudo senza pubblicare
nuove versioni di produzione.

Il workflow Dependency Audit verifica le dipendenze
npm e viene eseguito anche automaticamente
con frequenza settimanale.

Le modifiche esclusivamente documentali non attivano
nuove pubblicazioni Android o PWA.


## Sicurezza

La firma permanente dell'APK permette di distribuire aggiornamenti
compatibili con le installazioni Android precedenti.

Il Keystore e le relative credenziali non devono essere
inseriti nei sorgenti del repository.


La migrazione a Capacitor 8 e l'override di tar
hanno permesso di eliminare le vulnerabilità npm
rilevate durante la migrazione.

Gli audit di produzione del 4 dicembre 2026
hanno restituito:

- Audit npm completo: 0 vulnerabilità.
- Audit npm produzione: 0 vulnerabilità.
- Integrità dei manifest npm verificata.
- Albero delle dipendenze valido.

Il branch main è protetto e la pubblicazione
è gestita mediante GitHub Actions.

Gli audit npm vengono ripetuti periodicamente.
Il loro esito può variare nel tempo e non costituisce
una garanzia assoluta di sicurezza.

## Conservazione dei dati

I dati vengono conservati localmente sul dispositivo
o nel browser utilizzato.

Si raccomanda di:

- Esportare periodicamente le armate in formato JSON.
- Conservare separatamente i backup e le fotografie importanti.
- Non cancellare i dati dell'applicazione senza un backup.
- Non disinstallare l'applicazione per effettuare un aggiornamento.
- Non modificare Application ID e certificato di firma.
- Verificare sempre la compatibilità dei backup prima del ripristino.


## Strategia di sviluppo

| Branch | Funzione |
|---|---|
| main | Produzione e versioni ufficiali |
| feature/* | Sviluppo di nuove funzionalità |
| fix/* | Correzione di anomalie |
| refactor/* | Riorganizzazione del codice |
| docs/* | Aggiornamento della documentazione |
| experiment/* | Sperimentazioni tecniche |
| backup/* | Punti di ripristino |

Ogni nuova modifica deve partire dalla configurazione
aggiornata del branch main.

Procedura raccomandata:

1. Creare un branch dedicato.
2. Applicare modifiche circoscritte.
3. Eseguire i workflow di validazione applicabili.
4. Collaudare gli artifact generati.
5. Creare una Pull Request.
6. Verificare le modifiche e autorizzare il merge.
7. Integrare nel branch main.
8. Verificare la pubblicazione in produzione.

Il branch `refactor/js-modularization-step1` ha ospitato il ciclo di sviluppo dalla Stable Release v97 alla v108. Il branch `patch-testing` è riservato alle correzioni di prova. Il repository PWA Test pubblica una candidata identificata da uno specifico commit sorgente, separatamente dalla produzione.

Non utilizzare main come ambiente sperimentale.


## Documentazione tecnica

| Documento | Descrizione |
|---|---|
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Architettura e organizzazione dei moduli |
| [BUILD.md](docs/BUILD.md) | Compilazione APK e pubblicazione PWA |
| [MAINTENANCE.md](docs/MAINTENANCE.md) | Manuale operativo di manutenzione |
| [SECURITY.md](docs/SECURITY.md) | Sicurezza, dipendenze e firma permanente |
| [TESTING.md](docs/TESTING.md) | Protocollo di collaudo e regressione |
| [RECOVERY.md](docs/RECOVERY.md) | Backup, recupero e ripristino |
| [CHANGELOG.md](CHANGELOG.md) | Storico delle modifiche |

### Documentazione storica

- [Analisi tecnica iniziale](docs/ANALISI-TECNICA.md)
- [Piano di riorganizzazione](docs/PIANO-RIORGANIZZAZIONE.md)

## Roadmap

- [x] Modularizzazione JavaScript.
- [x] Modularizzazione CSS.
- [x] Ottimizzazione della persistenza.
- [x] Gestione fotografie IndexedDB.
- [x] Esportazioni native Android.
- [x] Firma permanente APK.
- [x] PWA offline.
- [x] PWA Update Manager.
- [x] Validazione automatica del codice.
- [x] Cache npm e Gradle.
- [x] Migrazione Capacitor 8.
- [x] Aggiornamento Java 21.
- [x] Correzione delle vulnerabilità npm rilevate.
- [x] Documentazione tecnica.

- [x] Regression Testing.
- [x] Security & Integration Review.
- [x] Protezione del branch di produzione.
- [x] Merge to Main.
- [x] Stable Release v97 e aggiornamento v99.
- [x] Collaudo in produzione della prima stable.
- [x] Step 22 — Accettazione generale PWA (327/327).
- [x] Step 23 — Build e collaudo Android (8/8 aggiornamento, 40/40 funzionali).
- [x] Step 24 — Versionamento e preparazione Changelog.
- [x] Step 25 — Release v108, deploy PWA, collaudo in produzione e chiusura documentale.

Il progetto di riorganizzazione è stato completato
il 4 dicembre 2026.

### Stato della candidata del 15 dicembre 2026

- Commit applicativo collaudato: `8ddd312d13ad5798e59df08555743b8ace11b977`.
- Android 1.0.104: [Build APK #104](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/49646430874), 24/24 controlli manuali confermati dall'utente.
- PWA: [Build #202](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/49645297259) e [Deploy PWA Test #69](https://github.com/ghillinimarco-ai/lotr-bc-manager2-pwa-test/actions/runs/49645698272); 16/16 controlli Step 20 confermati dall'utente.
- 270/270 test automatici, audit npm senza vulnerabilità rilevate, firma e integrità APK verificate.
- Candidata storica, superata dalla candidata definitiva del 17 dicembre e dalla release stabile v108.

La PWA esclude MP3 e MP4 dalla cache offline; l'APK include i file musicali distribuiti con l'applicazione.

### Candidata definitiva — 17 dicembre 2026

- Commit applicativo: `19f606d05f9817cefcbcdacf4a4da2a633c65281`.
- Android 1.0.107: [Build APK #107](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/50039114157), compilazione e firma verificate.
- PWA: 327/327 controlli di accettazione confermati dall'utente (12 sezioni); ultima correzione grafica Tutorial verificata.
- Suite automatica: 318/318; audit npm senza vulnerabilità rilevate.
- Android: 8/8 controlli di aggiornamento senza perdita di dati e 40/40 controlli funzionali confermati dall'utente.
- Stato: candidata approvata, successivamente pubblicata come v108 dopo lo Step 25.
- Versionamento invariato: Version Code = numero del workflow Build APK, Version Name = 1.0.N, tag GitHub = vN. Il numero stabile effettivo viene registrato soltanto dopo la pubblicazione.
- Compatibilità: Application ID `com.tuonome.lotrroster`, firma permanente e identificatori della persistenza invariati.

### Esito finale della release v108 — 17 dicembre 2026

- [Build APK #108](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/50046525941): PASS, firma permanente, Application ID, versione e checksum verificati.
- [Deploy PWA #264](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/50046525972): PASS, commit di produzione verificato nei log.
- 318/318 test automatici superati in entrambi i workflow; audit npm senza vulnerabilità rilevate.
- 16/16 controlli essenziali sulla versione effettivamente distribuita confermati dall'utente.
- Riepilogo: 391 verifiche manuali confermate dall'utente e 318 test automatici (709 complessivi, senza contare due volte la suite ripetuta).
- Step 25.6: Changelog e documentazione finale consolidati. La release v108 è conclusa; i futuri sviluppi devono partire da una base allineata a main.
- I risultati non garantiscono copertura esaustiva di tutte le combinazioni di gioco e dispositivi.

### Aggiornamento v111 — 17 dicembre 2026

- [Pull Request #13](https://github.com/ghillinimarco-ai/lotr-bc-manager2/pull/13) integrated into main; commit di produzione: `d504c9088c7ffbc2a1e7c0d9d0cd91f844de3d1c`.
- Candidata: `dfdaab284bd3c1547cc73647b34bad4f7ae5675a`; [Build APK #110](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/50088648990) riuscita; conferma generale del funzionamento Android e autorizzazione alla pubblicazione ricevute dall'utente.
- PWA Test #98, #99 e #100 riusciti; 25/25 controlli manuali confermati dall'utente (6 iscrizione, 14 PDF, 5 menu).
- [Build APK #111](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/50090151976) e [Deploy PWA #265](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/50090151861): PASS; 325/325 test automatici in entrambi i workflow, stessa suite; 0 vulnerabilità rilevate dai due audit npm.
- Version Code 111, Version Name 1.0.111, certificato permanente, Application ID e checksum SHA-256 verificati nei log; tag v111 corrispondente al commit di produzione.
- Stato: release pubblicata e definitivamente approvata in produzione il 17 dicembre 2026. Tutti e 5 i controlli manuali sul prodotto distribuito sono stati confermati dall'utente, distinti dai 25 controlli PWA della candidata.

## Sviluppi futuri

- Introduzione di nuove funzionalità.
- Correzione delle anomalie segnalate.
- Ulteriore isolamento dei moduli.
- Introduzione progressiva di test automatizzati.
- Ottimizzazione continua delle prestazioni.
- Monitoraggio delle dipendenze e della sicurezza.
- Manutenzione della compatibilità Android e PWA.


## Crediti grafici

- Iscrizione dell'Unico Anello: [One Ring inscription.svg](https://commons.wikimedia.org/wiki/File:One_Ring_inscription.svg), Ssolbergj, 28 aprile 2008, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Adattamento vettoriale: tracciati appiattiti, righe unite, colore oro e disposizione circolare. La grafica adattata è distribuita con la stessa licenza. Sorgente locale: `www/js/ring-inscription.js`. Nessun collegamento remoto richiesto durante l'uso.

## Disclaimer

Questo progetto è uno strumento amatoriale non ufficiale.

Non è affiliato, approvato o sponsorizzato da Games Workshop
o dai titolari dei diritti relativi a The Lord of the Rings
e Middle-earth.

I marchi, i nomi e i contenuti appartenenti a terzi
rimangono di proprietà dei rispettivi titolari.
