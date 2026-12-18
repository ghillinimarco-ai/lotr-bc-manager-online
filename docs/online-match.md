# Step 5A — Plancia sincronizzata

Solo il creatore può iniziare dopo la doppia conferma, selezionando cronometro o timer con durata condivisa. La partita parte al turno 1, con tempo fermo e PV a zero. Il creatore gestisce avvio, pausa, ripresa e correzione del turno. Ogni giocatore può aggiungere o sottrarre un PV soltanto al proprio punteggio. Il timer in conto alla rovescia mostra il tempo oltre la scadenza con segno negativo.

Firebase registra i timestamp server di avvio e pausa; il tempo viene calcolato localmente mediante offset server, senza scritture ogni secondo. Il tempo continua mentre un dispositivo è disconnesso; le azioni locali risultano sospese finché non è nuovamente connesso. Il contatore di revisione rifiuta modifiche obsolete sulla stessa risorsa. I punteggi separati consentono aggiornamenti concorrenti dei due giocatori.

Le regole impediscono accessi di terzi, avvio senza doppia conferma, azioni non autorizzate, riscritture e punteggi fuori intervallo. La chiusura impedisce ulteriori modifiche. I riepiloghi iniziali e la preparazione restano invariati. In questo step non vengono ancora toccati i salvataggi locali, applicati vantaggi o registrati XP; le [schede delle unità (Step 5B)](online-units.md) usano un registro separato, mentre il dopobattaglia condiviso segue in uno step successivo.

## Pubblicazione

Da questo step la PWA viene distribuita ai merge su main. L'APK firmato si compila e pubblica soltanto lanciando manualmente Build APK sul branch main a una milestone approvata. Il contatore automatico delle versioni Android resta intatto. Il collaudo si può fare usando due browser/profili indipendenti (due schede dello stesso profilo condividono l'identità).

## Esito delle verifiche

57/57 validazione codice, 327/327 regressioni, 26/26 Online, 78/78 integrazione Firebase reale. Il test elimina stanza e account temporanei. Collaudo manuale PWA completato dall’utente: 12/12.
