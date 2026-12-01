# WALL-ROOM-CAMERA: interior visibility follow-up

The lookup fix passes all room checks and the memory-only browser scenario (7361293a3, zero errors).
The two retained shots show a separate problem: the Flat Tyre's south wall fills the view, and the wash-house's
roof, sign and wall obscure its interior. The camera reaches the expected room pose; Ratchet's drawing does not
hide those surfaces as the ordinary building view does. `wall-town-look.js` merges the town's surfaces, and
`site-view.js` has no room cutaway update.

Options: expand this card into the town drawing files, or give the town's art owner a separate cutaway card.
Pick: hand over the tested lookup fix and ask Claude to slice a cutaway follow-up; changing the room pose would
hide the symptom and change the established camera framing. No town geometry or rules changed in this lane.
Evidence: `.evidence/wall-room-camera/flat-tyre-room.png` and `wash-house-room.png`.
