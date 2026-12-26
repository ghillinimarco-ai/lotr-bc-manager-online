# Step 24.9A — Modelli locali di regolamento classifica

Precedente: 24.8 approvato. Ottimizzazione CI verificata dal workflow #86 concluso con successo. Questo sottopasso riutilizza la versione classifica già esistente (Step 24.7) senza nuovi percorsi Firebase.

- Gestisci campagna > Regolamento classifica: amministratori di campagne in preparazione/attive possono salvare i valori del modulo come modello locale, scegliere e caricare un modello, importare/esportare un singolo JSON, eliminare con conferma.
- Un modello è un insieme di impostazioni della classifica, non un regolamento generale completo; narrativa, scenari, sorteggio e PDF regolamento sono sottopassi distinti. Nessun campo non supportato promesso come automatismo.
- Schema JSON v1, massimo 16 KB, nome massimo 80 caratteri, massimo 40 modelli per account e dispositivo; duplicati rifiutati senza sostituzione. Tutti i campi sono tassativi e convalidati dal motore di classifica esistente; metadati privati/ID, campi sconosciuti, versioni future e dati non canonici respinti. Nessuna esecuzione di testo o codice.
- Archivio locale per UID, senza backup/sincronizzazione cloud: esportare il file per trasferirlo. Nessun ID campagna, giocatore o credenziale nel JSON. Importa solo nell'archivio. Caricare un modello cambia esclusivamente i campi bozza; deseleziona conferma. Solo la pubblicazione esplicita esistente crea una nuova versione. Nessuna riscrittura di risultati, prenotazioni o versioni precedenti.
- Nessuna modifica o pubblicazione regole Firebase, APK, main o PWA ufficiale. Il nuovo modulo è incluso in HTML, service worker e harness; la sua futura modifica usa almeno profilo UI, non solo dominio. Il primo commit integrato deve fare full perché tocca risorse condivise/CI.
- Test locali: 14/14 nuovi + 51/51 regressione classifica/cronache + 11/11 CI (76/76). Sintassi JS e Python verificata. CI e pubblicazione candidata da verificare prima del collaudo manuale.

## Collaudo manuale candidato
1. Da amministratore, apri Gestisci campagna > Regolamento classifica; controlla la nuova sezione Modelli locali.
2. Cambia valori validi del modulo, dai un nome e salva un modello senza pubblicare. La versione corrente resta invariata.
3. Modifica i campi e spunta conferma; carica il modello. Valori ripristinati e conferma deselezionata; nessuna nuova versione.
4. Aggiorna la schermata/riapri la campagna: modello ancora disponibile; riutilizzalo in una seconda campagna amministrata dallo stesso account.
5. Esporta JSON e importalo su un altro dispositivo/account di test amministratore; controlla valori e nessun dato riservato. L'importazione non pubblica.
6. Importa file malformato, troppo grande, con versione futura o campi estranei e tenta nome duplicato: errore, archivio originario intatto.
7. Elimina con conferma un modello locale; nessuna modifica a campagne o versioni. Annulla una cancellazione.
8. Come giocatore/observer non amministratore o in campagna archiviata, verifica lettura regolamento senza controlli di modifica/preset; account diverso non vede l'archivio dell'altro.
9. Pubblica esplicitamente un modello caricato dopo aver verificato i valori; nuova versione, storico e precedenti risultati/prenotazioni invariati. Verifica leggibilità smartphone/tablet.

Gate: dopo approvazione, proseguire con le componenti di regolamento generale, testi narrativi e scenari secondo roadmap. Nessuna nuova regola Firebase senza emulatore verde e autorizzazione esplicita.
