# Step 24.12N2A — Editor locale dei progetti narrativi
30 dicembre 2026. La proposta grafica N2 e il comando di eliminazione sono approvati da Marco. Riferimento: STEP-24.12N2-PROPOSTA.md. N1 approvato. Main 916b8880dfcd4d6c040ca89614429f9ba4b3aee5; sviluppo cb6eb125c0b507d0e011859cc9983c6742c5310e.

## Perimetro
Pagina dedicata `narrative-editor.html`, senza SDK Firebase né chiamate di rete (CSP connect-src none), modello N1 invariato. Controlli di creazione, duplicazione, cambiamento configurazione e collegamento, cancellazione confermata senza cascata e nuovo inizio. Mappa scorrevole, zoom/fit, drag e tastiera/coordinate, elenco su mobile, pannello dati/collegamenti/immagine. Configurazioni di aggregazione, abbinamenti, limiti partecipante, spareggio, scenari standard/manuali/casuali e definizione personalizzata JSON con motore esistente. Immagini integrate disponibili; file immagine/modelli narrativi in N2B. Anteprima giocatori in N2C.
Archivio locale esclusivo `bc.narrative.drafts.v1`, massimo 8 bozze su dispositivo, nessun account/roster/campagna reale. Salvataggio automatico anche di bozze incomplete, validazione strutturale e controllo N1 esplicito prima della futura attivazione. Protezione da archivio corrotto, quota e concorrenza fra schede (nessuna sovrascrittura volontaria dello snapshot cambiato). Non sincronizzato, non backup. Nessun backend, Worker o regole modificati.

## Collaudo
80/80 unit locali (69 N1 + 11 nuovi draft). Test browser di integrazione aggiunto al workflow esistente; eseguibile locale Chromium assente, quindi esito grafico in attesa di CI. Nessun deploy ufficiale o nuovo APK.

## Checklist manuale (dopo pubblicazione candidata)
- [ ] 1. Aprire editor; caricare esempio, verificare albero valido, immagini e collegamenti Bene/Male/Pareggio; mappa/tablet e zoom/fit.
- [ ] 2. Creare incontro/finale, modificare titolo e impostazioni, abbinamenti, punti narrativi, spareggio, scenario, regole; duplicare un nodo; spostare via drag e coordinate.
- [ ] 3. Collegare i nuovi nodi, verificare grafo; provare ramo mancante/ciclo; completare progetto valido.
- [ ] 4. Eliminare nodo: annullare, poi confermare; verificare che altri nodi restino e collegamenti siano scollegati; eliminare inizio scegliendo altro incontro.
- [ ] 5. Creare seconda bozza, passare tra bozze, ricaricare; verificare titoli, immagini, configurazione, posizioni. Provare offline dopo apertura; nessuna modifica alle compagnie/campagne reali.
- [ ] 6. Smartphone: elenco, mappa scorrevole, pannello e dialogo leggibili; tablet orizzontale affiancato; rientrare nella PWA di test e verificare una campagna esistente.
Non procedere a N2B prima dell'approvazione manuale.

## Audit di sicurezza CI #154
Regressione funzionale e test grafico editor/multiplayer superati. Audit bloccato per nuova vulnerabilità moderata preesistente `minimatch` GHSA-p9q2-3w37-w9wr (11.0.10, corretto da 11.0.25). Nessun artefatto pubblicato. Aggiornamento lock mirato tramite npm: minimatch 11.0.31, dipendenze di sviluppo brace-expansion 5.1.6 e @isaacs/nonrecursive-glob-match 1.1.14; nessuna modifica alle dipendenze dirette o runtime. Audit locale lock completo e solo produzione: 0 vulnerabilità. Nuovo workflow completo obbligatorio per confermare.

## Esito tecnico definitivo — candidata 69
[Workflow #155](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52710847345) sul commit `bff93ca128ecbdfdc4d166e1b2d43365b5f4267c` concluso con successo: 1893/1893 controlli contati (11 selettore CI, 339 regole gioco, 95 connessione online, 34 backup, 394 dominio campagne, 134 sicurezza fondamenta, 32 SDK amichevoli, 685 SDK cloud, 128 allowlist, 41 regole gear), 77/77 validazioni codice. N1 lab 10/10 offline, nuovo editor grafico superato (duplicazione, annullamento, cancellazione e radice, ripristino, bozze separate, reflow mobile e offline), integrazione grafica a due client superata. Audit npm completo e solo produzione: 0 vulnerabilità. Artefatto ZIP 18223558818 SHA-256 `38bf1956ab9a6bf6a295e9d3c7e85857d44c8af99ed7787f0aaef61a1eca9aee` verificato: 4 file editor nuovi, laboratorio N1 collegamento, SW versionato, tre icone rigenerate visivamente identiche. Config test verificata; nessuna modifica Firebase o Worker. Candidata privata 69 pubblicata con esito succeeded (accesso esistente invariato): https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/narrative-editor.html . Se il precedente service worker intercetta la pagina, aggiornare prima la PWA di test dal menu aggiornamento, chiudere eventuali altre schede, poi riaprire editor. Attendere 6/6 checklist manuale prima di N2B. Main e pubblicazioni ufficiali invariati; nessun APK.

## Approvazione definitiva N2A
Marco conferma tutti e 6 i test manuali superati, approva N2A (candidata 69) e autorizza N2B. Non ripetere i collaudi dedicati N2A.
