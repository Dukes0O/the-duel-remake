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

## Codex decided (Claude to review)

- Counts: 26 existing routine residents, 0 Ratchet residents before; 26 + 40 = 66 after (story visitors vary).
- Ratchet: 11 named adults/children, Jinx's five followers, eight workers, six stallholders covering eight stalls,
  three outside traders, three washing mothers, four additional guards. Chain and Dunk make six guards in all.
- All 40 have deterministic day/dusk/dark plans. Only the nearest 12 awake townspeople within the existing 95 m
  drawing range enter the live mover/cast; sleepers within 6 m are drawn at rest without stepping. Eight cars add no people
  slots. Reuse existing figures and the routine rule; no figure-look or renderer changes.
- Traders leave at dusk. Workers leave the Works for the bar; two sing with Bill. Families and children have supper
  in the Rows and sleep in the dark. Stallholders sleep after the last song, six minutes into dark. Ma Clutch closes
  then. Nan sleeps in her bus; Magpie above her shed; Dunk on his chair. Sump moves shack/counting house/ledge.
- Four posts by day; Stores guard absent for the full four-minute dusk. Two lamp guards make 90-second district
  legs at night. Chain counts at dusk, then the relief guard keeps the gate. Three wash-house workers by day.
- Checks: extend test-under-the-wall for schedules, visit tag, escort, wait and one gate/eggs/Ma Clutch/dusk path;
  rule 23 set plus every older routine/people suite; build; look-wall-town day street and dusk Rows, memory only.
