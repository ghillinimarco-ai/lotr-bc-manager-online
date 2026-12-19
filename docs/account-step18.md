# Step 18 — Sincronizzazione automatica e gestione conflitti (candidata)

Step 17 approvato il 19 dicembre 2026 (486 automatici incluso emulatore, 12 APK e 10 PWA). Nessuna modifica alle regole RTDB o ai servizi Firebase in produzione.

## Politica di sincronizzazione

Disattivata di default e associata all'identità personale sul dispositivo. La sincronizzazione può essere attivata soltanto se la selezione locale salvata e il backup online coincidono esattamente; se non coincidono, effettuare una scelta esplicita tramite le funzionalità di backup/ripristino già approvate. L'attivazione richiede conferma esplicita. Sul dispositivo viene salvata solo una base di confronto (ID delle armate, revisione, SHA-256, stato) separata per UID, non una seconda copia completa delle armate. L'account anonimo del multiplayer resta indipendente.

Quando vengono salvate modifiche di gioco, l'app pianifica un controllo (intervallo minimo 60 secondi). Controllo periodico ogni 5 minuti in primo piano e ripresa al ritorno della rete o alla riapertura con sessione autorizzata. Nessun servizio in background, nessuna scrittura quando offline, durante il tutorial, durante battaglie o quando l'archivio locale non corrisponde al salvataggio persistente. Le fotografie, i loghi e gli sfondi sono esclusi usando lo stesso formato di Step 17.

Prima di ogni invio automatico confronta revisione e impronta del cloud con la base confermata. Se coincidono, invia al massimo una sola copia aggiornata; se il cloud e la copia locale hanno già lo stesso contenuto, aggiorna la base senza scrittura. Qualunque divergenza (anche cancellazione cloud) sospende la sincronizzazione: nessuna sovrascrittura automatica in nessuna direzione. La revisione imposta dalle regole Firebase impedisce anche una scrittura concorrente dopo la lettura. Esiti incerti sono verificati prima di ritentare. Stato mostrato nel pannello Account e avviso sull'icona Account in caso di conflitto.

Il ripristino rimane manuale in nuove copie, così non si perdono dati locali o fotografie. Per risolvere un conflitto si può scegliere se ripristinare il cloud come copie o confermare la sostituzione con le armate locali; poi selezionare le armate desiderate, salvare il backup e riattivare. La modifica della selezione interrompe l'automatismo; il backup manuale, ripristino, cancellazione e logout lo disattivano, impedendo ad esempio la ricreazione automatica di un backup eliminato. Il nome giocatore e i limiti 30 armate / 256 KiB non cambiano. Nessuna nuova dipendenza o costo.

## Collaudo APK

1. Aggiorna senza disinstallare; account, armate, foto e backup precedente intatti.
2. Verifica che la sincronizzazione sia inizialmente disattivata e utilizzo senza account regolare.
3. Prova attivazione con selezione o cloud assente/differente: deve invitare a salvare manualmente senza sovrascrivere.
4. Salva backup di prova, attiva con conferma; riapri app e verifica lo stato.
5. Modifica un dato della compagnia selezionata e salva: dopo almeno 60 secondi in primo piano e fuori da Account, verifica il backup aggiornato. In alternativa usa Verifica sincronizzazione.
6. Verifica che una modifica di una foto non venga inviata; armate non selezionate escluse.
7. Offline, modifica l'armata, verifica nessun invio; riconnetti e attendi aggiornamento.
8. Con secondo dispositivo modifica il backup online, poi sul primo modifica l'armata e verifica: conflitto, nessuna sovrascrittura.
9. Risolvi scegliendo conservare la locale tramite Salva armate nel cloud, conferma e riattiva.
10. Ripristina la versione cloud come nuove copie: originali intatti, automatismo disattivato. Se desideri, seleziona le nuove copie, salva e riattiva.
11. Cambia la selezione o elimina una compagnia selezionata: pausa, nessuna rimozione cloud automatica.
12. Elimina backup di prova e verifica che non venga ricreato automaticamente; disconnessione o disattivazione ferma l'automatismo.
13. Secondo account non eredita preferenze o base, solo il proprio backup.
14. Tutorial e battaglia offline/online invariati, nessun invio durante battaglie o tutorial.

PWA: dopo approvazione APK, aggiornamento, verifica ripresa sessione, conflitto incrociato APK/PWA, ripristino e verifica limiti. Nessuna pubblicazione ufficiale fino a conferma.
