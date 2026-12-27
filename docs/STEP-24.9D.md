# Step 24.9D — Libreria condivisa degli scenari personalizzati

Prerequisito: Step 24.9C approvato (9/9 manuali, candidata rev. 31).
Sottopasso dedicato alla condivisione delle definizioni originali, non al motore di battaglia. Proposte dei partecipanti, approvazione, selezione/assegnazione/sorteggio, non ripetizione e integrazione degli scenari personalizzati negli incontri restano da realizzare nei successivi sottopassi. Non si aggiungono scenari standard o testi di regolamenti esterni.

- Gestisci campagna > Libreria scenari. Amministratori attivi in preparazione o campagna attiva: copia da archivio personale locale oppure importazione del singolo JSON prodotto dall'editor scenari; nessuna modifica dell'archivio personale. Anteprima con nome, descrizione, fine partita, ruoli, criteri, massimi PV, regole e influenza. Pubblicazione dopo conferma esplicita, connessione necessaria. Tutti i membri attivi (anche osservatori) possono consultare; in stato sospeso/concluso/archiviato non si pubblica.
- Nuovo percorso RTDB indipendente campaignScenarioCatalogueV1: massimo 40 pubblicazioni immutabili (slot s1...s40 per evitare conversione in array RTDB), autore e data server; copia distinta per aggiornamenti, niente modifica/eliminazione. Duplicato canonico esatto rifiutato dal client. Collisioni tra due admin simultanei rifiutate dal server: aggiornare e riprovare.
- Limiti prudenziali: 32 KiB di JSON UTF-8 canonico e file, massimo 999 PV per ruolo (protocollo online esistente). Validazione stretta dei campi, formato/versione, limiti strutturali del modello originale e caratteri di controllo; nessuna esecuzione dei testi. I dati non validi non entrano nella UI/motore; lo slot resta occupato e appare come definizione non valida. Le regole RTDB impongono accesso, stato, immutabilità, metadati e lunghezza del payload stringa (non possono analizzare JSON o imporre unicità del contenuto). SDK valida canonico e dimensione in byte anche in lettura. Non si altera il protocollo delle battaglie.
- Modifiche additive alle regole test cloud, combinate e remote isolate; regole di produzione invariate. Regole remote 259291 byte (limite 262144). 7 test unitari dedicati, estensione verifiche emulatori e browser a due account. CI generale obbligatoria per dipendenza comune e sicurezza. Gate: CI/emulatori verdi e autorizzazione esplicita prima di pubblicare le regole del solo progetto isolato, poi PWA candidata. Nessun APK.

## Collaudo manuale candidato
1. Da admin, apri Gestisci campagna > Libreria scenari; verifica il contatore e l'archivio vuoto per una campagna nuova.
2. Crea uno scenario originale nell'editor personale; esportane il singolo JSON. Importa il file nella campagna e verifica l'anteprima (ruoli, massimi PV, criteri, fine, regole e influenza). Nessuna pubblicazione prima della conferma.
3. Prova a pubblicare senza spunta, poi conferma: compare una sola copia, autore/data, e la definizione si apre. Dopo Aggiorna libreria scenari resta presente.
4. Copia un secondo scenario dall'archivio personale, con almeno un criterio per ruolo. Modifica lo scenario personale dopo la pubblicazione: la copia condivisa resta invariata.
5. Da secondo account partecipante e, se possibile, osservatore, apri la libreria: stesse definizioni, nessun editor o comando di pubblicazione.
6. Importa JSON non valido o formato/versione incompatibile, file oltre 32 KiB o scenario oltre 999 PV per ruolo: nessuna nuova pubblicazione; markup nel testo mostrato letteralmente.
7. Prova a ripubblicare la definizione identica, poi una copia distinta con titolo o criterio modificato: duplicato rifiutato, nuova copia distinta conservata, nessun comando per sovrascrivere/eliminare le precedenti.
8. Sospendi o consulta una campagna conclusa/archiviata: le copie restano consultabili e la pubblicazione non è disponibile.
9. Controlla leggibilità smartphone/tablet e una battaglia standard con percorso esistente; gli scenari della libreria non sono ancora selezionabili negli incontri online. Nessuna alterazione del regolamento, classifica o dati personali.

Non iniziare il successivo sottopasso prima dell'approvazione manuale del 24.9D.
