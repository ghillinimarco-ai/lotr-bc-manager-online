# Step 24.10B — Configurazione e ciclo di vita dei turni
28/12/2026. Step 24.10A approvato (4/4 manuali). Riferimenti: specifiche A05–A08, F01 e roadmap 24.10A.
## Perimetro
- Solo campagne a turni: configurazione degli abbinamenti liberi/manuali/casuali e numero di battaglie per giocatore (1–20).
- Configurazione amministrativa in preparazione e attiva; apertura solo in stato attivo, con conferma esplicita, numero progressivo e copia immutabile della configurazione versionata.
- Una sola apertura simultanea, protetta da scrittura atomica di testata e turno, controllo concorrenza e regole server. Il nuovo regolamento vale per il turno successivo.
- Chiusura manuale del turno vuoto con motivazione, autore e data server; storico leggibile dai membri attivi anche in archivio. Nessun incontro o punto viene generato automaticamente.
- Consultazione dalla panoramica e gestione dedicata; nessun controllo di scrittura per giocatori non amministratori o osservatori.
- Il limite tecnico di 1000 turni e il limite configurabile 1–20 battaglie sono scelte conservative di questo sottopasso, rivedibili prima della release.
- Incontri ufficiali a turni, calendari, abbinamenti effettivi, gestione incompleti, notifiche e regole di chiusura campagna con turni aperti sono rinviati ai sottopassi C–F. Non avviare campagne reali sulla candidata.
## Sicurezza e CI
Nuovo percorso campaignTurnsV1: nessuna modifica alle regole dei percorsi preesistenti. Permessi verificati su emulatore, test SDK e accesso remoto, integrazione grafica a due client; suite completa per impatto trasversale. Regole remote generate: 257686 byte, 4458 residui rispetto a 262144; SHA256 c781e94d8e953ad3758711f463d7fec596e43688fd3809f05952ca1726f78dd6. Pubblicazione solo sul progetto isolato, dopo CI verde.
## Gate manuale
1. Creare o riaprire una campagna a turni in preparazione; aprire Gestione turni.
2. Salvare modalità Manuali, due battaglie; controllare opzioni Liberi e Casuali, limite 1–20 e assenza apertura in preparazione.
3. Con altro account giocatore (o osservatore) verificare Consulta turni, visibilità della configurazione e assenza dei moduli.
4. Avviare la campagna e aprire turno 1, con conferma esplicita; verificare numero, data, autore, configurazione V1 da entrambi gli account.
5. Modificare impostazioni a Casuali, tre battaglie; verificare immutabilità del turno 1 e assenza di apertura duplicata.
6. Chiudere il turno vuoto con motivazione, poi aprire il turno 2; verificare storico e nuova configurazione, da entrambi gli account.
7. Riaprire la schermata dopo ricarica e verificare persistenza; non vengono generati risultati o incontri.
8. Verificare che in campagna libera non compaia Gestione turni e che le funzionalità già approvate siano disponibili.
Nessuna pubblicazione ufficiale né APK. Fermarsi in attesa di approvazione B.
