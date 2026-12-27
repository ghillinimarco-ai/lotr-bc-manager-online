# Step 24.9L — Preferenze condivise di sorteggio degli scenari standard

Prerequisito: Step 24.9K approvato (7/7 controlli manuali, candidata rev. 39).
C05/D11: il regolamento può ora suggerire ai giocatori la modalità di sorteggio e il gruppo standard, senza imporre una politica obbligatoria lato server.

- Il fondatore/amministratore può pubblicare la scelta libera (nessuna preferenza), il sorteggio standard o anti-ripetizione, selezionando un gruppo non vuoto di standard. Il gruppo è rappresentato da una maschera intera canonica a 18 bit. Le vecchie versioni senza campo equivalgono a scelta libera.
- Il campo è immutabile nella versione pubblicata ed è leggibile da partecipanti e osservatori autorizzati; l'omissione da SDK conserva il campo precedente. Le regole rifiutano cancellazione implicita, modalità/gruppi non validi, campi ignoti e alterazione di versioni storiche.
- La nuova proposta carica la versione corrente e precompila modalità e gruppo, con avviso di preferenza modificabile. Gli utenti possono concordare un'altra scelta; il server non certifica la casualità o l'aderenza al gruppo suggerito. Nessuna modifica alle proposte o prenotazioni preesistenti, ai pacchetti offline o ai risultati.
- Storico e PDF del regolamento riportano il valore della versione selezionata. Il modello completo locale lo include; modelli legacy e di sola classifica non sovrascrivono la preferenza nel modulo. Importazione/applicazione non pubblicano versioni automaticamente.
- Restano fuori perimetro: scenari personalizzati online, assegnazione amministrativa e politica vincolante di scelta scenari. Non sono necessarie modifiche alla produzione né APK.

## Checklist manuale (solo dopo deploy autorizzato della candidata)
1. In una campagna esistente, apri Regolamento: verifica che le versioni precedenti senza preferenza mostrino scelta libera e che un giocatore non amministratore possa solo leggere.
2. Come amministratore, scegli sorteggio anti-ripetizione e un gruppo di due scenari standard; pubblica e verifica che entrambi gli account leggano identica nuova versione con i nomi selezionati.
3. Prova a pubblicare un sorteggio con zero scenari: deve essere respinto senza creare una versione.
4. Apri Proponi incontro da ciascun account: verifica modalità e gruppo precompilati, avviso con versione corretta; invia e verifica lo scenario condiviso nel gruppo, poi rifiuta/annulla.
5. In una nuova proposta cambia la preferenza suggerita (ad esempio scelta manuale), verifica che sia possibile concordarla; pubblica poi una versione con scelta libera e verifica che una nuova proposta non abbia più il sorteggio preimpostato.
6. Verifica che una prenotazione precedente conservi scenario e versione originari. Esporta PDF di due versioni e verifica che riportino le rispettive preferenze.
7. Salva un modello completo con preferenza, esportalo/importalo e caricalo; verifica che ripristini modalità e gruppo nel modulo senza pubblicare automaticamente. Un modello classifica o completo precedente senza campo deve lasciare la preferenza inalterata.
