# Step 9 — Offline visual style and shared scenario scoring

Online uses the existing offline fantasy battle palette, framed timer and unit-card styling. Timer markup is isolated from local controls; host authority and pause/reconnect behavior remain unchanged.

All 18 official scenario tables reuse the offline labels and selectable PV values. The local player selects only their own criteria; the opposing column is read-only. Criteria are stored with the corresponding player's score revision, and the total is synchronized atomically. Firebase validates every criterion and the total, rejects edits to the other player's score and locks scores on confirmation. When no scenario is chosen, manual point controls remain available. Existing manual scores can be migrated after explicit confirmation; older clients must update before editing a structured score. Campaign saves remain local.

Deployment order: apply database.rules.json to the dedicated online Firebase project, run explicit live integration tests, merge and deploy Pages. Do not trigger APK workflow.

Manual PWA check: host and guest select an official scenario, verify its rows match offline; independently select different values, verify both columns and totals including zero; verify timer, turn, dice, reconnect, finish/cancel/confirm and history; check phone/tablet layout and a no-scenario match.
