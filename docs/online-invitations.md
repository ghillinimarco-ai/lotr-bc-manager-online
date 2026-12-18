# Step 10 — Chiusura e inviti rapidi

- Dopo entrambe le conferme e le registrazioni locali verificate, la stanza viene chiusa e le due interfacce tornano a Battaglia online. Una sola registrazione non chiude la stanza.
- Il codice da 16 caratteri resta l'identificativo privato. Copia codice, copia link, condividi invito e incolla invito evitano la digitazione. Il QR contiene il link HTTPS con frammento di stanza.
- La PWA installata e il desktop possono entrare automaticamente con una compagnia confermata disponibile. Nel browser Android l'invito viene precompilato e si può scegliere la PWA o "Apri nell'app Android". Quest'ultimo pulsante usa un intent con package dedicato e fallback HTTPS. Un APK aggiornato riceve il codice a freddo o se è già aperto.
- Se non è disponibile una compagnia valida, l'invito rimane da confermare. Un invito non sostituisce una stanza già aperta.
- La regola Firebase aggiornata autorizza anche l'ospite a chiudere una partita solo quando entrambi hanno confermato e registrato. Pubblicare database.rules.json nel progetto Firebase online prima di collaudare la chiusura con creatore disconnesso.
- Collaudo fisico: PWA su due dispositivi, QR da fotocamera, link condiviso, APK avviato/spento, fallback senza APK, invito non valido, primo e secondo salvataggio, perdita di connessione. Non usare dati di produzione durante il collaudo.
