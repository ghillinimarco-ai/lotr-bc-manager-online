# Step 24.12F-R1A — Correzioni motore avanzamenti

Il 1 gennaio 2027 l'autore conferma il funzionamento di F; prima dei tutorial completi chiede nomi integrali, doppi risultati distinti e combinazioni di vantaggi rating. Il punto rating viene separato (R1B) perché riguarda anche il protocollo online e la convalida cloud; non è implementato in R1A e sarà affrontato dopo approvazione.

R1A:
- Caratteristiche in inglese per le opzioni e la conferma: Movement, Fight Value, Shoot Value, Strength, Defence, Attack, Wound, Courage, Intelligence, Might, Will, Fate. Identificatori e calcolo invariati.
- Due totali 2D6 distinti: disabilitazione reciproca delle scelte manuali, controllo finale prima di salvare; anche il risultato già utilizzato in un avanzamento parziale è escluso da un nuovo tiro.
- Dadi virtuali ripetono soltanto il tiro duplicato mediante estrazioni 2D6 indipendenti, mantenendo il primo. La finestra mostra i dadi finali e il numero di ripetizioni, non un'animazione separata per ogni ripetizione. Chiudendo e riaprendo la stessa finestra il risultato resta quello già generato.
- Vecchia coppia duplicata in sospeso: conserva il primo, ripete il secondo; nessuna correzione retroattiva degli avanzamenti già conclusi. Se rimane un solo risultato applicabile al Path si usa un solo tiro, evitando un secondo risultato impossibile; se nessuno è applicabile si conclude come prima.
- Unico motore condiviso tra armate personali, battaglie online e copie di campagna. Nessuna modifica alle autorizzazioni, Firebase, Worker, APK o produzione.

## Collaudo manuale R1A

- [ ] 1. Avanzamento di un eroe con risultato 5: Courage e Intelligence per esteso; controllare anche Attack, Wound e altre caratteristiche applicabili.
- [ ] 2. Selezionare un primo totale a mano: il medesimo numero è disabilitato nel secondo tiro; cambiando il primo, l'opzione torna disponibile.
- [ ] 3. Selezionare due totali diversi e confermarli; la procedura e i precedenti limiti delle caratteristiche restano validi.
- [ ] 4. Tirare con i dadi virtuali: quando esce un doppione, il secondo è ripetuto e si vedono due totali diversi e l'avviso; chiudendo/riprendendo il lancio nella stessa finestra non si ottiene un nuovo esito.
- [ ] 5. Con un risultato che mantiene l'altro tiro, verificare che si conserva soltanto il tiro rimanente e non vengono duplicati XP o avanzamenti.
- [ ] 6. Verificare su compagnia di campagna e dopo battaglia multiplayer l'identico comportamento, mantenendo la copia personale indipendente.
- [ ] 7. Ripetere avanzamenti truppa e il tutorial capitolo 5 come regressione; i progressi storici restano invariati.

R1B: budget rating (15/30/70), combinazioni senza superare rating avversario, compatibilità dei salvataggi, convalida condivisa e gestione effetti cumulativi. Tutte le modalità; non usare un mero limite grafico per online.

## Candidata di collaudo — 1 gennaio 2027

- Commit applicativo `f2153fc2693f9f4d04fce222382e2a57d680ca3a`; commit finale CI `7faf4f0126dc89d1adef681048cd3a6b027766d6` (solo correzione script grafico).
- Workflow [#226](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/53205112979) riuscito: 344/344 regole di gioco (5 nuove), 767/767 dominio campagne, 95/95 connessione online, regressione Firebase/emulatore e test multiplayer, tutorial e narrativa online/offline superati, zero vulnerabilità npm. Nuovo test grafico eroe: nomi completi, tasti doppi disabilitati, rifiuto duplicato anche manipolando la select, ripetizione del secondo tiro virtuale, recupero vecchia coppia duplicata. #225 aveva superato gli altri controlli, ma lo stub di random del test nuovo veniva interpretato come callback; corretto il solo test senza indebolire le verifiche.
- Artifact `18428520307`, SHA256 `81e2a23c2a9d0c372cceb1634e0c0af7e3a7a92c643d92c34913c0740a432375` verificato. Configurazione Firebase isolata identica alla rev86, icone identiche pixel per pixel.
- PWA isolata [revisione 87](https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/) pubblicata con esito succeeded. Nessun aggiornamento Firebase/Worker/APK; produzione e main invariati.

## Decisione approvata dall'autore per R1B

- Vantaggi ripetibili: **Influenza, Esperienza, Reroll** (effetti cumulabili). **Tool kit, Ambush, Wanderer** al massimo una volta ciascuno, rispettando le condizioni esistenti (ad es. Wanderer permanente). Massimizzare la vicinanza al rating avversario senza mai superarlo. Costi di riferimento attuali 15/30/70; selezione e validazione condivisa per modalità offline, online e campagne. R1B non ancora implementato, da avviare dopo l'approvazione manuale di R1A.
