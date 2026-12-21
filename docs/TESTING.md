
# LOTR Battle Company Roster — Testing

## 1. Introduzione

Questo documento definisce il protocollo
di collaudo di LOTR Battle Company Roster.

Gli obiettivi sono:

- Verificare il funzionamento dell'applicazione.
- Individuare eventuali regressioni.
- Preservare armate e fotografie.
- Verificare la compatibilità Android.
- Verificare la compatibilità Web e PWA.
- Controllare le funzionalità native.
- Verificare la sicurezza delle importazioni.
- Controllare l'integrità degli APK.
- Stabilire criteri oggettivi di pubblicazione.

Il protocollo viene utilizzato durante
lo Step 10.6 — Regression Testing
e per le successive versioni dell'applicazione.

## 2. Tipologie di collaudo

| Tipologia | Obiettivo |
|---|---|
| Smoke Test | Verifica delle funzionalità essenziali |
| Regression Test | Individuazione di regressioni |
| Functional Test | Verifica delle singole funzionalità |
| Integration Test | Verifica delle interazioni tra componenti |
| Persistence Test | Conservazione dei dati |
| Security Test | Verifica dei controlli di sicurezza |
| Compatibility Test | Compatibilità tra piattaforme |
| Performance Test | Reattività e stabilità |
| Release Validation | Verifica prima della pubblicazione |

## 3. Ambiente di collaudo

Il collaudo deve coinvolgere, quando disponibili:

- Smartphone Android.
- Tablet Android.
- Browser desktop.
- Browser mobile.
- PWA installata.
- Ambiente GitHub Actions.

Registrare per ogni sessione:

- Data.
- Branch.
- Commit SHA.
- Numero del workflow.
- Version Code.
- Version Name.
- Dispositivo.
- Versione Android.
- Browser e relativa versione.
- Formato di persistenza utilizzato.

Non presumere che tutti i dispositivi
utilizzino la stessa configurazione.


## 4. Branch di collaudo

Per ogni nuovo intervento utilizzare
un branch dedicato creato a partire da main.

Esempi:

- feature/*
- fix/*
- refactor/*
- experiment/*

Il branch main è destinato alla pubblicazione
delle versioni ufficiali.

Le compilazioni Android di prova
devono avvenire sul branch di sviluppo.

Il job Publish Stable Release
deve risultare Skipped.

Le compilazioni PWA di prova
devono produrre l'artifact github-pages.

Il job Deploy GitHub Pages
deve risultare Skipped.

Per i collaudi Web prima della pubblicazione
utilizzare un ambiente di prova separato.

Non utilizzare dati personali reali
negli ambienti sperimentali.

Quando gli ambienti condividono la stessa origine,
utilizzare profili browser separati.

Non utilizzare il sito ufficiale
come ambiente sperimentale.

Il collaudo in produzione deve essere effettuato
dopo il rilascio autorizzato.


## 5. Preparazione dei dati di prova

Prima di iniziare il collaudo:

1. Esportare un backup delle armate reali.
2. Verificare che il backup sia leggibile.
3. Conservare separatamente le fotografie importanti.
4. Identificare la versione funzionante precedente.
5. Preparare armate dedicate ai test.
6. Registrare il rating iniziale delle armate.
7. Registrare il numero di eroi e guerrieri.
8. Registrare le fotografie presenti.
9. Registrare le impostazioni rilevanti.

Utilizzare dati sintetici o copie di prova
per le operazioni potenzialmente distruttive.

Non eseguire test distruttivi
sull'unica copia delle armate reali.

## 6. Armate di riferimento

Predisporre almeno i seguenti scenari:

| Scenario | Caratteristiche |
|---|---|
| R01 | Armata nuova e vuota |
| R02 | Armata con eroi e guerrieri |
| R03 | Armata con fotografie |
| R04 | Armata con equipaggiamenti |
| R05 | Armata con esperienza e progressione |
| R06 | Armata con battaglia in corso |
| R07 | Armata con personalizzazioni grafiche |
| R08 | Archivio con più armate |
| R09 | Archivio tradizionale |
| R10 | Archivio compatto |

Quando possibile utilizzare compagnie
con caratteristiche differenti.

Registrare i valori iniziali
per consentire un confronto oggettivo.

## 7. Classificazione dei risultati

| Stato | Significato |
|---|---|
| PASS | Test superato |
| FAIL | Test fallito |
| BLOCKED | Test non eseguibile |
| NOT RUN | Test non ancora eseguito |
| N/A | Test non applicabile |

Un test può essere considerato PASS
soltanto dopo una verifica effettiva.

Non considerare superato un test
basandosi esclusivamente
sul funzionamento di una funzione correlata.

I risultati N/A devono essere motivati.

## 8. Classificazione della gravità

| Gravità | Descrizione |
|---|---|
| P0 - Critica | Perdita dati, compromissione firma, sicurezza critica |
| P1 - Alta | Funzionalità fondamentale inutilizzabile |
| P2 - Media | Funzionalità parzialmente compromessa |
| P3 - Bassa | Problema minore o grafico |

Esempi di problemi critici:

- Perdita delle armate dopo un aggiornamento.
- Perdita irreversibile delle fotografie.
- Corruzione dell'archivio.
- Certificato APK differente.
- Importazione che danneggia dati esistenti.
- Pubblicazione non autorizzata.

Le anomalie P0 e P1 bloccano la release.

Le anomalie P2 richiedono una valutazione esplicita.

Le anomalie P3 possono essere pianificate
per una versione successiva,
se non compromettono l'utilizzo.

## 9. Gruppo A — Validazione automatica

### Obiettivo

Verificare codice, dipendenze
e configurazione di compilazione.

| ID | Test | Risultato atteso |
|---|---|---|
| A01 | Validazione JavaScript | Nessun errore sintattico |
| A02 | Script inline HTML | Nessun errore sintattico |
| A03 | Validazione JSON | File validi |
| A04 | Verifica package-lock.json | File presente e leggibile |
| A05 | npm ci | Installazione riuscita |
| A06 | npm ls | Dipendenze valide |
| A07 | Audit npm completo | Zero vulnerabilità rilevate |
| A08 | Audit npm produzione | Zero vulnerabilità rilevate |
| A09 | Verifica override tar | Versione prevista installata |
| A10 | Generazione Capacitor Android | Operazione riuscita |
| A11 | Compilazione Java | Nessun errore |
| A12 | Compilazione Gradle | BUILD SUCCESSFUL |

Comando principale di validazione:

```bash
node scripts/validate-code.cjs
```

Messaggio atteso:

```text
ALL CODE VALIDATION CHECKS PASSED
```

Il superamento dei test automatici
non sostituisce il collaudo funzionale.

## 10. Gruppo B — Installazione Android

### Obiettivo

Verificare identità, firma, integrità
e aggiornabilità dell'applicazione.

| ID | Test | Risultato atteso |
|---|---|---|
| B01 | Generazione APK | File presente |
| B02 | Verifica allineamento | Superata |
| B03 | Verifica firma | Firma valida |
| B04 | Numero firmatari | Uno |
| B05 | Certificato SHA-256 | Certificato permanente atteso |
| B06 | Application ID | com.tuonome.lotrroster |
| B07 | Version Code | Valore previsto dal workflow |
| B08 | Version Name | Valore previsto dal workflow |
| B09 | Checksum SHA-256 | Corrispondente |
| B10 | Installazione pulita di prova | Avvio riuscito |
| B11 | Aggiornamento versione precedente | Nessuna disinstallazione |
| B12 | Avvio dopo aggiornamento | Nessun errore bloccante |
| B13 | Riavvio dispositivo | Applicazione funzionante |

L'installazione pulita deve essere effettuata
su un dispositivo o ambiente di prova separato.

Non disinstallare l'applicazione reale
per eseguire B10.

Prima di B11 verificare il backup
e la compatibilità del Version Code.

Il nuovo APK deve utilizzare
la firma permanente.

## 11. Gruppo C — Conservazione dei dati

### Obiettivo

Verificare che l'aggiornamento
non alteri i dati già presenti.

| ID | Test | Risultato atteso |
|---|---|---|
| C01 | Numero armate | Invariato |
| C02 | Nomi armate | Invariati |
| C03 | Armata attiva | Coerente con lo stato precedente |
| C04 | Eroi | Conservati |
| C05 | Guerrieri | Conservati |
| C06 | Equipaggiamenti | Conservati |
| C07 | Esperienza | Conservata |
| C08 | Rating | Coerente con i dati precedenti |
| C09 | Influenza e risorse | Conservate |
| C10 | Fotografie | Conservate |
| C11 | Logo armata | Conservato |
| C12 | Sfondo | Conservato |
| C13 | Personalizzazioni | Conservate |
| C14 | Impostazioni audio | Conservate |
| C15 | Stato battaglia | Conservato secondo il comportamento previsto |
| C16 | Chiusura e riapertura | Dati ancora disponibili |

Confrontare i risultati
con i valori registrati prima dell'aggiornamento.

La perdita di dati senza una migrazione prevista
costituisce un'anomalia critica.

## 12. Gruppo D — Gestione delle armate

### Obiettivo

Verificare le operazioni principali
relative alla gestione delle compagnie.

| ID | Test | Risultato atteso |
|---|---|---|
| D01 | Creazione nuova armata | Armata disponibile |
| D02 | Rinomina armata | Nome aggiornato |
| D03 | Cambio armata attiva | Armata corretta visualizzata |
| D04 | Duplicazione armata | Copia indipendente |
| D05 | Eliminazione armata di prova | Solo armata selezionata rimossa |
| D06 | Annullamento eliminazione | Nessuna armata rimossa |
| D07 | Selezione compagnia | Dati coerenti |
| D08 | Configurazione predefinita | Unità previste |
| D09 | Aggiunta eroe nella ricostruzione | Disponibile solo prima della conferma |
| D10 | Aggiunta guerriero nella ricostruzione | Disponibile solo prima della conferma; reclutamento nelle compagnie normali |
| D11 | Modifica unità | Dati personali modificabili; parametri permanenti protetti dopo la conferma |
| D12 | Rimozione unità | Manuale solo in ricostruzione; morte e ritiro gestiti dalle regole |
| D13 | Promozione guerriero | Libera in ricostruzione; tramite avanzamento o successione altrimenti |
| D14 | Gestione equipaggiamento | Valori coerenti |
| D15 | Gestione risorse | Saldi modificabili in ricostruzione, automatici dopo conferma |
| D16 | Riavvio applicazione | Modifiche conservate |

Durante D04 verificare che
le modifiche alla copia
non alterino l'armata originale.

## 13. Gruppo E — Rating e progressione

### Obiettivo

Verificare i calcoli e gli aggiornamenti
delle caratteristiche delle unità.

| ID | Test | Risultato atteso |
|---|---|---|
| E01 | Rating eroe | Valore coerente con le regole |
| E02 | Rating guerriero | Valore coerente con le regole |
| E03 | Rating complessivo | Somma corretta |
| E04 | Modifica caratteristica | Libera in ricostruzione; esiti automatici in campagna |
| E05 | Equipaggiamento aggiuntivo | Rating aggiornato |
| E06 | Rimozione equipaggiamento | Rating aggiornato |
| E07 | Might | Permanente protetto in campagna, temporaneo utilizzabile in battaglia |
| E08 | Will | Permanente protetto in campagna, temporaneo utilizzabile in battaglia |
| E09 | Fate | Permanente protetto in campagna, temporaneo utilizzabile in battaglia |
| E10 | Incremento esperienza | Automatico a fine battaglia; storico inseribile in ricostruzione |
| E11 | Correzione esperienza iniziale | Consentita solo in ricostruzione; nessun avanzamento retroattivo |
| E12 | Passaggio di livello | Indicazione coerente |
| E13 | Unità assente | Applicazione delle esclusioni previste |
| E14 | Modifiche rapide successive | Nessun disallineamento |
| E15 | Cambio schermata | Rating invariato |
| E16 | Riavvio | Rating e valori conservati |

Per verificare le regressioni
utilizzare armate con risultati noti.

Il confronto deve considerare
sia il valore calcolato
sia il valore visualizzato.

## 14. Gruppo F — Battaglie

### Obiettivo

Verificare il ciclo completo di una battaglia.

| ID | Test | Risultato atteso |
|---|---|---|
| F01 | Apertura schermata battaglia | Interfaccia disponibile |
| F02 | Avvio battaglia | Stato aggiornato |
| F03 | Avvio timer | Conteggio corretto |
| F04 | Pausa timer | Conteggio sospeso |
| F05 | Ripresa timer | Conteggio coerente |
| F06 | Modifica punteggio | Valori aggiornati |
| F07 | Registrazione eventi | Stato coerente |
| F08 | Registrazione eliminazioni | Conteggi coerenti |
| F09 | Gestione unità indisponibili | Comportamento previsto |
| F10 | Vantaggi da differenza rating | Valori coerenti |
| F11 | Gestione kit temporanei | Comportamento previsto |
| F12 | Conclusione battaglia | Operazione riuscita |
| F13 | Assegnazione esperienza | Valori corretti |
| F14 | Progressione unità | Aggiornamento coerente |
| F15 | Riavvio durante battaglia | Stato coerente |
| F16 | Nuova battaglia | Nessun residuo incompatibile |

Utilizzare armate di prova.

Verificare separatamente
le regole relative alla progressione
e le eventuali funzionalità post-battaglia.

## 15. Gruppo G — Fotografie

### Obiettivo

Verificare il ciclo di vita delle immagini.

| ID | Test | Risultato atteso |
|---|---|---|
| G01 | Caricamento fotografia eroe | Immagine visualizzata |
| G02 | Caricamento fotografia guerriero | Immagine visualizzata |
| G03 | Acquisizione fotocamera | Funzionamento se disponibile |
| G04 | Selezione dalla galleria | Immagine acquisita |
| G05 | Ridimensionamento | Immagine utilizzabile |
| G06 | Compressione | Qualità e dimensione adeguate |
| G07 | Sostituzione fotografia | Nuova immagine visualizzata |
| G08 | Eliminazione fotografia | Solo risorsa selezionata rimossa |
| G09 | Annullamento selezione | Nessuna modifica indesiderata |
| G10 | Zoom fotografia | Visualizzazione corretta |
| G11 | Logo armata | Immagine conservata |
| G12 | Sfondo armata | Immagine conservata |
| G13 | Cambio armata | Fotografie corrette |
| G14 | Riavvio applicazione | Fotografie ricostruite |
| G15 | Esportazione JSON | Immagini portabili |
| G16 | Importazione su ambiente separato | Immagini ricostruite |

Utilizzare fotografie non personali
per i test condivisi.

Il funzionamento della fotocamera
dipende anche dalle API e dalle autorizzazioni
disponibili sulla piattaforma.

## 16. Gruppo H — Persistenza

### Obiettivo

Verificare sia il formato tradizionale
sia il formato compatto.

### 16.1 Formato tradizionale

| ID | Test | Risultato atteso |
|---|---|---|
| H01 | Avvio archivio tradizionale | Dati disponibili |
| H02 | Salvataggio modifica | Persistenza riuscita |
| H03 | Chiusura e riapertura | Dati conservati |
| H04 | Gestione più armate | Archivio coerente |
| H05 | Esportazione backup | File utilizzabile |

### 16.2 Formato compatto

| ID | Test | Risultato atteso |
|---|---|---|
| H06 | Preparazione archivio compatto | Operazione riuscita |
| H07 | Verifica prima attivazione | Controlli superati |
| H08 | Attivazione esplicita | Formato attivato |
| H09 | Verifica archivio precedente | Disponibile al momento previsto |
| H10 | Ricostruzione immagini | Immagini disponibili |
| H11 | Salvataggio nuova armata | Operazione riuscita |
| H12 | Archiviazione nuova fotografia | Risorsa disponibile |
| H13 | Riavvio applicazione | Database ricostruito |
| H14 | Consultazione stato archivio | Informazioni coerenti |
| H15 | Esportazione portabile | Backup utilizzabile |
| H16 | Nuovo tentativo archiviazione | Comportamento previsto |
| H17 | Pulizia risorse inutilizzate | Nessuna risorsa attiva rimossa |
| H18 | Modifiche successive | Snapshot coerenti |

H06-H09 devono essere eseguiti
in un ambiente dedicato
con formato compatto non ancora attivato.

H16 deve essere eseguito
soltanto quando applicabile.

H17 richiede copie di prova
e backup verificati.

Non cancellare IndexedDB
per simulare un problema
sull'ambiente utilizzato normalmente.

## 17. Diagnostica della persistenza

Quando disponibili gli strumenti
di sviluppo del browser, utilizzare:

```javascript
window.BCStorageRuntime?.status()
```

Per verificare il flag di attivazione:

```javascript
localStorage.getItem('lotr_bc_v3_active')
```

Per verificare la disponibilità
del database compatto:

```javascript
localStorage.getItem('lotr_bc_v3') !== null
```

Le espressioni indicate
sono destinate a controlli di sola lettura.

Tra le informazioni utili
restituite dal runtime:

- active
- compactChars
- legacyChars
- pending
- failed
- worker
- saveError
- saveFailed

Prima di dichiarare conclusa
un'operazione di archiviazione,
verificare che non vi siano
operazioni rilevanti ancora pendenti.

Non impostare manualmente il flag
di attivazione del formato compatto.

## 18. Gruppo I — Importazione ed esportazione

### Obiettivo

Verificare la portabilità
dei dati applicativi.

| ID | Test | Risultato atteso |
|---|---|---|
| I01 | Esportazione singola armata | JSON valido |
| I02 | Esportazione completa | Armate previste presenti |
| I03 | Esportazione con fotografie | Immagini disponibili |
| I04 | Importazione backup valido | Armata disponibile |
| I05 | Importazione archivio completo | Dati coerenti |
| I06 | Importazione formato precedente supportato | Compatibilità mantenuta |
| I07 | Importazione su altro dispositivo | Dati portabili |
| I08 | Esportazione PDF | Documento apribile |
| I09 | PDF con più unità | Contenuto completo |
| I10 | PDF con fotografie | Contenuto coerente |
| I11 | Nomi con caratteri speciali | Gestione corretta |
| I12 | Annullamento operazione | Dati invariati |
| I13 | Importazione ripetuta | Comportamento coerente |
| I14 | Riavvio dopo importazione | Dati conservati |

Per verificare realmente
la portabilità delle fotografie,
utilizzare un ambiente indipendente
dall'IndexedDB di origine.

Non limitarsi alla verifica
sullo stesso dispositivo.

Un PDF valido non sostituisce
un backup JSON importabile.

## 19. Gruppo J — Funzionalità native Android

### Obiettivo

Verificare l'integrazione
tra JavaScript, Capacitor e Android.

| ID | Test | Risultato atteso |
|---|---|---|
| J01 | Apertura menu esportazione | Menu disponibile |
| J02 | Salvataggio JSON | File creato |
| J03 | Salvataggio PDF | File creato |
| J04 | Scelta destinazione | Selettore Android disponibile |
| J05 | Condivisione JSON | Menu condivisione disponibile |
| J06 | Condivisione PDF | Menu condivisione disponibile |
| J07 | Annullamento menu iniziale | Nessun salvataggio |
| J08 | Annullamento destinazione | Nessun errore bloccante |
| J09 | Esportazioni consecutive | Operazioni gestite correttamente |
| J10 | Apertura file salvato | Contenuto leggibile |
| J11 | Ritorno all'applicazione | Interfaccia funzionante |
| J12 | Gestione errori esportazione | Messaggio comprensibile |

Componenti coinvolti:

- native-export.js
- SaveDocumentPlugin.java
- MainActivity.java
- Capacitor Filesystem
- Capacitor Share

Il collaudo deve essere effettuato
su un dispositivo Android.

Il successo della compilazione Java
non costituisce il superamento
di questo gruppo di test.

## 20. Gruppo K — Interfaccia e tutorial

### Obiettivo

Verificare navigazione,
grafica e interazioni.

| ID | Test | Risultato atteso |
|---|---|---|
| K01 | Schermata riepilogo | Contenuti leggibili |
| K02 | Navigazione eroi | Funzionante |
| K03 | Navigazione guerrieri | Funzionante |
| K04 | Navigazione battaglia | Funzionante |
| K05 | Menu applicativo | Accessibile |
| K06 | Finestre modali | Apertura e chiusura corrette |
| K07 | Scorrimento | Nessun blocco anomalo |
| K08 | Tastiera Android | Campi utilizzabili |
| K09 | Barra di stato Android | Contenuti non coperti |
| K10 | Barra di navigazione Android | Pulsanti accessibili |
| K11 | Orientamento verticale | Layout utilizzabile |
| K12 | Orientamento orizzontale | Layout utilizzabile se previsto |
| K13 | Layout tablet | Adattamento corretto se disponibile |
| K14 | Tema compagnia | Colori coerenti |
| K15 | Animazioni | Funzionamento senza blocchi |
| K16 | Avvio tutorial | Procedura disponibile |
| K17 | Creazione armata tutorial | Operazione coerente |
| K18 | Avanzamento tutorial | Passaggi funzionanti |
| K19 | Chiusura tutorial | Ritorno corretto |
| K20 | Impostazioni audio | Modifiche applicate |
| K21 | Volume e silenziamento | Comportamento coerente |
| K22 | Video introduttivo | Avvio o fallback corretto |
| K23 | Salto introduzione | Accesso all'applicazione |
| K24 | Background e ritorno | Interfaccia utilizzabile |

Il tutorial deve essere verificato
anche in presenza di armate precedenti.

Non utilizzare l'armata reale
per operazioni tutorial distruttive.

## 21. Gruppo L — Web e PWA

### Obiettivo

Verificare il funzionamento Web,
l'installazione PWA e gli aggiornamenti.

| ID | Test | Risultato atteso |
|---|---|---|
| L01 | Apertura sito Web | Applicazione caricata |
| L02 | Creazione armata Web | Operazione riuscita |
| L03 | Persistenza dopo ricarica | Dati conservati |
| L04 | Installazione PWA | Disponibile se supportata |
| L05 | Avvio PWA installata | Applicazione funzionante |
| L06 | Installazione Service Worker | Nessun errore bloccante |
| L07 | Popolamento cache SHELL | Risorse disponibili |
| L08 | Avvio offline | Interfaccia disponibile |
| L09 | Modifica armata offline | Operazione riuscita |
| L10 | Riavvio offline | Dati conservati |
| L11 | Ritorno online | Applicazione funzionante |
| L12 | Disponibilità nuova versione | Aggiornamento rilevato |
| L13 | Rifiuto temporaneo aggiornamento | Versione corrente utilizzabile |
| L14 | Attivazione aggiornamento | Nuova versione caricata |
| L15 | Presenza altre schede | Attivazione gestita correttamente |
| L16 | Conservazione armate dopo update | Dati invariati |
| L17 | Conservazione fotografie dopo update | Immagini disponibili |
| L18 | Cache obsolete | Gestione coerente |
| L19 | Esportazione JSON Web | File disponibile |
| L20 | Esportazione PDF Web | Documento disponibile |

Il collaudo degli aggiornamenti PWA
richiede due versioni distinguibili
pubblicate nella stessa origine di prova.

Non pubblicare automaticamente
una versione sperimentale sul sito condiviso.

La disponibilità offline
non comprende necessariamente
i contenuti MP3 e MP4.

Questi contenuti sono esclusi
dalla gestione offline
del Service Worker attuale.

## 22. Procedura di collaudo offline

1. Aprire l'applicazione PWA online.
2. Attendere il completamento del caricamento.
3. Verificare l'installazione del Service Worker.
4. Preparare un'armata di prova.
5. Disattivare la connessione.
6. Riaprire l'applicazione.
7. Verificare la navigazione.
8. Modificare un valore.
9. Verificare il salvataggio.
10. Chiudere e riaprire l'applicazione.
11. Verificare la modifica precedente.
12. Ripristinare la connessione.

Non cancellare i dati del sito
durante questa procedura.

## 23. Procedura di collaudo aggiornamenti PWA

1. Installare una versione di riferimento.
2. Preparare armate di prova con fotografie.
3. Registrare i dati iniziali.
4. Pubblicare una nuova versione autorizzata.
5. Verificare il rilevamento dell'aggiornamento.
6. Provare il rinvio dell'aggiornamento.
7. Aprire una seconda scheda della stessa app.
8. Verificare il comportamento di protezione.
9. Chiudere la seconda scheda.
10. Attivare l'aggiornamento.
11. Verificare la nuova versione.
12. Confrontare armate e fotografie.
13. Verificare il funzionamento offline.

L'attivazione utilizza il messaggio:

BC_ACTIVATE_UPDATE

Il Service Worker contiene
un controllo relativo alla presenza
di altre finestre applicative.

## 24. Gruppo M — Sicurezza

### Obiettivo

Verificare i principali controlli
di validazione e integrità.

Utilizzare esclusivamente
file sintetici e ambienti di prova.

| ID | Test | Risultato atteso |
|---|---|---|
| M01 | Importazione file vuoto | Rifiutata |
| M02 | Importazione JSON malformato | Rifiutata |
| M03 | Struttura incompatibile | Rifiutata |
| M04 | Identificatore app errato | Rifiutato quando presente |
| M05 | Versione backup non supportata | Rifiutata |
| M06 | Struttura eccessivamente profonda | Rifiutata |
| M07 | Proprietà riservate non consentite | Rifiutate |
| M08 | Immagine con formato non ammesso | Rifiutata |
| M09 | Data URL non valido | Rifiutato |
| M10 | Colore tema non valido | Valore sicuro o fallback |
| M11 | Parametro grafico fuori intervallo | Limitato o gestito |
| M12 | Testo con caratteri HTML | Visualizzato senza esecuzione |
| M13 | Errore di importazione | Dati esistenti preservati |
| M14 | Riferimento immagine non portabile | Esportazione gestita o bloccata |
| M15 | Firma APK | Certificato atteso |
| M16 | Audit npm | Controlli superati |
| M17 | Build di sviluppo | Release non pubblicata |

La validazione dell'importazione
è implementata principalmente in:

www/js/state-storage.js

Il limite dimensionale del contenuto
è configurato mediante:

BC_IMPORT_MAX_BYTES

Il valore rilevato nei sorgenti è:

64 * 1024 * 1024

Il controllo utilizza la lunghezza
della stringa JavaScript ricevuta.

Non interpretarlo automaticamente
come una misurazione esatta
della dimensione binaria del file.

Il controllo della profondità
rifiuta valori superiori a 64.

Il protocollo non sostituisce
un audit di sicurezza completo.

## 25. Gruppo N — Prestazioni e stabilità

### Obiettivo

Verificare la reattività
e individuare regressioni evidenti.

| ID | Test | Risultato atteso |
|---|---|---|
| N01 | Avvio applicazione | Nessun rallentamento anomalo |
| N02 | Cambio schermata | Interfaccia reattiva |
| N03 | Cambio armata | Nessun blocco |
| N04 | Modifica caratteristiche ripetuta | Aggiornamenti coerenti |
| N05 | Modifica esperienza ripetuta | Aggiornamenti coerenti |
| N06 | Gestione più fotografie | Stabilità accettabile |
| N07 | Archivio con più armate | Nessun errore bloccante |
| N08 | Esportazioni consecutive | Nessun degrado evidente |
| N09 | Utilizzo prolungato | Nessun blocco anomalo |
| N10 | Background e ritorno | Ripristino corretto |
| N11 | Chiusure e riaperture ripetute | Dati conservati |
| N12 | Compilazione con cache | Funzionamento corretto |

Registrare, quando possibile:

- Tempo di avvio.
- Tempo di cambio armata.
- Tempo di esportazione.
- Tempo di compilazione Gradle.
- Dimensione APK.
- Dimensione del backup JSON.
- Numero di fotografie.
- Numero di armate.

Confrontare risultati ottenuti
in condizioni simili.

Non utilizzare singole misurazioni
come prova definitiva
di un miglioramento prestazionale.

## 26. Smoke Test rapido

Dopo una modifica circoscritta
eseguire almeno:

- [ ] Avvio applicazione.
- [ ] Visualizzazione armata precedente.
- [ ] Creazione armata di prova.
- [ ] Modifica di un valore.
- [ ] Cambio armata.
- [ ] Verifica rating.
- [ ] Salvataggio.
- [ ] Esportazione JSON.
- [ ] Chiusura e riapertura.
- [ ] Conservazione dati.

Aggiungere sempre i test specifici
della funzionalità modificata.

Il superamento dello Smoke Test
non equivale al superamento
dell'intero Regression Test.

## 27. Test specifici per tipologia di modifica

| Modifica | Gruppi prioritari |
|---|---|
| CSS | K, N |
| Rating | D, E, F |
| Battaglie | E, F, C |
| Tutorial | D, K |
| Fotografie | C, G, H, I |
| Persistenza | C, D, G, H, I, M |
| Importazione JSON | C, H, I, M |
| Esportazione PDF | I, J |
| Plugin Android | A, B, I, J |
| Dipendenze Capacitor | A, B, C, J, K |
| Service Worker | C, L, M |
| Workflow APK | A, B, M |
| Workflow Pages | A, L, M |

La tabella indica i gruppi prioritari.

Non esclude la necessità
di verificare altri componenti
quando esistono dipendenze.

## 28. Regression Testing completo

Il Regression Testing deve essere eseguito:

- Prima della Stable Release.
- Dopo modifiche architetturali significative.
- Dopo aggiornamenti principali di Capacitor.
- Dopo modifiche critiche alla persistenza.
- Dopo modifiche importanti all'infrastruttura.

La sequenza raccomandata è:

1. Preparazione dei backup.
2. Identificazione del commit candidato.
3. Validazione automatica.
4. Compilazione APK.
5. Verifica firma e checksum.
6. Aggiornamento Android.
7. Verifica conservazione dati.
8. Collaudo funzionale.
9. Collaudo della persistenza.
10. Collaudo delle esportazioni.
11. Collaudo Web e PWA.
12. Verifica sicurezza.
13. Verifica stabilità.
14. Registrazione dei risultati.
15. Valutazione delle anomalie.
16. Decisione di rilascio.

## 29. Gestione delle anomalie

Quando un test fallisce:

1. Registrare l'identificatore del test.
2. Registrare il risultato atteso.
3. Registrare il risultato effettivo.
4. Acquisire screenshot o log.
5. Identificare il commit.
6. Classificare la gravità.
7. Verificare la riproducibilità.
8. Individuare i componenti coinvolti.
9. Applicare una correzione circoscritta.
10. Ripetere il test fallito.
11. Ripetere i test correlati.

Non proseguire con operazioni distruttive
quando è stata rilevata
una possibile perdita di dati.

## 30. Modello di risultato del test

```text
Test ID:
Data:
Commit SHA:
Versione:
Piattaforma:

Condizioni iniziali:

Procedura eseguita:

Risultato atteso:

Risultato effettivo:

Esito:
PASS / FAIL / BLOCKED / NOT RUN / N/A

Gravità:
P0 / P1 / P2 / P3

Evidenze:

Note:
```

## 31. Modello di riepilogo sessione

```text
REGRESSION TEST REPORT

Data:
Branch:
Commit SHA:
Workflow Run:
Version Code:
Version Name:

Dispositivo Android:
Versione Android:
Browser:
Formato archivio:

Test previsti:
Test eseguiti:
PASS:
FAIL:
BLOCKED:
NOT RUN:
N/A:

Anomalie P0:
Anomalie P1:
Anomalie P2:
Anomalie P3:

Backup verificato:
Firma verificata:
Checksum verificato:

Decisione:
GO / NO-GO

Note:
```

## 32. Criteri GO / NO-GO

### GO

La release può essere autorizzata quando:

- I test obbligatori sono stati eseguiti.
- Non sono presenti anomalie P0.
- Non sono presenti anomalie P1.
- Le anomalie P2 sono state valutate.
- I dati degli utenti sono preservati.
- La firma permanente è verificata.
- Il checksum APK è verificato.
- Gli audit npm sono superati.
- Il collaudo Android è superato.
- Il collaudo Web e PWA applicabile è superato.
- I backup sono disponibili.
- La documentazione è aggiornata.
- La destinazione della pubblicazione è autorizzata.

### NO-GO

La release deve essere sospesa quando:

- Si verifica perdita o corruzione dei dati.
- Il certificato APK non corrisponde.
- L'Application ID è errato.
- Il checksum non corrisponde.
- Gli audit obbligatori falliscono.
- L'applicazione non si avvia.
- Una funzionalità fondamentale non funziona.
- Sono presenti anomalie P0 o P1.
- Un test obbligatorio critico non è stato eseguito.
- La destinazione della pubblicazione non è verificata.

Un test critico BLOCKED
non deve essere considerato PASS.

## 33. Checklist finale di pubblicazione

- [ ] Commit candidato identificato.
- [ ] Backup armate verificato.
- [ ] Fotografie protette.
- [ ] Validazione automatica superata.
- [ ] Audit npm completo superato.
- [ ] Audit npm produzione superato.
- [ ] APK compilato.
- [ ] Firma permanente verificata.
- [ ] Application ID verificato.
- [ ] Version Code verificato.
- [ ] Checksum SHA-256 verificato.
- [ ] Aggiornamento Android verificato.
- [ ] Armate conservate.
- [ ] Fotografie conservate.
- [ ] Rating verificato.
- [ ] Battaglie verificate.
- [ ] Tutorial verificato.
- [ ] Persistenza verificata.
- [ ] Importazione verificata.
- [ ] Esportazione JSON verificata.
- [ ] Esportazione PDF verificata.
- [ ] Esportazioni native verificate.
- [ ] Web e PWA verificati.
- [ ] Aggiornamento PWA verificato.
- [ ] Funzionamento offline verificato.
- [ ] Anomalie critiche assenti.
- [ ] Documentazione aggiornata.
- [ ] Destinazione release verificata.
- [ ] Decisione GO registrata.

## 34. Riferimenti

- [README](../README.md)
- [Architecture](ARCHITECTURE.md)
- [Build & Deployment](BUILD.md)
- [Maintenance](MAINTENANCE.md)
- [Security](SECURITY.md)
- [Validazione automatica](../scripts/validate-code.cjs)
- [Workflow Android](../.github/workflows/build-apk.yml)
- [Workflow PWA](../.github/workflows/pages.yml)
- [Persistenza](../www/js/state-storage.js)
- [Bootstrap](../www/js/storage-bootstrap.js)
- [Image Storage](../www/js/image-storage.js)

## Evidenze di collaudo della Stable Release v97

Data: 4 dicembre 2026.

Release Candidate: 1.0.96.

Stable Release: 1.0.97.

Commit della Release Candidate:

a562e3ebc4cc1a202085d3de212480dfa9154d2a

Commit di produzione:

592bddf7afa3e4187b0f8aecb32c138a26b47c9c

Il confronto tra i due commit
non ha evidenziato differenze
nei contenuti dei file.

### Validazione automatica

| Controllo | Esito |
|---|---|
| Build APK #96 - Release Candidate | PASS |
| Deploy PWA #62 - Build di prova | PASS |
| Build APK #97 - Produzione | PASS |
| Firma permanente | PASS |
| Application ID | PASS |
| Version Code e Version Name | PASS |
| Checksum APK nel workflow | PASS |
| Publish Stable Release | PASS |
| Deploy PWA #63 - Produzione | PASS |
| Dependency Audit #4 | PASS |
| Audit npm completo | 0 vulnerabilità |
| Audit npm produzione | 0 vulnerabilità |

### Evidenze operative

Le sessioni di Regression Testing
sono state concluse con conferma dell'utente.

La decisione GO è stata autorizzata
il 4 dicembre 2026.

Sono stati confermati:

- Funzionamento della Release Candidate Android.
- Conservazione delle armate e delle fotografie.
- Disponibilità dei backup.
- Disponibilità del backup del Keystore.
- Collaudo Web e PWA.
- Assenza di anomalie critiche bloccanti.
- Autorizzazione alla pubblicazione.

Il collaudo operativo della Stable Release
Android e PWA è stato confermato dall'utente
dopo la pubblicazione.

Non tutti i singoli casi del protocollo
dispongono di evidenze individuali registrate.

Non attribuire automaticamente lo stato PASS
a ogni caso di test non documentato.

### Decisione finale

GO autorizzato.

Stable Release v97 pubblicata
e collaudata operativamente.

### Riferimenti

- [Build APK #96](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/47317014084)
- [Deploy PWA #62](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/47317033742)
- [Build APK #97](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/47319173813)
- [Deploy PWA #63](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/47319173831)
- [Dependency Audit #4](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/47319173871)
- [Pull Request #4](https://github.com/ghillinimarco-ai/lotr-bc-manager2/pull/4)
- [Stable Release v97](https://github.com/ghillinimarco-ai/lotr-bc-manager2/releases/tag/v97)

---


## 35. Stato del documento

Configurazione documentata:

main

Versione di riferimento: Stable Release v97 (1.0.97).

Data di riferimento: 4 dicembre 2026.

Il documento definisce il protocollo
di collaudo raccomandato.

La presenza di un test nel documento
non implica che sia già stato eseguito.

I risultati devono essere registrati
per ogni versione candidata.

Aggiornare il protocollo
quando vengono introdotte
nuove funzionalità o nuovi rischi.

---

[Indice del progetto](../README.md)

## Step 18.2 — Automated game-rule regression

Run `node scripts/test-rules.cjs` from the repository root. Tests execute the production advancement, recruitment and scenario APIs in an isolated Node VM with minimal browser stubs. Both APK and PWA workflows require this suite. It covers XP, bonus advancements, scenario dice and totals, reinforcement costs and selected company limits; it does not simulate browser UI, full persistence or native Android behavior.

## Step 18.3 — Campaign backup validation

Legacy backups without optional campaign fields remain supported. Portable imports validate battle IDs, scores, outcome, unit snapshots, events, rewards and active scenario data before committing the staged import. Malformed campaign data is rejected instead of silently discarded. Test with a valid round trip and a malformed copy, never the sole backup.

## Step 20–22 — Evidenze della candidata del 15 dicembre 2026

Commit applicativo collaudato: `8ddd312d13ad5798e59df08555743b8ace11b977`.

| Verifica | Esito |
|---|---|
| Build PWA #202 | PASS, validazione e 270/270 test automatici |
| Deploy PWA Test #69 | PASS, commit sorgente verificato |
| Collaudo Step 20 | 16/16, conferma dell'utente |
| Build APK #104, versione 1.0.104 | PASS, 270/270 test automatici |
| Audit npm completo e produzione | 0 vulnerabilità rilevate |
| Firma permanente, Application ID, versionamento, checksum | PASS nei log APK |
| Publish Stable Release della candidata | SKIPPED, come previsto |
| Collaudo Android Step 21 | 24/24, conferma dell'utente |

I 16 controlli Step 20 coprono compagnia standard, ricostruzione libera, conferma, salvataggi, import/export, ferite e tutorial. I 24 controlli Android coprono installazione sopra la versione precedente, dati e fotografie, automazione, battaglia e dopobattaglia, esportazioni native, offline, audio e tutorial. I risultati manuali sono dichiarati dall'utente; non sono disponibili evidenze individuali per tutti i casi.

Per la candidata storica, la decisione GO era ancora da registrare. Il GO esplicito per la candidata finale è stato ricevuto il 17 dicembre 2026. Per i futuri rilasci verificare disponibilità dei backup delle armate e della chiave di firma e autorizzazioni alla distribuzione dei contenuti multimediali. Non dichiarare conclusa la pubblicazione prima dei workflow su main e del successivo smoke test.

- [Build PWA #202](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/49645297259)
- [Deploy PWA Test #69](https://github.com/ghillinimarco-ai/lotr-bc-manager2-pwa-test/actions/runs/49645698272)
- [Build APK #104](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/49646430874)

## Step 22–24 — Accettazione finale del 17 dicembre 2026

| Verifica | Esito |
| --- | --- |
| Step 22: 12 sezioni PWA | 327/327 confermati dall'utente |
| Build APK #107 — 1.0.107 | PASS |
| Suite automatica | 318/318, nessun fallimento |
| Audit npm completo e produzione | 0 vulnerabilità rilevate |
| Firma, identità, versione, integrità | PASS nei log CI |
| Step 23.4: aggiornamento Android | 8/8 confermati, nessuna perdita di dati |
| Step 23.5: collaudo funzionale Android | 40/40 confermati dall'utente |
| Publish Stable Release | SKIPPED, candidata su branch di sviluppo |

Commit applicativo verificato: `19f606d05f9817cefcbcdacf4a4da2a633c65281`.
Evidenza CI: [Build APK #107](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/50039114157).
I controlli manuali sono dichiarati superati dal collaudatore; la suite automatica è verificata dai log GitHub Actions. I conteggi non rappresentano test necessariamente indipendenti né garantiscono copertura esaustiva.

La documentazione dello Step 24 non modifica l'applicazione. Prima della release verificare che la differenza dal commit candidato sia limitata alla documentazione; dopo il merge verificare nuovamente entrambi i workflow di produzione, il numero di versione effettivo, la firma e il checksum dell'APK, l'aggiornamento della PWA e un collaudo essenziale sul prodotto distribuito. Non dichiarare pubblicata la release fino al successo dei controlli.

## Step 25 — Release stabile v108 e accettazione in produzione (17 dicembre 2026)

- [Pull Request #11](https://github.com/ghillinimarco-ai/lotr-bc-manager2/pull/11) integrata su main dopo il GO esplicito dell'utente.
- Commit di produzione: `13744d9e3722861dbf977ef11be00b19d22cf40e`. Il confronto con il commit pre-release `25033ff03859498de4486ccbc6fb7ecae492d24a` non mostra differenze di contenuto; dalla candidata applicativa cambiano soltanto tre file documentali.
- [Release v108](https://github.com/ghillinimarco-ai/lotr-bc-manager2/releases/tag/v108), Android 1.0.108, Version Code 108.

| Verifica | Esito |
| --- | --- |
| [Build APK #108](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/50046525941) | PASS, Build and Sign APK e Publish Stable Release |
| [Deploy PWA #264](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/50046525972) | PASS, Build PWA e Deploy GitHub Pages |
| Suite automatica nei workflow di produzione | 318/318 APK e 318/318 PWA, stessa suite |
| Audit npm completo e produzione | 0 vulnerabilità rilevate |
| Firma permanente, Application ID e versione | PASS nei log CI, com.tuonome.lotrroster |
| Checksum SHA-256 | PASS in build e prima della pubblicazione |
| Commit PWA | `13744d9e3722861dbf977ef11be00b19d22cf40e` |
| Step 25.5: APK ufficiale | 8/8 confermati dall'utente |
| Step 25.5: PWA ufficiale | 8/8 confermati dall'utente |
| Step 25.6 | Chiusura documentale, nessuna modifica applicativa |

APK: download dalla release v108, installazione sopra 1.0.107, verifica versione, conservazione dati, avvio/interfaccia, battaglia e storico, esportazioni JSON/PDF, offline.

PWA: indirizzo di produzione, rilevamento e installazione aggiornamento, conservazione dati, nuova interfaccia, pulsante Tutorial a colori, avvio del tutorial, modifica e salvataggio della compagnia, riapertura offline.

Tutti e 16 i controlli sono stati confermati dall'utente il 17 dicembre 2026. I log dei workflow attestano le verifiche automatiche; non è stata eseguita una seconda verifica indipendente del file scaricato o del dispositivo dell'utente.

### Bilancio finale

- 327 controlli manuali PWA + 8 aggiornamento Android + 40 funzionali Android + 16 in produzione = 391 controlli manuali dichiarati superati.
- 318 test della suite automatica, superata anche nei due workflow di produzione.
- 709 verifiche nel riepilogo cumulativo, senza sommare le ripetizioni della stessa suite. I casi possono sovrapporsi e non costituiscono copertura esaustiva.

Stato: release v108 pubblicata e approvata; ciclo di rilascio concluso. Il tag di release e il commit di produzione restano immutati. Le modifiche documentali successive non richiedono una nuova build applicativa.

## Release v111 — aggiornamento del 17 dicembre 2026

- [Pull Request #13](https://github.com/ghillinimarco-ai/lotr-bc-manager2/pull/13) integrated into main; commit di produzione: `d504c9088c7ffbc2a1e7c0d9d0cd91f844de3d1c`.
- Candidata: `dfdaab284bd3c1547cc73647b34bad4f7ae5675a`; [Build APK #110](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/50088648990) riuscita; conferma generale del funzionamento Android e autorizzazione alla pubblicazione ricevute dall'utente.
- PWA Test #98, #99 e #100 riusciti; 25/25 controlli manuali confermati dall'utente (6 iscrizione, 14 PDF, 5 menu).
- [Build APK #111](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/50090151976) e [Deploy PWA #265](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/50090151861): PASS; 325/325 test automatici in entrambi i workflow, stessa suite; 0 vulnerabilità rilevate dai due audit npm.
- Version Code 111, Version Name 1.0.111, certificato permanente, Application ID e checksum SHA-256 verificati nei log; tag v111 corrispondente al commit di produzione.
- Stato: release pubblicata e definitivamente approvata in produzione il 17 dicembre 2026. Tutti e 5 i controlli manuali sul prodotto distribuito sono stati confermati dall'utente, distinti dai 25 controlli PWA della candidata.

### Collaudo finale sul prodotto distribuito — 5/5

Tutti i seguenti controlli sono stati confermati dall'utente il 17 dicembre 2026:

1. Aggiornamento APK alla versione 1.0.111 senza perdita di dati.
2. Aggiornamento della PWA ufficiale.
3. Corretta visualizzazione dell'iscrizione dell'Unico Anello.
4. Esportazione del nuovo PDF con fotografie su Android e PWA.
5. Corretta visualizzazione del menu compatto.

Riepilogo v111: 25/25 controlli PWA della candidata, 5/5 controlli finali in produzione e 325/325 test automatici (stessa suite nei workflow di compilazione), oltre alla conferma generale del funzionamento Android della candidata. Le verifiche manuali sono dichiarate superate dall'utente; non è stato svolto un secondo controllo indipendente del dispositivo o del file scaricato. I conteggi non garantiscono copertura esaustiva.

Stato: release v111 definitivamente approvata, ciclo di rilascio concluso. Nessuna modifica applicativa, al tag o agli artefatti distribuiti.

## Release Online v25 — accettazione finale del 21 dicembre 2026

- Candidata di sicurezza: `1cdc050ab265e72626ecad22e61a55d8f24df528`; [APK #24](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50906500477) e [PWA #36](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50906652567) riusciti.
- Produzione: `e1d44471bb95e3f7a6177315fc588bd2ece108c6`, differenze dei file rispetto alla candidata: zero. [APK #25](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50908034532) e [PWA #37](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50907884773): build e pubblicazione riuscite; [release v25](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/releases/tag/v25).
- Controlli automatici distinti (non duplicati tra workflow): 63/63 validazioni, 339/339 regole, 95/95 test online e 34/34 regole sicurezza backup su emulatore Firebase, totale 531/531. [Dependency Audit #5](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50907884791): zero vulnerabilità rilevate negli audit completo e produzione; firma permanente, Application ID, versione e checksum APK verificati.
- Correzione `plist` 5.2.2: [PR #40](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/pull/40), nessuna modifica applicativa o delle regole Firebase.
- Collaudo manuale confermato dall'utente: [Step 22](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/issues/38) 30/30, Step 23A 4/4, Step 23B 6/6; totale 40/40 nei tre cicli finali, non inteso come numero di scenari unici.

### Step 23B — 6/6 controlli in produzione

1. Aggiornamento APK 1.0.25 senza disinstallare, dati conservati.
2. Aggiornamento PWA ufficiale, menu, armate e account.
3. Backup e sincronizzazione online.
4. Battaglia online APK ↔ PWA.
5. Registrazione risultati, chiusura stanza e persistenza dati.
6. PWA offline e tutorial capitoli 8–9.

Esito: tutti e sei confermati da Marco; [issue #39](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/issues/39). Le verifiche manuali sono auto-dichiarate dall'utente e non costituiscono copertura esaustiva. Release definitivamente approvata e ciclo chiuso; tag v25, APK e PWA immutati. Prossima fase: Step 24, campagna online.
