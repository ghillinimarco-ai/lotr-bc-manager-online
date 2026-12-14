# Custom scenarios — version 1

The model is plain JSON with format `bc-custom-scenario` and version 1. Required fields: id, name, description, ending, criteria, rules. The model is independent of army data. Normalization returns a fresh object containing only supported fields. Text is plain text; the future UI must render it with textContent or escape it.

Ending types: turns (turns), quarter, broken (d6 threshold), objective (text), custom (text). These describe tabletop conditions, not automated game termination.

Criteria have label, side (both, attacker, defender), type. Fixed uses points; progressive uses increasing levels with labels and points; cumulative and perTurn use points and limit. Zero is always an available score. Levels are alternatives, not additive. Scoring takes one pair of values per criterion and a player role; ineligible sides must have zero. Maxima are calculated separately for attacker and defender. Balance warnings will be advisory. Numeric and text bounds are technical safeguards rather than official game rules.

The initial implementation provides validation and calculation only. Future steps add the editor, persistent library, versioned import/export, battle integration and snapshots in history. Official scenarios remain unchanged.

## File exchange

Single scenario files use the version 1 scenario format. Archive files use `bc-custom-scenario-library`, version 1, with a `scenarios` array. Import validates all entries before a single storage write. Identical IDs and normalized content are skipped; conflicting IDs create independent copies. Duplicate IDs within a file are rejected. The existing archive is never replaced by import. Android export uses the existing native save/share bridge; browsers download JSON. The device storage quota still applies.

## Battle integration

The active battle uses the internal scenario marker `Scenario personalizzato` plus an independent `customScenario` object containing a normalized definition and player role. This prevents official reward rules from triggering on custom names. Score rows are validated against the definition and role. The history preserves the definition and role even if the library entry is modified or deleted. Ending conditions and special rules remain descriptive; no automatic custom reward or termination engine is introduced.

## Custom influence

Optional version-1 `influence` field: `{mode:'standard',table:{loss:2,draw:3,win:4}}` (default for existing files). Extended mode additionally requires `majorLoss` and `majorWin`. All values are non-negative integers up to 1000. Major outcomes require strictly more than twice the opposing score; exact double is ordinary, 0–0 is a draw. Base scenario reward replaces standard 2/3/4; rating bonuses remain additional. Snapshot retains table; history derives the outcome and base reward from the saved final score.

## Tutorial

Chapter 3 version 2 retains the official scenario dice exercise and adds three explanatory mascot scenes before the official scenario virtual dice exercise. Custom scenario creation and file exchange are explained, not performed inside the tutorial; the real archive is not opened or modified. Manual acceptance testing covers the editor, archive, file exchange, both player roles, rewards, snapshots, official scenarios and tutorial isolation.
