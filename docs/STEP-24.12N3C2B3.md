# Step 24.12N3C2B3 — fondazione e importazione portabile (candidata tecnica)
30 dicembre 2026. L'utente ha approvato N3C2B2 dopo workflow #170.

## Perimetro
- Cataloghi generati in fase di build dai dati effettivi dopo le patch dell'app (database, company-init, advancement-promotions e advancement). Nessuna esecuzione dinamica di codice nel Worker; nessuna modifica alle sorgenti offline. I preset iniziali delle 38 fazioni coincidono con quelli precedenti.
- FoundationOptions restituisce i membri del preset e i Path validi; stageNew richiede tre indici distinti e validi, rispettando On Their Own Path. Il server promuove le truppe originali a Leader/due Sergenti, assegna 1/1/1 M/W/F, Path, azione iniziale e Wither quando previsto, rimuove le truppe promosse dall'elenco. Test di equivalenza con BCAdvancement.promoteToHero originale per tutte le 38 fazioni.
- StageExisting accetta esclusivamente il JSON portabile a singola compagnia, non il backup storico campagna o un archivio multiarmata. Riutilizza snapshot, parsePortable, transferData e lo schema storico originale. Check conservativo di fazioni, profili, loadout/equipaggiamento noti, forma e limiti dei campi, gerarchia e attività non concluse. Lo storico precedente rimane separato nello stato della copia, non produce punti della nuova campagna.
- Importazione esclusivamente con approvazione distinta: la provenienza delle progressioni non è dimostrabile da un file. Per il momento, se companyApproval=false, l'importazione iniziale viene rifiutata (nessuna modifica della configurazione). Resta possibile la proposta manuale con companyApproval=true e una seconda persona idonea. Politica da confermare: possibile futura eccezione per richiedere approvazione solo agli import.
- Limiti: il validatore non certifica la regolarità di tutti i bonus/progressi, delle combinazioni legacy e delle quote di composizione. Le varianti non riconosciute vengono bloccate; le regole speciali e progressi dichiarati richiedono controllo amministrativo. Dati transitori e immagini/annotazioni private vengono esclusi secondo il contratto snapshot già approvato. Le operazioni di amministrazione avanzata, chiusura account di terzi e incontri ufficiali restano da integrare.
- API /v2/narrative ancora disattivata, nessun deploy Worker, PWA, Firebase; nessun APK.

## Collaudo
- 52/52 controlli locali mirati (membership/repository/API), test di parità con il motore originale sulle 38 fazioni.
- Bundle worker 246.5 KiB circa (esbuild, non compresso).
- Aggiunti test emulatori del percorso API, fondazione, invito e importazione con approvazione indipendente, storico separato e isolamento copie.
- CI completa riuscita: workflow #171, run 52820671748, commit 34b7d32c515d39403b05c45a3232b71515e7313e; 2129/2129 controlli automatici, 79/79 validazioni codice, 88/88 namespace narrativo, multiplayer a due client superato, 0 vulnerabilità npm, deploy saltato. Nessuna prova manuale dedicata finché l'API non è disponibile nella PWA.
