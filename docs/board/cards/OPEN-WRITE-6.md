# OPEN-WRITE-6

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: pages and data files, with node checks only.
**Design:** `docs/story/open-scablands.md`, all of it, and above all sections 12, 17, 18, 19 (with "The second
shelf") and 21. Cut by Claude on 4 December 2026 for the night's work in Codex's cloud.

**For Codex's cloud:** build on `codex/open-write-6` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

## What to write

Three storylines of the second shelf (friends who disagree, and the ships), each in full, as a page and a data file.

| Id | Title | Kind | Sign | What is fixed, and notes for the writer |
| --- | --- | --- | --- | --- |
| `whose-tools` | Whose tools | A feud | `thing` | Read `docs/story/threads/market-day.md` first and keep to every word Gasket and Marigold say there: Gasket mends anything with a wheel on it for anybody, she mended the buggy that went through the Glasshouse's glass, and she has been sorry for that job ever since. The player comes to the Bus Ring for a part and finds a Road Rats' buggy up on blocks. Section 17's rule is the storyline: the Glasshouse goes Wary of a player who is the Ring's friend, until somebody says something aloud. Choices: ask Gasket to turn the Rats' work away, and then be there when Sump's riders come for their buggy (`defend`); carry Gasket's own words to Marigold, who listens according to the Glasshouse's word for the player; do what Marigold asks, which is to go into the Ring at night and undo what Gasket tightened, so that the Rats stop trusting her work (`onfoot`, unseen), which works and costs the tinkers their living; or tell Marigold that the Ring is a friend as well, and take her coolness. No best answer anywhere in it. Marks at least: `whose-tools/ring-refused-the-rats`, `whose-tools/spoke-for-gasket`, `whose-tools/spoiled-the-buggy`, `whose-tools/kept-both-and-said-so`. |
| `night-mail` | The night mail | A need | `call` | Hetty calls on the car's radio after dark: the ships' set has lost a valve, Radio Hill has one spare, and the ships must answer the dawn call or the Deck Folk's other parties will count them lost (read `docs/story/threads/radio-hill-voice.md` for Hetty, Bern and Parrot, and `lights-on-the-whites.md` and `docs/story/ships-in-the-sand.md` for Captain Imre, Wick and Sprat). Everything said on the air is heard by somebody. Ways to carry it: the road with lamps lit (fast, and riders who heard are waiting: `outrun` or `rider-fight`); the Whites with lamps out (slow, by the Bell Buoy's bell if it was found, and losing the way is the danger: `drive`); or the Walkers on foot over two nights, which is safe and misses the dawn. On the way a voice that sounds like Bern asks which road the car is on; a player who has heard two voices before can tell. A valve broken or late is not the end: Bern can make the old one serve for one call, at a cost the page names. Afterwards Captain Imre asks who may listen to the ships' channel: Tin Town alone, every friend, or nobody but the ships. No best answer. Marks at least: `night-mail/valve-delivered`, `night-mail/dawn-missed`, `night-mail/told-the-voice`, `night-mail/channel-shared`, `night-mail/channel-kept`. |
| `the-beacon` | The beacon | A thing to build | `flare` | A shore party of the Deck Folk is lost on the salt again, and its flare is the sign. The Bell Buoy (read `docs/story/threads/lights-on-the-whites.md`; it is found here if it was never found there) has a lamp housing with no lamp in it. Building is done by hand and in the car: fetch a lamp glass and oil from Wick aboard the ships (`drive`), carry them up and light it (`onfoot`). **This is a lamp on a buoy that already stands, not a tower of The watch line: nothing here raises a tower, claims a well or builds a fence.** The choice with no best answer: lit every night (every shore party comes home, and riders steer for it too, so the first lit night is a `lookout` or a `defend`); lit only on nights when Radio Hill says a party is out (needs the ships back on the air); or left dark, with each party guided in by car when a flare goes up. The lit lamp is drawn on the land at night and on the big map, which is the one new thing. Marks at least: `the-beacon/lit-every-night`, `the-beacon/lit-on-the-word`, `the-beacon/left-dark`, `the-beacon/held-the-buoy`. |

## Files and locks

New: `docs/story/threads/whose-tools.md`, `docs/story/threads/night-mail.md`, `docs/story/threads/the-beacon.md`, and the three data files of the same names under
`src/story/threads/content/`. Rows at the end of `src/world/open/register.js` and `src/story/people.js` for new
names. No lock. `OPEN-WRITE-4` and `OPEN-WRITE-5` write six other storylines at the same time: read their rows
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

Never wait on a question: write it to `docs/board/questions/OPEN-WRITE-6.md` (what needs deciding, the options, your pick)
and carry on with your pick. Write `docs/changes/OPEN-WRITE-6.md` (15 lines at most, with a **Removed** line).

## Claude answers
