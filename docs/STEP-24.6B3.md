# Step 24.6B3 — Convalida e registrazione delle battaglie ufficiali offline
23 dicembre 2026: 24.6B2 approvato (8/8). Candidata esclusivamente sul ramo campagna.

- Ogni partecipante dichiara esplicitamente scenario e punteggio della propria bozza conclusa. I valori devono coincidere in prospettiva speculare; per gli scenari personalizzati viene confrontata anche l'impronta SHA-256 della definizione (non del ruolo).
- Le dichiarazioni sono personali; se discordanti nessuna registrazione è ammessa. È possibile ritirare la propria dichiarazione prima della conferma reciproca. Per correggere una bozza già conclusa, archiviare integralmente la bozza sul dispositivo e ripetere il motore dalla copia immutabile; non ricalcolare automaticamente progressioni dipendenti dal risultato. La bozza archiviata non viene eliminata, ma non è reimportabile dal flusso di questa candidata.
- Al secondo consenso corrispondente le dichiarazioni diventano immutabili. Nessuna applicazione automatica delle progressioni incomplete.
- Il giocatore registra il proprio dopobattaglia solo dopo aver risolto ferite, successioni, avanzamenti e reclutamento. La vecchia bozza B2 va riaperta e salvata una volta nel motore per ottenere lo stato di completamento e il rating aggiornato.
- Una singola scrittura atomica salva ricevuta, storico, revisione, proiezioni e rilascia il proprio lock. Il rivale mantiene il lock fino alla propria registrazione. Il tentativo ripetuto recupera la ricevuta senza duplicare progressioni.
- Le dichiarazioni impediscono l'apertura della stanza online e l'annullamento fino al ritiro; chiusura forzata amministrativa resta tracciata. Non vengono modificati armate personali, backup, produzione o APK. Il sistema di punti e classifiche sarà sviluppato nel relativo step della roadmap.
- Le regole candidate devono superare emulatori e test di regressione prima della richiesta di autorizzazione esplicita per Firebase **lotr-bc-campaign-test**; nessuna distribuzione in produzione.

## Collaudo manuale (dopo pubblicazione autorizzata)
1. Riprendere due copie prenotate e completare una battaglia ufficiale offline su entrambi i dispositivi.
2. Ricollegarsi, dichiarare il risultato del primo giocatore; verificare attesa e lock, nessuna progressione cloud.
3. Dichiarare un risultato discordante sull'altro dispositivo; verificare il blocco.
4. Ritirare la dichiarazione discordante e ricreare la bozza corretta (archiviazione confermata); dichiarare risultati speculari dello stesso scenario.
5. Verificare doppia conferma, impossibilità di ritiro/modifica e blocco di una stanza online sul medesimo incontro.
6. Tentare la registrazione con dopobattaglia incompleto; completarlo e salvare, poi registrare il primo giocatore.
7. Controllare nuova revisione, storico unico e compagnia liberata solo per il primo; registrare il secondo.
8. Ripetere verifica ricevuta dopo riconnessione, controllare che non vi siano duplicati e che le armate personali siano invariate.
9. Controllare un incontro annullato/chiuso con bozza ancora locale, e regressione di amichevoli, battaglie online e account.
