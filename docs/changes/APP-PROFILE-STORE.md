# APP-PROFILE-STORE

Moved registry reads, retry ownership checks and durable writes into `src/profile-store.js`. App keeps the session, reward decisions, settlement and presentation. Bowl keeps its existing save path.
Checked against `97c0dd498` with implementation tree `2ed276ec12`. The requested save group passed 33/33 suites. The changed lane passed 34/34 suites, including drive-through. The production build passed.
The six new memory-only tests cover three registry states, denied writes, concurrent edits, guarded gas retries, explicit null storage and fixture output. Existing assertions changed: zero.
Save Guardian compared all 27 historical App writes byte for byte and ten ownership/failure cases against the base. Storage budget, damaged fields and writer recovery passed. The code reviewer and Save Guardian approved the explicit-null fix.
Gas-run passed 9,288 checks and progression integration passed 146. Race replays matched all 34 cases, combat replays matched four encounters and world signatures matched 32 events.
Ordinary saves still persist the session player's wallet. Reward retries require the recorded active owner and reject a changed snapshot when carrying local edits.
For Claude at merge: browser scenarios `warlord-reward`, `arena-fuel-run`, `run-gas` and `wasteland-career`. The shared App change calls for a full night under rule 13.
**Removed** the registry validator, durable reader and repeated owner-check/write blocks from App. No save key, schema or migration changed.
