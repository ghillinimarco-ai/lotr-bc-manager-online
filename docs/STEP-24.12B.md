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

## Esito 28 dicembre 2026 — pronta per collaudo manuale
- Commit applicativo `22f4bfab84d38deb1412e1a3b44342c289c5c08d`; workflow [#123](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52399111099) concluso con successo, scope full. 1731/1731 controlli (11 selettore CI + 339 game rules + 95 online + 34 backup + 273 dominio campagne + 134 regole fondamenta + 32 friendly SDK + 685 cloud SDK + 128 remote allowlist); 74/74 validazioni codice. Test browser due client superato, incluso marker CAMPAIGN HOME AND OWN ROSTER UI PASSED. Audit npm completo e produzione: 0 vulnerabilità.
- Artefatto ZIP PWA 18092188582 scaricato e verificato: integrità, corrispondenza esatta JS/CSS modificati, versione SW e configurazione lotr-bc-campaign-test. Pubblicato sulla PWA isolata [revisione 52](https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/) (deploy riuscito). Nessuna pubblicazione ufficiale, nessuna modifica alle regole Firebase, nessun APK.
- main confermato a `916b8880dfcd4d6c040ca89614429f9ba4b3aee5`. Attendere i 9 controlli manuali prima di avviare C. La modifica dei wargear non è ancora implementata; copertine automatiche da risorse esistenti, nessuna nuova immagine definitiva. La suite grafica su emulatore è passata; resa visiva effettiva da valutare manualmente.
