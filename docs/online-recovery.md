# Step 8 — Riconnessione, ripresa e scritture in verifica

Lo Step 7 (conferma del risultato e avanzamenti) è già stato anticipato nello Step 5C. Questo step consolida il recupero della modalità battaglia prima del collaudo generale Android/PWA.

## Rientro
- La schermata Online conserva fino a otto stanze recenti, con codice e ID della compagnia locale associata; il vecchio collegamento viene migrato automaticamente. Il codice resta consultabile anche durante la partita.
- Rientrare dallo stesso profilo/installazione e con la stessa compagnia. Il rientro esplicito legge la stanza con l'identità già autorizzata, senza tentare di occupare il posto dell'ospite.
- L'uscita dalla stanza non la chiude e non cancella le schede private. Una chiusura confermata rimuove soltanto quella stanza dalla lista recente.
- I registri privati restano locali: non sono un backup in cloud. Non cancellare i dati dell'app durante la partita.

## Interruzione rete
- In assenza di collegamento il cronometro mostra una stima dall'ultimo stato ricevuto; le azioni condivise e le schede sono bloccate fino alla sincronizzazione.
- Se si disconnette solo l'avversario, la PWA sospende nuovi lanci, punteggi, turni, avvio e conferma del risultato. Il creatore connesso può mettere in pausa manualmente; le schede private del giocatore ancora connesso restano utilizzabili. Il tempo non si ferma automaticamente e la durata resta quella ufficiale del server.
- Le conferme già esistenti, i risultati definitivi e le registrazioni locali mantengono le protezioni dello Step 5C; una volta definitivo, il risultato può essere registrato anche se l'avversario si è disconnesso.
- Il client tenta il ricollegamento automatico e aggiorna la stanza prima di riabilitare i controlli; **Riprova connessione** consente un nuovo tentativo esplicito.
- Un timeout non annulla una scrittura Firebase: l'interfaccia conserva l'ultimo stato noto e blocca nuove modifiche fino all'effettiva conferma o rifiuto. Non vengono rilanciate automaticamente le operazioni. Uscendo mentre un'operazione è in verifica, controllarne l'esito al rientro.

Non servono cambiamenti alle regole Firebase: i blocchi aggiuntivi di presenza sono cautelativi nell'interfaccia aggiornata; i controlli di autorizzazione, immutabilità e revisione del server rimangono invariati. Solo deploy PWA, APK v5 invariato.
