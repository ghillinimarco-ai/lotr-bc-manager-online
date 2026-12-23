# Step 24.5C2 — Registrazione ufficiale del dopobattaglia
24.5C1 approvato (7/7) il 23 dicembre 2026.

- Il giocatore termina ferite, successioni, avanzamenti e reclutamento in corso usando il motore stabile. Registra dopobattaglia richiede una conferma esplicita e il salvataggio locale prima di trasmettere la proposta.
- Scrittura singola multi-path: revisione +1 della sola compagnia del giocatore, riepilogo, roster, proiezione intermedia, storico cumulativo, ricevuta immutabile sotto `campaignOfficialControlV1/{cid}/matches/{from}/{to}/{id}/receipts/{uid}`, rimozione del solo lock del giocatore. La ricevuta porta l'ID del match, i PV propri/altrui validati rispetto al risultato condiviso, la revisione e timestamp server.
- Le regole richiedono identità propria, compagnia approvata, revisione prenotata, lock dell'incontro, doppia conferma, ricevuta nuova, incremento revisione e variazione roster nello stesso update. Un errore non lascia uno stato parziale. Un ritentativo dopo la conferma legge la ricevuta, senza riscrivere il roster o interferire con lock successivi.
- Il secondo giocatore può riaprire l'incontro dal dispositivo originale anche dopo l'aggiornamento della revisione del primo. La conclusione individuale è visibile nella lista; entrambi conclusi diventano incontro completato. Lo storico privato della compagnia è consultabile nella panoramica. La prenotazione storica resta conservata, senza riaprire il match per chi ha già registrato.
- I dati delle armate personali non vengono toccati. I tiri liberi e il calcolo client non costituiscono un motore anticheat server-side: le regole RTDB non possono interpretare il JSON del roster e certificare ogni avanzamento o tiro. Questa candidata tutela identità, autorizzazioni, revisioni, risultato condiviso e atomicità; la convalida narrativa/registri dadi e la gestione amministrativa delle eccezioni sono successive. Non è ancora una release di produzione.
- Il punteggio campagna configurabile e la classifica rimangono separati. La capienza del JSON roster rimane 256 KiB; eventuale società senza modelli validi o storico oltre quota richiederanno recupero amministrativo prima della release.

## Collaudo
1. Concludere una nuova battaglia ufficiale con doppia conferma e iniziare il dopobattaglia.
2. Generare una ferita o avanzamento, tentare Registra dopobattaglia prima di risolverlo: deve comparire il blocco.
3. Risolvere le attività e registrare con conferma; verificare Compagnia liberata, nuova valutazione e storico nella Panoramica.
4. Verificare che l'avversario non abbia ricevuto ancora progressioni e che rimanga impegnato.
5. Il secondo esce e rientra dalla sua bozza sul dispositivo originale, dopo la registrazione del primo; completa e registra.
6. Verificare due ricevute e PV speculari, storico con una sola voce per compagnia e incontro concluso.
7. Ricaricare da entrambi i dispositivi, verificare che non sia possibile registrare nuovamente e che il roster aggiornato sia disponibile per un nuovo incontro.
8. Se disponibile un terzo partecipante, il primo può prenotare un'altra battaglia mentre il secondo è ancora impegnato (già verificato automaticamente su emulatore).
9. Verificare armate personali e amichevoli indipendenti.
