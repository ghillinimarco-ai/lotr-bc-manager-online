# Step 24.3 — Partecipanti, amministratori e inviti (candidata)
## Perimetro
Estende il collaudo privato 24.2, senza APK, deploy ufficiale o nuove regole di produzione. Il pannello permette di simulare un fondatore, 24 profili personali verificati, un ospite e un profilo non verificato. Nessun dato personale reale. Migrazione in lettura delle campagne demo 24.2, mantenendo impostazioni e storico; persistenza sulla stessa chiave.
- Inviti monouso casuali, codice/link/QR generato localmente con qrcode (dipendenza già esistente). Scadenza 24h/7/30 giorni, revoca prima dell'uso. Link con frammento, rimosso dopo l'apertura. In demo funzionano solo nello stesso archivio browser, non su altri dispositivi.
- Accesso diretto o su approvazione; approvazione con ricontrollo capacità e stato, rifiuto motivato. Osservatori solo se abilitati, senza consumare posti giocatore; fondatore giocatore conta nel limite. Ingressi tardivi secondo regolamento, non durante sospensione/conclusione.
- Fondatore nominante/revocante amministratori tra i giocatori attivi; osservatori in sola lettura. Admin possono gestire inviti, richieste e partecipanti ordinari. Per espellere un amministratore, il fondatore deve prima revocarlo. Espulsione motivata, ritiro e storico; esclusione dell'accesso. Trasferimento proprietà e archivio storico completo saranno trattati nello step del ciclo di vita finale. Revoca istantanea simulata per le nuove letture; nessuna sicurezza reale nel browser locale.
- Notifiche mirate e stato di lettura per profilo. Nessuna notifica push.
- Emulatore: prove isolate per permessi ruoli, visibilità, espulsione, revoca, stato concluso; restano i test di ammissione atomica e gare sull'ultimo posto 24.1. La risoluzione di codici e l'ammissione reale lato server non sono ancora collegate alla PWA; i prototipi non sono regole deployabili. L'adattatore locale non garantisce concorrenza fra schede/dispositivi.
- Limiti provvisori: massimo 100 inviti per campagna demo, motivazione 240 caratteri; validità configurabile, un solo uso, osservatori non amministratori (da confermare in collaudo).
## Collaudo
1. Le campagne 24.2 sono ancora presenti; aprire una nuova campagna di prova.
2. Fondatore solo organizzatore / giocatore: conteggio e limite.
3. Generare invito per giocatore; mostrare codice, link e QR; copia.
4. Cambiare profilo demo, accettare su approvazione; nessuna campagna visibile prima della decisione.
5. Fondatore approva; giocatore vede la campagna, non gli inviti.
6. Rifiutare una seconda richiesta con motivazione; visibile al richiedente.
7. Campagna con ingresso diretto: codice consumato, secondo uso negato. Aprire link in stesso browser e cambiare profilo.
8. Invito revocato non utilizzabile; verificare selezione validità.
9. Campagna con limite 1: non superarlo, anche approvando due richieste.
10. Osservatore abilitato: non conta tra giocatori, sola lettura; quando disabilitato impossibile invitarlo.
11. Nomina due admin; gestione inviti, impossibilità di nominare altri; revoca toglie permessi.
12. Espulsione motivata e ritiro: accesso revocato, storico amministrativo.
13. Ospite/account non verificato/estraneo: accesso negato; ingresso tardivo e sospensione rispettati.
14. Notifiche indipendenti, persistenza al ricaricamento e layout smartphone/tablet.

## Aggiornamento funzionale successivo (24.4A R1)
L'invito nuovo è condivisibile con più profili distinti e autorizza direttamente l'ingresso. Il collaudo originario rimane documentato come storico; non si genera più una nuova richiesta di approvazione per un codice valido. Vedi [24.4A R1](STEP-24.4A-R1-SHARED-INVITES.md).
