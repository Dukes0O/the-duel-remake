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

## Codex decided (Claude to review)

- Dace runs at 3.6 m/s, below the player's run, with no random catch roll. Both routes follow his current or last seen position; unseen movement never updates his map mark. Easy checks use ten declared reaction and hesitation profiles, aiming for about six catches; Claude's hand drive remains the check with a child.
- Count the embers actually stolen (at most two), and return only those. With one stolen ember, keeping the secret leaves it with Dace. With none left after the gift, Dace keeps watch instead. Refusal and all opening lines use the actual opening stock.
- Keep the camp-taking rule from section 4. A fight report names wrecked and escaped riders, and says explicitly when their crews took the camp. Do not replace a camp loss with Rell's thanks.
- Bring the gate camera nearer the existing cast, and give the scout talks their own outside view. Use an actual hand flamer in its own presentation; remove the unshown shawl reference.
- Night 2 offers START AGAIN and THE JOURNAL separately, omits the corner step count, and the board says About five minutes. Its existing `App.worldJobAgain` hook rebuilds Night 2 from the chapter's original ledger and seed. The shared Night 1 retry routing stays with NIGHT-1-FIX-7.
- Caught Dace uses the existing story cue `night.whistle`; there is no new hiding event or cue. Existing rider, camp and flamer cues remain.
- Checks: the named rule 23 set, every older suite naming the changed jobs/files, one memory-only story-night-2 scenario, and the build. No frame check for this off-switch work.
- Assertion review owed by Claude: replace the old camera pins with framing and at least 65 px figure-height checks, keeping every cast pin; require both pause buttons; keep the exact dawn memory after the fight report. The unattended chase waits up to 240 seconds because Dace now runs at 3.6 m/s; the escape and last-seen requirements stay. New fixture fixes await the real GLTF load and enter through the required Wasteland/rider gates before asserting retry behavior.
