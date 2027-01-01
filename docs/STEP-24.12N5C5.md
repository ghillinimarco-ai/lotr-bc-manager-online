# Step 24.12N5C5 — cronaca, versioni future e finale
Stato: Step 24.12N5 definitivamente approvato (12/12 verifiche manuali).
- La pagina narrativa visualizza il percorso raggiunto, la cronaca del ramo effettivo, i dopobattaglia dei capitoli precedenti e l'esito finale. Il recupero dei nodi N4D già conclusi è esplicito.
- Revisioni attive: l'amministratore può pubblicare soltanto la revisione consecutiva dei nodi futuri non raggiunti; i nodi passati, scartati e attuale sono immutabili. La versione del piano già aperto resta congelata. La versione precedente del progetto è conservata in un record immutabile indirizzato per hash, indicizzato nel parent CAS (massimo 256 revisioni attive, oltre ai limiti esistenti di dimensione). La UI riutilizza il flusso JSON di revisione già disponibile per la preparazione.
- Il finale viene raggiunto automaticamente; la conclusione amministrativa richiede motivazione, revisione corrente e zero dopobattaglia pendenti. Nessuna chiusura forzata. La campagna conclusa resta consultabile nella sezione dedicata.
- Test narrativi locali 163/163; incluse battaglie reali online/offline, revisione durante prenotazione, protezioni di ruolo, cronaca, conclusione e dopobattaglia pendenti.
- Ampliato il test su emulatore Firebase per la transizione, il recupero della stanza, le regole esistenti sugli archivi e il versionamento: da verificare in CI. Nessuna modifica alle regole.
- Restano da verificare CI, test grafico end-to-end con gate, budget Cloudflare e distribuzione isolata. Verifiche completate e distribuzione documentata in fondo.
- Consultazione storica: dalla cronaca il giocatore può aprire l'elenco delle sole proprie battaglie ufficiali del nodo raggiunto, con ricevute e storico recuperabili anche dopo la conclusione. Nuove azioni pesate nel budget interno, senza aumentare i massimali.
- Esteso il collaudo grafico automatico smartphone (percorso fino al finale, conclusione, riapertura archivio). L'esecuzione locale è impedita dal binario Chromium mancante; il test resta obbligatorio nella CI GitHub già prevista.

## Candidata N5 — revisione 79 (1 gennaio 2027)

Stato: pubblicata solo nell'ambiente isolato, definitivamente approvata dopo 12/12 verifiche manuali. R1 ripristina la dicitura di conferma della revisione in preparazione, preservando la dicitura specifica per una revisione a campagna attiva. Workflow #207 fermato dal precedente test grafico sulla dicitura; workflow #208 integralmente riuscito.
- Commit applicativo `f0886be728e6263118341b5711573ffd60a580cd`.
- [Workflow #208](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/53055064665): 667/667 test di dominio campagne, 119/119 API narrative su emulatore, 80/80 validazioni codice, regressione generale e test grafici mobile (anche percorso fino a finale/conclusione) superati; zero vulnerabilità npm.
- Artefatto PWA 18366442753: SHA256 `d0c62340fb91fbc4929ecf3bc84b06f67c7d471426cde9d89c3140b560281174`, verificato prima della pubblicazione.
- [Distribuzione Worker isolato #7](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/53055707153), commit deploy `15b26f0268d60073efa9559594cc0b9a8b9db3c0`: 248/248 test narrativi, sei gate e quattro segreti verificati, probe HTTP riusciti.
- [PWA isolata](https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/?narrative-preparation=1), revisione 79. Nessuna modifica a Firebase rules o produzione; main invariato.

### Checklist manuale
Preparare una campagna di prova con due incontri narrativi (anche un solo incontro ufficiale per nodo), almeno due rami distinti e un finale, due giocatori Bene/Male. Usare visibilità progressiva e conservare una copia JSON del progetto iniziale.
1. [ ] Avvio e visibilità: primo nodo comune, rami futuri nascosti al giocatore; amministratore vede l'albero completo.
2. [ ] Prenotare e disputare una battaglia ufficiale; la campagna non avanza alla sola dichiarazione di un giocatore o finché mancano altri risultati richiesti.
3. [ ] Dopo il risultato finale ufficiale il ramo corretto si apre automaticamente; entrambi i client vedono il nuovo nodo ricaricando.
4. [ ] I dopobattaglia del nodo precedente rimangono accessibili e il lock impedisce nuove prenotazioni per le compagnie pendenti.
5. [ ] Registrare i dopobattaglia indipendentemente; ciascuna compagnia si sblocca soltanto dopo la propria registrazione. Nessuna doppia ricompensa.
6. [ ] La cronaca riporta esito, ramo e testo narrativo corretti; tramite Le mie battaglie consultare lo storico personale anche dopo l'avanzamento.
7. [ ] Esportare dall'amministratore la revisione corrente, modificare soltanto un nodo futuro nell'editor e pubblicare il nuovo JSON. Verificare incremento versione e prenotazione corrente immutata.
8. [ ] Tentare di modificare un nodo già raggiunto o un ramo ormai non seguito: richiesta respinta, dati e revisione invariati.
9. [ ] Completare il nodo successivo (anche tramite esito amministrativo motivato se appropriato): finale corretto, nessuna nuova ufficiale disponibile.
10. [ ] Se al finale rimangono dopobattaglia, Concludi campagna non disponibile; registrarli fino a zero.
11. [ ] Solo amministratore può concludere con motivazione e conferma; campagna conclusa consultabile nella sezione Concluse e cronaca preservata.
12. [ ] Riaprire la campagna con entrambi i client e controllare stato, copie, risultati, visibilità, nessuna modifica alle compagnie personali. Segnalare eventuali errori di quota o CPU Worker.

Approvazione ricevuta da Marco: tutti e 12 i test superati. Avviato N6 (integrazione e collaudo narrativo). I limiti effettivi CPU Free vanno verificati con questo collaudo reale. La revisione attiva del progetto riutilizza import/export JSON (a differenza della creazione da zero, che rimane integrata); è documentato il limite di 256 versioni attive.
