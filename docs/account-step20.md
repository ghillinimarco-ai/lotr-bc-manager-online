# Step 20 — Account personale e multiplayer

Candidata per APK; non pubblicare la PWA prima del collaudo e dell'autorizzazione.
La revisione grafica dei menu è differita alla fine delle integrazioni, prima della campagna online.

## Funzionamento

- L'ospite resta la modalità predefinita e usa l'identità anonima preesistente.
- Dalla preparazione della battaglia online, “Usa account personale” seleziona l'account già connesso con email verificata. Non si apre una stanza automaticamente.
- Il multiplayer usa lo UID Firebase dell'account scelto; non invia email, nome profilo o backup alla stanza. Il nome profilo è mostrato soltanto sul dispositivo.
- Nessuna migrazione delle stanze anonime e nessun cambio d'identità durante una stanza. Le stanze recuperabili sono filtrate per identità; le vecchie stanze restano ospite.
- Il rientro richiede la compagnia originale sul dispositivo. Il salvataggio delle schede di battaglia resta locale: non è previsto il trasferimento di una battaglia in corso fra dispositivi.
- Se cambia l'identità personale durante la sessione, la connessione viene interrotta e occorre uscire e rientrare; nessun passaggio automatico all'ospite.
- Le regole Firebase già in produzione verificano l'appartenenza tramite UID; la selezione di un account email-verificato è un requisito dell'app, non una nuova regola server. Nessuna modifica alle regole, al backup o ai servizi gratuiti.

## Step 20A — Collaudo APK

1. Installare sopra l'APK precedente, senza disinstallare: armate e dati presenti.
2. Senza account connesso, aprire Battaglia online: modalità Ospite; creare la stanza.
3. Provare “Usa account personale” senza login: indicazione di accesso, nessuna stanza creata.
4. Collegare un account non verificato: la selezione personale deve essere rifiutata.
5. Con account verificato, scegliere “Usa account personale”: nome profilo visibile localmente.
6. Creare come account personale e far entrare un ospite con QR.
7. Creare come ospite e far entrare un account personale con link o codice.
8. Controllare i riepiloghi avversari: nessun indirizzo email o profilo personale condiviso.
9. Uscire dalla stanza personale: ritorno all'inizio online; stanza recuperabile con l'identità originale.
10. Selezionare Ospite: stanza personale non visibile, vecchie stanze ospite ancora recuperabili.
11. Selezionare di nuovo l'account originale e l'armata originale: rientro riuscito.
12. Con altro account verificato, la stanza personale precedente non deve essere recuperabile.
13. Tentare logout durante stanza personale: richiesta di uscire prima dalla stanza.
14. Chiudere e riaprire l'app, riselezionare account e armata: recupero stanza.
15. Completare partita mista (account/ospite): dati registrati una sola volta e ritorno alla preparazione online.
16. Verificare che backup personali, modalità offline, tutorial e sincronizzazione restino funzionanti.
