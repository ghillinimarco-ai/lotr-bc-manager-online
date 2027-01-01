# Step 24.12F — Fondamenta tutorial campagne

N7D-R1 approvato dall'autore (11/11). Questo sottopasso prepara il motore e il catalogo dei tutorial prima dei percorsi completi G (giocatori) e H (amministratori).

- Undici capitoli numerati e illustrati con immagini univoche già integrate e precache; versioni e ID dei capitoli 1–9 invariati.
- Due anteprime di collaudo, disponibili solo nella candidata isolata, non registrano completamenti né fanno parte del percorso completo finché i capitoli non saranno pronti.
- Proiezione locale fittizia con navigazione per ruolo; nessun servizio Firebase/Worker, nessuna campagna reale o chiamata al motore campagne. Riuso del motore di checkpoint, guardia eventi, focus e dialoghi. Il sandbox ripristina l'archivio e la scheda iniziali.
- Protezioni di ingresso in presenza di operazioni account/backup/lobby in corso; sincronizzazione sospesa durante il tutorial e ripresa dopo l'uscita.
- Main, produzione, Firebase, Worker, APK invariati. Nessun nuovo asset remoto e nessun servizio a pagamento.

## Checklist manuale (candidata isolata)

- [ ] 1. Aprire Tutorial; verificare undici capitoli, ciascuno con immagine, titolo e stato leggibile.
- [ ] 2. Controllare che i progressi storici dei capitoli 1–9 siano conservati e che siano ripetibili.
- [ ] 3. Aprire l'anteprima 10: campagna di prova, Compagnia e riepilogo dimostrativo; nessuna Gestione.
- [ ] 4. Aprire l'anteprima 11: campagna di prova, Gestione e convalida dimostrativa.
- [ ] 5. Provare tocchi non previsti, Indietro e Avanti; solo l'azione evidenziata deve far progredire.
- [ ] 6. Ripetere dopo caricamento candidato in modalità aereo; nessun account necessario o errore di rete.
- [ ] 7. Uscire a metà e al termine; controllare armata, schermata, campagne e account effettivi invariati, capitoli 10/11 non completati.
- [ ] 8. Su smartphone e tablet verificare menu, focus, scorrimento e dialoghi, senza debordamenti.

I percorsi completi 10/11 non sono ancora disponibili; verranno implementati solo dopo l'approvazione di F.

## Candidata di collaudo — 1 gennaio 2027

- Commit applicativo `175ccad25d77feb013a66c167598df9853f7cd29`; commit finale CI `e41a11e7a7f7815b54fe167a1d990163b40f64a7` (solo correzione test di avvio audio).
- Workflow generale [#224, tentativo 2](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/53200981738): successo. 339/339 regole gioco, 767/767 dominio campagne (4 nuovi), 95/95 connessione online, 689/689 SDK cloud, 111/111 regole private narrative, 119/119 API emulatore, collaudi grafici multiplayer e narrativi online/offline, zero vulnerabilità npm. Nuovo test grafico tutorial su smartphone e tablet: 11 schede, entrambe le anteprime, offline, blocco interazioni non previste, Indietro, ripristino, zero traffico esterno.
- #223 si era fermato sul dialogo audio al primo avvio; corretto lo script per attraversare il dialogo realmente, senza alterare l'app. #224 tentativo 1: timeout intermittente del preesistente test grafico dopobattaglia; rieseguito senza modificare o indebolire i controlli, tutti superati al tentativo 2.
- Artifact `18427225261`, SHA256 `79f0a47ce35f6e0992dd73a7b1325a5d8eb66ff1432d2fd3e329c407b65477ea`; estratto e verificato; configurazione isolata identica alla rev85, immagini delle icone identiche pixel per pixel.
- PWA isolata [revisione 86](https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/) pubblicata con esito succeeded. Nessun aggiornamento Firebase o Worker né APK; produzione e main non modificati. In attesa dell'approvazione manuale di F prima di G.

## Approvazione e revisione — 1 gennaio 2027

L’autore conferma che funziona tutto. Prima dei tutorial completi richiede tre correzioni/miglioramenti; si apre R1A (avanzamenti) e R1B (vantaggi rating combinati), rinviando G/H fino al loro collaudo.
