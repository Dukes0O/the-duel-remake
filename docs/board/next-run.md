# The current plan (written 16 November 2026; Codex's cloud plan added 2 December 2026)

This page replaces every earlier run plan. The rules are in `AGENTS.md` and `docs/HOW_WE_WORK.md`. Kyle's direction is in
`docs/board/decisions.md`: draw in code before building model files, a boss needs a reason, a new world or story stays
off until Claude has driven it by hand and Kyle has tried it, and (16 November) checks are sized to the card.

Kyle, 16 November: the changes to how we check are made; build again, and look back in a few days to see whether more
of each day now goes into play and pictures.

## Kyle's holds and one-time plans (moved here from decisions.md, 2 December 2026)

A hold stays until Kyle lifts it. Delete a line here when its work is done or Kyle has given the word.

- **The story of choices:** Claude maps the choices and works a chapter in full, and Kyle reads the design before the
  mechanics and art are built.
- **The Dig:** on hold pending Kyle's decision.
- **Under the Wall:** Kyle and Gratian try slice 1 (Ratchet by its gate) before slice 3 is started. Claude plays each
  slice by hand before it is shown.
- **The helicopter:** its story, and how players discover courses from the air, still need Kyle and Gratian.
- **Blender model cards:** a new one waits for Claude's list of places where code-drawn work would help. Kyle exempted
  the Bully and the desert and city wildlife on 19 November.


## Codex's cloud, night of 2 to 3 December 2026

Kyle, 2 December 2026: a laptop session can now start a card in Codex's cloud by itself, so building is no longer
limited by what the laptop can run. Two things limit it now: how many cards are settled, and how much Claude can
review, look at and drive on the laptop. A cloud card works in its own files, has settled acceptance, and is proved by
Node suites and `npm run build`. Claude claims each card on the board and pushes before the kickoff, reviews the pull
request, runs what it lists and the merge's checks, and merges. A fix round is built in a laptop lane.

**Side by side tonight** (each card in its own files):

| Card | Model | What it builds | Lock |
| --- | --- | --- | --- |
| NIGHT-1-MARKERS (merged 2 December) | Sol | Kyle's play of Night 1: no moving rings, braziers that work every time, a pot that never vanishes, a missed marker that can be made up | `night-1` |
| WALL-KEPT (merged 2 December) | Sol | Under the Wall, slice 2, first card: the Works and the Stores, the apron and the armband, carrying, taking and spoiling. It saves, so it gets one independent review | `wall-town`, `open-record` |
| WALL-KEPT-SAVES (merged 3 December) | Sol | What the save review of WALL-KEPT left: an old town record settled when he next enters, one backup and not one at every start, the two-crate allowance counted by the morning, checks that can fail. It saves, so it gets one independent review | `wall-town`, `open-record` |
| WALL-PEOPLE-PATHS (merged 2 December) | Sol | In Ratchet at dusk one game step takes seconds, because the townspeople repeat a failed path search. Found at the merge of WALL-KEPT and measured on the code before it | `open-routines` |
| WALL-ASKS (merged 3 December) | Sol | Under the Wall, slice 2: what Dunk, Spanner, Bonnet Bill, Tappet, Lug, Magpie and Nan Sprocket ask of him, and every line of the page. It saves, so it gets one independent review | `wall-town`, `open-record` |
| WALL-BELL-PEN (merged 3 December; WALL-BELL-CREEP and WALL-BELL-TIDY merged after it; WALL-TAG-CAUGHT is ready) | Sol | Under the Wall, slice 2: the bell, the hunt, the ways out on foot, the pen, Sump and his four endings, the people he can bring out. It saves, so it gets one independent review | `wall-town`, `open-record` |
| WALL-PEOPLE-STEPS (merged 2 December) | Sol | What WALL-PEOPLE-PATHS left: no step spends more than a hundredth of a second on path work, a blocked route is not searched again each step, and the 48 people who miss a post are explained | `open-routines` |
| QA-ONFOOT-ROCKET (merged 2 December) | Sol | The on-foot balance check failed because its drive waited longer for the rocket lock than Rook needs | `onfoot-balance` |
| QA-STATUS-SWITCHES (merged 2 December) | Sol | The status page listed no switches, because the tool could not read every circuit file | the status tool |

**One after another** (the next card of a chain starts from the merge of the one before):

| Chain | Order | Why they cannot run together |
| --- | --- | --- |
| Night 1 | NIGHT-1-MARKERS (merged 2 December), then NIGHT-1-RISK-TUNE (merged 4 December after ten rounds), then NIGHT-1-BRAKE-SEEN (merged 4 December), then NIGHT-1-HARD-RIDERS (merged 4 December), then STORY-OUT-OF-APP (cut 4 December) | The first two hold `night-1` and change the same rule file and suite. The third holds `busy-game-files` |
| Under the Wall, slice 2 | WALL-KEPT (merged), then WALL-KEPT-SAVES (merged), then WALL-ASKS (merged), then WALL-BELL-PEN (merged), then WALL-BELL-CREEP (merged), then WALL-BELL-TIDY (merged), then WALL-TAG-CAUGHT (ready, not started) | Each adds to the same town record and the same suite. Claude writes the next card while the one before is in review |
| Story people | PEOPLE-REBUILD-NIGHT-1 (Auntie Solder, Dot, Clinker), then PEOPLE-REBUILD-CREW, then PEOPLE-REBUILD-ASH-MEN, PEOPLE-REBUILD-NIGHT-2 and PEOPLE-REBUILD-BORROWERS, which wait for Claude's lists; PEOPLE-REBUILD-ARMS is ready beside them since Kyle's verdict on the arms (4 December: "We will go with B"). Kyle chose the jointed body with a carved head on 4 December (`docs/ART_LINE.md`); CREW-BODY-TRUE and STORY-PEOPLE-OUTFITS are closed into these | All hold `story-people` or `crew-art`, and only one model job runs on the laptop at a time |
| Status page | QA-STATUS-LANE-PATHS (the pilot card), then QA-STATUS-SWITCHES: both merged 2 December | Both change `tools/build-status.mjs` |

**Stays on the laptop:**

- **Claude must drive it:** Ratchet (slices 1 and 2 of Under the Wall, together, before either is shown and before
  slice 3); Home Ground's chapters 11 to 14; Night 1 as far as Tin Town's gate, now that NIGHT-1-MARKERS is merged (the brazier's circle and the pot on the parked car seen in play, the three new sounds heard);
  Night 2.
- **Claude must look or listen:** NIGHT-1-WASH-LOOK, WALL-KEPT-LOOK (the apron and the crate), WALL-PEOPLE-POSTS (the posts nobody can reach), STORY-TALK-ROOM (in a laptop lane now), the outfits' sheet,
  BOWL-SOUND, BOWL-FINISH, EVERBURN-FURNACE-LOOK.
- **It needs a browser, a frame check or Windows:** QA-STANDING-BROWSER, QA-RESCUE-FINISH-FLAKY,
  QA-REVIEW-RUNUP-START, WILD-FRAMES, EARN-FRAMES, QA-FIRE-VIEW-FRAMES, QA-FACTORY-RECYCLE-JUNCTION and every release.
- **A hold of Kyle's covers it** (the list above): the Dig and the helicopter's story.

**The laptop sets the size of a wave, not the cloud.** Each finished card needs Claude's reading of the whole
change, what it lists under "For Claude to run", the four guards, its own suites and the build, and at most two heavy
jobs run at once across every session. Three or four cloud cards side by side is the most the laptop can review in an
evening. No heavy job, merge test or drive runs from 03:45 to 06:30, when the night check has the laptop. Work merged
after 04:00 waits for the next night's check.

**For Kyle's direction** (none of these holds tonight's cards):

1. The cloud will have built every settled card within a day or two. The three largest blocks of designed work each
   wait for a play: Under the Wall's slices 3 to 6 (13 cards) wait for Kyle's and Gratian's try of Ratchet; Show
   Night round 3 waits for Gratian's play and Kyle's word. (Day 3, Day 4 and Night 5 were released by Kyle on
   5 December and are carded.) Which play comes first decides what Claude makes ready next.
2. CAREER-GRANT-REMOVE waits for one fact: has the game shown Spikey Ferns "notoriety rank 9, and 20,000 scrap
   added"?

## Codex's lines from 10 December 2026

Codex has quota again from 10 December. Each line is one continuing Codex session, model Sol, that works through its
cards in order, on `codex/<CARD>` branches, and hands each back for integration:

| Codex line | Cards, in order |
| --- | --- |
| Radio trade | `RADIO-WANTS`, `RADIO-CALLS`, `RADIO-CALLS-PLACES`, `RADIO-GOODWILL`, `RADIO-FORGE-UPGRADES`, `RADIO-ARCADE-TREAT` |
| Radio marks | after `RADIO-CALLS` merges: `RADIO-LOOKOUT`, `RADIO-RIM`, `RADIO-WATCH-LINE`, `RADIO-OUTPOST-MAST`, `RADIO-MARKS-TROUBLE` |
| Show Night challenge | after the insane-mode batch frees the Bowl's locks: `SHOW-NIGHT-CHALLENGE-BOUT`, `-CANNON`, `-WAGON`, `-HOME`, `-RADIO` |
| People photographs (Astra) | `PEOPLE-PHOTOS-REST` |
| Raider Run (Kyle, 10 December 2026: build the arcade games out) | `RAIDER-RUN-POWER-UPS`, `RAIDER-RUN-LOADOUT`, `RAIDER-RUN-TWO-PLAYER` |
| Lines (Kyle, 10 December 2026: use the quota; owed since 19 November) | `FIVE-COLD-NIGHTS-LINES`, a laptop session on Fable |
| Arcade looks (Kyle, 10 December 2026: build the arcade games out, graphics too) | `ARCADE-GAMES-LOOK`, a laptop session on Fable |
| Sound (Kyle, 10 December 2026: every sound and piece of music plays a clear role, at the right time and loudness) | `SOUND-CUE-SHEET`, a laptop session on Fable |

The radio's fight cards stay with the Claude cloud line (`RADIO-HOME-KEEPERS`, `RADIO-RAID-MATCHES-DEFENCE`,
`RADIO-HOME-TIMBER`), and the arcade's with the arcade line. A card that only adds saved fields with defaults takes no
`save-shape` lock (`docs/FACTORY.md`).

## Kyle's order of 8 December 2026

Kyle, 8 December 2026, after the Everburn and the older strands were dropped: the game keeps a balance of freedom and
stories. A player can finish a storyline straight through, or spend half an hour exploring, building and fighting, and
leave something permanent on the land. Gratian loves intense battles (the Scrap Dome, Show Night, the waves of
Vampire Survivors), exploring and building, and the wheel and joystick arrive on 25 December. Kyle agreed Claude's
order and asked for parallel lanes, many of them in the cloud, with Claude as director and an integration session
merging, so that Claude does not hold up the work. Fixed job lists, and items made only to add items, stop.

| Order | Line | Card | Where |
| --- | --- | --- | --- |
| 1 | Cars for the wheel, by 25 December: a car recipe that judges the whole car at the nearest camera against photographs, the McLaren F1 rebuilt on it, then the cars Gratian drives most | `CAR-RECIPE` | Laptop session (photographs, pictures, Blender) |
| 1 | Courses for the wheel, by 25 December: one or two new courses with long fast corners and hard braking points | `WHEEL-COURSES` | Cloud session |
| 2 | The first cut: Claude plays Days 3 and 4 and Night 5 by hand and mends what the play finds; then Kyle and Gratian play the five nights and Ratchet | `FIRST-CUT-PLAY` | Laptop session |
| 3 | The arcade in Tin Town: one cabinet first, a game of our own in an old arcade style, paid in scrap, with a high-score board | `ARCADE-CABINET-1` | Cloud session |
| 4 | The radio: trade and trouble in the open Scablands, a hold-out fight of growing waves, and marks that stay on the land | `RADIO-DESIGN`, then its build cards | Cloud session, design first; Kyle reads a short summary before the build |
| 5 | The forest: the Far Side's green land, where timber for Home Ground comes from | Later | |

**Every ready card whose groundwork exists (Kyle, 8 December 2026, later).** Kyle asked for every ready card to be
built now, except the cards that rest on a recipe still being refined, which wait for it: the car cards wait for
`CAR-RECIPE` (the Skyline, the Wasteland paints, the art pages) and the course cards for `WHEEL-COURSES` (Eifel Crown,
Kogane Pass). Show Night round 3 is built now as insane mode. Each line is one session that works through its cards in
order and hands each one back on its own branch (`lane/<CARD>` on the laptop, `cloud/<CARD>` in the cloud), with
`Status: ready to merge` at the top of its change note:

| Line | Where | Cards, in order |
| --- | --- | --- |
| Clear-out (Codex's cards until Friday) | laptop | `P4-AUDIO-PIN-TODAY`, `JANITOR-RETIRED`, `PEOPLE-STUDIES-RETIRE`, `ARMOR-KIT-NO-BOXES`, `RUNNER-RETIRE-OLD` |
| Town parts | laptop | `TOWN-PARTS-REHOME`, `TOWN-SWITCH-SPLIT`, then `TOWN-SCREEN-REMOVE` |
| Tools and saves | laptop | `RELEASE-COVER-RULE-19`, `DOCS-STORY-CHECKS-TIDY`, `CAREER-IMPORT-TOWNS` |
| People's motion | laptop | `NIGHT-2-OUTLINES-RECUT` first (`test-walk-solids` fails on integration until it merges), `CREW-BOOT-SOLES`, `PEOPLE-MOTION-HOME-SHEET`, `PEOPLE-CARRY-VALVE-LAMP` |
| Car recipe | laptop | `CAR-RECIPE`, round by round |
| First cut play | laptop | `FIRST-CUT-PLAY` |
| Ground and walks | cloud | `WASH-SAND-SEEN-ALWAYS` (round 2, from Claude's answers), `RATCHET-WALKS-LEFT` |
| Wheel courses | cloud | `WHEEL-COURSES`, round 3 (the far land) |
| Ratchet looks | cloud | `WALL-DRESS-LOOK`, `WALL-ASKS-LOOK` |
| Show Night challenge | cloud | `SHOW-NIGHT-CHALLENGE`: the design, then its build cards in backlog |
| The Far Side | cloud | `FAR-REGION` |

The insane-mode line finished on 12 December 2026: all seven of its cards merged and its session is archived.
`BOWL-SHOW-3` stays open for the hand play on `PLAY-TEST-OWED` and Kyle's try, and the Bowl's frame time at its
fullest is `BOWL-EIGHT-FRAMES`.

Rain's round 2 and the arcade cabinet's round 1 passed Claude's look and merge.

**Overnight, 8 to 10 December 2026 (Kyle, 8 December, evening).** Kyle asked to build as much as possible until the
quota resets on Thursday at 10 p.m. Kyle skipped the 4 a.m. full check on 9 and 10 December to build
instead; its next run is Friday 11 December at 4 a.m., and whether that one runs is Kyle's call. The laptop runs two heavy jobs at a time and has under 20 GB of disk
free, so no new laptop line starts: new lines run in the cloud, which runs its own checks.

The staff (director, integrator, look judge, watcher and session keeper), their sheets and their models are listed
in `docs/roles/README.md`. The lines in the table above are contractors.

**Models and effort (Kyle, 8 December 2026, night: "if extra effort isn't required, let's tone it down. if sonnet 5.5
can do the work, then it should.").** Sonnet 5.5 builds, merges and plays: integration, the clear-out, tools and
saves and town parts at medium effort; insane mode (it changes the save) and the first-cut play at high. Opus keeps
only the car recipe, at high, because the cars are judged against photographs and the recipe itself is being worked
out. The alarm clock runs on Haiku and the session review on Sonnet. A new line or helper starts on Sonnet at medium,
and goes higher only when its card changes a save, scrap or pay, or is graphics judged at 95 per cent as seen. Cloud
sessions keep the model they started with; a new cloud line starts on Sonnet unless its card is design or graphics.

A laptop line that has to wait for a free heavy-job slot ends its turn, and the alarm clock wakes it within 30
minutes to count again. When a card waits on something outside its line, the director sets `waiting_on` on the board,
and the alarm clock leaves that line alone.

**Waiting for Kyle:** trying the arcade cabinet and Skylark Downs once Claude has played them; playing the five nights
(above); whether his phone's Command Center companion may show the factory panel (`FACTORY-STATUS-FEED`); and, at the
first weekly review, which game specifics in Claude's notes become written rules.

**Integration.** One laptop session merges every lane's hand-back. It fetches the `cloud/*`, `codex/*` and helper
branches, reads each diff (damaged encoding, stray files, a test made weaker), and runs the card's own suites, the four
guards, the laptop-only checks and the build on the result with current integration merged in. Then it merges,
publishes and closes the card. A look verdict comes from the look judge and a play verdict from the director; a fault goes back to the lane that
made it.
Claude directs: the order, the designs, the verdicts and Kyle's questions.

**Questions from a line.** A line never waits on a question. A cloud line writes it to
`docs/board/questions/<CARD>.md` on its own branch (what needs deciding, the choices, the one it picked), pushes at
once and carries on with its pick. A laptop line may message the director instead. A line stops the card
(`Status: stopped` and why) only when the question touches saves, scrap or pay, or only Kyle can settle it. The watcher
sends each new questions file to the director. Claude answers in the card's own file on `integration/wasteland`, under "Claude answers" with the date, and
messages the line too, because a cloud session that has gone idle reads nothing more until a message reaches it. The
line then merges `origin/integration/wasteland`, follows the answer, and removes its questions file in its next
commit. A question only Kyle can settle, Claude puts to Kyle.

## Five Cold Nights by 25 December (director, 9 December 2026)

The five nights are Gratian's Christmas present (Kyle, 9 December 2026): Kyle tries them, Gratian does not play them
before Christmas. Every story switch stays `dev` (Preview only) in the live game until Kyle gives the word to switch
them on for Christmas, so the code can ship to the live game first with the switches off.

| Step | What | When |
| --- | --- | --- |
| 1 | Night 5's last cards: `NIGHT-5-COLD-ENDING` (one short look round), `NIGHT-5-ROADS`, `NIGHT-5-SCREENS`, `NIGHT-5-BUGGY-LOOK` | by 11 December |
| 2 | Day 4's last cards: `DAY-4-SHIPS`, then `DAY-4-SCREENS` (both hold `story-day-4`) | by 11 December |
| 3 | `FIRST-CUT-PLAY` plays Day 4 and Night 5 by hand on the merged result, and mends what it finds | 11 to 12 December |
| 4 | Kyle plays the five nights in Preview | about 12 December |
| 5 | Mends from Kyle's play; release with the story switches off in the live game | 14 to 16 December |
| 6 | Kyle's word: switch the story on for Christmas | before 25 December |

Risk: several hundred changes have gone unreleased since 7 December, so the release in step 5 checks every area the
batches touched, and starts early enough to leave a week of margin.

## Story nights first (Kyle, 5 December 2026)

Kyle, 5 December 2026: "let's continue with story building. The ability to earn and buy weapons is a small component
of the game. we need the game nights built." Asked whether that lifts the hold on carding Day 3, Day 4 and Night 5:
"Yes, build them".

So the remaining chapters of Five Cold Nights come before every other line of work, the hand weapons included. They
are nine cards in three lines (the table below, and section 17 of `docs/story/five-cold-nights.md`). When the Codex
director has a free session, a card of these lines is taken before any other ready card. `NIGHTS-GROUNDWORK` starts
now, and both story lines open from its merge. Each chapter stays behind its own switch until Claude has played it by
hand; Kyle's play of the five nights still comes, and what it finds is mended in these chapters too.

Day 3's road under the mesa does not wait for the Dig (Kyle, 5 December 2026: "if they are actually independent, then
remove the artificial gate"). The hold on the Dig above is on the Dig in the Scrapdome yard.

## One session for each line of work (Kyle, 4 December 2026, night)

Kyle, 4 December 2026, after an evening in which Claude cut small follow-up cards and each became a new Codex session:
"a little task that doesn't require it's own session is inefficient, loses context, and results in small bugs that
require fixing on integration. we must adopt the better practices of only fully unrelated items having their own
sessions. re-evaluate the current plan to ensure we're taking an approach that allows for continuity in sessions, even
if it's sequential. This would actually allow us to run parallel threads, get more accomplished, and be easier to
integrate."

So the work is in lines. **A line has one Codex session, which works through its cards in order and keeps what it has
learnt.** Lines run side by side, because they are unrelated to each other.

| Line | The one session works through, in order | Model and place |
| --- | --- | --- |
| **Five Cold Nights, the days (first, Kyle, 5 December)** | NIGHTS-GROUNDWORK, then DAY-3-ROADS, DAY-3-MESA, DAY-4 (which also needs NIGHTS-RAID) | Sol, laptop |
| **Five Cold Nights, the last night (first, Kyle, 5 December)** | From the merge of NIGHTS-GROUNDWORK: NIGHTS-RAID, then NIGHT-5-GATE, NIGHT-5-LAST | Sol, laptop |
| **Five Cold Nights, people and things** | In the people's session: PEOPLE-REBUILD-NIGHT-2 merged and closed on 7 December; now PEOPLE-REBUILD-LATER-NIGHTS, then NIGHTS-THINGS | Astra, laptop |
| Open Scablands, the road | OPEN-WRITE-4 (round 2), then OPEN-T-ROAD: The long haul, The rolling roadblock, The ash wagon | Claude, cloud session |
| Open Scablands, finds | OPEN-WRITE-5 (round 2), then OPEN-T-FINDS: The Hangar, The dog that came back | Claude, cloud session |
| Open Scablands, the race | OPEN-MISSION-RACE (round 2), then OPEN-T-SALT-MILE | Claude, cloud session |
| Open Scablands, friends and the ships | OPEN-T-FRIENDS merged and closed on 5 December (Whose tools, The night mail, The beacon); Claude's hand play and four looks are on STORY-OPEN-WORLD; OPEN-T-FINDS, OPEN-T-ROAD and OPEN-T-SALT-MILE follow | Sol, cloud |
| Fights on foot | In the cloud, one session: FIGHT-NIGHT-2-REST, then FIGHT-WALL (merged and closed on 5 December: the open land's stand against men on foot; Claude's hand play is on FIGHT-HIT-PLAY). On the laptop, one session: FIGHT-EVERBURN-TOWN (merged on 5 December), then HARM-PEOPLE-RULE (merged on 5 December behind `people-harm`), then HARM-MISSION-FAILED, which starts with three items from the save review | Sol |
| Walking solids | WALK-SOLIDS-HOME-GROUND (round 2), WALK-SOLIDS-RATCHET, WALK-SOLIDS-SITES | Astra, cloud |
| Control names | CTRL-PROMPTS-REST (closed on 5 December; the line is finished) | Sol, cloud |
| The town's saves | TOWN-RUN-MESSAGES, and whatever its review leaves | Sol, cloud |
| The Story's own file | STORY-OUT-OF-APP | Sol, cloud |
| People | PEOPLE-REBUILD-CREW, PEOPLE-REBUILD-ASH-MEN, PEOPLE-REBUILD-NIGHT-2, PEOPLE-REBUILD-BORROWERS, with PEOPLE-REBUILD-ARMS beside them | Astra, laptop |
| Looks (6 December) | NIGHT-1-WASH-LOOK, EVERBURN-FURNACE-LOOK, TOWN-JOBS-2-LOOK | Claude, cloud |
| Ratchet (6 December) | WALL-PEOPLE-POSTS, then WALL-KEPT-LOOK | Claude, cloud |
| The night check's faults (6 December) | QA-NIGHT-TIME-LIMIT, the four flaky scenes, QA-SHADER-FREE-WATER-ROAD, QA-REVIEW-RUNUP-START | Claude, cloud |
| Night 2's men and the hand weapons | FIGHT-NIGHT-2-LOOK and WEAPON-BOP-GUN merged (the bop gun on 5 December, after round 3: no hand weapon ends a man with one hit); next WEAPON-TASER, which starts with four items from the review, then HARM-CAR-BUMP | Astra, laptop |

**The cloud lines are Claude's (6 December 2026).** Kyle, 6 December 2026: "You're to be doing the cloud work yourself because you can manage those sessions, not passing it to codex to do cloud work." Kyle, 6 December 2026: "I'd like you to do parallel work in the cloud where it's possible to be efficient. Not just random cloud assignments to use up quota, but lanes that will properly reuse the cloud context." So a line of work that stays in its own files and needs no laptop pictures runs in one Claude cloud session that Claude starts, messages and reviews; the session takes the line's next card from the same context instead of a new session starting cold. Lines run side by side, and Codex works in laptop lanes. The three Open Scablands lines moved to cloud sessions on 6 December, after their Codex cloud chats had waited two days for permission to push.

**How a line is worked.**

- The next card of a line is built by the session that built its last one, starting from that merge. A card says so
  on its **Session** line.
- What a review leaves goes back to the same session: in the same round when it is small, and otherwise at the top
  of the line's next card. Claude cuts no new card for a leftover, unless it belongs to no line at all.
- A card gets a session of its own only when it is unrelated to every open line.
- A card with several parts (the OPEN-T cards) hands each part over as it passes and goes straight on to the next.
- Claude checks and merges one line's hand-over at a time, so that a fault in one line does not hold another.

Not in any line, because each waits for Kyle: Under the Wall
slice 3, and the three storylines that need the join with the town.

## Who does what

- **Claude:** design, drawing code, story, the first example of each new kind of thing, and every verdict, by looking at
  pictures from the game and by driving by hand.
- **Codex:** the code of a settled card, its checks and its independent reviews, each line of work in its own
  session ("One session for each line of work", above). **Each Codex
  card names the model that builds it** (`model:` on the board, and the card's second line): **Astra** for graphics and
  physics, **Sol** for the rest (Kyle, 20 November 2026). Whoever writes a card for Codex sets it. The 55 Codex cards
  written before that day have none yet: set one on each before Codex starts it.
- **Sonnet helpers** (started by Claude, each in its own copy of the repository when it writes code): work that needs a
  real browser, redrawing to an accepted example, gathering pictures and play facts, routine fixes.

## Kyle's order of areas (4 December 2026)

Kyle, 4 December 2026: "the higher priority cards are related to the scablands. the Deep is lowest priority, followed
by ski, followed by heli. Highest priority are scablands, mad max, show night, racing and such."

When two cards are ready and nothing else decides between them, the card for the Scablands (its story nights, its
fights, its town and its people), for the fights on wheels, for Show Night or for racing is started, reviewed and
played first. A helicopter card comes after those, a ski card after the helicopter, and a card for the Deep last. A
card that is already building is finished. Claude reviews what Codex hands back in the same order.

## Now, in this order

| Work | Card | Where it stands |
| --- | --- | --- |
| **Show Night round 2, first (Kyle, 20 November)** | BOWL-SHOW-2 | Designed 20 November after a hand drive, and cut into slices: BOWL-WALLS and BOWL-TRICKS start now (Codex), BOWL-CAMERA and BOWL-SOUND-CRUSH start now (Claude); then BOWL-HUD, BOWL-CRUSH, BOWL-OUT-SIM, BOWL-RIVALS-2, BOWL-TRICK-SCHOOL, BOWL-WEAPONS, BOWL-REX-2, BOWL-JUMP-EVENTS and BOWL-NIGHTS (Codex), and BOWL-OUT-LOOK, BOWL-WEAPONS-LOOK, BOWL-REX-LOOK and BOWL-SOUND (Claude). Nights 1 to 5 are the first release (BOWL-FINISH). Kyle answered the same day: the tour (BOWL-TOUR, nights 6 to 8) is at the Titan Monster Arena, and the tricks are for every vehicle that can play there (BOWL-TRICKS-ALL) |
| The Dig as a toy in the Scrapdome yard | DIG-YARD-TOY | Slices 1 and 2 merged 16 November, switch `the-dig` off. Claude played it and its seven findings are cured. Owed, Claude's: a pale ring at a heap's foot (cause not found; the card says what was ruled out), one frame check in the Dig yard, then Kyle's try. The roller and the paver are left out until MACHINE-ROADS has their models |
| The nightly check's known failures | QA-STANDING-BROWSER | A Sonnet helper found none of five was in the game: four checks cured on its branch (arena-shove, drive-lesson-run, p4-audio, and arsenal-wave1-audio passes alone). ski-finish still timed out on a busy laptop and is with the helper again, with frame-pacing's wrong file path and deep-frames leaving the nightly browser step. Not merged yet. The frame stage's 34 ms readings are two refreshes of the screen (the screens were not set to one) |
| No credit loss for an Easy defeat | EASY-NO-PENALTY | **Merged 16 November.** Reaches the live game with the next release. Claude still owes the check of whether an earned car has a limit on where it drives |
| The Scablands as a place | SCABLANDS-LAND | The well, the Dead Mall and the Boneyard looked at the way Tin Town was; then one scene tried for the more real look (light and air first), with before-and-after pictures for Kyle |
| The Lab: a compelling place to learn | LAB-LOOK | Next: the three weak pictures listed under round 13 on the card; then the challenges in the 3D world |
| The machines drawn | MACHINE-ROADS, MACHINE-DRILL | The rules are merged; Claude draws the machines and the worked ground |

**Waiting for Kyle's word, do not start:** the apprentice's slice 2 (bores and apprentices kept in the save); RUN-FIRE-LINE
(a future idea); the Cockpit's "Background" view; everything in "when a boss comes out" (`docs/FEUDS_AND_RUNS.md`), which
waits for a job Kyle calls worth playing.

Nothing on integration is released since 14 November. `scablands-runs` and `scablands-realism` are
`dev`; `titan-bowl`, `wasteland-town`, `menu-front-door` and `deep-vasca` stay off.

## Looking back on Thursday 19 November

The same five counts, taken for 17 to 19 November and set beside these for 9 to 16 November (eight days):

| Count | 9 to 16 November |
| --- | --- |
| Cards merged | 22 in eight days, all on four of the days (3, 5, 10 and 4); four days with none |
| Lines changed in checks for every 100 lines changed in the game (`tools/test-*`, `tools/scenarios` and the check runners against `src` and `public`) | 85; on 15 November 137 |
| Lane runs a card had | Hot Delivery had two whole runs and six scripted drives; the rule is now one of each |
| Things put in front of Kyle or Gratian (a job to try, a picture sheet, a thing switched on) | One job to try (Hot Delivery), one story released and taken out again |
| Nights the full check reported by itself | None since 15 October; the task was repaired on 16 November |

Command for the first two: `git log --since <day> --until <day> --numstat` over those paths, and the merges by their
commit messages ("merged"). If the second count has not fallen and the fourth has not risen, the next change is to how
cards are cut, not to the checks.

## Rules of thumb learned on 11 and 12 November

- Pictures from the game and a scripted Medium driver come before believing a design. Both of Claude's escort
  designs passed their tests on Easy and could not be won on Medium until a helper played them.
- A model nobody has loaded in the game is not checked. Four Scablands models drew white and one stood on end.
- A helper that finds the card wrong stops and says so. That saved the gas run from being built on raids that did
  not exist.

- A battle's scripted table must count what the player sees, not only wins and health. The first field battle
  met its tests while the furnace's fire never once landed on Big Bess for a driver who fought; seconds of fire
  landing is now a column. A helper that finds the targets cannot be met inside its limits stops and says why.
- A hidden browser pane does not animate. A look in a real window needs the session open on a screen; say so in the
  release note when it was not done.

## Switched off, and staying off until its card says otherwise

`scablands-runs`, `scablands-realism`, `titan-bowl`, `wasteland-town` and `menu-front-door`. The front door was pulled
on 30 October at Gratian's request; do not switch it on unasked.

## Start prompt for Codex

```
You are Codex's lead for The Duel. Work in
C:\Users\kyleb\.codex\worktrees\wasteland-integration\the-duel-remake on
integration/wasteland. Read AGENTS.md, then docs/board/next-run.md, then run
node tools/board.mjs. Take the cards under CODEX CAN START NOW from the top,
one session for each line in "One session for each line of work" (a line's next
card goes to the session that built its last one, never to a new session),
audit cards first, and open the next card as soon as a lane merges. Never start
a card owned by Claude. Stop only when no Codex card is ready, then run the
janitor sweep and write one handoff line in docs/board/run-log.md.
```

## Retained facts

- Sound was approved by Kyle on 11 October; recipes and current runtime audio remain.
- Snow's accepted pine clearance is at least 6.44677 m; there is no fourth shared-snow art
  round.
- Claude owns Harbour base and finishing cost.
