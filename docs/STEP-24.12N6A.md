# Step 24.12N6A — confluenza nella home Campagne
Stato: candidata isolata revisione 80 pubblicata il 1 gennaio 2027; definitivamente approvata (10/10 test manuali). N5 approvato 12/12; candidata precedente 79.
- La home usa le schede illustrate e i gruppi già approvati (attive, preparazione/sospese, concluse/archiviate) anche per le narrative. Tipo e identificatore restano distinti; nessuna fusione di archivi o compagnie.
- La modalità Narrativa è disponibile dalla home isolata senza query diagnostica, mantenendo il controllo dell'origine isolata e del client SDK già limitato al progetto Firebase test. Il vecchio link rimane compatibile. Nessuna esposizione in produzione.
- Apertura diretta dalla scheda; ritorno alla home comune; eliminato il passaggio obbligatorio per l'elenco separato. Invito unico: token narrativo esatto o link con campaign-invite, inoltrato solo al servizio narrativo; gli inviti standard conservano il percorso esistente. Nessun tentativo automatico su entrambi i servizi.
- L'elenco narrativo è paginato (5 per richiesta, caricamento esplicito delle successive); i fallimenti di un servizio non svuotano l'altro. Nessun polling né ampliamento quota.
- Riutilizzo del motore narrativo e schede esistenti senza modifiche a Firebase, Worker o PWA di produzione. Non include la personalizzazione del menu N7 (proposta grafica e approvazione separate).
- Test mirati locali: 3/3; due file JS con sintassi verificata, test grafico integrato nella CI già prevista. Resta obbligatorio l'esito CI prima della pubblicazione.

## Collaudo automatico e distribuzione (1 gennaio 2027)
- Applicazione: 6f5081ffed7bdc8fe453487fc7c92c170eb29190; correzione selettore test: f54b0aa00b44328c47253c2412d375caee76a9c1.
- Workflow generale [#210](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/53063402240), secondo tentativo: successo. #209 fermato da locator Modalità ambiguo; #210 primo tentativo fermato da un timeout intermittente nel test MVP già esistente; secondo tentativo superato senza modificare il controllo.
- Test mirati 3/3; 111 verifiche regole private narrative, 119 verifiche API narrative su emulatore, collaudi grafici mobile (home unificata, multiplayer, offline, risoluzione) superati. Audit npm: zero vulnerabilità.
- Artifact 18370851918 SHA256 14ef29f1e37eeab03fa3bd2fa542892b61c5ff69bc22ee982cc7bb3972d48b88: 133 voci verificate; cache service worker f54b0aa00b44328c47253c2412d375caee76a9c1 e configurazione Firebase test confermate. Distribuzione Site 80, source a8bd9faef86634294d5652bef3d582a53c7941a0; esito succeeded. URL https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/
- Main invariato 916b8880dfcd4d6c040ca89614429f9ba4b3aee5; produzione, Worker, regole Firebase e APK non modificati.

## Checklist manuale
1. [x] Aprire il normale URL isolato senza query diagnostica, ricaricare e accedere.
2. [x] Verificare che le campagne narrative attive appaiano insieme a Libera e A turni.
3. [x] Aprire le sezioni espandibili: narrative in preparazione e concluse nei gruppi corretti.
4. [x] Aprire una narrativa direttamente dalla scheda, verificare albero, stato e dati già esistenti; tornare alla home comune.
5. [x] Aprire Crea campagna: tre modalità; scegliere Narrativa, verificare Crea da zero, Riprendi bozza (se esistente) e Importa; uscire senza creazione online.
6. [x] Con due account, generare un invito narrativo da una campagna di test idonea e accettarlo dal pulsante comune Entra con invito; verificare ruolo e comparsa in home.
7. [x] Verificare ingresso tramite link narrativo e comportamento non valido senza iscrizione indesiderata; usare eventuale secondo invito con account idoneo.
8. [x] Verificare che Libera/A turni continuino ad aprirsi e che la loro creazione e ingresso con invito siano invariati.
9. [x] Se disponibili più di cinque narrative, caricare le successive e verificare assenza di doppioni; altrimenti non applicabile (test automatico superato).
10. [x] Provare rotazione smartphone/tablet, leggibilità delle schede, rientro e uscita dalla modalità campagne; nessuna modifica alle compagnie personali.

Approvazione fondatore: tutti e 10 i test superati il 1 gennaio 2027. Step N6A chiuso.
