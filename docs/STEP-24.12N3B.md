# Step 24.12N3B — API narrativa isolata

N3A approvato il 30 dicembre 2026. Questa candidata tecnica non abilita ancora la modalità narrativa ordinaria. Il Worker separato `lotr-bc-campaign-story-test` accetta solo il progetto e l'origine isolati, verifica l'identità Firebase e il marcatore di chiusura, e usa una seconda identità Firebase dedicata, senza privilegi amministrativi. Il servizio equipaggiamento rimane invariato.

API diagnostica: crea progetti sintetici, leggi, invito monouso 24 ore (hash conservato), adesione, revisione futura con verifica della revisione e ETag atomico, archiviazione senza cancellazione. Vista amministratore completa e giocatore progressiva o completa; nessun invito o UID esposto a chi non è autorizzato. La diagnostica è copiata esclusivamente nella candidata PWA isolata; non in APK o PWA ufficiale. Nessuna modifica alle compagnie, alle battaglie o alle campagne ordinarie. Nessuna immagine personale condivisa in questo sottopasso.

Limite: il controllo della revoca dell'account e l'ETag del record sono su radici distinte; il secondo controllo immediatamente prima della scrittura riduce, ma non elimina, la finestra di corsa. Non è una garanzia atomica tra revoca e salvataggio. Nessuna progressione o punteggio reale ancora abilitato. N3C tratterà l'integrazione con campagne, iscrizioni e schieramenti; N4 e N5 gli incontri e la progressione.

Gate: suite completa, verifica emulatore Auth/RTDB, bundle Worker, controlli sicurezza. Solo dopo esito positivo: predisposizione del Worker Free separato, identità dedicata, regole isolate e grant `testAccess/n` (non alterare `a`, `b`, `g`), verifica effettiva e collaudo con due account. Nessuna pubblicazione ufficiale, nessun servizio a pagamento. Stato: candidata tecnica, non ancora distribuita.

## Gate tecnico
Workflow [#162](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52760344677), commit `c5b7ef5741cbbf98739c4c2559282e552047f720`: 2031/2031 controlli, inclusi 15 locali nuovi e 33 API emulatore; 79/79 validazioni; browser multiplayer superato; audit 0 vulnerabilità. Bundle Worker verificato. Autorizzata la fase bootstrap del solo nuovo servizio, senza grant RTDB.
