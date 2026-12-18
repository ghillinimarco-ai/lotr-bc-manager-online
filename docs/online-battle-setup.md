# Step 4 — Preparazione condivisa della battaglia

Il creatore avvia la preparazione quando entrambi sono collegati e i riepiloghi delle compagnie sono disponibili. I rating vengono congelati. La compagnia con rating inferiore sceglie un vantaggio tra quelli consentiti dalla differenza (15, 30, 70), rispettando l'esclusione del Wanderer già posseduto. Sotto 15 il creatore conferma nessun vantaggio.

Il creatore sceglie lo scenario ufficiale, senza scenario oppure mediante i due D6 (virtuali o risultati fisici). Con Ambush la scelta passa alla compagnia beneficiaria. Il server valida i risultati e la corrispondenza allo scenario, non l'imparzialità del tiro effettuato dal dispositivo del giocatore.

Entrambi confermano indipendentemente. Il creatore può riaprire la preparazione prima della doppia conferma, ma non dopo. Una riconnessione conserva scelte, rating e conferme. Una nuova preparazione ha un nuovo identificativo per rifiutare operazioni obsolete.

Firebase valida ruoli, soglie, campi, appartenenza alla stanza e immutabilità delle scelte. Nessun dato completo delle compagnie viene trasmesso. La preparazione non modifica le compagnie locali; applicazione effettiva dei bonus, distribuzione dei kit, scenari personalizzati, Vantage Point saranno affrontati in step successivi. Avvio, timer e punti vittoria sono introdotti nello [Step 5A](online-match.md).

## Collaudo
- Validazione codice, regressione locale, suite Online.
- Test di integrazione opt-in: `BC_LIVE_TEST=1 node scripts/test-rooms-live.mjs`.
- Verifica manuale prevista su APK + PWA: scelta dei vantaggi, cambio di autorità con Ambush, scenario, doppia conferma, riconnessione.

Risultati: 56/56 validazione codice, 327/327 regressioni, 24/24 test Online, 56/56 test Firebase reali; stanza temporanea rimossa.
