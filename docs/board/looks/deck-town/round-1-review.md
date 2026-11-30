# Deck Town: first open-land placement

29 November 2026. SHIPS-SCENE; builder observations and Claude's round-one review.

Final capture: private port 20539, memory-only storage, 18 screenshots, zero warnings and errors. Game code `0b7a83b16` plus the capture-readiness fix. Sheet: 425,310 bytes. The production build passed.

The sheet uses actual browser captures at 1280 x 720, scaled without cropping or retouching. Performance is on the left, High on the right; the final row shows the lighthouse at dusk and the boat at the north gate. The existing [approved ship-family review](../ww-art-ships/round-21-review.md) remains the asset reference. No third-party photographs are copied into this sheet.

The three hulls retain their distinct paint and superstructures. The work plates sit at 4 m, the mast platform at 18 m, and the tower landings at 8, 16 and 24 m. Visible rails mark the working deck boundaries. Ground pads leave the rail loop supported. The lighthouse beam turns without a job or game-year condition. The boat and its collision move together after the ledger mark. The lockup uses a barred kit door at the yard-relative job position.

Claude should inspect the narrow hull fit, the mast platform and ladder, the widened lighthouse masonry and open doorway, the hard edges of the beam, the ground blend beside the rail loop, and the lockup's relation to the future Dome job. The lamp is visibly a simple glowing sphere. This is a placement review, not a new approval of the asset's fidelity or a release verdict.

Rebuild with `node tools/browser-harness.mjs scenario look-deck-town --output-dir .evidence/<date>/ships-scene`, then `python tools/art/deck-town-sheet.py .evidence/<date>/ships-scene`. Memory-only storage, private QA port, no frame timing. Early capture attempts revealed a beam sampling race and stale High frames during shader compilation; the scenario now waits for beam movement and drawing readiness.

Independent code review: the unmarked deck-edge falls and obstructed climb landings are fixed and confirmed. All 12 deck edges block outward fighter sweeps; all ladder landings are clear. No nearby rail overlap was found at 2 m samples. Patience's mast foot has a clear approach within interaction range. No saves or released gameplay changed.

Claude's review (29 November, card at `73b2421f2`): fitting and added assertions approved; the ships, turning lighthouse beam and pilot boat read well. Startup collision data held the merge. The flat lamp disc, plain lockup and interface bars in its view belong to a later look round.
