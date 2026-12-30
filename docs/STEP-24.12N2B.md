# Step 24.12N2B — Immagini e modelli narrativi locali
30 dicembre 2026. N2A approvato (6/6 manuali, candidata 69). Main 916b8880dfcd4d6c040ca89614429f9ba4b3aee5, sviluppo 4c7b9f5d3b4e7ea8b739133a7d2e8bc7366bb8ee. Riferimento: STEP-24.12N2-PROPOSTA.md.

## Funzionalità e limiti
- Scheda Immagine: caricamento personale JPEG, PNG, WebP; controllo della firma, dimensioni e decodifica; niente SVG o URL remoti. Input massimo 12 MiB e 24 megapixel, canvas JPEG ridimensionato a massimo 1024 px sul lato lungo e 256 KiB, rimozione metadati incorporati e trasparenza su sfondo scuro. Immagini integrate ancora disponibili. Fallback testuale quando assente/non decodificabile.
- Immagini binarie in IndexedDB dedicato `bc-narrative-images-v1`, limite logico 32 MiB. Riferimenti SHA-256 nel modello N1 e nel localStorage N2A; nessun Base64 nella bozza/DB Firebase. Deduplicazione per impronta; sostituire o cancellare un nodo non modifica il file di un altro progetto. Per evitare perdite di riferimenti fra bozze/schede, non si cancellano automaticamente asset non più referenziati (anche una scrittura immagine riuscita prima di un salvataggio bozza fallito può lasciare cache non referenziata). Quota reale del browser o cancellazione dei dati sito possono limitare/rimuovere la cache. Esportare i modelli prima di cancellare i dati del browser.
- Duplica progetto: nuova bozza indipendente, stessi nodi/grafo ma copia dei campi, immagini immutabili riutilizzate localmente. Limite N2A 8 bozze. Niente modifica account/compagnie reali.
- Importa/Esporta JSON: envelope versionato `bc-campaign-narrative-template` versione 1, progetto N1 (revisione 1) e sole immagini personali referenziate, codificate fuori dal progetto per portabilità. Fino a 24 MiB. Ammessa bozza incompleta, non considerata pronta alla pubblicazione. Compatibile import progetto N1 grezzo rev 1 senza immagini. Import crea sempre nuova bozza, non sovrascrive. Verifica schema, impronta, JPEG e decodifica prima della scrittura; rifiuto campi estranei, asset duplicati/non referenziati o alterati. Missing asset: riferimento conservato, avviso e fallback; export con conferma se mancante. Nessun dato account, roster, battaglia reale o Firebase. Export JSON modello NON è backup delle campagne effettive.
- Nessuna chiamata a Firebase/Worker, hosting o servizio a pagamento. CSP limitata a risorse locali e blob immagine; SW ricache nuovo modulo. Immagini personali condivise online rinviate al gate N3. Anteprima giocatori N2C.

## Collaudo
92/92 unit locali (69 N1, 11 N2A, 12 N2B). Test Playwright aggiunto alla suite esistente per upload offline, immagine persistita, duplicazione, export/import su contesti indipendenti, rifiuto file malevoli, fallback e overflow. Browser locale non disponibile; risultati CI da acquisire. Suite completa per modifica cache offline, import non fidati e IndexedDB.

## Checklist manuale (dopo pubblicazione candidata)
- [ ] 1. Caricare una foto personale JPEG/PNG/WebP su incontro e finale. Verificare anteprima, mappa, elenco; ricaricare e verificare persistenza.
- [ ] 2. Sostituire immagine, selezionare integrata o nessuna immagine; provare file non immagine o SVG, verificare rifiuto e immagine precedente invariata.
- [ ] 3. Duplica progetto; modificare titolo, configurazione e immagine della copia; tornare all'originale e verificare che sia rimasto invariato.
- [ ] 4. Esportare il progetto con almeno un'immagine personale e importarlo come nuova bozza. Confermare che grafo, immagini, impostazioni e posizioni siano identici. Se possibile ripetere su altro dispositivo/profilo.
- [ ] 5. Importare JSON non valido (es. file di testo rinominato .json) senza alterare bozze. Importare una bozza incompleta: non deve risultare grafo valido. Provare export/import offline dopo apertura editor.
- [ ] 6. Smartphone/tablet: controlli leggibili e nessun overflow, immagine e modello utilizzabili. Rientrare nella PWA di test e controllare campagna/compagnia esistente.
Attendere approvazione manuale prima di N2C.
