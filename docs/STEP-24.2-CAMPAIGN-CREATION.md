# Step 24.2 — Creazione campagne (candidata)
- PWA-first; nessun APK, nessuna pubblicazione ufficiale, nessuna regola Firebase di produzione modificata.
- Accesso dall'app candidata con ?campaign-preview=1, menu ⋮ > Campagne (anteprima); oppure campaign-preview.html per collaudo isolato.
- Adattatore locale dimostrativo separato (bc:campaign-demo:v1); nessuna lettura/scrittura account, armate, Firebase. Non è sicurezza server: l'esclusione dell'estraneo è simulata e segue le fondamenta già collaudate. Non inserire dati personali.
- Procedura guidata in cinque schermate; tre copertine provvisorie riutilizzate dalle illustrazioni di navigazione; configurazioni iniziali; campagna privata, fondatore amministratore anche non giocatore, massimo venti giocatori.
- Stati coerenti con il core 24.1, storico e notifiche locali; stati concluso/archiviato non modificabili salvo archiviazione di una conclusa. Regolamento iniziale in versione 1; modifica/versionamento, partecipanti, inviti, ruoli reali e sincronizzazione sono step successivi.
- Valori punti iniziali demo 0/1/3 o 0/1/2/3/5; modificabili (-100..100). Limite prototipo 50 campagne su questo dispositivo; battaglie per turno e migliori N 1..20, provvisori per il collaudo.
- Criteri spareggio, modelli, eventi, regolamento esteso e opzioni successive non ancora implementati.
## Checklist manuale
1. Apertura e chiusura del pannello; etichetta anteprima, nessun accesso account.
2. Nome obbligatorio, scelta copertina, descrizione; Avanti/Indietro conserva le scelte.
3. Creazione libera: solo organizzatore, accesso su approvazione, limite 20.
4. Creazione a turni: fondatore giocatore, abbinamento casuale e numero battaglie.
5. Regole: visibilità e iscrizioni, compagnia, dadi, tre/cinque esiti, punteggi e riepilogo.
6. Riapertura e aggiornamento pagina: due campagne indipendenti, configurazioni conservate.
7. Stati: avvia, sospendi, riprendi, concludi, archivia; nessuna transizione illegale.
8. Archivio separato e notifiche lette; storico conservato.
9. Annulla creazione senza salvare; nome/descrizione visualizzati come testo.
10. Smartphone e tablet: grafica, scroll, leggibilità; segnalare eventuali difetti.
