# Step 24.9B — Regolamento campagna, regole narrative e istantanee

Prerequisito: Step 24.9A approvato da Marco (9/9 manuali, candidata rev. 29). Il nuovo sottopasso amplia il registro immutabile esistente di classifica in un regolamento di campagna unico, mantenendo i campi automatici già supportati. Non introduce un motore di script o automatismi non approvati.

- Gestisci campagna > Regolamento campagna: amministratori di campagne in preparazione/attive possono pubblicare una nuova versione con regole narrative (testo multiriga, massimo 4000 caratteri) e impostazioni automatiche classifica. Ogni pubblicazione è esplicita, atomica, con numero di versione e storico; solo testo, mai HTML/script. Un testo vuoto esplicito crea una nuova versione senza narrative, preservando la precedente. Se l'SDK riceve impostazioni senza testo mantiene quello pubblicato.
- Giocatori e osservatori attivi leggono il medesimo regolamento; estranei, membri non attivi e non amministratori non possono scrivere. Campagne sospese/chiuse/archiviate in sola lettura. Regole server additive: campo facoltativo per versioni legacy; dopo introduzione esplicita non è possibile ometterlo in una nuova scrittura diretta per cancellarlo silenziosamente. Le candidate obsolete possono dover aggiornare prima di pubblicare nuove versioni.
- La prenotazione già esistente usa l'ID immutabile della versione, compreso il testo. UI Battaglie mostra la versione e le regole narrative della prenotazione; solo nuove prenotazioni usano la nuova versione. Le versioni storiche rimangono inalterate, ledger/punteggi/lock non sono riscritti. Nuova preparazione ufficiale offline scarica la versione riferita e mostra una copia locale non autoritativa (anche senza rete); pacchetti legacy senza istantanea restano leggibili e non vengono sovrascritti o ricostruiti retroattivamente. Nessuna modifica alla convalida del risultato o alla progressione.
- I modelli JSON classifica del 24.9A continuano a cambiare esclusivamente le opzioni classifica del modulo, mai il testo narrativo. Modelli generali, scenari online/proposte/sorteggio, PDF del regolamento ed eventi narrativi separati restano da realizzare nei prossimi sottopassi. Non confondere resoconti già approvati e regole narrative del regolamento.
- Le versioni già registrate alimentano cronache, audit e notifiche esistenti. Il nome utente "Regolamento campagna" sostituisce "Regolamento classifica" nel percorso di gestione.
- Regole cloud/remote rigenerate solo nel ramo di sviluppo. Limiti byte verificati localmente: cloud 257298, combined 245942, remote 257577 (<262144). Nessuna pubblicazione regole o PWA ufficiale. Workflow full obbligatorio per modifica critica a regole, cloud e offline; pubblicazione della candidata isolata **solo dopo workflow verde e autorizzazione esplicita alle regole test**. Nessun APK.
- Nuovi controlli: 6 unitari (normalizzazione/istantanea/legacy offline), 11 integrazione cloud, 3 accessi remoti, ampliamento test browser. Test locali dominio classifica/offline 69/69. Test CI e deploy da registrare in issue #48.

## Collaudo manuale candidato (10 controlli, dopo autorizzazione e pubblicazione)
1. Accedi da amministratore: Gestisci campagna > Regolamento campagna. Controlla impostazioni classifica già esistenti e campo Regole narrative.
2. Scrivi testo multiriga con caratteri accentati e simboli, pubblica dopo conferma: versione numerata, valori e testo consultabili.
3. Secondo account giocatore/observer legge la stessa versione, senza controlli di modifica; estranei non accedono.
4. Aggiorna il testo, ripubblica: versione precedente consultabile, testo e punti storici inalterati. Controlla notifiche e audit della pubblicazione.
5. Prepara un incontro ufficiale prima della nuova pubblicazione; apri Battaglie e consulta le regole della prenotazione ancora riferite alla vecchia versione. Nuovo incontro dopo la pubblicazione usa nuova versione.
6. Incontro programmato, Prepara per offline; scollega Internet, Consulta copia: versione e testo originali leggibili senza rete. Nessuna modifica del risultato/armata e pacchetto legacy ancora leggibile.
7. Importa/carica un modello classifica del 24.9A: modifica solo i campi classifica e deseleziona conferma; testo narrativo invariato.
8. Prova testo lungo e testo contenente markup/intestazioni: testo letterale, nessuna esecuzione; limite 4000 caratteri e messaggi coerenti. Prova a pubblicare un testo vuoto esplicito, conservando il precedente nello storico.
9. Campagna sospesa, conclusa o archiviata: regolamento solo consultabile. Verifica anche una campagna creata prima di questo sottopasso, senza regole narrative.
10. Su smartphone e tablet verifica leggibilità del testo, dettagli espandibili delle versioni e ritorno alla gestione/battaglie. Regole scritte non eseguono automaticamente alcuna modifica al motore.

Non avviare Step 24.9C senza approvazione manuale del 24.9B.
