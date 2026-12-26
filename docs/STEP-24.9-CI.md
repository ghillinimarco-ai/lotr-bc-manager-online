# Collaudo CI progressivo — Step 24.9 (preparazione)

Decisione concordata il 26 dicembre 2026. La baseline approvata è il commit c9e3f36f703bbf46ad181514d1404888943d9330 (workflow 85, 1174/1174). Nessun cambiamento a Firebase, main, APK o pubblicazioni ufficiali.

| Profilo | Quando | Verifiche |
|---|---|---|
| campaign-domain | Push sul ramo campagna, base verde verificata, solo test di dominio noti | Validazione, tutti i test unitari campagna/core, generazione e confronto regole, test accessi remoti su emulatore, audit completo e produzione npm, build e risorse PWA |
| campaign-ui | Stesse condizioni, modifica a CSS campagna o modulo preset (integrato nella UI dal 24.9A) | Tutto il dominio più repository cloud su emulatore e test browser due client |
| full | Default; dispatch manuale, main, altro ramo, modifiche critiche/incerte, file non riconosciuti, base non verde, rimozioni, CI | Tutte le suite precedenti, incluso gioco, online, backup, regole fondamenta, amichevoli, repository cloud, browser e accessi remoti dove già previsti |

Il selettore confronta l'intero push (prima/dopo), richiede antenato disponibile e ultimo run Deploy PWA del commit precedente riuscito. Incertezza, API non disponibile, push forzato e diff non classificato ricadono su full. Fetch limitato: un push lungo senza base disponibile esegue full. Main non può chiedere un profilo ridotto. La selezione viene resa visibile nel log e nel riepilogo Actions. I controlli nuovi del selettore sono eseguiti sempre; i nuovi test unitari campaign-*.cjs rientrano nella suite.

Chiusura di ogni macro-step: eseguire manualmente Deploy PWA sul ramo feature/campaign-step24 (workflow_dispatch = full), registrare SHA e risultati nell'issue #48 prima dell'approvazione definitiva. Nessun APK per i sottopassi. Pre-release: full sul commit candidato, workflow APK con controlli firma/ID/versione/hash invariati, collaudo compatibilità e sicurezza, PWA candidata e pubblicazione solo dopo autorizzazione. La pubblicazione delle regole Firebase richiede autorizzazione separata e verifica su emulatore. Non si presume che una suite mirata verde equivalga a una regressione generale verde.

Per 24.9: primo sottopasso proposto = modello dichiarativo e JSON preset locale (validazione di input non attendibile, senza dati personali e senza accesso cloud); successivamente integrazione e versioni immutabili, scenari/proposte/sorteggio, PDF e cronache. Ogni sottopasso separato con test manuali prima del successivo. Qualunque integrazione con cloud, regole, partita o codice condiviso forza full. I file futuri non vengono automaticamente considerati sicuri.
