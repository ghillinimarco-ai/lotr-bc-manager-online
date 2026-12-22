# Step 24.5A — Sfide ufficiali asincrone (PWA-first)

Inizio della fase 24.5, dopo approvazione 24.4B3. Sezioni campagna e
amichevoli preservate. Solo per ambiente Firebase di test isolato.

- Admin: avvio/riattivazione campagna dalla gestione.
- Campagna libera attiva, due partecipanti attivi e compagnie approvate:
  mittente propone incontro con data/ora facoltativa (fino a un anno),
  destinatario accetta o rifiuta, mittente annulla una proposta pendente.
- Registro privato delle due parti, sincronizzato con listener nella sezione
  Battaglie, recuperabile da altro dispositivo. Data conservata come epoch
  e mostrata in ora locale; 0 = da concordare.
- Il server verifica ruolo, accesso, stato, revisioni, schema e transizioni.
  Non è consentito cambiare una proposta concordata o riscriverne la data.
- Le proposte concordate NON sono ancora partite ufficiali: non bloccano
  compagnie, non aprono stanze, non producono punteggio/progressioni.
  Più appuntamenti futuri sono possibili; una sola partita ufficiale
  contemporanea sarà imposta atomicamente all'avvio nello Step 24.5B.
  Annullamento consensuale, scadenze, regole/scenario e collegamento motore
  saranno definiti nello stesso blocco prima dell'avvio effettivo.
- Campagne a turni: inviti ufficiali non disponibili fino ai vincoli calendario;
  amichevoli restano disponibili. Nessuna modifica alle regole produzione.
- Il percorso cloud aggiunto è campaignOfficialInvitesV1, distinto da
  campaignFriendlySessionsV1. La copia combinata per l'emulatore compatta
  le espressioni prodotte senza riscrivere database.rules.json; al momento
  è prossima al limite dimensionale: per 24.5B separare le suite o ridurre
  duplicazioni prima di aggiungere nuove regole. Remote test mantiene allowlist.

## Checklist PWA (due account reali di test)

1. Aprire una campagna libera con due compagnie approvate; avviarla se in preparazione.
2. Nella sezione Battaglie distinguere ufficiali da amichevoli.
3. Proporre un incontro senza data; l'altro account lo vede come ricevuto.
4. Accettare, controllare Concordato su entrambi, anche dopo aggiornamento.
5. Proporre con data e ora future; verificare visualizzazione su due dispositivi.
6. Rifiutare una proposta, verificare Rifiutato.
7. Annullare una proposta pendente dal mittente, verificare Annullato.
8. Le compagnie e i rating rimangono invariati; nessuna partita viene avviata.
9. Amichevoli offline/online ancora disponibili e a pagina intera.
10. Una campagna a turni non permette ancora sfide ufficiali.
