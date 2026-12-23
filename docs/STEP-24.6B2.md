# Step 24.6B2 — Battaglia ufficiale offline e bozza locale

24.6B1 approvato (7/7) il 23 dicembre 2026. Candidata isolata, non release.

- Riutilizzo del motore offline in iframe a origine opaca; copia della compagnia prenotata, nessun accesso cloud dal motore.
- Checkpoint separato dal pacchetto originario, per account/campagna/incontro/revisione, con conferma di scrittura e protezione da scritture concorrenti; nessuna eliminazione automatica.
- Il risultato e il dopobattaglia sono locali, identificatore storico unico offline-ID; non è possibile iniziare una seconda battaglia nello stesso pacchetto dopo la conclusione.
- Uscita esplicita solo dopo ACK del checkpoint; in caso di chiusura improvvisa resta l'ultimo checkpoint confermato. Nessuna garanzia di salvataggio prima dell'ACK.
- Il rating prenotato è proposto nel motore. Convalida reciproca, sincronizzazione, classifiche e registrazione definitiva sono riservate al prossimo incremento.
- Nessuna modifica alle regole Firebase, alla PWA ufficiale o agli APK.

## Collaudo manuale
1. Preparare online un incontro e scaricare entrambe le copie; verificare la revisione e le compagnie.
2. Staccare la connessione dopo caricamento completo PWA; avviare la battaglia dalla copia prenotata e verificare rating, scenario e navigazione.
3. Iniziare la battaglia, modificare contatori/MVP/punteggio; attendere conferma locale, uscire e rientrare; controllare ripresa.
4. Chiudere e riaprire la PWA offline senza cancellare dati; controllare ultimo checkpoint confermato.
5. Concludere la battaglia con MVP e risultato; verificare una sola riga nello storico della copia; tentare una seconda battaglia (bloccata).
6. Eseguire il dopobattaglia locale, salvare e riaprire; verificare progressioni conservate e indicazione non convalidata.
7. Ricollegarsi da entrambi i dispositivi: prenotazione ancora impegnata, armate personali, compagnie cloud, punti e classifica invariati.
8. Verificare che un altro account non visualizzi le bozze e che le normali battaglie amichevoli e personali restino operative.
