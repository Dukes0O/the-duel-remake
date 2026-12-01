# NIGHT-1-FIX-7

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: rules and words). The faults of Night 1 from drive 7: `docs/board/looks/night-1/drive-7.md`, the
"Night 1" part, points 1 to 9. Night 1 is behind `story-choices` (rule 23). The design is
`docs/story/five-cold-nights.md` section 13.

**What to fix, in the note's order:**

1. START AGAIN on the pause screen retries the chosen road from the yard, keeping the gate talk's choice, through the
   existing `retryWorldNight1` (`app.restart()`); `world-job-retry` reaches it for Night 1. Leaving the night stays on
   BACK TO THE YARD.
2. The relight callout shows only when relighting can happen. Settle on the card which is wanted: a pot gone out can be
   relit at a brazier (and then the callout is true), or it cannot (and the callout says what to do instead: go back to
   Cinder for the kept lump). Follow section 13; if it is silent, pick the kinder rule for a pre-teen and say why.
3. R (recover) puts the car back on its road anywhere on Night 1's roads, as it does on the bridge, with the same
   prompt when the car is stuck (no progress for a few seconds); the wreck pile at the Boneyard marker no longer traps.
4. The Boneyard road's markers stop at Dot's diner; no ring in the wreck field beyond it.
5. Every talk keeps its answer numbers after a question is asked (as Cinder's already does): an asked question stays,
   marked as asked. This lives in the shared talk code; Night 2 gets it too.
6. The ember drain warns: a callout when the pot is cooling fast on good road ("Easy, the pot is losing heat at this
   speed."), named in the page's words, at the speed where a lump lasts under a minute. Keep the drain's numbers unless
   Easy fails six in ten; if you change them, re-record with the reason.
7. Lumps and embers: the hearth line counts what the HUD showed, or the HUD and the hearth line say plainly that a lump
   becomes an ember only when it is still red at the hearth, before the player arrives. Settle which on the card. The
   unfinished "so by morning we'll have no." becomes a full sentence. "Enough for 0 nights" reads as a sentence a
   person would say.
8. At the gate lamp, when the Ash Men are Raiding (section 13), one comes to put the lamp out; when they are Watching,
   Auntie's line does not promise company.
9. The words: no step count in the corner (show the night's name only); the board's "? New pin" divider fixed (the
   intended mark, a middle dot or a comma, wherever it was damaged); no separate "?" tag before a question that ends in
   its own question mark; a separator between a name and its line in "What people remember"; the pause screen's small
   print fits a story night; the yard's next-up line follows the ledger after Night 1; the minimap label names the
   distance to the place it names; the big map's panel marks the chosen road and lists each crossing once.

The renderer, HUD and menus never change race state; race rules stay repeatable from seed and inputs. Kyle's
standards: smooth play and clear words first, every line a full conversational sentence, Easy won about six times in
ten by a pre-teen. Never weaken a test; a changed assertion goes in the change note with its reason for Claude's
review.

**Sound:** name the cue for the cooling warning, the recover, and the Ash Man at the lamp; reuse existing cues where they
fit.

**Checks:** grow `tools/test-night-1.mjs` with each rule proved without driving (the retry keeping the road, the relight
rule and its callout, recover on each road, the markers ending at the diner, steady numbers in a talk with questions,
the cooling warning's speed, the hearth's count and its sentence, the Ash Man at Raiding, the corner title, the
separators); `test-night-1-easy` (six in ten held); `test-story-talk`, `test-story-ledger`, `test-story-ui`; the rule 23
small set; the build; the `night-1-look` scenario once, memory-only. One scripted way through by one road.

## Claude answers

## Codex decided (Claude to review)

- Follow section 13: dust refills a surviving lump's heat, never revives grey lumps. An empty pot goes back to Cinder for her kept lump; its callout says so.
- Every red lump shown on arrival is one ember at the hearth. Keep the existing one-ember nightly burn and protected reserve; say "none left" at zero.
- R recovers to the last reached road marker, facing the next one; retain the bridge's deck recovery. Prompt after six seconds with less than two metres of movement.
- Keep drain rates. Warn when steady cooling at the current speed and ground would consume a full lump in under a minute; use "Easy, the pot is losing heat at this speed." and reuse night.one.grey once per fast stretch.
- Keep every available asked question in its original slot, disabled and marked as asked. Remove its redundant question tag.
- Keep the two gate arrivals from section 13; one smothers the lamp and one throws ash. Trigger them from Raiding, and never promise company while Watching.
- Show each map way once, mark the chosen way, and measure the map distance to its named destination. The corner shows only the night's name.
- Checks before code: the card's rule 23 set, every older suite naming the changed jobs/files, night-1-look once with memory-only saves, and the build. No replay or world-signature update is intended.

- Check follow-up: stop beside the diner's north wall, not in Dot's doorway; the new approach exposed that collision. Arrival uses night.whistle, which is enabled by story-choices alone. Market Day and Easy drivers keep the same assertions and now select among retained questions.
- Check follow-up: the road home from Dot now follows the road network's connecting bend, which the old two-point leg cut across. The flag story's assertion now keeps the asked question disabled and verifies the signing answer keeps its slot. No threshold changes.
