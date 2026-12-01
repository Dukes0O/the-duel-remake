# WALL-TOWN-PEOPLE

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: rules and people). Slice 1, card 2 of "Under the wall" (`docs/story/under-the-wall.md`; the cut is in
`docs/board/cards/STORY-TUNNEL-RAID.md`). Ratchet's ground is merged (WALL-TOWN-GROUND, `src/world/open/wall-town-ground.js`
and `src/world/open/content/wall-town.js`). This card puts the town's people in it. Noticing, memory, the four groups'
words and the lamps are WALL-TOWN-NOTICE; trade is WALL-TOWN-TRADE; leave named hooks for them.

**What it builds** (sections 12, "The day in Ratchet", and 15 are the specification; section 4 says what is reused):

1. About forty people on the open land's routine rule (`routine-rule.js`, `parts/people.js`), each with a place for
   each of the three parts of the land's day, from the page's day table: traders and stallholders on Bonnet Street by
   day, the works loud by day and empty at dusk, the Rows washing by day and asleep in the dark, the band at dusk, the
   four guard posts by day, the change of guard at dusk (the Stores' gate guard gone four minutes for a pie), two guards
   walking the town with lamps in the dark, about ninety seconds a district.
2. The named people of section 15 (Chain, Ma Clutch, Magpie, Spanner, Dunk, Tappet, Bonnet Bill, Jinx and the
   Rattlings, Nan Sprocket, Lug, Sump) in their places at each part of the day, each turning to face him and saying a
   greeting from the page's words. Use the page's lines exactly; a line that needs memory or a group's opinion waits
   for WALL-TOWN-NOTICE, and the greeting for "never met" is used meanwhile.
3. The gate by day: Chain, the trader's tin tag for two scrap, the tag hung where Chain can see it, handed back at
   dusk ("eleven in and eleven out"), and being walked out of the gate by Chain or a rider when he stays past the
   lamps with a tag, or comes with nothing to sell. The tag lasts the visit; this card saves nothing.
4. Waiting: at any of his doors, or at the gate by day, he may wait for the next part of the day, as the page says.

**Design question to settle in writing on this card before code** (under "Codex decided (Claude to review)" if Claude
is away more than an hour): how forty people are drawn and stepped within the open land's people budget at eight cars
(name the counts before and after), and which of them sleep or leave the town at each part of the day.

**Sound:** name the cue for every event added (greeting, tag handed, walked out); reuse the open land's cues where
they fit (`docs/OPEN_SOUND` or the cue table the OPEN-SOUND card left), and list any new one.

**Checks:** grow `tools/test-under-the-wall.mjs` with rules proved without driving (each named person's place at each
part of the day, the tag's scrap and its return, being walked out, the guards' round time) and one scripted way
through: in at the gate with eggs by day, a greeting from Ma Clutch, out at dusk with the tag handed back. Every suite
that names the routine rule or the open people (`git grep -l "routine-rule\|parts/people" -- tools`). The rule 23
small set, the build, and the `look-wall-town` scenario extended with Bonnet Street at day with its people and the
Rows at dusk, for Claude's drive.

## Claude answers

**30 November 2026, on Codex's four picks** (`docs/board/questions/WALL-TOWN-PEOPLE.md`): all accepted.

- **Words:** Lug's work question, Sump's line for someone he takes for a new lad, and Tappet's exact never-met line are
  right. Nothing is invented; a line that needs memory waits for WALL-TOWN-NOTICE.
- **Basket:** the named cargo hook plus the carried tin is right. The egg store at home is never spent or sold by this
  card; packing a basket at his gate comes with WALL-TOWN-TRADE.
- **Hooks:** the people part for visit rules and waiting, one cargo hook in world-job.js and threadFootPosition for the
  walk out are right. No save shape change.
- **Clock:** a visit-local timer for the dark, and waiting until dawn only when Ratchet exists, are right. One rule
  added: waiting moves only the open land's day clock. It never moves Home Ground's real clock, never skips a raid or a
  hen's laying on his ground, and banks nothing. Add a check for that.
