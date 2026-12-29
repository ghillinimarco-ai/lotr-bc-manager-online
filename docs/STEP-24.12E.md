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
