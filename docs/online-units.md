# Step 5B — Schede di battaglia Online

La plancia dello Step 5A e le schede della compagnia selezionata sono ora nella stessa schermata. Il renderer delle carte è quello della battaglia locale, con vista compatta/completa, eroi, truppe, creature e Wanderer. Il tempo, il turno e i PV restano sincronizzati tramite Firebase.

Ogni partecipante conserva localmente un registro associato all'ID univoco della partita e alla compagnia scelta. Il registro contiene contatori Might/Will/Fate/ferite, flag esperienza, uccisioni, MVP, vista e assegnazioni temporanee; non contiene foto e non viene caricato sul server. L'app utilizza una proiezione della compagnia per renderizzare e aggiornare le schede; i gestori della battaglia locale non ricevono le azioni Online. Un cambio della composizione blocca l'editing del registro finché la compagnia non corrisponde di nuovo. La riapertura con la stessa compagnia nello stesso profilo browser recupera il registro, anche dopo ricarica. Eliminare i dati del browser o cambiare profilo/dispositivo elimina o rende indisponibile il registro privato.

Sono operativi i vantaggi temporanei del beneficiario: Wanderer, Reroll, assegnazioni/rimozioni del Tool kit entro le disponibilità e le restrizioni di ruolo/fazione; il vantaggio Ambush resta incorporato nella scelta scenario. Il recupero Might di Show of Strength è disponibile con conferma. Le ricompense e i bonus permanenti (XP, influenza, ferite, storico e ricompense scenario) non vengono ancora applicati: conclusione concordata e registrazione atomica del risultato sono il prossimo step. Non usare la chiusura stanza come conclusione della battaglia; chiudere impedisce il rientro e non assegna ricompense.

## Verifiche

- 58/58 validazione sorgenti, 327/327 regressioni, 30/30 suite Online (inclusi renderer reale e gestori con stanza simulata), 78/78 integrazioni su Firebase reale; stanza di prova rimossa.
- Collaudo grafico e interazione su due profili PWA da effettuare a mano.
- Solo PWA distribuita, APK v5 invariato. Le regole Firebase non cambiano nello Step 5B.
