# Step 24.12N2C — Anteprima giocatore e simulazione dei percorsi
30 dicembre 2026. N2B approvato con «Ok procediamo» dopo candidata 70; il numero dei controlli manuali non è stato esplicitamente riportato. Main invariato 916b8880dfcd4d6c040ca89614429f9ba4b3aee5. Ramo sviluppo prima della modifica 6ae8338c2b622831cc040bf2bf64896ae6b36d13.

## Perimetro
- Anteprima giocatore nello stesso editor dedicato, abilitata solo per un grafo valido N1. Snapshot in memoria, controlli di modifica non accessibili, nessuna scrittura di simulazione nel localStorage/IndexedDB, nessuna chiamata a Firebase/Worker.
- Mappa ed elenco: corrente, completato, futuro raggiungibile, ramo non seguito; percorso seguito evidenziato, collegamenti non percorsi tratteggiati in vista completa. In progressiva solo nodi raggiunti e collegamenti effettivamente seguiti, senza titoli/immagini/testi futuri nella vista. Questa è una simulazione UI, non un controllo autorizzativo server.
- Simulazione di esito aggregato Bene/Male/Pareggio (non calcolo dei punteggi per singola battaglia). Rispetta ramo pareggio, spareggi configurati e il limite con fallback ramo/admin; decisione admin simulata Bene/Male. Finale terminale, cronologia con testo narrativo del ramo scelto; riavvio temporaneo e cambio visibilità non salvati.
- Ripristino selezione, scheda, vista, zoom, scroll mappa dell'editor e messaggio; mobile elenco/mappa, focus sui dettagli e controlli touch. Immagini N2B riutilizzate localmente. Nessuna modifica alle campagne reali, schema N1, regole Firebase, Cloudflare Worker o APK.
- In futuro N3–N5 dovranno applicare convalida, risultati ufficiali, scritture condivise e visibilità autorizzata lato server; nessuna di queste funzionalità è dichiarata implementata da N2C.

## Collaudo
104/104 unit locali (69 N1, 11 N2A, 12 N2B, 12 N2C). Test grafico integrato: rifiuto grafo incompleto, rivelazione, spareggio/admin, finale, percorso alternativo, cambio visibilità, offline, integrità archivio e adattività. Suite completa per fine N2, regressione cache offline. Esito CI da acquisire.

## Checklist manuale
- [ ] 1. Aprire bozza incompleta: anteprima rifiutata. Caricare esempio valido, entrare in Anteprima giocatore.
- [ ] 2. In modalità progressiva: solo incontro iniziale, simulare Bene e verificare rivelazione ponte e collegamento; nessun titolo o immagine di ramo futuro in mappa/elenco.
- [ ] 3. Sul ponte simulare pareggio e due spareggi pari: decisione amministrativa; scegliere Bene e verificare finale e cronologia.
- [ ] 4. Ricominciare, simulare Male e poi Pareggio: finale neutrale. Passare all'albero completo e verificare stati e rami alternativi.
- [ ] 5. Tornare all'editor: bozza, campi, posizione, selezione, zoom, vista invariati; ricaricare e verificare assenza di risultati simulati. Ripetere offline, se disponibile.
- [ ] 6. Smartphone/tablet: elenco, mappa, zoom, pulsanti e dialoghi leggibili senza overflow; verificare apertura delle campagne tradizionali. 
Attendere approvazione manuale prima di N3.
