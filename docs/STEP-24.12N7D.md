# Step 24.12N7D — collaudo incrociato finale della navigazione
N7C approvato da Marco (12/12). N7D verifica la proposta N7 prima dei tutorial 10–11.

- Libera/A turni: ascolto realtime delle proiezioni membri e metadati già leggibili. Solo un cambio effettivo del ruolo, proprietà, disponibilità delega o stato provoca la nuova verifica della vista. Nessuna scrittura aggiunta, nessuna nuova regola. La perdita del membro mantiene la procedura di revoca esistente. Una battaglia o equipaggiamento montato non viene interrotto per un semplice cambio di ruolo.
- Narrativa: il Worker non offre push sulle proiezioni; cambio sezione locale invariato; ogni ritorno in primo piano della vista di dettaglio effettua una singola lettura autenticata, senza polling. Ricarica e rientro verificano nuovamente. Bozze, form e battaglie non vengono sostituiti per un semplice ritorno in primo piano. Una lettura fallita nasconde il menu precedente e consente di riprovare o tornare alla home; nessuna ripetizione automatica di scritture.
- Le destinazioni obsolete restano risolte dal menu autorizzato; il fallback home delle notifiche è gestito. I controlli delle operazioni server rimangono invariati e autoritativi.
- Rotazione, scroll, focus e percorsi già approvati verificati dalla regressione. Nessun APK, produzione, Worker o regole Firebase modificati.

## Checklist manuale
1. Libera: giocatore vede Compagnia e Incontri, non Gestione; nessun doppione.
2. A turni: calendario in Incontri, impostazioni solo in Gestione autorizzata.
3. Fondatore con/senza compagnia, amministratore e osservatore: ruolo e menu corretti.
4. Due client Libera/A turni: nomina amministratore mentre l'altro è in Panoramica; Gestione compare.
5. Revoca amministratore con l'altro client in Gestione: rientro in Panoramica, controlli non più visibili.
6. Trasferimento proprietà: funzioni esclusive del fondatore visibili solo al nuovo proprietario.
7. Delega puntuale: Convalide compare e scompare dopo revoca/decisione; nessun autoapprovazione.
8. Espulsione/ritiro: ritorno sicuro alla home, niente accesso residuo.
9. Notifiche/inviti: collegamento a destinazioni canoniche, link narrativo e precompilazione corretti.
10. Narrativa: cambio ruolo su un altro client, ritorno in primo piano o Ricarica; aggiornamento menu e rientro sicuro. Nessuna interruzione di una battaglia o form al solo ritorno in primo piano.
11. Smartphone: rotazione, fila scorrevole, selezione visibile, ritorno e uscita coerenti.
12. Tablet: resa adattiva e ritorni, compresi sottomenù Gestione/Compagnia e lettura delle campagne concluse. Verificare anche focus via tastiera se disponibile.

In attesa di collaudo automatico, candidata isolata e successiva approvazione manuale. Non iniziare tutorial prima dell'approvazione.

## Esito 1 gennaio 2027 — candidata revisione 84
- Commit applicativo `b89759285c1f0bae34831dc61761712e82029d31`; main verificato invariato `916b8880dfcd4d6c040ca89614429f9ba4b3aee5`.
- [Workflow generale #218](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/53156682580): riuscito al primo tentativo. 2490/2490 controlli automatici numerati, inclusi 119/119 API narrative; 81/81 validazioni codice. Test grafico a due client (nomina/revoca mentre l'altro è in Gestione), test reflow, navigazione e diagnostica narrativa mobile (`N7D NARRATIVE ROLE REFRESH PASSED`) superati. Zero vulnerabilità npm. 113/113 controlli mirati locali; browser verificato via CI, non in locale.
- ZIP SHA256 `86404a7a1842d1e8a51966f9ce7a45d550709d185d549b882d793a2d3d63f858`, integrità verificata e service worker allineato al commit. Configurazione Firebase invariata.
- [PWA isolata](https://lotr-bc-campagne-test.artfulcardinal128.chatgpt.site/) revisione 84: pubblicazione riuscita. Nessuna modifica alla PWA di produzione, alle regole Firebase, al Worker o all'APK.
- Stato: in attesa dei 12 test manuali di Marco; non iniziare i tutorial 10/11 fino all'approvazione.
