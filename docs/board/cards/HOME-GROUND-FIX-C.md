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

## Implementation decisions

- Keep the existing integer `loads[kind] = {i,j}` record. Drops use the nearest footprint edge, including the outer grid boundary. Old corner drops still work; wells keep their old cell limits. Because saved values change, run the lane tier and a save review under rule 23's exclusion.
- Give only the home outing's flatbed full-lock steering and faster braking below walking speed; town jobs and racing keep their old handling. Compare the same seed and inputs before and after.
- Rook carries from the delivered stack to the frame. Wren uses the existing `home.crew.hammer` cue on each 1.4-second strike. The lesson stands 2.8 m away and closes beyond 3.5 m; other talks keep 2.5 m.
- Keep the earth cut in the existing home ground adapter. Its drawn walls, floor and spoil replace the flat ditch patch. The Sawpit reuses the current forest kit with a closed horizon and its own map.
- Checks added to `test-home-ground`: all footprint sides and turns, outer-edge reload, a fresh load for the next build, seeded crawl/turn/brake, and moving crew. Existing teaching and stationary-crew assertions now check the card's new behaviour. Sawpit signature changes only for the inspected forest/rising-ground difference. Claude's written assertion review is owed before merge.
- The hygiene allow-list adds only the sheet path required above, `docs/board/looks/home-ground/fix-c.jpg`; raw captures remain forbidden. Claude's assertion review also covers this exact-path addition. The released steering function's source hash remains unchanged; a separate helper applies crawl authority to the home truck's input limit and driving step.
