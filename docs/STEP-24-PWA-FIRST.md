# Metodo di sviluppo — PWA-first (22/12/2026)

Approvato da Marco dopo il collaudo APK 1.0.26: ridurre le compilazioni Android e collaudare le modifiche ordinarie tramite PWA. Questo aggiornamento operativo prevale sulle precedenti istruzioni della roadmap che prevedevano una APK per ogni step; non modifica le 78 decisioni funzionali.

- Ramo feature/campaign-step24: CI PWA su modifiche applicative, tutti i test e audit; artefatto di anteprima, nessun deploy ufficiale. Collaudi manuali delle modifiche in ambiente PWA isolato; non usare un artifact ZIP come se fosse una PWA installabile via URL.
- Build APK soltanto su richiesta/ai nodi critici concordati: proposta 24.4 (persistenza e compagnie), 24.6 (battaglia, offline e dopobattaglia), 24.13 (collaudo generale e tutorial). Ulteriore APK se ci sono cambiamenti nativi, dipendenze Capacitor, firma, storage o regressioni specifiche Android. Niente APK a ogni modifica grafica.
- Necessaria origine web di anteprima separata per i futuri collaudi interattivi, con dati di prova isolati e configurazione Firebase controllata; nessun servizio a pagamento e nessuna pubblicazione/creazione di infrastruttura cloud senza accordo. Evitare stessa origine di produzione (storage locale condiviso).
- PWA ufficiale, main, release ufficiali APK e regole Firebase produzione restano protetti da autorizzazioni distinte. La CI di anteprima non effettua deploy.
- Step 24.1: APK candidata già approvata; nessuna modifica runtime della campagna, verifica PWA di build e regressione. Una verifica automatica non equivale a collaudo manuale su browser.
