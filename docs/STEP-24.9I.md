# Step 24.9I — Sorteggio preventivo di uno scenario standard

Prerequisito: Step 24.9H definitivamente approvato (9/9 manuali, candidata rev. 36, 27 dicembre 2026).
Specifica C05: scelta casuale nella proposta di incontro ufficiale. Si riusa il vincolo già approvato da 24.9G/H.

- Nella proposta, il nuovo valore "Sorteggia uno scenario standard all’invio" non estrae nulla prima dell'invio del modulo. Valida disponibilità, data e account, poi estrae un indice da 1 a 18 nel client che propone l'incontro, con Web Crypto e campionamento per rifiuto (14 valori equiprobabili per ciascun indice; 252–255 scartati).
- Non esiste un pulsante per riestrarre nella proposta inviata: il server memorizza il normale indice immutabile dello scenario concordato. Entrambi vedono il nome prima dell'accettazione. L'avversario può rifiutare.
- La prenotazione, la preparazione online, il pacchetto offline programmato e la convalida restano quelli 24.9G/H; scenario libero e selezione manuale rimangono disponibili. Non servono nuove regole Firebase né una migrazione.
- Il sorteggio è una comodità del client, non una prova di casualità verificata dal server; il database non distingue un indice estratto da uno scelto manualmente. Un nuovo invito dopo rifiuto/annullamento è una nuova proposta, non un rilancio del precedente.
- Esclusi da questo sottopasso: esclusione delle ripetizioni con fallback (D11), assegnazione amministrativa, scenari personalizzati online. Nessuna modifica alla PWA ufficiale o al progetto di produzione.
- Il collaudo esegue la suite integrale per la modifica al repository cloud che gestisce gli inviti e dei test di integrazione. Le regole remote devono restare identiche alla revisione 36.

## Checklist manuale candidata (dopo pubblicazione)

1. Da una campagna libera attiva, apri Proponi incontro. Verifica le tre possibilità: scelta in preparazione, sorteggio all'invio e scelta di uno dei 18 scenari. Seleziona sorteggio, controlla che non appaia uno scenario prima dell'invio.
2. Invia la proposta: verifica che il nome di un singolo scenario standard sia visibile su entrambi gli account, identico anche dopo Aggiorna; non deve esserci un pulsante per riestrarre.
3. Dall'altro account rifiuta l'invito; verifica lo stato Rifiutato, nessun incontro prenotato e compagnie libere.
4. Invia una nuova proposta con sorteggio e accettala. Prenota la battaglia e verifica lo stesso scenario su entrambi. Apri la preparazione online: consenti esclusivamente la conferma dello scenario concordato, mai scelta alternativa o dadi di sorteggio.
5. Concludi consensualmente l'incontro oppure completa e registra i dopobattaglia, poi proponi un nuovo incontro con sorteggio e data/ora futura. Accetta, prenota e scarica il pacchetto su entrambi. Verifica nome identico anche offline, possibilità esclusiva di confermarlo e recupero dopo riapertura.
6. Verifica un incontro con selezione manuale di uno scenario standard e uno con scelta in preparazione; entrambi devono mantenere il comportamento precedente. Non servono nuove regole Firebase.
7. Controlla che l'invio con data passata non crei inviti e che i dati delle compagnie non cambino a seguito di sorteggio/rifiuto. Solo la registrazione del dopobattaglia deve modificare il roster.

Gate: approvazione manuale del sottopasso prima di proseguire.
