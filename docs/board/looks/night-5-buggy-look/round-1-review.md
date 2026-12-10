# NIGHT-5-BUGGY-LOOK, look sheet round 1 (`round-1.jpg`)

Honest read, by Claude (cloud line "Night 5 mends"), 10 December 2026. The two raider buggies beside the East Road on the last night, `ash-vehicles` on, at 5, 10 and 20 m,
at night in the firepot's light. Left: integration as it was. Right: this branch. 1280 x 720 frames, memory-only saves, `story-night-5` driven by the game's own
steps to the last road, a free camera set on the step.

**Plain.**
- *The driver.* A rider is seated in the buggy's middle seat in every picture, before and after: under the roll cage, behind the wheel, in front of the firepot (the
  crops, tiles 7 and 8). On this build the buggy was never empty, so no driver had to be added. At 20 m he is a dark shape under the cage.
- *The wheels follow the ground.* The buggy now reads the ground under each of its four wheels and takes the pitch and the roll from it. Here the verge falls to
  one side and rises ahead: pitch 0.07 rad (4 degrees, nose up) and roll 0.04 rad (2.3 degrees). The test (`tools/test-night-5-last.mjs`) holds the rule on a made slope: level ground
  leaves it level, a rise ahead lifts the nose, a rise to one side rolls the body, and the body stands at the mean of the four wheels.

**Weak or not shown.**
- The slope at these two buggies is gentle (4 and 2.3 degrees), so the difference between left and right is small and I cannot point to a wheel that visibly hung in the air
  in the "before" pictures. The numbers and the test are the proof; the pictures show the new tilt (tile 2 against tile 1) and four wheels standing on the ground (tile 8).
  A steeper verge would show it better; I did not find one on the road.
- The card's "driver missing" does not reproduce here. The hand drive's picture was taken at 9 m from the buggy's front, where the firepot and the cage hide the rider. I
  cannot tell from this container whether the hand drive's build differed, so I say only that the rider is there now.
- The pictures use a free camera, not the player's, so they show the buggies as drawn, not what the chase camera sees.
- The sky differs between tiles (dusk at 5 m, night at 10 and 20 m) because the harness caught the night-to-dawn blend at other moments; it is not a code change.

## Look judge's verdict

Look judge, 9 December 2026: wheels on the ground 4/5, driver 4/5, gritty 4/5. The buggy now tilts with the verge: in the 5 m after picture the nose is up 4 degrees and the body rolls 2.3 degrees, and in the wheel crop all four tyres stand on the ground. A rider sits at the wheel under the cage, lit from behind by the firepot. He is a silhouette, which suits the night. The rusted cage and the sheet-metal nose read as gritty. The pictures use a free camera on a gentle verge, so the chase-camera view on a steeper verge has not been shown. That check belongs with the Night 5 hand drive with ash-vehicles on, not with a new card. Merge, and the card closes.
