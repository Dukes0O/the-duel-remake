# WALL-ASKS

The short board entry controls current state, ownership, dependencies and locks.

**For Codex's cloud:** the laptop Director claims this card on the board before the kickoff. Build on
`codex/wall-asks` from `origin/integration/wasteland` at the kickoff's starting commit or newer, never edit
`docs/board/board.yaml` on the branch, and open one pull request into `integration/wasteland`
(`docs/CODEX_PLAYBOOK.md` section 15). Round 1 only: a fix round is built in a laptop lane.

Codex's card (Sol: rules, words and saves). Slice 2, card 7 of "Under the wall" (`docs/story/under-the-wall.md`; the
cut is in `docs/board/cards/STORY-TUNNEL-RAID.md`). WALL-KEPT is merged: the Works and the Stores, the dresses,
carrying, taking, spoiling and the finds, with the town record at version 3. This card gives the other seven named
people what they ask of him, and puts every line of the page's section 15 in the game. Behind `under-the-wall`
(`dev`), with `home-ground`. It adds to what is saved, so it keeps the lane tier and one independent review, which
Claude arranges at the merge.

WALL-KEPT left its hooks in `src/world/open/wall-town-kept-rule.js`: `WALL_ASKS_KEPT` names Dunk's chair, Tappet's and
Gasket's aprons and Tappet's pin, and `grantTownKeptAsk` gives each (the chair gives the armband and the armoury's key).
The spare keys of the armoury and the loot store hang in the House of Doors. Tally's tag is already given.

## What it builds

The page's section 14, "What people ask of him", and section 15, "The people, and every line", are the
specification. Ma Clutch's, Jinx's and Chain's asks are built (WALL-TOWN-TRADE): leave them as they are and add only
their lines that are not yet in the game.

1. **Every line of section 15,** word for word, said once unless it is a greeting, each under the condition the page
   gives in brackets (how the person remembers him, the dress, the lamps, the part of the day). Put the lines in one
   content file beside the town's other words. A check reads the page and the file and fails on any difference.
2. **Dunk** (he is the new lad, and has bought Dunk a fizz): ten minutes at dusk on Dunk's chair, with the armband on
   his arm and the key on the chair. This is the hook WALL-KEPT left for the armband and for the armoury's padlock. If
   nothing counted is missing at the next morning's count, Dunk asks again every dusk. If a rocket crate is gone,
   Dunk is taken off the chair, a guard who does not sleep sits there, and Dunk sweeps the street on the next visit.
3. **Spanner** (he gave the right answer, then asked whether she likes it here): she would like to see a real hen.
   Taking her to a hen needs his tunnel, which is slice 3: build the ask, her three answers, the memory of which
   questions he asked, and a named hook that slice 3 calls when she has seen the hen (she is then a friend and never
   rings the bell on him). Her list of what was taken, and from whom, is the hook WALL-BELL-PEN calls from the pen.
4. **Bonnet Bill** (he paid for three songs, at two scrap a song): he wants the bonnet on Sump's desk. Carried to him
   from Sump's shack (a counted thing: Sump misses his desk at noon), it makes the band play until moonrise every
   night, which doubles the time a noise inside the town carries half as far (`townBandPlaying` takes the extra
   time).
5. **Tappet** (he asked the three questions about the buggies, in an apron): hold the other end while Tappet fits a
   front axle. He then knows the pin, which is the hook WALL-KEPT left: a buggy's pin can be pulled in three seconds.
   Admiring the work is the Works' "he admires the work", and Tappet's apron is the other hook WALL-KEPT left.
6. **Lug** (Lug knows him, from the eggs at the barn or the fan belt at Market Day, and the Rows are Friendly): Lug
   wants work that is not raiding. Saying yes gives Lug a hut on his ground through the home folk rule, and Lug rides
   escort on the Timber Road. Finch has something to say about it: one line at his tower, written here in the page's
   manner and listed under "Codex decided" for Claude to read. If the fact "Lug knows him" cannot be read from what
   is saved today, say so in the questions file and build the ask on the Market Day fact alone.
7. **Magpie** (she has bought from him three times): "Somebody is digging out by the East Heaps." Before the barn
   exists nobody is digging, so the ask is offered only once slice 3 has raised the barn: build the ask, its three
   answers and what each does tomorrow (the page's table), behind a named hook that reads "the barn stands", and prove
   each answer in a check that sets the hook by hand.
8. **Nan Sprocket** (the Rows are Friendly): a message carried to the boy she fed through the wire. Carried to Finch
   at his tower, it brings Finch's answer; carried back, the Rows become Sworn.
9. **Sump's four answers** to the new lad, and **Ma Clutch's cellar door** (her question and its three answers),
   which waits for slice 3's door behind a named hook, as Magpie's ask does.
10. **Each ask can be done more than one way, or refused,** and none is needed for anything else. A refusal is
    remembered and the person does not ask again in that visit.

## Saves

Add to the town record only what must outlast a visit: each ask's progress and outcome, the questions he has asked
Spanner, Tappet and Sump, songs paid for, Dunk's place (chair or broom), and the lines already said. Bump the town
record's version with a migration from version 3, never touching the enclosing open record or anything already saved.
An old save keeps its bytes until he visits.

## Settled before code (Claude)

- No line is changed, shortened or joined. Where the page's line cannot be said because its condition cannot happen
  before slice 3, keep the line in the file behind its hook.
- Nothing here rings the bell or uses the pen. WALL-BELL-PEN builds both, one card later.
- **Sound:** an ask offered and an ask done reuse the cues WALL-TOWN-TRADE named. Name a cue for the bonnet rung and
  for Dunk's broom, and register any new one.
- The renderer never writes state. A pure rule file imports no DOM, no Three.js and nothing from `src/app.js`.

## Checks

Grow `tools/test-under-the-wall.mjs`, with the rules proved without driving: each ask's condition, each way of doing
it, its refusal and what it opens; Dunk's two mornings (nothing missing, a rocket crate gone); the band until
moonrise and the hearing it halves; the pin only after Tappet's ask; Lug's hut and escort; Magpie's three answers and
Ma Clutch's three answers with their hooks set by hand; Nan Sprocket's message there and back; every line of section
15 present word for word and said under its condition, once; the save fixture from version 3, round-tripped, with an
old save's bytes kept. One scripted way through: a jacket, the right answer to Spanner, a fizz for Dunk, the chair at
dusk, and no lamp in the morning.

Then every older suite that names the wall town, the open record, the ledger, the home folk rule, the Timber Road or
Finch (`git grep -l` in `tools/`; run each once and list every failure with its cause); the lane tier once; `npm run
build`. A test's assertions change only because this card changed what is true, and each is listed.

**For Claude to run:** the `look-wall-town-people` browser scenario, extended with Dunk's chair at dusk and one talk
with Spanner; the independent save review; Claude's reading of every new line on the screen; Claude's hand play of
slices 1 and 2 together.

## Claude answers

**Before the kickoff (Claude).** Built in the cloud, round 1 only. Never pause for an answer: write a question to
`docs/board/questions/WALL-ASKS.md`, push it and carry on with your pick. Stop only if a field that is already saved
would be removed, renamed or retyped; a value that play changes is not a change to the save. The cloud's Node 24 fails
`tools/test-world-composition.mjs` and `tools/test-deep-look-zone.mjs` on any base: run those two under `npx node@22`.

- **It starts after WALL-KEPT-SAVES has merged** (the board entry says so): that card settles an old town record on
  entry and counts the crate allowance by the morning, and this card's migration starts from its result.
- **Dusk is slow until WALL-PEOPLE-PATHS has merged.** With Ratchet's full cast on the ground, one game step at dusk
  takes seconds. Prove the rules without the full cast wherever a check allows it, and say in the pull request
  which checks stepped the full cast at dusk and how long they took.

**3 December 2026, on Lug and the eggs (`docs/board/questions/WALL-ASKS.md`): your pick is accepted, with one
named hook.** The hen barn's visit (the page, section 7, "The visit") is not built yet, so nothing saves Lug's eggs
today, and a broad egg milestone would be wrong: Slack's sighting and the egg trade at the gate are other people.
Read "Lug knows him" through one function, used by the ask and by Lug's lines in section 15. Today it is true when
Market Day's saved fan-belt outcome says he sold Lug the belt. Give it a named, empty place for the barn: the card
that builds the visit saves Lug's answer there, and answers 1 ("A dozen is three scrap") and 3 ("Take them. No
charge") make it true, answer 2 ("We're closed. Fowl pest") leaves it false. Add no save field for it in this card.
Say in the change note which function it is, so the barn's card can find it.

**3 December 2026, at the review of round 1 (pull request 148 at `7c096c7d6`): not merged yet. One fix round, in a
laptop lane.** On the laptop the four guards, 54 suites that name what changed and the build pass on the merged
result, and so do the career backup browser scenarios. The independent save review ran the code and found no
blocking fault: nothing saved is lost, reset or retyped, the migration from 3 to 4 only adds `asks`, goods are
conserved on entry from every version, and 79 ask states read back the same after a save and a load. The lines read
well. Five things are left, and the first one fails the card's own look scenario.

1. **Inside the counting house Spanner cannot be spoken to.** The kept rule opens its own menu on the talk key
   wherever a kept thing is in reach, and in that room something always is: the door and the window ("Use this way
   to open the door"), the account book, the scrap box, the roof ladder. `stepWallTownTrade` then sees
   `context.keptOwnsUse` and never offers her. Cure: one menu. When a named person who has something to say is
   within reach and the kept rule has choices too, the kept menu lists "Talk to Spanner." (her name) first, and
   choosing it opens her talk. He must never be shut in a room because somebody in it has something to say. Prove it
   through the people part's own step, with the talk key, standing on her post at (93, 27) and beside Dunk's chair:
   the unit checks pass today because they call the trade rule without the kept rule in front of it.
2. **A raid at home writes an old town record while he is away.** `homePart.step` in `src/world/open/parts/home.js`
   empties `trade.foods` and clears `trade.earlyRaid` (the `wall/raid-food` choice) on a version 2 or 3 record. The
   ruling at pull request 145 stands for every old version: nothing the game writes without his asking touches an
   old record before he next enters Ratchet. An old record's food and early raid wait for that entry: the raid
   neither reads nor writes them until then. The same for `wall/diverted-raid`. One check for each, failing first.
3. **One rule for every old version at his own gate.** Version 2 writes `trade.basket` and nothing else when he
   packs or carries back (the ruling at pull request 145). Version 3 now holds the pack in the sitting only, so a
   save and a load forget it, and arriving home no longer returns the basket. Make version 3 follow version 2's
   rule, and write it so that the next version bump inherits it: the test names "a record older than the current
   version", never a number. Goods move once each way and the totals hold, across entry too.
4. **Checks that are missing.** `tools/test-career-backup.mjs` loops town versions 1 and 2 only: add 3 (and write
   the loop so the next version is included without an edit). Nothing drives `wall/raid-food`.
5. **Spanner's hen, and an ask offered again.** The page's order (section 15, lines 938 to 940, and the table at
   808): "Have you ever seen a hen?" is a question he asks, offered once he has asked whether she likes it here;
   her answer is the ask, and after it "Offer to show her a hen." is offered. Today the question stays in the list
   after her line has been said and then gets no reply. And when he leaves an ask open and comes back, or loads a
   save, the answers return without the question's words: show the ask's words again whenever its answers are
   offered, without a second copy in `asks.said` (the reader rejects a repeated id, rightly).

Also extend the look scenario for item 1: the Spanner step stands on her post and chooses "Talk to Spanner." first.
The browser cannot run in the lane; Claude runs it. One line was added that the page does not have, Magpie's "The
lamps are going up. You should go.", for the page's direction that she warns him: it is accepted as written.
