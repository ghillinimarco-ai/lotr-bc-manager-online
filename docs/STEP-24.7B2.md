# Step 24.7B2 — Classifica condivisa e risultato definitivo
24 dicembre 2026: 24.7B1 approvato (8/8). Ramo feature/campaign-step24; candidata solo ambiente isolato.

- Ledger immutabile `campaignResultLedgerV1/cid/from/to/reservationId`: unico per prenotazione, solo punteggi ufficiali confermati e versione congelata, fonte online/offline, ID partita e timestamp server. Nessun dato di armata privata nel ledger.
- Il secondo consenso online (conferme clock/score) o offline (dichiarazioni speculari con scenario identico) scrive atomicamente il risultato e il ledger. Regole Firebase verificano il futuro stato completo e respingono il secondo consenso senza ledger se la prenotazione ha una versione. Se due conferme concorrono, rilettura e retry controllato; mai un secondo movimento.
- Nessun punto da amichevoli, proposte, dichiarazioni discordanti o prenotazioni annullate. Il punteggio classifica è indipendente dai due dopobattaglia e dal rilascio delle compagnie. Versioni precedenti immutabili; il metodo di ordinamento corrente è applicato ai punti già determinati dalle versioni originali.
- Sezione superiore Classifica, condivisa da membri attivi, inclusi osservatori e organizzatori: posizione, punti, partite, V/P/S, differenza PV, fuori classifica, risultati definitivi e versione. I ritirati/espulsi non sono classificati, storico preservato.
- Le prenotazioni B1 con versione e risultato già definitivo possono essere verificate esplicitamente da un partecipante nella campagna attiva (Verifica punti classifica); la regola impedisce ogni invenzione di risultati. Le prenotazioni senza versione non vengono recuperate e le campagne concluse/archiviate restano in sola lettura. Non si inventano versioni, punti o storico pre-step.
- L'identità compagnia coincide attualmente con il posto giocatore (una compagnia approvata per partecipante); sostituzioni effettive e migrazione identità in 24.11, rettifiche e albo in 24.7C. Gli effetti di reset non si simulano con la revisione del roster. Nessun APK, nessun deploy produzione, nessun costo.
- Le regole di test sono vicine al limite 256 KiB; futuro sviluppo dovrà ridurre duplicazione o riprogettare lo schema senza indebolire le autorizzazioni. Deploy solo dopo CI/emulatore e nuova autorizzazione.

## Collaudo manuale (dopo pubblicazione)
1. Campagna attiva con V1 a cinque risultati, soglia 3, 0/1/2/3/7. Classifica inizialmente vuota, giocatori senza partite fuori classifica.
2. Online ufficiale: PV 7–3, un solo giocatore conferma, nessun punto; l'altro conferma e prima dei dopobattaglia entrambi vedono 7–0 punti campagna e una sola partita. 
3. Completare indipendentemente i dopobattaglia, rientrare da entrambi i dispositivi, aggiornare classifica, verificare nessuna duplicazione e sblocco indipendente.
4. Offline ufficiale programmata: dichiarazioni discordanti non assegnano punti; correggere e ottenere consenso speculare. Verificare punti e fonte offline prima dei dopobattaglia.
5. Nuova prenotazione sotto V1, pubblicare V2 con nuova tabella prima di confermare. Verificare V1 sul risultato già prenotato e V2 solo sul nuovo incontro; modificare ordinamento totale/media/migliori N, minimo e spareggi senza riscrivere gli esiti.
6. Amichevoli, prenotazione annullata e incontro senza versione: nessun punto attribuito. Osservatore può consultare e non modificare; giocatore ritirato/espulso fuori classifica, risultati storici preservati.
7. Chiusura forzata con incontro non confermato e uno già confermato: il secondo rimane classificato, il primo non genera punti. Archivio consultabile in sola lettura.
8. Se disponibile un incontro B1 già confermato con versione ma non iscritto nel ledger, usare Verifica punti classifica durante campagna attiva: idempotente, nessun recupero di incontri senza versione.
9. Regressione v25: armate personali, amichevoli, progressioni indipendenti, simulatori e regolamento versionato.
