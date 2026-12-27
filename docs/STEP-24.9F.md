# Step 24.9F — Ottimizzazione tecnica delle regole isolate
Prerequisito: Step 24.9E approvato (9/9 manuali, candidata rev. 33; 27/12/2026). Non introduce funzionalità negli incontri: prepara il margine per i successivi sottopassi di selezione/scenari personalizzati (C05, D11).

## Intervento
Il generatore cloud compattava già catene letterali. Ora applica una trasformazione strettamente reversibile per il solo segmento wildcard `$cid` del percorso Firebase: `child('a').child($cid).child('b')` diventa `child('a/'+$cid+'/b')`. Non concatena auth.uid, espressioni dinamiche o altri wildcard; letterali e regex sono trattati come opachi. Ogni espressione viene verificata con l'inversa dal generatore. Nessun nodo o predicato aggiunto o rimosso; nessuna modifica alle regole di produzione o alle fondamenta.

| File | Prima (byte) | Dopo (byte) |
|---|---:|---:|
| cloud/combined | 250894 | 237826 |
| remote (allowlist invariata) | 262098 | 249030 |

Riduzione 13068 byte; margine remoto 13114 byte su 262144. Confronto locale: tutte e tre le strutture JSON coincidono integralmente con i corrispondenti file del commit c0ad3499 dopo espansione; 98 espressioni compattate in ciascuna. I file precedenti sono verificati tramite SHA blob. Tre test aggiunti: trasformazione, protezione dei letterali e delle espressioni non ammesse, round trip dei file e limiti. Nessuna alterazione della logica di gioco, delle autorizzazioni o dei dati.

## Gate
Suite completa obbligatoria per modifica trasversale alle regole, incluso emulatore cloud, emulatore remoto, regressioni fondamenta e test grafico a due account. Non pubblicare prima degli esiti e di autorizzazione esplicita per Firebase isolato; niente produzione o APK. PWA candidata successiva solo dopo pubblicazione e verifica esatta delle regole.

## Collaudo manuale candidato (regressione mirata)
1. Accedi con entrambi gli account autorizzati; verifica che campagne e libreria scenari esistenti siano visibili e inalterate.
2. Da giocatore proponi uno scenario originale; da altro amministratore approva con motivazione e verifica pubblicazione unica. Verifica blocco autoapprovazione.
3. Verifica un incontro ufficiale standard tra i due account (invito, prenotazione, avvio e doppia conferma); nessuna modifica agli esiti precedenti.
4. Verifica accesso alle compagnie, storico e classifica; aggiorna e riapri la PWA, controllando persistenza e consistenza.
5. Verifica che una campagna archiviata e le proposte già decise siano in sola lettura. Nessuna nuova funzionalità di gioco visibile in questo sottopasso.

Gate: approvazione manuale prima di integrare ulteriormente gli scenari negli incontri.
