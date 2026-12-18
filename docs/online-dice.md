# Step 6 — Dadi virtuali condivisi
Durante la battaglia Online entrambi i partecipanti possono scegliere da 1 a 12 D6 e premere **Lancia i dadi**. Il tiro appare identico sui due client, con il nome del giocatore e il numero progressivo del suo lancio. La sezione mostra l'ultimo lancio e gli ultimi 12 risultati; la stanza conserva il registro per consentire il rientro. I tiri contemporanei dei due giocatori sono indipendenti.

La generazione usa Web Crypto con campionamento senza bias; il server verifica formato, appartenenza alla stanza, timestamp e immutabilità dei risultati. I risultati sono generati sul dispositivo del giocatore, non da un arbitro indipendente lato server: questa funzione è destinata al gioco amichevole. Il registro è limitato a 9999 lanci per giocatore per stanza. Nessun tiro modifica automaticamente punti vittoria, XP, ferite o i contatori delle schede.

Durante una disconnessione o l'invio del tiro non è possibile lanciare nuovamente; in caso di esito incerto verificare il registro dopo la riconnessione. Dalla prima conferma del risultato non si possono aggiungere tiri; annullando la conferma prima della conclusione definitiva i lanci tornano disponibili. Il dado virtuale locale e quello della scelta scenario restano invariati.

Distribuzione PWA soltanto. APK v5 invariato. Pubblicare le regole del database specifiche sul progetto Firebase Online prima del deploy. Collaudare i lanci e la riconnessione su due profili indipendenti.

## Step 9C — Animazione dei dadi condivisi

I lanci confermati vengono visualizzati su entrambi i dispositivi con lo stesso popup 3D della modalità offline (3 secondi), esteso a 1–12 D6, con facce e totale leggibili. La grafica usa esclusivamente le facce già registrate nella stanza: non esegue un secondo lancio e non richiede una nuova conferma. Chiudi chiude soltanto la visualizzazione. Nuovi eventi simultanei vengono accodati; il caricamento iniziale e il rientro mostrano i risultati nello storico senza riprodurre le animazioni dei lanci precedenti. Nessuna modifica alle regole Firebase. Solo PWA per il collaudo.

## Step 9D — Scenario e navigazione Battaglia

Il pulsante Battaglia apre lo stesso sottomenu di Gestione BC: Battaglia offline e Battaglia online. La prima selezione apre direttamente le schede locali; la seconda apre la preparazione online o la stanza già attiva. Tornare offline usa la procedura di uscita già esistente, senza chiudere la stanza sul server né cancellare le schede. Il tutorial continua a usare il percorso locale diretto. Verifica connessione è disponibile nella schermata online, non più nella battaglia offline.

Il lancio virtuale per lo scenario mostra il popup 3D di tre secondi sul dispositivo che effettua il tiro dopo l'accettazione Firebase, con due facce distinte (Tabella e Risultato, nessuna somma) e il nome dello scenario. Il secondo giocatore riceve lo scenario confermato come prima. I risultati manuali non avviano l'animazione. Le regole Firebase restano invariate; il formato condiviso non distingue la provenienza virtuale o fisica dei due risultati.
