# RADIO-WANTS-SAVE-MENDS decisions

- Missing old-home scrap: use zero only when absent; keep the home version and all existing fields.
- Journal growth: STOPPED after the full reader audit. `content/finds-threads.js:findVisit` uses the absolute journal array index in saved entry marks and choice ids. `content/finds-thread.js` uses those marks to prevent replaying entry effects. Folding trade rows before a retained thread moves that index even when the thread row stays exact.
- Store eggs: pass the live Timber Road reservation into the sale rule, as packing already does. Refuse a sale that would spend those eggs; keep the cargo and wallet unchanged.
- Save then exit: exercise the real settlement functions with a refunded candidate and its returned baseline, then settle the live exit. Check fuel, parts, food and retry behaviour without storage access.

Reproduction (plain in-memory data): ten night-1 trade scrap rows, then a night-2 Dog thread arrival. The proposed bank fold changed `findVisit` from `waiting/10` to `waiting/1`. Existing entry marks would no longer match. The fold and its tests were removed; journal behaviour is unchanged by this card.

Options: cap rows (loses receipts); fold only rows after every find arrival (does not cure growth across future arrivals); introduce persistent stable visit ids and migrate existing receipts (needs its own save design and checks). Pick: stop item 2 under Kyle's explicit save-preservation instruction, and carry on with items 3 and 4. The Director needs a follow-up card for stable find visits before trade compaction. No player save was accessed.

Further follow-up found while checking compatibility: `home-rule.js:upgradeHome` initializes pre-v6 `scrap` to zero when Home Ground is later enabled. That existing upgrade path would discard finite scrap returned while Home Ground was off. Options: expand this card to change the home migration, or give that migration its own save review and checks. Pick: leave the migration unchanged and flag it for the Director's next card; item 1 fixes the requested off-switch save path.
