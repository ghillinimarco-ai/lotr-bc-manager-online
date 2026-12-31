# Step 24.12N5C4 — collegamento API al percorso condiviso
Stato: codice di sviluppo, gate disattivato, nessuna distribuzione.
- `STORY_PROGRESSION_ENABLED` è subordinato ai gate precedenti. Il percorso usa lo stesso CAS della campagna e archivia il capitolo chiuso prima di pubblicare atomicamente il successivo.
- I parametri nodo delle azioni battaglia sono solo indicazioni di routing: appartenenza, percorso raggiunto, identità, prenotazione e ricevuta sono verificati. La stanza online conclusa resta recuperabile dopo la transizione.
- I dopobattaglia storici non modificano il risultato ufficiale e mantengono il lock finché la ricevuta non viene pubblicata; la revisione restituita dopo l'ultimo risultato offline è quella del parent effettivo.
- Compatibilità legacy: lettura dei dati N4D e recupero esplicito di un nodo già concluso; nessun replay scrive una seconda transizione.
- Test HTTP offline e online a due giocatori (motore online reale), accesso storico e finale amministrativo del nodo. Suite narrativa mirata locale: 162/162.
- Restano da completare UI, versionamento futuro, conclusione amministrativa della campagna al finale, verifiche e distribuzione isolata. Non abilitare il gate prima di queste attività.
- Nessuna modifica alle regole Firebase, a main o alla produzione.
