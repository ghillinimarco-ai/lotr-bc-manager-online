# Step 24.12N4C2 — Repository privato di battaglia e dopobattaglia

31 dicembre 2026. Segue l'approvazione tecnica N4C1. Implementazione interna, non pubblicata e non raggiungibile dagli endpoint attuali.

## Stato persistente

- Schema 3 opt-in sullo stesso record privato della campagna, con array parallelo alle prenotazioni. Lo schema 2 già pubblicato non viene migrato automaticamente; l'avvio di un incontro nel repository N4C2 attiverebbe lo schema 3 mediante CAS. I repository e gli endpoint attuali, senza opt-in, rifiutano schema 3. Nessuna scrittura sul progetto remoto in questo sottopasso.
- Prenotazione, numero, copie storiche e scenario rimangono congelati. Un solo ID battaglia e modalità online/offline per slot, entrambi controllati dal server. Recupero idempotente dell'avvio, annullamento di una battaglia iniziata rinviato a N4D.
- Preparazione delle copie indipendenti verificate per digest; accesso esclusivamente ai due giocatori. Nessuna copia personale viene alterata. Un partecipante non può leggere lo storico individuale dell'altro.
- Online: il repository legge una prova finale esclusivamente tramite callback privilegiata, non accettata dal chiamante. Il collegamento alla stanza reale e la verifica della sua autorità sono compito di N4C3.
- Offline: dichiarazioni individuali da una bozza vincolata al match, revisione e scenario; disaccordo non dà un risultato. Ritiro e correzione prima dell'accordo; dopo la doppia conferma esito congelato.
- Aggregazione dell'evidenza ufficiale tramite modulo N4A. Nessuna progressione o chiusura automatica del nodo in questo sottopasso.

## Dopobattaglia e atomicità

- Prima della normalizzazione: controllo dello storico del match, punteggi, scenario standard/personalizzato, ruolo e attività pendenti. Il repository richiede anche il validatore di transizione privilegiato; senza di esso rifiuta il commit.
- Candidata di roster successiva e storico individuale (riga di battaglia e nuovi eventi) sono immutabili, content-addressed e separati dal record principale. Verifica di digest e riferimenti alla campagna, account e revisione. La candidata precedente non viene riscritta.
- Scrittura preventiva delle due risorse immutabili, poi un solo CAS per puntatore compagnia, ricevuta, incremento revisione e rilascio del solo lock del giocatore. La ricevuta del secondo può arrivare indipendentemente, anche quando il primo ha già disputato un altro incontro. In un'interruzione prima del CAS nessuna copia aggiornata, ricevuta o lock è autorevole; lo staging può lasciare oggetti irraggiungibili (pulizia privilegiata futura, nessuna cancellazione automatica).
- Il retry identico rilegge la stessa ricevuta, anche dopo un timeout; un contenuto differente viene rifiutato. Un conflitto CAS impone rilettura. I risultati restano registrati anche se una delle due copie è ancora in dopobattaglia.
- Proposte non prenotate riferite alla vecchia revisione vengono annullate con motivazione e registrazione atomica. Non si trasferisce un consenso a una copia diversa. Gli slot già disputati continuano a contare per i limiti del nodo e conservano i riferimenti storici.
- Mantiene limite 320 KiB per record e riserva esistente per gli annullamenti. I metadati N4C2 non duplicano la definizione degli scenari né conservano l'intera compagnia nel record principale. Nessuna estensione delle regole Firebase.

## Confine di fiducia e limiti

I due adapter richiesti (`readOnlineProof` e `validatePost`) non sono sostituiti da booleani client. N4C3 dovrà fornire l'implementazione reale, collegare lo stato della stanza e il motore esistente, conservare/riprendere la bozza, verificare la transizione legale, applicare autorizzazione, budget per account e controlli anti-ripetizione. I test usano prove e validatori sintetici iniettati esplicitamente; non sono convalide di battaglie giocabili. Rimane da integrare la consultazione cumulativa degli storici individuali nel motore/UI. Le eccezioni amministrative, la chiusura dei nodi e la progressione condivisa restano negli step già previsti. Il carico CPU reale del Worker Free va misurato prima della pubblicazione.

## Collaudi

- 17/17 nuovi test locali del repository, 103/103 mirati estesi con regressione N4C1, N4B1, planning, membership attivo e API membership.
- Test aggiunti all'emulatore reale esistente: stessa chiave, opt-in, CAS concorrenti per dichiarazioni e ricevute, storico, ripetizione, copie immutabili e accesso diretto negato. Esito CI positivo: 77/77 verifiche API narrative su emulatore, incluse 14 nuove verifiche N4C2. I controlli di main non sono modificati.
- Nessun nuovo endpoint/Worker/PWA, nessun APK e nessuna modifica a Firebase di test o produzione. Candidata 76 invariata. Nessun collaudo grafico N4C2 richiesto; prossimo N4C3 dopo approvazione tecnica.

## Esito workflow generale

Commit applicativo `ced33ece20bc4b61a139035662577e4642521e39`. Workflow [#189](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52967650922) concluso con successo: 624/624 test del dominio campagne, 80/80 validazioni codice, 77/77 verifiche API narrative emulatore; collaudi grafici a due client e narrativa mobile superati; audit npm zero vulnerabilità. Deploy saltato. Main verificato invariato a `916b8880dfcd4d6c040ca89614429f9ba4b3aee5`. In attesa dell’approvazione tecnica prima di N4C3.

## Approvazione

Approvazione tecnica ricevuta dall’utente; avvio N4C3, suddiviso in collegamento offline e collegamento online. La candidata 76 rimane invariata fino ai collaudi integrati.
