# WALL-TOWN-TRADE

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: rules and saves). Slice 1, card 4 of "Under the wall" (`docs/story/under-the-wall.md`; the cut is in
`docs/board/cards/STORY-TUNNEL-RAID.md`). Ratchet's ground, people and noticing are merged
(`src/world/open/wall-town-ground.js`, `wall-town-people-rule.js`, `wall-town-notice-rule.js`, the optional
`open.wallTown` record at version 1). This card lets him trade there. It saves, so it keeps the lane tier and one
independent review.

**What it builds** (the page's sections 13, "Prices, and what the shops hold", and 14, "Buy and sell", "Listen" and
the first three rows of "What people ask of him", are the specification):

1. **Packing at his gate:** a basket packed at his own gate from his real stores (eggs, dark eggs, vegetables, a power
   food, scrap) before an outing, carried in and spent or sold in Ratchet, what is left carried home. This replaces
   the people card's carried-tin stand-in for the cargo hook. Nothing is spent from his stores except what he packed.
2. **The shops** of the page's table, with their stock and base prices in scrap: the Flat Tyre, Magpie, the parts
   stall, the dough stall, an outside trader's pitch. Tappet's bikes and buggies and the Rows' family's hens wait for a
   Friendly word (the hooks are in; sell only when the word is reached). What Magpie sells back that was taken from him.
3. **Prices** moved by the three things the page names: the group's word (from WALL-TOWN-NOTICE), the lamps, and want
   (a thing the town has lost costs double until made good; leave the hook for later cards' losses).
4. **Selling,** and what he sells them coming back: eggs sold to Ma Clutch in her pies that evening (a line); a power
   food sold to Magpie eaten by a Rat at his own fence on their next raid, through the home raid rule (a sneak who runs
   like a buggy, or one nobody can get near). Nobody warns him; he finds out at dusk, at home.
5. **Fair trade moves the Market's word:** a step for every five fair trades, as far as Friendly (the hook
   WALL-TOWN-NOTICE left). A "customer" memory for each named person he trades fairly with.
6. **The things heard** of the "Listen" table, each once, the first time it applies, by standing near; the day's word
   among them. Sump's "We ride at the next dusk" calls his fence's raid a full day early through the home raid rule.
7. **The first three asks:** Ma Clutch (after two sales of eggs: a dozen every visit; her yard door and loft), Jinx (after
   a fried dough or a ride: her kite on the armoury's roof; the Rattlings whistle when a guard is coming, for good), and
   Chain (after three visits with the tag always handed back: a second tag for five scrap; with two tags he may stay the
   night in the bar's loft and the count comes right). Each may be done more than one way or refused, and none is
   needed for anything else.
8. **A string of firecrackers** from Magpie, thrown, draws everybody within thirty metres to the noise for twenty
   seconds.

**Saves:** add to the optional `open.wallTown` record only what must outlast a visit (the asks' progress and outcomes,
the things heard, trade counts, what Magpie holds of his). Bump the town record's version with a migration from version
1, never touching the enclosing open record or anything already saved. Old saves keep their bytes until he visits.

**Design questions to settle in writing on this card before code** (under "Codex decided (Claude to review)" if Claude
is away more than an hour): where the basket is packed and how the player sees what is in it; how a night in the loft
with two tags ends (it must not add a day to the cold night: the night passes only at the hearth, as the people card's
merge settled); and how the power-food raider is chosen at his fence.

**Sound:** name a cue for each new event (a sale, a purchase, a thing heard, an ask offered and done, the firecrackers);
reuse the open land's cues where they fit and list any new one.

**Checks:** grow `tools/test-under-the-wall.mjs` with rules proved without driving (each price under each word and
lamp; packing and carrying home; each sale's later effect; each ask's trigger, ways and refusal; the night in the loft
not adding a day; the firecrackers' draw) and one scripted way through (pack eggs, tag in, sell to Ma Clutch, hear the
day's word, out at dusk with scrap). A save fixture: version 1 migrates to the new version and round-trips; an old save
keeps its bytes. The lane tier, every suite naming the home raid rule, the open record or the ledger, the build, one
independent review, and `look-wall-town-people` extended with a sale at the Flat Tyre for Claude's drive.

## Claude answers

## Codex decided (Claude to review)

- Pack at his own gate with F, in a repeatable basket menu showing each carried amount and the stores left. Scrap comes from his home store. The first basket reserves goods until town entry; quitting beforehand leaves stores intact. After town entry the saved basket returns its unused goods at the home gate.
- Two tags let him rest in the Flat Tyre loft until dark, with the count settled. He wakes in the same dark, can leave, and passes the night only at his own hearth. No ledger night or new dawn is made here.
- The next real home raid consumes Magpie's oldest sold power food. A seeded draw selects one rider; fire peppers give buggy speed, stink garlic keeps people away, and the other foods use their existing power rules where applicable. Test rides consume none.

## Assertions for Claude's written review

- `test-under-the-wall`: tag fees and bribes spend packed scrap, so the career wallet stays unchanged; the carried-tin fixture becomes a real basket. A paid tag is checked by its one balance deduction, since the saved town record also emits a choice. F at Ma now opens her shop rather than the greeting it replaces.
- `test-town-vehicles`: the exact registered vehicle list adds the two Friendly Ratchet purchases. Existing vehicle ids, dimensions and rules keep their assertions.
- Added checks cover deferred v1 migration and byte preservation, verified backup, prices, store conservation, asks, loft time, raid food, and every firecracker target within the existing visible-cast limit. No tolerance or replay fingerprint was loosened.
