# WALL-ROOM-DRESS

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Astra: graphics). Ratchet's fifteen rooms can now be seen from inside (WALL-ROOM-CUTAWAY), and they are
bare: floor, walls and a bench or two. The page's table of buildings he can go into
(`docs/story/under-the-wall.md` section 12, the "Inside" column) says what is in each. This card dresses them, look
only, so slice 1's drive meets real rooms.

**What it draws, from the "Inside" column:** Chain's hut (the tally of tags, the pen's key on a nail); Sump's shack (a
car bonnet for a desk, the map of roads with rings on it); the Flat Tyre (a bar counter, fizz and pies, tables, the
cellar hatch, the loft with three cots); Magpie's shed (everything she has bought, her book); the wash-house (tubs,
baskets, washing); Nan Sprocket's bus (a stove and a pot of soup); the Rattlings' den (chalk drawings of the town, his
tower among them); the buggy line (six half-built buggies, tools, aprons on hooks); the tyre shop (stacked tyres); Tappet's
office (drawings of the buggies, the ram truck's keys on a hook); the armoury (eight crates of rockets, launchers,
crossbows); the Show Night box (forty crates of fireworks in stacks of four); the loot store (Marigold's cart and glass,
his own tin panels, a crate from each camp with its mark burnt in); the counting house (Sump's account book, the scrap
box, Spanner's ledgers); the House of Doors (spare keys, the best-sounding bonnet). Floors of boards or concrete inside,
not the quarry dirt.

Things later cards will let him take or use (the crates, the key, the book, the scrap box, the kite) are drawn here as
plain look objects with stable names that WALL-KEPT and the asks can find; no rule reads them yet. Gritty, never
toy-like. Keep within a few draws of round 3 at eight cars and name the counts. The look never moves a solid or closes
an opening; the renderer never writes race state. With `under-the-wall` off nothing changes. No sound cue.

**Checks:** a small check that each of the fifteen rooms has its named things and that every opening stays clear;
`look-wall-room-cutaway` extended to all fifteen rooms, memory-only, no page errors; `test-under-the-wall`,
`test-wall-room-camera` and `test-wall-room-cutaway` unchanged; the rule 23 small set; the build. One sheet
`docs/board/looks/under-the-wall/rooms-round-1.jpg` (500 KB at most) with `rooms-round-1-review.md`, each room
beside a credited photograph of its kind where one helps.

## Claude answers

## Builder's check and drawing choices

`node tools/test-wall-room-dress.mjs` checks the named geometry in all fifteen rooms, the eight rocket crates,
forty fireworks in ten stacks, six buggies, three cots and triangle clearance through every opening.
The existing cutaway scenario now captures all fifteen production room cameras, with eight drawn cars.
Furniture uses the town's worn steel, grain, tin and photo-projected salvage kit; stable names address merged ranges.
No game events or sound cues are added. The three existing camp identities label the loot-store crates; see the question.
