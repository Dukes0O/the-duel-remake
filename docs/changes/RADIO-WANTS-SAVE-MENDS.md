Status: building

- Built: absent old-home scrap starts at zero; old trade receipts fold by action without a cap. Save versions stay unchanged.
- Journal readers checked (`rg journal src`): `tradeOutingId` needs this night's outing/return numbers; `tradeObservation` needs this night's seen count. Both keep exact rows. Prices use `open.trade`, marks and thread endings, all preserved.
- `open-effects` and `parts/sites` need this night's choice receipts; `parts/buildings` and `parts/arcade` need current-night uses; arcade also reads its own paid-go receipts. Trade folding preserves these inputs.
- `parts/checkpoints` reads its own recovery ids. `radio-hill-voice-places` reads its own drum purchase. Neither uses the trade namespace.
- Thread readers (`thread-rule`, `director`, `signs`, `parts/threads`, `parts/dry-pump`, `market-day-rule`, and content `dace-goes-looking-rule`, `dog-came-back-places`, `finds-threads`, `long-haul-places`, `mall-road-toll-places`, `runaway-places`, `salt-mile-places`, `the-beacon-places`, `stranded-hauler-places`, `talk-threads`) need thread arrivals, starts, counts, order or endings. Trade folding does not change thread handling.
- `site-view` needs the last site burn. Save validation needs object rows; compaction needs summary counts/ranges. All remain. Recollection and replay use the separate ledger, which is untouched.
- Checks so far: `test-radio-trade` passes 1397 checks; the new retry test first used the previous night's receipt, corrected to the current night. No existing assertion changed.
- Removed: no feature or suite. Folded audit rows retain their entry counts and night ranges; the last banked night and newer rows stay exact.
- Player effect: prevents invalid scrap on old homes. No look or sound change. Independent save review is owed at merge; the Director arranges it.
