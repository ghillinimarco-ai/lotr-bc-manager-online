# Step 24.9M — Scenario personalizzato condiviso concordato e snapshot immutabile

Prerequisito: Step 24.9L approvato (7/7 manuali, candidata rev. 40).
C05/D10: le proposte ufficiali di una campagna libera attiva possono selezionare una definizione personalizzata già pubblicata nella stessa libreria. La selezione manuale, sorteggio e gruppi di standard restano invariati.

- La lista esclude definizioni non valide, bozze locali e proposte non approvate. Anteprima della definizione con criteri, ruoli, punteggi massimi, fine partita, influenza e testo letterale.
- La proposta conserva il riferimento immutabile alla pubblicazione (slot) e la copia canonica JSON del payload, non solo il nome. Regole server confrontano i valori con la libreria all'invio, impediscono campi misti standard/custom, alterazioni o omissioni all'accettazione. Il client valida schema, dimensione e canonicalità; RTDB verifica uguaglianza della stringa, non interpreta JSON.
- Prenotazione copia esattamente i due campi della proposta, protocollo custom rulesVersion 2; legacy/standard restano alla versione 1. Lock atomici invariati; annullamento consensuale mantiene lo snapshot nello storico. Entrambi vedono la definizione fissata nella prenotazione; una nuova pubblicazione non la modifica.
- Il motore custom online (24.9N) e quello offline programmato (24.9O) non sono ancora operativi. Nessuna stanza standard né dichiarazione offline possono essere create per una prenotazione custom, anche da client obsoleto o chiamata diretta. Non si assegnano punteggi né si aggiornano compagnie. Le prenotazioni custom di test vanno annullate consensualmente al termine del collaudo.
- L'assegnazione amministrativa, gruppi/sorteggio comprendenti custom ed eventi narrativi restano successivi. Nessun APK, modifica di produzione o cambio accesso test.

## Checklist manuale (dopo deploy autorizzato)
1. In una campagna libera attiva con due compagnie approvate e una pubblicazione custom valida, apri Proponi incontro. Verifica standard, sorteggio e gruppo personalizzato standard invariati; verifica che appaiano soltanto gli scenari custom pubblicati (non locali o in attesa di approvazione).
2. Seleziona un custom che abbia criteri per ruoli e influenza. Apri Definizione scenario: verifica testo, fine partita, criteri, massimi e ricompense; il gruppo di sorteggio standard non deve apparire.
3. Invia la proposta: entrambi gli account vedono lo stesso scenario e definizione; il destinatario può rifiutare, il mittente annullare una proposta in attesa.
4. Invia una nuova proposta custom con data futura; accettala da destinatario e prepara la battaglia. Entrambi vedono Definizione conservata nella prenotazione e compagnie impegnate, con stesso contenuto.
5. Pubblica una versione distinta dalla libreria (anche con nome uguale ma definizione diversa). Rientra negli incontri da entrambi gli account: lo snapshot precedente rimane identico.
6. Verifica l'avviso non giocabile: nessun pulsante per aprire stanza o preparare offline; nessuna modifica a compagnie, storico risultati e classifica.
7. Richiedi annullamento e confermalo dall'altro account: entrambe le compagnie libere, snapshot disponibile nell'incontro annullato.
8. Proponi e prenota un incontro standard: verifica che il percorso di avvio standard rimanga disponibile (annulla consensualmente se non desideri giocarlo). Controlla leggibilità su smartphone e tablet.

Gate: nessun sviluppo 24.9N prima dell'approvazione manuale del 24.9M.
