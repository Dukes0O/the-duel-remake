# Day 3 decisions

The supplied card has no Design section. These choices settle its remaining details before code.

- Rider on the car: change all vehicle contacts, or clear only Day 3 rider cars that overlap above the player. Pick the second option. Push the rider sideways off the roof or boot, keeping its attack, health and charge count. Ground contact and the Titan's launches stay as they are.
- Recovery: count only distance travelled, or also count sustained low speed. Pick the existing Night 5 low-speed and distance checks for Day 3, so creeping at 1 to 4 km/h still offers R after six seconds of throttle.
- Flamer warning: change every gas job, or warn on Day 3 only. Pick a Day 3 warning at the first leaking tick when the car flamer is ready, once per road. Keep the flash damage and its existing consequence line.
- Rest: change Moss's shared line, or give Day 3 its own line and once-per-road latch. Pick a Day 3 line explaining that Moss is plugging holes and asking the player to keep riders away. Other gas jobs retain their own dialogue.

Checks: Day 3 suites; new headless roof/boot, recovery and warning checks; older suites naming the changed hooks; four guards; build. Claude runs story-day-3, look-girder-men and Easy/Medium hand plays after merge because browser checks cannot run in this sandbox.
