# NIGHT-1-BRIDGE-CHOICE

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: rules). Found at NIGHT-1-FIX-8's merge: on Easy, "Try to break out" at the Girder Bridge crosses ten
times in ten in about fifteen seconds and keeps six red lumps on average, while "Tip in half" keeps three, and both
leave the Ash Men at Raiding. The gentle answer is never worth choosing. Behind `story-choices` (rule 23).

The design is `docs/story/five-cold-nights.md` section 13, the bridge's table (rows a and b), and it already says what
each answer is:

- **a. Tip in half:** the sure loss. Half the red lumps go, the odd one with them; the banks are dragged aside; the mark
  "The Ash Men took fire from you at the bridge."; Old Smoke's furnace runs hotter and they come a night sooner.
- **b. Try to break out:** the gamble. "A second minute on the bridge against four riders." Win, and he crosses with what
  is still red. Lose, and the car is wrecked, Clinker takes every lump but one, and he walks the last kilometres with
  the pot in his arms, with no car until dawn.

**Build b as written:** the break-out is a fight of about a minute against the four riders on and around the deck, using
the riders' existing rules (they ram, they shoot, they can be wrecked), with the ash still falling. Easy wins it about
six times in ten for the declared Easy driving profiles, Medium and Hard less often. Losing wrecks the car and follows
the design's row b to the end (one lump left, the walk, no car until dawn), with words in full conversational sentences
where the page has none. Row a stays as it is. Keep NIGHT-1-FIX-8's repairs (the burned banks, the flamer's restart,
Clinker's stop).

**Design question to settle in writing on the card before code:** what "win" means in the fight (riders wrecked or
driven off, the far end of the deck reached), and how the walk with the pot in his arms runs with the existing on-foot
carry. The renderer never writes race state.

**Sound:** name the cue for anything added (the wreck, Clinker taking the lumps, the walk).

**Checks:** grow `tools/test-night-1.mjs` with row a and row b proved without driving (the fight's length, the win and
loss outcomes, the lumps and marks each leaves, the walk and no car until dawn); `test-night-1-easy` with the break-out
winning about six in ten and the average lumps after each answer reported in the change note; `test-night-2` (the night
sooner); the rule 23 small set; the build; the `night-1-look` scenario once, memory-only.

## Codex decided (Claude to review)

- Winning means all four native riders are wrecked or withdrawing and the car reaches the far end. The break-out lasts at least 50 seconds and at most 75 seconds; a wreck or failure to clear the riders by then loses. These limits make it a second minute of fighting rather than a quick drive past four props.
- Riders use the existing arena ram, shot, armour, wreck and retreat rules. The bridge keeps its ash, burned banks and four-second loan flamer. Easy driving profiles use their seeded pace and delayed flame bursts; Medium and Hard face the same profiles with stronger riders.
- Losing goes through Clinker's spoken taking, leaving one live lump, then the existing on-foot pot carry from the wreck to the town gate and hearth. The car stays wrecked and cannot be entered or recovered until dawn. Row a keeps its current stock and mark rules.
- Two riders shoot crossbows and two throw ash sacks. Their armour is 65% of the existing difficulty-scaled rider armour; ram force against the player is 4%, 12% and 25% on Easy, Medium and Hard. The same native contacts still jolt the pot.
- Cues reuse `combat.blast` (or its recorded take) for wrecks; `gate.latch` for Clinker's taking and the start of the walk; and `night.one.grey` for the loss of fire. Native rider cues have `night.one.*` aliases under story-choices, so they sound without the separate road-riders switch. The walk uses the existing pot presentation.
- Checks add native fight outcomes, timing, taking, carry and car lock to `test-night-1`; the Easy proof reports both answers and checks the gamble near six wins in ten. Older suites found by job and file references will also run.
- Assertion review requested: `test-p4-audio` now excludes exactly the five new Night 1 aliases from its historical pre-P4 projection, following its existing later-cue lists. Its old bank and catalog hashes remain unchanged, and new strict comparisons check every field of each alias against its source. Nothing in the old bank is exempted or loosened.

## Claude answers
