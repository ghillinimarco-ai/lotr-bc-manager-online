# Step 24.12N4B2B — API e interfaccia delle prenotazioni narrative

31 dicembre 2026. N4B2A approvato. Aggiunto gate esplicito `STORY_ACTIVE_ENABLED=true` (solo Worker isolato, indipendente dal gate membership). In assenza di tale flag, il comportamento N3 rimane invariato e le nuove azioni sono rifiutate. Nessuna modifica alle regole Firebase né dipendenze.

- API v2: avvio soltanto admin, proposta di slot, consensi distinti, annullamento reciproco; payload esatti, server verifica ruoli, revisioni, snapshot e legami. Nessuna nuova route pubblica, room, risultato o accesso arbitrario.
- DTO: opzioni di coppia Bene/Male idonee in modo libero per il solo partecipante coinvolto, manuale solo admin, sorteggio server senza lista di identità selezionabili; osservatore vede soltanto stato. Il server riconvalida la disponibilità e il marker account. Il nome di account non fa parte dello schema: la UI mostra fazione e identificatore, non dati privati della copia.
- Scenari standard manuali, sorteggiati o assegnati; scenario custom già pubblicato nel nodo mantenuto. Il custom scelto manualmente da catalogo autorizzato resta da collegare (non si accettano definizioni arbitrarie dal browser). Slot e consensi non avviano partite: ponte al motore in N4C; eccezioni amministrative bloccate N4D.
- UI: home con campagne attive davanti, preparazione raccolta quando esistono campagne attive; nodo corrente, lista slot, stato e consenso, conferme esplicite, annullamenti. Comandi per ruolo; il progetto attivo non è modificabile in questa fase. Nessuna riscrittura di dati personali.
- Quota provvisoria: 7 unità per mutazione fixture, entro budget già esistente 120 unità/giorno/account (UTC); non modificato il piano gratuito. Evitare retry automatici. CPU reale Workers Free da verificare su account di test: non equivale ai tempi Node/emulatore. Non attivare il gate sul Worker prima dell'esito CI; nessuna modifica produzione.
- Test: 173/173 mirati locali; aggiunti ciclo HTTP con gate/ruoli e rendering per profilo, integrazione emulator REST con API v2 ed ETag, percorso mobile sintetico a due giocatori/osservatore. Chromium locale non avviabile: test browser affidato alla CI standard.

## Esiti e pubblicazione isolata
- [Workflow completo #183](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52925393201), commit `fa93b62e645fb11e57c6141d6a1f2b87dbeeabdd`: success, 2268/2268 verifiche numeriche, 80/80 validazioni, 63/63 API narrative emulatore, browser multiplayer a due client e nuovo percorso mobile attivo (proposta, consensi, privacy osservatore e annullamento reciproco), audit npm zero vulnerabilità.
- [Distribuzione Worker test](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52925852291): success, 121/121 test mirati, bundle dello stesso commit. Solo `lotr-bc-campaign-story-test`, entrambi i flag attivi, quattro secret conservati, API v1/v2, origine, metodo, query e anonimato verificati. Non costituisce test autenticato reale.
- Artefatto CI ID 18313107824, SHA256 cadb86a07fbb4844ad43212ba581e2d8cd37799cea9d581efdc1c5b6441676b6 verificato; configurazione test identica a rev74. Candidata 75 pubblicata, sorgente Site `c13ee9bb4b8e33fb374546a2177c128585d500e4`, deployment `appgdep_6b36088ee58c81918d016099fb691620` succeeded. Audience custom invariata. [PWA isolata](https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/?narrative-preparation=1).
- Main, Firebase di test e produzione, PWA ufficiale, APK e piano gratuito invariati. Nessun test manuale o misurazione CPU reale attestata prima della prova di Marco. In caso di timeout o errore, verificare lo stato prima di ripetere; non creare partite reali.

## Checklist manuale (due account test, dispositivi/profili separati)
1. Aprire candidata 75; creare progetto dimostrativo (primo nodo libero, scenario standard) dal modello esportato, fondatore giocante. Nessuna modifica alle campagne reali.
2. Invitare il secondo account, iscrivere una compagnia di Bene e una di Male. Per test veloce nuove compagnie con autoapprovazione prevista dalle impostazioni, oppure import JSON con approvazione amministrativa distinta; non approvare la propria importazione.
3. Fondatore avvia; entrambi vedono Attiva, primo nodo, slot disponibili; giocatore non vede comandi admin né futuro se progressivo.
4. Un giocatore propone coppia Bene/Male; l'altro ricarica una volta. Stato proposta; il primo consenso non prenota.
5. Il secondo conferma; entrambi vedono Prenotata, nessuna possibilità di sostituire/ritirare la copia coinvolta; nessun avvio battaglia.
6. Primo richiede annullamento; ancora prenotata; secondo conferma; slot libero e lock rilasciati. Admin vede storico.
7. Rientro da home e accesso a La mia compagnia; permessi e copie persistenti. Nessuna modifica a compagnie personali e altre campagne.
8. Verificare su smartphone (eventualmente tablet) leggibilità, assenza errori di servizio; segnalare eventuali timeout/limite quota senza retry ripetuti. CPU Free reale resta da osservare. Non avviare N4C prima dell'approvazione.
