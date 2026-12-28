# Step 24.11H — Collaudo generale e chiusura tecnica amministrazione avanzata
28 dicembre 2026. A–E già approvati; F/G approvati 10/10 dal titolare nell'[issue #48](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/issues/48#issuecomment-8163260504). H è il gate generale previsto in STEP-24.11A.md. Nessuno sviluppo del 24.12 prima dell'approvazione manuale finale.

## Perimetro verificato
- A: ritiro/espulsione, revoca accesso, audit, archiviazione riservata al fondatore.
- B: trasferimento proprietà a un amministratore attivo, perdita privilegi esclusivi del precedente fondatore, storico.
- C/D: rettifiche motivate, revisione e lock, separazione approvazione, delega puntuale revocabile, nessun rollback arbitrario.
- E: sostituzione con nuova identità, storico e politica punti retain/reset.
- F: marcatori chiusura account compatibili v25, nuova UID senza privilegi, recupero proprietà controllato da amministratore già attivo, pulizia solo propri indici, cache nascosta dopo revoca verificata.
- G: archivio read-only e JSON storico da fondatore. Nessun delete generico. Non confondere archivio con backup ripristinabile.
- Limiti: nessuna eliminazione fisica definitiva delle campagne (serve procedura privilegiata separata da autorizzare); dati storici non completamente anonimizzati; copia locale già scaricata revocabile solo dopo verifica online; senza admin attivo nessun recupero automatico. I limiti sono documentati in STEP-24.11FG.md. Regole remote 260329 byte, margine 1815 byte; non ampliare la superficie senza nuovo collaudo emulatore.

## Gate automatico H
Riesecuzione indipendente della suite completa dopo approvazione manuale F/G, stesso commit applicativo `53b046ba706859228be9f43f6ca6bc73746b7d56`, [workflow #122, tentativo 2](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/52330224769/attempts/2), job 162013414876, esito success, deploy GitHub Pages skipped. Perimetro CI full.
| Suite | Superati |
|---|---:|
| Selettore CI | 11 |
| Regole di gioco e regressioni | 339 |
| Online | 95 |
| Sicurezza backup | 34 |
| Dominio campagne | 273 |
| Sicurezza fondamenta | 134 |
| Amichevoli SDK | 32 |
| Integrazione cloud SDK | 685 |
| Allowlist remota (emulatore) | 128 |
| **Totale** | **1731/1731** |

74/74 validazioni codice. Zero vulnerabilità npm (completo e produzione). Test grafico a due client superato, inclusi ritiro, trasferimento, rettifiche/deleghe/sostituzioni e archivio; compattazione locale 12/12 (già inclusi nel dominio), deny-by-default radice. Nessun test automatico contato due volte.
Artifact H 18085321583 SHA256 `bc1d884c43b0910b78913daa840927c49e1aa6432d1e132115bd548f45887028`; stessi 104 file della candidata F/G: 101 byte-identici e 3 icone pixel-identiche (PNG non identici a livello byte). Cache offline 97 risorse presenti, manifest, SW versionato col commit, configurazione isolata. Artifact regole H 18086240277, entrambi i file identici F/G; remote SHA256 `7fdd1dcf73cbdf2b2974ecfcb1d19b7ae57714a9bb46b9e6513bcd07bf9e9dfa`. Nessun nuovo deploy: mantenere [PWA isolata revisione 51](https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/) già pubblicata e approvata F/G. Main `916b8880dfcd4d6c040ca89614429f9ba4b3aee5` invariato; blob database.rules.json e configurazione Firebase di produzione identici a main. Nessun nuovo APK, nessuna nuova regola pubblicata, no produzione/no costi.

## Gate manuale finale (8 verifiche)
1. Aprire una campagna esistente e una a turni: verificare partecipanti, ruoli, regolamenti, calendario e classifiche; nessuna perdita di dati.
2. Con due account controllare trasferimento proprietà in campagna di prova e revoca delle funzioni riservate al titolare precedente; verificare audit e motivazioni.
3. Controllare una rettifica con approvazione distinta e una delega puntuale; nessuna auto-approvazione, nessun accesso amministrativo generalizzato.
4. Controllare sostituzione di compagnia e politica punti vigente; vecchia copia, risultati e classifica dell’avversario intatti.
5. Concludere o riprendere una battaglia ufficiale a turni (oppure libera) con doppia conferma e dopobattaglia indipendente; risultato e punti coerenti, lock rispettato.
6. Consultare archivio, diario/audit e PDF; esportare JSON da fondatore; campagna archiviata in sola lettura, nessuna eliminazione definitiva.
7. Controllare armate personali, amichevoli, uso offline e riapertura dell'app; nessuna perdita di dati.
8. Controllare su smartphone e/o tablet i pannelli campagne, navigazione e accesso account; segnalare eventuali difetti funzionali bloccanti (restyling definitivo e tutorial nel 24.12).

Una volta approvato il gate, registrare chiusura definitiva 24.11 e consegnare prompt nuova chat: 24.12 grafica definitiva coerente con app principale e tutorial 10/11 con sandbox isolata, senza iniziare prima dell'approvazione. Prossimi 24.13 collaudo generale/APK candidata e 24.14 release stabile previa autorizzazione esplicita.

## Approvazione definitiva — 28 dicembre 2026
Il titolare ha confermato **8/8 controlli manuali del 24.11H superati** sulla candidata revisione 51. Tutti gli Step 24.11A–H sono completati, collaudati e approvati. Lo Step 24.11 è definitivamente concluso; nessun ulteriore collaudo manuale richiesto per questo step. [Approvazione registrata nell'issue #48](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/issues/48#issuecomment-8164523079). Nessun nuovo codice, build, deploy, APK o pubblicazione Firebase necessario. Prossimo step 24.12, secondo roadmap approvata; pre-requisiti e limitazioni invariati.
