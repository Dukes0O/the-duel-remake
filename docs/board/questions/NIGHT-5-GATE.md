# NIGHT-5-GATE needs one cast permission

The card says to draw Clinker's boy with what the current cast gives and to leave `src/world/cast.js` to the people line. The cast has a named identity for the boy. It has neither his own body nor a `CAST_STAND_INS` entry for him. `sourceFor` in `src/world/story-people-view.js` checks the identity against the body and rejects the pairing. Bo's `wim` and Old Smoke's `clinker-folk` entries are already permitted.

In private memory-only Chrome, the Night 5 chapter starts from the yard and reaches the two-boy gate dialogue. The scenario times out waiting for the two drawn figures, with no screenshot. The view's shared cast loader catches and records a rejected body before it draws the group. Deterministic checks for the gate dialogue, questions and ledger choices pass.

Please choose the cast permission for this card. I recommend adding this single row to the documented list of stand-ins in `src/world/cast.js`.

```js
['clinkers-boy', 'tin-child', 'Night 5 gate'],
```

That uses the existing clothed child body for this dev chapter. `PEOPLE-REBUILD-LATER-NIGHTS` still owns the boy's final body, and the Night 5 switch stays in dev until the rebuilt cast is in. The other choice is to bring the boy's body forward through that card. The cast restriction and guard stay in force while this question is open.
