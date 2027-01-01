# Step 24.12N6A — confluenza nella home Campagne
Stato: sviluppo, non pubblicato. N5 approvato 12/12; candidata precedente 79.
- La home usa le schede illustrate e i gruppi già approvati (attive, preparazione/sospese, concluse/archiviate) anche per le narrative. Tipo e identificatore restano distinti; nessuna fusione di archivi o compagnie.
- La modalità Narrativa è disponibile dalla home isolata senza query diagnostica, mantenendo il controllo dell'origine isolata e del client SDK già limitato al progetto Firebase test. Il vecchio link rimane compatibile. Nessuna esposizione in produzione.
- Apertura diretta dalla scheda; ritorno alla home comune; eliminato il passaggio obbligatorio per l'elenco separato. Invito unico: token narrativo esatto o link con campaign-invite, inoltrato solo al servizio narrativo; gli inviti standard conservano il percorso esistente. Nessun tentativo automatico su entrambi i servizi.
- L'elenco narrativo è paginato (5 per richiesta, caricamento esplicito delle successive); i fallimenti di un servizio non svuotano l'altro. Nessun polling né ampliamento quota.
- Riutilizzo del motore narrativo e schede esistenti senza modifiche a Firebase, Worker o PWA di produzione. Non include la personalizzazione del menu N7 (proposta grafica e approvazione separate).
- Test mirati locali: 3/3; due file JS con sintassi verificata, test grafico integrato nella CI già prevista. Resta obbligatorio l'esito CI prima della pubblicazione.
