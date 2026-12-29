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
