# RADIO-HOME-KEEPERS

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the radio's home lane, after RADIO-HOLDOUT-HOME.

Kyle, 8 December 2026: the ground withstands raids with less of the player; he graduates from doer to manager.
Defenders and defences hold the raid, and he can join the skirmish if he wants, or climb the tower for a higher view
and work a weapon from there. The design is `docs/story/the-radio.md`, sections 8.3 and 8.4. This card puts the
people who have moved in to Home Ground at posts in a raid. It changes how raids are won and lost, so it gets one
independent review.

## What is settled

- **Posts by a fixed rule,** never chosen from a menu: Finch the first tower (as built); Rook and Wren a second tower
  or a firing step, with crossbows as Finch's; Slack the gate, shut when the dog barks or a watchtower's warning of
  the raid comes (RADIO-LOOKOUT's, read by fact, so either card may merge first), and opened for the player's car;
  with a warning, every keeper is at a post before the first wave; Mr Penny the water cannon by the tank, while the
  tank is more than a quarter full; Marigold's growers the egg thrower, which blinds a buggy hit in the windscreen for
  three seconds; Dace mends knocked-down panels between waves; Hetty calls the raid a minute early and says the side;
  Lug, if he moved in, rams once in the last wave. A person who has not moved in leaves the post empty.
- **The water cannon and the egg thrower** are the working pieces from Mrs Vane's collection, set as raid defences
  where they stand, each fired by its keeper.
- **Keepers are never killed.** A keeper hit hard enough sits down for the rest of the raid ("I'm all right, just
  winded."). With the ledger mark `goodwill/dot/van` (Dot at Family, written by RADIO-GOODWILL and read by fact), each
  keeper gets up once.
- **He chooses his part:** fight from the car or on foot, climb a tower and use the rocket launcher, or watch. The raid
  rule plays the keepers fairly whichever he does, and the same seed and inputs give the same raid.
- **After every raid** one keeper says one line about what would have helped, drawn from what the raid's rule saw
  (where a fence fell, which post was empty, which side had no tower).
- **The graduation moment:** the first raid in waves won without the player firing a shot or ramming anything, the
  keepers carry him round the coop on their shoulders and drop him in the pond if there is one; Finch says, "We didn't
  need you this time. Next time, bring sandwiches." The gate board remembers the night. That night is a ledger mark,
  so it happens once.
- **Behind** `home-ground` and `scablands-radio`. Nothing new is saved but the one mark.

## Done when

With `scablands-radio` on, each person who has moved in keeps the post the table below gives, and a raid is held by them
as well as by the player. Measured on seeds 1 to 100: Easy at War party, with the steady player of RADIO-HOLDOUT-HOME
and every keeper at post, still wins between 55 and 70 of 100, and the keepers alone, with the fence braced, win at
least a third. The first raid in waves won without the player's hand ends in the carry, once, and the line after every
raid names a cause the rule saw. With the switch off the game plays as before.

## Design (settled 9 December 2026, before the code)

**One rule, two callers.** `src/world/open/home-keepers-rule.js` is pure. `keeperPosts(home, marks)` gives the fixed
table below, and `stepKeepers(home, raid, view, step, seconds)` returns the home, the raid and the events. Both of the
raid's steppers call it straight after Finch's `fireHomeTower`: `stepHomeRaid` for wave 1 and `stepRaidWaves` for the
waves after it. Finch's own code is untouched. The raid keeps its keepers' state in `raid.keepers` (who sits winded,
when each piece next fires, the thrower's basket, Dace's clock, Lug's ram) and what the rule saw in `raid.saw`. All of
it is outing state and none of it is saved. Nothing is saved but the one ledger mark, `home-ground/graduated`.

**The posts.** Fixed by rule, never chosen from a menu.

| Keeper | Post and what it needs | In the raid |
| --- | --- | --- |
| Finch | The first finished tower | As built: his crossbow, 25 m (30 m braced) |
| Rook and Wren | The second finished tower | One crossbow each, half a cooldown apart, Finch's reach and damage. A firing step joins this row when RADIO-HOME-TIMBER builds one |
| Slack | The gate, if there is one | Shuts it from the warning, opens it for the player only |
| Mr Penny | The water cannon, 2.2 m from the finished tank | A bike rider or a Rat on foot in the stream is knocked down, every 6 s, 20 litres a shot, while the tank would still hold a quarter after the shot |
| Marigold's growers | The egg thrower, beside the finished greenhouse | An egg at the nearest buggy within 26 m every 6 s, from a basket of 12 that is theirs: it blinds the buggy for 3 s |
| Dace | None | Between waves stands one fallen panel up every 3 s, the one nearest the heart |
| Hetty | The mast | Calls the raid a minute early, as built, and now says the side |
| Lug | His buggy | In the last wave, 12 s after its horn, rams the nearest buggy-class rider once and wrecks it |

A person who has not moved in leaves the post empty and the post does nothing; Rook and Wren are the crew and are
always at Home Ground. The cannon and the thrower are the collection's pieces: `collectionStations` is for the
appointment and stays as it is, and a keeper's piece stands where the table says, drawn by `home-keepers-look.js`
while its keeper holds it. The shared parts (the stream's cone, the egg's flight) are read from the collection, not
copied.

**Warning and walking.** With a warning every keeper is at a post before the first wave. A warning is Hetty's mast
call, or the lookout's (RADIO-LOOKOUT, read by fact: the part passes `view.homeWarned`, which that card will also
set). Without one the keepers set off when the raid does and are at their posts 15 s in, so wave 1's first riders find
the posts empty. The people part's rows send each keeper to his post for the length of a raid.

**Hit and winded.** A rider whose body comes within 2.2 m of a keeper's post (at a tower's foot for a tower keeper)
winds him: he sits down, does nothing more for the raid, and says "I'm all right, just winded." once. With the ledger
mark `goodwill/dot/van` each keeper gets up once, 5 s after he sits. Nobody is ever killed or hurt in the save.

**Spending.** The cannon takes its 20 litres from the finished tank, as the collection's cannon does, and never takes
the tank below a quarter (250 of 1,000 litres); that is the only thing a keeper spends. The thrower's basket is the
growers' own and costs the store nothing. Both the tank's litres and the ledger's mark are saved fields, so this card
gets one independent review.

**The gate.** While a raid is on and Slack stands at the gate, folk no longer open it; only the player near it does
(7 m, as built). With no warning Slack is at the gate 15 s in.

**The player's hand.** A raid has `raid.hand` once any rider's body was damaged by the player's own weapons or car (the
arena's bodies report a health below the rule's own row) or a fight power was used. Keepers' hits go into the rule's
rows directly, so they never count as his.

**The graduation.** The first raid in waves, `raid.waves > 1`, that ends won with no `raid.hand` and no ledger mark
`home-ground/graduated` is due. It plays once he is on foot on his ground and not up a tower, in the same outing: the
keepers carry him, 8 s round the coop on a ring 4 m out, and drop him in the pond if he has dug one, else at the
coop's door. Finch says "We didn't need you this time. Next time, bring sandwiches." The mark is written when it plays,
and the gate board's news then carries a line for the night. A raid he wins by hand never takes the moment. If he
leaves in a car before it plays, the next raid that qualifies takes it.

**The line after a raid.** One keeper says one line, drawn from `raid.saw` in this order: a tin panel that fell (its
side), a post that stood empty or a keeper who sat down winded, a side the riders came from that no tower reached, and
else the raid went well. The speaker is the keeper whose post it is about, else the first resident. The lines are in
plain words, one full sentence, in `content/home-ground.js`.

**Lug.** When Lug has moved in, the Rats' last wave is led by "the Rats' leader" instead of Lug, and the War party line
says so.

**Easy and the bar.** The measurement runs first and the bar table is touched only if the keepers push the steady
player past 70 on Easy at War party; Medium and Hard get more winnable with keepers, as the design intends.

**Sounds.** `radio.keepers.cannon`, `radio.keepers.egg` and `radio.keepers.cheer` in
`src/world/radio/sounds/radio-home-keepers.js`, each an alias of a sound the game has, with one import line in the
radio's index. `src/sound-bank.js` is not touched.

## Files

New: `src/world/open/home-keepers-rule.js` (posts, what each keeper does, the line after a raid),
`src/world/open/looks/home-keepers-look.js` (keepers at their posts, sitting down winded, the shoulders),
`tools/test-radio-home.mjs`. Changed: `src/world/open/home-raid-rule.js` (the keepers stepped with the raid),
`src/world/open/content/home-folk.js` (each person's post), `src/world/open/home-collection-rule.js` (the cannon and
the thrower shared with raids), `src/world/open/parts/home.js`, `src/world/open/content/home-ground.js` (lines),
`src/world/open/open-cues.js`, and the radio's sound table (`src/world/radio/sounds/radio-home-keepers.js`, one import line; `src/sound-bank.js` is not touched).

## Checks

- `tools/test-radio-home.mjs` (new): each keeper takes the post the rule gives and only once moved in; an empty post
  does nothing; the cannon stops below a quarter tank; a winded keeper sits out and Dot's van gets each up once; a
  raid with keepers is won more often than the same raid without them, over seeds 1 to 100; the line after a raid
  names a real cause; the graduation comes once, on the first raid in waves won without a shot.
- The measurement of RADIO-HOLDOUT-HOME, run again with every keeper at post: Easy at War party still wins between 55
  and 70 of 100 with the player scripted, and the keepers alone, with a braced fence, win at least a third.
- The older suites that name what changes: `tools/test-home-ground.mjs` (which also covers the collection's cannon and
  thrower), `tools/test-home-sneaks-2.mjs`, `tools/test-radio-holdout.mjs`, `tools/test-p4-audio.mjs`,
  `tools/test-sound-bank.mjs`.
- The lane tier once and `npm run build`. One independent review of the raid's outcomes.
- Pictures for Claude's look: every keeper at post in a raid, a winded keeper, and the shoulders.

## How this lane works

- Branch `cloud/RADIO-HOME-KEEPERS` from `origin/integration/wasteland`, once the cards it needs have merged. Push
  that branch when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's
  integration session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-HOME-KEEPERS.md` for each round: what was built, what differs from the card, each check
  and its result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.
