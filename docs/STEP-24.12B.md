# Step 24.12B — Home, copertine e navigazione campagne

28 dicembre 2026. Candidata di sviluppo, non ancora approvata manualmente.

## Modifiche
- Home dedicata: titolo illustrato, sezioni campagne non archiviate / archivio, copertine automatiche da immagini già memorizzate offline (libera: panoramica; a turni: battaglia; concluse/archiviate: storico), stato e modalità testuali sempre leggibili, pulsante di apertura.
- Header, navigazione e schede Home riprendono le variabili del tema dell'app principale e le risorse fantasy esistenti. Pannelli e flussi già approvati non vengono riscritti. Navigazione compatta su smartphone, a 7 voci su schermo ampio, ritorno alle armate e alle campagne invariati.
- Voce La mia compagnia, riservata ai giocatori attivi: riepilogo, risorse, elenco eroi/truppe, equipaggiamento, storico, rilettura della copia ufficiale. Nessuna modifica o salvataggio ordinario in B; questi sono perimetro di C, con gate di sicurezza e lock. Non confondere consultazione con gestione completa. Nessun nuovo asset o permesso; non si interviene sulle regole Firebase.
- Rimosso testo obsoleto del modulo creazione campagne a turni; nessun cambiamento alla creazione, alle battaglie o alle regole.

## Verifiche
- Locali: sintassi JS (node --check) e Python (py_compile) superate.
- Test browser esistente esteso sui due account: navigazione, copertina, consultazione roster proprio senza mutazioni, storico e rientro, visualizzazione risorse dopo dopobattaglia.
- CI esistente non modificata; elegge la suite completa per il file UI critico e la baseline documentale non collaudata tramite workflow. Esito da registrare dopo workflow. Nessuna modifica a Firebase, main, release ufficiale o APK.

## Checklist manuale
1. [ ] Home campagne: schede, copertine, stato, modalità e archivio.
2. [ ] Crea campagna / invito / aggiorna / offline preparati ancora raggiungibili.
3. [ ] Aprire una campagna libera e una a turni, navigare tra tutte le sezioni, tornare alle campagne e alle armate.
4. [ ] Su smartphone, nessun testo tagliato o sovrapposto; navigazione leggibile.
5. [ ] Su tablet orizzontale, navigazione e schede adattive.
6. [ ] La mia compagnia: nome, eroi/truppe, equipaggiamento, influenza/oro, storico e ritorno.
7. [ ] In un secondo account, consultare solo la propria compagnia; per organizzatore non giocatore voce assente.
8. [ ] Dopo dopobattaglia, rileggere i dati aggiornati senza alterare la compagnia personale. Nessun editor in B; si implementa in C.
9. [ ] Verificare che l'area battaglia mantenga il comportamento precedente.

Attendere la pubblicazione della candidata isolata e l'approvazione manuale prima di 24.12C.
