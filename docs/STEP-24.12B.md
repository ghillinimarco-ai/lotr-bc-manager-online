# Step 24.12B — Home, copertine e navigazione campagne

28 dicembre 2026. Candidata di sviluppo, non ancora approvata manualmente.

## Modifiche
- Home dedicata: titolo illustrato, sezioni campagne non archiviate / archivio, copertine automatiche da immagini già memorizzate offline (libera: panoramica; a turni: battaglia; concluse/archiviate: storico), stato e modalità testuali sempre leggibili, pulsante di apertura.
- Header, navigazione e schede Home riprendono le variabili del tema dell'app principale e le risorse fantasy esistenti. Pannelli e flussi già approvati non vengono riscritti. Navigazione compatta su smartphone, a 7 voci su schermo ampio, ritorno alle armate e alle campagne invariati.
- Voce La mia compagnia, riservata ai giocatori attivi: riepilogo, risorse, elenco eroi/truppe, equipaggiamento, storico, rilettura della copia ufficiale. Nessuna modifica o salvataggio ordinario in B; questi sono perimetro di C, con gate di sicurezza e lock. Non confondere consultazione con gestione completa. Nessun nuovo asset o permesso; non si interviene sulle regole Firebase.
- Rimosso testo obsoleto del modulo creazione campagne a turni; nessun cambiamento alla creazione, alle battaglie o alle regole.

## Verifiche
- Locali: sintassi JS (node --check) e Python (py_compile) superate.
- Test browser esistente esteso sui due account: navigazione, copertina, consultazione roster proprio senza mutazioni, storico e rientro, visualizzazione risorse dopo dopobattaglia.
- CI esistente non modificata; elegge la suite completa per il file UI critico e la baseline documentale non collaudata tramite workflow. Esito da registrare dopo workflow. Nessuna modifica a Firebase, main, release ufficiale o APK.

## Checklist manuale
1. [ ] Home campagne: schede, copertine, stato, modalità e archivio.
2. [ ] Crea campagna / invito / aggiorna / offline preparati ancora raggiungibili.
3. [ ] Aprire una campagna libera e una a turni, navigare tra tutte le sezioni, tornare alle campagne e alle armate.
4. [ ] Su smartphone, nessun testo tagliato o sovrapposto; navigazione leggibile.
5. [ ] Su tablet orizzontale, navigazione e schede adattive.
6. [ ] La mia compagnia: nome, eroi/truppe, equipaggiamento, influenza/oro, storico e ritorno.
7. [ ] In un secondo account, consultare solo la propria compagnia; per organizzatore non giocatore voce assente.
8. [ ] Dopo dopobattaglia, rileggere i dati aggiornati senza alterare la compagnia personale. Nessun editor in B; si implementa in C.
9. [ ] Verificare che l'area battaglia mantenga il comportamento precedente.

Attendere la pubblicazione della candidata isolata e l'approvazione manuale prima di 24.12C.

## Esito 28 dicembre 2026 — pronta per collaudo manuale
- Commit applicativo `22f4bfab84d38deb1412e1a3b44342c289c5c08d`; workflow [#123](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52399111099) concluso con successo, scope full. 1731/1731 controlli (11 selettore CI + 339 game rules + 95 online + 34 backup + 273 dominio campagne + 134 regole fondamenta + 32 friendly SDK + 685 cloud SDK + 128 remote allowlist); 74/74 validazioni codice. Test browser due client superato, incluso marker CAMPAIGN HOME AND OWN ROSTER UI PASSED. Audit npm completo e produzione: 0 vulnerabilità.
- Artefatto ZIP PWA 18092188582 scaricato e verificato: integrità, corrispondenza esatta JS/CSS modificati, versione SW e configurazione lotr-bc-campaign-test. Pubblicato sulla PWA isolata [revisione 52](https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/) (deploy riuscito). Nessuna pubblicazione ufficiale, nessuna modifica alle regole Firebase, nessun APK.
- main confermato a `916b8880dfcd4d6c040ca89614429f9ba4b3aee5`. Attendere i 9 controlli manuali prima di avviare C. La modifica dei wargear non è ancora implementata; copertine automatiche da risorse esistenti, nessuna nuova immagine definitiva. La suite grafica su emulatore è passata; resa visiva effettiva da valutare manualmente.

## Revisione grafica richiesta (28 dicembre 2026) — revisione 52 non approvata
Il titolare segnala che grafica e pulsanti risultano ancora lontani dall'app originale: le illustrazioni di navigazione (che contengono già un titolo) non sono copertine e non devono essere ritagliate come banner o miniature di campagna. Richiede pulsanti con figure proprie nello stesso stile della app e, per La mia compagnia, le schede complete e funzionanti equivalenti alla versione offline, non i riepiloghi semplificati.

24.12B resta aperto. Proposta B2: recuperare le proprie targhe illustrate originali (CSS tablet.css circa L1550–1600: aspect-ratio 1.425, cornice e simbolo, stato attivo, immagine intera) e usarne di nuove per i comandi specifici delle campagne; testo HTML reale leggibile, non affidarsi al solo testo nell'immagine. Copertine: illustrazioni paesaggistiche/narrative distinte dai pulsanti, senza testo o cornici di navigazione; evitare il banner decorativo sovradimensionato; verificare smartphone e tablet. Riprendere anche i componenti originali per superfici, cornici, titoli e contrasto (tablet.css da L1603), non limitarsi alle variabili cromatiche. Condividere prima il concept visivo rivisto; poi implementazione, test e nuova candidata isolata. Nessuna approvazione di B né avvio C.

24.12C: riutilizzare i renderer reali `heroCard` e `troopCard` (www/js/cards.js L38 e L48), il motore di rendering/regole/equipaggiamento e le sottosezioni della app offline, non un editor semplificato né un clone funzionale a mano. Prevedere gestione completa consentita (profili, statistiche calcolate, livelli, abilità, wargear, equipaggiamento, risorse, storico; modificabilità secondo le regole). I profili e progressi autorevoli non diventano editabili arbitrariamente. Verificare un contesto isolato dedicato per la copia iscritta: non riusare indiscriminatamente il salvataggio personale né la copia amichevole temporanea; convalidare lato autorevole le operazioni, risorse, lock, revisioni, permessi, nessuna duplicazione dei premi, secondo client e ripresa post-dopobattaglia. Le modifiche dei dati condivisi e le eventuali nuove regole Firebase richiedono progettazione tecnica e test estesi nello Step C; nessuna modifica in produzione.

## B2 — proposta grafica approvata e implementazione
Marco ha confermato la correzione della visualizzazione delle immagini e approvato la proposta (28 dicembre 2026). Implementazione conforme al concept approvato, in attesa di collaudo manuale sulla PWA. 12 targhe illustrate distinte e copertina paesaggistica (13 JPEG totali) derivano byte per byte dall'HTML approvato; incluse nella cache shell offline. Targhe su 4 azioni Home, 7 tab della campagna e ritorno alle armate; etichette HTML reali, stato corrente evidenziato, accessibilità e navigazione originali. Home due pannelli su tablet (campagne attive/non archiviate e archivio), impilati su telefono; card con vera copertina e metadati, archivio compatto; banner con copertina soltanto dentro panoramica. La copertina è per ora un'immagine integrata comune, non una scelta salvata per singola campagna: personalizzazione da affrontare con le modalità previste, senza cambiare schema dati in B2. Le azioni contestuali esistenti restano pulsanti testuali come nell'app, senza cambiare flussi. La mia compagnia mantiene sola consultazione fino a C, dove si riutilizzeranno le schede offline complete.

Test: sintassi JS e SW, compilazione Python, coerenza asset/caching, test browser già esteso per il caricamento effettivo delle 4 targhe Home, 7 tab e copertine. Le regole Firebase non vengono modificate; suite CI esistente non indebolita (file SW e UI critici => full). Nessuna pubblicazione ufficiale/APK. Checklist 9 controlli della B resta valida, con particolare attenzione a immagini, etichette leggibili, selezione, ritorno ed archivio.

## Esito B2 — candidata revisione 53
- Commit applicativo `8996db2cb5c637ffb06cf3a5857b5c2805626e64`; [workflow #124](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52402846105) suite full superata: 1731/1731 controlli (11 + 339 + 95 + 34 + 273 + 134 + 32 + 685 + 128), 74/74 validazioni, test grafico due client superato incluso effettivo caricamento targhe/copertina, 0 vulnerabilità npm.
- Artefatto ZIP 18095740776 verificato: 13 asset byte per byte uguali a quelli dell'anteprima approvata, fonti CSS/JS esatte, service worker con commit e precache immagini, Firebase isolato. Pubblicato su [PWA isolata revisione 53](https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/) con esito riuscito. Ramo main verificato identico, nessuna modifica Firebase o APK. Attesa del collaudo manuale B2 prima di C.

## B3 — rifiniture richieste dopo il collaudo visivo (29 dicembre 2026)
Direzione estetica B2 approvata; B resta in attesa di collaudo di queste modifiche. Navigazione illustrata su una sola fila orizzontale, scorribile quando lo spazio non basta, con evidenziazione della scheda e mantenimento della posizione sugli aggiornamenti. Home: 3 comandi illustrati; nessun pulsante generico Aggiorna nella Home o nelle schede principali. La selezione (anche ripetuta) della scheda usa il caricamento esistente; nessun polling aggiuntivo, nessuna modifica alle sottoscrizioni. I comandi specifici delle procedure (ad esempio Aggiorna turni/richieste) restano invariati. Solo campagne attive immediatamente visibili; Concluse e archiviate e In preparazione e sospese nei rispettivi menu espandibili chiusi all'apertura, senza perdita di accesso. Nessuna modifica alle regole, allo schema o agli asset. Test browser adeguato (due client, navigazione/overflow mobile, gruppi chiusi, riapertura concluse/archiviate, ricaricamento per selezione). Suite CI obbligatoria mantenuta.
 
### Checklist manuale B3
1. [ ] Home: solo campagne attive subito visibili; nessun Aggiorna generico.
2. [ ] Aprire e richiudere Concluse e archiviate; verificare apertura delle singole campagne e storico.
3. [ ] Aprire e richiudere In preparazione e sospese; le campagne restano raggiungibili.
4. [ ] Smartphone: tutte le targhe su una fila scorrevole, ultima targa raggiungibile, selezione evidenziata e nessun overflow della pagina.
5. [ ] Tablet orizzontale: stessa fila, comportamento adattivo, illustrazioni e titoli leggibili.
6. [ ] Schede principali prive del pulsante Aggiorna; riaprendo/selezionando di nuovo una scheda i dati si aggiornano. Verificare che ritorno alle campagne e alle armate funzionino.

## Esito B3 — candidata revisione 54 (29 dicembre 2026)
- Commit applicativo `d4b63842c534fb08705894bc8a0156d9d6a183fa`; primo [workflow #125](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52405322439) fallito nel test grafico per selettore ambiguo fra targa e comando contestuale (nessun deploy). Correzione del solo selettore: `4e539c7522e82747118d1ab762342f30e7b9e2a3`.
- [Workflow #126](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52405673151) scope full, concluso con successo: 1731/1731 (11 + 339 + 95 + 34 + 273 + 134 + 32 + 685 + 128), 74/74 validazioni, integrazione grafica due client superata (home, fila scorrevole, archivio, concluse e archiviate, regressione multiplayer), 0 vulnerabilità npm.
- Artefatto ZIP 18095847129 verificato: integrità, CSS/JS esatti, asset invariati rispetto alla candidata 53, SW con commit `4e539c7522e82747118d1ab762342f30e7b9e2a3`, configurazione Firebase isolata. [PWA isolata revisione 54](https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/) pubblicata con esito riuscito. Nessuna modifica Firebase o PWA ufficiale, nessun APK. Attesa del collaudo manuale B3 (6 controlli) prima del C.

## B4 — ultima rifinitura visiva (29 dicembre 2026)
B3 approvata sul piano funzionale. Richiesti: rimozione delle superfici chiare non coerenti, targa illustrata per il ritorno alle campagne nella stessa fila delle altre, rinomina uscita dalla modalità campagna, migliore leggibilità delle etichette. Palette scura coerente con le schede fantasy dell'app principale (accento fazione mantenuto). Nuova targa con mappa, stendardi e freccia di ritorno, generata sul riferimento della targa esistente, inserita nella cache offline. Titolo e nome accessibile completi (Esci dalla modalità campagna / Torna alle campagne); etichette brevi Esci campagne / Campagne, Panoramica, Compagnia, Gestione e Incontri offline; testo posizionato dentro la fascia centrale delle targhe. Il ritorno generico rimane nei moduli Home di creazione/invito, dove la barra di navigazione della singola campagna non è disponibile. Nessun cambiamento alle operazioni o ai dati. B4 in attesa di verifica automatica e approvazione manuale prima di C.

### Esito B4 — candidata revisione 55
- Commit applicativo `033cfaafe3d93af4ab4ffa0f19f3877e415047a2`; [workflow #127](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52477716447) concluso con successo, scope full (1731/1731 automatici, 74/74 validazioni, test grafico due client compresi nuovi controlli tema, 8 targhe, etichette e comportamento, zero vulnerabilità npm).
- Artefatto ZIP 18124979836 verificato: integrità, CSS/JS e nuova immagine corrispondenti, precedenti asset invariati, SW con commit e precache targa, configurazione lotr-bc-campaign-test. Pubblicato sulla [PWA isolata revisione 55](https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/) con esito riuscito. Nessuna modifica alla PWA ufficiale, alle regole Firebase o generazione APK. La resa grafica sui dispositivi reali va confermata manualmente; l'anteprima locale non disponeva di un Chromium funzionante, il browser CI è invece passato.
- Checklist finale B4 (prima di C):
  1. [ ] Home e intestazione della campagna coerenti con il tema fantasy scuro: nessuna superficie bianca/azzurrina in alto o nella barra.
  2. [ ] Targa Campagne illustrata nella stessa fila scorrevole, torna esattamente all'elenco senza pulsante testuale duplicato nelle schede.
  3. [ ] Targa Esci campagne in alto, nome completo Esci dalla modalità campagna, torna alle armate; distinta dalla targa Campagne.
  4. [ ] Smartphone e tablet: etichette brevi leggibili dentro le targhe, navigazione su una sola fila e archivio/menu B3 invariati.
- Attesa approvazione manuale B4 prima di C.

## Approvazione definitiva — 29 dicembre 2026
Marco conferma 4/4 controlli manuali B4 superati e approva definitivamente lo Step 24.12B. Candidata 55 approvata; nessun ulteriore collaudo dedicato B. Autorizzato l'avvio di 24.12C (gestione completa della propria compagnia iscritta).
