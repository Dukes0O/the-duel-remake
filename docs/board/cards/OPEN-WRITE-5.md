# OPEN-WRITE-5

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: pages and data files, with node checks only.
**Design:** `docs/story/open-scablands.md`, all of it, and above all sections 12, 17, 18, 19 (with "The second
shelf") and 21. Cut by Claude on 4 December 2026 for the night's work in Codex's cloud.

**For Codex's cloud:** build on `codex/open-write-5` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

## What to write

Three storylines of the second shelf (a race and two finds), each in full, as a page and a data file.

| Id | Title | Kind | Sign | What is fixed, and notes for the writer |
| --- | --- | --- | --- | --- |
| `salt-mile` | The Salt Mile | A rival | `words` | A painted board at the edge of the Whites: "SALT MILE AT DUSK. BRING A CAR YOU CAN LOSE." Lug (a rider of the Road Rats who wanted a fan belt: read `docs/story/threads/market-day.md`) races anybody over one mile marked with oil drums, where the crust holds on the marked line and breaks beside it (read `docs/story/threads/lights-on-the-whites.md` for the salt). **The board's boast is only a boast: no car is ever taken.** The stake is scrap or a promise, in the facts of section 12. At the start line Parrot (read `docs/story/threads/radio-hill-voice.md`) makes a second offer where Lug cannot hear: Sump has bet on Lug, and she will pay double the stake for a race lost by a length. The race itself is the new mission kind `race` (card `OPEN-MISSION-RACE`): write its beat as a mission of kind `race` with the rival `lug`. Ways it ends: won clean (Lug's respect, Sump's lost bet, the race open again each dusk); lost on purpose (scrap, and Dot hears of it); won by pushing Lug off the line onto soft crust (the win stands, and the Rats' door shuts); lost fairly (the stake is gone and Lug offers another go). No best answer between Lug's respect and Sump's temper. Marks at least: `salt-mile/won-clean`, `salt-mile/threw-it`, `salt-mile/won-by-a-foul`, `salt-mile/lost-fairly`. |
| `the-hangar` | The Hangar | A find | `lights` | The Hangar is in the register as a ruin (section 16: "Nobody, and then somebody. Salvage by the truckload. A place another people may move into"). Under tarpaulins at its back are lorry engines, enough to keep Tin Town's cars running for a year. A family of travellers lives in its east bay: three new people at most, named by the writer. Choices: share by the load, a few engines a visit, with the family as keepers (each loaded drive home leaves tracks that the Road Rats follow, so a later load is an `outrun` or the Hangar must be held, `defend`); buy the family out with scrap and take everything at once (they move on, and the page says where they are seen again); take it to Auntie Solder, whose ruling the player must then live with; or bring in the Bus Ring, who set a bench there and keep the family on as keepers. No best answer. A find is somebody's home. Marks at least: `the-hangar/shared-by-the-load`, `the-hangar/bought-them-out`, `the-hangar/family-housed`, `the-hangar/tinkers-moved-in`. |
| `dog-came-back` | The dog that came back | A stranger | `stranger` | At a burnt cart on a road a camp dog runs beside the car and will not be left. She can ride home, where Moss lets her sleep at the gate and she barks at riders before anybody sees them. Or the player follows where she keeps looking: to the Pocket (Parrot's horseshoe of stacked wrecks: read `docs/story/threads/radio-hill-voice.md`), where the Road Rats keep her family, travellers who could not pay a toll, taking wheels off cars. Ways to bring them out: pay what they owe, take them out by car at night (`rescue`), or go home and raise a party (`party-rescue`). Nobody dies and the dog is never hurt. The choice with no best answer is the first one: a good dog kept and no questions asked, or a family brought home and a dog that leaves with them. The family names the dog; until then she has no name, and the player's thoughts call her "the dog". Three new people at most. Marks at least: `dog-came-back/kept-the-dog`, `dog-came-back/followed-her`, `dog-came-back/family-home`. What it needs made: a dog that runs, rides and sits, which is the one new thing. |

## Files and locks

New: `docs/story/threads/salt-mile.md`, `docs/story/threads/the-hangar.md`, `docs/story/threads/dog-came-back.md`, and the three data files of the same names under
`src/story/threads/content/`. Rows at the end of `src/world/open/register.js` and `src/story/people.js` for new
names. No lock. `OPEN-WRITE-4` and `OPEN-WRITE-6` write six other storylines at the same time: read their rows
in section 19 and write no file of theirs.

## What each page holds

One page for each storyline, at `docs/story/threads/<id>.md`, in the form of the ten pages already there. Read
`docs/story/threads/mall-road-toll.md` and `docs/story/threads/lights-on-the-whites.md` whole before writing: they are
the worked examples, with `docs/story/open-scablands.md` section 21. In this order:

1. A table of what the storyline reads and what it writes.
2. When it can begin, in the facts of section 12, and its sign, of the kind this card names.
3. Its cast as roles (section 18, part 2) and the people in it.
4. "Where things stand, in this example": the one state of the land and the ledger that the scenes are written for.
5. Scenes. Each has what the player sees and hears, the thoughts, the talk, a table of choices with section 21's
   columns (You do, Plain to see, Your thought, Kept out of sight), and the ledger when the player leaves.
6. How you can lose. What it costs never to follow the sign. What this changes later.
7. For each fact it reads: what happens when nobody ever wrote that fact. Every storyline can be played alone.
8. Crossings: at least three rows of "when this has happened, this changes". The second table of "The second shelf"
   in section 19 gives the rows already promised; keep them.
9. What it takes to play, in sittings. What it needs made, new or in hand. Sound cues, named `open.<thing>.<event>`,
   with one line each.
10. New names: every person, people, place, scarce thing and mark the page brings in, with one line each.

## The data file

One file for each storyline, at `src/story/threads/content/<id>.js`, with a default export in the shape of section 18,
as the ten files beside it have: `id`, `title`, `kind`, `reads`, `writes`, `cast`, `starts`, `sign`, `beats`, `ends`
and `ignored`. It uses only the facts and the effects of section 12 and the mission kinds of
`src/world/open/content/mission-kinds.js`. Every line a player reads is in the file exactly as the page has it.
**Nothing loads the new files yet:** the card that brings each storyline into the land adds it to the list. New
people and places are added as rows at the end of `src/world/open/register.js` and `src/story/people.js`, and nowhere
else; two other cards add rows there tonight, so add and never reorder.

## Rules for the writing

- **No storyline's file names another storyline.** The page may, in its crossings. A storyline reads the marks
  another leaves and moves no other storyline. A mark begins with the storyline's own id: `<id>/<what-was-done>`.
- **Every line is a whole plain sentence that a person would say** (Kyle, 19 November 2026): no fragments, no em dash,
  nothing clipped. Read `docs/story/night-2-lines-review.md` first. The player is about twelve and is not talked down to.
- **Talk bubbles and thought bubbles only, and nothing is shown that a person standing there would not know**
  (`docs/story/five-cold-nights.md`, section 2).
- **Real choices** (Kyle, 18 November 2026). Each choice has a cost the player can weigh before choosing. At least one
  choice in each storyline has no best answer. Where it can be, a choice is made by going somewhere or doing something.
- **Danger is felt in play.** At least one scene is driven or walked with something to lose. Nobody dies, nothing saved
  is wiped, no car is taken and no screen says the game is over.
- **A reason before a fight** (Kyle, 11 November 2026): the player knows who is being fought, and why, before it starts.
- **It uses what stands.** Every person named here already has lines on another page: read that page and contradict
  nothing on it, in what the person knows, wants or how the person speaks. A storyline needs one new made thing at most.
- **Three sittings of about ten minutes at most,** which may be days apart. One keyboard, one player at a time.
- **Not in any of them:** an aircraft, a boss fight, a well claimed, a fence built or a tower raised. Those wait for
  Kyle. A page may say what the join with the town will add later.

## Checks

1. Each data file loads: `node -e "import('./src/story/threads/content/<id>.js').then(m=>console.log(m.default.id))"`.
2. `checkThread` of `src/world/open/check-tables.js` on each file, with nothing reported.
3. `node tools/test-thread-shape.mjs`, `node tools/test-open-threads.mjs`, `node tools/test-thread-crossings.mjs` and
   `node tools/thread-crossings.mjs --check`. If one of them counts storylines or lines and the count moves because
   three storylines were added, change the count and say so in the change note; change no other assertion.
4. `node tools/test-board.mjs`, `node tools/test-repo-hygiene.mjs`, the four guards once and `npm run build`.
5. Read every line against the rules above before handing over, and say in the pull request that this was done.

**For Claude to run.** The reading of every line at the merge, as OPEN-DIALOGUE-REVIEW did for the first ten.

Never wait on a question: write it to `docs/board/questions/OPEN-WRITE-5.md` (what needs deciding, the options, your pick)
and carry on with your pick. Write `docs/changes/OPEN-WRITE-5.md` (15 lines at most, with a **Removed** line).

## Claude answers
