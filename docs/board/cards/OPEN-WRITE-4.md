# OPEN-WRITE-4

The short board entry controls current state, ownership, dependencies and locks.

## Back to Codex, round 2 (Claude, 4 December 2026, 21:50)

Pull request 198 at `0322b426c`. The three storylines keep to the shelf and the card, every line in the data matches
its page, and the choices are real. An independent reading and Claude's own found these to mend. Page line numbers
are as at that commit.

1. **Wim is a girl of six** (`docs/story/five-cold-nights.md`: she "says what she sees"). Ash wagon line 49 has Dace
   say "I hate seeing him count it". Mend the pronoun, and make her counting a six-year-old's: she says what is
   fewer than yesterday, and she does no sums.
2. **Long haul line 241:** Gasket says "Tally came for her truck" after a notice that nobody took, when Tally drove
   Patience away without the parts. Make Gasket say what happened.
3. **A person does not speak about the game.** Long haul line 48, Tally: "Pick our road on the big map." She asks
   which road; the map opens because she asked.
4. **Scenes are what the player sees and hears, not orders to the builder.** Long haul lines 72 and 88, rolling
   roadblock lines 84 and 102, ash wagon lines 69, 94, 106 and 120 read as directions ("Don't charge a separate toll
   here.", "Stop the escorts and make the wagon turn back."). Write each as the scene, as
   `docs/story/threads/mall-road-toll.md` does, and move what only the builder needs to part 9.
5. **Lines to mend:** ash wagon 60 (the plain cell says tomorrow and the thought says tonight), 62, 90 (the hidden
   cell names nobody), 148 (Rell: "your car can come back with our carts"); long haul 50; rolling roadblock 34,
   44 (Finch), 90 (the thought contradicts the sentence before it), 165 (Rell: "searched them for the Ash Men").
6. **Rolling roadblock lines 163 and 165** have conditions in the data and none on the page. Write the "(when ...)".
7. **The Walkers reached the Wash on Night 1.** The ash wagon reads as a tenth that has been paid there for a long
   time. Say in part 2 when it began (Claude's pick: the Ash Men set it on the third day after the Walkers camped,
   so the first wagon the player can see is the second one), and make "the last visit's tracks" fit that.
8. **Paying a load must cost something later.** In the long haul a paid load makes the hold nearly safe
   (`quietAfterPayment`), which makes paying the best answer. Keep the safer hold, and on the next run of the haul
   the Rats wait at the same bend and ask two loads in three, in the page and in the data.
9. **The ash wagon's answer beat** needs an end when the player stops the wagon and never comes back for the
   night: what the Walkers lose, and the mark it writes.
10. Rolling roadblock part 2 states no fact of section 12; ash wagon part 7 has no row for the ledger's night.

**Accepted as built:** `THREAD_PLACES` in `src/world/open/register.js`, for a storyline's named places that are
not sites. Wood and lamp fat for the tenth is right; section 19 said embers by Claude's mistake and is corrected.
Position names that no table holds yet (`haul-meet` and the like) belong to the OPEN-T cards.

Keep the branch and the pull request. The three writing cards all change `tools/test-thread-shape.mjs`, and two
change `src/world/open/register.js`: merge `origin/integration/wasteland` before the last run of the checks, and when
another writing card has merged first, keep both sets of rows and make the count the sum.

**Builder:** Codex, model Sol. **Cloud:** yes: pages and data files, with node checks only.
**Design:** `docs/story/open-scablands.md`, all of it, and above all sections 12, 17, 18, 19 (with "The second
shelf") and 21. Cut by Claude on 4 December 2026 for the night's work in Codex's cloud.

**For Codex's cloud:** build on `codex/open-write-4` from `origin/integration/wasteland` and open a pull
request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser:
list those under "For Claude to run".

## What to write

Three storylines of the second shelf (the road and its fights), each in full, as a page and a data file.

| Id | Title | Kind | Sign | What is fixed, and notes for the writer |
| --- | --- | --- | --- | --- |
| `long-haul` | The long haul | A need | `notice` | Tally (a hauler, with her truck Patience and its cart: read `docs/story/threads/stranded-hauler.md`) has three loads of mended parts waiting at the Bus Ring and wants a car beside her for the road home. Gasket (read `docs/story/threads/market-day.md`) loads the cart. It can begin when the Bus Ring is found; a player who never met Tally meets her at the notice. **The first choice is made on the big map:** the Mall Road (short, and past the toll's gate if it stands), round by the Crow's Step (long, with a slow climb where a lookout can see two roads), or across the Whites by dark (no road and no landmark, and nobody to meet until lamps are seen). The drive is an `escort`. Part-way, the cart's axle breaks with riders in sight, and Tally needs a counted time to mend it: stay and hold the road (`defend`), or cut the cart loose and bring the truck home with what it carries. Before that, the Road Rats offer a clear road for one load in three; say who makes the offer and how. No best answer: a load paid teaches the Rats that the haul pays, and a load refused risks all three. Marks to write at least: `long-haul/parts-home`, `long-haul/cart-lost`, `long-haul/paid-a-load`. Say what a second run of the haul reads from the first. |
| `rolling-roadblock` | The rolling roadblock | Trouble | `wreckage` | Three Road Rats' trucks drive the Mall Road side by side each dusk and push everybody off it. The cart in the ditch is the Glasshouse's bean cart: Finch was driving, he is unhurt, and a week's beans are in the dust (read the Glasshouse's people in `docs/story/threads/burned-camp.md` and `market-day.md`). So the player knows who is being fought and why. Scenes to choose between: watch one dusk run from the Crow's Step to learn where the three turn and where the road narrows between wrecks (`lookout`); run that gap, where three cannot stay abreast (`squeeze`); lead them along the burn's edge, where the Ash Men's lookouts take three trucks for a raid (`outrun`), which ends the roadblock and starts a quarrel that the camps near the burn pay for; or leave the road shut at dusk. No best answer between the gap, which must be run again another week, and the quarrel, which is paid for by somebody else. Marks at least: `rolling-roadblock/road-open-at-dusk`, `rolling-roadblock/set-two-enemies-on`, `rolling-roadblock/road-shut-at-dusk`. It reads the Salt Mile's and the Bus Ring's marks as the shelf's second table says, and plays in full without them. |
| `ash-wagon` | The ash wagon | A feud | `tracks` | Every tenth day the Ash Men send a wagon to the Walkers' camp and take a tenth of what the Walkers carry along the burn's edge: firewood and lamp fat. Rell pays it, Dace hates it, and Wim counts it (read `docs/story/five-cold-nights.md` and `docs/story/threads/dace-goes-looking.md` for the three of them, and `docs/story/threads/runaway.md` for Clinker and Old Smoke; contradict none of it). The ruts are the sign. Choices: stop the wagon on the road (`rider-fight` or `squeeze`), and then stand with the Walkers on the night the Ash Men come to answer it (`defend`); follow the wagon unseen to learn where it is unloaded and the back road it uses (`lookout`, then `reach`); pay the tenth from Tin Town's own store, so that the Walkers owe Tin Town and not the Ash Men; or leave it alone. The question underneath is who pays for the player's courage: the wagon stopped once comes back with more men unless something else changes. During Five Cold Nights this crosses the main story: say what the parley of the fifth night would read. Marks at least: `ash-wagon/wagon-stopped`, `ash-wagon/stood-with-them`, `ash-wagon/knows-the-back-road`, `ash-wagon/paid-their-tenth`. |

## Files and locks

New: `docs/story/threads/long-haul.md`, `docs/story/threads/rolling-roadblock.md`, `docs/story/threads/ash-wagon.md`, and the three data files of the same names under
`src/story/threads/content/`. Rows at the end of `src/world/open/register.js` and `src/story/people.js` for new
names. No lock. `OPEN-WRITE-5` and `OPEN-WRITE-6` write six other storylines at the same time: read their rows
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

Never wait on a question: write it to `docs/board/questions/OPEN-WRITE-4.md` (what needs deciding, the options, your pick)
and carry on with your pick. Write `docs/changes/OPEN-WRITE-4.md` (15 lines at most, with a **Removed** line).

## Claude answers
