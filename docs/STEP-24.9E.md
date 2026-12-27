# Step 24.9E — Proposte e approvazione degli scenari
Prerequisito: 24.9D approvato (9/9 manuali, candidata rev. 32). Specifica D10.

- Gestisci campagna > Libreria scenari > Proposte scenari: ogni giocatore attivo può proporre una copia dall'archivio personale o da un singolo JSON, in preparazione o attività, con anteprima e conferma. La proposta non è ancora una pubblicazione. Tutti i membri attivi leggono anche lo storico; osservatori non propongono né decidono.
- Amministratore attivo diverso dal proponente, in preparazione/attività: approvazione o rifiuto motivato (1–240 caratteri). Decisione definitiva, autore/data server. L'approvazione scrive contemporaneamente copia identica nel catalogo e decisione collegata al nuovo slot; RTDB verifica sullo stato finale che la copia non esistesse prima, corrisponda esattamente e appartenga al revisore. Rifiuto non pubblica. Nessuna riscrittura o cancellazione.
- Limiti: 40 proposte totali per campagna, anche rifiutate/approvate, in un registro separato dal catalogo da 40. 32 KiB UTF-8 e 999 PV per ruolo; duplicati pendenti/pubblicati rifiutati da SDK; dopo rifiuto è possibile riproporre. Collisioni concorrenti respinte; aggiornare e riprovare. RTDB non analizza il JSON né ricerca duplicati globali; client valida e quarantena dati anomali. Archivio personale non modificato. Se catalogo pieno o duplicato, l'approvazione fallisce senza decisione. Le decisioni insolite dirette al DB possono risultare in quarantena.
- Regole di test: nuovo percorso campaignScenarioProposalsV1 e nuova entry combinata. Compattazione cloud delle spaziature fuori stringhe/regex come nel generatore combinato già collaudato. Allowlist remota usa child('testAccess/a') e child('testAccess/b') equivalenti a child consecutivi; nessun ampliamento. Regole remote 262098 byte (46 byte sotto il limite): ulteriori funzionalità richiederanno ottimizzazione prima delle regole. Produzione invariata.
- Nuovi test unitari, integrazione emulatori, allowlist e grafico due account. CI generale obbligatoria per sicurezza. Esplicita autorizzazione Firebase isolato dopo emulatori verdi, poi candidata PWA. Nessun APK. Non si integrano ancora scenari personalizzati nel motore degli incontri, selezione, sorteggio e anti-ripetizione; rimangono in 24.9.

## Collaudo manuale candidato
1. Da giocatore non admin, Libreria scenari > Proposte scenari: registro vuoto o storico, editor presente in preparazione/attività.
2. Proponi un JSON originale con anteprima, prova senza conferma, poi invia. Controlla stato In attesa, autore e definizione; non compare nella libreria pubblicata.
3. Proponi da archivio personale, modifica poi l'originale: copia proposta immutata; duplicati pendenti respinti.
4. Secondo account admin, aggiorna proposte, leggi la definizione completa. Prova a decidere senza spunta/motivazione: niente modifica. Non può decidere la propria proposta.
5. Approva con motivazione e conferma: stato Approvata, autore/data/motivo e numero pubblicazione; stessa copia in libreria, nessuna duplicazione alla rilettura.
6. Rifiuta una seconda proposta motivando: stato Rifiutata, storico visibile, nessuna copia aggiunta alla libreria.
7. Da giocatore verifica stato e motivazione su entrambi, nessun comando decisione o riscrittura; osservatore può solo consultare.
8. Prova file malformato e duplicato pubblicato: nessuna proposta aggiunta; verifica sola lettura in campagna archiviata.
9. Controlla grafica smartphone/tablet, vecchie pubblicazioni e battaglia standard invariati.

Gate: approvazione manuale prima del sottopasso successivo.
