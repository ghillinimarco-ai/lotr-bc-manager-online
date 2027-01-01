# Step 24.12N7C — navigazione narrativa integrata
N7A–B approvati da Marco con 12/12 test manuali. N7C usa il resolver condiviso senza modificare il motore narrativo, le API, le prenotazioni, le regole o la persistenza. La barra illustrata della modalità campagne è condivisa con le campagne Libera/A turni; il profilo non giocante non vede Compagnia, il giocatore semplice non vede Gestione. Convalide è disponibile soltanto per una delega puntuale risultante dalla proiezione autorizzata. Nessuna classifica/notifica narrativa fittizia.

Destinazioni canoniche: Panoramica (stato, partecipanti consultabili, ritiro), Compagnia (fondazione, importazione con convalida indipendente, copia, export, sostituzione personale), Incontri (prenotazioni, consensi, battaglie e dopobattaglia), Percorso (mappa, nodi, finale e prosecuzione), Cronache (passaggi, collegamenti agli incontri passati e audit autorizzato), Gestione (partecipanti, inviti, convalide, calendario amministrativo, eccezioni, regole/progetto e proprietà), Convalide delegate. Le transizioni tra sezioni usano l'ultima proiezione verificata senza nuovo consumo del budget Worker; Ricarica e le operazioni esistenti verificano lo stato aggiornato. In una sottopagina resta il ritorno alla sezione d'origine; la barra non interrompe una battaglia o una procedura in corso. N7D resta il collaudo multiprofilo finale, compresi cambio ruolo/revoca e focus.

Verifica locale: 113/113 test mirati, sintassi JS/Python. Browser locale non disponibile perché il binario Chromium non è installato; collaudi grafici eseguiti tramite CI prima della pubblicazione.

## Checklist manuale — candidata isolata revisione 83
1. Campagna narrativa aperta dalla home unica: barra illustrata, titolo, ruolo, una fila scorrevole, uscita.
2. Fondatore/giocante: Compagnia più Gestione, nessun duplicato personale in Panoramica/Gestione.
3. Fondatore non giocante, amministratore e osservatore: menu secondo ruolo effettivo, nessuna classifica/notifica narrativa.
4. Compagnia: fondazione, import JSON, anteprima, stato e convalida distinta. Nessuna autoapprovazione.
5. Convalide delegate: solo richiesta effettiva, rientro sicuro dopo decisione/revoca verificata.
6. Incontri: proposta libera, consensi, prenotazione, avvio online/offline, annullamento, risultati e dopobattaglia, incluso arretrato.
7. Gestione: avvio, inviti, partecipanti, convalide altrui, abbinamenti manuali/casuali, decisioni motivate.
8. Percorso: mappa illustrata, nodi cliccabili, rivelazione progressiva; modifica/esportazione progetto soltanto in Gestione autorizzata.
9. Cronache: passaggi narrativi, risultati storici, collegamenti e audit amministrativo.
10. Finale: consultazione percorso, conclusione amministrativa dopo i dopobattaglia, ritorni coerenti, nessun menu duplicato.
11. Smartphone/tablet: navigazione una fila, scorrimento/rotazione, rientro dalle sottopagine e ricarica.
12. Regressione: Libera/A turni mantengono N7A–B approvati e dati inalterati.


## Esito 1 gennaio 2027
- Prima CI: due asserzioni API N5 puntavano alla vista unica; adeguate a Incontri, Cronache e Gestione mantenendo le verifiche di comportamento e autorizzazione. Seconda CI: titolo della vista autonoma diverso da quello della vista integrata; adeguata l'attesa del test. Terza CI: ripristinato il comando di uscita diretta della vista autonoma (senza duplicazione nella PWA integrata).
- Commit candidato `84c45f0fcd8868a51572b98f8b44db585b707e39`; [workflow completo](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/53154081032) concluso con successo.
- 2490/2490 controlli automatici numerati, inclusi 119 API narrative su emulatore; 81/81 validazioni codice; regressione grafica a due client e diagnostica narrativa mobile superate, comprese battaglie reali online/offline, dopobattaglia e progressione. Zero vulnerabilità npm.
- SHA256 ZIP PWA `0b0a47bcba204852919041b7213dfba277e1518b934edc1eee86ea9c8bd2f518`, service worker allineato al commit candidato, configurazione Firebase isolata immutata.
- [PWA isolata](https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/) revisione 83, pubblicazione riuscita. In attesa di Marco per i 12 test manuali; N7D non iniziato. Nessuna modifica alla produzione, APK, regole Firebase o Worker.

Approvazione Marco, 1 gennaio 2027: **12/12 test manuali superati; Step N7C approvato.** N7D autorizzato.
