# Step 24.9N–Q — integrazione unica (candidata da collaudare)

24.9M approvato. Accorpamento N/O/P/Q autorizzato il 27/12/2026. Nessuna pubblicazione ufficiale, APK o modifica di produzione.

- N: la prenotazione custom v2 autorizza esclusivamente una stanza v2. Il mittente è attaccante e il destinatario difensore; entrambi leggono il payload immutabile. Il protocollo trasporta i PV per criterio in una lista canonica distinta dai criteri standard. Entrambi i client verificano ruoli, opzioni e totale prima di permettere la conferma; le regole RTDB impongono proprietario, revisioni, formato, limiti, blocco delle conferme e doppio consenso. RTDB non interpreta il JSON dei criteri: la validazione delle opzioni e dei totali specifici è client-side; non è un motore arbitrale server-side. La fine partita resta una condizione da verificare al tavolo, come nel motore originale. Storico/influenza dal modello già esistente.
- O: stesso snapshot nei pacchetti offline programmati e nelle dichiarazioni, con ruolo fisso; recupero locale, doppia convalida speculare e dopobattaglia indipendente. Il server confronta la stringa esatta con la prenotazione e non interpreta la definizione. Client obsoleti non possono avviare custom come standard.
- P: modalità scenario assegnato nel regolamento versionato, standard o pubblicazione custom. Obbligatoria per le nuove proposte (SDK UI e regole); non cambia proposte/prenotazioni precedenti. Il campo slot è riferito alla libreria della campagna, non un identificatore globale. Modelli importati vanno verificati nella campagna destinataria prima della pubblicazione.
- Q: gruppo misto di standard e pubblicazioni custom, controlli per gruppo vuoto, duplicati e pubblicazioni non valide; anti-ripetizione per avversario sulle sole partite confermate, fallback nel gruppo originario. Slot diversi sono pubblicazioni distinte. Il sorteggio client non è certificato lato server; il risultato concordato rimane immutabile.

## Collaudo manuale (solo dopo suite completa e deploy)
1. Proponi un custom con criteri distinti per ruolo, e prenota; verifica assegnazione attaccante/difensore.
2. Entra nella stanza online da entrambi, verifica scenario fissato e assenza di scelta libera/standard.
3. Controlla i criteri fissi, progressivi, cumulativi e per turno; i criteri del ruolo opposto non sono selezionabili. Verifica totali speculari e sincronizzazione.
4. Metti in pausa, conferma da entrambi, verifica blocco delle modifiche, applica dopobattaglia e influenza da entrambi; verifica storico e classifica.
5. Prepara un nuovo incontro custom con data e ora, scarica due pacchetti offline; disconnetti e riapri, conferma che la definizione e i ruoli non siano cambiabili.
6. Gioca offline, verifica calcolo criteri e recupero dopo uscita; riconnetti, confronta le dichiarazioni discordanti e poi confermale specularmente. Completa i dopobattaglia indipendenti.
7. Come amministratore assegna uno standard; verifica nuova proposta obbligatoria su entrambi gli account, poi assegna un custom pubblicato; verifica la stessa protezione.
8. Pubblica una versione che torna a scelta libera; verifica che proposte e prenotazioni preesistenti conservino la definizione.
9. Crea un gruppo misto con uno standard e un custom, verifica risultato nel gruppo e identico da entrambi.
10. Con gruppo di due scenari comprendente un custom già confermato, verifica anti-ripetizione; con solo quello già confermato verifica fallback.
11. Controlla gruppo vuoto e custom non pubblicati, cancellazione consensuale, una battaglia standard e leggibilità su smartphone/tablet.

Gate: R e S restano successivi, solo dopo approvazione manuale del blocco.
