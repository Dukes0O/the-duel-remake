# The board in Tin Town

Claude, 29 November 2026, on card STORY-MISSION-BOARD. Kyle's words are in `docs/board/decisions.md`, "A mission board
in Tin Town, and a tunnel under an enemy's wall". The same day Kyle and Gratian looked for Night One and could not find
it, and asked "how do we get there?". This page is the settled design that the three build cards in section 15 are cut
from. Kyle and Gratian can overrule anything in it.

## Questions for Kyle, each with the answer this page is built on

1. **Do the races belong on the board?** The board is for the Scablands' stories and his own ground. Recommended, and
   written here: yes, but as one note only. The warlord who is waiting and the Water Road's open chapter each get one
   note that points at the Territory Map and the Water Road's own wall. A boy who opens the board sees every next
   thing in one place, and the fights keep their own screens.
2. **May a note be lost because he waited?** Recommended, and written here: only a passing chance (a trader with one
   strange thing, a rumour, a neighbour's request) and Mrs Vane's bids, which the Deeds already lose by waiting. The
   wait is counted in outings he plays, never on the real clock. Every chapter of a story stays pinned until he plays
   it. A lost note always says what became of it, and a chance of the same kind comes round again.
3. **How many notes at once?** Recommended, and written here: five at most, and no more than two new ones in one
   outing. Kyle asked for a few at a time. Five fits the board in one look at both laptop window sizes.
4. **How much does a note say about the reward?** On 18 November Kyle ruled against a price beside every choice. On 29
   November he asked that the board show "the value and potential of what the reward is". Recommended, and written
   here: a note says what the person asking would say out loud (the pay, the load, the friend), and one line of what
   it might lead to. It never says what a choice inside the mission will cost. The mystery of 18 November stays inside
   the mission.
5. **May Gratian pin a note of his own?** A goal he sets himself ("Get a silkie", "Bore to Deck Town"), written with
   the same naming box his hens use. Recommended: yes, one slot, as a later card (section 14). It is not in the first
   three cards.

## 1. What it is

One board stands in Tin Town. Everything he could go and do next is pinned to it as a note: who is asking, where, about
how long, what it is worth, what it might lead to and how dangerous it is. A few notes are pinned at a time. More
appear as his ground grows, as people come to live with him and as the ledger fills. The same list opens in the Yard,
so that a sitting can begin from it.

**The board points. It never plays.** Every mission keeps its own rules and its own place in the land: Pim is still at
the Rail Halt, the Tollkeeper's cabinet is still by his fence, and Cinder is still at the yard's back gate. Taking a
note puts its place on his map and one line on his screen. That is the whole of what a note does.

**Its first job is the question "what can I do next?"** The second is Kyle's: what each thing is worth and what it
might win.

## 2. Where it stands, and how he reaches it

- **In the land.** Tin Town already has a place named `board` (`TIN_TOWN_SPOTS` in `src/world/open/register.js`),
  which `placeForThread` in `src/story/scenes/burned-camp.js` puts at `LAND.at('tin-town', -12, 18)`. Mrs Vane's
  water company pins its printed cards there in "Somebody else's flag". The mission board is built at that place,
  facing the lane that runs in from the gate. Nothing is drawn there today.
- **Reading it.** On foot within six metres (the reach of the news board at his gate), or stopped in any vehicle
  within eight metres, the prompt says "Press F to read the board." The view steps up to the board, as the talk view
  turns to a speaker, and the notes are shown large (section 9).
- **Seen from far off.** A lamp hangs over the board and is lit from dusk. A note he has not read has a red rag tied
  to its nail, and the rag can be seen from the gate. When a chapter of a story is pinned, Moss fires one old signal
  flare from the gate at the next dusk he is within 600 m of Tin Town; it can be seen from his own ground, about 120 m
  away. He learns to look for the flare.
- **On the map.** Every pinned note has a pin on the big map, in its kind's colour, with its title. The map is the
  copy he carries: it shows where each thing is. The board itself says what each is worth.
- **From the Yard.** The Yard's STORY WALL opens with the same list at its top (section 8). The Yard's first panel
  names the top note in one line with one button: "On Tin Town's board: Night 1 · Carry it in. Cinder is waiting at
  the back gate." Each note has one button there, which starts the outing that reaches it with its place already
  marked.

## 3. What a note says

A note is one riveted plate with seven things on it, always in the same places, in words a twelve-year-old would use.

| Part | What it says | Example: the Timber Road |
| --- | --- | --- |
| **Title** | The mission's own name | THE TIMBER ROAD |
| **Who asks** | The person's name, and one whole sentence in that person's own voice | **Auntie Solder:** Nothing grows out here, so if you want timber you will have to fetch it from the forest, and the Sawpit wants food far more than it wants scrap. |
| **Where** | The place, and how far from Tin Town | The Sawpit, 2.4 km down the signed road, and then the forest |
| **How long** | Play time, and any wait on the real clock | About 15 minutes there and back |
| **Worth** | What the asker would promise out loud. A number where a number is known | One timber bundle for a crate of eggs. Two for a crate of power food |
| **Might lead to** | One line, a hope and never a promise | Timber braces your fence and your tower. After two runs Wren may offer to go for you |
| **Danger** | One of three words, and what he could lose in plain words | **Risky.** Raiders on the Scablands stretch. A lost fight costs a third of the load |

- **The three danger words** are Safe, Risky and Dangerous, drawn as one, two or three hazard chevrons. Safe means
  nothing can be lost. Risky means part of what he carries can be lost. Dangerous means a fight he may lose, and what
  losing costs is written beside it. No note ever threatens something he keeps for good, because nothing he has can
  be lost for good.
- **A stamp** in the corner says where the note stands: NEW (not read yet), STARTED, WAITING (with what it waits on:
  "The builders need about five more hours."), OPEN (a thing he can do as often as he likes), DONE (shown once, then
  the note comes down).
- **Where it stands.** A started note carries one or two sentences under the asker's line. They are the mission's own
  sentences, read from the mission's own rules, so the note and the mission can never disagree (section 8).
- **What a note never says:** what a choice inside the mission costs, the odds of anything, or a number the asker
  could not know. "Nobody knows" is an allowed answer under Worth and under Might lead to.
- **Five kinds, by the pin that holds the note:**

| Kind | Pin | What it is |
| --- | --- | --- |
| Story | A blob of red sealing wax | A chapter of a story with choices: a night, a chapter of Act 3, a job of the Iron Mule |
| Your ground | A green bottle cap | Something his own ground or his own people are ready for |
| Work | A brass washer | Paid work he can do again: the Timber Road, the Milk Run |
| Raid | A black nail, bent | A fight he chooses: the Rats' Nest, and later Under the wall |
| Rumour | A torn paper corner held by a speaker magnet | Something seen or heard that he may follow or leave: a storyline's sign once he has met it |

  A rumour that came by radio (Hetty's mast, Deck Town's watch) is drawn as a small green radio slip in the family of
  the salvaged radio set, not as a tin plate.

## 4. Progressive reveal

Kyle: "They wouldn't all be opening up at once either. there'd need to be progressive reveal."

**A note is pinned by what is true, never by a clock.** Each note has one condition for pinning and one for coming
down. Both are written as data in the open land's own language of facts (`src/world/open/facts.js`: a mark in the
ledger, a people's word, a site found, a storyline's place), with one addition for his ground and the switches: a
named question from the table in section 6 (`{ask: 'coop-built'}`), which reads the home record through the functions
the home rules already export. The board asks; it never keeps its own copy of what is true.

**Four things pin notes:**

| What | Examples already in the game |
| --- | --- |
| The ledger | A night told; `home/water-clean`; `iron/wagon-freed`; a storyline's first beat entered |
| His ground | A coop finished; a tank finished; a raid met; two Timber runs brought home |
| His people | Finch living in his hut; Mr Pell at a desk; Jax in the crew; Wren taught |
| What he has built | The Filter House; the mended points; the Mule herself |

**A few at a time.**

- Five notes at most are pinned, beside the two standing tags of section 5.
- No more than two new notes are pinned in one outing. A save that already qualifies for many (Kyle's and Gratian's do)
  gets three at its first reading and two more in each outing after that, in the order below.
- When more than five qualify, the board keeps, in this order: notes he has started; story chapters; notes that can
  be lost by waiting; notes for his ground; work; raids. The rest wait, and a chalk line says so: "Auntie Solder has
  two more notes in her apron. She will pin them when there is room."
- The board is worked out again when an outing begins, when he reads it, and when he returns to the Yard. It does not
  change under him in the middle of a mission.

**What takes a note down.**

| Why | What he sees | What it costs |
| --- | --- | --- |
| He did it | A DONE stamp at the next reading, with the rivet-gun thump, then the note is gone | Nothing |
| He chose another way | The note is taken down and a line in the asker's voice says why: "You tore the kiosk down, so there is no bottle to test." | Nothing beyond the choice itself |
| Somebody else moved first | Mrs Vane's bid on a side of his ground ends at its starting sitting plus two, as The Deeds already has it. The note counts the sittings left | That side, as today |
| He waited | Only a passing note. It stays for the number of outings written on it (three to six), counted from the outing in which he first read it. Then a torn corner is left for one reading, with what became of it: "Tally sold her tyres at Deck Town." | The chance. A chance of the same kind comes again |
| It stopped being true | A people has gone Cold, or a person has left for good. The note comes down without a stamp | Nothing more |

A note that he has not read does not count down. Nothing on the board ever counts real hours or days.

**When the board is thin.** With fewer than two notes pinned, a chalk line at the foot says that more will come, and
gives one true hint taken from the nearest note that is not pinned yet (each note carries a hint for this):

> That is all for now. More gets pinned as your ground grows and as people hear of you.
>
> *Somebody will want a word with you once your water tank is standing.*

## 5. The two standing tags

Two small tags hang from hooks under the board for good. They are pointers, and each holds a count and a place, never
the instruction itself.

| Tag | Shown when | What it says |
| --- | --- | --- |
| **Your ground** | He owns ground (`savedOpenRecord(profile)?.home`) | "Your gate board has 3 things to tell you." The count is the number of sentences `boardLines` would give him now |
| **Orders** | The order board has posted (`home.orders.length === 3`) | "2 of the 3 orders at your gate can be filled from your store." The count comes from `canFillHomeOrder` |

Before he owns ground, the first tag is a full note instead: "A bare patch past the gate", from Auntie Solder
(section 7).

## 6. The questions the board asks

One table in the board's rule, each a name and the existing function or record it reads. A note's condition may use
any fact of `facts.js` and any of these. Sol checks each against the code when building and corrects this table in the
same commit if a name has moved.

| Name | True when (read from) |
| --- | --- |
| `gate-found` | `profile.wasteland.discoveredGate` |
| `switch:<id>` | That switch is on (`featureFlags.enabled`) |
| `night-told:<n>` | `hasTelling(ledger, n)` in `src/story/ledger-replay.js` |
| `owns-ground` | `savedOpenRecord(profile)?.home` exists |
| `coop-built` | `canBorrowDrill(home)`: a coop at stage 4 |
| `tank-built` | A tank at stage 4 (the first half of `canBorrowDigger`) |
| `raid-met` | `canPlanHomeRaid(home)`: `home.raids.won + home.raids.lost > 0` |
| `timber-open` | `canRunTimber(home)`: a coop at stage 4 and no apprentice away |
| `timber-taught` | `home.timberTrips >= 2` |
| `apprentice-away` | `apprenticeAway(home)` |
| `folk:<id>` | `hasHomeFolk(home, id)`: that person has arrived at a finished hut |
| `vane-note` | `home.vane.note.posted !== null` |
| `vane-kiosk` | `vaneStanding(home)` |
| `filter-invited` | `home.filter.invited !== null` |
| `water-clean` | `home.filter.clean !== null` (the mark `home/water-clean`) |
| `deeds-open` | `home.deeds !== null` |
| `deeds-settled` | `home.deeds.letter !== null` |
| `deeds-bid` | A side with `holder === null` and a `bid`; the note counts `bid.sitting + 2 - home.raids.sittings` |
| `mule-open` | `home.mule.opened !== null` |
| `mule-met` | `home.mule.met` |
| `mule-logged` | `muleLogged(home)` |
| `mule-freed` | `home.mule.freed` (the mark `iron/wagon-freed`) |
| `mule-pell` | `home.mule.pell !== null` |
| `mule-owned` | The mark `iron/mule-owned` |
| `thread-met:<id>` | The storyline's record stands, has no end, and its first beat has been entered (the mark `threadMark(id, 'entered', firstBeat(thread))`) |
| `thread-words:<id>` | The storyline's record stands on its first beat and its sign is of kind `words` and alive (`isSignAlive`) |
| `warlord-waiting` | `yardNextStep(profile)` names a warlord whose fight is open |
| `water-chapter` | `waterNextUp(water)` returns a chapter |

## 7. The first notes

Everything below is built, or is being built on 29 November (STORY-NIGHT-1 and HOME-GROUND-13B). Each row is one note.
"Pinned when" and "Comes down when" use section 6's names. Every asker's sentence is new, written for the board, in
that person's voice; where a mission already has an opening line the note's sentence does not repeat it.

### Five Cold Nights

| Note | Kind | Pinned when | Comes down when | Asker's sentence | Where, how long | Worth, and what it might lead to | Danger |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Night 1 · Carry it in** | Story | `gate-found`, `switch:story-choices`, not `night-told:1` | `night-told:1` | **Cinder:** The last of the Everburn's fire is in a pot at my gate, and Tin Town has been cold for eleven days, so I need somebody who can drive gently and not take all night about it. | The Yard's back gate to Tin Town, 6 km. About 15 minutes | Every lump still red at the gate is one night of fire for the town. Might lead to: everything else on this board | **Risky.** The pot can go out on the road. Cinder keeps one lump back |
| **Night 2 · Strangers at the gate** | Story | `switch:story-choices` and either `night-told:1` or `night-told:2` | `night-told:2` | **Auntie Solder:** There are people on the salt road with carts and no fire, and they will reach our gate by dusk, so you had better decide what kind of town this is before they knock. | Tin Town's hearth and gate. About 15 minutes | Nobody knows. It depends on what you say to them. Might lead to: friends who know roads you do not | **Risky.** An ember given away is a night of fire gone |

- A save that told Night 2 before Night 1 existed keeps its telling. Night 1's note is pinned for it with one more
  line, "This is the night before the one you have told.", and STORY-NIGHT-1's comparison is offered as that card has
  it. A player who has told neither sees Night 1 only; Night 2 is pinned the moment Night 1 is told.
- STORY-NIGHT-1 lets a player start Night 2 without Night 1, with four embers. That stays possible from **What people
  remember** (a small button, "Start from Night 2 with four embers"), and is not a note, so that the board shows one
  clear first thing.
- When Night 2 is told and Day 3 is not built, the chalk line reads: "The third day is still being written."
- A night that has been told can be told again (Kyle's ruling of 18 November). That stays where it is today, on the
  page **What people remember**.

### His own ground

| Note | Kind | Pinned when | Comes down when | Asker's sentence | Where, how long | Worth, and what it might lead to | Danger |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **A bare patch past the gate** | Your ground | `gate-found`, `switch:home-ground`, not `owns-ground` | `owns-ground`; the Your ground tag takes its place | **Auntie Solder:** There is a patch of ground outside the gate that nobody has used in years, and I have stacked tin panels on it for whoever is willing to fence it. | Beside Tin Town, 52 m from the gate. About 10 minutes | The ground is yours for good. Might lead to: hens, a well, a watchtower, people of your own | **Safe** |
| **The Timber Road** | Work | `timber-open` | Never. While `apprentice-away` it is stamped WAITING: "Wren is on the Timber Road with the flatbed. She has been gone about a day." | As in section 3 | The Sawpit. About 15 minutes | As in section 3. With `timber-taught`: "Wren can take it for you. Her trip takes two real days and buys half as much." | **Risky.** A lost fight costs a third of the load |
| **Take it back from the Rats' Nest** | Raid | `raid-met` | Never | **Finch** (if `folk:finch`): I have seen the inside of that place for longer than I wanted to, and I can show you the drain under the east wall if you would rather not knock at the front. Otherwise **Auntie Solder:** The Rats came to your fence, so you know the way to theirs, and nobody in this town would blame you for returning the visit. | The Rats' Nest, in the wreck fields past the Boneyard. About 15 minutes | Crates at 12 scrap each: three on the flatbed or one in your car. Your own eggs, if they took any. Might lead to: the Rats coming back harder, if you go in loud | **Dangerous** by the gate: six guards. **Risky** by night through the drain. Lose, and you come home with nothing taken from your store |

- The raid plan no longer opens by itself at his gate board (section 8). He takes this note, and the plan is offered
  at his gate board on that outing. From the Yard, the note's button starts the outing at his gate with the plan open.

### Act 3 on his ground, and the Iron Mule

Each chapter is one note, and one comes down as the next goes up, so the story of Mrs Vane takes one place on the
board at a time. The sentences under "where it stands" are the ones the home rules already give
(`vaneBoardLines`, `filterBoardLines`, `deedNews`, `muleNews`).

| Note | Kind | Pinned when | Comes down when | Asker's sentence | Where, how long | Worth, and what it might lead to | Danger |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Not My Hand** (the note, then the kiosk) | Story | `vane-note` | `filter-invited` | **Wren:** Somebody signed V. has pinned a very polite card to your gate, and a man with a measuring tape has been walking your fence as though he were choosing curtains. | Your gate. A few minutes in each of two or three sittings | Nobody knows what she wants yet. Might lead to: finding out what is in her water | **Safe.** While her kiosk stands and your water is brown, your orders pay four fifths |
| **Clean Enough to Drink** | Story | `filter-invited` | `water-clean` | **Auntie Solder:** I have drawn you a filter house, and it wants sand from the old shore, salt from Deck Town and six lengths of pipe, none of which will walk here by themselves. | Your ground, the old shore at Ships in the Sand, the Wash, the Dead Mall. Three or four outings, and two or three real days for the sand to come alive | Clean water: your orders pay in full again and her kiosk loses its queue. Might lead to: Captain Imre's good word, and a train nobody has seen | **Risky.** A hard knock on the road splits a sand bag |
| **The Deeds** | Story | `deeds-open` | `deeds-settled` | **The Tollkeeper:** I have a cabinet with four drawers, one for each side of your ground, and a lady who pays on time has begun to take an interest in all four. | His cabinet beside your fence, and the stones round your ground. Four or more sittings | Each side you hold can grow. Might lead to: neighbours who will not sell to her at any price | **Risky.** While `deeds-bid`: "Her bid on the west side ends in 2 more sittings." A side she wins cannot grow |
| **The train with no lights** | Story | `switch:iron-line`, `mule-open` | `mule-pell` | **Auntie Solder:** Pim at the Rail Halt says a train with no lights has been going past in the night for years, and that nobody but his dog has ever believed him. | The Rail Halt, on the Iron Line. Three nights of watching, then one long night | Pim's help, and whoever is locked in the last wagon. Might lead to: where her water comes from | **Risky.** Nothing of yours is at stake. A step that fails starts again |
| **The Iron Mule** | Story | `mule-freed`, Jax in the crew | `mule-owned` | **Jax:** I spent nine days sitting in that train's last wagon, so I know how she is coupled, and I would very much like to be standing on her roof when she stops. | The lake bed, the rail bridge, the Halt and the Dry Dam's rail gate. Four jobs, with two real days of boiler work between them | The Mule herself. Might lead to: what is behind the rail gate | **Dangerous.** The Yellow Line is three lots of Mr Crisp's people. Each job starts again if it fails |
| **The Milk Run** | Work | `mule-owned` | Never | **Pim:** She is yours now, and a train that stands still is only a shed with wheels, so take her to Tin Town with water and bring her back on time. | The Halt to Tin Town or Deck Town. About 10 minutes | 12 scrap a run by your own hand. After two runs Jax can run it for 8, and the note shows the sum | **Safe** |

- "The Iron Mule" is stamped WAITING while its work clocks run, with the home rule's own sentence ("The boiler needs
  two tonnes of plate at the Halt.").
- The Polite Raid and Free Water Day are not built. When The Deeds is settled and they are not there, the chalk line
  reads: "The Tollkeeper says her next move may be a polite raid."

### Storylines found in the land

The open land's ten built storylines begin with a sign in the land (smoke, lamps on the salt, a car with its bonnet
up), and the land's own director chooses which. **The board never shows a sign he has not met.** Finding the smoke is
his. Once he has met a storyline, the board keeps a rumour note for it, so that a story he put down can be found
again. `docs/story/open-scablands.md` section 18 already lists "a notice: a card on Tin Town's board" among the kinds of
sign; three storylines whose sign is somebody's words use the board in that way.

| Storyline (`id`) | Its sign in the code | On the board |
| --- | --- | --- |
| Smoke over a friend (`burned-camp`) | Smoke | Rumour, when `thread-met` |
| The stranded hauler (`stranded-hauler`) | A thing at a traders' checkpoint, two nights | Rumour, when `thread-met`. Passing: three outings |
| Somebody else's flag (`somebody-elses-flag`) | A thing at the well | Rumour, when `thread-met` |
| The dry pump (`dry-pump`) | The camp leader's words at the camp, four nights | Rumour, when `thread-met`. Passing: four outings |
| Market day (`market-day`) | Dot's words, six nights | **Pinned at once** (`thread-words`), as Dot's card. Passing: six outings |
| The runaway (`runaway`) | A stranger in Tin Town by day | Rumour, when `thread-met` |
| A toll on the Mall Road (`mall-road-toll`) | Wreckage across the road, six nights | Rumour, when `thread-met` |
| The voice on Radio Hill (`radio-hill-voice`) | A call on the car's radio after dark, three nights | A radio slip, when `thread-met` |
| Lights on the Whites (`lights-on-the-whites`) | Lamps on the salt after dark, one night | A radio slip, when `thread-met` |
| Dace goes looking (`dace-goes-looking`) | Dace's words at the forge yard, three nights | **Pinned at once** (`thread-words`), in Dace's own bad handwriting. Passing: three outings |

- A rumour note's title is the storyline's name and its sentence is the storyline's own first thought or line. Its
  "where it stands" is the last entry the storyline wrote in the journal. It comes down when the storyline has an end.
- A passing note that lapses on the board does nothing to the storyline: the storyline's own rule for being ignored
  (its `lastsNights` and its cost of being ignored) is unchanged. The board only stops pointing at it.
- The words for all ten notes are in one file of the board's own (`src/world/open/content/board-notes.js`), keyed by
  the storyline's id. No storyline's file is changed, and the rule that no storyline's file names another stands.

### The rest of the Wasteland (pointers only)

| Note | Kind | Pinned when | Its button |
| --- | --- | --- | --- |
| **{Warlord} is waiting** | Raid | `warlord-waiting` | Opens the Territory Map. The sentence is `yardNextStep`'s own |
| **The Water Road** | Story | `water-chapter` | The Water Road's own button from `waterNextUp` |

These two are shown in the Yard's copy of the board only. In the land they are drawn as two small plates at the
board's edge with an arrow and "At the Yard", because their fights do not begin in the open Scablands.

## 8. Beside the Story Wall, the news board and the order board

Each place answers one question, and a sentence has one owner.

| Place | The question it answers | What it holds |
| --- | --- | --- |
| **The board in Tin Town** (and its copy in the Yard) | What could I go and do? | One note for each thing he could do, with its worth and where it stands |
| **The news board at his gate** | What happened while I was away, and what is waiting on my ground? | Eggs, tanks, crops, builders, carters, the raid that came, people asking to move in, Mrs Vane's cream cards |
| **The order board at his gate** | Who wants what from my store? | Three requests, filled where he stands. Unchanged |
| **What people remember** (the ledger's page) | What did I do, and who remembers it? | Unchanged. Reached from the Yard, and from a tin tab at the board's foot |

**What moves to the board.**

1. **The standing sentences of Act 3 and the Iron Mule.** Today `vaneBoardLines`, `filterBoardLines`, `deedNews` and
   `muleNews` are added to the news board's lines on every reading (`src/world/open/parts/home.js`). With the switch
   on they are the "where it stands" of their notes and leave the news board. The news board keeps Mrs Vane's cream
   cards (F reads the card and hears what his people think, as today) and the spoken lines at the moment something
   happens (a bid, a letter). The two boards read the same functions, so no sentence is written twice.
2. **The Iron Mule's invitation.** Today the first F at the news board, once the Filter House runs clean, plays Auntie
   Solder's invitation and marks the Halt. It becomes the note "The train with no lights"; taking the note marks the
   Halt.
3. **The raid plan.** Today, once a raid has come, every F at the news board opens "plan a raid on the Rats' Nest"
   with "Stay home and attend to the news board" as one of its answers. With the switch on, the plan opens at the
   news board only on an outing where the raid's note is the one he has taken. F at the news board reads the news
   again and does his home work, with nothing in the way.
4. **The Timber Road.** Its invitation sentence and the Yard's button become its note.
5. **The Yard's list of ways to begin.** The Story Wall's "Five Cold Nights" block (`src/screen-yard-home.js`) holds
   seven buttons today. Night 2 and the Timber Road become notes. The other four (the Scablands on foot or by car,
   Tin Town's flatbed, the drill rig, the digger) become one row under the notes, GO OUT, with one button for each way
   he may go out, each shown by the rule it has today.

**What stays.** The news board's own news and work, and its ladder of hints for his own ground (the fence, the hens,
the coop, the drill rig, the digger), which he reads standing on the ground they are about. The order board. Signs in
the land. Every person's own talk. The Water Road's wall and the warlords' card wall, under the board's list on the
Story Wall. **What people remember.**

**What is removed** when the switch `mission-board` is fully on: the Story Wall's "Five Cold Nights" block and its
sentence "Night 1 is still to come. Night 2 begins with four embers."; the raid plan's unasked opening at the news
board; the four standing-sentence lists in the news board's lines. The Everburn wall's "TIN TOWN NOTICE BOARD" block
(`src/story/ember-ui.js`, behind `story-everburn`, off for players) is removed by the card that brings the Everburn's
remade side jobs to the board (section 14), not by the first three cards.

**One pointer each way.** When the board has a note he has not read, the news board at his gate adds one sentence,
"There is a new note on Tin Town's board.", and the Yard's first panel names it. That is the only sentence about the
board anywhere else.

## 9. The look

In the family Kyle picked on 29 November for talk (`docs/board/cards/STORY-TALK-LOOK.md`): riveted tin for people face
to face, the salvaged radio set for voices on the radio. Drawn in code first (Kyle, 11 November), with no image files
for the plates.

**In the land.**

- A plate of grey steel 3.2 m wide and 2 m tall, its foot 0.9 m off the ground, on two posts cut from drill pipe, with
  a short tin lip over it and a lamp on a bent arm. A dark stencilled name plate across the top: TIN TOWN · THE BOARD,
  gold on near-black. A yellow hazard stripe along the bottom edge. One rust streak under a top rivet. The grain is the
  same code-made grain as the talk plate.
- The look card first tries the old town's drawn `notice-board` piece (`src/town/view/town-art-table.js`, in
  `services-2`) as the frame, and keeps it only if it reads as scrap steel beside the talk plates and not as a toy.
- Up to five notes are drawn as real plates and cards on the board, each with its kind's pin, so the board looks
  fuller as his game grows. An unread note has a red rag on its nail that moves in the wind. The two standing tags
  hang from hooks underneath. A torn corner stays on its nail for one reading.
- Rook's steering wheel hangs beside the board if "The Long Way Home" has been played
  (`docs/story/the-notice-board.md`: "Hang it up by the board."). The board reads the mark; it does not need the story.
- The board is solid. A car that strikes it stops; the posts do not fall (section 11 says what does happen).

**On the screen.**

- Reading brings the notes up as plates in a row, drawn in CSS and inline SVG exactly as the talk plates are: steel,
  a 3 px dark frame, rivets in the top corners, the title on a dark stencilled name plate in Black Ops One, the words
  in Special Elite, near-black on steel. The row is a tin rail with the notes hanging from it.
- The note under his hand is drawn large in the middle with all seven parts. The others are small plates with the
  title, the pin and the stamp. A and D (or the arrow keys) move along the rail, F takes the note, and B or Esc steps
  back from the board. In the Yard the mouse works as well.
- Where, How long, Worth and Danger are four small stamped tags in a row, each with a drawn mark and a word: a road
  sign, an hourglass, a crate, the chevrons. The same four marks are used on every note, so that after three notes he
  reads a note at a glance.
- Stamps are inked at an angle, in red (NEW), black (STARTED, WAITING, OPEN) and green (DONE).
- A radio slip is the green screen in its dented olive case, with the caller's name in VT323: "RADIO HILL / AFTER
  DARK".
- **Readable first.** The large note's words are at least the size of today's talk words, with contrast of at least
  7 to 1. The five-note rail and the large note fit at 1280 by 720 and at 1920 by 1080 with no scrolling. Nothing is
  made for a smaller screen.
- The Yard's copy is the same rail and the same plates inside the Story Wall's panel. The yard's other panels are not
  restyled by this work.

## 10. Sound

Each cue is registered behind `mission-board`, as an alias of a sound the game has unless one is named as new.

| Cue | When | Sound |
| --- | --- | --- |
| `board.step.up` | He steps up to read | Alias of `home.board.read`: a paper page turn |
| `board.note.move` | Moving along the rail | Alias of `map.pin`: a small tick |
| `board.note.new` | The first time an unread note comes under his hand | Alias of `home.fence.hammer`: one short strike, as of a nail |
| `board.note.take` | He takes a note | Alias of `bowl.weapon.pick`: a metal tag unhooked |
| `board.note.done` | The DONE stamp | New, small: one rivet-gun thump (a code-made tone gesture is enough) |
| `board.note.torn` | A torn corner is shown | Alias of `bowl.card.open` |
| `board.chalk` | The chalk line is shown | Alias of `story.ledger.open`: a dry rustle |
| `board.lamp` | The lamp lights at dusk, within 60 m | Alias of the gate lamp's catching cue from STORY-NIGHT-1 |
| `board.flare` | Moss's flare | Alias of `raider.fireworks` once RACE-RAIDERS-FLY is merged; until then `night.whistle` |
| `board.pigeons` | Section 11 | Alias of `home.fence.fall` (the clang), then `home.hens.roost` played once, fast |

## 11. Over the top on purpose

**Chosen: the notes fly off and come home.** Strike the board with a vehicle at 25 km/h or more, or shove it on super
spinach, and every note leaps off its nail at once. They whirl round over Tin Town in a flock, like startled pigeons,
for about four seconds, and then each one flies back and lands on its own nail, the right way up. Nothing is lost and
nothing changes. The first time, Auntie Solder says one line, and never again:

> **Auntie Solder:** They always go back to their own nails. I stopped asking why some years ago, and I have felt
> better for it.

The flight is drawn only; the board's record does not change. It can be done as often as he likes.

**Weighed and not chosen.**

- *A raider who lands on the board.* A raider sent flying by RACE-RAIDERS-FLY who comes down on the board hangs there
  by his jacket under a tag that reads LOST PROPERTY until he wriggles free. It is the funnier picture, and it needs
  raiders inside Tin Town, which nothing built brings yet. It joins the board with Under the wall's chase home
  (`docs/story/under-the-wall.md`).
- *A firework for every DONE stamp.* Too much, too often: by the tenth note it would be noise.

Moss's flare (section 2) is a signal and is not the over-the-top moment.

## 12. His first minute at the board

Gratian, on a save that has found the gate, with the switches on and his ground fenced.

1. **The Yard.** The first panel says: "On Tin Town's board: Night 1 · Carry it in. Cinder is waiting at the back
   gate." with one button, START NIGHT 1, and a second, SEE THE BOARD.
2. **He goes to look instead.** He presses SEE THE BOARD and then GO OUT. He drives through Tin Town's gate. Ahead on
   the lane is a steel board under a lamp, with three plates on it and a red rag on each.
3. **He stops beside it.** "Press F to read the board." The view steps up. Three notes hang on a rail: NIGHT 1 ·
   CARRY IT IN with a red wax pin, THE TIMBER ROAD with a brass washer, and TAKE IT BACK FROM THE RATS' NEST with a
   bent black nail. Under them hang two tags: his gate board has three things to tell him, and two orders can be
   filled.
4. **He reads one.** The Rats' Nest is under his hand. Finch's sentence. Crates at 12 scrap each. Dangerous by the
   gate, risky by night. He knows what it is worth and what he might lose before he has left Tin Town.
5. **He takes one.** F. The tag unhooks with a clank, a pin appears on his map, and one line stays on his screen:
   "Taken: Take it back from the Rats' Nest. Plan it at your gate board."
6. **A chalk line at the foot** says that Auntie Solder has two more notes in her apron.
7. **On his way out** he clips the board with the car, and the notes go up like pigeons.

In that minute he has learned where to find what to do, what three things are worth, and that the board will have more
for him the next time.

## 13. What is saved

The board is worked out from what is true. Its own record holds only pacing and memory, in the open record beside the
home (`world.open.board`, written only with the switch on, and only from his first outing with it on):

| Field | What |
| --- | --- |
| `version` | 1 |
| `outings` | Open outings begun with the switch on. The only count the board keeps |
| `pinned` | Up to five `{id, at}` in the order pinned, `at` being the outing |
| `read` | For each pinned note: the outing it was first read in, and a short check of its "where it stands" text, so that NEW and a changed note can be told apart |
| `taken` | The id of the note he has taken, or null |
| `gone` | The last eight `{id, at, how}` with `how` one of `done`, `torn`, `lapsed`, `untrue`, for the stamp shown once and so that a note that is done is not pinned again |
| `heard` | Whether Auntie Solder has said her line about the pigeons |

A save from before the board loads unchanged and gains the record at its first outing with the switch on. With the
switch off nothing is written. The board never writes to the ledger, the home record or a storyline. It changes the
save, so its first card keeps the lane tier and one independent review (rule 23 does not cover it).

## 14. Later notes, each with the card that will bring it

| Note | Waits for |
| --- | --- |
| Day 3, Day 4 and Night 5 of Five Cold Nights | Their build cards (`docs/story/five-cold-nights.md` section 16) |
| The Polite Raid, Free Water Day | Home Ground's chapters 5 and 6 |
| **Under the wall** | STORY-TUNNEL-RAID's build cards. Its note and what pins it are in `docs/story/under-the-wall.md` section 4 |
| The crew's favours (Rook, Nell, Odessa, Wren, Dune, Tusk, Cinder, Jax) | `docs/story/the-notice-board.md`, whose cards are already "a card on the board" |
| The Everburn's remade side jobs and the gas run | EVERBURN-REMAKE and RUN-GAS; that card also removes the Everburn wall's own notice board block |
| The Grey Camp and the Ash Men's store as raids of his own | Home Ground section 10 |
| Fair Day, a trader with one strange thing, visitors | Home Ground section 12 |
| A note of his own (question 5) | A small card after Kyle's answer |

## 15. The cut into build cards

| Card | Model | What | Needs |
| --- | --- | --- | --- |
| **MISSION-BOARD-RULES** | Sol | The rule, the record, the table of questions, the board as a part of the open land read in plain text, the Yard's list and GO OUT row, the map pins, the taken note's line, behind the new switch `mission-board` | STORY-NIGHT-1 (both change the Story Wall) |
| **MISSION-BOARD-LOOK** | Astra | The board in the land, the rail and plates on the screen and in the Yard, the rags, the lamp, the flare, the pigeons, the cues | MISSION-BOARD-RULES, STORY-TALK-LOOK |
| **MISSION-BOARD-NOTES** | Sol | Every note of section 7 with its words and conditions, and the moves and removals of section 8 in the home part | MISSION-BOARD-RULES, STORY-NIGHT-1, HOME-GROUND-13B |

The switch stays `dev` until Claude has read every note at the board by hand on a save of each kind (new, mid-way, far
on), and Kyle and Gratian have tried it.
