# Step 24.4B1 — Motore effettivo in amichevole isolata (candidata)

Checkpoint intermedio, non chiusura 24.4B. Il motore offline esistente (database, scenari, rating, XP, ferite, avanzamenti, storico e transazione di conclusione) gira in un iframe sandbox a origine opaca, senza allow-same-origin, autenticazione, SDK Firebase, backup, IndexedDB personale o service worker. Il genitore carica esclusivamente i moduli noti dell'app; lo stato della compagnia viene trasferito come copia strutturata dopo il messaggio ready del solo frame previsto. La memoria temporanea viene eliminata chiudendo/scartando il frame; nessun risultato è restituito al genitore. Il CSP blocca connessioni, worker, form post ed export di rete; il contenitore non carica immagini remote. La copia non equivale a una partita ufficiale e non si recupera dopo il refresh.
 
- Per nuove compagnie demo e nuovi profili archivio demo è disponibile un campione di sei modelli Minas Tirith con profili di gioco. Le altre fazioni reali si provano importando una singola armata JSON di prova. Il campione non sostituisce la creazione guidata reale e i requisiti di legalità dell'iscrizione.
- Le vecchie compagnie sintetiche non sono sovrascritte. Solo nella copia temporanea i profili fittizi vengono convertiti in profili reali della stessa demo Minas Tirith, con avviso visibile. I profili reali ignoti vengono rifiutati.
- L'amichevole è offline nel senso che non crea stanze multiplayer; il motore e le risorse sono precache nel build PWA integrato. L'anteprima privata richiede connessione per il primo caricamento. Il controllo offline A/B resta simulato, non prova una disconnessione reale.
- Verificato interattivamente: creazione campagna e compagnia, avvio scenario Chance Encounter, rating avversario 43, MVP, chiusura pareggio, 4 XP / +3 influenza nello storico temporaneo, scarto: revisione 1 / XP 0 / influenza 0 / punti campagna 0 nella copia ufficiale. Nessuna regola Firebase produttiva cambiata.
- Nuovi test unitari del confine sessione, profili, fonte immutabile, memoria isolata e policy sandbox: 6. Il banco automatico non sostituisce il collaudo dell'interfaccia smartphone/tablet.

## Checklist
1. Le campagne precedenti e iscrizioni restano presenti.
2. Avvia amichevole da compagnia approvata. Verifica nome, revisione, rating e profili reali.
3. Inizia battaglia e seleziona scenario, rating opponente e punteggi.
4. Verifica contatori, vista compatta, MVP e conclusione.
5. Verifica storico temporaneo e XP/influenza, blocchi e gestione ferite/avanzamenti senza dati ufficiali.
6. Scarta; verifica che XP, influenza, storia, revisione e punti campagna non cambino.
7. Riavvia/switch profilo: sessione temporanea non recuperata.
8. Prova un'armata JSON reale di prova e verifica il corretto caricamento; nessun account reale richiesto.
9. Prova smartphone e tablet.

## Gate successivo (24.4B2)
Validazione/rating effettivi al momento dell'iscrizione, selettore integrato delle copie con confine write-capable versionato, repository reale di campagne e recupero su account/backend test, cache vera, test sicurezza. Non autorizzare il runtime di produzione finché questi gate e le regole non saranno stati verificati. La candidata APK viene preparata al checkpoint B integrato, non alla sola amichevole.
