# RADIO-WANTS choices

10 December 2026: the card leaves map snapshots, fixed errand storage, mend pay and wiring open.
Options: save prices or store observations; add an errand record or use ledger promises; ask for wider hooks or wire
the existing view seams. Pick: observations in ledger marks, encoded promise ids, a 30-scrap mend and the minimal
view hooks. The card's Design records expiry, damaged eggs, Home Ground consumption and refunds. No new system.

Outing refunds: the part sees hearth exits, but App alone settles a quit. Options: refund only hearth exits, or add
one pure refund hook at App's existing open settlement. Pick: the hook, so quit and save retries return exactly the
actual remaining loads. Map icons also need the existing map painter. Old Tam has no registered person; use his
existing people, traders, for goodwill. Inspection found his existing cast and hut; register Old Tam's name for
his own promises and dialogue, and place his board beside that hut. This replaces using the group as his speaker.

Eggs from Home Ground: ordinary crates could consume the dark brown eggs reserved for special orders. Options:
mix them into ordinary crates, or reserve them. Pick: reserve dark eggs; packing and selling use common eggs only.

The required origin refresh found Kyle's 10 December solid-object rule (5daac16eb). Pick: add physical board and
pump shapes through the existing solids request. The lane does not merge the four newer documentation commits;
Claude joins current integration at merge, as the laptop brief requires.

Cargo ownership and bought food: uncollected wreck boxes stay at the wreck; picked-up or bought cargo belongs to
the player. Bought eggs return to Home Ground's store and bought water to its tanks. If there is no Home Ground,
or its tanks are full, refund the actual cost of what cannot be stored. This preserves loads on leaving without
paying for boxes the player never collected. A picked-up box set down again still returns to the store.

On-foot use: the second short F must still trade the parked car's load. Pick: keep that tap for trading both on
foot and in the car; while reading on foot, hold F briefly to ask about an errand. A stopped pump with parts uses
the existing ten-second wrench hold instead. The prompt names the extra hold, so no hidden key is needed.

Mall Road: none of the seven current boards stands physically on that road. Options: leave this story condition
with no effect, add an eighth place, or name the boards supplied from that road. Pick: the Diner, Tin Town and the
Glasshouse depend on its supplies; put that link in their content rows. A newer opening suspends the dusk rise for
the storyline's existing seven nights. This is an explicit interpretation of "places on the Mall Road" for review.

The Dry Pump's brass valve is an authored story job. Pick: its open need raises prices until that story supplies
the valve. A generic box repairs only a drawn weather stoppage; it cannot bypass that story or claim to have fixed
its valve. This keeps the older job intact while allowing repeatable weather repairs after it.

Repeated outings on one banked night reset the cargo serial and clock. Pick: derive the next outing number from
the existing trade journal and refund marks, then number that outing's choices. A refund receipt belongs to the
outing, not its load serial. No new saved field is needed, and packing alone still writes nothing.

The lane runner selected `test-night-1-easy.mjs` in its broad form. HOW_WE_WORK section 3 and CODEX_PLAYBOOK section 7
reserve this long drive for the night unless the card names it; RADIO-WANTS does not. Stop only that lane process
before the 20-minute job ceiling, retain the other passes and leave the drive to the night. Do not weaken its
assertions or change runner policy in this card. Director follow-up: correct this long-suite classification.

The same lane pick also included `test-radio-home.mjs`, a broad keeper drive not named by this card. It stayed on
alone past the long-suite threshold. Stop it before the chunk reaches 20 minutes and leave it to the night under
the same section 3 rule. The other 45 checks in that chunk passed. Add it to the classification follow-up.

`test-test-runner.mjs` also remained CPU-active alone for over eight minutes without its completion line. It is not
named by this card. Stop that lane process and leave it to the night under the same long-suite rule. Windows
termination returned zero, so the outer runner printed PASS; that is not a completed test and is counted as deferred.
The other fourteen suites in its batch passed. Include this suite in the Director's classification follow-up.

The first lane run also measured Night 2 at 391 seconds and `radio-holdout-home` at 398 seconds. Both completed
then. The late-fix selector picked them again. Pick: stop only this lane's active Night 2 rerun and defer both
latest-code reruns to the night, under the same long-suite rule. Keep their earlier passes distinct from this
deferral. The mandatory replay guard still runs despite its duration. Add both broad drives to the classification
follow-up; no game assertion or runner policy changes here.

## Merge review: saves and pay

| File | Functions or data changed |
| --- | --- |
| `src/world/open/open-record.js` | `emptyTrade`, `readableTrade`, `tradeRecordAfter`; optional trade field, no version bump |
| `src/world/open/open-effects.js` | `OPEN_EFFECTS`, `COUNTING`, `applyOpen`, `applyEffects`, `checkEffect`; trade writes its journal row |
| `src/world/open/open-save.js` | `readable`, `compactOpenJournal`, `withReturnedTradeScrap`; snapshot refunds and receipt guard |
| `src/app.js` | `_writeOpenSavePoint`, `_settleArenaResult`; use the refund candidate at the existing save boundaries |
| `src/world/open/trade-rule.js` | `freeEggs`, `applyTap`, `priceAtStep`, `tradeOutingId`, `tradeWeather`, `boardAvailable`, `storyWellStopped`, `wellStopped`, `wellMendable`, `tradeBoard`, `tradeObservation`, `knownTradeGoods`, `tradeErrand`, `errandTerms`, `tradeDeal`, `returnTradeLoads`, `tradeReturnEffects` |
| `src/world/open/parts/trade.js` | `fresh`, `tradePart.step`, `stepBoards`; numbered deals, promises, mends, observations and outing returns |
| `src/world/open/content/trade-goods.js` | `SET_PRICES`, `TRADE_PLACE_IDS` |
| `src/world/open/content/trade-places.js` | `TRADE_PLACES`, `TRADE_STORY`, `tradePosition`; prices, stock goods and supply links |

The existing `spendScrap` and `settleOpenWorld` remain the settlement path. Check repeated outings on the same night,
save-point snapshots followed by more trade, a refused or retried save, full tanks, damaged eggs and partial-price
quotes. The tests use memory-only worlds and profiles. No real player's save has been read, written or reset.
