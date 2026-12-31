# Step 24.12N5C5 — cronaca, versioni future e finale
Stato: candidata di sviluppo, non pubblicata.
- La pagina narrativa visualizza il percorso raggiunto, la cronaca del ramo effettivo, i dopobattaglia dei capitoli precedenti e l'esito finale. Il recupero dei nodi N4D già conclusi è esplicito.
- Revisioni attive: l'amministratore può pubblicare soltanto la revisione consecutiva dei nodi futuri non raggiunti; i nodi passati, scartati e attuale sono immutabili. La versione del piano già aperto resta congelata. La versione precedente del progetto è conservata in un record immutabile indirizzato per hash, indicizzato nel parent CAS (massimo 256 revisioni attive, oltre ai limiti esistenti di dimensione). La UI riutilizza il flusso JSON di revisione già disponibile per la preparazione.
- Il finale viene raggiunto automaticamente; la conclusione amministrativa richiede motivazione, revisione corrente e zero dopobattaglia pendenti. Nessuna chiusura forzata. La campagna conclusa resta consultabile nella sezione dedicata.
- Test narrativi locali 163/163; incluse battaglie reali online/offline, revisione durante prenotazione, protezioni di ruolo, cronaca, conclusione e dopobattaglia pendenti.
- Ampliato il test su emulatore Firebase per la transizione, il recupero della stanza, le regole esistenti sugli archivi e il versionamento: da verificare in CI. Nessuna modifica alle regole.
- Restano da verificare CI, test grafico end-to-end con gate, budget Cloudflare e distribuzione isolata. La revisione pubblicata rimane la 78 fino al completamento.
