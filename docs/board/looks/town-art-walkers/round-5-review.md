# TOWN-ART-WALKERS — round 5 review

Round 5 replaces `walker-h` with a green outfit and natural skin, `walker-e` with a blue apron and natural skin, and the trader's four-view set with a large loaded pack projecting above the shoulders. The source set is shown beside each new export. The mayor sheet uses 40 copies in a 4 m grid and a camera 60 m away; the source family remains visible in a tight group at the center. The trader panel shows each source photo and the pale-background flood mask used by the photo recipe (white is kept subject).

The rebuilt 13-person GLB is 765,924 bytes. `tools/test-blender-output.mjs` passed 308 checks; repository hygiene passed. No browser check or game look check was run because the family is not wired into gameplay in this lane.

## Claude should inspect

- Whether the four-person crowd spacing reads as separate figures from the mayor view at 60 m.
- Green natural skin on `walker-h` and blue natural skin on `walker-e`.
- Whether the trader's photo-carved pack and required accessory overlap, and whether the pack is clear from front and overhead.
- Trader mask islands and the remaining people’s four-view masks for gaps between legs, under arms and coat hems; the sources use pale even grounds and separated feet, but round 5 did not add individual measured polygon cuts to every older source photo.
- The children's and trader's head outlines from all sides for disconnected shards.

Claude accepted round 5. The original verdict is in `bd01aaddf^:docs/board/cards/TOWN-ART-WALKERS.md`.
