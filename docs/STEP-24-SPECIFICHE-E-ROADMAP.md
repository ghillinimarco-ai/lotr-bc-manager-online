# LOTR Battle Company Manager Online
## Step 24 — Specifiche funzionali definitive e roadmap operativa

**Versione documento:** 1.0 — 21 dicembre 2026  
**Stato:** progettazione funzionale 24.0 approvata (78/78 decisioni); piano operativo approvato da Marco il 22 dicembre 2026.  
**Implementazione:** Step 24.1 autorizzato; produzione non autorizzata.

## 1. Baseline e vincoli

- Repository: https://github.com/ghillinimarco-ai/lotr-bc-manager-online
- PWA: https://ghillinimarco-ai.github.io/lotr-bc-manager-online/
- Release stabile: https://github.com/ghillinimarco-ai/lotr-bc-manager-online/releases/tag/v25, versione 1.0.25, approvata il 21/12/2026.
- Chiusura: https://github.com/ghillinimarco-ai/lotr-bc-manager-online/issues/39
- Commit di produzione v25: e1d44471bb95e3f7a6177315fc588bd2ece108c6.
- Ultimo main verificato durante l'analisi iniziale: 916b8880dfcd4d6c040ca89614429f9ba4b3aee5. Differenze rispetto a v25: solo README, CHANGELOG, docs/TESTING. Da riverificare all'avvio dello sviluppo.
- Risultati baseline: 531/531 controlli automatici, 40/40 verifiche manuali dei cicli finali, zero vulnerabilità npm rilevate negli audit della release.
- Capacitor 8, Firebase Realtime Database, Authentication, SDK Web condiviso, JavaScript/CSS modulari, GitHub Actions e Pages.
- Conservare Application ID it.ghillinimarco.bcmanager.online, firma permanente Android, dati esistenti, aggiornamenti senza disinstallazione, modalità offline, backup, account, multiplayer ospite e personale, nove capitoli del tutorial e grafica fantasy.
- Nessun servizio a pagamento senza consenso; nessuna regola Firebase in produzione senza approvazione separata e test emulatore; nessun deploy ufficiale PWA senza autorizzazione esplicita.
- Il workflow Pages osservato pubblica modifiche applicative da main: evitare merge anticipati, verificare anche la configurazione effettiva dei workflow a ogni candidata. Nessun aggiornamento del tag v25.
- Prima APK candidata e checklist numerata; dopo approvazione, verifica PWA di anteprima; pubblicazione ufficiale solo con esplicito via libera. Le funzioni incomplete devono essere inaccessibili o in modalità dimostrativa, non esposte come operative.

## 2. Registro delle decisioni funzionali approvate (78)

Gli identificativi sono stabili e serviranno per collegare specifiche, commit, test e checklist. Tutte le scelte seguenti sono approvate da Marco; i dettagli tecnici nelle sezioni successive sono proposte da verificare prima dell'uso in produzione.

### 24.0 — Decisioni iniziali (12)

| ID | Decisione approvata |
|---|---|
| F01 | Campagne libere e a turni. |
| F02 | Copie delle compagnie indipendenti per ogni campagna. |
| F03 | Una compagnia attiva per giocatore per campagna. |
| F04 | Compagnie nuove o avviate secondo il regolamento. |
| F05 | Aggiornamento 24.4A R1: l'invito valido (anche condivisibile) autorizza l'ingresso diretto senza seconda approvazione del giocatore; richieste di ammissione senza invito restano soggette ad autorizzazione, se previste. L'approvazione della compagnia resta configurabile. |
| F06 | Visibilità delle compagnie avversarie configurabile dall'amministratore. |
| F07 | Conferma della battaglia da parte di entrambi i giocatori. |
| F08 | Partite offline consentite con successiva convalida. |
| F09 | Classifica a punti campagna con valori configurabili. |
| F10 | Osservatori se abilitati dall'amministratore. |
| F11 | Avanzamenti e gestione armate automatizzati come oggi, rettifiche amministrative tracciate. |
| F12 | Numero massimo di giocatori configurabile, limite iniziale 20. |

### 24.0A — Creazione e organizzazione (10)

| ID | Decisione approvata |
|---|---|
| A01 | Fondatore anche non giocatore. |
| A02 | Più amministratori nominabili dal fondatore. |
| A03 | Ingresso a campagna iniziata configurabile. |
| A04 | Approvazione delle compagnie facoltativa e configurabile. |
| A05 | Abbinamenti liberi, manuali o casuali a scelta dell'amministratore. |
| A06 | Numero di battaglie per turno configurabile. |
| A07 | Chiusura dei turni manuale. |
| A08 | Incontri non disputati: decisione amministrativa caso per caso. |
| A09 | Ritiro consentito, conservando risultati e storico. |
| A10 | Partecipazione contemporanea a più campagne. |

### 24.0B — Compagnie (12)

| ID | Decisione approvata |
|---|---|
| B01 | Unico selettore, con gruppi separati per armate personali e di campagna. |
| B02 | Importazione da campagne precedenti secondo regolamento. |
| B03 | Personalizzazione grafica libera, immagini locali. |
| B04 | Battaglie amichevoli con copia temporanea, nessuna progressione. |
| B05 | Recupero automatico della compagnia da altri dispositivi tramite account. |
| B06 | Offline: consultazione e bozze da convalidare al ritorno della rete. |
| B07 | Tre livelli configurabili di visibilità: riepilogo, intermedio e completo. |
| B08 | Rettifiche degli admin con motivazione e storico obbligatori. |
| B09 | Rettifica della propria compagnia da parte di un admin: approvazione di altro admin o partecipante delegato. |
| B10 | Sostituzione compagnia configurabile e autorizzata. |
| B11 | Punti classifica dopo sostituzione configurabili nel regolamento. |
| B12 | Esportazione nelle armate personali in qualsiasi momento come copia indipendente. |

### 24.0C — Battaglie e dopobattaglia (15)

| ID | Decisione approvata |
|---|---|
| C01 | Sfide dirette tra partecipanti, anche in tempi diversi. |
| C02 | Codici, link e QR facoltativi. |
| C03 | Data e ora facoltative. |
| C04 | Una sola battaglia ufficiale attiva per compagnia. |
| C05 | Scenario manuale, casuale o assegnato secondo regolamento. |
| C06 | Incontri offline preferibilmente programmati prima; ammesse bozze non programmate da verificare. |
| C07 | Discordanza: nuova proposta o contestazione con intervento amministrativo. |
| C08 | Punti campagna subito dopo conferma reciproca del risultato. |
| C09 | Dadi dopobattaglia: liberi, virtuali obbligatori o supervisionati. |
| C10 | Registro dei tiri con visibilità configurabile. |
| C11 | Progressioni automatiche con storico delle modifiche. |
| C12 | Nuova battaglia dopo proprio dopobattaglia completato; non serve attendere l'avversario. |
| C13 | Resa/abbandono secondo regolamento; niente sconfitte automatiche per disconnessione. |
| C14 | Annullamento concordato prima della registrazione definitiva. |
| C15 | Recupero partita in corso sullo stesso dispositivo; multidispositivo in uno step futuro. |

### 24.0D — Classifiche, regolamento e cronache (15)

| ID | Decisione approvata |
|---|---|
| D01 | Punteggio campagna a 3 o 5 risultati. |
| D02 | Classifica: totale, media o migliori N risultati. |
| D03 | Spareggi configurabili e ordinabili dall'amministratore. |
| D04 | Statistiche individuali secondo visibilità della campagna. |
| D05 | Albo d'onore opzionale con riconoscimenti automatici celebrativi. |
| D06 | Modifica del regolamento con versioni, storico e comunicazione. |
| D07 | Nuove regole per battaglie future, senza alterare quelle iniziate/concluse. |
| D08 | Opzioni automatizzate e regole narrative scritte. |
| D09 | Modelli riutilizzabili, archivio locale e import/export. |
| D10 | Proposte di scenari dei giocatori con approvazione amministrativa. |
| D11 | Ripetizione scenari configurabile, evitabile quando possibile. |
| D12 | Eventi narrativi con eventuali rettifiche amministrative tracciate. |
| D13 | Resoconti narrativi facoltativi dei giocatori dopo ogni battaglia. |
| D14 | Bonus/penalità classifica amministrativi con motivazione e storico. |
| D15 | PDF classifica, regolamento e cronache, JSON impostazioni. |

### 24.0E — Interfaccia e sicurezza (14)

| ID | Decisione approvata |
|---|---|
| E01 | Schede campagna con copertine fantasy e informazioni principali. |
| E02 | Copertine integrate nell'app. |
| E03 | Layout tablet adattivo con pannelli affiancati. |
| E04 | Centro notifiche interno. |
| E05 | Chat e notifiche push differite. |
| E06 | Abbandono fondatore: trasferimento proprietà o conclusione campagna. |
| E07 | Ritirati esclusi dalla classifica attiva, risultati e statistiche storiche mantenuti. |
| E08 | Espulsione con revoca accesso, motivazione e conservazione storico. |
| E09 | Archiviazione senza scadenza fissa, compatibilmente con le quote. |
| E10 | Eliminazione definitiva solo fondatore, conferma esplicita e possibilità di esportare. |
| E11 | Versioni obsolete: blocco delle sole funzioni incompatibili. |
| E12 | Capitolo 10 giocatori, capitolo 11 amministratori, sandbox offline. |
| E13 | Campagne private, solo invito o iscrizione autorizzata. |
| E14 | Autorizzazione separata e collaudo emulatore prima di ogni pubblicazione delle regole. |

## 3. Specifiche funzionali consolidate

### 3.1 Campagna e partecipanti

Creazione guidata: identità e copertina, organizzazione, compagnie, regolamento, riepilogo. Stati: preparazione, in corso, sospesa, conclusa, archiviata; eliminazione definitiva distinta. In preparazione si invitano e registrano i partecipanti; in sospensione si impediscono nuovi incontri, conservando possibilità controllate di chiudere quelli già attivi; in conclusa/archiviata storico e classifica sono in sola lettura.

Account personale con email verificata, nessun accesso ospite alle campagne. Ruolo amministrativo distinto dalla partecipazione sportiva: fondatore/admin possono non iscrivere una compagnia. Stati di iscrizione: richiesta, iscritto senza compagnia, attivo, osservatore, sospeso, ritirato, espulso. Il fondatore nomina/revoca amministratori e trasferisce proprietà. Inviti revocabili, rigenerabili; codice/link/QR condivisibile tra più profili distinti con limite usi e scadenza (demo 1–20 usi, 24h/7/30 gg); accesso diretto con invito valido, senza directory pubblica. L'invito non concede accesso ai dati privati né privilegi amministrativi. Le richieste di ammissione sono isolate. Applicare limite di 20 giocatori in modo concorrente e verificabile; ruolo di osservatore separato con proprio limite da definire prima della relativa fase.

Campagna libera: incontri autonomi, limiti opzionali. Campagna a turni: calendario, date facoltative per incontro, abbinamenti liberi/manuali/casuali, numero incontri configurabile, scenari assegnabili; chiusura sempre manuale, gestione degli incontri aperti caso per caso. Abbinamenti casuali evitano ripetizioni ove possibile; se numero dispari, gestione del riposo senza attribuzione automatica di punti salvo regola esplicita.

### 3.2 Compagnie

Copia indipendente all'iscrizione da nuova, personale o precedente campagna; conservare storico pregresso separato dalle statistiche della nuova campagna. Punti campagna iniziali zero. UID account, ID campagna, ID compagnia e revisione stabile separati. Una compagnia attiva per giocatore/campagna, sostituzione mediante nuova identità e conservazione della precedente. Le copie esportate non possono essere usate per sovrascrivere l'originale di campagna.

La copia ufficiale è persistita nel cloud dedicato; cache locale per consultazione e bozze. Fotografie, loghi/sfondi personali, note private restano locali. La compagnia di campagna usa le normali sezioni Home, Battaglia, Eroi, Truppe, Storico e il selettore raggruppato; protezione da modifiche libere a XP, risorse, caratteristiche e unità non consentite. Le normali progressioni, reclutamento, equipaggiamento e risorse usano il motore esistente. Rettifiche con motivazione, revisione precedente/successiva e autore; propria compagnia richiede approvatore distinto e autorizzato per quella rettifica. Il record non può essere riscritto silenziosamente.

Riepilogo: nome, fazione, giocatore (nome pubblico scelto), rating, consistenza, risultati e disponibilità. Intermedio: composizione, ruoli e equipaggiamento visibile. Completo: schede di gioco, XP, ferite, abilità e risorse consentite. Statistiche e cronache rispettano il medesimo livello di accesso; nessuna email condivisa. Le protezioni vanno imposte nel database, non solo in UI.

Battaglie amichevoli: copia sandbox temporanea senza effetti permanenti, anche offline; se si decide di salvare un risultato amichevole, non deve finire nello storico ufficiale o nella classifica. Esportazione in archivio personale consentita sempre come copia distinta; non contaminare il backup personale/sync automatico con oggetti ufficiali di campagna. Logout e cambio account isolano cache, bozze e sessioni per UID.

### 3.3 Incontri e dopobattaglia

Sfida diretta asincrona con accettazione, data/ora opzionali, eventuale link/QR per raggiungere la stanza. Controllo iscrizione, disponibilità e conformità prima della partenza. Prenotazione della compagnia e revisione iniziale per entrambe le parti; una partita ufficiale attiva per compagnia. Istantanea condivisa di scenario, rating, bonus e revisione regolamento; dati privati non vanno esposti al nodo stanza.

Riutilizzare room multiplayer, presenza, timer, punteggi per scenario, dadi, MVP, riconnessione, conferme e dopobattaglia; nascondere codice/QR quando entrambi sono collegati. Non consentire avvio con operazioni obbligatorie pendenti. Incontro offline programmato: scaricare stato iniziale e ottenere prenotazione prima di disconnettersi. Bozza non programmata: non costituisce prenotazione o risultato ufficiale; al ritorno online verificare revisioni, regole e assenza di altri incontri. Se non verificabile, sospendere per esame; mai sovrascrivere o attribuire automaticamente premi.

Risultato proposto contiene punteggi, scenario, durata se disponibile, MVP di entrambi, revisione del match e conferme. Ogni giocatore può confermare solo la stessa proposta; ogni correzione invalida entrambe le conferme. Non assegnare punti finché entrambe non sono registrate e accettate dal server. Contestazioni tramite nuova proposta o mediazione amministrativa con audit; amministratori non confermano per conto dell'avversario le proprie partite. Resa secondo regolamento; disconnessione non equivale a sconfitta. Annullamento consensuale prima del risultato definitivo, con liberazione sicura delle prenotazioni.

Risultato definitivo e dopobattaglia sono separati: attribuire punti classifica al risultato definitivo, anche se una progressione è ancora pendente. Ciascun giocatore completa le proprie operazioni, con aggiornamento della propria revisione e registro univoco. Una volta completate e confermate le operazioni obbligatorie, la sua compagnia torna disponibile anche se l'avversario non ha finito. Non rilasciare la prenotazione al semplice timeout locale. Dadi liberi, obbligatoriamente virtuali o supervisionati secondo regolamento; registro dei tiri. Virtuali: animazione esistente, niente rilancia, Usa i risultati. La supervisione dei tiri è separata dalla conferma automatica delle progressioni. La v1 non trasferisce i registri privati di una partita in corso a un altro dispositivo.

### 3.4 Classifica, regole e narrazione

Punti vittoria, punti campagna, influenza e rating distinti. Punteggio a 3 o 5 risultati, totale/media/migliori N, minimo partite se necessario, spareggi in ordine configurabile, posizioni condivise se parità completa. Classifica derivata da risultati definitivi e movimenti amministrativi con ID univoci e motivazione; non considerare proposte, partite amichevoli e bozze. Ritirati ed espulsi esclusi dalla vista attiva, risultati storici preservati. La sostituzione rispetta la politica punti scelta, senza cancellare il risultato avversario. I bonus/penalità sono separati dai punti della battaglia. La semantica precisa di bonus/penalità in media e migliori N, valori numerici ammessi e spareggi multipli deve essere congelata e documentata in 24.7.

Regolamenti versionati e immutabili dopo pubblicazione; nuovi incontri usano nuova versione, partite avviate e concluse mantengono la precedente. Non ricalcolare i punti già assegnati con nuove tabelle; eventuale cambio del metodo di ordinamento ricalcola posizioni per la vista attiva dai risultati registrati, non riscrive risultati. Regole automatiche dichiarative e validate (nessun codice utente), regole narrative in testo sicuro. Modelli locali riusabili e JSON, senza partecipanti o credenziali.

Scenari standard e personalizzati: riutilizzare editor/libro locale, importazione e proposte/approvazione, gruppi di sorteggio e opzione anti-ripetizione. Conservare snapshot di definizione, ruoli, punteggi e ricompense in incontro. Il protocollo online corrente supporta solo scenari standard 1–18; il nuovo percorso per custom deve essere testato esplicitamente e versionato.

Cronache: risultati, promozioni, reclutamenti, perdite, MVP, rating, iscrizioni/ritiri, turni, regolamenti, audit e comunicazioni. Cronaca di gioco accessibile secondo visibilità; audit con dati sensibili segregato. Eventi narrativi, resoconti facoltativi, avvisi e albo celebrativo senza premi automatici. Filtri/paginazione. PDF classifica, regolamento, cronache e JSON impostazioni; esportazioni rispettano i diritti di lettura. Nessuna importazione JSON può sovrascrivere una campagna esistente.

### 3.5 Interfaccia e ciclo di vita

Menu Campagne online: Le mie campagne, Crea, Unisciti, Archiviate. Schede con asset fantasy originali/integrati, contesto e azioni rilevanti; dashboard con partecipanti, compagnie, battaglie, classifica, calendario, statistiche, cronache, regolamento e amministrazione se autorizzata. Smartphone compatto, tablet con pannelli affiancati, coerente con grafica v25. Centro notifiche interno per richieste, sfide, risultati, turni e regolamenti; non push/email automatica/chat. Notifiche solo per eventi autorizzati, testo sicuro e stato letto per UID; non imporre letture di tutta la campagna in background.

Fondatore trasferisce proprietà o conclude/archivia prima di abbandonare. Ritiro/espulsione conservano risultati; espulsione revoca accesso con motivazione. Cancellazione account: nessuna possibilità di ripristinare diritti del vecchio UID; privacy e riferimenti storici gestiti con policy da collaudare, includendo cancellazione da v25. Conservare dati personali locali secondo v25. Campagne archiviate senza scadenza fissa entro quote; eliminazione solo fondatore, conferma esplicita, possibilità di esportazione e trattamento degli incontri pendenti e degli indici. Cache di altro UID non leggibile in UI; revoca verificata online, cache precedente non cancellabile da remoto. Capitoli 10 e 11 sandbox senza rete o dati reali, navigazione Avanti/Indietro/Esci, focus, isolamento e progressi precedenti conservati.

Esclusioni v1: campagna territoriale, chat, notifiche push, trasferimento partita attiva fra dispositivi, servizio server autoritativo a pagamento, foto cloud.

## 4. Architettura tecnica candidata (da validare)

Principio: riutilizzare la v25, separare i dati ufficiali di campagna da accountBackups e rooms, mantenere il gioco privato sul dispositivo ove non necessario. Realtime Database (non Firestore). Non migrare o riscrivere gli archivi esistenti in massa. Isolare i moduli nuovi; ridurre modifiche a online-lobby, state-storage, navigation e post-battle a integrazioni mirate. Un servizio di dominio deve essere condiviso fra APK e PWA; i dati della campagna non devono dipendere da localStorage come fonte ufficiale.

### 4.1 Schema logico preliminare (i nomi e gli antenati atomici non sono definitivi)

    /accountBackups/{uid}              esistente, invariato
    /connectionChecks/{uid}           esistente
    /rooms/{roomId}                   esistente, stanza v1 compatibile
    /campaigns/{campaignId}/metadata
    /campaignMembers/{campaignId}/{uid}
    /userCampaigns/{uid}/{campaignId} indice minimo di appartenenza
    /campaignInvites/{inviteToken}    accesso puntuale, non enumerabile
    /campaignJoinRequests/{campaignId}/{requestId}
    /campaignRules/{campaignId}/{rulesVersion}
    /campaignCompanySummaries/{campaignId}/{companyId}
    /campaignCompanyIntermediate/{campaignId}/{companyId}
    /campaignCompanyFull/{campaignId}/{companyId}
    /campaignRounds/{campaignId}/{roundId}
    /campaignMatches/{campaignId}/{matchId}
    /campaignLedger/{campaignId}/{operationId}
    /campaignEvents/{campaignId}/{eventId}
    /campaignAdminAudit/{campaignId}/{operationId}
    /campaignInbox/{uid}/{notificationId}

Schema indicativo: progettare gli antenati/esatte condizioni delle scritture correlate per garantire coerenza e autorizzazione anche in richieste concorrenti o dirette. Non concedere letture all'intera campagna che rendano aggirabili i livelli di visibilità. Evitare duplicazione di stato completo negli indici; rendere ogni indice derivato verificabile, ricostruibile oppure non autorevole.

Identità/scopi: campaignId, uid, companyId, matchId, roundId, rulesVersion, companyRevision, schemaVersion, protocolVersion, operationId. ID campagna e operazione non sequenziali/predicibili quando rilevante; token di invito ad alta entropia con revoca/scadenza e finalità limitata. Timestamp server per fatti ufficiali. Dati numerici e testo con limiti espliciti. Eventi di sicurezza e cronaca di gioco separati.

Fonte autorevole: appartenenza e permessi effettivi sul server; revisione ufficiale della compagnia; risultato immutabile con doppia conferma coerente; registro delle transazioni e rettifiche. Classifiche, statistiche e notifiche sono proiezioni, non totali scrivibili liberamente dal client. Snapshot ammissibili per esportazione e storico, non per sostituire stato ufficiale. Nessun segreto di amministrazione/chiave service account nel client.

### 4.2 Stati, transizioni e consistenza

Incontro (modello candidato): proposto -> accettato -> riservato/preparato -> in corso -> risultato proposto -> definitivo -> completo. Rami: rifiutato, annullato, contestato; sospensione/rete non attribuisce risultato. Stato del dopobattaglia indipendente per lato: pendente, in lavorazione, confermato. Risultato definitivo può essere raggiunto solo da conferme dei due UID sulla stessa revisione e definizione; qualsiasi modifica invalida conferme superate. Il blocco della compagnia vale dall'inizio autorizzato/preparazione riservata fino al proprio completamento o annullamento valido. Bozza offline non programmata non conta come lock ufficiale.

Per ogni scrittura: identità corrente -> membership / autorizzazione -> stato e revisione attesi -> validazione schema e transizione -> operationId idempotente -> conferma effettiva del server -> aggiornamento UI/cache. Se timeout, rileggere lo stato persistito prima di ripetere; una scrittura inviata può avere esito incerto. Non dichiarare successo su eventi locali ottimistici. Non applicare due volte premi se si ripete un tentativo. Quando uno stato deve cambiare insieme a un altro, testare atomicità oppure protocollo ripetibile e riconciliabile; no compensazioni distruttive.

Il modello gratuito client + regole non è un motore di gioco autoritativo: non garantisce veridicità dei dadi fisici o calcoli arbitrariamente manomessi dal titolare. Validazione server dei confini, revisioni, identità, modifiche ammesse, firme reciproche e audit. Testare fattibilità delle invarianti (prenotazione reciproca, limite membri, proiezioni, finalizzazione, trasferimento proprietà, chiusura account) nell'emulatore prima di approvare lo schema. Se una garanzia necessaria non è realizzabile senza backend privilegiato, fermarsi, proporre semplificazione sicura o richiesta di autorizzazione; non introdurre oneri o affidarsi a solo controllo UI.

### 4.3 Matrice di autorizzazione

| Azione | Fondatore | Admin | Giocatore | Osservatore |
|---|---|---|---|---|
| Lettura dati condivisi | Sì | Sì | Sì | Se ammesso |
| Lettura scheda altrui | Secondo livello | Secondo livello / permessi specifici | Secondo livello | Secondo livello |
| Gestione propria compagnia | Se giocatore | Se giocatore | Sì | No |
| Modifica compagnia altrui | Rettifica motivata | Rettifica motivata | No | No |
| Rettifica propria | Altro admin/delegato | Altro admin/delegato | No (normale gestione sì) | No |
| Sfida e conferma | Se giocatore coinvolto | Se giocatore coinvolto | Solo proprio incontro | No |
| Regolamento, turni, scenari | Sì | Sì | Proposte se previste | No |
| Ammissione/espulsione | Sì | Sì, nei limiti del ruolo | No | No |
| Bonus/penalità e contestazioni | Sì con audit e conflitto interessi | Sì con audit e conflitto interessi | No | No |
| Nomina/revoca admin, trasferimento proprietà | Sì | No | No | No |
| Archivio/eliminazione definitiva | Sì | No | No | No |
| Lettura backup personali altrui/email private | No | No | No | No |

Un delegato non diventa amministratore generale: autorizzazione circoscritta a singola operazione/stato, diversa dal soggetto che propone. Non permettere al fondatore di aggirare i vincoli delle proprie partite o rettifiche.

### 4.4 Moduli candidati

| Modulo | Compito |
|---|---|
| campaign-core.js | Schema, validazione, transizioni, regole dichiarative |
| campaign-storage.js | Cache per UID, bozze offline, recupero, revisioni |
| campaign-members.js | Ruoli, inviti, iscrizioni, deleghe |
| campaign-companies.js | Copie ufficiali, proiezioni e collegamento motore di gioco |
| campaign-matches.js | Sfide, lock, assegnazione a rooms, risultato |
| campaign-aftermath.js | Operazioni idempotenti, avanzamenti, registro tiri |
| campaign-ranking.js | Classifica e statistiche derivate |
| campaign-rules.js | Versioni, preset e libreria scenari |
| campaign-history.js | Eventi, cronache, audit, PDF |
| campaign-notifications.js | Inbox interna |
| campaign-ui.js / css/campaign.css | Layout adattivo e dashboard |
| src/campaign-sdk.mjs | Trasporto Firebase da integrare nel bundle SDK esistente |
| tutorial-campaign.js | Sandbox capitoli 10 e 11 |
| scripts/test-campaign.cjs | Test dominio, UI e regressioni |
| scripts/test-campaign-rules.mjs | Test regole in emulatore |

Nomi indicativi; prima di creare nuovi file riesaminare moduli reali e dipendenze. Non aggiungere dipendenze inutili. Integrare risorse in build APK, PWA, Service Worker e verifiche risorse. Feature flag di candidata non sostituisce le regole server.

## 5. Roadmap di implementazione

Rami di sviluppo dedicati avviati da main aggiornato. Base di integrazione provvisoria: feature/campaign-step24 (nome proposto). I sottorami possono partire da integrazione aggiornata della campagna, che contiene main e gli step approvati, evitando divergenze o merge incompleti su main. Verificare regolarmente main e conflitti. Le candidate hanno versionCode crescente e firma originale; non riservare ora numero di release stabile. APK candidato usa artifact non pubblico o release candidata isolata, non modifica v25. Le candidate PWA sono solo anteprime finché Marco non autorizza il deploy ufficiale.

| Step | Dipendenze | Obiettivo e perimetro | Gate di uscita / criteri minimi |
|---|---|---|---|
| 24.1 Fondamenta tecniche | 24.0 + autorizzazione specifica | Ricognizione main/CI, modello, schema, versioni, cache e regole in emulatore; fixture sintetiche, test di concorrenza. | Invarianti con richieste dirette e racing; zero regressioni; nessun deploy né dati produzione; decisione go/no-go fattibilità. |
| 24.2 Creazione campagne | 24.1 | Menu, elenco, creazione guidata, configurazione e stati base; schede e copertine iniziali; inbox tecnica. | Creazione/lettura/sospensione/archivio; estranei negati; modalità demo o backend di test; navigazione smartphone/tablet. |
| 24.3 Partecipanti e inviti | 24.2 | Inviti/codice/link/QR, ammissione, ruoli, osservatori, nomina e revoca; limite giocatori atomico. | Concorrenza al limite, accessi vietati, rifiuto/revoca/scadenza, account verificato, notifiche richieste. |
| 24.4 Compagnie | 24.3 | Copie indipendenti, selettore, proiezioni, revisione, bozze, recupero account, export personale, amichevoli. | Isolamento A/B, nuovi/vecchi, dispositivo diverso, conflitti, account switch, offline/rete, nessuna doppia scrittura o perdita; livelli visibilità server-side. |
| 24.5 Battaglie | 24.4 | Sfide asincrone, prenotazioni, lock, collegamento rooms, snapshot regole/scenario, modalità standard e MVP. | APK↔APK, APK↔PWA, PWA↔PWA; stesso roster due match negato; rientro, partita normale v25 invariata, annullo prefinale. |
| 24.6 Dopobattaglia | 24.5 | Risultato immutabile e ledger, offline programmato e bozze, operazioni idempotenti e recupero; contestazione e supervisione nei percorsi essenziali. | Doppia conferma stessa revisione, replay, timeout, perdita rete, crash prima/dopo ack, premi una volta, nuovo incontro a proprio completamento. |
| 24.7 Classifica e statistiche | 24.6 | 3/5 risultati, totale/media/migliori N, minimo, spareggi, rettifiche, sostituzione punti, albo onore. | Fixture parità, 0 partite, ritiri, bonus/penalità, versioni, classifica ricostruibile senza trust del client. |
| 24.8 Cronache | 24.6–7 | Diario, storico filtrato, narrazione, notifiche e PDF classifica/cronache; viste separate audit/gioco. | Paginazione e visibilità; eventi unici; esportazioni e resa mobile/tablet; niente dati privati. |
| 24.9 Regolamento e scenari | 24.5–8 | Modelli JSON, versioni, scenari personalizzati online, proposte e sorteggio; PDF regolamento, eventi narrativi. | Nuove regole non retroattive, snapshot e criteri con ruoli, import malevoli respinti, compatibilità standard, anti-ripetizione con fallback. |
| 24.10 Turni e calendario | 24.5, 24.7–9 | Free/manuale/casuale, limiti incontri, abbinamenti, chiusura manuale, stato incompleti. | Dispari, rivincite, proroga, incontri pendenti, chiusura con decisione motivata, nessuna alterazione risultati. |
| 24.11 Amministrazione avanzata | 24.3–10 | Rettifiche, deleghe, sostituzioni, ritiri/espulsioni, trasferimenti, cancellazione e archiviazione; procedure operative di privacy. | Niente escalation o auto-approvazione; audit; account rimosso da v25 e nuova versione; perdita ruolo, indici, cache, recupero controllato. |
| 24.12 Grafica e tutorial | 24.2–11 | Restyling finale coerente, layout, notifiche, tutorial 10/11 offline e progressi isolati. | Smartphone/tablet, landscape, testi e popup, focus e blocco, Avanti/Indietro/Esci, zero chiamate reali sandbox. |
| 24.13 Collaudo generale | 24.1–12 | Integrazione, regressioni, sicurezza, carico/quote, recupero e compatibilità v25, audit, doc. | Tutti i test baseline e nuovi superati; APK firmata candidata; PWA anteprima collaudata dopo APK; autorizzazioni registrate; nessun blocker. |
| 24.14 Release stabile | 24.13 | Approvazione esplicita, regole compatibili autorizzate, merge, build/tag nuovi e deploy ufficiale, README/CHANGELOG/test. | Certificato e ID invariati, checksum APK, versione crescente, commit/tag/artifact/PWA allineati; collaudo reale e chiusura documentale. |

Ogni step con checklist numerata, issue/documento di accettazione e commit verificabili; ogni passo funzionalmente incompleto resta isolato dalle funzioni stabili. I numeri di test verranno fissati dopo aver scritto i casi, non dichiarati anticipatamente come superati. Non è necessario pubblicare una release stabile a ogni step. Eventuali adeguamenti alla sequenza vanno comunicati esplicitamente con impatto e motivo.

## 6. Piano dei test trasversali e condizioni di arresto

1. Regressione: suite 531 baseline, account, sync/backup, cancellazione, offline, multiplayer ospite/personale, tutorial 1–9, PDF/JSON e scenario custom. Confrontare test distinti, non inventare totale.
2. Sicurezza emulatore: accesso anonimo, non verificato, outsider, ruolo scaduto, terzo utente, UID sbagliato, campi/manomissioni, query ai nodi genitore, enumerazione, superamento limiti, rimozione/cambio ruolo, accessi da v25, deleghe e cancellazioni. Test positivi e negativi via SDK/REST, non solo UI.
3. Concorrenza: ammissioni simultanee, inviti revocati durante accesso, due lock su una compagnia, doppia conferma/revisione, scrittura offline vs altro device, replay e crash, conferme da stessa identità, sostituzioni, rettifiche.
4. Offline/recovery: cold start cache, account switch, revoca rilevata online, prenotazione programmata, bozza senza prenotazione, dati non sincronizzati, operazioni in verifica; non presentare una bozza locale come dato ufficiale.
5. Compatibilità: APK aggiornata senza reinstallare, PWA Service Worker e aggiornamento, PWA↔APK e v25↔nuova versione per multiplayer normale, sessioni e notifiche, regole additive compatibili.
6. UX: piccoli smartphone, tablet grandi, verticale/orizzontale, zoom/testi, menu, riepiloghi leggibili, immagini originali integrate, accessibilità di pulsanti/stati e conferme.
7. Sostenibilità: test sintetici a 20 giocatori, osservatori con cap da definire, listener per schermata, payload/cronache paginati, storage/stima download, misurare connessioni reali senza promettere capacità illimitata. Piano Spark come riferimento (100 connessioni simultanee, 1 GB archivio, 10 GB/mese download secondo documentazione consultata nella progettazione; verificare quote correnti/consumi prima dei test). Non introdurre funzioni a pagamento.
8. CI/release: npm audit, validazione JS/HTML/JSON, regole, firma, ID app, versionCode/versionName, SHA-256, artefatti, tag, esito build e verifica PWA ufficiale solo dopo autorizzazione.
9. Incidenti e rollback: mantenere v25 invariata; conservare regole precedenti e procedura di sospensione campagne. Per Android rollback funzionale tramite nuova build con versionCode crescente, non forzare downgrade/disinstallazione; per PWA verifica cache/Service Worker. Rollback regole da analizzare rispetto ai dati nuovi, non cancellarli automaticamente.

Stop obbligatorio per fallimento di isolamento dati, regole troppo permissive, premi duplicati, perdita di progressi, sovrascrittura armate/backup, impossibilità di garantire lock e transizioni critiche, incompatibilità v25, firma diversa, costi imprevisti o mancata autorizzazione produzione. Segnalare l'evidenza e non procedere alla pubblicazione.

## 7. Gate tecnici da chiudere prima della specifica implementativa di ciascuna area

Le 78 preferenze approvate restano valide. I seguenti dettagli non sono ancora stati approvati come algoritmo definitivo, limiti numerici o schema fisico:
- 24.1: dimostrare coerenza e autorizzazioni del modello, compatibilità con regole attuali, separazione proiezioni private/pubbliche, percorso test emulatore/anteprima senza rischio produzione. Verificare costo effettivo, account/connessioni disponibili e soglia dimensioni.
- 24.3: limite osservatori, scadenze default e inviti, rate/limiti richieste e policy di ammissione, esiti idempotenti.
- 24.4: contratto di salvataggio del roster, confini delle modifiche automatiche vs regole manuali, validazione della copia iniziale, transizione cache/revisione e gestione dei conflitti, deleghe.
- 24.5–6: istanti di lock/rilascio, perimetro registri offline, scadenza/proroga prenotazioni, politica recupero esiti incerti; modalità di supervisione senza diventare conferma admin del risultato; riconciliazione se una compagnia è stata modificata prima del caricamento della bozza.
- 24.7: soglie dei risultati per campagna, bonus/penalità quando ordinati per media o migliori N, punteggi negativi se consentiti, spareggi con parità multiple e precisione, effetti sostituzione.
- 24.9–10: regole automatizzabili effettivamente supportate, fallback sorteggio, transizione turni con partite pendenti, incontri senza avversario e politica casi particolari.
- 24.11: approvazione rettifiche dell'admin/delega, effetti rettifiche dopo battaglie successive (no rollback arbitrario), account orfani e chiusura da v25, policy archiviazione/cancellazione e minimizzazione. Se occorre intervento privilegiato o procedura manuale per pulizia, documentare i limiti e chiedere approvazione prima di introdurla.
- 24.13: soglie pratiche dati/listener/monitoraggio, criteri di compatibilità e procedura rollback provata.

Questi gate non autorizzano modifiche del comportamento concordato. Eventuali scelte che cambiano requisiti funzionali saranno sottoposte a Marco.

## 8. Riferimenti e approvazione

Repository e documentazione:
- docs/ARCHITECTURE.md, docs/online-rooms.md, docs/online-aftermath.md, docs/online-recovery.md, docs/account-step18.md, docs/account-step19.md, docs/account-step20.md, docs/CUSTOM-SCENARIOS.md e docs/TESTING.md (main, verificati nell'analisi iniziale dove pertinenti).
- src/online-sdk.mjs, src/account-auth.mjs, src/account-backup.mjs, www/js/online-match.js, online-setup.js, online-lobby.js, online-company.js, state-storage.js, post-battle.js, account-sync.js, database.rules.json, .github/workflows/pages.yml e build-apk.yml.
- Firebase: https://firebase.google.com/docs/rules/rules-behavior ; https://firebase.google.com/docs/rules/data-validation ; https://firebase.google.com/docs/database/web/read-and-write ; https://firebase.google.com/pricing (verificare nuovamente al momento dell'implementazione).

AUTORIZZAZIONE RICEVUTA (22 dicembre 2026): approvazione del piano operativo e avvio del solo Step 24.1. Dopo l'autorizzazione: riverificare main, aprire ramo dedicato e issue di tracciamento, conservare questa specifica come documentazione di progetto, realizzare fondamenta e test in ambiente isolato. Nessun deploy PWA, release stabile o modifica regole Firebase senza i rispettivi gate.

Questo documento è una specifica di progettazione, non un report di implementazione o di collaudo: non attesta l'esito di test o build; produzione Firebase, APK e PWA non autorizzata.

## 9. Addendum definitivo Step 24.12 — 28 dicembre 2026

Le 78 preferenze originarie rimangono valide per le campagne libera/a turni. Sono aggiunte 18 decisioni approvate per la nuova modalità narrativa, raccolte in [STEP-24.12N-PROGETTAZIONE-CAMPAGNE-NARRATIVE.md](STEP-24.12N-PROGETTAZIONE-CAMPAGNE-NARRATIVE.md), versione 1.0. Step 24.9–11 definitivamente approvati (1731/1731 automatici, 74/74 validazioni, PWA rev.51); restyling senza regressioni né riapertura di test manuali dedicati già approvati.

| Sottopasso | Ambito | Gate |
|---|---|---|
| 24.12N0 | Progettazione narrativa (18/18 approvate, conclusa) | Chiusura documentale |
| 24.12A | Analisi, direzione visiva, prototipo smartphone/tablet | Approvazione grafica preventiva |
| 24.12B | Home campagne, copertine, navigazione dedicata | PWA isolata, test mirati |
| 24.12C | Panoramica, incontri, calendario, classifiche | PWA isolata, test mirati |
| 24.12D | Amministrazione, regolamenti, cronache, notifiche, dialoghi | PWA isolata, test mirati |
| 24.12E | Adattività, accessibilità, coerenza e regressione grafica | Regressione completa al termine del blocco |
| 24.12N1 | Modello narrativo e validazione del grafo locale | Invarianti, versionamento, compatibilità |
| 24.12N2 | Editor grafico illustrato, modelli, anteprima | Test grafo/editor, import/export |
| 24.12N3 | Backend e sicurezza, schieramenti fissi, visibilità | Emulatore completo, dimensione regole, compatibilità; stop se non fattibile gratuitamente |
| 24.12N4 | Incontri ufficiali, slot, aggregazione, pareggio ed eccezioni | Concorrenza, integrazione e sicurezza |
| 24.12N5 | Percorso condiviso, vista giocatori, cronache e finale | PWA isolata, due client, offline e storico |
| 24.12N6 | Integrazione e collaudo narrativo | Suite completa, accettazione |
| 24.12N7 | Navigazione adattiva per ruolo, modalità e deleghe (proposta da Marco, dettaglio grafico da approvare) | PWA isolata, verifica permessi e cambio ruolo |
| 24.12F | Motore tutorial, sandbox senza Firebase, menu con immagini per 11 capitoli | Tutela progressi 1–9, isolamento offline |
| 24.12G | Capitolo 10, giocatori incluse campagne narrative | PWA isolata, percorso completo |
| 24.12H | Capitolo 11, amministrazione incluse campagne narrative | PWA isolata, percorso completo |
| 24.12I | Regressione e chiusura 24.12 | Suite completa, approvazione |
| 24.13 | Collaudo generale e APK candidata | Firma e ID invariati, aggiornamento senza disinstallare |
| 24.14 | Preparazione e pubblicazione release stabile | Autorizzazione esplicita produzione, PWA ufficiale, APK |

Ordine vincolante: A–E → N1–N6 → N7 → F–I → 24.13 → 24.14. Collaudi mirati per modifiche circoscritte; suite completa alla chiusura dei blocchi principali e per modifiche critiche. Non ridurre controlli main o release. Pubblicazione regole solo su lotr-bc-campaign-test dopo emulatore, autorizzazione permanente; produzione solo previa autorizzazione esplicita. APK solo da 24.13. Non avviare sottopasso seguente senza approvazione manuale del precedente. L'eliminazione fisica definitiva e il ripristino da JSON storico restano fuori perimetro già documentato.


**Precisazione 24.12A (28 dicembre 2026):** disposizione generale approvata con correzione: ogni partecipante deve avere accesso diretto alla propria compagnia iscritta, consultabile e modificabile con i normali controlli (incluso wargear dopo il dopobattaglia). 24.12B introduce accesso e navigazione, 24.12C comprende un sottopasso funzionale dedicato per verificare/completare il salvataggio ordinario, con gate di sicurezza e collaudo prima di proseguire. Veste grafica definitiva coerente con app principale; il prototipo non definisce identità alternativa. Vedi [revisione 24.12A](STEP-24.12A.md).


## Addendum menu per ruolo (richiesta Marco)
Dopo N6 e prima di F–H: Step 24.12N7. Presentare preventivamente una proposta grafica distinta per giocatore, admin, fondatore e osservatore, considerando i ruoli combinati, le deleghe puntuali, lo stato campagna e la modalità (libera, a turni, narrativa). Calendario, mappa e regolamento consultabili secondo autorizzazioni e visibilità; gestione, editor e operazioni amministrative separati dai comandi giocatore. Le funzioni riservate al fondatore non diventano disponibili a un admin. Ridurre ingombro smartphone, conservare tap e stile app principale. La UI non sostituisce le autorizzazioni server; testare revoca, deep link e cambio ruolo, nessuna nuova concessione di permesso. Dettaglio UX da approvare a N7. Tutorial 10–11 successivi riflettono i menu definitivi. Nessun cambiamento dell'ordine N3C2–N6.

## Avvio N4 — 31 dicembre 2026
N3 definitivamente approvato (8/8 manuali N3C, candidata 74). Scomposizione tecnica progressiva N4: A modello slot e abbinamenti/aggregazione pura con fixture sintetiche; B stato autorevole, prenotazioni e snapshot scenario, CAS e guardie su roster/ruoli; C collegamento al motore delle battaglie ufficiali e doppia conferma online/offline, integrazione dopobattaglia indipendente e recovery; D chiusura nodo e spareggi/eccezioni con audit, collaudo due client e regressione. Sequenza indicativa da affinare dopo verifica delle dipendenze; nessuna attivazione incompleta in PWA, né nuovo namespace/regole senza gate. N5 resta dedicato alla progressione condivisa, cronache e vista giocatore/finale; N7 prima dei tutorial. Ogni gate manuale resta soggetto all'approvazione di Marco.
