# HOME-GROUND-FIX-C

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Astra: look and handling), behind `home-ground`, from the drive by hand of steps 3 to 7B
(`docs/board/looks/home-ground/drive-5.md`). Needs HOME-GROUND-FIX-B merged (same files). Gritty and real, never
toy-like.

1. **The truck parks beside the site.** Unloading needed the truck within 4 m of the footprint's middle, so it stood on
   the site and filled the view. A tap unloads when the truck is within 3 m of the footprint's edge, and the tin is set
   down at the edge nearest the truck.
2. **The flatbed handles at walking pace.** From rest, 1.6 s of throttle moved it 1.7 m and it would not turn at low
   speed; the helper could not stop it within 4 m of a mark by keys in ten tries. It should creep and turn at low speed
   like a real truck (full lock at a crawl), so a player can line it up by hand. Measure before and after.
3. **Rook and Wren are seen working:** Rook carries sheets between the stack and the frame, Wren swings a hammer with a
   strike on the build cue; two pictures 0.6 s apart differ. They stand at least 2.5 m from him when they talk.
4. **A ripe pot glows** clearly enough to see from the greenhouse door, and its plant differs from half-grown (fruit or
   pods showing).
5. **The ditch is a hole:** dark earth walls and a floor 1.5 m down, with spoil heaped along its edge, not a smudge.
6. **The hand pump** reads as a cast-iron pump on a concrete pad, not a yellow block on a post.

Checks: the look by pictures, one sheet `docs/board/looks/home-ground/fix-c.jpg` (500 KB at most) with the before and
after; `tools/test-home-ground.mjs` for 1 and 2 by behaviour; the rule 23 guards, `test-world-composition` and
`npm run build`. Claude judges the sheet and drives it.

## Claude answers

7. **The Sawpit feels far away** (`docs/board/looks/home-ground/step-9.jpg`): from the clearing the Scablands and Tin Town's
   yard show on the skyline through the trees, the minimap still shows Tin Town and the title reads THE SCABLANDS. Close the
   clearing's horizon with forest and rising ground, give it its own place name (THE SAWPIT) and a minimap of its own.
