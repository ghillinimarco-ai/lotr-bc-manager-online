# Step 24.9S — Collaudo generale e chiusura del regolamento e scenari

28/12/2026 — R approvato (7/7). Stato: gate automatico superato, in attesa dell'ultimo collaudo manuale d'integrazione. Non avviare 24.10 prima della conferma.

## Perimetro e approvazioni

| Sottopasso | Ambito | Collaudo manuale |
|---|---|---|
| A | [Modelli locali classifica](STEP-24.9A.md) | 9/9 |
| B | [Regolamento versionato e narrative](STEP-24.9B.md) | 10/10 |
| C | [Modelli completi e PDF](STEP-24.9C.md) | 9/9 |
| D | [Libreria condivisa](STEP-24.9D.md) | 9/9 |
| E | [Proposte e approvazioni](STEP-24.9E.md) | 9/9 |
| F | [Compattazione equivalente regole](STEP-24.9F.md) | 5/5 |
| G | [Scenario standard ufficiale online](STEP-24.9G.md) | 8/8 |
| H | [Scenario standard offline programmato](STEP-24.9H.md) | 9/9 |
| I | [Sorteggio standard](STEP-24.9I.md) | 7/7 |
| J | [Anti-ripetizione e fallback](STEP-24.9J.md) | 7/7 |
| K | [Gruppi standard](STEP-24.9K.md) | 7/7 |
| L | [Preferenze condivise di sorteggio](STEP-24.9L.md) | 7/7 |
| M | [Snapshot immutabile custom](STEP-24.9M.md) | approvato esplicitamente senza conteggio |
| N–Q | [Motori custom online/offline, assegnazione e gruppi misti](STEP-24.9N-Q.md) | 11/11 |
| R | [Eventi amministrativi](STEP-24.9R.md) | 7/7 |

Tutti i 18 sottopassi A–R sono approvati; 114 controlli dichiarati numericamente dall'utente, oltre alla checklist M approvata nel complesso (8 voci documentate, un commento retrospettivo riporta 7/7; non si attribuisce un numero non confermato dall'utente). Riferimenti: [registro #48](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/issues/48), [specifiche](STEP-24-SPECIFICHE-E-ROADMAP.md).

## Regressione completa della candidata

Snapshot applicativo finale: `134fab7756efe199c4f992866cc005a6df182bae`. Main verificato: `916b8880dfcd4d6c040ca89614429f9ba4b3aee5`.

Il [workflow #107](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52183776173) copre esattamente il codice finale di A–R. Riletti il job, gli esiti e i log, scope **full**, senza test obbligatori saltati: 1422/1422 (11 selettore CI + 339 regole gioco + 95 online + 34 backup + 264 dominio campagne + 134 regole fondamenta + 32 integrazione amichevole + 451 integrazione cloud + 62 autorizzazioni isolate); 74/74 validazioni codice, integrazione grafica a due client (incl. standard/custom, simulatore, cronache, rettifica collegata, PDF e notifiche), audit npm completo e runtime 0 vulnerabilità, build e risorse PWA verificate. Deploy GitHub Pages correttamente saltato.
Questo commit aggiunge soltanto documentazione, esclusa da paths-ignore di pages.yml; non è necessario rilanciare una suite identica, né ricompilare/ripubblicare la PWA. Candidata isolata rev. 43 verificata attiva con accesso custom, [PWA test](https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/). Nessun APK, nessuna modifica alle regole, alla produzione, alla condivisione, ai dati o ai servizi a pagamento effettuata nel 24.9S.

## Limiti e prerequisiti successivi

- Modelli e versioni non retroattivi; testo narrativo non costituisce motore arbitrale. Fine partita e regole custom specifiche restano validate dai client con doppio consenso e vincoli server; sorteggio non certificato dal server.
- Le assegnazioni custom fanno riferimento allo slot della libreria della stessa campagna; controllare modelli importati prima di pubblicare. Preferenze di sorteggio standard precompilate, gruppi misti selezionabili nella proposta; anti-ripetizione per avversario sulle sole partite confermate, fallback nel gruppo.
- Eventi amministrativi immutabili, non producono punti o rettifiche del roster; eventuale link solo a una rettifica approvata. Rettifiche amministrative avanzate rinviate al 24.11.
- Regole RTDB remote verificate e pubblicate al 24.9R: 261856 byte su 262144, margine 288 byte, SHA256 `91108a58538aa0865cb6c93c0d404df9a4c270102a3bf3e7c55cbaea86b9f747`. Prima di estendere regole nel 24.10, compattare/ristrutturare con prova di equivalenza, regressione integrale ed emulatore. Non ridurre protezioni né creare servizi a pagamento.
- Compatibilità APK e verifiche pre-release effettive rimangono nel 24.13–14; nessuna attestazione di nuovo APK in questo step.

## Checklist finale manuale (8 verifiche di integrazione)

Usare la stessa PWA rev. 43, due account di test e campagne di prova; non ripetere tutte le checklist A–R. Riutilizzare dati esistenti di test ove utile.

- [ ] 1. Regolamento: riapri una campagna esistente, esporta una versione PDF e salva/importa un modello; pubblica una nuova versione e verifica che una prenotazione precedente conservi il regolamento originario.
- [ ] 2. Libreria: con un giocatore proponi uno scenario originale, con altro account amministratore approvalo, verifica la stessa definizione su entrambi e che le proposte non approvate non siano selezionabili.
- [ ] 3. Scelta e sorteggio: prova assegnazione obbligatoria di scenario, ritorno a scelta libera, gruppo misto con anti-ripetizione e fallback quando tutti i candidati sono già giocati. Entrambi vedono lo stesso scenario, prenotazioni precedenti invariate.
- [ ] 4. Incontro online custom: verifica ruoli, punteggi per criterio, doppia conferma, dopobattaglia indipendenti, risultato/classifica/storico e assenza di doppio accredito.
- [ ] 5. Incontro offline programmato: scarica i pacchetti, verifica il recupero senza rete con scenario e ruoli fissati; riconnetti, conferma risultati e verifica progressioni indipendenti.
- [ ] 6. Regressione standard e amichevole: avvia un incontro ufficiale standard e una amichevole, verifica i rispettivi percorsi; l'amichevole non altera la classifica o la compagnia reale.
- [ ] 7. Cronache e sicurezza: evento amministrativo anche collegato a rettifica approvata, lettura/notifica dall'altro account, nessuna duplicazione dei punti, diario/PDF e audit distinti; il giocatore non admin non pubblica eventi.
- [ ] 8. Persistenza e interfaccia: riapri la PWA su smartphone/tablet, controlla campagne, dati personali, cronologia, classifiche e consultazione dell'archivio; verifica apertura offline delle funzioni locali già disponibili.

Gate: dopo 8/8 e approvazione utente, chiudere definitivamente 24.9 nel registro #48. Successivo 24.10 — Turni e calendario, previa revisione delle specifiche e risoluzione del margine RTDB prima di nuove regole. Nessuna produzione o APK senza il gate previsto.
