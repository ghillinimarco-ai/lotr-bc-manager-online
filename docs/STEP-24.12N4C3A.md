# Step 24.12N4C3A — Collegamento offline al motore esistente

31 dicembre 2026. Sottopasso interno sul ramo di sviluppo, a seguito dell'approvazione tecnica N4C2.

- Collegamento delle prenotazioni narrative al percorso battaglia offline e alla sandbox esistente, senza riscrivere il motore né toccare le compagnie personali.
- API autenticata dedicata per avvio, lettura, preparazione pacchetto, dichiarazione/ritiro risultato, commit dopobattaglia e storico individuale. Le dichiarazioni dei due giocatori devono concordare; il repository N4C2 congela risultato, revisioni e scenario. Il commit individuale mantiene le ricevute idempotenti e il CAS.
- Compatibilità dei pacchetti offline ordinari: metadati narrativi opzionali, copia locale per match e account, ripresa nel contenitore esistente. Nuove azioni visibili solo con capability server esplicita.
- Gate separato STORY_OFFLINE_BATTLE_ENABLED, subordinato al gate attivo. **Non attivato né distribuito**. Nessuna modifica delle regole Firebase, del budget giornaliero, dei gate esistenti o di produzione.
- Il validatore offline verifica struttura, profili/equipaggiamenti, fazione, risultato e immutabilità dei precedenti riferimenti storici; non certifica ancora integralmente la legalità della transizione tra roster (XP, risorse, avanzamenti) né riproduce i dadi dichiarati dai giocatori. Prima di attivare il gate, completare i controlli di transizione e provare il percorso end-to-end con il motore reale.
- La stanza online non deve simulare una campagna Libera: il trasporto narrativo e la prova finale privilegiata devono essere collegati separatamente. N4C3 non è concluso; nessuna chiusura del nodo o progressione narrativa in questo sottopasso.

## Collaudo
122/122 test locali mirati passati, inclusi API autenticata, autorizzazioni, gate disattivato, doppia dichiarazione, validazione strutturale e commit individuale. Aggiunte verifiche API su emulatore per il prossimo workflow. Il collaudo grafico locale è bloccato dall'assenza del binario Chromium effettivo; non è dichiarato eseguito. Nessuna candidata pubblicata, nessun APK.

## Checklist da eseguire sulla candidata N4C3 dopo completamento e pubblicazione isolata
1. [ ] Avviare un incontro prenotato da un partecipante autorizzato; verificare che altri utenti non possano avviarlo o leggerne le copie.
2. [ ] Scaricare e riprendere il pacchetto offline; verificare scenario e compagnie bloccati, assenza di modifiche alle armate personali.
3. [ ] Disputare la battaglia nel motore originale, interrompere/riprendere la bozza, completare il risultato.
4. [ ] Dichiarare risultati divergenti sui due account; verificare mancata convalida; correggere e confermare.
5. [ ] Eseguire i due dopobattaglia indipendentemente, verificando aggiornamento una sola volta e rilascio del rispettivo lock.
6. [ ] Verificare che una battaglia online narrativa sia vincolata allo stesso incontro e produca prova autorevole.
7. [ ] Controllare compatibilità offline e regressione delle campagne Libere e a turni.

Prima di chiedere il collaudo manuale della candidata: completare transizione legale, trasporto/prova online, collaudi grafici, emulatori e misura Worker Free. Il presente commit è uno stato tecnico intermedio.

## Esito workflow generale #190
Commit applicativo `0804ad8c072a787924dec1e74ed6944c14cd8222`. [Workflow #190](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52972951402) concluso con successo: 626/626 test dominio campagne, validazione codice superata, 81/81 verifiche API narrative su emulatore, collaudo grafico multiplayer e narrativa mobile esistente superati, audit npm zero vulnerabilità. Ulteriori 20/20 regressioni dei pacchetti offline in locale. Deployment GitHub Pages saltato. Il percorso nuovo completo con motore reale non è ancora collaudato. Nessun deploy Worker o PWA isolata; non attivare il gate prima delle verifiche rimanenti.
