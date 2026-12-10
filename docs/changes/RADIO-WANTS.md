Status: ready to merge

- Built seven solid price boards, bounded quarter-step prices, seeded dry spells/well stops/run-outs, raids, story causes, gluts and two-load stock.
- F reads then trades. Fixed-price errands and ten-second pump repairs use existing promises, scrap and goodwill; morning/dusk captions and cues teach only heard goods to the map.
- Save snapshots and outing exits return owned cargo once, using separate receipts for repeated outings. Ordinary crates reserve dark eggs; damaged eggs receive a truthful partial-price quote.
- Differences: minimal App/view/map hooks, Old Tam registration and radio sound aliases; bought food that cannot be stored is refunded. Mall Road supplies the Diner, Tin Town and Glasshouse. Generic parts preserve the authored brass-valve job.
- Save/pay/price review at merge: [exact files, functions and cases](../board/questions/RADIO-WANTS.md#merge-review-saves-and-pay). Design choices and long-suite classification follow-ups are in that file.
- Checked the code from `d2395fdf7` and the final fixes: trade suite 1,383 passed; all four guards passed (core 804, replays 306, combat replays, world composition 65). `npm run build` passed on its granted turn; Vite reports its large-chunk warning.
- Named older suites passed: `open-state`, `open-map`, `open-market-day`, `open-radio-hill-voice`, `open-somebody-elses-flag`, `sound-bank` (all `tools/test-*.mjs`).
- Lane tier, split below 20 minutes with four workers: 223 completed passes; `night-1-easy`, `radio-home`, `test-runner` deferred under the long-suite rule. Late-fix selection: 75 passed, four deferred (radio-home, test-runner, Night 2, radio-holdout-home); the latter two passed the first run.
- Environment: existing Python FFmpeg resolved audio failures; `test-full-check` passed 88 tests outside the sandbox after its disposable Git fixture hit pwsh EACCES. Stopped Windows tests can exit zero and are excluded from passes. An early build ran before its turn grant; the scheduled repeat passed.
- Existing assertions changed: none. No replay fingerprints or world signatures regenerated. Board and repository hygiene passed.
- Claude: browser regressions `open-map`, `open-market-day`, `open-radio-hill-voice`, `open-somebody-elses-flag`; five pictures (Dot/crate, large board, dry spell, sold out, big-map goods), an errand and pump by hand, and independent save/pay/price review. Chrome cannot run in this sandbox.
- Every player line and dynamic template: [complete wording](../story/radio-trade-lines.md). Durable saved facts: [radio story](../story/the-radio.md).
- Removed: none. Home Ground's order board and older story jobs remain.
