# Step 24.12C — Gestione della compagnia iscritta
29 dicembre 2026. B definitivamente approvato (4/4 B4, candidata 55). Main invariato. C diviso in C1 e C2 per risolvere la sicurezza della gestione ordinaria senza ampliare inutilmente le regole Firebase.

## Analisi tecnica
- www/js/cards.js: heroCard e troopCard (schede originali), con rosterFieldLocked, xpBar, slots e statistiche originali. render.js usa le stesse schede, summary e BCHistory. company-init e roster-extensions aggiungono regole, limiti, calcolo e acquisti.
- www/js/campaign-friendly.js / campaign-friendly-mount.js: copia isolata in iframe sandbox allow-scripts (origine null, CSP connect-src none), runtime memoria, codice originale trasferito, nessun accesso a DB personale. Riutilizzabile per consultazione propria copia; non usare un'amichevole come scrittura ufficiale.
- src/campaign-cloud.mjs: la copia autorevole è un JSON stringa in campaignCloudV1/{id}/rosters/{uid}; proiezione companies e middle, revisione, storico. Le sole scritture approvate sono iscrizione/ripresentazione, dopobattaglia con ricevuta e rettifica o sostituzione con approvazione distinta. Le regole RTDB non possono analizzare il JSON per distinguere equipaggiamento da XP, risorse o storico. Il margine delle regole isolate è 1815 byte; non aprire una scrittura generica alla copia autorevole.
- C2 dovrà definire una strategia di convalida effettiva delle modifiche ordinarie consentite (modelli/slot, costi, risorse, vincoli e proiezioni), revisione/lock/permessi atomici e audit, senza usare l'approvazione amministrativa come bypass. Eventuali nuovi servizi o ristrutturazione sono da valutare senza costi e con previa decisione; se necessario separare il dominio dati in campi verificabili o predisporre un validatore autorevole. Non è ancora realizzato il salvataggio ordinario.
 
## C1 — schede originali in consultazione
- Da La mia compagnia, Apri schede complete carica una copia coerente con revisione e copia di storico, aggiornata al momento dell'apertura. Usa le schede originali dell'app (Eroi, Truppe, Panoramica e Storico), calcoli e regole esistenti, anziché una replica semplificata. Il riepilogo della campagna resta disponibile come prima.
- Il sandbox riutilizza le risorse e i renderer originali, ma senza canale di salvataggio e senza chiamate Firebase. Nessun campo modificabile: controlli di modifica in sola lettura/disabilitati e intercettazione delle interazioni mutanti; apribili i dettagli. Non trasferire note private o fotografie personali, come nelle copie già approvate. Nessun profilo demo convertito silenziosamente in consultazione.
- L'iframe resta nella sezione Campagne con la stessa navigazione persistente; ritorno alla compagnia o cambio sezione distruggono il contesto, la revoca dell'accesso segue il meccanismo esistente. Nessuna modifica a Firebase, al repository cloud o all'APK.
- Test grafico su due client: apertura schede, conteggi, statistiche, origine null, campi bloccati, dettagli, panoramica, storico, ritorno e immutabilità copia canonica; regressione completa data la condivisione del bootstrap del motore.

### Checklist C1
1. [ ] Aprire La mia compagnia e Schede complete: eroi e truppe con grafica/schede originali, statistiche, XP e equipaggiamento.
2. [ ] Espandere dettagli wargear/abilità/ferite, passare da Eroi a Truppe, Panoramica e Storico; leggere i dati senza alterare campi protetti.
3. [ ] Rientrare nella stessa campagna e riaprire le schede; verificare copia corretta anche dopo dopobattaglia; nessun cambiamento alla compagnia personale.
4. [ ] Verificare smartphone e tablet, ritorno alle campagne e alle armate; nessuna modifica al risultato e al rating del secondo account.
5. [ ] Verificare una amichevole o battaglia ufficiale già preparata e il normale rientro (stesso motore, nessun nuovo permesso). 
Attendere approvazione manuale C1 prima di C2. C non concluso: la gestione ordinaria modificabile e il salvataggio condiviso saranno trattati separatamente.

## Esito C1 — candidata 56 (29 dicembre 2026)
- Commit applicativo `34df1f1c34fb2bef4cec9b0868e164661803cdb3`; [workflow #128](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52480817289) full superato: 1731/1731 (11 + 339 + 95 + 34 + 273 + 134 + 32 + 685 + 128), 74/74 validazioni, CAMPAIGN ORIGINAL CARDS INSPECTION PASSED per ciascuno dei due client, integrazione grafica completa superata, zero vulnerabilità npm.
- Artefatto ZIP 18128101031 verificato: integrità, fonti JS/CSS esatte, asset invariati rispetto alla candidata 55, SW con commit e configurazione Firebase isolata. [PWA isolata revisione 56](https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/) pubblicata con esito riuscito. Nessuna modifica alle regole Firebase, alla PWA ufficiale o all'APK.
- C1 in attesa dei 5 test manuali; C2 non avviato. Il salvataggio ordinario condiviso resta volutamente non implementato: soluzione preferibile senza servizio a pagamento da verificare mediante modello strutturato/operazioni consentite, evitando di concedere sovrascrittura libera del JSON. Non garantire ancora la fattibilità/margine delle regole. Qualora non fosse possibile, sottoporre le alternative all'utente prima di cambiare il modello di sicurezza o attivare servizi.

## Approvazione C1 — 29 dicembre 2026
Marco conferma 5/5 controlli manuali C1 superati e autorizza C2. Candidata 56 approvata; nessun ulteriore collaudo manuale dedicato C1. C2 resta dedicato alla gestione ordinaria e al salvataggio condiviso sicuri.
