# Step 24.9H — Scenario concordato negli incontri ufficiali offline programmati

Prerequisito: 24.9G approvato (8/8 manuali, candidata rev. 35, 27 dicembre 2026).
Estende il vincolo opzionale degli scenari standard (C05) a pacchetti offline programmati. Invariati inviti senza scelta, battaglie amichevoli, modalità online e pacchetti precedenti.

- Il pacchetto scaricato contiene indice e nome dello scenario immutabile nella prenotazione; viene mostrato anche in assenza di rete.
- Il sandbox offre unicamente la conferma dello scenario concordato, senza dadi, selezione alternativa o scenario personalizzato. I vantaggi, criteri di punteggio e dopobattaglia esistenti sono conservati.
- Il salvataggio locale verifica scenario e storia della bozza; l'SDK rifiuta dichiarazioni/registrazioni che non corrispondono alla prenotazione.
- Le regole RTDB verificano la coppia nome/hash SHA-256 dello scenario standard per l'indice prenotato. Le dichiarazioni libere mantengono lo schema precedente, e la doppia conferma, il ledger e i lock non cambiano. La validazione server non attesta che una partita fisica sia realmente avvenuta: resta necessaria la conferma reciproca.
- Nessuna migrazione; nessuna modifica alle definizioni/criteri esistenti. Scenari personalizzati online, assegnazione amministrativa, sorteggio di catalogo e vincoli di ripetizione restano da realizzare.
- Nuove regole remote: 253914 byte, 8230 byte residui. Test completo obbligatorio per cambiamenti trasversali alle regole e al motore offline. Nessun deploy prima del collaudo su emulatore e dell'autorizzazione esplicita per Firebase isolato.

## Collaudo manuale candidato (dopo pubblicazione)
1. Proponi un incontro scegliendo uno scenario standard con data/ora futura e verifica che entrambi vedano lo scenario.
2. Accetta, prenota e scarica il pacchetto da entrambi gli account con Prepara per offline; verifica nome e regolamento.
3. Disconnetti i dispositivi, apri il pacchetto e avvia la preparazione: conserva i vantaggi da rating; nella scelta dello scenario verifica che sia possibile unicamente confermarlo, senza dadi o alternative.
4. Avvia la partita, verifica i criteri di punteggio, salva ed esci; rientra offline e verifica che scenario, punteggio e timer siano recuperati.
5. Concludi la partita e prepara il dopobattaglia sulle copie indipendenti.
6. Riconnettiti e dichiara da un solo account; nessun punto in classifica prima della dichiarazione speculare.
7. Conferma dall'altro account, verifica punteggi e classifica, registra entrambi i dopobattaglia; verifica ricevute e liberazione dei lock.
8. Prova un incontro programmato senza scenario concordato; verifica scelta libera e consultazione dei pacchetti precedenti senza cancellazioni.
9. Prova un incontro online con scenario concordato, verificando che il vincolo già approvato rimanga valido.

Gate: approvazione manuale prima di proseguire.
