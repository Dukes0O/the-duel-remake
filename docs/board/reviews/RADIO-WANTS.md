# Review: RADIO-WANTS (saves, pay and prices)

**Verdict: pass.** No fault found in the save part, the pay or the prices. Four notes, none blocks the merge.

Reviewed: `origin/codex/RADIO-WANTS` at f33676695, by reading `docs/changes/RADIO-WANTS.md`, the merge-review table in
`docs/board/questions/RADIO-WANTS.md`, and the code it names: `trade-rule.js`, `parts/trade.js`, `open-record.js`,
`open-effects.js`, `open-save.js`, the two `app.js` hooks, `content/trade-places.js`, `content/trade-goods.js`. Ran
`tools/test-radio-trade.mjs` and `tools/test-open-state.mjs` (both passed). No browser. Scope: saves, pay, prices.

## Checked

- **Prices.** `priceAtStep` clamps the step to -2..2 and rounds the quarter step of the set price; `tradeBoard` clamps the
  sum of every cause again (the friend's and the Wary step included), so no mix of causes passes two steps. No price is
  saved. A dry spell, a stopped well, a run-out, a raid and a glut each read only the good and place they name, for
  exclusive night windows; repeated dry draws renew one step, not several.
- **No same-night loop.** A place sells at most two loads a banked night (`bought` count, refused at three), and each
  delivery pushes the good's price down at that place (two steps at most, two nights). The test's loop earns less each
  round and stops. Largest remaining gain is one buy-here, sell-there run per seller per night (about 10 to 12 scrap a load,
  two loads a place). That is trade, not minting.
- **Bought loads.** Scrap goes out and in through the `scrap` effect and the open world's own count. A drum bought and
  left is refunded its actual cost once; bought eggs and water go back to Home Ground (water only up to the tank's room,
  the rest of its price refunded in proportion; eggs have no store cap in `readableHome`, so nothing becomes unreadable);
  a bought load never debits Home Ground; only store and tank loads do, and only when sold. A crate of eggs short of twelve pays its share and cannot keep a
  whole-crate promise.
- **Errands.** The price is part of the promise id, fixed when asked; settling again pays nothing; an overdue promise costs
  one word once; one errand per person at a time.
- **Mend.** Consumes a box, ten seconds on the pump, pays 30 and one favour once per stoppage: `mended` stamps the night, and a
  stoppage only counts while `mended` is earlier than its draw night. The story's own Dry Pump well cannot be mended with a box.
- **Save part.** `open.trade` is optional, no version change; an old record loads unchanged and stays without it; a
  malformed one is refused as a whole by `readable` (so is any other bad part); the record round-trips. Effects go
  through the existing `applyEffects`, and `trade` is journalled.
- **Returns on leave and save.** A leave writes one receipt (`trade/return/<night>/<n>`) guarded by the ledger mark and the
  part's `returned` flag; replaying the leave cannot pay twice (the test replays it). A save-point or quit snapshot is built
  with `withReturnedTradeScrap` on a candidate only, so a failed or retried write leaves the live world as it was and a later
  leave still returns once. Repeated outings on one night take new numbers from the journal and the marks.
  Uncollected wreck boxes are not returned; a box picked up returns as 10 scrap, as the card says.

## Notes (not faults)

1. **Journal rows will not fold.** `compactOpenJournal` now lists `trade` as an audit row, but the choice ids carry the night
   and a millisecond tick, so each older deal or look becomes its own one-row summary instead of joining others. The journal
   grows by a row or so for each deal; harmless for a long while, and the 512 limit is only a target. A later card could drop
   the tick from the id.
2. **Marks grow with the days.** Each place gets a `trade/seen/...` mark for each banked night it is looked at, plus
   `trade/prices/...` marks. Over years of play that is some thousands of short strings in the ledger. Worth a look when the
   ledger's size is next measured.
3. **Parts are worth 10 coming home, 15 to 20 to buy.** A wreck box brought home pays 10 scrap into Home Ground, and a box
   bought and not used returns 10 for 15 paid. Both follow the card; the second is a small loss by design.
4. The card's wording "Moss buys back an unsold drum" is carried out as a refund at the leave, not as a visit to Moss; the
   note says so (the refund hook at the open settlement). No effect on pay.

Not covered: the browser regressions and the pictures, which the note gives to the browser turn; the four guards, which the
note reports passed on its code.
