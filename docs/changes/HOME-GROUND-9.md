# HOME-GROUND-9: Timber Road and the Sawpit

- Behind `home-ground`: the first coop opens the flatbed outing; F packs ten food crates at most, with the existing bed-weight limit.
- A signed 2.4 km road, one seeded event per stretch, crew warnings and fights, retreat, 1.5-second transfers, and Agnes's food-for-timber trade.
- Sawpit reuses the Far Side kit; three woodcutters, bench, logs, stove, collision solids and a 191 KB first picture. Narrow `app.js` outing hook only.
- Save v14 adds timber and run counters after the verified backup; previous fields survive, cargo settles once, and real saves were never accessed.
- Easy seeds 1–100: 69 returned with timber (33 intact, 36 after defeat); 26 four-raider wins. Controlled positions, Rook/Wren, three egg crates, 100 armour, no player shots; hand-driving fairness remains Claude's.
- Independent save/fight review found retreat before a warning or after a clear event did not finish. Fixed with regressions; reviewer confirmed no remaining findings, including the later import fix.
- Lane: all 156 original selections passed across the `04a55529b` run, `b21e7a28d` remainder and fixes on `9bd994df0`; the affected-file run passed 85/85. Three tool-blocked checks passed unchanged outside the sandbox. Both additional career-backup references passed.
- Production build passed on `9bd994df0`; combat balance passed on `b21e7a28d` (unchanged combat since). Core and named home/backup/outing/vehicle checks passed; final board 612 checks and repository hygiene passed.
- Race fingerprints: 306 racing and 12 combat checks unchanged; 65 world-composition checks unchanged. New Sawpit signature only, paired with `looks/home-ground/step-9.jpg`.
- Browser `look-home-timber` passed on the `04a55529b` scene: private port, memory-only, no errors/warnings, all five figures loaded. It places the truck; it is not a hand drive. No frame check for this hidden feature.
- Assertions: additions only for Timber Road, v13 preservation, retreat and first Sawpit signature; no old assertion or tolerance weakened. Claude's written assertion review, look and hand drive remain owed.
- Cues: `home.timber.setout`, `.crew`, `.ford`, `.toll`, `.trade`, `.home`, `.sawpit`; recordings belong to OPEN-SOUND. Import fix keeps save validation independent of world-job/helicopter startup.
- **Removed:** none; no existing feature, suite or world signature replaced. Scratch evidence and builds recycled. Cockpit sync stays with the Director because this lane was restricted to its own folder.
