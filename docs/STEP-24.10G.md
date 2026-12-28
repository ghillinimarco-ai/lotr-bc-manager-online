# Step 24.10G — Collaudo generale turni e calendario
28 dicembre 2026. F approvato 10/10. Ultimo sottopasso 24.10, come previsto in STEP-24.10A.md. Verifica delle specifiche A05–A08, F01 e roadmap 24.10; il perimetro effettivo è documentato nei sottopassi A–F.

## Gate automatico
Suite completa obbligatoria sul ramo feature/campaign-step24: validazione codice, regressione gioco/offline, online, backup, dominio campagne, sicurezza, integrazione SDK su emulatore, allowlist remota su emulatore, browser a due client e audit npm. Estensioni G: due turni casuali consecutivi con riposi e archivio; proposte libere scadute e nuovi slot; ripristino date senza riattivare inviti superati; immodificabilità dei risultati precedenti dopo un secondo turno e archiviazione; notifiche per account, audit storico e isolamento dei non membri; decisioni e chiusure sotto allowlist remota.
Nessuna nuova funzionalità, modifica applicativa, regola Firebase o build APK prevista. Se tutti i controlli superano il gate, mantenere la candidata F revisione 47, senza ripubblicare contenuti identici dell'app. Produzione e main invariati. Eventuali difetti richiedono correzione e nuovo gate prima dell'approvazione.

## Checklist finale manuale (candidata F invariata)
1. Crea o riapri una campagna a turni: controlla eleggibilità, limite incontri, apertura manuale e configurazione congelata del turno corrente.
2. Con due account crea un abbinamento libero, accettalo; verifica data e posti, rifiuto o scadenza delle proposte non accettate e nessuna duplicazione.
3. In un turno manuale o casuale verifica abbinamenti e riposi, limiti, visibilità fra account e assenza di punti per il riposo.
4. Completa un ufficiale dal calendario (offline o online) con doppia conferma e dopobattaglia indipendente: verifica risultato, classifica e blocco durante la prenotazione.
5. Proroga un incontro non prenotato, verifica che l'invito precedente sia superato, registra un non disputato e chiudi motivando; verifica che non alteri il risultato precedente.
6. Apri un nuovo turno con configurazione diversa: storico precedente immutato, posti nuovi e audit/notifiche con lettura separata per account.
7. Chiudi l'ultimo turno e archivia la campagna di prova: classifica, calendario, diario/audit e PDF consultabili; storico in sola lettura.
8. Controlla una campagna libera e una compagnia personale offline/amichevole: nessun vincolo turni o modifica involontaria ai dati personali.
Dopo approvazione manuale del G, chiusura definitiva 24.10 e passaggio 24.11. Non iniziare lo step successivo senza approvazione.
