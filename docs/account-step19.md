# Step 19 — Sicurezza, isolamento e cancellazione account (candidata)
Step 18 approvato (498 automatici, 14 APK e 10 PWA = 522). PWA Step 18 e APK stabile invariati.
## Chiusura account
Dalla scheda Account → Sicurezza account, password attuale e parola ELIMINA. La password non viene persistita, viene rimossa dal campo prima della richiesta. La ri-autenticazione Firebase deve riuscire prima di toccare backup o preferenze; UID personale atteso e identità anonima multiplayer separati. Disabilita sincronizzazione e rimuove riferimenti di selezione di quel solo UID sul dispositivo, non l'archivio delle compagnie. Il server sostituisce il backup con il solo marker {closed:true} (chiave UID, nessun contenuto, email o timestamp). Il marker è irreversibile via client, blocca scritture anche da altri dispositivi e vecchie versioni. Richiede token password del titolare e auth_time negli ultimi 5 minuti, anche per la chiusura di account non ancora verificati. Solo dopo risposta di chiusura confermata si elimina l'utente Firebase Authentication, incluso profilo nome/email, mediante SDK, senza toccare account anonimo. Se la chiusura cloud non è confermata, niente cancellazione Auth. Se Auth fallisce dopo chiusura, viene mostrato esito parziale e il tentativo è ripetibile. L'account può essere ricreato con nuovo UID e nessun dato cloud precedente.
## Limiti
Nessun servizio a pagamento o funzione amministrativa server-side. Il percorso dell'app protegge la cancellazione; cancellazioni eseguite fuori dall'app (es. console amministratore) necessitano pulizia amministrativa separata. Il marker tecnico per UID rimane nel database; non è promessa di cancellazione fisica di log/backup infrastrutturali. Preferenze su altri dispositivi non vengono cancellate a distanza; nessun backup può essere ricreato dal vecchio UID. Non elimina foto e armate locali, neppure di altri account. Nessuna modifica alle regole multiplayer. La regola deve essere attivata esplicitamente in produzione dopo CI emulatore, prima di testare la cancellazione reale. Fino ad allora l'operazione fallisce in sicurezza.
## Collaudo APK (account di prova)
1. Aggiorna senza disinstallare: dati, foto, sessione e multiplayer invariati.
2. Verifica visibilità Sicurezza account solo da connesso, anche se email non verificata.
3. Apri e annulla: backup e account intatti.
4. Conferma incompleta o password errata: nessuna chiusura.
5. Offline: nessuna cancellazione; battaglia/tutorial esclusi.
6. Con account A di prova e account B distinti, backup separati.
7. Prepara backup A su due dispositivi, attiva sincronizzazione su almeno uno.
8. Elimina A con password corretta e parola ELIMINA: ritorno all'accesso.
9. Armate e foto locali conservate; B intatto. Il vecchio account non accede più.
10. Secondo dispositivo non ricrea backup A; nessun trasferimento automatico.
11. Ricrea account con stessa email, verifica email, nessun vecchio backup.
12. Elimina anche account non verificato di prova; nessun danno a multiplayer.
13. Se interruzione rete, nessun falso successo; se backup definitivamente chiuso, ritenta account.
14. Controlla battaglie offline/online, tutorial e normale backup di B.
