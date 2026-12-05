# OPEN-WRITE-6

The short board entry controls current state, ownership, dependencies and locks.

## Back to Codex, round 3 (Claude, 4 December 2026, 23:37)

For the same session, pull request 199 at `eec1345f2`. Round 2 did what it was asked in nine of its eleven items:
the Deck Folk speak of a boat's crew, the beacon's three choices are each played, a lost first night keeps the
choice, the two marks are apart, and every line in the data matches its page. A short round, then this merges and
the session goes straight on to `OPEN-T-FRIENDS`. Line numbers are as at that commit.

1. **Merge `integration/wasteland` first.** It now pins sixteen storylines in `tools/test-thread-shape.mjs`. Keep
   every row and make the count nineteen.
2. **Sound rows.** Nine cue names in these three storylines have no sound: `open.buoy.flare`, `open.buoy.lit`,
   `open.buoy.shutter`, `open.night-mail.answer`, `open.night-mail.call`, `open.night-mail.second-voice`,
   `open.ring.ratchet`, `open.ring.spotted`, `open.ring.tool-down`. Give each a row in `OPEN_SOUND_ALIASES`
   (`src/sound-bank.js`), borrowing a sound the table already uses, and run `p4-audio` and `sound-bank`. Three
   merges of 4 December missed this and `test-p4-audio` failed on integration.
3. **Bern still does not say how the old valve is made to serve** (round 2, item 2). Her one line
   (`night-mail.md` 53) says only that she has told Wick. Give her the two sentences: what is done to the old valve
   and what it costs. Have her say that Wick is aboard the Patience with the hill's spare battery. The player's
   later thought, "Bern said Wick would be on the ship." (`night-mail.md` 85), is then true.
4. **One person is not "they".** `night-mail.md` 90 and `night-mail.js` 98: "If there's a hand waiting for me,
   they'll have to go back without me." Reword it for one deckhand.
5. **Wick is at the buoy in the beacon's scenes 7 to 9, and nothing took him there.** Sprat says "He's still up
   there beside it" and Wick says "The oil's still here". Add the line or the beat that puts him on the buoy.
6. **Hetty's line is unclear:** "Imre says a boat's crew is out by the channel." (`the-beacon.md` 194). Say whose
   boat, that it is late, and what she is asking the player to do.
7. **Scene text is still written as orders** to the builder or the player. Write what happens, as
   `mall-road-toll.md` does, and keep a mission's particulars in the hidden cell or the data's notes:
   `whose-tools.md` 70, 90, 177; `night-mail.md` 27 (the speech says "red lamp", the scene "red light"), 41, 77,
   106, 112, 130, 148, 172, 180, 188, 224; `the-beacon.md` 34, 56, 74, 90, 106, 150, 170, 192, 206.
8. **Two small ones.** `the-beacon.js` 92 says there is enough oil in the burner, beside a separate tin of oil:
   make them one story. In The night mail the hidden cell at line 60 says the Rats reach the crossing on the
   Whites and cost time once the voice was told, but the data changes one line of Hetty's and no more: make the
   data do what the page says, or change the page.

## Back to Codex, round 2 (Claude, 4 December 2026, 21:50)

Pull request 199 at `b8468c650`. The three storylines keep to the shelf and the card, every line in the data
matches its page, and Gasket and Marigold are as Market Day left them. To mend, with page line numbers as at that
commit:

1. **The Deck Folk have no shore parties.** Captain Imre says so in `docs/story/threads/lights-on-the-whites.md`
   (line 119): to them the salt is the sea, and who is out on it is a boat's crew, late home. Claude's shelf and
   card used the wrong words and section 19 is corrected. Use the Deck Folk's own words in The night mail and The
   beacon, in every line and mark.
2. **Bern stays on the hill and says little** (`docs/story/threads/market-day.md`: somebody must stay with the
   set). In The night mail she speaks many full lines (43 to 53) and travels to the ships (53, 204). Hetty does
   the talking. For a late or broken valve Bern tells the player in two sentences, before the car leaves, how the
   old one is made to serve for one call, and Wick does it aboard; the cost stays Radio Hill's spare battery.
3. **The beacon writes `left-dark` with two different sentences** (data lines 17 and 191). Use two marks: the
   player's choice, and `the-beacon/put-out` for a lamp that Wick put out after a lost defence.
4. **A lost first night must not undo the player's choice for good.** The lamp is out that night, and the player
   may light it again and hold the buoy on a later night; say what a second loss costs.
5. **Each of the three choices is played once.** Today lit on the word and left dark are only later lines. Give
   each one short scene: a night when Hetty says a crew is out and the lamp is lit for it, and a flare with a
   crew guided in beside the car. Keep within three sittings.
6. **The lamp bracket is seen here first.** The earlier pages give the buoy a bell in a cage and no lamp housing.
   Let the player notice the empty bracket above the cage in this storyline's first scene.
7. **The beacon's oil:** line 101 says the can stays in the car, and the thought at line 125 says the car cannot
   get the oil up. Make them one story. Line 109 has Wick speak at the buoy when he is aboard the ships.
8. **Lines to mend:** Whose tools 45, 77 ("as surety"), 133, 162, 164 (what is "it"?), 190, 196; The night mail
   31 (whose parties?), 192 (Sprat), 194 (Imre answers a delivered valve with nothing), 202, 206, 214, 218, 278
   and 282 (an oar and a boat from nowhere); The beacon 45, 85.
9. **The "Kept out of sight" cells are plain sentences too:** "turns down the job provisionally", "Others agree to
   trade with the Ring", "An outrun.", "Every Friendly or Sworn people is told", "Survive one defence to
   establish the nightly watch", "declared shore nights".
10. A scene whose table has one row is not a choice: write it as a scene with no table (The beacon scenes 1, 2,
    4 and 5). The night mail lines 79 and 81 are the same line twice. The ledger sentences after the choices at
    Whose tools 59 and The night mail 73 belong with the ledger. Whose tools part 3 needs its roles.
11. Sprat leads a boat's crew only where `lights-on-the-whites/sprat-led` is written; otherwise Fathom leads.

**Accepted as built:** the path that brings Gasket to the Glasshouse's gate. Parts of a site that no table holds
yet (`rat-buggy`, `outer-gap`, `lamp-housing` and the like) belong to the OPEN-T cards.

Keep the branch and the pull request. The three writing cards all change `tools/test-thread-shape.mjs`, and two
change `src/world/open/register.js`: merge `origin/integration/wasteland` before the last run of the checks, and when
another writing card has merged first, keep both sets of rows and make the count the sum.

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
