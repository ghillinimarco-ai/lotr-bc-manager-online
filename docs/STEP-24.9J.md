# Step 24.9J — Sorteggio standard con anti-ripetizione e fallback

Prerequisito: Step 24.9I approvato (7/7 manuali, candidata rev. 37, 27 dicembre 2026).
D11: preferenza configurabile per ogni nuova proposta d'incontro libero ufficiale. Nessuna modifica alle proposte o alle prenotazioni preesistenti.

- Nel selettore scenario si aggiunge il sorteggio che evita gli scenari già giocati contro l'avversario selezionato, nella stessa campagna. Si leggono entrambe le direzioni delle sfide ufficiali, soltanto prenotazioni valide con doppia conferma online o dichiarazioni offline speculari; non valgono amichevoli, altre campagne/avversari, rifiuti, annulli, partite non concluse o senza scenario. Sono inclusi i risultati confermati anche prima del dopobattaglia e quelli non classificati.
- Per gli incontri offline con scenario libero si controlla l'hash della definizione standard: uno scenario personalizzato omonimo non vale come standard. Per gli online si legge l'indice dello scenario dal protocollo già confermato.
- Si estraggono con Web Crypto gli indici rimanenti uniformemente; quando tutti i 18 sono stati giocati, si ritorna all'intero catalogo, segnalando il fallback. Nessuna cancellazione dello storico. Se la lettura dello storico fallisce, non si invia una proposta anti-ripetizione con storico parziale.
- Il risultato viene registrato come normale scenario immutabile concordato. L'interfaccia del mittente mostra quanti scenari sono stati esclusi e quanti disponibili, oppure il fallback. Il ricevente può accettare o rifiutare.
- La preferenza è relativa al singolo sorteggio, non ancora una politica globale obbligatoria di amministrazione: come 24.9I è una comodità lato client, non una garanzia certificata di casualità o assenza di ripetizione lato server. Gruppi di sorteggio, impostazione amministrativa, assegnazione e custom online restano ulteriori sottopassi. Non servono nuove regole Firebase.
- Suite completa richiesta dal cambiamento al repository cloud, incluse regressioni.
 
## Checklist manuale candidata dopo pubblicazione
1. Apri Proponi incontro in una campagna libera attiva. Verifica che la scelta normale, manuale e il nuovo sorteggio anti-ripetizione siano disponibili.
2. Con due account che hanno già una battaglia ufficiale standard confermata nella stessa campagna, scegli anti-ripetizione e invia: verifica il riepilogo esclusioni/disponibili e che lo scenario risultante non sia quello già giocato.
3. Controlla da entrambi gli account che lo scenario estratto resti uguale dopo Aggiorna e dopo l'accettazione. Prenota e verifica che sia vincolante in preparazione online.
4. Annulla consensualmente l'incontro prima di completarlo (oppure completalo). Riprova il sorteggio: solo le partite realmente confermate devono contare; gli annullamenti e i rifiuti non devono aumentare il numero di esclusioni.
5. Con una partita ufficiale offline standard confermata da entrambi, verifica che anche quel nome sia escluso dal successivo sorteggio. Un risultato discordante o non ancora confermato non deve contare.
6. In un'altra campagna senza risultati confermati tra i due account, l'anti-ripetizione deve mostrare 0 esclusioni/18 disponibili. Verifica anche che il sorteggio normale e la scelta manuale rimangano utilizzabili.
7. Il fallback a 18 scenari quando tutti sono stati giocati è verificato automaticamente: se hai una campagna con tutti i 18 standard confermati contro lo stesso avversario, verifica l'avviso e che la proposta sia ancora possibile. Non è necessario disputare appositamente 18 partite per questo collaudo.
