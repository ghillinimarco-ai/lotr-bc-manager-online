# Step 17 — Backup e ripristino cloud delle compagnie (candidata)

Step 16 approvato il 19 dicembre 2026: 456 controlli automatici, 12/12 APK, 8/8 PWA. PWA #23 in produzione; non modificare release Android stabile.

## Backup manuale

Il backup salva solo le armate confermate della selezione locale esplicitamente salvata. Include nomi, profili, equipaggiamento, progressioni, note e storico; esclude immagini dei modelli, logo, sfondo, altri campi media e riferimenti immagini. Non sincronizza la libreria globale degli scenari, le preferenze, le fotografie o le partite in corso. Il limite iniziale è 30 armate e 256 KiB UTF-8 per account (una sola fotografia dei dati, non versioni storiche). La versione precedente viene sostituita soltanto dopo conferma esplicita. Il ripristino usa la validazione già prevista per l'import JSON e aggiunge nuove copie con ID indipendenti, senza sovrascrivere armate esistenti. Ripetendo il ripristino si creano altre copie; è richiesto un consenso esplicito. La cancellazione rimuove il payload e conserva soltanto una revisione vuota per il controllo delle scritture concorrenti. Nessuna cancellazione locale.

## Sicurezza e funzionamento

Stessa istanza Realtime Database del multiplayer, nuovo nodo /accountBackups/$uid. Regole server: solo UID autenticato personale con email verificata e provider password; nessuna lettura della collezione o accesso anonimo; schema, versione, dimensione e revisione crescente obbligatori. L'account anonimo del multiplayer non è usato. Il trasporto REST HTTPS non accoda modifiche offline, richiede token aggiornato e conferma server. Le revisioni impediscono aggiornamenti concorrenti silenziosi. Esito incerto: rileggere il backup. L'app non comunica password né dati delle armate agli altri giocatori. Nessuna nuova dipendenza di produzione e nessun servizio a pagamento. L'emulatore in CI verifica regole reali con identità simulate su progetto demo isolato; le regole di produzione devono essere pubblicate separatamente solo dopo il collaudo di sicurezza. Non integrare la candidata in main prima dell'approvazione.

## Checklist dopo pubblicazione delle regole server

1. Aggiorna APK senza perdita dell'archivio.
2. Verifica blocco account non autenticato e non verificato.
3. Seleziona un'armata, salva selezione, salva backup; nome e contatore corretti.
4. Controlla storico, eroi, truppe, equipaggiamento e progressioni ripristinando una nuova copia.
5. Le fotografie, i loghi e gli sfondi personalizzati non vengono trasferiti; gli originali restano intatti.
6. Ripristina con nome già presente: nuova copia, nessuna sovrascrittura.
7. Cambia account: l'altro account non vede né può modificare il backup del primo.
8. Selezione vuota, bozza, battaglia in corso: niente upload.
9. Sovrascrittura del backup: annulla, controlla il vecchio contenuto; conferma e verifica il nuovo.
10. Offline: niente backup o ripristino, armate locali disponibili.
11. Elimina backup online e verifica che armate originali e copie locali restino invariate.
12. Multiplayer e tutorial invariati, nessun accesso cloud durante tutorial.
13. PWA/APK con stesso account: backup trasferibile tra dispositivi senza foto.
14. Simula aggiornamenti concorrenti; se la revisione non coincide, aggiornare e confermare nuovamente.

## Stato
Controlli unitari locali passati relativi al backup; le verifiche di emulatore e build complete devono essere confermate tramite GitHub Actions. La PWA ufficiale resta Step 16 e le regole Firebase di produzione non sono modificate.

**Approvazione:** 19 dicembre 2026, 12/12 APK e 10/10 PWA #25. Step 17 definitivamente approvato (508 verifiche su 508). Regole Firebase di produzione pubblicate e verificate.
