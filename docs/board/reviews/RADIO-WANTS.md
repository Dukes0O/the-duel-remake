# Review: RADIO-WANTS (saves, pay and prices)

Reviewed 10 December 2026 by Claude (tools-and-saves line), commit `f33676695`, independent read plus `node tools/test-radio-trade.mjs` (1383 checks, passes).

**Verdict: SAFE TO MERGE.** No fault blocks it. Four small items go on the board as cards.

## Checked and fine

- **Owned cargo comes back once.** Exit: `parts/trade.js` refunds the outing's loads once under `returnId`, checks the mark, then clears the loads and sets `returned`; `withReturnedTradeScrap` (`open-save.js`) skips the refund when `returned` is set or the mark exists, so a refused save that is retried does not double it. Save point: the refund goes into the saved copy only (`app.js`), and the new `atStart` is that copy, so the exit sum takes it back out; traced save then sell, save then exit with the load, and two saves, each ends matching the live game. Crash after a save point reloads the saved copy with the refund and no loads; "restart from last save" starts a fresh job, nothing refunded twice. Store eggs and tank water leave only when sold.
- **Receipts.** One deal per tap, choice ids carry outing, tick and counter; an errand pays its spoken price once then settles; a mend stamps `mended`; buying is limited to two per place per night (`trade-rule.js`, enforced in `open-record.js`). `tradeOutingId` also reads return marks, so an outing after a reload gets a new number.
- **Prices.** `priceAtStep` stays within plus or minus 2 steps: half to one and a half times the set price (eggs 12 to 36, water 8 to 24, fuel 13 to 38, parts 10 to 30); never negative, NaN or above the cap. A damaged crate pays zero only when every egg is cracked. No place buys what it sells. All movement is `namedThrow` from the world seed and night; no `Math.random` or clock in the pay path.
- **Old saves.** The `trade` field is optional and every read uses `world.open.trade?.`; the record version is unchanged; nothing wipes records, credits or cars.
- **Outside the trade path.** Only `app.js` (the two save-point wraps) touches pay; the rest only displays.

## Follow-up cards (do not hold the merge)

1. **Old home record, NaN scrap.** `tradeReturnEffects` (`trade-rule.js`) does `record.scrap += parts`. A home record older than version 6 has no `scrap`, and `upgradeHome` runs only when the Home Ground part is on (`home-rule.js`). With Home Ground off and the radio on, such a home would save `scrap: NaN`. Unlikely in Kyle's or Gratian's saves. Mend: treat a missing `scrap` as 0 there.
2. **Journal growth.** Trade choice ids carry a per-tap tick (`parts/trade.js`), so `summaryGroup` (`open-save.js`) never folds trade rows at the bank; the saved file grows about two rows per deal for as long as the game is played.
3. **Timber Road eggs.** A store-egg sale checks `eggs - darkEggs` but not the eggs the Timber Road holds back; the count cannot go negative, at worst a later timber trade reports the store empty.
4. **Missing test.** `test-radio-trade.mjs` does not cover save point then exit through `settleOpenSavePoint` and `settleOpenWorld`.

Design note, not a fault: when causes add up past plus 2 (base +1, dry +1, well +2), a glut's minus 2 cannot lower the price, so a place can pay the top price all night.
