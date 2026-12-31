# Step 24.12N4B2B-R2 — creazione narrativa integrata

31 dicembre 2026. Implementazione della proposta approvata. Crea campagna espone Narrativa esclusivamente con il gate originario del sito isolato; le modalità Libera e A turni mantengono lo stesso form e lo stesso servizio cloud. La sezione Campagne narrative resta per consultazione, inviti e gestione; non contiene un secondo punto di creazione.

- Avvio da zero con BCNarrativeDraft.blank(), oppure ripresa e importazione facoltativa. L'editor preesistente è incorporato nella vista campagne: mantiene CSP senza connessioni, salvataggio locale, grafo, immagini, anteprima, duplicazione e modelli. Nessuna riscrittura del motore.
- Le nuove bozze integrate sono separate per UID, senza migrazione implicita dell'archivio autonomo precedente (ancora accessibile ed esportabile/reimportabile come modello). Le immagini personali restano utilizzabili nelle bozze; per la pubblicazione valgono i limiti esistenti: solo immagini integrate e modello entro 320 KiB.
- Il passaggio alle impostazioni richiede il grafo normalizzato e salvato; la creazione riutilizza l'API v2 e richiede una conferma esplicita, senza chiamate di scrittura prima di essa. Retry manuale con il medesimo requestId per payload invariato nella vista. In caso di esito incerto controllare l'elenco prima di una nuova creazione.
- Nessuna modifica al Worker, alle regole Firebase, a main, al tag v25, alla PWA ufficiale o all'APK. Isolamento dei dati esistenti e regole di convalida indipendente invariati.

## Test locali
122/122 test Node mirati (schema, bozze, immagini, anteprima, controller, transport, autorizzazioni), sintassi dei quattro moduli JS e script Python verificata. Il browser locale non è avviabile (binario Chromium non presente); il percorso mobile sintetico aggiornato viene eseguito dalla CI. Nessuna pubblicazione prima di evidenza CI positiva.

## Checklist manuale candidata (dopo pubblicazione)
1. Accedere al sito isolato con il gate narrativa. Crea campagna presenta Libera, A turni, Narrativa; le prime due modalità mantengono i campi e il funzionamento.
2. Scegliere Narrativa → Crea da zero: compare un solo incontro iniziale senza richiedere file JSON; modificare titolo e nodo.
3. Provare Continua con collegamenti mancanti: rifiuto e nessuna campagna online creata.
4. Tornare alle campagne e riaprire Riprendi bozza locale: titolo e nodo conservati; verificare da altro account che la bozza non sia visibile.
5. Aggiungere finale e collegamenti Bene/Male/Pareggio; validare e provare anteprima, immagine integrata, regole e scenario.
6. Continuare alle impostazioni; tornare all'editor e verificare la bozza; annullare prima della conferma e verificare che non compaia alcuna nuova campagna.
7. Riaprire e confermare la creazione direttamente senza JSON. Verificare stato Preparazione, nome, progetto e impostazioni; non avviare battaglie.
8. Provare un modello JSON facoltativo, duplicazione ed esportazione; verificare nessuna creazione automatica da import.
9. Verificare che un'immagine personale possa essere salvata in bozza ma blocchi la pubblicazione online con messaggio leggibile.
10. Su smartphone/tablet controllare scorrimento dell'editor e ritorno alla home; verificare gli inviti e la gestione delle narrative esistenti. Non procedere a N4C prima dell'approvazione.

## Esito CI e pubblicazione 31 dicembre 2026
- Commit applicativo `766bf6d34492b59c8a2b540b53c79eb10da4ea95`; due correzioni esclusivamente al test grafico: attesa dei nodi nascosti nella modalità elenco e inizializzazione dell'editor prima di impostare il file. Il workflow 52939049310 ha superato creazione diretta e regressioni fino al timeout dell'attesa di import; nessun deploy da quel workflow.
- [Workflow definitivo 52939713916](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52939713916), commit `ef5ced604af671ae6a51212312d3cfb8019d7441`: success; dominio campagne 596/596, test connessione online 95/95, verifica selettore CI 11/11, API narrative emulatore 63/63; validazione codice e PWA, browser multiplayer e tre percorsi mobile narrativi (preparazione/creazione, iscrizioni, prenotazioni) superati; audit npm zero vulnerabilità.
- Artefatto CI ID 18317779797, SHA256 `6afe36401be491a82a683c28352595626876b42e1742a3c83e42ad96c85e1552` verificato. 133 file; 5/5 file applicativi modificati corrispondono byte per byte; configurazione Firebase isolata identica a rev75, Service Worker versionato sul commit CI.
- Candidata 76 pubblicata su [PWA isolata](https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/?narrative-preparation=1), sorgente Site `a428e28d789121f6d5d74f530258ef7c2c5b8f96`, deployment `appgdep_6b362159cdb08191be636380f3a955fa` succeeded. Audience custom conservata. Nessun collaudo manuale reale ancora attestato.
- Main, tag v25, PWA ufficiale, APK, Firebase e Worker invariati. In attesa della checklist manuale di Marco; non iniziare N4C prima dell'approvazione.
