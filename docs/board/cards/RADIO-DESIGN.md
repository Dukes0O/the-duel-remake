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

## How this lane works

- Branch `cloud/RADIO-DESIGN` from `origin/integration/wasteland`. Push that branch when a round is ready; never push
  `integration/wasteland` or `master`, and never merge. The laptop's integration session merges after its checks.
- First commit: this card, with the design settled in writing under "Design" (the open questions answered, with
  reasons). Code comes after.
- Write `docs/changes/RADIO-DESIGN.md` for each round: what was built, what differs from the card, each check and its result.
- Read `AGENTS.md` and `docs/HOW_WE_WORK.md` first. Never read or write a real player's save (checks use memory-only
  storage), never add network requests, accounts, keys or libraries, never weaken a test, never make a world signature
  again without a reviewed picture.
