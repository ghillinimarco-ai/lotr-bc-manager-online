# Step 24.12N6B — completamento integrazione inviti e accettazione narrativa
Stato: sviluppo, non pubblicato. N6A approvato 10/10 (revisione 80, 1 gennaio 2027).
- Nella vista narrativa integrata, la generazione dell'invito offre il codice, un link di condivisione e il QR locale già utilizzato nelle altre modalità. Link solo per l'origine isolata, senza parametri diagnostici o frammenti precedenti; nessuna nuova operazione server.
- Un deep link narrativo precompila l'ingresso comune, rimuove il solo parametro invito dal frammento dell'URL, e aspetta conferma esplicita. Le altre modalità mantengono il comportamento precedente. Nessun replay automatico; se la verifica fallisce è sempre possibile tornare alla home per controllare un'eventuale iscrizione.
- Nessun cambiamento a permessi, dati, quote, motore narrativo, Firebase, Worker, APK o produzione. In caso di errore QR rimangono sempre codice e link.
- Test mirati locali 5/5, sintassi JS/Python verificata. Collaudo grafico esteso a generazione codice/link/QR, ingresso senza scrittura automatica, recupero da errore e riapertura senza riproporre l'invito.
- Accettazione generale N6 dopo workflow completo verde e collaudo manuale; N7 (menu per ruolo) richiede proposta grafica preventiva e approvazione.
