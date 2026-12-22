# Step 24.4A — Compagnie e separazione delle copie (candidata)
Prima parte dello Step 24.4, PWA-first; mai produzione. Il motore attuale usa DB.list / DB.cur / S e save() per archivio, backup, battaglia e tutorial; non inserire direttamente una copia campagna in DB.list né sostituire S prima di aver predisposto un confine transazionale. La candidata aggiunge un selettore a gruppi nel pannello demo, e un accesso alle compagnie demo dal selettore principale dell'app candidata (solo feature flag esplicito, non modificando la selezione personale).
- Migrazione non distruttiva dei dati demo 24.2 e 24.3.
- Copia iniziale autonoma, ID campagna/compagnia/proprietario/revisione, punti campagna 0. Nuova demo, copia da personale demo o file JSON portabile di prova (una armata, trattata prudenzialmente come già avviata), copia da campagna precedente conclusa se regolamento lo consente. Storico pregresso separato. Non importare dati sensibili. Nessuna scrittura in archivio reale.
- Una iscrizione attiva o in approvazione per partecipante giocatore. Approvazione opzionale; propria compagnia soggetta ad altro admin quando abilitata. Rifiuto motivato e nuova iscrizione ammessa. Sostituzioni di compagnie già approvate e rettifiche amministrative avanzate previste negli step successivi.
- Riepilogo: nome, fazione, conteggio eroi/truppe, revisione, punti; intermedio identità dei profili; completo dati gioco ripuliti. Admin può vedere la compagnia pendente per approvazione anche con riepilogo. Nessuna proiezione porta foto, note private o dati transitori. Rating ufficiale e motore di validazione regolamentare esistenti non ancora collegati.
- Due dispositivi **simulati** sullo stesso browser, cache per profilo/dispositivo/compagnia, bozza per nome della compagnia (non XP/risorse), controllo revisione e conflitto con mantenimento bozza, scarto esplicito. Account fittizi, nessuna sincronizzazione tra dispositivi reali. Lo stato rete è un controllo del pannello, non disconnessione effettiva.
- Immagine PNG/JPEG/WebP locale, fino a 200 KB, chiave separata; copia di esportazione nelle armate personali demo e copia amichevole temporanea con simulazione XP senza ritorno di progressioni. Non è ancora l'incontro amichevole del motore di gioco.
- Prototipo emulatore: proiezioni separate per livelli, read negati agli estranei/espulsi, pieno accesso proprio, confronto atomico della revisione per operazione cosmetica con ultimo operationId, nessuna scrittura diretta del roster. Non è un ruleset di produzione. Il dominio demo conserva gli ID applicati nel journal; la prova server CAS non rappresenta ancora un registro completo idempotente.
- Step 24.4B necessario prima della chiusura: collegamento sicuro del motore effettivo e delle normali schermate, validazione legale e rating effettivi, separazione transazionale di save/backup, cache vera e recupero account su backend test, amichevoli reali senza progressione; candidata APK al checkpoint integrato, non per questa sottocandidata UI. Nessun aggiornamento regole Firebase produzione o PWA ufficiale.
## Collaudo
1. Campagne e partecipanti dello step precedente conservati.
2. Fondatore organizzatore/giocatore e osservatore: solo giocatore può iscrivere.
3. Nuova compagnia: nome, fazione demo, punti iniziali zero.
4. Copia personale avviata e nuova; regole di ammissione.
5. Approva/rifiuta con motivazione; una sola compagnia per giocatore; nuova dopo rifiuto.
6. Rinomina personale e verifica copia campagna invariata.
7. Selettore unico: gruppi personali/campagne e ritorno alle liste.
8. Prova livelli riepilogo/intermedio/completo con altro profilo; note e foto non condivise.
9. Copia da campagna conclusa quando consentito.
10. Dispositivo A: apri compagnia online; vai offline, salva bozza di nome; revisione ufficiale invariata.
11. Dispositivo B online: apri la stessa compagnia, salva e convalida nome diverso; torna A online, convalida vecchia bozza: conflitto, nessuna sovrascrittura.
12. Scarta/convalida una nuova bozza e verifica revisione incrementata.
13. Esporta nelle armate personali demo, modifica la copia: originale invariato.
14. Simula amichevole con +1 XP nella copia; scarta; XP ufficiale invariato.
15. Immagine locale su A non su B; ricarica e layout smartphone/tablet.

## Revisione inviti e posizione amichevole
Vedi [24.4A R1](STEP-24.4A-R1-SHARED-INVITES.md): inviti condivisibili e accesso diretto, pulsante amichevole in evidenza. La checklist originaria delle compagnie resta valida.
