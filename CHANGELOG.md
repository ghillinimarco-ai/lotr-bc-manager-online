
# LOTR Battle Company Manager — Changelog

Tutte le modifiche significative al progetto
LOTR Battle Company Manager saranno documentate
in questo file.

Il changelog è organizzato per versioni
e categorie di modifica.

La sezione Unreleased contiene le modifiche
non ancora distribuite come versione stabile.

Il versionamento Android utilizza
il numero di esecuzione del workflow Build APK.


## [Unreleased]

Nessuna modifica in attesa di pubblicazione.

---

## [Online v25 - 1.0.25] - 2026-12-21

[Release Android v25](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/releases/tag/v25) · [Build APK #25](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50908034532) · [PWA #37](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50907884773) · [Collaudo #39](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/issues/39).

- Account personali: registrazione, accesso, verifica email, recupero password, profilo, backup selettivi, ripristino come copie, sincronizzazione controllata e gestione dei conflitti, cancellazione account.
- Integrazione account nelle battaglie multiplayer mantenendo modalità ospite e dati locali. Menu laterale raggruppato, volume nelle impostazioni, tutorial capitolo 8 rivisto e nuovo capitolo 9 account.
- Correzione audit npm GHSA-rwwr-mcmf-whxp: override `plist` 5.2.2 senza downgrade di Capacitor 8.6.3; build #23 bloccata, candidata #24 e PWA #36 riuscite, bundle online localmente identico prima/dopo la patch.
- Release da main `e1d44471bb95e3f7a6177315fc588bd2ece108c6` identica per contenuti alla candidata; firma permanente, Application ID, versione 1.0.25 e SHA-256 verificati, APK e PWA pubblicati. 531/531 controlli automatici distinti e zero vulnerabilità rilevate nei due audit npm. Step 22: 30/30, Step 23A: 4/4, Step 23B: 6/6 in produzione, tutti confermati dall'utente. **Release v25 definitivamente approvata.**

---

## [Online v13 - 1.0.13] - 2026-12-19

[Release Android v13](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/releases/tag/v13) · [Build APK #13](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50501782143) · [PWA #19](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50397837437).

- Tutorial capitolo 8 — Battaglia online: 31 fumetti e 21 esercitazioni simulate, inviti QR/link, preparazione, scenario, turni, PV, dadi, schede, recupero, MVP, doppia conferma, salvataggio e ritorno alla preparazione. Il tutorial completo ora termina dopo otto capitoli. Nessuna richiesta a Firebase o alla fotocamera e nessuna modifica alle compagnie reali. Step 13: 12/12 controlli manuali confermati il 19 dicembre 2026; 437/437 controlli automatici superati. Release stabile pubblicata dal ramo main; 437/437 controlli automatici confermati anche nella build ufficiale, nessuna modifica applicativa rispetto alla candidata approvata. Step 14: 4/4 controlli in produzione confermati dall'utente il 19 dicembre 2026. Release v13 definitivamente approvata: 437/437 controlli automatici e 16/16 controlli manuali (453/453 complessivi).

---

## [Online v10 - 1.0.10] - 2026-12-18

Prima release stabile multiplayer completa. [Release Android v10](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/releases/tag/v10) · [Build APK #10](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50393661209) · [PWA #17](https://github.com/ghillinimarco-ai/lotr-bc-manager-online/actions/runs/50389961149).

- Battaglia offline e online accessibili dal sottomenu Battaglia.
- Stanze private 1 contro 1, con inviti tramite link, codice e scanner QR integrato; scelta della compagnia prima dell'ingresso.
- Preparazione sincronizzata, scelta scenario, vantaggi, punteggi per scenario, turni e cronometro condivisi.
- Dadi virtuali condivisi con animazioni anche per la selezione scenario; schede personali mantenute sul dispositivo.
- Riconnessione, recupero della stanza e ritorno alla preparazione online dopo l'uscita.
- Doppia conferma del risultato e MVP obbligatorio per ciascuna compagnia; chiusura dopo la registrazione di entrambi, protezione dalle registrazioni duplicate.
- Compatibilità PWA / Android, conservazione locale delle compagnie e modalità offline indipendente.
- Step 11: 30/30 controlli manuali confermati; 58/58 validazioni, 327/327 test regole, 44/44 test online e zero vulnerabilità npm nei workflow della candidata e della release. Firma permanente, Application ID, versione e checksum verificati; APK e SHA-256 pubblicati. Step 12: 6/6 controlli in produzione confermati dall'utente il 18 dicembre 2026. Release v10 definitivamente approvata: 429/429 controlli automatici e 36/36 controlli manuali.

---

## Storico della base offline (repository precedente)


## [v111 - 1.0.111] - 2026-12-17

Aggiornamento stabile: iscrizione dell'Unico Anello in Tengwar, esportazione PDF fantasy con fotografie e menu compatto adattivo.

- [Release v111](https://github.com/ghillinimarco-ai/lotr-bc-manager2/releases/tag/v111)

### Modifiche

- Fit the army action menu to its longest label instead of a fixed 330 px width. Preserve readable text, 40 px touch targets, viewport limits and vertical scrolling; prevent background previews from expanding the menu. Isolated Chromium layout checks at five viewport sizes and four menu states passed. PWA acceptance: 5/5 confirmed.

- Redesign the offline PDF export in the approved fantasy style (faction accents, gold double borders, serif headings, portrait cards). Replace obsolete rating breakdown with total rating, influence and gold; include hierarchy, Wanderers, injuries, pending advancements and canonical mounted display labels. Embed saved portraits and logos as deduplicated, export-only JPEGs (max 480 px); use a vector silhouette when no photo is present and the actual faction emblem when available. Preserve Android and browser export, paginate long details, use standard Flate compression where supported. Add regression coverage for sample/empty/large companies, images and compression. PWA acceptance: 14/14 confirmed; Android candidate approved by the user.

- Replace the invented base-theme rune outlines with the attributed One Ring inscription in Tengwar (Ssolbergj, CC BY-SA 4.0), joined into a gold strip and curved into the original crest/background rings. Preserve rendering guards, theme switching, custom logos, SVG animation hooks, offline operation and layout. Two regression checks. PWA acceptance: 6/6 confirmed.

### Verifiche e pubblicazione

- [Pull Request #13](https://github.com/ghillinimarco-ai/lotr-bc-manager2/pull/13) integrated into main; commit di produzione: `d504c9088c7ffbc2a1e7c0d9d0cd91f844de3d1c`.
- Candidata: `dfdaab284bd3c1547cc73647b34bad4f7ae5675a`; [Build APK #110](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/50088648990) riuscita; conferma generale del funzionamento Android e autorizzazione alla pubblicazione ricevute dall'utente.
- PWA Test #98, #99 e #100 riusciti; 25/25 controlli manuali confermati dall'utente (6 iscrizione, 14 PDF, 5 menu).
- [Build APK #111](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/50090151976) e [Deploy PWA #265](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/50090151861): PASS; 325/325 test automatici in entrambi i workflow, stessa suite; 0 vulnerabilità rilevate dai due audit npm.
- Version Code 111, Version Name 1.0.111, certificato permanente, Application ID e checksum SHA-256 verificati nei log; tag v111 corrispondente al commit di produzione.
- Stato: release pubblicata e definitivamente approvata in produzione il 17 dicembre 2026. Tutti e 5 i controlli manuali sul prodotto distribuito sono stati confermati dall'utente, distinti dai 25 controlli PWA della candidata.

---

## [v108 - 1.0.108] - 2026-12-17

Release stabile di Battle Company Manager.

- Version Code: 108
- Version Name: 1.0.108
- Commit di produzione: `13744d9e3722861dbf977ef11be00b19d22cf40e`
- Commit applicativo della candidata collaudata: `19f606d05f9817cefcbcdacf4a4da2a633c65281`
- [Release v108](https://github.com/ghillinimarco-ai/lotr-bc-manager2/releases/tag/v108)
- [Build APK #108](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/50046525941)
- [Deploy PWA #264](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/50046525972)
- [Pull Request #11](https://github.com/ghillinimarco-ai/lotr-bc-manager2/pull/11)
- Stato: pubblicata e approvata in produzione il 17 dicembre 2026.

### Riepilogo

- Automazione delle campagne, ferite, successione, avanzamenti, reclutamento, influenza e oro.
- Ricostruzione delle compagnie già avviate, protezione dei parametri dopo la conferma, configurazioni di cavalleria e Wanderers.
- Scenari personalizzati, archivio, criteri di punteggio, import/export e storico.
- Tutorial in sette capitoli con ambiente isolato e navigazione Avanti/Indietro/Esci.
- Interfaccia fantasy adattiva, pulsanti illustrati, Tutorial sempre a colori, popup e animazioni.
- Persistenza locale, backup JSON e PDF, aggiornamenti PWA, APK con firma permanente.

### Dettaglio delle modifiche


- Keep the illustrated Tutorial launch button in its original full color even when inactive. Preserve the existing muted treatment and selected-state styling on all four page tabs.

- Add a guided army rename step to chapter one in both standalone and full tutorials, immediately after faction selection. Use the actual army name field and normal change event, support Enter to commit, reject blank values during the task and advance only after a changed name. Include the demonstration army name in rewind checkpoints; leave real companies untouched. Bump chapter one to revision 8 only.

- Apply the overview navigation artwork's existing muted saturation and brightness to every inactive illustrated navigation button. Restore original colors for the selected page and while the tutorial chapter picker is open. Retain the selected outline and warning indicator.

- Derive legal mounted loadouts from faction promotion rules for Knight of Dol Amroth, Rohan Royal Guard and Rohan Outrider (including Paths of the Druadan). Keep canonical profile identifiers and granted base gear unchanged; show mounted names in roster, battle, PDF and promotion messages. Recognize authorized personal mount options at the existing base price even if reconstructed in an additional slot. Retain the cavalry-limit check and reject unrelated or duplicated mounts. Existing mounted saves require no migration. Add regression tests.

- Center standalone dialog actions and troop advancement confirmation buttons, including stat-improvement and promotion choices. Preserve full-width actions, close controls and long-label readability.

- Center operational modal field pairs and action rows, including the scenario D6 inputs, while preserving readable labels, existing lists and tutorial controls. Enforce a single battle-wide MVP across heroes and troops, with named confirmation before reassignment, unchanged state on cancellation, and a closing guard for legacy duplicate flags. Two regression checks.

- Keep tutorial spotlights and mascot placement steady while advancement shields and injury crosses pulse. Use the maximum unanimated layout size scaled to 114% around the current center, preserving true scrolling, resize and layout changes. Add a regression check.

- Simplify the visible campaign diary export label and remove the source spreadsheet filename from the overview footer, retaining data version/date and JSON export behavior.

- Stabilize tutorial dialog spotlights on visible dice controls, retain the chosen scene placement through layout changes and prevent overlapping outgoing dialog mascots. Correct mouth anchor and SVG stacking in both orientations. Compact manual D6 tiles to square buttons (six across on larger screens, three on narrow screens) without changing dice rules or tutorial guards. Two regression checks.

- Restyle the tutorial chapter picker with the fantasy dialog palette, gold primary action, faction-aware chapter tiles, readable completion states and themed progress bar. Preserve the existing responsive viewport, keyboard navigation, sandbox and lesson balloons. Add a regression check and align the shared dialog selector assertion with the PWA notice.

- Apply the shared faction-aware fantasy dialog theme to the PWA update notice, with gold primary action, responsive scrolling and accessible progress messages. Preserve its non-blocking position, deferral, storage verification and service-worker activation.

- Complete the illustrated Tutorial navigation tile using the approved tutorial.webp artwork, with the same responsive image treatment as the other navigation buttons, original accessible action and mandatory versioned offline caching. Retain the old icon if the artwork cannot load.

- Rename the battle countdown mode button from Rovescia to Timer and align the tutorial heading and mode detection. Countdown behavior remains unchanged.

- Complete the fantasy restyling of the overview and campaign chronicle: faction-aware dark surfaces, gold and steel trim, coordinated rating/influence/gold cards, command and recruitment panels, Wanderers, composition limits, rating chart, company list and notes. Style history statistics, rating chart, event accordion, results, filters and pagination while retaining their data and tutorial anchors. Preserve the existing faction banner artwork and locked/editable balance fields. One regression check.

- Use the four approved illustrated WebP navigation buttons instead of recreating their engraved plaques with CSS. Preserve the artwork aspect ratio, existing action selectors and accessible labels; indicate active state with faction-coloured glow, tone down the baked red overview when inactive, retain legality warning and cache all four assets offline. Two columns only on very narrow portrait screens.

- Refine the navigation tiles with integrated full-width engraved nameplates, gold detailing and a readable dark gradient. Original emblems may extend behind captions; explicit stacking keeps the lettering in front. Preserve faction accents, responsive layouts, navigation IDs and tutorial interactions.

- Extend the faction-adaptive fantasy design to hero and troop management cards, including extras and draft add cards. Hero sheets have double gold borders and ornamental headers; troop sheets use restrained steel trim. Coordinate photographs, stat cells, Might/Will/Fate, XP, equipment chips, protected fields and responsive sizing. Preserve all character interactions, injury/level indicators and tutorial anchors. Battle, overview and dialogue styling remain separate.

- Extend the fantasy visual theme to the battle board: faction-coloured dark timer, gold trim, start/end controls, complete/compact combat cards, counters, scenario and score panels. Scope CSS to the battle screen and retain gameplay logic, status indicators and tutorial selectors.

- Fix navigation emblem/label overlap after the fantasy header redesign. Allocate separate responsive rows for icons and labels, and place the special battle emblem inside the same bounded icon slot instead of positioning a fixed-size overlay. Preserve all navigation actions and tutorial anchors.

- Refresh the main navigation and army menu with the shared fantasy palette, gold trim, readable responsive controls and a decorated serif masthead. Rename the visible application to Battle Company Manager (browser, PWA, Android launcher and future release title). Preserve the application ID, package/storage keys, PWA scope, artifact names, navigation IDs and tutorial dialogues. Two regression checks.

- Hero advancement: keep one to four choices inline; move longer lists to a dedicated searchable submenu grouped by improvement category, retaining original option indices and independent choices per roll. Confirm a selection before returning to the main advancement popup; applying the result still uses the original rule validation. Update the tutorial target, permissions and chapter version. Three regression checks.

- Replace the shared virtual dice animation with native CSS 3D six-faced ivory dice, faction-coloured trays, independent tumbling, simulated bounces/recoil and animated shadows. Keep the actual random D6 outcome on the top face, reveal totals and enable confirmation only after 3000 ms (also with reduced motion). Reopening a cancelled launcher retains its uncommitted outcome. No new dependencies, no changes to manual input or tutorial permissions. Three regression checks.

- Fix blocked troop progression: preview the exact promoted profile and retained equipment against all company limits before offering choices. On a confirmed 4–5 with no available promotion, apply the existing Courage/Intelligence improvement (within caps), consume one advancement and preserve XP; no reroll. On 6 preserve the hero option. Recheck live eligibility before commit and retain rollback on failed saves. Based on Warrior Progression p.9 and Wargear Limits p.23 of Community Edition Beta 1.0; the blocked-promotion fallback is the combined interpretation of these rules.

- Unified fantasy-inspired styling for operational dialogs and nested windows: faction-responsive dark panels, gold frames and primary actions, responsive scrolling and accessible controls. Hero/troop advancement has dedicated title/ribbon, close button and manual dice grids retaining the original result selects. Tutorial interaction guards and spotlight targets follow the enhanced fields; dialogue bubbles and chapter picker styles are unchanged. Existing guided dice restrictions remain intact.

- Rewrite all seven tutorial chapters using the user's revised dialogue file; split lengthy explanations into separate balloons, retaining guided selectors and one action per task. Keep user-supplied full-course variants and casualty tasks. Remove Combat-only foundation restriction, set the full-course recruitment balance to exactly 15 influence, and switch to the rich history fixture inside the existing sandbox for chapter 7. Use the actual active step for injury/recruitment/history guards after dialogue insertion. Update tutorial menu and regression checks.

- Fix tutorial chapter picker clipping on short mobile viewports: use visual viewport bounds, safe-area padding, a scrollable panel and initial focus without scrolling. Replace fixed speech-bubble pointers with a responsive SVG tail anchored to the actual mascot mouth, including mirroring and animation. Preserve readable scrolling and navigation for long dialogues. No lesson text or guided actions changed.

- Restore permanent Armoury Wanderer purchases (9 influence or 70 gold, 70 rating, one per company) with transactional payment, company limits and persistence. Separate Against the Odds temporary hire, preserve permanent profile/photo/injury state, route casualties through the hero injury workflow, exclude from XP and upgrades. Update tutorial and regression checks.

- Draft Channeling heroes: choose the casting threshold separately, preserving spell identity/range and the existing 2+ minimum through the original casting value. No direct editing after confirmation. Remove the unsupported generic scenario free-advancement option and ignore legacy pending scenario bonus flags at battle completion. The 2nd Community Edition Beta 1.0 scenario section (printed pp. 74–93) supports specific rewards, including Rescue's +1 XP, not free advancement rolls. Keep existing scenario rewards and backward-compatible backup validation. Three regression tests.

- Overview on all device sizes: compact rating, influence and gold tiles; full-width command and recruitment sections with wide buttons; preserve draft balance controls. Replace legacy gold DOM injection with direct rendering and update the company, aftermath and recruitment tutorial targets. New candidate requires targeted UI retest.

- Extend background music rotation to five bundled tracks, including Brano (4) and Brano (5), preserving random initial playback and existing audio controls. Add a playlist and asset regression check.

- Move the Vault Warden Team label directly beneath the troop name and emphasize it on both members' cards.

- Remove the base wargear slot counter in confirmed companies. Replace the disabled skip-next-match checkbox with a full-width conditional absence notice on hero and troop cards, preserving manual reconstruction controls. Update character and aftermath tutorials and regression tests.

- Protect base profile, command rank, starting wargear, influence, gold, wanderer selection, skip flag, manual character removal and roster reset outside the reconstruction draft. Preserve paid equipment, automatic succession, injury and rating advantage workflows. Existing/reconstructed wanderers and skip status expire after the next completed battle; no additional own wanderer advantage while one is already assigned. Remove legacy gold rollback that could overwrite legitimate changes. Update tutorial and regression checks.

- Protect permanent character advancement outside an unconfirmed existing-company reconstruction: read-only stat modifiers, Might/Will/Fate, XP, special/minor rules, company upgrades, spells, heroic actions and manual injury/kit slots. Preserve first Path selection for heroes that have none, normal advancement and injury workflows, and paid equipment. Update character tutorial and its spotlight target. Four regression tests.

- Rename the personal reconstruction option to “Battle company già avviata” throughout the UI and tutorial. Restrict manual add hero/troop cards and their action handlers to the unconfirmed reconstruction draft. Two regression tests.

- Personal company selector: move the reconstruction option below all faction groups in both alignments, spanning the responsive grid without shifting other groups. One regression test.

- Personal battle company reconstruction: choose a Good or Evil reference faction, prepare an empty roster with free models, equipment and existing progress, assign historical XP without triggering advancements, promote troops without dice, block battles until irreversible confirmation and check composition limits. Per-army persisted draft state and company tutorial explanation. Six regression tests.

### Added

- Campaign history: collapsible company events, closed by default, visible event count, remembered open state per army during the session, pagination preserved and automatic expansion during the campaign tutorial. Two regression tests.

- Pre-release: defer normal end-of-battle writes until XP, influence, scenario rewards, injuries and history are complete; restore the pre-close army on a failed final save or calculation. Queue success messages and level-up notices until commit. Keep validated tutorial in-memory path. Four regression tests.

- Step 19.7 accepted: remove retired tutorial lesson array, old action dispatch and permissive guard branches, obsolete direct manual troop promotion UI and handler, and old fixed rating/injury tutorial restrictions. Preserve shared mascot, positioning, checkpoint and chapter runtime. Regression assertions updated.

- Fix tutorial Show/Mostra restoring a hidden mascot scene for the same dialog target. Make fallback navigation stable when no scene can be placed, preventing a MutationObserver remove/add loop. Two regression tests exercise the real synchronization function.

- Tutorial navigation: Avanti, Esci on the left, and chapter-local Indietro with in-memory sandbox checkpoints, rollback of roster, battle timer, influence, XP, history and UI state. Live dialog chains rewind to the opening task; future checkpoints discarded. Navigation remains available in dialog and hidden-mascot states. Four regression tests.

- Fix full-course recruitment confirmation deadlock by detecting the actual increase in occupied company slots instead of a fixed troop-array length. Promotion completion likewise uses relative model counts. Add regression coverage for both standalone and progressive recruitment rosters.

- Step 19.7: continuous seven-chapter course using one isolated company, guided Minas Tirith and Combat founding, actual casualty steps, demo XP/influence preparation, real sandbox history and events, independent chapters retained. Two regression tests. Legacy engine code retained pending end-to-end verification.

- Step 19.6: enable chapter 7 with isolated campaign history, interactive detail expansion, pagination and victory filtering, statistics and rating explanations, and read-only diary/backup guidance. Two regression tests.

- Step 19.5: enable chapter 6, guided recruitment with D6 4 boosted to 6, Special Chart result 3, real reinforcement selection, influence accounting and roster limits in isolated demo company. Two regression tests.

- Step 19.4B: enable chapter 5 with guided troop D6 promotion, Path selection and hero 2D6 advancement using real procedures and isolated demo data. Fixed practice rolls only; two regression tests.

- Step 19.4A: enable chapter 4 with guided troop injury, one-influence treatment, hero leg injury and post-battle explanations using isolated demo data and real injury procedures. Two regression tests.

- Remove direct Promote to Hero button from normal troop cards; block direct promotion handler outside the isolated legacy tutorial. D6 advancement promotion remains available. Legacy tutorial compatibility retained until migration.

- Move the three custom scenario tutorial explanations before the virtual dice exercise, keeping the scenario picker open and guarded; update stale chapter-version and sequence assertions.

- Step 19.3G: chapter 3 version 2 includes read-only explanations of custom scenario archive, editor, JSON exchange, role selection and configurable influence. Official dice exercise retained; custom choice disabled in guided picker and archive import blocked during tutorial. Three regression checks.

- Fix custom scenario dice launcher visibility against CSS display override; remove manual completion buttons and handlers from troop and hero advancement. Recruitment unchanged.

- Custom scenarios: hide dice controls on custom selection; configurable 3/5-outcome base influence rewards, strict greater-than-double threshold, backward-compatible defaults, live editor simulation, battle preview and history. Rating bonuses unchanged. Eight tests.

- Step 19.3F: play saved custom scenarios with attacker/defender role, validated guided scoring, independent scenario snapshots in active battle and history, backup validation; official rewards remain separate. Four regression tests.

- Step 19.3E: single scenario and whole archive JSON import/export, reuse Android native save/share, validate entire file before writing, skip identical entries and preserve conflicting entries as new copies. Eight regression checks.

- Step 19.3D: independent local scenario archive, create/edit/duplicate/delete, explicit overwrite and deletion protection, corruption and storage error handling. Eight regression tests. Battle use and file exchange follow in later steps.

- Step 19.3C: labeled scoring options, role-aware live score simulator and reset in custom scenario editor; fix obsolete picker regression assertion from 19.3B. Four new tests.

- Step 19.3B: responsive draft editor with scenario details, ending types, four scoring criterion types, role-specific maxima, validation and return to scenario picker. Drafts are not yet persisted or playable; official scenarios unchanged.

- Step 19.3A: versioned custom scenario data model, strict validation, role-specific fixed/progressive/cumulative/per-turn criteria, ending conditions, maximum PV and scoring helpers, JSON round-trip. No editor or archive activated yet.

- Remove duplicate scenario name below dice controls; the dropdown remains the single display of the selected scenario.

- Simplify scenario selection for normal play and tutorial: display only the chosen scenario name, and place the virtual dice button after manual dice confirmation. Keep scenario objectives and scoring in the battle view.

- Restore external animated mascot balloons for battle dialog lessons; fix short-target visibility calculation and retry PV scroll after layout settles.

- Step 19.3: separate battle start into rating, advantage, virtual dice and scenario confirmation exercises with mascot guidance in the actual dialogs; scroll to PV section; highlight entire Might counter while restricting edits to minus button.

- Step 19.3: highlight Inizio battaglia rather than the timer; separate selecting victory points and confirming them; immediately enable guided task controls without requiring Prova, retaining selective locks and optional dismissal of the instruction balloon. Two regression checks.

- Fix chapter 3 Might exercise: avoid local variable shadowing of battle counter helper and detect the temporary Might value directly, including zero. Add regression check.

- Step 19.3: standalone battle and scenarios tutorial, guided rating advantage, official scenario selection, virtual dice, battle counters, MVP and score transfer. Scenario dice now apply results before confirming scenario.

- Fix premature company lock during automatic preset initialization; capture baseline after roster setup, keep manual rename protected, and revise overwrite warning. Two regression tests.

- Hide history tab before company selection. Protect existing and modified companies against faction overwrite, retaining pristine faction exploration; persistent lock and five regression checks.

- Tutorial faction selection: allow the picker’s internal change event only during the faction task, and scope the preset selection cache to the current army so repeated sessions load troops correctly. Two regression checks.

- Guided tutorial: default-deny interaction guard, retain spotlight after Prova, permit only task targets and explicitly configured dialog controls, and block unrelated pointer, keyboard and form input. Six regression checks.

- Foundation dialog: dynamically remove already assigned characters from the other rank selectors and restore them when released; keep final duplicate validation. Applies to normal play and tutorial. Five regression checks.

- Step 19.2 fix: suspend tutorial spotlight during real dialogs, restore focus after dismissal, and integrate foundation success into the lesson instead of showing a duplicate popup.

- Step 19.2: activate standalone company and character lessons with real foundation, rename exercises, sandbox fixtures and completion tracking. Legacy full tutorial remains available during migration.

- Step 19.1D: separate tutorial completion storage, per-chapter version status and progress indicator; seven regression checks. Fix cross-realm fixture catalogue assertion.

- Step 19.1C: seven deterministic, isolated tutorial fixtures using production unit constructors, with injuries, pending advancements, recruitment funds and sample campaign history; nine regression checks.

- Step 19.1B: responsive tutorial chapter picker and modular chapter catalogue; full legacy tutorial accessible, individual chapters marked in preparation until their fixtures and lessons are migrated.

- Step 19.1A: isolated in-memory tutorial sandbox, original database restored on exit, demo saves bypass durable storage; four regression checks. Existing guided tutorial retained.

- Icona pergamena per la scheda Storico, inclusa nella cache offline PWA.

- Step 18.5: paginated campaign history (12 entries per page), result filter, responsive two-column tablet layout and bounded rating chart preserving extrema; five automated regression tests.

- Step 18.4: regression checks for company composition exceptions and fix for inherited scenario names in scoring.

- Step 18.3: strict validation of optional campaign backup fields before import, defensive history rendering, and nine automated regression cases. Legacy backups remain supported.

- Step 18.2: automated rule regression suite in Node.js, required by APK and PWA workflows.

- Step 17.2: grafico rating per battaglia, cronologia reclutamenti automatici, promozioni e perdite definitive da ferite, esportazione separata del diario JSON via browser e Android.

- Step 17.1: storico per armata con registrazione automatica delle battaglie concluse, esito, scenario, durata, rating, XP e influenza effettivi, MVP, modelli fuori combattimento e avanzamenti; nuova scheda Storico e statistiche aggregate.

- Step 16: riscatto guidato dell'equipaggiamento gratuito con prezzi influenza e capacità verificati, promemoria Fortify Spirit nella scheda battaglia e recupero Might di The Last Stand su conferma dell'eliminazione.

- Scenario personalizzato selezionabile solo dal menu manuale, senza obiettivi, regole o avanzamenti bonus; punteggi ed esperienza ordinaria invariati.

- Step 16.3: ricompense scenario persistenti, Rendezvous e Vantage Point con modificatori gratuiti, XP Rescue e influenza Baggage Train, Fortify Spirit come promemoria temporaneo e riscatto manuale dell’equipaggiamento Scavenge.

- Step 16: schede riassuntive dei 18 scenari, criteri PV selezionabili per entrambe le compagnie, somma automatica e trasferimento esplicito al punteggio partita; promemoria ricompense specifiche.
- Panoramica: nomi del Leader e dei due Sergenti al posto dei contatori.

- Step 16 (prima fase): selezione manuale o con due D6 dei 18 scenari, riepilogo durante la battaglia e registrazione manuale degli avanzamenti bonus separati dagli XP. Punteggi e ricompense specifiche restano manuali.

- Avanzamenti di truppe ed eroi ogni 5 XP, con avanzamenti pendenti persistenti.
- Tabelle di promozione e Heroic Paths della 2nd Community Edition (Beta 1.0).
- Promozione a eroe con scelta del Path, limiti delle caratteristiche, regole speciali e incantesimi.
- Dadi virtuali animati per avanzamenti, ferite e tiri aggiuntivi, in popup dedicati.
- Conferma automatica del tiro con Usa risultati; inserimento manuale sempre disponibile.
- Avvisi centrali per ferite e avanzamenti pendenti e celebrazioni dorate.
- Restrizioni On Their Own Path sulle schede e nel motore degli XP.

### Changed / Fixed

- Special Chart: passaggio diretto dopo un 6 naturale, scelta dei rinforzi speciali nella schermata del risultato e rimozione della riconferma Vault Warden; titolo Limiti della compagnia.

- Reclutamento: scelta diretta della configurazione nel risultato, conferma unica e Special Chart separata; gerarchia e reclutamento integrati nelle tessere della panoramica.

- Rating degli avanzamenti e upgrade di compagnia allineato alle soglie implementate.
- Conservazione degli equipaggiamenti compatibili durante le promozioni.
- Audit degli incantesimi migliorati e aggiornamento del tutorial.
- Opzioni di avanzamento leggibili per esteso; pulsanti dadi virtuali accanto alla gestione manuale nelle schede di avanzamento.
- Conferma unica dei due tiri degli eroi; rimosso il rilancio volontario nel popup dei dadi.
- Compilazione automatica PWA sul branch di sviluppo, senza deploy di produzione.

### Validation

- Build APK #101 e Deploy PWA #80: superati sulla candidata precedente alle ultime rifiniture.
- Collaudi funzionali di truppe, eroi, eccezioni e Android confermati dall'utente.
- Ultime modifiche ai dadi virtuali collaudate nella PWA dall'utente.
- Candidata applicativa `8ddd312d13ad5798e59df08555743b8ace11b977`, 15 dicembre 2026.
- Build PWA #202 e PWA Test #69: superate, stesso commit sorgente.
- Step 20: 16/16 controlli funzionali confermati dall'utente.
- Build APK #104 (1.0.104): superata; 270/270 test automatici, audit npm completo e produzione con 0 vulnerabilità rilevate, firma permanente, identità, versione e checksum verificati.
- Step 21: 24/24 controlli Android confermati dall'utente.
- La precedente candidata del 15 dicembre rimase sul branch di sviluppo fino al completamento dei collaudi e all'autorizzazione del 17 dicembre.

- Candidata definitiva del 17 dicembre 2026: commit applicativo `19f606d05f9817cefcbcdacf4a4da2a633c65281`.
- [Build APK #107](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions/runs/50039114157): PASS; Version Code 107, Version Name 1.0.107; 318/318 test automatici, audit npm completo e produzione senza vulnerabilità rilevate, firma permanente, Application ID e checksum verificati. Pubblicazione stabile SKIPPED, come previsto sul branch di sviluppo.
- Step 22: 327/327 controlli di accettazione PWA in 12 sezioni confermati dall'utente, con successiva correzione grafica circoscritta del pulsante Tutorial verificata prima dell'APK.
- Step 23.4: 8/8 controlli di installazione e aggiornamento Android confermati dall'utente, senza perdita di dati.
- Step 23.5: 40/40 controlli funzionali Android confermati dall'utente.
- Step 24: candidata approvata; documentazione pre-release consolidata. Nessun cambiamento a codice applicativo, dipendenze, firma o workflow di compilazione.
- Step 25.1–25.2: GO esplicito dell'utente; PR #11 integrata su main, commit `13744d9e3722861dbf977ef11be00b19d22cf40e`, codice applicativo invariato.
- Step 25.3: Build APK #108 e Publish Stable Release riusciti; Version Code 108, Version Name 1.0.108, certificato permanente, Application ID e checksum SHA-256 verificati nei log; audit npm senza vulnerabilità rilevate.
- Step 25.4: Deploy PWA #264 riuscito; service worker versionato con il commit di produzione. Suite automatica 318/318 in entrambi i workflow.
- Step 25.5: 16/16 controlli essenziali di produzione confermati dall'utente (8 Android, 8 PWA), incluso aggiornamento senza perdita di dati.
- Step 25.6: chiusura documentale v108. Riepilogo: 391 controlli manuali (327 + 8 + 40 + 16) confermati dall'utente e 318 test automatici (709 complessivi, senza sommare le ripetizioni CI). Non è una misura di copertura esaustiva o di casi necessariamente indipendenti.

### Known limitations

- Gli Step 12–20 sono implementati; la copertura automatica e i collaudi eseguiti non garantiscono tutte le combinazioni di fazioni, equipaggiamenti e dispositivi.
- MP3 e MP4 non sono inclusi nella cache offline della PWA.
- Nessuna nuova regola di congedo volontario; rimozione in campagna tramite gli esiti implementati.
- Le modifiche manuali dei parametri permanenti sono disponibili esclusivamente prima della conferma della compagnia già avviata.

---

## [v99 - 1.0.99] - 2026-12-05

Aggiornamento correttivo della Stable Release.

Version Code: 99

Version Name: 1.0.99

Commit: 788a61dbe35fd2e0bc047daa4cbd628458411981

Release: https://github.com/ghillinimarco-ai/lotr-bc-manager2/releases/tag/v99

### Fixed

- BUG-001: corretti i simboli Unicode dei pulsanti
  Salta e attivazione audio del video introduttivo.
- BUG-002: corretta la sovrapposizione dell'icona
  Battaglia al menu mediante isolamento dei livelli CSS.
- BUG-003: resa opaca la barra di stato Android
  durante lo scorrimento, senza modificare la PWA.

### Validation

- Build APK #98 di prova: PASS.
- Build APK #99 di produzione: PASS.
- Deploy PWA #64: PASS.
- Firma permanente verificata.
- Checksum SHA-256 verificato.
- Audit npm: zero vulnerabilità rilevate.
- Collaudo Android e PWA confermato dall'utente.

---

## [v97 - 1.0.97] - 2026-12-04

Prima Stable Release dell'applicazione completamente riorganizzata.

Periodo di sviluppo: 26 novembre - 4 dicembre 2026

Branch di produzione: main

Version Code: 97

Version Name: 1.0.97

Commit: 592bddf7afa3e4187b0f8aecb32c138a26b47c9c

Release: https://github.com/ghillinimarco-ai/lotr-bc-manager2/releases/tag/v97

PWA: https://ghillinimarco-ai.github.io/lotr-bc-manager2/

Stato: Stable Release pubblicata e collaudata.

Decisione di rilascio: GO autorizzato il 4 dicembre 2026.


### Sintesi

Riorganizzazione progressiva dell'applicazione
originariamente contenuta in un documento HTML monolitico.

Introduzione di moduli applicativi,
ottimizzazione della persistenza,
miglioramento delle prestazioni,
esportazioni native Android,
firma permanente degli APK,
aggiornamento della PWA
e consolidamento dell'infrastruttura GitHub Actions.

---

## Added — Funzionalità e componenti aggiunti

### Architettura

- Separazione dei fogli di stile dal documento HTML.
- Introduzione di moduli JavaScript dedicati.
- Separazione dei dati applicativi.
- Separazione delle risorse grafiche.
- Organizzazione delle funzionalità
  in componenti più facilmente manutenibili.
- Introduzione di un bootstrap applicativo.
- Caricamento sequenziale dei moduli.
- Promise BCBootReady per l'inizializzazione.
- Gestione diagnostica degli errori di avvio.

### Moduli applicativi

Introduzione dei seguenti file JavaScript
nella struttura modulare consolidata:

- app.js
- battle.js
- battle-extensions.js
- cards.js
- company-init.js
- database.js
- faction-icons.js
- graphics-effects.js
- image-storage.js
- images-bene.js
- images-male.js
- images-lupo.js
- interface-guards.js
- mfw-ui.js
- native-export.js
- navigation.js
- pdf.js
- photo.js
- post-battle.js
- pwa-update.js
- rating.js
- render.js
- roster-extensions.js
- save-local.js
- state-storage.js
- storage-bootstrap.js
- storage-ui.js
- tutorial.js

La modularizzazione mantiene
l'utilizzo di script JavaScript classici
con dipendenze condivise.

### Fogli di stile

Introduzione dei fogli di stile:

- styles.css
- css/navigation.css
- css/effects.css
- css/tutorial.css
- css/audio.css
- css/company.css
- css/tablet.css

Separazione delle responsabilità grafiche
e mantenimento dell'ordine di caricamento.

### Risorse grafiche

Introduzione di risorse dedicate:

- assets/images/bene.svg
- assets/images/male.svg
- assets/images/lupo.svg
- assets/images/tutorial-icon.png
- assets/images/tutorial-mascot.png

Riduzione delle risorse incorporate
direttamente nel documento HTML.

### Persistenza delle immagini

- Introduzione di un motore IndexedDB.
- Database lotr-bc-images.
- Object Store images.
- API BCImageStorage.
- API BCImageMigration.
- API BCImageURLs.
- API BCImageDisplay.
- API BCNewImages.
- Gestione dei riferimenti alle immagini.
- Ricostruzione delle fotografie.
- Gestione delle risorse immagine archiviate.
- Supporto alla migrazione delle immagini esistenti.

### Persistenza compatta

- Introduzione del formato lotr_bc_v3.
- Introduzione del flag lotr_bc_v3_active.
- Attivazione esplicita del formato compatto.
- Preparazione e verifica prima dell'attivazione.
- Conservazione dell'archivio precedente
  durante la procedura di migrazione prevista.
- Ricostruzione delle immagini durante il bootstrap.
- Snapshot persistenti.
- Archiviazione asincrona delle nuove immagini.
- API BCCompactDB.
- API BCCompactPersistence.
- API BCStorageRuntime.
- API BCStorageMaintenance.
- API BCStorageUI.
- Interfaccia Gestione archivio.
- Diagnostica dello stato di persistenza.
- Gestione delle operazioni pendenti.
- Gestione degli errori di archiviazione.
- Supporto a nuovi tentativi di archiviazione.
- Pulizia controllata delle risorse inutilizzate.

Il formato compatto è opzionale
e non deve essere considerato
automaticamente attivo per tutti gli utenti.

### Esportazioni native Android

- Introduzione del modulo native-export.js.
- Introduzione del plugin Java SaveDocument.
- Introduzione del sorgente MainActivity.java
  per la registrazione del plugin.
- Menu nativo di esportazione.
- Salvataggio dei documenti sul dispositivo.
- Selezione della destinazione Android.
- Condivisione nativa tramite Capacitor Share.
- Supporto ai documenti JSON.
- Supporto ai documenti PDF.
- Gestione delle operazioni annullate.
- Gestione dei file temporanei.
- Controlli sui nomi dei file.
- Gestione degli errori di esportazione.

### PWA

- Cache applicativa versionata.
- Elenco delle risorse necessarie offline.
- Versionamento del Service Worker
  mediante SHA del commit GitHub.
- Introduzione del PWA Update Manager.
- Rilevamento delle nuove versioni.
- Attivazione controllata degli aggiornamenti.
- Possibilità di rinviare un aggiornamento.
- Verifica dello stato dell'archivio.
- Controllo delle operazioni pendenti.
- Verifica della presenza di altre finestre.
- Gestione delle cache obsolete.
- Protezioni per preservare i dati
  durante l'aggiornamento.

I file multimediali MP3 e MP4
sono esclusi dalla gestione offline
del Service Worker attuale.

### Compilazione e distribuzione

- Validazione automatica dei sorgenti JavaScript.
- Validazione degli script inline.
- Validazione dei file JSON previsti.
- Introduzione di scripts/validate-code.cjs.
- Introduzione di package-lock.json.
- Installazione mediante npm ci.
- Cache npm.
- Cache Gradle.
- Firma permanente degli APK Release.
- Versionamento automatico Android.
- Verifica automatica dell'integrità APK.
- Verifica del certificato SHA-256.
- Verifica del numero di firmatari.
- Verifica dell'Application ID.
- Verifica del Version Code.
- Verifica del Version Name.
- Generazione del checksum SHA-256.
- Distribuzione di APK e checksum come artifact.
- Pubblicazione delle release da main.

### Audit delle dipendenze

- Introduzione del workflow Dependency Audit.
- Audit completo delle dipendenze npm.
- Audit delle dipendenze di produzione.
- Esportazione dei report JSON.
- Esportazione dell'albero delle dipendenze.
- Audit automatico settimanale delle dipendenze.
- Validazione bloccante dei risultati diagnostici.
- Registrazione dei codici di uscita.
- Conservazione dei report diagnostici.
- Verifica dell'integrità dei manifest npm.
- Introduzione degli audit bloccanti
  nel workflow Build APK.

---

## Changed — Modifiche e ottimizzazioni

### Documento HTML

Riorganizzazione del file www/index.html.

Baseline iniziale documentata:

- Circa 8,1 MB.
- 4.789 righe.
- CSS incorporato.
- Dati applicativi incorporati.
- Immagini incorporate.
- Logica applicativa monolitica.

Configurazione consolidata:

- Circa 142 righe HTML.
- Collegamenti ai fogli di stile.
- Collegamenti agli script fondamentali.
- Bootstrap modulare.
- Risorse applicative distribuite
  in file dedicati.

La riduzione delle righe HTML
non rappresenta una riduzione equivalente
della dimensione complessiva dell'applicazione.

Il codice e le risorse sono stati
prevalentemente trasferiti
in componenti separati.

### Rendering

- Riorganizzazione delle responsabilità
  relative al rendering.
- Separazione delle schede delle unità.
- Separazione dei calcoli del rating.
- Separazione delle estensioni applicative.
- Introduzione di aggiornamenti incrementali
  per specifiche interazioni.
- Riduzione dei rendering completi
  quando non necessari.
- Mantenimento dei comportamenti di fallback.

### Prestazioni

- Ottimizzazione degli aggiornamenti
  delle caratteristiche delle unità.
- Ottimizzazione degli aggiornamenti XP.
- Ottimizzazione dell'interfaccia
  Might, Will e Fate.
- Gestione più circoscritta
  degli aggiornamenti dei punteggi.
- Ottimizzazione delle animazioni.
- Gestione delle attività periodiche
  della musica di sottofondo.
- Ottimizzazione della persistenza.
- Gestione più efficiente
  delle risorse immagine.

I miglioramenti prestazionali
devono essere valutati mediante collaudi.

Non sono dichiarate percentuali
di accelerazione senza misurazioni dedicate.

### Importazione ed esportazione

- Riorganizzazione delle funzioni
  di importazione JSON.
- Preparazione delle armate importate
  prima dell'inserimento nel database.
- Gestione degli identificatori duplicati.
- Gestione dei nomi duplicati.
- Normalizzazione dei dati importati.
- Esportazione portabile delle armate.
- Controllo dei riferimenti immagine.
- Integrazione delle esportazioni
  con le funzionalità native Android.

### Compatibilità Android

Migrazione da Capacitor 6 a Capacitor 8.

Configurazione consolidata:

| Componente | Versione |
|---|---|
| Capacitor Core | 8.6.3 |
| Capacitor Android | 8.6.3 |
| Capacitor CLI | 8.6.3 |
| Capacitor Filesystem | 8.1.6 |
| Capacitor Share | 8.0.3 |
| Node.js | 22 |
| Java | 21 |
| Gradle | 8.14.3 |
| Android Compile SDK | 36 |
| Android Target SDK | 36 |
| Android Minimum SDK | 24 |
| tar | 8.0.2 |

Le versioni effettive degli strumenti
non bloccati a una versione esatta
possono variare tra le compilazioni.

### Workflow Android

- Aggiornamento dell'ambiente Node.js.
- Aggiornamento dell'ambiente Java.
- Aggiornamento delle GitHub Actions.
- Configurazione della cache npm.
- Configurazione della cache Gradle.
- Utilizzo delle dipendenze bloccate.
- Generazione dinamica del progetto Android.
- Integrazione dei sorgenti Java personalizzati.
- Generazione automatica delle icone.
- Sincronizzazione Capacitor.
- Compilazione APK Release.
- Firma permanente.
- Validazione automatica dell'APK.
- Limitazione della pubblicazione
  delle release APK al branch main.

### Workflow PWA

- Validazione automatica del codice.
- Preparazione separata del sito Web.
- Generazione automatica delle icone.
- Versionamento del Service Worker.
- Pubblicazione tramite GitHub Pages.
- Gestione delle esecuzioni concorrenti.


La compilazione PWA può essere eseguita sui branch di sviluppo.

La pubblicazione effettiva è consentita esclusivamente
dal branch main.

Il deploy di produzione è stato verificato con successo
il 4 dicembre 2026 mediante il workflow Deploy PWA #63.


---

## Fixed — Correzioni

Durante il percorso di refactoring
sono state affrontate regressioni
e incompatibilità relative a:

- Creazione delle armate.
- Selezione dell'armata attiva.
- Duplicazione delle armate.
- Avvio del tutorial.
- Importazione ed esportazione JSON.
- Integrazione dei moduli applicativi.
- Ordine di caricamento degli script.
- Aggiornamento dell'interfaccia.
- Persistenza dei dati.
- Gestione delle fotografie.
- Esportazioni native Android.
- Compilazione e configurazione dei workflow.
- Verifica del certificato di firma.
- Compatibilità delle dipendenze.

Il superamento dei collaudi intermedi
non sostituisce il Regression Testing finale.

---

## Security — Sicurezza

### Validazione dei dati

- Controllo della sintassi JSON.
- Validazione delle strutture importate.
- Controllo della complessità delle strutture.
- Controllo dei valori numerici.
- Controllo dei metadati dei backup.
- Rifiuto di proprietà non consentite.
- Protezioni contro Prototype Pollution
  durante l'importazione.
- Validazione dei riferimenti immagine.
- Controllo dei formati immagine ammessi.
- Validazione dei colori personalizzati.
- Limitazione dei valori grafici numerici.

### Protezione della persistenza

- Validazione delle strutture salvate.
- Controlli durante il bootstrap.
- Gestione degli errori di archiviazione.
- Attivazione verificata del formato compatto.
- Verifica della portabilità delle esportazioni.
- Controlli prima dell'aggiornamento PWA.

### Protezione della firma Android

- Introduzione della firma permanente.
- Utilizzo di Keystore PKCS12.
- Configurazione tramite GitHub Actions Secrets.
- Gestione temporanea del Keystore sul runner.
- Permessi restrittivi sul file temporaneo.
- Rimozione del materiale di firma temporaneo.
- Verifica del certificato atteso.
- Verifica del firmatario unico.
- Validazione dell'identità dell'applicazione.
- Verifica dell'integrità dell'APK.

### Protezione delle dipendenze

- Blocco delle versioni npm.
- Introduzione del lockfile.
- Verifica dei requisiti Node.js.
- Introduzione dell'audit diagnostico.
- Introduzione degli audit bloccanti.
- Migrazione a Capacitor 8.
- Override della dipendenza tar.
- Aggiornamento di tar alla versione 8.0.2.
- Eliminazione delle vulnerabilità npm
  rilevate durante la migrazione.

### Esito storico degli audit

Durante il percorso di migrazione:

| Configurazione | Vulnerabilità rilevate |
|---|---:|
| Capacitor 6 | Vulnerabilità presenti |
| Capacitor 8 iniziale | 1 alta |
| Capacitor 8 con override tar | 0 |

Gli audit finali della configurazione sperimentale
hanno rilevato zero vulnerabilità
sia nell'analisi completa
sia nell'analisi delle dipendenze di produzione.

Data di riferimento:

3 dicembre 2026.

Il risultato riguarda gli audit effettuati
durante la migrazione.

Non costituisce una garanzia permanente
di assenza di vulnerabilità.

### Protezione della distribuzione

- Separazione dei branch di lavoro.
- Compilazioni di prova isolate.
- Artifact Android verificati.
- Limitazione esplicita della pubblicazione
  delle release APK a main.
- Disabilitazione della persistenza
  delle credenziali di checkout
  nei workflow Android e Dependency Audit.

---

## Removed — Elementi rimossi o sostituiti

- Organizzazione monolitica del codice applicativo.
- Grandi blocchi CSS statici inline.
- Gran parte degli script applicativi inline.
- Gran parte delle risorse grafiche incorporate.
- Configurazione Capacitor 6 nel branch consolidato.
- Configurazione Java precedente.
- Dipendenze npm superate dalla migrazione.
- Workflow temporaneo capacitor8-test.yml
  dopo il consolidamento dell'esperimento.

Le funzionalità trasferite nei moduli
non devono essere considerate eliminate.

La rimozione dei componenti temporanei
non implica la cancellazione
della relativa cronologia Git.

---

## Documentation — Documentazione

### Documentazione storica

- docs/ANALISI-TECNICA.md
- docs/PIANO-RIORGANIZZAZIONE.md

Questi documenti descrivono
la baseline e la strategia iniziale.

Devono essere conservati
come riferimento storico.

### Step 10.5 — Documentation

| Step | Documento |
|---|---|
| 10.5A | README.md |
| 10.5B | docs/ARCHITECTURE.md |
| 10.5C | docs/BUILD.md |
| 10.5D | docs/MAINTENANCE.md |
| 10.5E | docs/SECURITY.md |
| 10.5F | docs/TESTING.md |
| 10.5G | docs/RECOVERY.md |
| 10.5H | CHANGELOG.md |

La documentazione comprende:

- Presentazione del progetto.
- Architettura applicativa.
- Inventario dei moduli.
- Procedure di compilazione.
- Procedure di pubblicazione.
- Gestione delle dipendenze.
- Procedure di manutenzione.
- Regole di sicurezza.
- Protocollo di collaudo.
- Backup e ripristino.
- Gestione delle regressioni.
- Continuità delle sessioni di sviluppo.
- Storico delle modifiche.

---

## Historical baseline — 2026-11-26

Commit di riferimento:

fe2b8b9c4ab4cf27bee031590c6566dbdb2dbb0a

Baseline documentata
nei file ANALISI-TECNICA.md
e PIANO-RIORGANIZZAZIONE.md.

### Configurazione iniziale

- Applicazione HTML monolitica.
- CSS incorporato nel documento.
- JavaScript incorporato nel documento.
- Database applicativo incorporato.
- Risorse grafiche incorporate.
- Persistenza principale localStorage.
- Archivio lotr_bc_v2.
- Compatibilità con lotr_bc_v1.
- IndexedDB roster-fs
  per i riferimenti alle destinazioni di salvataggio.
- Workflow GitHub Actions già disponibili.
- Pubblicazione GitHub Pages.
- APK debug installabile su Android.

L'APK debug v46 e la versione Web
erano stati verificati dall'utente
prima dell'avvio della riorganizzazione.

### Obiettivi iniziali

- Conservare il comportamento applicativo.
- Conservare le armate esistenti.
- Ridurre la complessità del documento HTML.
- Separare le responsabilità.
- Facilitare le modifiche future.
- Conservare la distribuzione Android e Web.
- Evitare la necessità
  di una toolchain locale sul computer.
- Procedere attraverso verifiche incrementali.

---

## Milestone tecniche

### Modularizzazione

- Analisi della struttura iniziale.
- Estrazione del CSS.
- Estrazione dei dati e delle risorse.
- Separazione del JavaScript.
- Riorganizzazione dei moduli.
- Mantenimento delle dipendenze condivise.
- Collaudi intermedi.

### Ottimizzazione

- Ottimizzazione del rendering.
- Aggiornamenti incrementali.
- Ottimizzazione delle interazioni.
- Gestione delle attività periodiche.
- Ottimizzazione delle fotografie.
- Miglioramento della persistenza.

### Storage

- Introduzione del motore IndexedDB.
- Migrazione delle risorse immagine.
- Compattazione del database.
- Bootstrap asincrono.
- Attivazione controllata.
- Gestione archivio.
- Esportazioni portabili.

### Distribuzione Android

- Passaggio alla compilazione Release.
- Introduzione della firma permanente.
- Versionamento automatico.
- Validazione della firma.
- Verifica dell'identità.
- Checksum SHA-256.
- Integrazione dei plugin nativi.

### Step 10.4 — Infrastruttura

- Validazione automatica del codice.
- Lockfile npm.
- Aggiornamento dei workflow.
- Cache npm.
- Cache Gradle.
- Audit delle dipendenze.
- Migrazione Capacitor 8.

### Step 10.4F — Dependency Security

- Analisi delle vulnerabilità.
- Introduzione dell'audit diagnostico.
- Creazione del branch experiment/capacitor-8.
- Verifica di compatibilità Capacitor 8.
- Prima compilazione sperimentale.
- Identificazione della vulnerabilità residua tar.
- Test dell'override tar.
- Audit senza vulnerabilità rilevate.
- Consolidamento di package.json.
- Consolidamento di package-lock.json.
- Aggiornamento del workflow Android.
- Compilazione firmata.
- Collaudo Android confermato dall'utente.
- Rimozione del workflow sperimentale.
- Integrazione nel branch di refactoring.

### Step 10.5 — Documentation

Introduzione dei manuali tecnici
per rendere il progetto
più facilmente manutenibile.

---

## Compatibilità

### Android

Elementi da preservare:

- Application ID com.tuonome.lotrroster.
- Certificato permanente.
- Compatibilità del Version Code.
- Origine dei dati WebView.
- Compatibilità della persistenza.

Gli aggiornamenti devono essere installati
senza disinstallare la versione precedente,
quando compatibili.

### Web

Elementi da preservare:

- Origine del sito.
- Chiavi localStorage.
- Database IndexedDB.
- Compatibilità del Service Worker.
- Formato dei backup.
- Aggiornamenti controllati.

### Dati

Formati e identificatori rilevanti:

- lotr_bc_v1
- lotr_bc_v2
- lotr_bc_v3
- lotr_bc_v3_active
- lotr-bc-images
- lotr-bc-roster

La compatibilità deve essere verificata
durante il Regression Testing.

---

## Known limitations — Limitazioni note

- L'architettura utilizza ancora
  script classici e simboli condivisi.
- Alcuni moduli dipendono
  dall'ordine di caricamento.
- Sono ancora presenti wrapper
  delle funzioni applicative.
- Il formato compatto richiede
  un'attivazione esplicita.
- La disponibilità delle fotografie
  dipende dall'integrità dell'archivio.
- Il backup JSON delle armate
  non rappresenta una copia completa
  di tutte le impostazioni del dispositivo.
- Il supporto offline della PWA
  non comprende necessariamente
  tutti i contenuti multimediali.
- Gli audit npm non sostituiscono
  una revisione completa della sicurezza.
- La validazione sintattica
  non sostituisce i test funzionali.
- La compatibilità con tutti i dispositivi
  non è garantita da un singolo collaudo.

---


## Release validation — Validazione della Stable Release

### Step 10.5 — Documentation

- [x] Documentazione tecnica predisposta.
- [x] Documentazione di manutenzione e recupero.
- [x] Protocollo di Regression Testing.

### Step 10.6 — Regression Testing

- [x] Release Candidate identificata.
- [x] Backup confermati.
- [x] Validazione automatica superata.
- [x] Audit npm superati.
- [x] Firma permanente verificata.
- [x] Integrità APK verificata.
- [x] Sessioni di collaudo Android concluse.
- [x] Sessioni di collaudo Web e PWA concluse.
- [x] Security Hardening completato.
- [x] Branch Integration completata.
- [x] Decisione GO autorizzata.

### Step 10.7 — Merge to Main

- [x] Cronologia dei branch integrata.
- [x] Conflitti risolti.
- [x] Workflow obsoleto eliminato.
- [x] Pull Request #4 verificata.
- [x] Merge autorizzato.
- [x] Integrazione in main completata.

### Step 10.8 — Stable Release

- [x] Compilazione definitiva Android.
- [x] Firma permanente verificata.
- [x] Checksum verificato dal workflow.
- [x] Release v97 pubblicata.
- [x] GitHub Pages pubblicato.
- [x] Dependency Audit di produzione superato.
- [x] Collaudo in produzione confermato dall'utente.
- [x] Riferimenti della versione registrati.
- [x] Aggiornamento finale della restante documentazione.

### Evidenze di produzione

| Workflow | Esecuzione | Risultato |
|---|---|---|
| Build APK | #97 | Success |
| Deploy PWA | #63 | Success |
| Dependency Audit | #4 | Success |

Audit npm completo: 0 vulnerabilità.

Audit npm produzione: 0 vulnerabilità.

Il collaudo operativo è stato confermato dall'utente.
Non tutti i singoli casi del protocollo di Regression Testing
dispongono di un report individuale.

### Miglioramenti infrastrutturali finali

- Separazione tra compilazione e pubblicazione APK.
- Permessi GitHub Actions ridotti al necessario.
- Pubblicazione Android riservata al branch main.
- Pubblicazione PWA riservata al branch main.
- Protezione del branch di produzione.
- Audit automatico settimanale.
- Verifica bloccante delle dipendenze.
- Rimozione del workflow obsoleto extract-static-css.yml.
- Esclusione delle modifiche esclusivamente documentali
  dai trigger automatici di pubblicazione.

---

## Future improvements — Miglioramenti futuri

Possibili interventi da valutare
dopo la Stable Release:

- Ulteriore isolamento dei moduli.
- Riduzione delle dipendenze globali.
- Introduzione progressiva di API interne.
- Test funzionali automatizzati.
- Test automatici di regressione.
- Misurazioni sistematiche delle prestazioni.
- Ulteriore ottimizzazione delle risorse.
- Revisione delle autorizzazioni Android.
- Audit delle dipendenze Gradle.
- Pinning delle GitHub Actions a SHA completi.
- Revisione dei permessi dei workflow.
- Protezioni dedicate alla firma permanente.
- Miglioramento delle protezioni di pubblicazione.
- Revisione periodica delle dipendenze.
- Miglioramento delle procedure di recupero.

Questi elementi rappresentano
possibili sviluppi futuri.

Non costituiscono funzionalità
già implementate.

---

## Convenzioni del changelog

Per ogni nuova versione utilizzare
le categorie applicabili:

- Added
- Changed
- Deprecated
- Removed
- Fixed
- Security
- Documentation

Le modifiche non ancora pubblicate
devono essere registrate sotto Unreleased.

Quando viene pubblicata una versione stabile:

1. Identificare il tag effettivamente pubblicato.
2. Registrare la data di pubblicazione.
3. Trasferire le modifiche da Unreleased
   alla sezione della versione.
4. Registrare il commit di riferimento.
5. Registrare Version Code e Version Name.
6. Registrare eventuali limitazioni.
7. Collegare la release GitHub.
8. Creare una nuova sezione Unreleased
   per le modifiche successive.

Non assegnare anticipatamente
un numero di versione non ancora pubblicato.

## Modello per le versioni future

```text
## [TAG VERSIONE] - YYYY-MM-DD

Commit:
Version Code:
Version Name:

### Added

### Changed

### Fixed

### Security

### Documentation

### Known limitations
```

## Riferimenti

- [README](README.md)
- [Analisi tecnica iniziale](docs/ANALISI-TECNICA.md)
- [Piano di riorganizzazione](docs/PIANO-RIORGANIZZAZIONE.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Build & Deployment](docs/BUILD.md)
- [Maintenance](docs/MAINTENANCE.md)
- [Security](docs/SECURITY.md)
- [Testing](docs/TESTING.md)
- [Recovery](docs/RECOVERY.md)
- [GitHub Releases](https://github.com/ghillinimarco-ai/lotr-bc-manager2/releases)
- [GitHub Actions](https://github.com/ghillinimarco-ai/lotr-bc-manager2/actions)

---

Ultimo aggiornamento: 17 dicembre 2026.

La prima versione consolidata del refactoring è stata
pubblicata come Stable Release v97 (1.0.97), seguita dalla correzione v99 (1.0.99).
La release stabile v108 (1.0.108) è stata pubblicata e approvata in produzione il 17 dicembre 2026.

Il branch main rappresenta la configurazione
ufficiale di produzione.
