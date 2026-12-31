# Step 24.12N4C1 — Contratto interno battaglie narrative

31 dicembre 2026. Primo sottopasso tecnico di N4C, successivo all'approvazione R2. Non esposto alla PWA né al Worker.

## Perimetro e motivazione

Il motore ufficiale attuale usa campaignCloudV1, campaignFriendlyRoomsV1 e campaignResultLedgerV1: i suoi controlli assumono campagne Libere o A turni. La narrativa usa un archivio privato a singola chiave, schema 2, con ETag/CAS. Simulare una campagna ordinaria o scrivere direttamente nelle sue stanze aggirerebbe i confini approvati. Nessuna estensione delle regole Firebase (262138 byte esistenti) in questo sottopasso.

- `src/campaign-story-battle.mjs`: associazione immutabile a campagna, nodo, versione del progetto, numero, prenotazione, modalità, ID battaglia, partecipanti, copie e scenario effettivo. Solo i due giocatori con prenotazione confermata; richieste di annullamento già presenti escludono l'avvio.
- Verifica della copia per digest e riferimento esatto, non armata personale. Host/guest associati a Bene/Male in entrambe le direzioni, senza invertire le parti. Scenario personalizzato sottoposto anche ai limiti distinti attaccante/difensore.
- Proiezione online da prova normalizzata della stanza definitiva con entrambe le finiture; offline da due dichiarazioni indipendenti e speculari, vincolate a scenario, UID, revisione e copia. Risultato nel formato già accettato da aggregateFixtureResults; retry identico idempotente, conflitto rifiutato.
- Verifica di una ricevuta individuale rispetto all'esito e alla candidata immutabile successiva; rifiuto di revisioni, punteggi, identità, digest discordanti e progressioni pendenti. Non si modificano i lock attuali.

## Confine di fiducia e limiti deliberati

È un modulo interno non importato da endpoint o client. Gli argomenti prova sono proiezioni normalizzate che dovranno provenire esclusivamente da un adapter privilegiato: i booleani di conferma non sono prove crittografiche, i dati client non sono autorevoli. Il modulo non autentica stanze, non genera ID, non persiste il risultato, non crea copie, non sblocca compagnie, non applica avanzamenti e non conserva ancora lo storico dei risultati. Le verifiche ricevuta presuppongono una transizione persistita dal futuro adapter; lo storico, la transizione del roster e il lock dovranno essere collegati atomicamente e verificati. La presenza di attività transitorie (es. reclutamento) va rifiutata sul post originale prima della normalizzazione che le elimina. L'attuale schema 2 rimane immutato; il futuro schema deve conservare i riferimenti congelati allo slot anche dopo l'avanzamento delle copie.

## Collaudo

11/11 nuovi test in `scripts/test-campaign-story-battle.cjs`. 86/86 test mirati complessivi, inclusi fixtures, reservations, active-membership e membership-api. Syntax check OK. I file mancanti del checkout parziale sono stati recuperati e verificati con gli hash GitHub prima di rieseguire la suite estesa. Nessun test grafico applicabile: rev76 resta quella pubblicata.

## Sequenza tecnica successiva (dopo approvazione)

1. N4C2: persistenza privilegiata e protocollo di battaglia, stato, controllo CAS e idempotenza, autorizzazioni e chiusure account verificate, risultato congelato, storico e dopobattaglia indipendenti. Nessuna doppia scrittura non atomica che possa sbloccare prematuramente.
2. N4C3: collegamento con il motore esistente, online e offline, interfaccia e ripresa. Collaudi con emulatore, due client e smartphone; candidata isolata solo dopo evidenza positiva. Valutare budget Worker Free, senza servizi a pagamento né modifiche produzione.
3. N4D resta separato: spareggi, incontri non disputati, eccezioni amministrative. Progressione condivisa/rami/finali restano negli step successivi.

Nessuna nuova pubblicazione di PWA, Firebase o Worker. Nessuna modifica a main, release, APK o firme.

## Esito workflow generale

Commit applicativo `6a24857c9f8c7abf199b0c46d2f6f2e5c687b12f`. Workflow [#188](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52965496679) concluso con successo, perimetro completo. 607/607 test del dominio campagne, 80/80 validazioni del codice, 63/63 verifiche API narrative su emulatore, collaudi grafici a due client e narrativa mobile superati; audit npm zero vulnerabilità. Lo step di deploy è stato saltato. Main verificato invariato a `916b8880dfcd4d6c040ca89614429f9ba4b3aee5`. In attesa dell’approvazione tecnica N4C1 prima di N4C2.

## Approvazione

31 dicembre 2026: il collaudatore ha autorizzato il proseguimento a N4C2 dopo l'esito tecnico positivo di N4C1. Nessuna nuova candidata PWA necessaria.
