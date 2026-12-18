# Step 9 — Offline visual style and shared scenario scoring

Online uses the existing offline fantasy battle palette, framed timer and unit-card styling. Timer markup is isolated from local controls; host authority and pause/reconnect behavior remain unchanged.

All 18 official scenario tables reuse the offline labels and selectable PV values. The local player selects only their own criteria; the opposing column is read-only. Criteria are stored with the corresponding player's score revision, and the total is synchronized atomically. Firebase validates every criterion and the total, rejects edits to the other player's score and locks scores on confirmation. When no scenario is chosen, manual point controls remain available. Existing manual scores can be migrated after explicit confirmation; older clients must update before editing a structured score. Campaign saves remain local.

Deployment order: apply database.rules.json to the dedicated online Firebase project, run explicit live integration tests, merge and deploy Pages. Do not trigger APK workflow.

Manual PWA check: host and guest select an official scenario, verify its rows match offline; independently select different values, verify both columns and totals including zero; verify timer, turn, dice, reconnect, finish/cancel/confirm and history; check phone/tablet layout and a no-scenario match.

## Step 9B — Invitation visibility and MVP confirmation

The invitation panel (code, copy action and QR code) is shown while waiting for the guest or when either participant is disconnected, including during battle. It is hidden when both are connected, including during normal pending writes, and when the room closes.

Like offline play, each client validates that exactly one eligible hero or troop is selected as MVP before sending its own result confirmation. The MVP's identity remains in the local battle draft; no new Firebase fields or rules are needed. The first confirmation freezes shared scores, clock and dice, but the other player's private sheets remain editable until their own confirmation. Both confirmations are still required to finalize. A player's own confirmed sheets remain locked until confirmation is cancelled. Already finalized older matches can still register without migration; both players must use the updated PWA to get the MVP check.

Manual checks: invite before connection, hide after connection, restore during disconnection and hide again on recovery; confirm without MVP on either side, select/reassign the MVP, confirm one side while the other has no MVP, finish only after the second selects their MVP, then verify the history and bonus XP.
