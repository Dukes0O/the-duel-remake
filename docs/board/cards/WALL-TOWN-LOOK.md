# WALL-TOWN-LOOK

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Astra: graphics). Slice 1, card 5 of "Under the wall" (`docs/story/under-the-wall.md`; the cut is in
`docs/board/cards/STORY-TUNNEL-RAID.md`). Ratchet's ground is merged as grey blocks (WALL-TOWN-GROUND,
`src/world/open/looks/wall-town-look.js`). This card gives it its look, round 1. It builds beside WALL-TOWN-PEOPLE; stay
in the look files and leave the people's rules to that card.

**What it draws** (section 12's tables are the specification; `docs/ART_LINE.md` is the method; Kyle's directions are
"photo-real, not perfect" and "draw in code first", in `docs/board/decisions.md`):

1. The quarry's rock walls on the north, south and west as cut rock with ledges and scree, not the smooth banks the
   ground card left; the east bank of earth with the wrecked cars stacked four high along its top; the cutting from
   the Nest.
2. Bonnet Street: eight stalls under tin, Magpie's shed, the three traders' pitches, the bell post with its lamps (all
   unlit for now), and the Flat Tyre at the far end with its yard and loft.
3. The Rows: twelve homes in bus bodies and lean-tos, washing lines, the wash-house, the hen run, the planks from roof
   to roof and the children's ladder.
4. The Works: the long buggy shed with half-built buggies, the tyre shop, Tappet's office, the fuel dump, the scrap
   heap, and the Hook, a crane with a wrecked car on its chain.
5. The Stores inside their own tin wall: the concrete-block armoury with its iron door and roof vent, the steel Show
   Night box, the loot store, the counting house.
6. The Ledge: Sump's House of Doors, built of forty-one doors, with the Whistler on a turntable on its roof, and the
   stair.
7. How the people are dressed, as figure looks the people card can use: riders, works aprons, traders, children, and
   each named person's one thing that tells that person apart, from section 15 (Chain's slate, for one).
   Reuse the open figures and the photo model kit (`tools/blender/photo_model.py`) where a figure needs a model.

Gritty, never toy-like (Kyle). Every opening the ground card made stays where it is and stays open; the look never moves
a solid. Keep within the open land's draw budget at eight cars and name the counts before and after.

**Checks:** the look scenario `look-wall-town` run once (memory-only saves) on Performance and High, day, dusk and
night; one sheet `docs/board/looks/under-the-wall/round-1.jpg` (500 KB at most) with `round-1-review.md`, each view
beside a real photograph of its kind (a quarry wall, a bus-body home, a works yard, a door-built shack), as
`docs/ART_LINE.md` asks. `tools/test-under-the-wall.mjs` unchanged and passing (no solid moved); the rule 23 small set;
`test-review-evidence`; the build. No frame check (rule 9); Claude's verdict and drive follow.

## Claude answers

**30 November 2026, on Codex's five picks** (`docs/board/questions/WALL-TOWN-LOOK.md`): all accepted.

- **Scope:** extending `look-wall-town` to both qualities, day, dusk and night, eight parked cars, and close views of
  the Rows and the Works is the card's own evidence. Right.
- **Dress:** the provisional tells (Chain's slate, Spanner's pencils, Tappet's oily apron and spanner, Ma Clutch's flour
  apron, Magpie's tags, Dunk's armband and key, Bill's beaters, Jinx's patched cap, Nan's shawl, Lug's goggles, Sump's
  coat) are good. Keep them as look only, in a dressing factory the people card can call. Dunk's armband should match
  the Stores' armband that WALL-KEPT will let the player wear.
- **Budget:** holding Ratchet to about nine material draws, sharing grain and rust with the Nest, and reporting the
  whole scene's counts at eight cars separately is right.
- **References:** only openly licensed photographs, each credited on the sheet and in its review note, never kept in
  the repository beyond the sheet itself. A reclaimed-door photograph standing in for the House of Doors is fine, with
  the limit labelled.
- **Events:** no event and no cue this round; the lamps stay unlit until WALL-TOWN-NOTICE. Right.
