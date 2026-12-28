# Step 24.12A — Direzione grafica e prototipo di revisione
28 dicembre 2026 — proposta visiva, in attesa di approvazione manuale.

## Baseline e analisi
- main: 916b8880dfcd4d6c040ca89614429f9ba4b3aee5; ramo sviluppo prima della chiusura: 9ca02ad5bde9ea54915f0acb5d1cb4b390066c75; ultimo codice applicativo 53b046ba706859228be9f43f6ca6bc73746b7d56.
- www/css/campaign.css: foglio dedicato, layout responsive già presente; www/js/campaign-cloud-ui.js: sezione autonoma, navigazione, pannelli e flussi consolidati. Migliorare gerarchia e densità di informazione senza sostituire i flussi.
- Tutorial: mantenere motore, focus, sandbox, salvataggi, pulsanti e capitoli 1–9; www/js/tutorial-menu.js è il punto di entrata da restilizzare in F. Nessuna riscrittura durante A.
- La proposta è fondata sul codice e sugli asset del ramo esistente; non è una verifica funzionale della PWA live.

## Direzione proposta
1. Identità fantasy: palette verde bosco, bronzo/oro antico, pergamena tenue dove coerente con app principale; titoli sobri, testi ad alto contrasto, immagini integrate riutilizzabili. Non imitare una precisa UI di terzi.
2. Home Campagne: copertine panoramiche, nome, modalità, stato, partecipazione ed azioni primarie; campagne archiviate separate e raggiungibili. Le immagini non devono ridurre leggibilità o affollare le schede.
3. Area dedicata: titolo/copertina compatti, navigazione interna riconoscibile e persistente, mantenere tutte le funzionalità e i permessi esistenti. Pannello principale e riepilogo laterale su tablet ampi; su smartphone pila verticale, controlli raggiungibili e tab scorrevoli/riconoscibili. Nessuna navigazione annidata ridondante.
4. Classifiche/calendario/regolamento/cronache: gerarchia visiva, righe leggibili, stato testuale oltre al colore, azioni distinte, nessuna perdita di colonne o dati. Notifiche: contatore e stato letto/non letto, lista adatta al touch.
5. Nuova modalità narrativa (implementazione N1–N6): canvas con nodi rettangolari illustrati, collegamenti Bene/Male/Pareggio con etichette; percorso attivo evidenziato; editor con dettaglio laterale su tablet, scheda/lista alternativa su smartphone. Rivelazione progressiva imposta dal modello e dall'autorizzazione, non solo dalla grafica.
6. Tutorial: elenco capitoli illustrato; 11 immagini distinte integrate offline nella fase F, titoli originali e progressi preservati, dialoghi e comandi esistenti. Il prototipo usa temporaneamente gli asset presenti e titoli dimostrativi quando non coincidenti. Non sostituisce le illustrazioni finali né il motore.

## Collaudo A — solo revisione prototipo
- [ ] Home: leggibilità copertine, gerarchia e modalità.
- [ ] Navigazione della campagna e panoramica: sezione dedicata, azioni e riepilogo.
- [ ] Tablet orizzontale: pannelli affiancati e uso dello spazio.
- [ ] Smartphone: niente sovrapposizioni, scroll e controlli leggibili.
- [ ] Direzione visiva del grafo narrativo: caselle, collegamenti/stati e dettaglio.
- [ ] Menu tutorial: struttura illustrata, approvazione concept (illustrazioni definitive in F).

Nessuna modifica a sorgenti applicativi, dati, service worker, regole Firebase, PWA o APK in A. Nessuna suite di 1731 rieseguita per sole modifiche documentali: controlli di diff e prototipo separato. Revisione manuale del concept prima di B; implementazione B–E e N1–N6 secondo gate. Non presentare i dati dimostrativi come funzioni connesse.


## Revisione richiesta da Marco — 28 dicembre 2026
La disposizione generale del prototipo è approvata con la seguente correzione: in ogni campagna, il partecipante deve poter aprire e consultare **La mia compagnia** direttamente dalla sezione dedicata e gestirla, compreso l'equipaggiamento (wargear), anche dopo il completamento del dopobattaglia. La veste definitiva deve riprendere la grafica reale dell'app principale (componenti, palette, font, pulsanti e finestre); il prototipo non fissa una nuova identità visiva.

Riscontro dal codice: `www/js/campaign-cloud-ui.js` riga 192 mostra attualmente il riepilogo della compagnia e il pulsante Storico, non un editor ordinario. `src/campaign-cloud.mjs` righe 189–210 espone iscrizione e lettura roster; le rettifiche amministrative e la registrazione dopobattaglia sono flussi distinti. Non presumere che sia già disponibile un salvataggio ordinario post-dopobattaglia. Il requisito è già coerente con le specifiche iniziali (gestione equipaggiamento e risorse mediante motore esistente, copie indipendenti).

24.12B: prevedere voce/pulsante persistente **La mia compagnia**, con accesso alla scheda completa gestita graficamente come nell'app principale, e ritorno alla stessa campagna. 24.12C: verificare e completare la gestione ordinaria post-dopobattaglia mediante sottopasso funzionale dedicato prima della chiusura del blocco grafico; riuso dei controlli di equipaggiamento/risorse effettivamente supportati. Consultazione in sola lettura ove non modificabile; nessuna modifica libera a XP, ferite, caratteristiche, risorse o storico. Verificare permessi, revisione, lock incontro e dopobattaglia, isolamento dalla compagnia personale, concorrenza e aggiornamento del riepilogo. Nessuna scrittura diretta non autorizzata o abuso della procedura di rettifica. Se servono regole Firebase, gate emulatore, compatibilità, margine byte e suite estesa; nessuna produzione. Test manuali aggiuntivi su consultazione, equipaggiamento consentito, salvataggio, secondo client, rientro e rifiuto durante lock. Non confondere prototipo con implementazione.
