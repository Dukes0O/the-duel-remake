# RADIO-DESIGN

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 8 December 2026, on the balance the game keeps: a player can follow a storyline straight through, or spend
half an hour exploring, building and fighting. His example: a player runs an errand, a box of eggs down to Dot's
diner, and on the way home to Tin Town a radio message says the diner is being harassed, so the player goes out and
joins a skirmish to chase the raiders off. It mixes action with ordinary community building. He also drove to the very
edge of the Scablands, up to the top of the steep cliff, and said it would be good to be able to do something permanent
there. Gratian loves intense battles: the Scrap Dome, Show Night, and the waves that never stop in Vampire Survivors.

This card is design only. It writes the design and cuts it into build cards; it writes no game code.

## Read first

`docs/story/open-scablands.md` (skirmishes, services, the neighbours' standing from -100 to 100, and sections 18 to 21
on storylines as data), all of `docs/story/threads/` (eighteen storylines; market day, the radio hill voice, the
beacon and somebody else's flag first), `docs/HOME_GROUND.md` (the hens, raids, building), `docs/board/decisions.md`
(the story, Home Ground, the long horizon, a pre-teen player, losing is fine), `docs/FEUDS_AND_RUNS.md`, and
`docs/story/five-cold-nights.md`.

## What the design must answer, in `docs/story/the-radio.md`

1. **Trade.** A handful of goods (eggs from Home Ground's hens, water, fuel, parts), the places that want them, prices
   that differ by place and change with what has happened, and how goods are carried. No paperwork, no menus of
   numbers: a player sees what a place wants by going there or hearing it on the radio.
2. **Trouble.** Who calls on the radio and why (the facts and standings the storylines already keep), how often, what
   happens when a player answers and when a player ignores a call, and how a player busy with a storyline is left
   alone (missions already hold off skirmishes).
3. **The hold-out fight.** A new kind of fight for radio calls and for raids on Home Ground: waves that keep coming and
   grow, with things to pick up during the fight that make the player stronger for that fight. On foot, in the car or
   both; three to eight minutes; Easy won about six times in ten. It is our own form, built from the fights on foot,
   the hand weapons and the rider cars the game has.
4. **Marks that stay.** What a player can build out on the land, and what each does: a lookout that shows the land
   around it on the big map, a beacon, an outpost to save at, a radio mast on high ground that reaches farther
   places. The cliff at the edge of the land is the first site.
5. **How it meets the rest:** the eighteen storylines (through facts), Five Cold Nights, Home Ground and Tin Town.
6. **The build cards,** in order, each with its checks, small enough for one lane round each.

Write it for Kyle: plain prose, a picture or two drawn in code where a picture says it faster. Then stop: push the
branch with a one-page summary at the top of the design page. Kyle reads the summary before anything is built.

## Design

Settled by Claude on 8 December 2026, and revised the same day with Kyle's answers to the first summary. The whole
design is `docs/story/the-radio.md`, with a one-page summary for Kyle at the top. Each question above is answered
there, and the reasons are here.

1. **Trade** (section 3). Four goods, each one load: a crate of eggs, four cans of water, a drum of fuel, a box of
   parts. The car carries one load and the flatbed ten, as Home Ground's raid and the Timber Road already do. Seven
   places want them, each wanting some goods badly and having plenty of others; a want moves with deliveries, trouble,
   a nightly named draw and the storylines' facts. A person names one price in one sentence, and the word of that
   place changes it. Reason: it uses what the land already keeps (eggs, the tank, Moss's drums, wrecks, the word), so
   a child learns it by driving, never from a table. A load is never saved, so the first trade card is off the save.
2. **Trouble** (section 4). A call needs a set at both ends, so who can call grows with friends and masts. A friend
   calls when riders, a breakdown, a chase or a shortage hits. Calls come only while the player roams free, with a new
   hold system `calls` that every job holds, so missions, talks and the story's nights are never interrupted. Kyle's
   answer: calls start from the first day, not after Five Cold Nights, because they lengthen the time to finish the
   story, and come about once every 15 minutes, one number to change after play. "I can't come now" costs nothing, so
   a player far away just says no; promising and never coming costs a word; an unanswered place is knocked about and
   the riders grow bolder there. Reason: Kyle's balance between a storyline straight through and a free half hour,
   and a pre-teen player who must be able to say no.
3. **The hold-out** (section 5). Our own form: one heart to guard, three approaches, waves that grow, a lull between
   them to mend, and pick-ups dropped by wrecks that last only for that fight, with something ridiculous at three of a
   kind. Four waves on Easy (about four minutes) to six on Hard (about seven and a half). One new foot kind, the
   wrecker. Easy is measured at 55 to 70 wins in 100 scripted players. Reason: Gratian loves waves that never stop, and
   every piece already exists (`defend`, the foot fight rule, rider cars, Home Ground's raid), so only the form is new.
4. **Marks that stay** (section 6). A lookout, a beacon, an outpost and a mast, built by hand with Home Ground's
   hammer at building spots, named by the player, and kept for good in a new optional part of the save,
   `world.open.built`. Marks are called `built` in the code, so nobody confuses them with the ledger's marks. Kyle does
   not remember where he climbed the cliff, so the Rim is the place on the land's edge nearest Tin Town that a car can
   climb, about a kilometre east of Tin Town on a first look at the heights: a face too steep head-on, climbed across at
   an angle, which is the hillside driving on decisions.md's "Keep these" list. Nothing in the car changes for it, and
   RADIO-RIM measures the real land by driving it before it names the site.
5. **What goodwill pays** (section 7, Kyle's new direction). Good turns are remembered, one sentence and one ledger
   mark each, at most one a people a banked night. Five steps (Strangers, Friendly, Sworn, One of us, Family) bring
   prices that fall from full to nothing, first in line when a people is short, and favours by particular people:
   Odessa's sand tyres and new springs, the arcade keeper's second cabinet with a completely different game, and
   favours from Dot, Hetty, Marigold and Gasket. Each is said by the person in a sentence; no number is shown. Reason:
   the word alone stops at Sworn after two good deeds, and Kyle asked for goodwill that grows over time. The tyres and
   springs change only the ground row the world job reads, so every race replay stays byte for byte the same.
6. **Home Ground grows up** (section 8, Kyle's new direction). Raids stay random, and the Road Rats' feud shortens the
   time between them and adds waves (one wave at Watching, as built, to four at War party). A home raid never moves the
   feud, so raids never feed themselves. The people who move in keep posts by a fixed rule, so the ground holds a raid
   with less of him and finally without him; he can join, climb the tower and fight from it, or stay away. Timber from
   the Timber Road builds a braced gate, firing steps, the gatehouse and a tall tower from which he works the egg
   thrower. The forest's own cards come later, and section 8.6 lists what they would need. Reason: it builds on
   `docs/HOME_GROUND.md` (raids, bracing, Finch, the folk, the collection's cannon and thrower) and adds no second
   system.
7. **How it meets the rest** (sections 9 and 11). Five Cold Nights' nights hold calls off, and the radio reads what the
   act left. Tin Town sells drums, buys parts, has the set where wants are heard, and holds the forge and the arcade on
   the ladder; it is never the place of a radio hold-out. All nineteen storylines meet the radio through facts in a
   table; none names the radio's files and the radio names none of theirs.
8. **The build cards** (section 12). Fifteen cards, each one lane round, all `claude-cloud`, in four lanes: trade
   (RADIO-GOODS, RADIO-WANTS, RADIO-LOOKOUT, RADIO-RIM, RADIO-OUTPOST-MAST), fight (RADIO-HOLDOUT-RULE,
   RADIO-HOLDOUT-HOME, RADIO-CALLS, RADIO-CALLS-PLACES), goodwill (RADIO-GOODWILL, RADIO-FORGE-UPGRADES,
   RADIO-ARCADE-TREAT) and home (RADIO-HOME-KEEPERS, RADIO-HOME-TIMBER), joined by RADIO-MARKS-TROUBLE. All are
   behind a new `dev` switch, `scablands-radio`.

Kyle answered the three questions of the first summary on 8 December (the Rim, calls from the start, raids by feud).
The first two build cards still wait on Kyle until the director has taken him the revised summary.

## How this lane works

- Branch `cloud/RADIO-DESIGN` from `origin/integration/wasteland`. Push that branch when a round is ready; never push
  `integration/wasteland` or `master`, and never merge. The laptop's integration session merges after its checks.
- First commit: this card, with the design settled in writing under "Design" (the open questions answered, with
  reasons). Code comes after.
- Write `docs/changes/RADIO-DESIGN.md` for each round: what was built, what differs from the card, each check and its result.
- Read `AGENTS.md` and `docs/HOW_WE_WORK.md` first. Never read or write a real player's save (checks use memory-only
  storage), never add network requests, accounts, keys or libraries, never weaken a test, never make a world signature
  again without a reviewed picture.
