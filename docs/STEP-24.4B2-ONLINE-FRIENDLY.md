# Step 24.4B2 — Amichevoli online: requisito e primo banco sicurezza

Il 22 dicembre 2026 il collaudo manuale del motore offline B1 è stato approvato. Il fondatore ha richiesto che l'amichevole possa essere disputata anche online scegliendo un altro giocatore della stessa campagna. Questo è un requisito obbligatorio per chiudere 24.4B, non una simulazione locale né un rinvio alle battaglie ufficiali.

## Flusso da integrare
- Da compagnia di campagna approvata: **Amichevole offline** (motore B1 invariato) oppure **Amichevole online**.
- Online: selezione di un partecipante attivo della medesima campagna con compagnia approvata; niente ospiti estranei, osservatori, giocatori ritirati o espulsi. Invito asincrono, accettazione/rifiuto del destinatario, annullamento del mittente prima dell'accettazione. Notifica interna, nessun codice necessario.
- Entrambi accedono alla stessa stanza multiplayer, con scenario, punteggi, eventi, MVP e conclusione del motore online esistente. Rispettare la visibilità delle compagnie e condividere soltanto i dati necessari alla partita. Disconnessione non equivale a sconfitta.
- Copie temporanee isolate per entrambi, anche nel dopobattaglia: nessuna scrittura di XP, influenza, ferite, rating, storico ufficiale, punti, contatori turni o lock di incontro ufficiale. Nessuna modifica alle armate personali. Il normale commit del motore online verso le armate personali non deve essere raggiungibile da questo flusso.
- Evitare partite concorrenti nella stessa sessione locale; chiudere la copia al termine. Non alterare le regole per le battaglie ufficiali.

## Primo banco tecnico (non deployabile)
Il namespace `friendlyPrototype` è esclusivamente nel generatore delle regole di test. Fixture di iscrizioni approvate e identità emulate, percorso privato per coppia mittente/destinatario e ID sfida. La coppia è enumerabile soltanto dai due giocatori idonei; nessuna enumerazione globale. Le transizioni richiesta/accettazione/rifiuto/annullamento sono limitate ai rispettivi attori; stato terminale immutabile. Il record non consente campi di progressione. Il banco dimostra la separazione delle autorizzazioni, non una stanza multiplayer funzionante: membri, approvazioni e stati sono fixture seminate dall'emulatore.

## Gate prima della candidata PWA
1. Repository reale delle campagne, ruoli e compagnie (niente profili demo per il multiplayer); autenticazione, cache e regole combinate testate. Limiti, scadenze, deduplicazione, revoche e pulizia record; evitare scansioni globali.
2. Adapter per identificare gli incontri amichevoli e isolamento del commit online; associazione sicura, non falsificabile, tra sfida accettata, stanza, giocatori e revisioni delle compagnie.
3. Test integrati con due account e due client: invito a giocatore non connesso, ricezione, accettazione/rifiuto, apertura stanza, aggiornamenti reciproci, MVP, risultato, dopobattaglia; protezione di tutte le copie ufficiali/personali; disconnessione e rientro compatibili con le capacità della versione.
4. Verifica emulatori e ambiente di test, quindi candidata PWA privata per il collaudo reale su due dispositivi. Non richiedere un altro collaudo di una simulazione locale.
5. Nessun APK a questo checkpoint; APK al nodo integrato significativo. Nessuna pubblicazione ufficiale.

Il banco non contiene ancora trasporto Firebase runtime, stanza o interfaccia online e non è una release candidata. Le regole di produzione rimangono inalterate.

## Avanzamento
Vedi [trasporto multiplayer e verifica a due client](STEP-24.4B2-FRIENDLY-TRANSPORT.md): completata la prova del protocollo in emulatore, non ancora la candidata PWA.
