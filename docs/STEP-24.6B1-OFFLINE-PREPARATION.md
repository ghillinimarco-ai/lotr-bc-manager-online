# Step 24.6B1 — Preparazione per una battaglia ufficiale offline programmata
24.6A approvato (7/7) il 23 dicembre 2026.
Il 24.6B viene scaglionato: B1 pacchetto locale prenotato, B2 motore di gioco con checkpoint offline, B3 convalida reciproca e registrazione. B1 non presenta la copia come risultato ufficiale e non consente ancora di giocare una battaglia ufficiale fuori rete.
- Su campagna libera attiva, incontro con data/ora concordato, prenotato e senza stanza online avviata: scarica la propria copia ufficiale alla revisione prenotata, riepilogo dell'avversario, identità dell'incontro, versioni e data. Verifica stato/revisioni prima e dopo la lettura; nessuna scrittura o rimozione lock.
- Copia separata per UID, campagna, incontro. Massimo 20 pacchetti per account (quota dispositivo), niente sovrascrittura se dati differenti o corrotti. Non sono memorizzati token, foto, note private o roster avversario. Nessuna cancellazione automatica.
- L'elenco Incontri offline preparati è accessibile dall'elenco campagne online, oppure dal menu Campagne quando offline con identità personale verificata già conservata sul dispositivo. Reinizializzazione da shell PWA cached; se il dispositivo è disconnesso, non avviene convalida server. Il cambio account chiude il pannello e isola i pacchetti.
- Una cancellazione, chiusura o avvio online successivi possono rendere il pacchetto obsoleto; il contenuto è sempre marcato come non convalidato. La prenotazione rimane sul server; il dispositivo non ha l'autorità di liberare lock o attribuire punti. Esclusività della futura modalità offline, snapshot scenario e caricamento risultato dovranno essere verificati server-side negli incrementi seguenti.
- Nessuna modifica alle regole Firebase, produzione o APK.

## Collaudo B1 (solo PWA di test)
1. Concordare un incontro senza data/ora e prenotarlo: non compare Prepara per offline. Annullarlo di comune accordo.
2. Concordare un incontro con data e ora e verificare che prima della prenotazione non compaia Prepara per offline.
3. Preparare l'incontro: entrambi i giocatori scaricano la propria copia. Verificare campagna, data, revisione, rating, elenco modelli della propria compagnia e riepilogo avversario.
4. Tornare alle armate, scollegare la rete e aprire Campagne: consultare i pacchetti e verificare la copia. Ricaricare la PWA già cacheizzata e ripetere senza connessione.
5. Riconnettersi: verificare che le compagnie rimangano impegnate e invariate; nessun risultato, progresso o ricevuta nuovo. Il pacchetto è consultabile anche da Incontri offline preparati.
6. Verificare isolamento account (disconnettere l'account online, accedere con un altro account sullo stesso dispositivo); nessun pacchetto altrui. Tornare al primo account e verificare la persistenza.
7. Riutilizzare una prenotazione di prova e aprire una stanza online: il download non è più disponibile. La copia già salvata resta esplicitamente non convalidata e non può scrivere alcun dato ufficiale.
