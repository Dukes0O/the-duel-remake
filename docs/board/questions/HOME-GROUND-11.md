# HOME-GROUND-11 implementation choices

- Older saves do not record when the tank was finished. Options: guess from total sittings, or start counting when this version first sees the finished tank. Pick: start then, so the note never arrives early.
- Store the tank and note sittings inside `vane.note`; store the kiosk pose and side in `vane.kiosk`, and the claimed side and next raid number inside `vane.land`. Keep the six named top-level fields. The kiosk stays put if the gate moves. A torn sitting precedes the letter by one sitting.
- Reuse the haul load's knock threshold for a one-kilogram bottle, including its Easy allowance. A severe fall or a knockdown also breaks it. Foot and vehicle changes alone do not.
- Queue at day and dusk, return home at dark. When forbidden, keep the first half rounded up out of the queue. Use the existing people routines and figures. Mr Crisp walks the outside once, then leaves towards Tin Town.
- Pay whole scrap, rounding four fifths down. Keep each order's printed base pay and apply the current water discount when showing and filling it, so existing orders and later clean water both work.

- To keep the existing news-board work available without forcing a story choice, the small cream notice at the side of that same board has the F action to forbid buying. F at the main board reads the whole card once per outing, then uses the existing work and raid actions.
- The later Filter House ends brown water by the ledger mark `home/water-clean`; its plan opens from `vane/bottle-tested`. No Filter House building is added in this card.
