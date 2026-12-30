# Step 24.12E — Adattività, accessibilità e regressione grafica

29/12/2026. D approvato, D4 8/8. Baseline main `916b8880dfcd4d6c040ca89614429f9ba4b3aee5`; sviluppo `327d80ec71d27af545de725f355c294be9686eb2`; candidata isolata 64, workflow #148. Roadmap confermata: E, N1–N6, tutorial F–I, 24.13 APK, 24.14 release. Nessuna riapertura di test manuali già approvati.

## Intervento
- Barra home su larghezze <=360 con tre pulsanti illustrati in una sola fila scorrevole (nessun taglio intenzionale del testo); nav e testata compatte ma con immagini più leggibili in landscape. Reflow di moduli e aree filtro, focus ring, avvisi visibili e rispetto di prefers-reduced-motion. Primi piani e iframe gioco non alterati.
- Ripristino del focus quando un pulsante di navigazione attivato da tastiera viene temporaneamente disabilitato dal renderer; focus su titolo quando un controllo interno scompare durante il cambio di schermata. Messaggio di errore portato in vista senza cambiare dati o validazione. Nessuna logica di gioco, Firebase, Worker, APK o pubblicazione ufficiale.
- Estesi test Playwright reali su due client: 320x640, 844x390 orizzontale, 640x480 (reflow equivalente a viewport ridotta, non test zoom nativo), 1280x800. Home, panoramica, amministrazione, regolamento, simulazione, cronache, notifiche, turni/calendario. Verifica label illustrate, assenza overflow orizzontale della pagina, nav una fila, superficie main utile, focus tastiera e reduced motion, errore visibile. Ripristino viewport originale; nessuna mutazione aggiuntiva dei dati. Sintassi JS/Python valida.

## Collaudo
Suite CI completa per chiusura blocco grafico. Candidata 64 invariata fino a successo. Manuale E solo controllo generale, non ripetere tutte le checklist A–D. Android nativo e versione definitiva nello Step 24.13. Non avviare N1 prima dell'approvazione E.

### Prima esecuzione #149
Suite codice, dominio, sicurezza, integrazione superate; il test browser ha superato reflow di simulazione, regolamento, home, panoramica e gestione, ma ha rilevato che il ritorno da viewport ampia a stretta può azzerare lo scroll della barra e nascondere la scheda selezionata. Corretto il renderer: riuso della funzione di scorrimento della scheda attiva anche al resize, listener rimosso al dispose; test preesistente mantenuto e nuovo controllo esplicito di visibilità dopo resize. Candidata 64 invariata. Nuova CI completa.

### Esito tecnico E — 29/12/2026
- Commit iniziale `84cf3b892c7d4b80441215f522db859917ec5145`; commit finale `16ddeb939592d61f2018adb6a0714f9f0fd604b6`.
- [Workflow #150](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52620663009): 1813/1813 controlli numericamente riportati, 74/74 validazioni, test grafico multiplayer a due client (390 e 1000 px) superato, 8 gruppi × 4 viewport = 32 verifiche reflow, navigazione da tastiera e reduced motion, 0 vulnerabilità npm (completo e produzione), PWA build riuscita e deploy ufficiale saltato.
- Artefatto ZIP 18186773623 verificato: JS/CSS corrispondenti ai blob, SW versionato al commit finale, configurazione isolata lotr-bc-campaign-test. PWA privata candidata **65** pubblicata con successo. Icone PNG rigenerate dalla build con pixel identici alla candidata 64.
- Main invariato `916b8880dfcd4d6c040ca89614429f9ba4b3aee5`; nessun intervento su Firebase, Worker, APK o PWA ufficiale. Nessuna modifica alle regole funzionali o dipendenze. Verifica zoom nativo e percezione visiva su dispositivi reali riservata al manuale, APK 24.13.

### Collaudo manuale E (in attesa)
- [ ] 1. Smartphone verticale: home, schede attive e archivi espandibili; icone in unica fila, scroll orizzontale delle sole barre, testi leggibili.
- [ ] 2. Rotazione smartphone/tablet: aprire Gestione o Notifiche e ruotare più volte; la scheda resta selezionata e visibile, nessuna perdita di stato durante il resize.
- [ ] 3. Tablet/PC: pannelli affiancati e adattivi in panoramica, gestione, regolamento, cronache, notifiche e turni; nessun overflow orizzontale della pagina.
- [ ] 4. Accessibilità: navigare da tastiera (Tab, Invio) e provare ingrandimento browser/testo; focus visibile, scheda attiva raggiungibile, campi e messaggi leggibili; verifica zoom nativo manuale non sostituita dal test reflow.
- [ ] 5. Verifica errori e ritorni: simulazione classifica locale con spareggi duplicati, messaggio raggiungibile, annulla/torna; non confermare azioni amministrative reali.
- [ ] 6. Regressione generale rapida: accedere a propria compagnia, aprire schede, consultare battaglie e storico, notifiche e uscire dalla modalità; nessun nuovo APK o collaudo dedicato A–D richiesto.

Non procedere a 24.12N1 senza approvazione manuale E. Approvati D e tutti i sottopassi precedenti; nessuna ripetizione dedicata necessaria.


## E1 — Rifinitura pulsanti (29/12/2026)
L'utente conferma il funzionamento di E e richiede allineamento estetico dei pulsanti alla modalità offline, più uscita compatta. Ripresi direttamente da tablet.css i colori crema–oro, il rilievo, Georgia per le azioni principali, acciaio scuro per le secondarie; conservate le tiles illustrate e la differenziazione delle azioni critiche. Header con pulsante testuale Esci campagna (nome accessibile invariato), larghezza contenuta e target 44 px. Nessuna modifica alla logica, Firebase, Worker, APK o produzione. Test browser esteso a stile effettivo e misura del nuovo pulsante durante il reflow. Collaudo in corso; N1 resta sospeso.

### Esito tecnico E1
- Commit applicativo `be0b09bb31e86c5bc5d2672d99720793ae401bc2`; [workflow #151](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52623847714) riuscito: 1813/1813 controlli numericamente riportati, 74/74 validazioni, test Playwright a due client con nuovi assert di stile/uscita, 32 verifiche reflow, zero vulnerabilità npm. Artefatto ZIP `18188527586`: hash dei blob e SW corrispondenti al commit, icone PNG rigenerate ma pixel identici, Firebase isolato invariato. Candidata privata **66** pubblicata, accesso del solo proprietario. Main e produzione invariati; nessun APK.
- Collaudo manuale finale E1 (non ripetere il collaudo di E già confermato):
  - [ ] 1. Pulsanti principali: doratura luminosa, rilievo e Georgia coerenti con modalità offline.
  - [ ] 2. Pulsanti secondari: grafica acciaio scuro, testo leggibile e ombre, anche nei sottomenu; operazioni critiche distinte.
  - [ ] 3. Smartphone: Esci campagna compatto, leggibile, testata meno alta, tiles di navigazione ancora in fila scorrevole; apertura e uscita corrette.
  - [ ] 4. Tablet/PC e rotazione: pulsanti coerenti, nessun taglio; ritorno alle campagne tramite tile distinta e uscita verso app principale.
Attendere approvazione E1/E definitiva prima di avviare N1.


## E2 — Ultima rifinitura intestazione e targhette (29/12/2026)
L'utente apprezza E1 e richiede etichetta «Uscita modalità campagna», centrare il testo delle azioni nella pergamena effettiva, intestazione Campagne online come il masthead offline. Riutilizzate regole di tipografia/ornamenti originali; sulla home titolo centrato a tutta larghezza sotto riga account/uscita, due righe esplicite nelle tre targhette; corrette due differenti posizioni delle pergamene nella navigazione interna. Nessuna modifica funzionale. Esteso test browser a 390x844 e geometria dei rettangoli di testo rispetto alle immagini, titolo e uscita. Collaudo in corso; N1 sospeso fino ad approvazione.

### Esito tecnico E2
- Commit applicativo `9e8a93f5887496a01f78076fae63c6d8e457622b`; [workflow #152](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52626766777) superato: 1813/1813 controlli numericamente riportati, 74/74 validazioni, test Playwright a due client con 8 schermate × 5 viewport = 40 verifiche di reflow, nuovo controllo geometrico del testo delle targhette e masthead, 0 vulnerabilità npm. Artefatto ZIP `18187699341` verificato (hash JS/CSS, SW, isolamento Firebase e PNG pixel identici); candidata privata **67** pubblicata. Main, Firebase, Worker, APK e PWA ufficiale invariati.
- Collaudo manuale finale E2: [ ] 1. Leggere tutte le tre targhette home nel perimetro della pergamena, su smartphone e tablet. [ ] 2. Titolo Campagne online in stile dell'app principale, ornamenti e maiuscolette; controllare menu interno. [ ] 3. Pulsante Uscita modalità campagna leggibile, compatto e funzionante. Resa percepita sul dispositivo reale da confermare. Attendere approvazione E definitiva prima di avviare N1.

## Approvazione definitiva — 29/12/2026
Marco: tutti e 3 i test manuali E2 superati, Step 24.12E definitivamente approvato. Autorizzato N1; non riaprire i collaudi dedicati A–E. Candidata 67 approvata.
