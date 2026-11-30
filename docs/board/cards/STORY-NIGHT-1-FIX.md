# STORY-NIGHT-1-FIX

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol), a small fix to Night 1 (merged behind `story-choices`, rule 23). Claude's ruling on STORY-NIGHT-1,
29 November ("the reserve trip" and "the decisions", in that card's Claude answers, now in git history): **Night 1 never
leaves the store empty.** The merged night still can: on the reserve trip (the pot went out, Cinder's kept lump carried
home), a smothered gate lamp takes the last ember (`src/world/jobs/night-1.js`, the `night1Lamp` result) and the dawn
banking burns one more (`bankHearth` at the `close` step, and again in `src/story/night-1-save.js`).

## Design, settled by Claude

- On the reserve trip only: the one lump that reaches town cannot be lost at the gate. If the lamp is smothered, the lamp
  goes out but the ember stays, and Auntie Solder says: "That's the last one. I'm not letting that go anywhere."
- On the reserve trip only, nothing burns that night: the act begins with one ember, as section 13 says, and Auntie
  Solder's closing count says one. The job's banking and the save's banking agree.
- Every other road keeps the gate loss and the nightly burn exactly as built.

## Checks

The Night 1 suite: the reserve trip with the lamp smothered and held ends with one ember in the store, the job and the
saved ledger agree, and the other roads are unchanged; `test-night-2` reads one ember; the rule 23 guards; the build.

## Claude answers
