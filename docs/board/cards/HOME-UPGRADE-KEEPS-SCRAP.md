# HOME-UPGRADE-KEEPS-SCRAP

The short board entry controls current state, ownership, dependencies and locks.

Found by the lane that built `RADIO-WANTS-SAVE-MENDS` on 12 December 2026, while checking that its own change was safe
for saves people already have. It is not that card's fault and was not caused by it.

`home-rule.js:upgradeHome` sets a pre-v6 home's `scrap` to zero when Home Ground is later switched on. A player who
traded while Home Ground was off has scrap in that record, and switching Home Ground on throws it away. That is a
player's own earnings, silently gone, in the one direction nothing in this game may ever go.

Mend the migration so an existing scrap count survives the upgrade, and treat a missing count as zero rather than
treating every count as missing. Say in the change note what an old save holds before and after, with the numbers from a
real example.

Never read, write or reset a real player's save while building or checking this: memory-only storage, as always.

Save code: one independent review at the merge. Checks: the home and save suites, `test-radio-trade`, every older suite
that names the home record, the four guards, the build. A check that a pre-v6 record with scrap keeps it through the
upgrade.
