# WALL-TOWN-NOTICE

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: rules and saves). Slice 1, card 3 of "Under the wall" (`docs/story/under-the-wall.md`; the cut is in
`docs/board/cards/STORY-TUNNEL-RAID.md`). Ratchet's ground and people are merged (`src/world/open/wall-town-ground.js`,
`src/world/open/wall-town-people-rule.js`, `src/world/open/content/wall-town-people.js`). This card makes the town
notice him, remember him and show how wary it is. It is the first Ratchet card that saves: it keeps the lane tier and
one independent review (AGENTS rules 17 and 23, "Not covered").

**What it builds** (the page's section 13, "The rules that make it free", is the specification):

1. **How he is dressed:** his own clothes, a trader's tag, a Rat's jacket and goggles, a works apron and a tool, a
   guard's armband, each belonging where and when the page's table says, and what gives each away. He changes dress
   only out of sight (behind a door, in the wash-house). Carrying and running make people look twice. This card gives
   the tag (already built) and the player's own clothes; the jacket, apron and armband exist as dress states that later
   cards hand to him (WALL-KEPT, WALL-TOWN-TRADE), with a QA way to put each on.
2. **Where he is:** every place Open, Lived-in or Kept, by the hour, as the page's table says.
3. **How one person notices him:** sight and hearing by the page's distances (halved hearing while the band plays),
   the three questions, the four steps (going about, looking twice, coming over, sure) at two seconds of clear view a
   step, a step back for ten seconds out of sight; children who follow and never challenge, and a sure child who runs
   to tell a grown-up in about fifteen seconds. The challenge "Wheels up!" with the day's answer of three, heard said
   aloud at the bar and the back door; five scrap held out works once a visit on anybody but Spanner and Chain. "Sure"
   at this card means the person shouts and goes for the bell post, or a guard takes hold of him and walks him out at
   the gate; the bell itself and the pen are WALL-BELL-PEN.
4. **What each person remembers:** each named person keeps one of the page's six words for him from visit to visit,
   saved, and acts on it. People without names use their district's word.
5. **What each part of the town thinks of him:** the four groups (the Market, the Works, the Rows, Sump's own) with
   the five words, kept in the ledger like any other people's word, each starting at Strangers, rising and falling by
   the page's table for the things this slice can do (fair trade waits for WALL-TOWN-TRADE; leave the hook).
6. **The lamps on the bell post:** one, two or three, lit by the page's causes, doing what the page says each does,
   coming down one for every visit with nothing new noticed and one for every two sittings away. The lamps drawn lit on
   the post, readable from the street and the rim, and the only measure the game shows.

**Saves.** One optional record for the town in the open land's record (what each named person remembers, the lamps,
the day's answer if it must persist, the visit count), made only on his first visit. Old saves load unchanged and save
back byte for byte until he visits. Never wipe or hide anything already saved (AGENTS rule 18). Name the save version.

**Design questions to settle in writing on this card before code** (under "Codex decided (Claude to review)" if Claude
is away more than an hour): where the four groups' words sit in the ledger beside the existing peoples; what a
"sitting" is for the lamps coming down (the game's existing sitting count, if one exists); and how the person who is
sure is shown on screen without a bar (the page says he reads it from what the person does).

**Sound:** name a cue for each new event (a head turning, "Wheels up!", a lamp lit, a lamp taken down, a child running
to tell); reuse the open land's cues where they fit and list any new one.

**Checks:** grow `tools/test-under-the-wall.mjs` with rules proved without driving: each dress in each place at each
hour; a person's three questions and the steps by clear-view time; the band halving hearing; a child never
challenging; the right and wrong answers; each memory word's effect; each group's rise and fall; the lamps' causes and
their coming down. One scripted way through: in at the gate with a tag, a challenge passed with the day's answer, out
at dusk. A save fixture: an old save loads and saves unchanged; a save with the town's record round-trips. The lane
tier (`node tools/run-tests.mjs --tier lane --changed --jobs 4`), every suite naming the ledger's peoples or the open
record (`git grep -l "ledger\|open-record" -- tools`), the build, one independent review of the code and the save, and
`look-wall-town-people` extended with a person looking twice and the lamps lit, for Claude's drive.

## Codex decided (Claude to review)

- The four words use ledger IDs `ratchet-market`, `ratchet-works`, `ratchet-rows`, `ratchet-sumps-own`, beside the existing peoples. They are written at the first visit only.
- A sitting is the existing `open.home.raids.sittings` count. Keep the last observed count and the sitting of the last visit; two complete sittings without Ratchet lower one lamp. No new clock.
- A sure adult shouts and runs toward the bell; a guard starts the existing walking escort. A sure child runs to an adult. Stops, facing and movement show the steps, without a meter.
- Save: optional `open.wallTown`, version 1; enclosing open record stays version 1. No migration or eager default. Validate and preserve unknown versions by refusing settlement, never replacing them.
- Integration hooks required by this card: `parts/people.js`, `open-effects.js`, `open-save.js`, `story/people.js`, `open/register.js`, the ledger page's four-word projection (`story/ledger.js`, `story/ledger-ui.js`), and `site-view.js` for read-only lamp updates. Only the bell lamp mesh in `looks/wall-town-look.js` is changed.
- The old immediate escort assertions are replaced: darkness or an empty basket cannot reveal an unseen person. The route still must walk him all the way out; new sight/approach checks prove when it begins. Claude's rule 18 review of these assertions is owed.
- A saved pending departure closes an outing ended with Quit on the next outing, before a new visit. See `docs/board/questions/WALL-TOWN-NOTICE.md`; no App handler or new save clock.
- Review found that Friendly Ratchet groups could enter unrelated market casts. Mark these four groups local-only and exclude them in the named `story/threads/cast.js` hook, while keeping their ledger IDs valid.
- The lane exposed the old hens import guard refusing Ratchet's existing roof helper. The `test-home-hens-look.mjs` hook now allows this exact drawing import and still forbids simulation imports. Claude's assertion review is owed.
## Claude answers

**30 November 2026, on Codex's decisions and its question** (`docs/board/questions/WALL-TOWN-NOTICE.md`): all accepted.

- The four words as `ratchet-market`, `ratchet-works`, `ratchet-rows` and `ratchet-sumps-own` beside the existing
  peoples, written at the first visit only: right.
- A sitting as the existing `open.home.raids.sittings`, two whole sittings away lowering one lamp, no new clock: right.
- A sure adult shouting and running for the bell, a guard starting the walking escort, a sure child running to a
  grown-up, and the steps shown by stops, facing and movement with no meter: right.
- The optional `open.wallTown` record, version 1, with the open record unchanged, unknown versions kept and never
  replaced: right.
- **Leaving through Quit:** the pending departure saved in the town record and settled on the next outing's first town
  tick, before a new visit is counted, is right. One rule: a quit must never leave him worse off than walking out at
  the gate would have, and never better. Add a check that quitting and walking out give the same town record.
- The three-lamp search by the town's ladders and stairs, room by room and round each closed home: right. The bell and
  the pen stay with WALL-BELL-PEN.
