# Step 24.12N6B — completamento integrazione inviti e accettazione narrativa
Stato: candidata isolata revisione 81 pubblicata il 1 gennaio 2027, approvata da Marco con conferma di proseguire. N6A approvato 10/10 (revisione 80, 1 gennaio 2027).
- Nella vista narrativa integrata, la generazione dell'invito offre il codice, un link di condivisione e il QR locale già utilizzato nelle altre modalità. Link solo per l'origine isolata, senza parametri diagnostici o frammenti precedenti; nessuna nuova operazione server.
- Un deep link narrativo precompila l'ingresso comune, rimuove il solo parametro invito dal frammento dell'URL, e aspetta conferma esplicita. Le altre modalità mantengono il comportamento precedente. Nessun replay automatico; se la verifica fallisce è sempre possibile tornare alla home per controllare un'eventuale iscrizione.
- Nessun cambiamento a permessi, dati, quote, motore narrativo, Firebase, Worker, APK o produzione. In caso di errore QR rimangono sempre codice e link.
- Test mirati locali 5/5, sintassi JS/Python verificata. Collaudo grafico esteso a generazione codice/link/QR, ingresso senza scrittura automatica, recupero da errore e riapertura senza riproporre l'invito.
- Accettazione generale N6 dopo workflow completo verde e collaudo manuale; N7 (menu per ruolo) richiede proposta grafica preventiva e approvazione.

## Verifica e pubblicazione
- Commit applicativo c4a1f8e356f30f29e8a3c44c052b6585c5124f47, [workflow #211](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/53146292480) concluso con successo al primo tentativo. Validazione codice e PWA superate; regressione dominio campagne 672/672, motore regole 339/339, cloud SDK 685/685, regole private narrative 111/111, API Worker emulatore 119/119, lab narrativo 10/10, collaudi grafici a due client e offline superati; audit npm zero vulnerabilità.
- Artifact 18404094260 SHA256 494500e3eb0592101898c01a4b1a4087ffc5374f91b981d1e26a8cf741a9f19e; 133 voci identiche all'artefatto CI, service worker e configurazione Firebase test verificati. Site revision 81, commit source dd18d906fd068fe3eda3947e2760f2d0ae1be24a, deploy succeeded. Main invariato 916b8880dfcd4d6c040ca89614429f9ba4b3aee5.
- URL: https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/
- N6A checklist 10/10 già approvata; non ripetere tutte le verifiche N5. N6B approvato e N6 chiuso su conferma di Marco; non è stato comunicato un conteggio esplicito dei singoli test. Testare con campagne/account isolati; non condividere inviti reali nel registro.

## Checklist N6B (accettazione)
1. [ ] Ricaricare PWA isolata e aprire una narrativa di test in preparazione con un amministratore/fondatore.
2. [ ] Generare un invito e verificare codice, link e QR; link senza query diagnostica, stesso invito.
3. [ ] Con dispositivo/account di test idoneo aprire il link, accedere e aprire Campagne; codice precompilato, nessuna iscrizione prima di Accetta invito.
4. [ ] Confermare invito; verificare ruolo e appartenenza nella home comune.
5. [ ] Uscire e riaprire Campagne: non deve ripresentarsi il vecchio invito.
6. [ ] Provare QR con un nuovo invito idoneo, verificare precompilazione; se nessun altro account idoneo, annullare prima di accettare.
7. [ ] Provare codice narrativo non valido ma formalmente corretto (es. una lettera esadecimale modificata nel segreto di un invito di prova), verificare errore e ritorno alla home senza iscrizione o replay.
8. [ ] Verificare che gli inviti di Libera/A turni rimangano utilizzabili, le campagne precedenti siano accessibili e le compagnie personali invariate.

Dopo approvazione: chiudere N6 e condividere proposta grafica N7 (non implementare menu prima dell'approvazione).

## Chiusura
Marco ha confermato «ok perfetto proseguiamo» e richiesto di integrare nello Step N7 una revisione dei sottomenù ridondanti. N6B e N6 chiusi; nessun ulteriore intervento applicativo in N6.
