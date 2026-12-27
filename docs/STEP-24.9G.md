# Step 24.9G — Scenario standard concordato negli incontri ufficiali online

Dopo l'approvazione manuale del 24.9F (5/5, 27 dicembre 2026).
- Scelta facoltativa fra i 18 scenari già disponibili nel motore online durante la proposta dell'incontro. Il destinatario vede la scelta prima di accettare.
- La scelta è immutabile nella proposta e nella prenotazione; la preparazione online offre solo la conferma dello scenario concordato. I controlli SDK e RTDB impediscono scelte, dadi o omissioni incompatibili. L'abbinamento è recuperabile al rientro.
- La scelta libera resta disponibile come prima, anche per gli incontri offline e quelli già salvati. Lo scenario concordato anticipatamente è per ora solo online; scenari personalizzati nella battaglia, assegnazione e sorteggio da catalogo, vincoli di ripetizione e supporto offline del nuovo vincolo restano da sviluppare. Nessuna modifica alle definizioni degli scenari.
- Nessuna migrazione di dati, nessun intervento su main, PWA ufficiale, APK o Firebase di produzione.
- Regole remote isolate: 249990 byte; residuo rispetto al limite 256 KiB: 12154 byte. Pubblicazione solo dopo esito emulatore e autorizzazione esplicita.
- Collaudo generale per la modifica trasversale al protocollo online e alla sicurezza Firebase.

## Checklist manuale (dopo pubblicazione candidata)
1. Proponi un incontro ufficiale scegliendo uno scenario standard e verifica nome e modalità solo online.
2. Dal secondo account verifica che lo scenario sia leggibile prima dell'accettazione; accetta.
3. Prenota l'incontro e verifica che la preparazione offline non sia proposta.
4. Avvia la stanza su due client, scegli il vantaggio da rating e verifica che la sola opzione sia confermare lo scenario concordato.
5. Conferma e avvia la partita: scenario e criteri devono corrispondere su entrambi.
6. Esci e rientra: lo scenario deve essere invariato.
7. Termina con doppia conferma e verifica risultato e dopobattaglia.
8. Proponi un nuovo incontro senza scenario concordato: verificare scelta esistente e possibilità di preparazione offline se programmato.
