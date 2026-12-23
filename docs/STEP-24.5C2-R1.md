# Step 24.5C2-R1 — Correzioni prima del collaudo
Segnalazioni: profilo Isengard Orc Warrior With Shield non riconosciuto, risorsa campaign-friendly.js non disponibile, impossibilità di concludere con dopobattaglie pendenti.

- Il motore attende il catalogo completo di company-init prima di convalidare l'esatto modello; non sostituisce modelli reali e non modifica il roster d'origine.
- Il loader prova prima la risorsa locale/PWA, poi un solo recupero online della stessa risorsa senza cache; rifiuta risposte vuote/HTML al posto di script e CSS.
- Gestisci campagna: gli admin possono concludere normalmente se non vi sono prenotazioni impegnate, oppure forzare la chiusura con motivazione e conferma esplicita. Identità e timestamp server registrati nel metadato immutabile. La conclusione rende la campagna non giocabile; i lock restano come traccia storica, non si inventano risultati e non si applicano progressioni pendenti. Archiviazione disponibile dopo conclusione. Eliminazione definitiva rinviata alla specifica funzione del fondatore con esportazione.
- Nessun cambiamento produttivo o APK. Regole remote soltanto previa autorizzazione e CI verde.

## Collaudo aggiuntivo
1. Avviare un incontro con il profilo esatto Isengard Orc Warrior With Shield; controllare statistiche/equipaggiamento.
2. Avviare più volte amichevole e ufficiale anche dopo ricarica; nessun errore risorsa.
3. In una campagna di prova con un incontro ancora impegnato accedere a Gestisci campagna; forzare chiusura indicando motivazione e confermando.
4. Verificare che un non-admin non possa chiudere; rifiuto della chiusura senza motivo.
5. Verificare storico esistente, armate invariate e blocco della ripresa del match; archiviare la campagna.
6. Concludere normalmente una campagna senza lock; poi ripetere i nove controlli C2.
