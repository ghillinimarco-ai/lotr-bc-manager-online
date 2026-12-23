# Step 24.5B2-R1 — Navigazione battaglia di campagna
23 dicembre 2026: 24.5B2 approvato con riserva sul rientro dalla navigazione interna.
Il selettore Battaglia offline/online della app base intercettava il pulsante anche nel
motore isolato di campagna, dove la selezione ordinaria era disabilitata.
- Nei motori online ufficiali e amichevoli, Battaglia apre direttamente la stessa sessione;
  Panoramica, Eroi, Truppe e Storico non devono scollegare né ricreare la stanza.
- Il motore isolato non deve ripiegare sul motore offline se una stanza termina;
  per uscire si usa il pulsante esterno già presente nel contenitore campagna.
- Il selettore standard e le amichevoli offline restano invariati.
- Nessuna modifica alle regole Firebase, ai dati o alla produzione.

## Collaudo mirato (PWA di test)
1. In una battaglia ufficiale, da Panoramica generale tornare con Battaglia direttamente alla sala.
2. Da Gestione BC > Eroi / Truppe e da Storico tornare alla stessa sala, senza scelta offline/online.
3. Durante la partita ripetere il cambio scheda; verificare MVP, PV, timer e connessione condivisa.
4. Uscire con Esci e torna alle battaglie e rientrare; verificare il recupero sullo stesso dispositivo.
5. Ripetere nelle amichevoli online; verificare l'indipendenza di una amichevole offline.
