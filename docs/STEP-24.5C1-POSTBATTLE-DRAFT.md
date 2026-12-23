# Step 24.5C1 — Dopobattaglia ufficiale, bozza persistente
24.5B2-R1 approvato (5/5) il 23 dicembre 2026.

Primo incremento del 24.5C, prima della scrittura permanente in Firebase:
- Solo dopo la conferma reciproca, il giocatore può iniziare il proprio dopobattaglia sul dispositivo originale, anche se l'avversario ha lasciato la stanza.
- Il risultato viene verificato dal server tramite il protocollo esistente; il motore stabile calcola XP, influenza, ferite, ricompense e storico sulla copia isolata. Eroi e Truppe consentono gli avanzamenti e la gestione delle ferite come nell'app base.
- La bozza viene conservata automaticamente nel browser/nel dispositivo, separata per account, campagna, incontro e revisione. Il ponte valida l'identificativo, la revisione, la fazione e il punteggio. Il salvataggio viene confermato nel banner; in caso di errore si può riprovare dalla scheda Battaglia. L'uscita normale attende la conferma.
- La riapertura carica la bozza, non ricalcola XP o influenza. Viene rifiutata una sovrascrittura rilevata da una seconda scheda del browser. I dati locali non costituiscono un risultato autorevole.
- Non vengono scritti roster ufficiali, marker applied, classifica o storico condiviso e i lock restano attivi. Le amichevoli non creano checkpoint ufficiali. Nessuna modifica alle regole Firebase o al ramo main.
- Il 24.5C2 introdurrà registrazione atomica e idempotente della revisione della compagnia con storico, sblocco individuale e relativi controlli di sicurezza; il punteggio campagna configurabile e la classifica verranno collegati con il relativo regolamento. Registro dadi del dopobattaglia e modalità di supervisione non ancora disponibili.

## Collaudo PWA isolata
1. Creare nuova battaglia ufficiale, assegnare MVP e alcune perdite, terminare con doppia conferma; prima di entrambe le conferme non compare Inizia dopobattaglia.
2. Avviare dopobattaglia dal primo dispositivo e verificare XP/influenza, ferite da risolvere e storico.
3. Nella gestione BC risolvere almeno una ferita o un avanzamento; controllare il banner Bozza locale salvata. Se necessario riprovare da Battaglia.
4. Uscire e rientrare dallo stesso dispositivo con Apri dopobattaglia. Verificare che XP, influenza, esiti e storico non vengano ricalcolati.
5. Con il primo giocatore fuori dalla stanza, avviare e completare la bozza del secondo. Verificare che vittoria/sconfitta e punteggi siano speculari e le progressioni indipendenti.
6. Verificare che non siano ancora disponibili nuove battaglie ufficiali per le compagnie impegnate, e che armata personale e compagnia ufficiale non siano state modificate.
7. Verificare che un'amichevole online resti indipendente e che la normale navigazione BC/Battaglia/Storico funzioni.
