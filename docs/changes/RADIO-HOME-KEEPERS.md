# RADIO-HOME-KEEPERS

Built by Claude (cloud session, the radio's fight lane), 9 December 2026, on `cloud/RADIO-HOME-KEEPERS`, cut from
`origin/cloud/RADIO-HOLDOUT-HOME` and merged with `origin/integration/wasteland` (batch 5, 9d5f9b24e) before hand-back.
The design is the card's (`docs/board/cards/RADIO-HOME-KEEPERS.md`, its Design settled before the code) and
`docs/story/the-radio.md`, section 8.3. Claude raised twelve questions, each with a pick, and the director answered that
all picks stand. A thirteenth, raised after the measurement, is open (see "The measurement").

Status: ready to merge.

The director took pick (a) on row 13 of `docs/board/questions/RADIO-HOME-KEEPERS.md`: the card's 55 to 70 band applies to a
bare ground, where it holds, and for a ground with every keeper at post the test records the measured figure and asserts
that the keepers help. Easy at War party with every keeper at post is not 55 to 70 (see "The measurement").
RADIO-RAID-MATCHES-DEFENCE is the card that brings it back, and after it this card's test goes back to asserting the band
with every keeper at post.

## What was built

The keepers stand at posts in a real raid on the player's ground, with `home-ground` and `scablands-radio` on. With the
radio's switch off nothing below runs and the raid is the raid as built.

- **Posts by a fixed rule** (`src/world/open/home-keepers-rule.js`, pure). Finch has the first tower as built. Rook and
  Wren share the second finished tower, one crossbow each, half a cooldown apart, with Finch's targeting. Slack stands at
  the gate. Mr Penny stands by the finished tank with the water cannon, which knocks down a bike or a Rat on foot in the
  stream every 8 s for 20 litres and never takes the tank below a quarter. Marigold's growers stand by the greenhouse
  with the egg thrower, from a basket of 12 that is theirs: an egg at the nearest buggy within 26 m blinds it for 3 s and
  it drives straight on. Dace stands up a fallen panel every 3 s between waves, the one nearest the heart first. Hetty
  keeps the mast and names the side in her early call. Lug, if he moved in, rams the car-body rider nearest the heart
  once, 12 s after the last wave's horn, and the Rats' leader loses Lug's name.
- **Warning and walking.** With Hetty's call every keeper is at his post before the first wave. Without it, each walks
  to his post and is there 15 s in.
- **Never killed.** A rider's body within 2.2 m of a post sits the keeper down for the raid, who says "I'm all right,
  just winded." With Dot's van (`goodwill/dot/van`) each gets up once, 5 s later. A winded keeper does nothing, Finch's
  crossbow included.
- **After every raid** one keeper says one line, by the first cause the rule saw: a tin panel that fell, a keeper winded,
  a dry tank, a missing second tower, a side no tower reached, or else that it went well (a lost raid asks for timber).
- **Graduation.** The first raid in waves won with no rider's body hurt by the player's weapons or car and no fight power
  used, ends, once he is next on foot on his ground, with the keepers carrying him 8 s round the coop and dropping him in
  the pond if there is one. Finch (Wren if Finch is not here) says "We didn't need you this time. Next time, bring
  sandwiches." The gate board remembers the night. The ledger mark `home-ground/graduated` is the only thing saved, written
  once when the carry ends. A later raid that does not qualify drops a carry still waiting.
- **Slack and the gate.** While Slack is at his post in a real raid, folk at the gate no longer open it. The player still
  does. There is no dog in the code, so Slack shuts the gate from the warning or 15 s in (question 1).
- **The look** (`src/world/open/looks/home-keepers-look.js`): the cannon at the tank, turning to the nearest bike and
  spraying for a moment after a shot, and the thrower at the greenhouse with its basket thinning as eggs go.
- **Sounds** in `src/world/radio/sounds/radio-home-keepers.js` (`radio.keepers.cannon`, `.egg`, `.cheer`), each an alias
  of a sound the game has. `src/sound-bank.js` is untouched.
- **Saved:** the one ledger mark, nothing else. The keepers' state is outing state on the raid.

## The measurement

Easy, War party, 100 seeds, the measurement's steady player (`tools/holdout-home-player.mjs`, `keeperHome`: every keeper
moved in, a second tower, a full tank, a greenhouse, a gate):

| Ground and who plays | Won of 100 |
| --- | --- |
| The steady player, every keeper at post | 98 |
| The steady player on a bare ground (the switch on, only Hetty moved in, no second tower) | 64 |
| The keepers alone, fence braced with timber | 58 |
| The keepers alone, fence as the probe has it | 48 |
| The steady player, switch off (the raid as built), Hetty only moved in | 61 |
| The steady player, switch off, Finch moved in (Finch's tower as built) | 80 |
| The steady player, switch on, Finch only | 74 |

The last two rows and the first are the whole story of the band: Finch's tower, as built, is already past 70.

The card asks for the steady player at 55 to 70 and the keepers alone, braced, at a third or more. The second holds. The
first does not, and cannot with the keepers alone to tune: Finch's tower, as already built, takes the steady player from
61 to 80 before any keeper this card adds. Rook and Wren's crossbows take the player from 61 to 83 on their own, and the
cannon, thrower, Dace and Lug each add 4 to 8 more. Slowing the cannon and the thrower to every 12 s left the player at
96, so they stay at the card's 8 s. On the first, one-hut version of the ground, the heart's bar for Easy at War party
swept from 285 to 70 moved the player from 98 to 67 and the keepers alone from 33 to 28: the bar moves the two together,
and the director ruled the raid's own numbers out, so the bar is as it was.

`tools/test-radio-home.mjs` asserts, as the director settled it: the 55 to 70 band on a bare ground (64, and 61 with the
switch off), the keepers alone at a third or more (58), and that the steady player does better with every keeper at post
(98) than on a bare ground. The figure with every keeper at post is printed each run.

## Checks

With `origin/integration/wasteland` merged in (9d5f9b24e):

- The four guards pass: `core` (804), `test-replays` (306 checks), `test-combat-replays` (12) and `test-world-composition` (65).
- `npm run build` passes.
- The lane tier (`node tools/run-tests.mjs --tier lane --changed --jobs 4 --keep-going`) picked 154 suites and 151 pass.
  The three that fail: `test-radio-home` (that run was before the director's answer moved its band; after it all 204 checks pass, measurement included),
  `test-walk-solids` (the cart rows, which integration's batch 5 note names as known to fail) and
  `test-full-check` (its Git-copy check needs `pwsh`, which this cloud container does not have). Neither of the last two
  reaches a file this card changed.
- `tools/test-radio-home.mjs` (new, 204 checks with the measurement): the posts table, Rook and Wren's crossbows, the
  warning and the walk, the cannon, the thrower and the blind buggy through the real raid step, a keeper winded and
  Dot's van, Dace, Lug, what the rule saw and the after-raid lines, Hetty's side, Slack and the gate through the part,
  the carry and its ledger mark, the figures, the look, the sounds and the words.
- The older suites that name what changed pass: `test-home-ground`, `test-home-sneaks-2`, `test-radio-holdout`,
  `test-radio-holdout-home`, `test-p4-audio`, `test-sound-bank`, `test-open-state` and `test-feature-flags`.

## The independent review

The cannon spends tank litres and the carry writes a ledger mark, so a fresh reviewer read the diff against the card
without being told Claude's conclusions. It found no fault that corrupts the tank, the mark or a raid's outcome. The tank
is edited in one place, behind a guard that holds a quarter back, once per shot, only in a real raid with the switch on
and never in the collection's escort raid. The mark is written once, at the end of the carry, and the paths that start
the carry all need the switch, a won raid in waves and no hand. It raised seven smaller points. Claude mended four: a carry
waiting from an earlier raid is now dropped by the next raid that settles; a winded Finch loosed bolts and no longer does;
a keeper who got up and is hit again repeated his line and no longer does; and a lost raid with nothing else to say
said "Nothing got past us" and now asks for timber. Of the other three, one is the card's own numbers (the 8 s the card
gave the cannon and thrower; the review saw 6 s in a try that Claude then put back to 8); `useHomeFightPowers` now always writes
the outing-only field `hand` on the raid, in a raid with the switch off too, where nothing reads it; and the player's
hand counts riders' bodies and not sneaks, as the card says "a rider's body".

## Differences from the card

- No dog exists, so Slack's trigger is the warning or 15 s in. When the dog is built its bark is one more warning for Slack
  and does not replace the mast call (the director's note).
- `tools/test-radio-holdout-home.mjs`: the "Watching at the switch on is the raid as built" comparison now ignores the
  three outing-only fields the keepers add to the raid (`hand`, `keepers`, `saw`) and nothing else. Every other field is
  still compared as before. This is the one existing check touched, and only because the raid object gained fields.
- `tools/holdout-home-player.mjs` gained `keeperHome`, `KEEPER_FOLK` and the options `keepers`, `alone`, `warned`, `van`.
  `probeHome`'s comment about a gate at (8, 0) was stale: the shed's lane means `build` leaves it out, so `keeperHome`
  puts the gate in the west fence.

## Pictures

`tools/scenarios/open-home-keepers.mjs` (area entry in `tools/run-browser-scenarios.mjs`), pictures in
`.evidence/radio-home-keepers/open-home-keepers/`: `every-keeper-at-post.png`, `the-water-cannon.png` and
`the-egg-thrower.png`. The page's story has none of the folk as residents, so the people part draws no figure for them:
the pictures show the pieces and the ground, and the winded keeper sitting and the shoulders are not shown. They wait
for Claude's drive of the running game, with the figures the story's people give.

## What is left

- A hand drive of the keepers at post, a winded keeper sitting and the shoulders, with the story's own people (the
  scenario above cannot place the folk).
- The dog, when it is built, as one more warning for Slack.
- A firing step for Rook and Wren from RADIO-HOME-TIMBER, when it builds one.
- The lookout's warning through `homeWarned` (today only Hetty's mast call sets it).
- Row 13: the band for Easy at War party with every keeper at post waits for RADIO-RAID-MATCHES-DEFENCE, after which this card's test asserts it.
- A fixed place for Hetty's `radio-hill` fallback in `home-folk-rule.js`: with her moved in and no resident row for her,
  `LAND.at('radio-hill')` throws in a page whose land has no such place. It is as built, and Claude has not found a
  way to reach it in the running game, so it is not mended here.
