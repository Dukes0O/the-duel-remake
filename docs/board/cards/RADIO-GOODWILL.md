# RADIO-GOODWILL

The short board entry controls current state, ownership, dependencies and locks.

**Session:** the radio's goodwill lane, after RADIO-CALLS.

Kyle, 8 December 2026: answering calls must pay off over time, and not only in objects. A good citizen gets priority
and discounts that grow with goodwill, and particular people do favours. The design is `docs/story/the-radio.md`,
section 7. This card makes good turns, the ladder of five steps, the falling prices of services, the friend's price
on a board, first in line, and the favours of
Dot, Hetty, Marigold and Gasket (Odessa's and the arcade's have cards of their own). It changes what things cost, so it
gets one independent review.

## What is settled

- **Good turns:** a call answered and won or held, an errand kept, a load sold where its board showed that good up, a
  stopped well mended, and a mend through the goodwill rule. Each writes a sentence on What people remember and a
  ledger mark `turn/<people>/<number>`, at most one for one people in one banked night, through the effects the land
  has. A good turn is never taken back. The radio's and trade's marks are read by fact, so this card names neither
  card's files for what they wrote before it.
- **The ladder:** Strangers (full price), Friendly (three quarters), Sworn (half, first in line), One of us (Sworn and
  three good turns: a third, and the first favour), Family (Sworn and six: nothing, and the big favour). These are the
  prices of what a people does: services and one-off prices. Worked out from the word and the marks each time it is
  asked, so nothing new is saved. A word that falls below Sworn pauses the top two steps; a favour given stays.
- **Prices:** the forge and the wash (`service-rule.js`), a tow and a go at the arcade follow the ladder down to
  nothing at Family. Strangers, Friendly and Sworn keep today's rates exactly. On a people's board (RADIO-WANTS), what
  it sells him is one step cheaper at Friendly and Sworn and two steps at One of us and Family, with the words
  "Friend's price", inside the board's bound of two steps, so a good is never free; and at Friendly and above a load
  it buys from him brings a gift (a pie from Dot, a bag of beans from Marigold, a rumour from Hetty). Goods never go
  free because a free drum could be sold elsewhere for scrap without end.
- **First in line:** at Sworn, when a people's good is down to the last load of the banked night, it keeps that load
  for him and says "That's spoken for" to anybody below Sworn; Tin Town's gate opens as his car drives up; the mission
  board keeps its newest job back a banked night for him, with Auntie Solder's line. At One of us, Moss keeps a drum
  back whenever fuel is short.
- **Favours in this card** (the design's table 7.4): Dot's pie on the seat and her van on raid nights, Hetty's dusk
  reading and her spare set, Marigold's seeds and her growers' greenhouse at Home Ground, Gasket's box of parts and his
  tinkers at hold-outs within 3 km. A favour given writes a ledger mark, `goodwill/<person>/<favour>`, which other cards
  read by fact in either order: RADIO-HOME-KEEPERS reads `goodwill/dot/van` (each keeper gets up once), and
  RADIO-OUTPOST-MAST reads `goodwill/hetty/spare-set` (outposts and masts reach half as far again).
- **Heard in plain words:** a sentence from the person when a step is reached, a hint the step before a favour, and
  one line for each person on What people remember. No number anywhere.
- **The over-the-top moment:** the first time a people reaches Family, its people come out and line the road, and the
  car drives through a cheer with hats thrown in the air.
- **Behind** `scablands-radio` and `story-choices`.

## Files

New: `src/world/open/goodwill-ladder.js` (steps from the word and the good turns),
`src/world/open/content/goodwill-favours.js` (the favours table and its lines), `tools/test-radio-goodwill.mjs`.
Changed: `src/world/open/goodwill-rule.js` (a good turn with each deed that earns one),
`src/world/open/service-rule.js` (the two new steps), `src/world/open/trade-rule.js` (prices of what a people sells),
`src/world/open/parts/mission-board.js` (the job kept back), the part that opens Tin Town's gate (named in the change
note once found), `src/story/ledger-ui.js` (the lines on What people remember), `src/world/open/open-cues.js`,
`src/world/open/holdout-rule.js` (Gasket's tinkers), `src/world/open/parts/home.js` (Marigold's greenhouse),
`src/sound-bank.js` (aliases, holding `sound-bank`).

## Checks

- `tools/test-radio-goodwill.mjs` (new): each deed writes one good turn, and a second the same banked night writes
  none; the steps follow the word and the count; a word below Sworn pauses the top steps and a favour stays given;
  service prices at Strangers, Friendly and Sworn are exactly today's; One of us pays a third and Family nothing; a
  friend's price on a board is one or two steps and never below half; no loop of buying and selling gains scrap
  without end in a banked night; first in line keeps the last load back; each favour happens once its step is reached
  and never before; the same seed gives the same ladder.
- The older suites that name what changes: `tools/test-open-doors.mjs` and `tools/test-open-sites.mjs` (services and
  their prices), `tools/test-mission-board.mjs`, `tools/test-open-state.mjs`, `tools/test-radio-calls.mjs`,
  `tools/test-radio-trade.mjs`, `tools/test-sound-bank.mjs`.
- The lane tier once and `npm run build`. One independent review of the prices.
- Pictures for Claude's look: What people remember with a people at each step, and the cheer at Family.

## How this lane works

- Branch `cloud/RADIO-GOODWILL` from `origin/integration/wasteland`, once the cards it needs have merged. Push that
  branch when a round is ready; never push `integration/wasteland` or `master`, and never merge. The laptop's
  integration session merges after its checks.
- First commit: this card, with anything still open settled in writing under "Design". Code comes after.
- Write `docs/changes/RADIO-GOODWILL.md` for each round: what was built, what differs from the card, each check and
  its result.
- Read `AGENTS.md`, `docs/HOW_WE_WORK.md` and `docs/story/the-radio.md` first. Never read or write a real player's
  save (checks use memory-only storage), never add network requests, accounts, keys or libraries, never weaken a
  test, never make a world signature again without a reviewed picture.
