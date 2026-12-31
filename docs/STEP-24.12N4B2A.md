# Step 24.12N4B2A – Integrazione interna di partecipanti e prenotazioni

Data: 31 dicembre 2026. N4B1 approvato. N4B2 è suddiviso in un primo blocco di integrazione del repository (A) e un successivo blocco di esposizione controllata Worker/PWA (B), per non attivare operazioni parzialmente collaudate. Nessun nuovo endpoint, deploy Worker, PWA, APK o modifica alle regole in A.

## Contratto

- Un unico ID di campagna, un'unica revisione operativa e un unico ETag per iscrizioni, ruoli e prenotazioni. Tutte le modifiche allo schema attivo conservano l'involucro schema 2; non si riscrive mai come schema 1.
- Il repository di preparazione resta compatibile e, senza adapter esplicito, rifiuta schema 2. Il Worker distribuito non abilita l'adapter.
- Il nuovo adapter combina DTO partecipanti e DTO prenotazioni filtrati per ruolo. Scoperta mista preparazione/attiva; ripetizione della creazione non altera una campagna attiva.
- Gli ingressi tardivi rispettano l'impostazione della campagna, inclusi inviti emessi prima dell'attivazione. Le domande pendenti possono essere conservate all'avvio soltanto quando il supporto di ammissione attiva è abilitato. Import JSON e sostituzioni seguono l'approvazione distinta esistente; schieramento fisso.
- Una compagnia coinvolta in una proposta o prenotazione non può essere sostituita, ritirata, espulsa o rimossa per chiusura account fino alla risoluzione dell'incontro. Una sostituzione in attesa esclude la compagnia dagli abbinamenti. Il caso bloccato per account chiuso, con prenotazione già consensuale, resta da gestire in N4D mediante eccezione amministrativa tracciata; non introdurre annullamento forzato non approvato.
- Revoca/assegnazione ruoli e trasferimento proprietà preservano prenotazioni, consensi, scenario e storico; revoca immediata della vista amministrativa. Il recupero proprietà con fondatore impegnato è rinviato fino alla risoluzione dell'incontro. Un'offerta di trasferimento mantiene la semantica già approvata di revisione corrente (un'altra mutazione la rende superata).
- Storico annullamenti conserva revisioni anteriori alle successive operazioni di membership. Limite di spazio e riserva per annullamenti mantenuti; un'operazione che esaurirebbe il margine è rifiutata. Progetto attivo congelato fino all'integrazione versionata futura.

## Collaudi

Locali: 171/171 test narrativi mirati (8 nuovi test di integrazione). Ampliate le verifiche emulatore con cinque controlli che includono conflitto reale ETag ruolo/consenso, visibilità revocata e copie immutate. CI completa richiesta per la natura trasversale. Workflow completo [#182](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52923917841) concluso con successo sul commit `01d70bc7b98f31544142502148372f70e864be45`: 2256/2256 controlli numerici (13 in più rispetto a N4B1), 80/80 validazioni codice, 53/53 API narrative su emulatore, test grafico multiplayer a due client e diagnostiche narrative mobile superati; audit npm zero vulnerabilità. La PWA generata come artifact CI non è stata pubblicata.

Nessun collaudo grafico dedicato in A: il Worker e la PWA isolata revisione 74 continuano a usare il contratto precedente. N4B2B dovrà integrare il trasporto, interfaccia e controllo effettivo del budget CPU Workers Free, prima del collaudo manuale numerato in PWA isolata. Non avviare B senza approvazione di A.
