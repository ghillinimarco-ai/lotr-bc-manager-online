# Step 24.8D — Esportazioni PDF campagne

- Precedente 24.8C approvato da Marco il 26 dicembre 2026: 9/9 controlli manuali sulla revisione 27.
- Obiettivo: documenti A4 consultabili e salvabili localmente, senza modifiche al database né dipendenze aggiuntive. PDF regolamento rinviato al 24.9 come roadmap.
- Classifica: medesimo motore di dominio, versione corrente e metodo, partecipanti classificati/fuori classifica, punti e criteri, statistiche e albo solo se abilitato. Esclude motivazioni amministrative, dati privati, identificativi interni, bozze, amichevoli. Non include nomi delle compagnie: evita qualsiasi lettura di roster.
- Cronache: PDF del Diario di gioco o Audit condiviso corrente, corrispondente a tutti gli eventi dei filtri applicati (non solo pagina visualizzata); intestazione con filtri, conteggio, stato, data esportazione. Testo dei resoconti e motivazioni condivise rimane testo letterale, mai HTML/script. L'audit non viene incluso nel diario.
- Accesso: richiesta esplicita, ricaricamento dei dati condivisi via metodi SDK esistenti, connessione stabilita e membership attiva verificata. In caso di errore/revoca si azzera la vista e si chiede Aggiorna; nessuna esportazione dalla cache offline o scrittura cloud. I file già scaricati non sono revocabili a distanza. Non è uno snapshot transazionale multi-nodo.
- PDF vettoriale autonomo, numeri di pagina, righe spezzate, testo selezionabile, nessuna richiesta di font esterni. Accenti supportati da WinAnsi; caratteri fuori repertorio riportati come codice [U+...] per evitare perdita silenziosa e injection PDF. Usa lo stesso percorso di salvataggio nativo Android e download web della v25; nessun APK in questo sottopasso.
- Nessuna modifica alle regole Firebase né richiesta di pubblicazione regole. Solo PWA isolata dopo CI verde. Main, APK v25 e produzione invariati.
- Test: 51 test dominio ranking/cronache (47 precedenti + 4 nuovi), integrazione grafica a due client con download classifica, diario, audit filtrato e archivio; continuità suite completa. Gli esiti CI saranno registrati in issue #48.

## Collaudo manuale candidato (9 controlli)
1. Esporta PDF classifica da campagna attiva su smartphone: apertura, nome file, leggibilità, campagna, versione e posizioni uguali alla vista.
2. Verifica punti, bonus/penalità, fuori classifica, statistiche e albo d'onore (se abilitato); nessuna proposta pendente conteggiata.
3. Diario di gioco: esporta con risultati e resoconti; verifica timestamp, PV, punti campagna e nessuna motivazione audit.
4. Applica filtro tipo/partecipante con più di 10 eventi: il PDF comprende tutti gli eventi corrispondenti, non eventi fuori filtro; prova anche filtro vuoto.
5. Audit condiviso: esporta e controlla versioni, proposte, decisioni, chiusure/motivi; nessun resoconto del diario.
6. Resoconto lungo, nomi accentati e testo con parentesi: leggibilità, paginazione, nessun markup eseguito; caratteri fuori WinAnsi rappresentati dal codice.
7. Esporta da secondo account attivo/observer secondo diritti di lettura; nessuna email, UID, roster, foto privata o bozze nel PDF.
8. Prova in assenza rete (o revoca accesso con un altro account): esportazione non disponibile, nessuna creazione di PDF dai dati residui. Riconnetti e aggiorna per proseguire.
9. Campagna archiviata: classifica/cronache consultabili ed esportabili, nessuna modifica dei risultati; verifica anche PDF armata personale e notifiche precedenti.
