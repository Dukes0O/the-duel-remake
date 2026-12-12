# RADIO-WANTS

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the radio's trade lane, after RADIO-GOODS, in the same session.

Kyle, 8 December 2026 (evening): "a price list matters instead of the price being in a sentence... things normally
have set prices, and they can have variable prices depending on conditions... A dry week, or ... if someone's well
stops working... supply and demand." The design is `docs/story/the-radio.md`, sections 3.2 to 3.5. This card makes
loads worth something: a price list at each place, prices that move with what happens, and a price spoken aloud only
for a one-off job. It spends and pays scrap and adds a part to the save, so it is an ordinary card with the lane tier
and one independent review. The card keeps its first name, RADIO-WANTS, because other cards cite it.

## What is settled

- **Set prices,** one per good, in one content file: a crate of eggs 24, four cans of water 16, a drum of fuel 25, a
  box of parts 20.
- **Steps:** every price is its set price moved by whole steps of a quarter of it, at most two up and two down, so
  from half to half again (eggs 12, 18, 24, 30, 36), rounded to the nearest whole scrap. The bound holds after every
  cause is added, the friend's price and the Wary price included.
- **Seven boards** in a content table (`src/world/open/content/trade-places.js`), each with its keeper, where the
  board hangs, the goods it buys and the one good it sells, and each good's starting step with its standing reason, as
  the design's table in 3.2: Dot's Diner (Dot's chalkboard), Tin Town (Moss's board on Bess's shed), the Glasshouse,
  Radio Hill (Bern), the Bus Ring (Gasket), the ships (Wick) and Old Tam on the Ridge. No good is on both halves of
  one board. A site not found, burned or empty keeps no board for the player.
- **What moves a price,** worked out from facts each time it is asked, never saved, each with its few words for the
  board: a dry spell (a named draw about one banked night in six, water one step up everywhere for three banked
  nights); a well that stops (a named draw about one banked night in eight at a place with a well or pump, water two
  steps and eggs one step up there until mended or five banked nights); a raid (a `radio/` mark that a call there was
  lost or not answered, written by RADIO-CALLS and read by fact: parts and what was taken one step up for three banked
  nights); a glut (each load the player delivers, that good one step down there, two at most, for two banked nights);
  run out (a named draw each banked night at one place, of one good it buys, one step up for two banked nights); and
  the storyline rows of the design's 3.3, each a `when` condition on a mark or a site's stage. On the first morning of
  a game the run-out falls on eggs at Dot's Diner. When several causes apply, the board shows the newest's words.
- **The board, drawn:** the place's name, WE BUY and WE SELL, and a row for each good: its picture (an egg, a drop, a
  drum, a cog), its name, its price, one arrow for each step it has moved (orange up, blue down) and, only when it has
  moved, its few words. The row for the load in the player's car glows. Readable in the land from a few metres, and
  shown large with F.
- **The deal:** a second F at the board makes the one deal the car allows. With a load the place buys, it is sold at
  the board's price; with an empty car, one load of the place's good is bought. Walking away leaves all as it was. The
  person says the deal in one line with the price, and `open.trade.sold` plays. A load the place has no use for gets a
  kind line and no deal.
- **Stock:** a place sells at most two loads of its good in a banked night, then its row reads "Sold out till
  tomorrow". It buys any number, each bringing its own price down by the glut rule.
- **The word:** Cold, the board is turned to the wall; Wary, one step less for what the place buys ("Wary price").
  Friendly and above are RADIO-GOODWILL's; until it merges, Friendly and Sworn add only the gift with a load sold to
  them.
- **One-off jobs, the only spoken prices.** An errand: a person whose board shows a good two steps up may ask for one
  load, face to face, at a price fixed when asked, half again the set price; "I'll bring it" writes a promise due in
  two banked nights; keeping it pays the spoken price and a favour owed and is the goodwill rule's `kept`; breaking it
  costs a word, as every broken promise does; "Not today" costs nothing; one errand per person at a time. A stopped
  well: its person asks for a box of parts at a spoken price; the box and ten seconds of the wrench on the pump mend
  it, and its prices come back down at once.
- **Buying back:** Moss buys back an unsold drum at the end of an outing for what the player paid; a box of parts left
  unsold goes into Home Ground's store as 10 scrap.
- **Hearing prices:** in the first minute of each day Moss reads the morning prices on Tin Town's set, up to three
  rows that have moved up, one sentence each, heard in the car within 4 km of Tin Town. With the sisters on Radio Hill
  Friendly, Hetty reads the same at dusk to the whole land, after the evening news cue; with two voices on the
  station, Parrot adds one line.
- **The big map** shows a small picture beside a found place for each good it buys above its set price, as the player
  last saw or heard its board, until he learns it has come down or two banked nights pass.
- **Home Ground's order board is not changed.**
- **The save:** a new optional part of the open record, `world.open.trade = {delivered: {place: {good: [night]}},
  bought: {place: {night, count}}, mended: {place: night}, seen: {place: night}}`, written through one counting effect
  `trade` that is journalled like the others. A record without it reads as empty. Scrap moves through the `scrap`
  effect and `spendScrap`, as every price does. No price is saved.

## Design

- Banked nights use the ledger night. Named draws are keyed by seed, event and starting night; expiry is exclusive.
  A stopped well is suppressed by a mend on or after its draw. Ties in newest causes use table order.
- Keep no prices. `seen` stamps a night; an observation mark records the goods then dear, so the map never learns
  remotely. Errand promise ids encode place, good, asking night and fixed maximum price in the existing ledger.
- A mend pays 30 scrap, consumes a box, takes ten seconds held beside the board's pump and gives one favour.
  A partial egg crate pays its surviving share and cannot fulfil a whole-crate promise. A sale consumes its eggs or
  water from Home Ground only when sourced there. Bought eggs and water never debit Home Ground.
- Two loads of seller stock and two glut steps end profitable same-night loops. Refund only the drum's actual
  purchase cost; parts return as 10 scrap. Outing settlement runs once on leave.
- Add the small wiring hooks needed in open-view, the job's trade view and the map drawing; keep all trade rules
  in the named trade files. Sound aliases go in radio/sounds/wants.js, following the later sound decision in the story.
- Keep scablands-radio's existing off switch. Browser pictures and the independent save/price review belong to
  Claude at merge under the laptop brief.

## Files

New: `src/world/open/content/trade-places.js`, `src/world/open/content/talk-trade.js`,
`src/world/open/looks/trade-board-look.js` (the board in the land and large). Changed:
`src/world/open/trade-rule.js`, `src/world/open/content/trade-goods.js`, `src/world/open/parts/trade.js`,
`src/world/open/open-record.js`, `src/world/open/open-effects.js`, `src/world/open/open-save.js` (if the journal
compaction needs to know the new effect), `src/world/open/map-marks.js`, `src/world/scablands-picture.js` (the
pictures beside a place's name), `src/world/open/open-cues.js`, `src/sound-bank.js` (aliases, holding `sound-bank`).

## Checks

- `tools/test-radio-trade.mjs`: every price at every step and its rounding; no cause, nor any mix of causes, takes a
  price past two steps; each condition moves only the prices it names, for exactly its banked nights; a glut of three
  loads moves a price two steps and not three; the draws are the same for the same seed and differ between two seeds;
  the first morning's run-out is eggs at Dot's; each storyline row moves its price and nothing when its mark is
  absent; no good is on both halves of a board; the third load bought in a banked night is refused; buying and
  buying back a drum leaves the wallet as it was; a loop of buying at one place and selling at another earns less
  each time and stops paying within a banked night; an errand's price is fixed when asked; a mended well's prices fall
  at once; a promise kept pays once and a promise broken costs one word; a Cold people will not trade.
- The older suites that name what changes: `tools/test-open-state.mjs` (an old record loads unchanged; the new part
  round-trips), `tools/test-open-map.mjs`, `tools/test-open-market-day.mjs`, `tools/test-open-radio-hill-voice.mjs`,
  `tools/test-open-somebody-elses-flag.mjs`, `tools/test-sound-bank.mjs`.
- The lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
- One independent review of the save part and the prices.
- Pictures for Claude's look: Dot's board on the first morning with a crate in the car, the board shown large, a
  board in a dry spell, a sold-out row, and the pictures on the big map.

## How this lane works

- Branch `cloud/RADIO-WANTS` from `origin/integration/wasteland`, once the cards it needs have merged. Push that
  branch when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's
  integration session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-WANTS.md` for each round: what was built, what differs from the card, each check and its
  result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.

## Claude answers (the Director, 10 December 2026, to Codex's choices file)

All picks stand: observations in ledger marks, promise ids that carry the errand, the 30-scrap mend and the narrow view
hooks; the refund hook at App's open settlement; Old Tam registered by name with his board beside his hut; dark eggs
kept for special orders; board and pump shapes made solid; cargo rules and refunds as written; the short F tap trades
and a held F asks about an errand; the Mall Road read as the Diner, Tin Town and the Glasshouse depending on its supplies;
the Dry Pump's brass valve left to its story; outing numbers taken from the journal. The independent review of saves,
pay and prices passed (`c/review-radio-wants`). The long suites Codex stopped go to the full check of 11 December, and
their classification is LANE-TIER-LONG-SUITES.
