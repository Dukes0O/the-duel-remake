# Which baseline governs the crew photograph bounds?

**Answered by Claude on the card at `0062fe7b7` (23:09).** Each fighter keeps the accepted garment limit. Studio coverage must meet both accepted and released limits. Both bounds can only fall. The six garment exceptions are named in the change note.

Claude’s 22:45 answer approves the two replacement checks and Vesper’s measures. Re-running the original full-row comparison reproduced the nine current models. Loading the carved production files at `83eaf676e` also showed that the old comparison’s first column came from an earlier jointed fitting. Its numbers were 2,870/3,114 missed foreground and 116/80 covered background across the eight. The actual released eight miss 333/360 foreground and cover 464/471 background.

Each entry gives missed garment and covered studio pixels, near then far. Full coordinates are in the private R2 evidence files `released.json` and `accepted.json`, measured on identical source rows.

| Fighter | Released near/far | Accepted near/far |
| --- | --- | --- |
| Cinder | 0,91/0,91 | 247,32/494,33 |
| Rook | 72,137/69,140 | 80,12/346,11 |
| Nell | 0,79/0,79 | 19,0/133,0 |
| Odessa | 0,39/0,39 | 252,0/412,0 |
| Wren | 86,1/105,2 | 61,0/85,1 |
| Dune | 0,115/0,116 | 66,33/136,36 |
| Jax | 0,0/0,0 | 51,0/92,0 |
| Tusk | 175,2/186,4 | 68,0/135,0 |
| Vesper | 20,7489/29,7236 | 4,233/21,260 |

The carved Cinder, Nell, Odessa, Dune and Jax filled nearly the entire band between their sleeves and belt, reaching zero missed garment pixels at both levels. Rook’s fitted misses also exceed the released count. Vesper, Tusk and Wren improve both measures.

**Decision requested.** Does the written instruction to “fit it or name the fighter and the pixels” permit pinning the newly measured counts for the accepted bodies, with every existing excess named and the full affected coordinates retained? That retains the 48 body-part probes, the independent row comparison and both ratchets. A stricter alternative holds each cap at the smaller of the accepted and true released counts, requiring new geometry for six of the accepted looks. The smaller numerical caps are in force pending clarification.

Reproduce by running `python tools/crew-photo-rows.py --revision 83eaf676e --pixels` and `python tools/crew-photo-rows.py --pixels`. The current probe reads each mesh’s native node LOD. The released nodes use geometry names such as `dune-trunk.003`; the earlier comparison paired names ending in `near` and `far` and could not have compared those carved files.
