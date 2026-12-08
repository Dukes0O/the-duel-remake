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

Settled by Claude on 8 December 2026. The whole design is `docs/story/the-radio.md`, with a one-page summary for Kyle
at the top. Each question above is answered there, and the reasons are here.

1. **Trade** (section 3). Four goods, each one load: a crate of eggs, four cans of water, a drum of fuel, a box of
   parts. The car carries one load and the flatbed ten, as Home Ground's raid and the Timber Road already do. Seven
   places want them, each wanting some goods badly and having plenty of others; a want moves with deliveries, trouble,
   a nightly named draw and the storylines' facts. A person names one price in one sentence, and the word of that
   place changes it. Reason: it uses what the land already keeps (eggs, the tank, Moss's drums, wrecks, the word), so
   a child learns it by driving, never from a table. A load is never saved, so the first trade card is off the save.
2. **Trouble** (section 4). A call needs a set at both ends, so who can call grows with friends and masts. A friend
   calls when riders, a breakdown, a chase or a shortage hits. Calls come only while the player roams free, with a new
   hold system `calls` that every job holds, so missions, talks and acts with a clock are never interrupted. About one
   call in a quarter of an hour, three at most in a sitting. "I can't come now" costs nothing; promising and never
   coming costs a word; an unanswered place is knocked about and the riders grow bolder there. Reason: Kyle's balance
   between a storyline straight through and a free half hour, and a pre-teen player who must be able to say no.
3. **The hold-out** (section 5). Our own form: one heart to guard, three approaches, waves that grow, a lull between
   them to mend, and pick-ups dropped by wrecks that last only for that fight, with something ridiculous at three of a
   kind. Four waves on Easy (about four minutes) to six on Hard (about seven and a half). One new foot kind, the
   wrecker. Easy is measured at 55 to 70 wins in 100 scripted players. Reason: Gratian loves waves that never stop, and
   every piece already exists (`defend`, the foot fight rule, rider cars, Home Ground's raid), so only the form is new.
4. **Marks that stay** (section 6). A lookout, a beacon, an outpost and a mast, built by hand with Home Ground's
   hammer at building spots, named by the player, and kept for good in a new optional part of the save,
   `world.open.built`. The first spot is the Rim, the top of the ridge at the land's edge, where Kyle stood. Reason:
   Kyle asked for something permanent there; a lookout on the Rim fills the big map from the highest ground a car
   can reach. Marks are called `built` in the code, so nobody confuses them with the ledger's marks.
5. **How it meets the rest** (sections 7 and 9). The radio draws no trouble calls while Five Cold Nights runs, and reads
   what the act left. Home Ground is the farm and the fort, and about one raid in three becomes a big night in waves.
   Tin Town sells drums, buys parts and has the set where wants are heard; it is never the place of a radio hold-out.
   All nineteen storylines meet the radio through facts in a table; none names the radio's files and the radio names
   none of theirs.
6. **The build cards** (section 10). Ten cards, each one lane round, all `claude-cloud`: RADIO-GOODS, RADIO-WANTS,
   RADIO-HOLDOUT-RULE, RADIO-HOLDOUT-HOME, RADIO-CALLS (the first slice for Kyle), RADIO-CALLS-PLACES, RADIO-LOOKOUT,
   RADIO-RIM, RADIO-OUTPOST-MAST and RADIO-MARKS-TROUBLE. All are behind a new `dev` switch, `scablands-radio`.

Three things wait for Kyle, asked in the summary: where on the edge he stood, whether calls may come during Five Cold
Nights (the design says no), and whether every raid should come in waves (the design says one in three). The first
two build cards wait on Kyle until the director has taken him the summary.

## How this lane works

- Branch `cloud/RADIO-DESIGN` from `origin/integration/wasteland`. Push that branch when a round is ready; never push
  `integration/wasteland` or `master`, and never merge. The laptop's integration session merges after its checks.
- First commit: this card, with the design settled in writing under "Design" (the open questions answered, with
  reasons). Code comes after.
- Write `docs/changes/RADIO-DESIGN.md` for each round: what was built, what differs from the card, each check and its result.
- Read `AGENTS.md` and `docs/HOW_WE_WORK.md` first. Never read or write a real player's save (checks use memory-only
  storage), never add network requests, accounts, keys or libraries, never weaken a test, never make a world signature
  again without a reviewed picture.
