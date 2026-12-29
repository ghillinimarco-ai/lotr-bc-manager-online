# Step 24.12D — Restyling amministrazione, regolamenti, cronache, notifiche e dialoghi

29 dicembre 2026 — progettazione grafica in attesa di approvazione; nessuna modifica applicativa.

## Baseline verificata
- main: 916b8880dfcd4d6c040ca89614429f9ba4b3aee5 (v25 invariata).
- Sviluppo dopo chiusura C: 2a113b985cc7a2ff3740105bb203098e54bbd687.
- Step 24.12C definitivamente approvato (3/3 ultimi test manuali); candidata isolata 60. Workflow PWA #141: Build PWA riuscito, deploy GitHub Pages saltato.
- Analizzati www/js/campaign-cloud-ui.js, www/css/campaign.css e roadmap approvata. La gestione attuale concentra operazioni eterogenee e azioni sui partecipanti; cronache, regolamenti e notifiche necessitano gerarchia visiva e leggibilità.

## Proposta e sottopassi
- D1 — Amministrazione: raggruppare organizzazione, inviti, turni, regole/classifica, gestione compagnie e partecipanti. Pannelli affiancati su tablet/desktop; impilati su smartphone. Azioni ordinarie visibili secondo permessi, azioni critiche separate ed espandibili. Conservare tutti i flussi e le autorizzazioni.
- D2 — Regolamenti e scenari: versione corrente in evidenza, storico espandibile, configurazione per gruppi coerenti, consultazione scenari e PDF; preservare versionamento e validazioni.
- D3 — Cronache e notifiche: diario e audit distinti, eventi ordinati temporalmente, filtri già disponibili, azioni contestuali, stato lettura per account e comandi di lettura già approvati.
- D4 — Dialoghi e coerenza trasversale: contrasto e leggibilità, etichette, focus, scroll, conferme e motivazioni delle azioni critiche, coerenza con tema e pulsanti illustrati già approvati. Nessuna modifica alle regole di business.
- 24.12E — adattamento generale e regressione come da roadmap; modalità narrativa e tutorial seguono la sequenza approvata.

## Anteprima
HTML autonomo Anteprima_24.12D.html consegnato in chat (dati sintetici, 15 immagini incorporate dalle risorse già approvate, nessun accesso Firebase). Navigazione illustrata orizzontale, tema fantasy scuro/oro, modalità ampia e smartphone, pannelli e azioni dimostrative. Non è una candidata PWA e non rappresenta nuovi flussi funzionali. Validazione statica: immagini incorporate decodificabili, riferimenti di pagina e ID validi, sintassi JavaScript valida, nessuna risorsa remota. Rendering automatizzato non eseguito: eseguibile Chromium assente nell'ambiente locale.

## Collaudo
Prima approvazione visiva dell'anteprima. Dopo ciascun sottopasso: validazione codice e test mirati delle funzioni interessate e dipendenze dirette, permessi, responsive e checklist manuale numerata su PWA isolata; non proseguire senza approvazione. A conclusione D verificare regressione pertinente e integrazione; suite generale secondo E/roadmap, e suite completa per modifiche critiche o trasversali. Nessun indebolimento di CI. Nessuna pubblicazione ufficiale, APK, variazione Firebase o Worker in questa fase di progettazione.

## D1 — implementazione del 29 dicembre 2026
Proposta grafica approvata da Marco. Riorganizzata esclusivamente la vista `manage` in pannelli responsive: organizzazione, regole/classifica, compagnie, partecipanti e operazioni critiche; controlli e destinatari esistenti invariati. Approvazioni immediate; azioni amministrative individuali e conclusione in sezioni native espandibili. Riutilizzate immagini esistenti. Test locale comparativo: 800 combinazioni di stato, modalità, ruolo, iscrizione e disponibilità del motore con identico insieme di azioni/ID; escape dei dati verificato. Sintassi JS/Python valida. Test grafico a due client aggiornato per verificare layout 390/1000 px, risorse, assenza overflow e controlli effettivamente assenti per ruoli non abilitati; azioni critiche raggiungibili espandendo il gruppo. CI non modificata; collaudo della candidata in attesa. Nessuna modifica a Firebase, Worker, APK o produzione.

### Collaudo e pubblicazione D1
- Workflow #142: nuove verifiche responsive e altri flussi riusciti; timeout del test durante ricaricamento asincrono prima di espansione azione di ritiro. Test corretto in de6ead5ca10b5a40c82dd69d8b57f440c8c10d45, senza modifiche applicative aggiuntive.
- [Workflow #143](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52599175777) completo: 1813/1813 controlli numericamente riportati (11+339+95+34+314+134+32+685+128+41), 74/74 validazioni codice, collaudo grafico multiplayer a due client superato incluso trasferimento proprietà e archivio, 0 vulnerabilità npm (audit completo e produzione), build PWA riuscita e deploy ufficiale saltato.
- Candidata 61 pubblicata e confermata su PWA isolata; artefatto GitHub 18176224435, Service Worker de6ead5ca10b5a40c82dd69d8b57f440c8c10d45, configurazione lotr-bc-campaign-test verificata. Main 916b8880dfcd4d6c040ca89614429f9ba4b3aee5 invariato. Nessun APK; Firebase e Worker invariati.
- In attesa dell'approvazione manuale D1: (1) disposizione su tablet; (2) smartphone e scroll nav; (3) pulsanti e rientro; (4) stato, ruoli e approvazioni in evidenza; (5) menù individuali e accessibilità consentita; (6) chiusura/archivio e assenza di controlli admin per giocatore. Test delle operazioni critiche solo su campagna di prova, non necessario confermarle per collaudo grafico.

### Integrazione del perimetro grafico — segnalazione utente del 29 dicembre 2026
Marco ha segnalato che la pagina interna Turni della campagna mantiene i vecchi pannelli e pulsanti (candidata 61). D1 ha modificato soltanto la schermata principale Gestisci campagna; le viste secondarie non sono ancora allineate. Non considerare questa parte già conclusa. Copertura obbligatoria di D4, prima di E e modalità narrativa: turni (configurazione, storico, calendario, abbinamenti, riposi e decisioni), rettifiche/sostituzioni e relative richieste, inviti/iscrizioni, ruoli e recupero/trasferimento proprietà, archivio/esportazione e chiusure, simulazione classifica e ogni altra vista secondaria non già coperta da D2/D3. Inventario delle viste e verifica visiva desktop/tablet/smartphone, incluse navigazione, pannelli e form fantasy, pulsanti leggibili e immagini già approvate ove appropriate; eliminare pulsanti Aggiorna ridondanti solo quando la sincronizzazione e consultazione restano corrette. Conservare permessi, conferme, stato e logica. D2 e D3 comprendono anche le rispettive sottoviste. E verifica finale trasversale senza lasciare schermate in vecchio stile. Nessuna nuova implementazione o pubblicazione in questa registrazione; D1 in attesa di approvazione definitiva.

## D2 — 29 dicembre 2026
Marco autorizza il passaggio a D2 dopo la precisazione sul perimetro D4; D1 approvato. Restyling delle viste ranking-config, scenarios e scenario-proposals: versione pubblicata in evidenza, punteggi per esito, storico chiuso inizialmente con PDF per versione, editor raggruppato in fieldset sempre validabili, modelli locali separati, catalogo/importazione/anteprime e proposte in pannelli responsive. Conservati tutti i controlli, condizioni dei ruoli, testi e flussi di salvataggio, lettura, pubblicazione ed esportazione; aggiornamenti espliciti in testata mantenuti per ricaricare versioni e proposte scritte da altri client. Nessun aggiornamento del motore di gioco, delle regole o del backend. Confronto locale 540 combinazioni di ruolo/stato/scala/versioni/modelli/vista: identici controlli e attributi, opzioni e valori; visualizzazione punteggi e escaping verificati. Sintassi JS/Python valida; test grafico aggiornato per storico espandibile/PDF e layout responsive. Collaudo CI in attesa; candidata 61 invariata fino all'esito.

### Collaudo e pubblicazione D2
- Workflow #144: test di regolamento, modelli, scenari e permessi riusciti, test nuovo storico fermato dal selettore ambiguo (summary annidati). Corretto esclusivamente il selettore diretto in ed04d409d27d87b77de4aad055fe301c7c83cb31.
- [Workflow #145](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52604458742) concluso con successo: 1813/1813 controlli numericamente riportati, 74/74 validazioni codice, test grafico multiplayer a due client superato, zero vulnerabilità npm, build PWA riuscita e deploy ufficiale saltato.
- Candidata 62 pubblicata nell'ambiente isolato; artefatto GitHub 18181330373, service worker ed04d409d27d87b77de4aad055fe301c7c83cb31, configurazione lotr-bc-campaign-test verificata. Main 916b8880dfcd4d6c040ca89614429f9ba4b3aee5 invariato. Nessun APK, modifica Firebase o Worker. Attesa approvazione manuale D2: (1) regolamento corrente e punti, (2) storico espandibile/PDF, (3) editor e modelli locali senza pubblicare automaticamente, (4) libreria/anteprima scenari, (5) proposte e sola lettura per non amministratori, (6) layout tablet/smartphone e navigazione. D3 non avviato.

## 24.12D3 – Cronache e notifiche

- 29/12/2026: D2 approvato dall’utente (6/6). D3 autorizzato.
- Restyling dei feed: pannelli affiancati/impilati, miniature da asset esistenti, cronologia e stato lettura espliciti, filtri e paginazione. Nessuna modifica alle proiezioni, scritture, autorizzazioni o esportazioni.
- Controlli locali: sintassi JS/Python e 108 confronti dei controlli dei render prima/dopo su ruoli, stati, pagine e filtri; escaping verificato. Test grafico esteso a mobile/tablet, ordine, immagini e lettura indipendente. Candidata da pubblicare solo dopo CI.

### Esito tecnico D3 — 29/12/2026

- Commit applicativo `a47b4edf545f856cf4bf84313459be041dfd8ff6`.
- [Workflow #146](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52610320152): 1813/1813 controlli numerici, 74/74 validazioni, test grafico multiplayer a due client (390 e 1000 px) superato, 0 vulnerabilità npm. Controlli grafici D3 aggiunti per feed, immagini, ordine, filtri e stato indipendente.
- Artefatto ZIP verificato: JS/CSS corrispondenti ai blob, SW versionato al commit, configurazione isolata `lotr-bc-campaign-test`. PWA privata candidata **63** pubblicata con successo. Icone PNG rigenerate dalla build con pixel identici alla candidata 62.
- Main invariato `916b8880dfcd4d6c040ca89614429f9ba4b3aee5`; nessuna modifica a Firebase, Worker, APK o PWA ufficiale. Nessuna modifica alla logica applicativa.
- Verifica grafica locale standalone non eseguibile per binario Chromium assente; test grafico GitHub completo superato.

### Collaudo manuale D3 (approvato 6/6)

- [x] 1. Diario: miniature, testo/date, ordine dal più recente, schede leggibili e passaggio ad audit.
- [x] 2. Audit: filtri per tipo e partecipante, reset, eventuale paginazione ed esportazione PDF coerente.
- [x] 3. Resoconti/eventi: aprire moduli autorizzati, verificare conferma e testo; nessuna modifica alle compagnie (pubblicare solo testo di prova se desiderato).
- [x] 4. Notifiche: distinzione letta/non letta, filtri Tutte/Da leggere, segna singola/pagina se disponibili.
- [x] 5. Notifiche: Apri sezione e indipendenza dello stato di lettura tra due account, se disponibili.
- [x] 6. Smartphone/tablet: pannelli verticali/affiancati, nessun overflow, immagini e pulsanti leggibili.

Non procedere a D4 senza approvazione manuale D3.

## 24.12D4 – Coerenza trasversale e sottomenù

- 29/12/2026: D3 approvato (6/6 test manuali); D4 autorizzato.
- Inventario: turni/storico/calendari/abbinamenti/riposi/decisioni; rettifiche/sostituzioni e revisione richieste; creazione, inviti, iscrizione/importazione; trasferimento/recupero proprietà, ritiro/espulsione/rifiuto e conclusione; simulazione e classifica, storico compagnia, battaglie e ricevute, pacchetti offline. Restyling delle superfici secondarie, senza alterare D1–D3, home, iframe del motore, né le autorizzazioni. Pannelli turni e richieste affiancati/impilati, miniature esistenti, form e conferme critiche distinte, focus e contrasto. Aggiornamenti espliciti necessari conservati. Archivio e ruoli restano nelle aree D1 già approvate.
- Sintassi JS/Python valida; 864 confronti locali di controlli esatti prima/dopo su turni e richieste, con ruoli, stati, abbinamenti, storico e escaping. Esteso test browser a layout, assenza overflow, focus grafico e conferme. CI completa per modifica trasversale; nessuna modifica al backend, APK o produzione.

### Prima verifica D4 e correzione sicurezza
- Workflow #147: tutti i test funzionali e grafici completati con successo; audit npm fallito per due nuove segnalazioni low in tar <=8.1.2, dipendenza di sviluppo già bloccata con override 8.0.2. Nessuna pubblicazione effettuata.
- Aggiornato esclusivamente l’override tar a 8.2.3 (versione stabile verificata dal registry npm), lock rigenerato con npm; l’unico pacchetto modificato nel lock è tar. Audit locale lock completo e produzione: entrambi zero vulnerabilità. Il tentativo locale 8.1.3 non soddisfaceva l’audit e non è stato committato. Nessun aggiornamento Capacitor o modifica ai controlli CI. Nuova CI completa prima della candidata.

### Esito tecnico D4 — 29/12/2026
- Commit grafico `5553b492fbd6cd8b82fc542a5ddb39a9e513742e`; commit sicurezza/candidata `9705b02e68aeb8772f7a17f689db62e419d6045f`.
- [Workflow #148](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52617292925): 1813/1813 controlli numericamente riportati, 74/74 validazioni, test grafico multiplayer a due client (390 e 1000 px) superato, zero vulnerabilità npm (completo e produzione), PWA build riuscita e deploy ufficiale saltato.
- Installazione locale npm ci senza script riuscita; CLI Capacitor 8.6.3 invariato, caricamento tar riuscito, entrambi audit locali zero vulnerabilità. Nessun APK prodotto: verifica Android prevista al 24.13.
- Artefatto ZIP 18184113828 verificato: JS/CSS corrispondenti, SW versionato al commit di sicurezza, configurazione isolata lotr-bc-campaign-test. PWA privata candidata **64** pubblicata con successo. Icone PNG rigenerate dalla build con pixel identici alla candidata 63.
- Main invariato `916b8880dfcd4d6c040ca89614429f9ba4b3aee5`; nessun intervento su Firebase, Worker, APK o PWA ufficiale. Nessuna modifica alle regole funzionali.

### Collaudo manuale D4 (approvato 8/8)
- [x] 1. Turni: configurazione, storico e calendario con pannelli coerenti; nessuna modifica necessaria.
- [x] 2. Calendario: abbinamenti, riposi, schede incontri, proroghe e motivazione non disputati, consultazione disponibile ai giocatori; verifica comandi solo su campagna di prova.
- [x] 3. Rettifiche/sostituzioni: pannelli gestione/storico e confronto Prima/Dopo; moduli e permessi coerenti.
- [x] 4. Inviti/iscrizione/importazione JSON: campi, QR, conferma e navigazione, senza modificare armate reali.
- [x] 5. Azioni critiche: ritiro, espulsione, trasferimento/recupero proprietà, chiusura, archivio/esportazione; aprire e annullare, non confermare su dati utili.
- [x] 6. Classifica e simulazione: schede, campi, ricalcolo locale, nessuna scrittura reale.
- [x] 7. Incontri offline preparati e storico compagnia, ricevute se disponibili: tema coerente, consultazione, nessuna regressione nel rientro.
- [x] 8. Smartphone/tablet/PC: leggibilità, scroll, focus, contrasto, pulsanti e ritorni, assenza overflow; consultazione senza permessi amministrativi.

Non procedere a 24.12E senza approvazione manuale D4; dopo E seguirà il blocco narrativo 24.12N1–N6 prima dei tutorial.

### Approvazione definitiva — 29/12/2026
Marco ha confermato 8/8 controlli manuali D4 superati. Intero blocco 24.12D approvato. Autorizzato 24.12E, vedi [STEP-24.12E.md](STEP-24.12E.md).