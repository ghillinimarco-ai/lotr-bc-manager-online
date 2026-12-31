# Step 24.12N4D — API e interfaccia amministrativa (candidata in verifica)

Prerequisiti: N4D1, N4D2A, N4D2B. Le quattro nuove azioni HTTP richiedono il gate isolato `STORY_RESOLUTION_ENABLED` oltre alle capacità active/offline/online e membership. Le richieste sono a campi esatti, revisione obbligatoria, identificativo dell'incontro (null soltanto per esclusione senza coppia), motivazione e limiti. Budget ponderato: 15 unità per mutazione amministrativa; non aumentato il limite giornaliero. Verifica autorità, account, CAS e prove reali invariati.

- Riprogrammazione e sostituzione di un incontro non ancora avviato: archiviano il precedente abbinamento e consensi, liberano le copie, riaprono lo slot per nuova proposta e nuovi consensi; non introducono un calendario in questo step.
- Esclusione o punteggio amministrativo: non simulano battaglie, non attribuiscono XP/influenza, non modificano le copie. Nei casi già avviati ma senza esito ufficiale, preservano le dichiarazioni offline; online sigillano la stanza mediante CAS prima della scrittura campagna. Una stanza con doppia conferma non può essere scartata. Un conflitto fra i due CAS può lasciare la stanza sigillata: ricaricare e ripetere l'operazione autorizzata; il sigillo è durevole e la risoluzione non viene duplicata.
- Spareggio: nuovo slot ufficiale, stessi vincoli e stesso motore; cap configurato e fallback. Le coppie archiviate per esclusione rimangono conservativamente conteggiate nel controllo pianificazione N4A; non si superano i limiti impostati. Se una coppia non è disponibile, l'amministratore può escludere lo spareggio e applicare il fallback. Da rivalutare prima della release definitiva.
- Nodo concluso: esito e aggregazione derivati, non avanzamento effettivo dell'albero (step successivo). Il dopobattaglia ufficiale resta indipendente.
- UI: riepilogo punti e stati, azioni solo admin con conferma esplicita, audit motivazioni e storico riprogrammazioni, punti amministrativi consultabili; nessun ramo futuro rivelato ai giocatori con visibilità progressiva.
- Nessuna modifica delle regole Firebase, nessuna distribuzione in produzione; schema 4 richiede il gate anche in lettura. Non disabilitare il gate dopo scritture schema 4 senza strategia compatibile.

Verifiche locali: 149/149 test narrativi mirati. Nuovo test interfaccia smartphone con handler reale e CAS sintetico, da eseguire in CI (Chromium locale non installato correttamente). Suite completa e pubblicazione isolate ancora da verificare. 

Link di collaudo da utilizzare dopo pubblicazione: https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/?narrative-preparation=1
