# Step 10 — Chiusura e inviti rapidi

- Dopo entrambe le conferme e le registrazioni locali verificate, la stanza viene chiusa e le due interfacce tornano a Battaglia online. Una sola registrazione non chiude la stanza.
- Il codice da 16 caratteri resta l'identificativo privato. Copia codice, copia link, condividi invito e incolla invito evitano la digitazione. Il QR contiene il link HTTPS con frammento di stanza.
- Dal successivo Step 10B tutti gli inviti esterni richiedono la conferma della compagnia; lo scanner interno può invece entrare direttamente con l'armata scelta. Nel browser Android l'invito viene precompilato e si può scegliere la PWA o "Apri nell'app Android". Quest'ultimo pulsante usa un intent con package dedicato e fallback HTTPS. Un APK aggiornato riceve il codice a freddo o se è già aperto.
- Se non è disponibile una compagnia valida, l'invito rimane da confermare. Un invito non sostituisce una stanza già aperta.
- La regola Firebase aggiornata autorizza anche l'ospite a chiudere una partita solo quando entrambi hanno confermato e registrato. Le regole sono state pubblicate nel progetto Firebase online nello Step 10.
- Collaudo fisico: PWA su due dispositivi, QR da fotocamera, link condiviso, APK avviato/spento, fallback senza APK, invito non valido, primo e secondo salvataggio, perdita di connessione. Non usare dati di produzione durante il collaudo.

## Step 10B — Scanner nella preparazione online

- Selezionare la compagnia desiderata, scegliere Battaglia online e premere **Inquadra QR Code**. La finestra indica nome e fazione dell'armata; il QR valido apre la stanza con quella compagnia. Se la selezione cambia durante la scansione, non entra.
- Gli inviti aperti dalla fotocamera esterna, da un messaggio o da un collegamento Android non fanno più l'ingresso automatico: verificare la compagnia mostrata e confermare. Si può cambiare compagnia dalla Panoramica generale e tornare alla battaglia online.
- La fotocamera viene richiesta soltanto dopo il tocco sul pulsante; nessuna immagine o audio viene inviato. Il decoder jsQR 1.4.0 (Apache-2.0) è incluso nel bundle locale già distribuito su PWA/APK. La fotocamera è opzionale nel manifest Android.
- Annullamento, QR valido, errore, cambio modalità e pagina nascosta rilasciano la fotocamera. Se non è disponibile o non viene autorizzata, usare incolla invito o codice manuale.
- Collaudo su dispositivi: due compagnie e scansione interna su PWA e APK; apertura esterna con conferma esplicita; rifiuto permesso e annullamento; QR non valido; rientro e compatibilità con il flusso di chiusura esistente.

## Step 10C — Uscita dalla stanza

- **Esci e torna alla battaglia online** lascia la stanza senza chiuderla, torna alla preparazione online e conserva il recupero della stanza e l'armata selezionata. Non registrare la partita semplicemente uscendo.
- Il passaggio alla modalità offline si effettua dal sottomenu Battaglia. La chiusura automatica dopo la doppia registrazione resta invariata.
- Collaudo manuale confermato dall'utente: 4/4. Riferimento: [PR #19](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/pull/19).
