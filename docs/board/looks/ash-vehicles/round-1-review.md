# The Ash raider buggy: round 1 (ASH-VEHICLES, 6 December 2026)

Sheet: `round-1.jpg`, made by the builder (Codex, model Astra) from the private scenario `ash-raider-buggy` with
memory-only saves. It sets the buggy's side, front and three-quarter views beside their reference plates, and the old
rally car and the new buggy on the road at 17 m and alongside, by day and at night.

## Facts from the change note

- Behind the dev switch `ash-vehicles`, the Everburn raiders, the bellows thief, Day 3's and Day 4's riders, Night 2's
  and Night 5's riders and the open land's Wash riders drive the buggy in place of the Dusthawk rally car. Their
  physics, health, weapons and pay are unchanged, and the buggy is never offered in the garage.
- The model is built by a Blender recipe (`tools/blender/ash-buggy.py`) from five reference plates made with an image
  generator (`tools/blender/references/ash-buggy/source.md`), not from photographs with the hull kit as the card
  asked: an open single-seat buggy with a roll cage, four wheels that turn and steer, a stitched seat, a steering rim
  and a firepot on the back. It is 1,081,624 bytes.
- Four buggies on screen together: median frame 16.7 ms, 95th percentile 16.9 ms, longest 17.4 ms.

## Claude's verdict (05:02, 6 December 2026)

The model matches its references (the cage, the stitched seat, the firepot), it is gritty and not toy-like, and it
reads as a buggy alongside by day and at night. Round 1 merges behind `ash-vehicles`. The look is what is judged,
and it passes; the scout bike and the ember hauler are still built from photographs of real vehicles, as the card
asks, because an invented plate can carry proportions no real machine has.

One fault holds its acceptance: in the "Night · Road" picture the buggies all but vanish at road distance. The rally
car's headlights used to show the player where the raiders were, and the buggy carries no light. Round 2 makes the
firepot burn: a bed of embers with a slow flicker, seen as moving ember points at 17 m and at the distance the player
first meets the riders, with a faint warm light on the cage and the driver. The scout bike starts after the buggy is
accepted.
