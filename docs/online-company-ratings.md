# Step 3 — Compagnie e rating nella sala d'attesa

## Flusso

1. Selezionare una compagnia confermata e aprire Battaglia online.
2. Creare la stanza o inserire il codice dell'avversario.
3. I due partecipanti vedono nome, fazione e rating effettivo delle compagnie, calcolato con le stesse funzioni della battaglia locale.
4. Appena sono disponibili entrambi i riepiloghi, la sala mostra differenza, beneficiario e opzioni di vantaggio secondo le soglie già usate dalla battaglia locale (15, 30, 70). Un Wanderer già posseduto esclude il relativo vantaggio.
5. Le modifiche salvate della compagnia associata alla stanza aggiornano il riepilogo. La stanza rimane associata alla compagnia scelta all'ingresso; passare a un'altra compagnia non la sostituisce automaticamente. Rientro esplicito nell'ultima stanza, con la stessa compagnia.

## Dati e permessi

`rooms/<codice>/companies/<uid>` contiene esclusivamente `name`, `faction`, `rating`, `hasWanderer`. Nomi e fazioni sono limitati a 120 caratteri; il rating è un intero non negativo fino a 1.000.000. Ogni membro può scrivere solo il proprio riepilogo in una stanza aperta; non può modificare quello dell'avversario o aggiungere altri campi. I salvataggi completi, fotografie, identificativi locali e storico non vengono inviati. Le regole sono state pubblicate nel Firebase dedicato. Il rating è dichiarato dall'app del giocatore: il server valida formato e permessi, non ricalcola il roster privato.

Il confronto è un'anteprima, senza applicare vantaggi o modificare la compagnia. Dallo Step 4 scenario e vantaggi vengono scelti insieme ([dettagli](online-battle-setup.md)); stato partita, turni, timer e punti vittoria seguiranno. La modalità locale e il tutorial restano indipendenti.

## Verifiche

- Validazione codice, regressione locale e test Online.
- Test di integrazione opt-in su Firebase reale: `BC_LIVE_TEST=1 node scripts/test-rooms-live.mjs`.
- I workflow Online usano Node.js 24, compatibile con i requisiti delle dipendenze Firebase.
- Da verificare a mano: visualizzazione e uso simultaneo su APK e PWA.

Risultati: 55/55 verifiche codice, 327/327 regressioni, 20/20 test Online e 29/29 test Firebase reali; stanza e account temporanei rimossi.
