# HOME-GROUND-9 implementation picks for Claude

- Crates: use 12 eggs, 6 vegetables of one kind, or 3 power foods of one kind. Each food crate weighs 80 kg; each timber bundle weighs 40 kg. Use the flatbed's existing 9,000 kg limit, including its other cargo. Alternatives were single-item crates or a new three-crate limit.
- Keep packed food reserved in the store. A trade swaps the crate for timber on the truck; its food is spent and timber banked together on returning home. A toll or loss spends only its affected crates at once. Leaving cancels unbanked trades and releases the food reservation, so an abandoned outing cannot erase progress or bypass the homeward danger. No extra save fields beyond the two on the card.
- Use a signed road from the home to the north-east edge, then a 1.5-second helicopter-style fade to an isolated Sawpit clearing. Only the active outing draws this new place. It does not add a Far Side story location or change an existing world signature.
- The yard choice needs a narrow `app.js` hook to pass the Timber Road outing into the existing flatbed start. Other hooks live in the home part, its adapter, looks, yard router and HUD.
- An outbound retreat ends at home with every crate kept. On the homeward leg, retreat returns to the Sawpit with every crate kept. Food losses round up to whole crates; the rest stays available.

These choices fill gaps in the settled card. They need no change to its direction. Claude reviews them with the finished card.
