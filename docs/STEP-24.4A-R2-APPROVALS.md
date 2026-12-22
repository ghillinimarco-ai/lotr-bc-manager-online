# Step 24.4A R2 — Approvazioni nell'anteprima

Le conferme e motivazioni amministrative non dipendono più da confirm/prompt native, potenzialmente bloccate nei browser incorporati. La nuova finestra interna supporta conferma, annullamento, motivazione obbligatoria e tastiera. Le decisioni sulle compagnie sono disponibili anche direttamente nell'elenco; per la propria compagnia rimane necessario un altro amministratore. Le richieste precedenti non vengono cancellate e restano soggette a capienza, stato della campagna e regole d'ingresso. Nessuna modifica alle regole Firebase di produzione o al formato dei dati locali.

Regressioni: approvazione/rifiuto di richieste legacy, annullamento, approvazione/rifiuto compagnie, disponibilità simulazione amichevole dopo approvazione, protezione autoapprovazione, blocco offline. I test UI usano un harness DOM; il collaudo nel browser dell'utente resta necessario.
