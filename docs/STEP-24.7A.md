# Step 24.7A — Fondamenta della classifica e simulazione
24 dicembre 2026: 24.6B3 approvato (9/9). Avvio incrementale della 24.7.
 
## Ambito
- Motore deterministico autonomo, senza dipendenze aggiuntive, utilizzabile dalla futura proiezione condivisa. Accetta solo record del ledger ufficiale definitivo e rettifiche approvate dal chiamante: non autentica né si sostituisce alle regole server. Partite amichevoli, bozze, proposte e annullamenti sono ignorati. ID ripetuti identici non duplicano punti, conflitti e versioni ignote bloccano il calcolo.
- Modalità 3/5 risultati: pareggio per differenza PV zero; soglia intera positiva configurabile per risultato maggiore (solo simulazione); tabella punti interi non decrescenti, anche negativi (-99..99). Incontri con regole diverse usano le rispettive tabelle immutabili. Non ricalcolare i risultati con una nuova tabella.
- Totale, media (confronto esatto delle frazioni) o somma delle migliori N partite effettive. Bonus/penalità separati e aggiunti dopo l'aggregazione: non entrano nel denominatore o nella selezione migliori N. Minimo incontri; nessuna posizione con zero incontri. Spareggi configurabili senza duplicati: vittorie, differenza PV, PV segnati, partite; posizioni condivise a parità completa (1,2,2,4). Nessuno spareggio alfabetico: ID solo per ordinamento di presentazione.
- Ritirati/espulsi non classificati, storico conservato; l'opzione di sostituzione con reset filtra risultati/rettifiche della propria compagnia precedente senza alterare quelli dell'avversario.
- Simulatore amministrativo in Gestisci campagna > Simula classifica, esclusivamente con cinque giocatori fittizi, nessun accesso aggiuntivo al database, nessun salvataggio, nessuna attribuzione di punti. Valori proposti nel simulatore (soglia 4, punti 0/1/2/3/4, totale, minimo 1) sono esempi reversibili, non regolamenti approvati.
- Le soglie, la semantica delle rettifiche, i limiti e gli spareggi restano candidati di collaudo; la conferma li congelerà per la successiva implementazione. Il collegamento al risultato definitivo online/offline, la configurazione cloud persistente e versionata, statistiche reali e albo d'onore saranno affrontati in 24.7B/C, con regole e test specifici; nessun punto reale viene assegnato qui. Non accedere a stanze, dichiarazioni o schede private altrui per ricostruire la classifica.
- Nessuna modifica alle regole Firebase, alle armate, alle copie ufficiali, alla produzione o agli APK. 
   
## Collaudo manuale (solo PWA di test, dopo CI)
1. Accedere come amministratore: Gestisci campagna > Simula classifica; verificare la dicitura di esempio, i cinque partecipanti fittizi (quattro incontri), nessuna classifica reale.
2. Cambiare da cinque a tre esiti e impostare punti diversi; verificare che la soglia maggiore non incida nella modalità a tre.
3. Tornare a cinque esiti, cambiare soglia e punti; confrontare il ricalcolo; impostare punti non decrescenti dalla sconfitta alla vittoria e verificare il blocco se non validi.
4. Provare totale, media e migliori N, e minimo partite; D resta non classificato e E ritirato con dati storici.
5. Con valori di esempio iniziali, eliminare gli spareggi: B e C sono secondi a pari merito. Ordinare gli spareggi e provare un criterio duplicato (rifiutato). Aggiungere bonus 5 a B: primo nel totale, nessuna modifica alle partite.
6. Tornare alla gestione e riaprire: le impostazioni di esempio sono ripristinate. Non amministratore: pulsante assente. Nessuna modifica all'armata o agli incontri.
7. Regressione: verificare panoramica, battaglia amichevole, accesso storico e una battaglia ufficiale già registrata; la PWA stabile resta separata.
