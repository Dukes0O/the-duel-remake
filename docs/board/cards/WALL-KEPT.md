# WALL-KEPT

The short board entry controls current state, ownership, dependencies and locks.

**For Codex's cloud:** the laptop Director claims this card on the board before the kickoff. Build on
`codex/wall-kept` from `origin/integration/wasteland` at the kickoff's starting commit or newer, never edit
`docs/board/board.yaml` on the branch, and open one pull request into `integration/wasteland`
(`docs/CODEX_PLAYBOOK.md` section 15). Round 1 only: a fix round is built in a laptop lane.

Codex's card (Sol: rules and saves). Slice 2, card 6 of "Under the wall" (`docs/story/under-the-wall.md`; the cut is
in `docs/board/cards/STORY-TUNNEL-RAID.md`). Slice 1 is merged: Ratchet's ground, people, noticing and trade
(`src/world/open/wall-town-ground.js`, `wall-town-people-rule.js`, `wall-town-notice-rule.js`,
`wall-town-trade-rule.js`, `wall-town-trade-record.js`, the optional `open.wallTown` record at version 2). This card
makes the Works and the Stores places he can dress for, work in, take from and spoil. Behind `under-the-wall` (`dev`),
with `home-ground`. It adds to what is saved, so it keeps the lane tier and one independent review, which Claude
arranges at the merge.

Claude cut this card on 2 December 2026, ahead of Claude's own hand play of slice 1, as Kyle cut Home Ground's steps 3
and 4 ahead of the try. Nothing here is switched on by it. Slice 3 still waits for Kyle's and Gratian's try of slice 1.

## What it builds

The page's section 12 (the rows of the buildings table for the Works, the Stores and the Ledge), section 13 ("How he
is dressed", "Where he is") and section 14 ("Things to take", "Things to spoil, without a charge", "Things nobody told
him about") are the specification. Read them first. Where this card and the page differ, the page wins and the
difference goes in the questions file.

1. **The apron and the armband.** Every way of coming by a dress that the page's table names and slice 1 has not
   built: the apron from a hook in the buggy line, the jacket from a washing line in the Rows, the armband from Magpie
   for twenty scrap once the Market is Friendly (the shop row exists; make the worn armband count). Dunk's chair, and
   Tappet's and Gasket's aprons, belong to WALL-ASKS: leave a named hook for each. He changes dress only out of
   sight: behind a door or in the wash-house. Name in the change note which of these slice 1 already had.
2. **Where he is.** `townPlace` and `townBelongs` already know Open, Lived-in and Kept. Prove every cell of the
   page's table for the Works and the Stores at each part of the day: an apron in the Works by day and in the Market
   carrying; an apron in the Works at night gives him away; an armband at the Stores' gate and yard from further off
   than five metres; nobody in a Kept place in the dark.
3. **Carrying.** A crate is carried in his arms, one at a time, at a walk. With super spinach he carries two. A crate
   is ordinary on a trader in the Market and on anybody in an apron, and makes people look twice everywhere else (the
   `carrying` question is in `townQuestions`; feed it from the real crate). Running with a crate is not possible. If
   the open land has a friend on foot beside him today, the friend carries one; if it has none, leave the hook and say
   so.
4. **The ways in.** Each Kept building opens by the ways the page's table names: the armoury's roof vent and its two
   loose bars (eight seconds, by hand), its padlock with the spare key from Sump's wall; the Show Night box's doors
   and its roof hatch; the loot store's sheet held by four nails (twelve seconds, with the apron's tool) and the
   drain's side passage with its ladder; the counting house's door and window; the House of Doors by the stair, the
   rope from the bar's loft, the three doors that open and the slide down to the street. The two times are Claude's
   first numbers, to be judged in hand play. A Kept door, hatch or sheet left open and found by a guard on a round is
   the rule event `kept-open`, which the notice rule already turns into three lamps. Closing it behind him costs two
   seconds and leaves nothing to find.
5. **Things to take, counted and uncounted.**
   - The fireworks: forty crates in ten stacks of four. Spanner counts stacks each morning. Two crates in one visit,
     from the back of two different stacks, are never missed. A third crate in a visit, or two from one stack, is a
     counted thing missing at the next morning's count.
   - The rockets: eight crates, every one counted. One missing is found at the next morning's count.
   - The scrap box in the counting house: sixty scrap. Sump counts it at noon. It joins the scrap he packed.
   - Sump's account book: he may read it where it lies, or take it. Taken, it is missed at noon. Read or taken, it is
     a thing found (item 7).
   - The loot store: his own tin panels and one crate from each camp the Rats have raided, each with that camp's
     mark. Marigold's cart and glass are drawn and named and cannot be carried: they need the truck (slice 3).
   - The Whistler on Sump's roof: ninety kilograms. He lifts it only on super spinach or with a friend, and it goes
     down by the rope.
   - Washing from a line in the Rows: a jacket. Seen, it is the Rows' "washing is taken and somebody saw".
   - A counted thing found missing sends the rule event `counted-missing` (it is in the notice rule: Sump's own think
     a step worse, and a second lamp). The count happens whether he is in the town or away: one that fell due while
     he was away is settled when he next arrives, before he sees the bell post.
6. **How a taken thing leaves, before the tunnel exists.** By the drain's south end at any hour, bent double, one
   crate at a time. By the gate by day, on a trader with a tag, while one lamp is lit; with two lamps lit Chain looks
   in every cart, and a crate from a Kept place found there makes Chain sure. What has left is counted in the town
   record by kind. Scrap goes home with the basket (`returnTownBasket`). What the fireworks, rockets, crates and the
   Whistler do at his ground is WALL-SPOILS: keep the counts and build no use for them here.
7. **Things to spoil by hand,** each held for its time, out of sight or seen: a buggy's lead (ten seconds a buggy);
   a buggy's pin (three seconds, only once Tappet has shown him: leave the hook for WALL-ASKS); a bike's tyres (five
   seconds); the fuel tank's tap left open (no fuel by morning, and fuel costs double until it is made good, through
   the trade rule's `want`); the Hook's chain pin; the bell's wrench taken away. Each is saved. A spoiled buggy seen
   is the Works' "a buggy is spoiled and somebody saw", and the person who saw remembers him as the one who did it.
   What spoiled buggies, the fuel and the pin change in a chase, in havoc and at the bell is built by WALL-CHASE,
   WALL-HAVOC and WALL-BELL-PEN: keep the facts in the record and name the hook for each. Where slice 1 already sends
   somebody to the bell post, the missing wrench adds ten seconds there.
8. **Things nobody told him about** (the page's table), each found once by going there, each saved, each with one
   plain line on the screen: the ringed map in Sump's shack (Sump's Gate and the Pocket go on his map); the account
   book (if Mr Pell has a desk at his ground, Pell reads it: a date, a camp and a sum on every line, his own fence
   among the camps; without Pell he sees columns he cannot follow); the chalk drawing in the Rattlings' den; the
   blocked arch in the bar's cellar; the hatch in the box's roof; the three doors and the slide; the ladder in the
   drain. The drawing on the bell post belongs to WALL-BELL-PEN.

## Saves

Add to the optional `open.wallTown` record only what must outlast a visit: the dresses he owns, what he has taken by
kind and what has left, the stacks and crates as counted, what is spoiled, what is found, the keys he holds, and a
count that has fallen due. Bump the town record to version 3 with a migration from version 2 (version 1 reaches it
through the existing step), never touching the enclosing open record or anything already saved. An old save keeps its
bytes until he visits. The verified backup recognises version 2 as it recognises version 1 today.

## Settled before code (Claude, 2 December 2026)

- Nothing in this card rings the bell, searches the town or puts him in the pen. A person who becomes sure does what
  slice 1 does today. WALL-BELL-PEN builds the rest.
- No new shared numbers. A price, a lamp, a word or a memory moves only through the notice rule's `townAction` and
  the trade rule, by the named events those files already list.
- Every new line on the screen is a short, complete sentence that says what happened and what he can do next
  (`docs/board/decisions.md`, "Story prose and people"). No line gives away a way in that he has not found.
- **Sound:** name a cue for each new event (a crate lifted and set down, the bars, the nails, a padlock, the tap, a
  tyre let down, a lead pulled, a find). Reuse the open land's cues where they fit, list any new one, and register a
  new one as the open land's cards did (`tools/test-p4-audio.mjs` checks the list).
- The renderer never writes state. A pure rule file imports no DOM, no Three.js and nothing from `src/app.js`. Put
  the new rules in `src/world/open/wall-town-kept-rule.js` and the record's new part beside the trade record. Edit a
  shared open-land file only at the hook it already offers, and name each such edit in the change note.

## Checks

Grow `tools/test-under-the-wall.mjs`, with the rules proved without driving:

- each dress in each place at each part of the day, with and without a crate;
- each way into each Kept building, its time, and `kept-open` only when a guard's round reaches an open way;
- each taking, counted or not: two fireworks crates from two stacks raise no lamp at the morning count; a third, or
  two from one stack, raises the second; one rocket crate raises it; the scrap box and the book at noon; a count that
  falls due while he is away is settled on arrival;
- each way out with a crate, and Chain at two lamps;
- each spoiling, its time, what is saved, and the Works' word falling only when somebody saw;
- each find once, and saved; the account book with and without Mr Pell's desk;
- a save fixture: version 2 migrates to version 3 and round-trips, an old save keeps its bytes, the verified backup;
- one scripted way through: an apron from the hook by day, a lead pulled unseen in the buggy line, and at dusk, while
  the guard at the Stores' gate is gone for a pie, in by the box's roof hatch, two crates from two stacks out by the
  drain, and no lamp at the next morning's count.

Then: every older suite that names the wall town, the open record, the ledger, the home raid rule or the town's
vehicles (`git grep -l` in `tools/` for `wall-town`, `wallTown`, `open-record`, `home-raid`, `ratchet`; run each
once and list every failure with its cause); the lane tier once
(`node tools/run-tests.mjs --tier lane --changed --jobs 4 --keep-going`); `npm run build`. A test's assertions change
only because this card changed what is true, and each is listed under "Changed assertions".

**For Claude to run** (list them in the pull request): the `look-wall-town-people` browser scenario, extended with
the apron on in the buggy line and a crate carried through the Market (prove each string it sends to the page parses
with `new Function`); the independent save review; Claude's hand play of slices 1 and 2 together.

## Claude answers

**2 December 2026, to the two questions on the branch.**

- **The scrap box: your proposed pick is approved.** A balance that changes because he played is play, not a change
  to the save. The instruction to stop covers only removing, renaming or retyping a field that is already saved, or
  wiping a value outside play. Keep the whole version 2 trade basket through the migration. Credit the sixty scrap to
  the basket's scrap once, when he takes the box; he may spend it in Ratchet, and what is left goes home through the
  existing return. Do not stop again for a value that play changes: write the pick and carry on.
- **The apron at dusk: your pick is approved.** The place table rules. An apron belongs in the Works by day only; at
  dusk and in the dark it gives him away there. In the Market and the bar an apron still belongs by day and at dusk.

**3 December 2026, on the three picks in `docs/board/questions/WALL-KEPT.md` (branch at `db253fbe1`): all three
accepted.**

1. **The loot store's padlock: a second spare key on Sump's wall.** The page's table puts "the spare keys" in the
   House of Doors, so a spare for the loot store belongs with the armoury's. Getting it means getting onto the Ledge
   first, which keeps the sheet and the drain the easier ways in, as the page means.
2. **The Hook pin, the fuel tap and the wrench: two seconds each.** Claude judges them in the hand drive with the
   other times.
3. **The camps in the loot store: the Glasshouse, Mall Road and his own home panels,** with Marigold's cart and glass
   waiting for the truck. Later story cards add camp marks to the same list.

**3 December 2026, on Tally's gift (`docs/board/questions/WALL-KEPT.md`, branch at the pull request's head):
accepted.** Tally is in Ratchet only if the player helped her at the checkpoint ("The stranded hauler"). She gives her
trader's tag when he meets her on foot in the Market and he stands Friendly or Sworn with her or with the traders, as
you picked. The jacket in a wrecked bike, at the existing home-raid loot position, is accepted too.
