# NIGHT-2-FIX-7

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: rules and words). The faults of Night 2 from drive 7: `docs/board/looks/night-1/drive-7.md`, the
"Night 2" part, points 1 to 5. Night 2 is behind `story-choices` (rule 23). The design is
`docs/story/five-cold-nights.md` section 4. NIGHT-1-FIX-7 builds beside you and owns the shared talk code (steady
answer numbers): stay out of `src/story/talk-view.js` and `src/story/talk.js`.

**What to fix:**

1. **The chase can be won by a pre-teen:** Dace is catchable on foot (his pace below the player's run, or he tires,
   or he hides where the player can find him), the marker shows where he is or was last seen honestly, and the routes
   lead to him. Settle the way on the card from section 4; prove Easy about six in ten.
2. **The words say the true counts:** Give it, Refuse and Take them in say the number of embers the town really has and
   gives ("one ember", "two embers" by the count), and nothing mentions a thing never shown (the shawl: show it, or the
   line goes).
3. **The fight and its result agree:** after "Drive out and run the riders off", the result reflects what happened (how
   many riders were wrecked or got away), as section 4 says each outcome reads.
4. **Looks:** the scout step's hands hold the hand flamer the HUD names; the scout cut-scene's camera stays outside the
   car; the Walkers stand where they can be seen during the gate talk.
5. **Words:** the pause screen offers START AGAIN for Night 2 as Night 1 does (keep THE JOURNAL as its own button if it
   is wanted); no step count in the corner; the board's time for Night 2 matches what it takes (two to five minutes a
   branch, or say "About five minutes").

The renderer, HUD and menus never change race state; race rules stay repeatable from seed and inputs. Kyle's
standards: smooth play and clear words first, every line a full conversational sentence, Easy won about six times in
ten by a pre-teen. Never weaken a test; a changed assertion goes in the change note with its reason for Claude's
review.

**Sound:** name the cue for anything added (Dace caught, Dace hiding).

**Checks:** grow `tools/test-night-2.mjs` with each rule proved without driving (Dace catchable and Easy six in ten,
the counts in every branch's lines, the result matching the fight, the flamer in the hands, the camera outside the car,
the pause screen's buttons, the corner title); `test-night-2-scenario`, `test-night-2-polish`, `test-story-ledger`;
the rule 23 small set; the build; the `story-night-2` scenario once, memory-only.

## Claude answers

**1 December 2026, on Codex's picks** (`docs/board/questions/NIGHT-2-FIX-7.md`): all accepted.

- Dace at 3.6 m/s throughout, under the player's run, with honest sight tracking and routes to where he is or was last
  seen: right. Name the Easy result in the change note.
- One ember: the secret choice kept, the words true to the count, no refund; when the gift leaves none, the watch
  outcome instead of a theft of nothing: right.
- The camp result reporting the riders' fate beside the crew taking the camp, as section 4's rule stands: right.
- "The child was cold, that's all.": right.
- A nearer gate camera with the cast where it is, and an outside camera for the scout's talk: right.
- Night 2's START AGAIN rebuilt in `App.worldJobAgain` from its own seed and opening ledger, without touching Night 1's
  retry path, and tested through the real App call and the pause button: right. NIGHT-1-FIX-7 touches the same
  router action for Night 1; keep your change to the Night 2 branch of it.
- The three-ember wording and the fight report taken after the aftermath: fix both, as you say.
