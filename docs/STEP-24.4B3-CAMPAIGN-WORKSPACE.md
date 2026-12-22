# Step 24.4B3 — Modalità campagna a pagina intera

Il fondatore ha approvato il collaudo funzionale delle amichevoli 24.4B2 e richiesto
una correzione di usabilità: la campagna deve essere una modalità dedicata, non
una finestra modale. La schermata del 24.4B2 su smartphone mostrava inoltre
quattro pulsanti senza testo nel motore isolato.

- Entrata dal menu esistente e ritorno alle armate personali. Il contenuto
  personale rimane montato ma non visibile né raggiungibile durante la campagna.
- Navigazione iniziale a tre sezioni (nomi provvisori): Panoramica campagna,
  Gestisci campagna, Battaglie. Inviti, partecipanti, iscrizioni e approvazioni
  nella gestione; sfide e amichevoli nella sezione Battaglie.
- In partita, la barra compatta dell'amichevole sostituisce la navigazione
  della campagna. Il motore occupa tutto lo spazio residuo, senza bordi del
  popup, altezza fissa o scorrimento esterno concorrente. Al termine ritorna
  alla sezione Battaglie della stessa campagna.
- Il motore mantiene il sandbox opaco, CSP, memoria temporanea e bridge
  multiplayer esistenti; i pulsanti testuali ripristinano l'accessibilità
  senza allentare la CSP per caricare immagini esterne.
- Il prototipo locale precedente rimane separato dal percorso cloud.
- Nessuna modifica alle regole Firebase o ai dati, nessun APK, nessun deploy
  GitHub Pages ufficiale. Collaudo PWA isolato su smartphone e tablet.

Controlli automatici: regressione completa e integrazione a due client con
viewport 390×844 e 1000×900, rientro alle armate, sezioni, iframe a larghezza
intera, unica area di scorrimento, etichette leggibili, sandbox invariato,
amichevoli offline/online e verifica integrità roster.
