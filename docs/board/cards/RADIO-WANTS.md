# RADIO-WANTS

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the radio's trade lane, after RADIO-GOODS, in the same session.

Kyle, 8 December 2026: prices that differ by place and change with what has happened, and no paperwork and no menus
of numbers: a player sees what a place wants by going there or hearing it on the radio. The design is
`docs/story/the-radio.md`, sections 3.2 to 3.5. This card makes loads worth something. It spends and pays scrap and
adds a part to the save, so it is an ordinary card with the lane tier and one independent review.

## What is settled

- **Seven places** in a content table, each with who trades, the spot where that person trades, and where its four
  wants start: Dot's Diner, Tin Town (Odessa and Moss), the Glasshouse, Radio Hill (Bern), the Bus Ring (Gasket), the
  ships (Wick) and Old Tam on the Ridge. A site not found, or burned, or empty, does not trade.
- **Four levels of want** and the price of one load at each, as the design's table: eggs 36, 24, 12; water 24, 16, 8;
  fuel 40, 30, 20; parts 30, 20, 10; "won't take" pays nothing. The word turns the price: Friendly add a gift, Sworn
  add a gift and a favour every third load, Wary pay a quarter less, Cold will not trade.
- **Selling** is a talk: F at the person, one sentence with the price, and two answers, "It's yours." and "I'll keep
  it for now." The cue `open.trade.sold`.
- **Buying:** Moss sells a drum for 25 and buys back an unsold drum at the end of an outing for the same; Gasket sells
  a box of parts for 15. A box left unsold at the outing's end goes into Home Ground's store as 10 scrap.
- **What moves a want,** worked out from facts each time it is asked: a delivery drops that good one level there for
  two banked nights; each banked night a named draw moves one good at each place one level toward or away from where
  it starts; trouble at a place (written by RADIO-CALLS through a mark) raises everything there one level for two
  nights; and the storyline rows of the design's section 3.3, each a `when` condition on a mark or a site's stage.
  The radio's tables name marks and sites, never a storyline's file.
- **Hearing wants:** at Tin Town's set (F), Moss reads up to three places' wants, one sentence each. With the sisters
  on Radio Hill Friendly, Hetty reads the same at dusk on the car's radio, after the evening news cue. With two voices
  on the station, Parrot adds one line.
- **The big map** shows a small picture (an egg, a drop, a drum, a cog) beside a found place whose "badly" want the
  player has heard or seen, until that want changes or two banked nights pass.
- **Errands:** a person with a want at "badly" may ask for one load, face to face. "I'll bring it" writes a promise
  due in two banked nights; keeping it pays the "badly" price and the gift and is the goodwill rule's `kept`; breaking
  it costs a word, as every broken promise does. "Not today" costs nothing. One errand per person at a time.
- **Home Ground's order board is not changed.**
- **The save:** a new optional part of the open record, `world.open.trade = {delivered: {place: {good: night}},
  heard: {place: {good: night}}}`, written through one counting effect `trade` that is journalled like the others.
  A record without it reads as empty. Scrap moves through the `scrap` effect and `spendScrap`, as every price does.

## Files

New: `src/world/open/content/trade-places.js`, `src/world/open/content/talk-trade.js`. Changed:
`src/world/open/trade-rule.js`, `src/world/open/content/trade-goods.js`, `src/world/open/parts/trade.js`,
`src/world/open/open-record.js`, `src/world/open/open-effects.js`, `src/world/open/open-save.js` (if the journal
compaction needs to know the new effect), `src/world/open/map-marks.js`, `src/world/scablands-picture.js` (the
pictures beside a place's name), `src/world/open/open-cues.js`, `src/sound-bank.js` (aliases, holding `sound-bank`).

## Checks

- `tools/test-radio-trade.mjs`: the price at each want and word; a delivery drops the want for two banked nights and
  not three; the nightly draw is the same for the same seed and differs between two seeds; each storyline row moves
  the want it names and nothing when its mark is absent; buying and buying back a drum leaves the wallet as it was;
  a promise kept pays once and a promise broken costs one word; a Cold people will not trade.
- The older suites that name what changes: `tools/test-open-state.mjs` (an old record loads unchanged; the new part
  round-trips), `tools/test-open-map.mjs`, `tools/test-open-market-day.mjs`, `tools/test-open-radio-hill-voice.mjs`,
  `tools/test-open-somebody-elses-flag.mjs`, `tools/test-sound-bank.mjs`.
- The lane tier once (`node tools/run-tests.mjs --tier lane --changed --jobs 4`) and `npm run build`.
- One independent review of the save part and the prices.
- Pictures for Claude's look: Dot's chalkboard, the Glasshouse's empty cart, the pictures on the big map.

## How this lane works

- Branch `cloud/RADIO-WANTS` from `origin/integration/wasteland`, once the cards it needs have merged. Push that branch when
  a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's integration session
  merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-WANTS.md` for each round: what was built, what differs from the card, each check and its result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.
