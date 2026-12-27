# Step 24.9C — Modelli completi e PDF del regolamento

Prerequisito: Step 24.9B approvato (10/10 manuali, candidata rev. 30).
Questo sottopasso chiude il lavoro su modelli e PDF del regolamento attualmente implementato; libreria scenari, proposte, selezione, anti-ripetizione, integrazione scenari online ed eventi narrativi separati restano nei successivi sottopassi del 24.9.

- L'archivio locale per account resta compatibile con i modelli classifica v1 del 24.9A. Il nuovo formato distinto `bc-campaign-regulation-preset`, versione 1, contiene nome, impostazioni classifica e testo narrativo canonico, anche vuoto. I modelli classifica mantengono il comportamento originario: non modificano mai il testo.
- Salva modello completo (con testo) acquisisce entrambi i campi della bozza; caricamento deseleziona conferma, nessuna pubblicazione automatica. L'archivio mantiene limite complessivo 40 e nomi univoci; import completo 32 KB (classifica 16 KB), campo narrativo 4000 caratteri. File con campi estranei, contenuti non canonici, versione sconosciuta o dati non validi respinti. Solo testo letterale, nessun codice eseguito. Non contiene ID campagna/account né credenziali; il testo libero può contenere informazioni inserite dall'utente, non inserire dati personali.
- Ogni versione pubblicata (corrente o storica) dispone di Esporta PDF regolamento Vn. Autorizzazione online verificata nuovamente mediante SDK e membri attivi; la bozza non viene mai esportata. PDF include nome campagna, versione, stato, autore visibile, data di pubblicazione, testo, impostazioni automatiche e criteri. Riusa generatore PDF vettoriale 24.8D e flusso di salvataggio PWA/Android; caratteri fuori WinAnsi rappresentati con codice Unicode, come PDF esistenti. Nessuna riscrittura di risultati o prenotazioni.
- Non è richiesto modificare né pubblicare regole Firebase. Nessun APK o produzione. UI e modulo classifica condivisi sono classificati full dalla CI prudenziale (non ridurre la copertura).
- Nuovi test unitari: 5 modelli completi, 2 report/PDF; browser esteso a salvataggio/caricamento/esportazione completa, PDF della versione corrente, storico e secondo account. Locale: 76/76 test classifica/modelli. CI da verificare prima di pubblicare.

## Collaudo manuale candidato
1. Da admin, apri Regolamento campagna: vecchi modelli disponibili con etichetta Classifica, nuova azione Salva modello completo (con testo).
2. Imposta punti e testo su più righe; salva modello completo senza pubblicare. Versione corrente immutata.
3. Cambia valori e testo, spunta conferma, carica modello completo: entrambi ripristinati e conferma annullata. Un vecchio modello non cambia il testo.
4. Esporta JSON completo, importa con altro nome su account/dispositivo amministratore. Verifica testo, impostazioni, nessuna nuova versione automatica.
5. Prova modello completo con testo vuoto, duplicato, testo eccessivo, campi/versioni non validi: archivio preservato, nessuna esecuzione. Elimina solo un modello con conferma.
6. Da admin modifica bozza senza pubblicare; esporta PDF della versione corrente. Deve riportare versione pubblicata, non la bozza, e punti/regole corrette.
7. Pubblica una nuova versione; esporta PDF precedente e corrente e confrontali. Le prenotazioni precedenti restano identiche.
8. Secondo account non admin: nessun comando modelli, può esportare PDF delle versioni consultabili. Anche campagna archiviata resta consultabile/esportabile.
9. Controlla PDF con testo lungo, accenti, più pagine e leggibilità; verifica layout su smartphone e tablet. Nessun APK per questo sottopasso.

Gate: non iniziare il successivo sottopasso prima dell'approvazione manuale del 24.9C.
