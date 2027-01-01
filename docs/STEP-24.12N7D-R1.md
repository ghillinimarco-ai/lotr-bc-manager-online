# N7D-R1 — correzioni segnalate dal collaudo
N7D resta aperto. Richieste Marco: nuova armata da zero, Gestione subito dopo Campagne, Proprietà e conclusione aperto, fondatore giocante con fondazione iniziale approvata, masthead come app personale, invito Libera da secondo account.

- Le tre modalità mantengono le autorizzazioni e le copie indipendenti. Libera/A turni: fondazione da catalogo canonico e tre eroi distinti, nome e Path; non modifica/salva armate personali. La fondazione è disponibile solo se il regolamento ammette una compagnia nuova. Iscrizione personale e import JSON restano accessibili.
- Prima compagnia nuova del fondatore: approvazione automatica; gli altri giocatori rispettano l'impostazione di campagna. Le copie di origine esistente richiedono convalida indipendente anche se l'impostazione generale è disattivata. Il Worker narrativo applica lo stesso principio alla fondazione iniziale validata; le sostituzioni mantengono i controlli preesistenti. Nessuna modifica delle compagnie già iscritte.
- La regola RTDB di iscrizione resta atomica e vincolata al proprietario; la revisione indipendente continua a vietare l'autoapprovazione. Compattazione semantica della condizione senza ampliare le autorizzazioni: 262089 byte delle regole remote, 55 byte di margine. Validare su emulatore prima di pubblicare solo sul progetto isolato.
- Barra: Campagne, Gestione (solo amministratori), Panoramica...; Proprietà e conclusione aperta di default. Testata due livelli, uscita e menu ⋮ con aggiornamento/account, titolo a sinistra e tre pulsanti home a destra su schermi larghi; su smartphone adattamento verticale. Invito CP-... consumato una volta e link precompilato, mai iscrizione automatica; messaggio più chiaro per permessi negati. La causa specifica dell'errore del secondo account non è ancora identificata in assenza del messaggio originale.
- Produzione, main e APK invariati. Verifiche complete e pubblicazione isolate riportate sotto.

## Candidata di collaudo — 1 gennaio 2027

- Commit applicativo `af21574eecaaf301a44b99fd5dc80b706b3ae9c8`.
- Workflow generale [#222](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/53192481589) riuscito: 81/81 validazioni, 763/763 dominio, 689/689 SDK cloud, 111/111 regole private narrative, 119/119 API emulatore, collaudo grafico due client (invito link, convalida indipendente, fondazione, reflow anche a 320px), diagnostica mobile e audit npm senza vulnerabilità. I tentativi #219–221 hanno rilevato l'impronta regole da aggiornare e due problemi di reflow; corretti senza rimuovere i controlli.
- Artifact PWA 18422792174, SHA256 `0bf456e522411128511514c14a17dbf924330ffa8853efea6593fe6245333667`; regole 18422499160, SHA256 file remote `f1eab07ee7647cdf7732fbf182b785b62a0ffe10fadca4ceea3cc2407abb4b24`. Pubblicate sul solo Firebase `lotr-bc-campaign-test`, rilette dopo reload e uguali byte per byte.
- Worker [#8](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/53192950912) riuscito, 251/251 verifiche, sei gate e quattro secret conservati.
- PWA isolata [revisione 85](https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/) pubblicata con esito succeeded. Main, PWA/Firebase produzione, APK invariati.

## Collaudo manuale R1 (prima di proseguire)

- [x] 1. Home campagne: testata a due livelli, uscita e menu ⋮ con Aggiorna/Account; titolo e tre pulsanti illustrati, nessun debordamento su smartphone/tablet.
- [x] 2. Crea una Libera con fondatore anche giocatore, approvazione richiesta e compagnie nuove/ammesse entrambe.
- [x] 3. La mia compagnia: tre opzioni, nuova da zero, copia personale, JSON (secondo regolamento).
- [x] 4. Fonda una nuova compagnia scegliendo fazione, tre eroi distinti, Path e nome; annullamento senza salvare, conferma crea solo la copia indipendente.
- [x] 5. Il fondatore vede la prima compagnia nuova approvata; nessun altro admin necessario, armate personali intatte.
- [x] 6. Gestione tra Campagne e Panoramica; Proprietà e conclusione aperta di default.
- [x] 7. Genera invito Libera in preparazione; secondo account verificato entra mediante codice. Verifica entrambi i client.
- [x] 8. Prova il link/QR con secondo account su un'altra campagna; invito precompilato, conferma esplicita, nessun ingresso automatico.
- [x] 9. Importa una compagnia esistente da JSON: rimane in approvazione anche con approvazione generale disattivata, altro admin distinto o fondatore può convalidarla ma nessuno autoapprova.
- [x] 10. Ripeti fondazione in A turni e Narrativa (fondatore giocatore); controlla anche accesso ai menu secondo ruolo.
- [x] 11. Verifica che la PWA aggiornata mantenga le campagne esistenti, i dati e i progressi; nessun intervento su compagnie già in approvazione.

Se l'invito non funziona ancora nel progetto reale test, registrare il testo esatto dell'errore, il metodo (codice/link/QR) e lo stato della campagna, senza condividere credenziali o token. L'origine precisa della segnalazione non è ancora identificata.

## Approvazione definitiva — 1 gennaio 2027

L’autore conferma **11/11 test superati**, inclusi gli inviti da secondo account. Step approvato. Chiusura N7; passaggio a 24.12F.
