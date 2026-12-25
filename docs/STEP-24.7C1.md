# Step 24.7C1 — Statistiche, albo d'onore e margine regole
25 dicembre 2026: 24.7B2 approvato (9/9). Solo ramo feature/campaign-step24 e ambiente isolato.

- D04: statistiche individuali derivate dagli stessi risultati ufficiali definitivi già condivisi (PV segnati/subiti, differenza, vittorie/pareggi/sconfitte, percentuale vittorie, medie, online/offline, risultati maggiori nella versione originale). Nessuna nuova lettura di roster, MVP, dadi, progressioni o dati privati. Osservatori e membri attivi possono consultare solo i risultati condivisi autorizzati; ritirati/espulsi conservano statistiche storiche ma non hanno accesso alla campagna.
- D05: opzione Albo d'onore nel regolamento immutabile. Versioni precedenti senza opzione equivalgono a disattivata. Il regolamento corrente governa la visualizzazione, non riscrive risultati o versioni. Riconoscimenti automatici celebrativi (più vittorie, vittorie maggiori, PV segnati, migliore differenza PV), solo giocatori attivi con risultati, primati positivi, parità condivise. Nessun bonus, influenza, progressione o premio automatico.
- Compattazione regole: trasformazione delle sole catene consecutive di child con argomenti letterali statici, es. child('a').child('b') in child('a/b'). Nessun cambio a grant, controlli, espressioni dinamiche o percorsi dati. Confronto strutturale dopo espansione con tutte le tre varianti 24.7B2: identiche salvo validazione booleana opzionale honorRoll nel regolamento versionato. Remote 249288 byte vs 261039, margine 12856 byte rispetto a 262144. Richiede comunque test CI/emulatore e nuova autorizzazione Firebase prima del deploy.
- Nella successiva 24.7C2: movimenti amministrativi bonus/penalità immutabili, separati dalle battaglie e verificabili, con motivo, autore, timestamp e tutele contro autoattribuzione. Rettifiche delle compagnie e identità dopo sostituzione restano negli step specifici. Nessun APK o intervento produzione.

## Collaudo manuale
1. Aprire una campagna precedente B2, verificare risultati/classifica identici, statistiche visibili e albo disattivato per impostazioni precedenti.
2. In una campagna attiva, amministratore pubblica una nuova versione del regolamento con albo abilitato. Altro giocatore vede la stessa versione, non può editarla.
3. Disputare una battaglia ufficiale online; dopo prima conferma statistiche invariate, dopo seconda conferma PV, V/P/S, medie e fonte online aggiornati anche prima dei dopobattaglia.
4. Disputare un incontro offline ufficiale: risultati discordanti ignorati, dopo consenso speculare statistiche condivise aggiornate, fonte offline distinta. Verificare che un'amichevole non influisca.
5. Verificare albo e parità: riconoscimenti coerenti con i risultati definitivi, nessun bonus automatico, nessun premio per chi non ha disputato partite, ritirati fuori dai riconoscimenti attivi e storico consultabile.
6. Pubblicare una nuova versione con albo disabilitato: scompare per tutti, classifica e statistiche rimangono identiche; versioni precedenti immutate.
7. Verificare visibilità: osservatore consulta dati pubblici senza accesso a rosters riservati; campagna conclusa/archiviata in sola lettura.
8. Regressione v25 e B2: armate personali, progressioni, amichevoli, inviti, regolamento, classifica, chiusura campagna e nessuna duplicazione del risultato al rientro.
