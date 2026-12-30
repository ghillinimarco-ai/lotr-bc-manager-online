# Step 24.12N3C2B4 — amministrazione narrativa in preparazione
30 dicembre 2026. B3 approvato. Importazione JSON sempre soggetta ad approvazione indipendente del fondatore o di un amministratore, anche con companyApproval=false. Nessuna delega a non-admin può approvare un JSON.

## Perimetro
- Ritiro ed espulsione motivata (fondatore non può ritirarsi prima del trasferimento; solo fondatore può espellere un altro amministratore). Revoca accessi, rimozione dall'indice visibile, blocco del riutilizzo invito per UID ritirato/espulso; proposte pendenti annullate, copie e audit conservati.
- Passaggio proprietà a amministratore attivo: offerta motivata, conferma del destinatario autenticato, revoca, esatta revisione CAS e scadenza 24h. Qualunque modifica intermedia invalida l'offerta. Il precedente fondatore conserva il ruolo amministrativo finché non viene revocato o lascia; un organizzatore senza compagnia non acquisisce una compagnia per effetto del trasferimento.
- Recupero esplicito da amministratore attivo solo con marker terminale true del fondatore verificato dal servizio; niente acquisizione automatica, niente recupero in assenza di amministratori idonei. Riconciliazione account cancellato non fondatore su verifica del medesimo marker; nessuna auto-dichiarazione o prova da client. Chiusura account non registrata nel marker non è recuperabile in automatico. La revoca di account chiusi resta verificata in chiamata.
- Delega puntuale e revocabile esclusivamente per una sostituzione con compagnia nuova generata dal server; il delegato attivo non può essere richiedente, non acquisisce ruolo admin né accesso alle altre proposte. Trasferimento proprietà, ritiro, decisione o revoca invalidano la delega. Import e approvazioni iniziali rimangono riservati ad admin/fondatore. Rettifiche amministrative vere, blocchi battaglia, cronologia ufficiale e relativa delega saranno integrati quando disponibile il flusso ufficiale; nessuna promessa di equivalenza completa alle campagne libere/a turni.
- La nuova lettura Firebase del solo marker accountBackups/$uid/closed è riservata al UID di servizio narrativo testAccess/n; nessuna lettura del backup padre/payload né scrittura marker. Alpha-renaming di due wildcard ($rollId,$connection), reversibile; verifica digest del baseline intatto dopo rimozione del nuovo grant e inversione. 262138 byte/262144, residuo 6 byte. Nessuna regola di produzione modificata.
- Endpoint /v2/narrative ancora disattivato. Nessuna pubblicazione Worker/PWA/Firebase in questo sottopasso; l'isolato riceverà il grant solo quando sarà opportuno attivare e collaudare la candidata, dopo verifica emulatore. Nessun APK.

## Verifiche
- 93/93 test mirati locali (dominio, repository, membership, handler, API).
- Aggiunti test emulatori lettura marker, negazione payload/scrittura, import con approvazione disattivata, ritiro, trasferimento, chiusura e recupero; test CI superato.

## Esito CI definitivo — 30 dicembre 2026
- Commit applicativo 980a7e2c9b09de064091f6e287df3b28d58097d8; [workflow #174](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52823819214) riuscito, suite completa 2158/2158 (inclusi 515 test dominio, 111 regole private narrative e 33 API Worker su emulatore), 79/79 validazioni codice. Test grafico multiplayer a due client e diagnostica mobile superati; due audit npm, zero vulnerabilità. Build PWA riuscita, deploy GitHub Pages saltato.
- I workflow #172 e #173 hanno rilevato rispettivamente la necessità di modellare il nuovo grant terminale e l'effetto della compattazione sulle regole cloud ordinarie. Correzioni verificate in #174, senza indebolire i controlli.
- Main verificato invariato: 916b8880dfcd4d6c040ca89614429f9ba4b3aee5. Nessun deploy PWA, Firebase o Worker, nessun APK. PWA isolata resta rev.73, /v2/narrative disattivato. In attesa dell'approvazione del sottopasso prima di continuare.

## Approvazione
Marco conferma «Ok procedi»: B4 approvato, autorizzato N3C3. Nessuna autorizzazione alla produzione.
