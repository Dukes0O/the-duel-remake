# The line of families on Night 5 (the watch), round 1: review note

Sheet: `round-1.jpg`. Rows 1 to 4 come from the camera stand `tools/scenarios/people-stand/families.mjs`
(`PEOPLE_STAND=families`, `PEOPLE_STAND_TRIAL=families`, `PEOPLE_FAMILIES_WATCH=1`). The two pictures marked "real" were
taken in the game itself, in Night 5's scene (see "The real screen" below).

What it shows (PEOPLE-REBUILD-LATER-NIGHTS, part 5b): the four families of Day 4's queue are the people who stand on
Tin Town's fence on the last night and who come in to the hearth when the town is held. Until now four Walkers stood
in for them. The fence's six are Tin Town's cook and porter and these four, in the same six places.

Each of the four has one thing in place of the day's load (`setFamilyLoad` in `src/world/family-bedding.js`):

- **The man** (`day-4-family-1`): a pole, a roughly peeled sapling nearly two metres long with strips of bark, knots
  and a rag bound below the top. It stands on the ground and his right hand is out on it. The mattress is put down.
- **The woman** (`day-4-family-2`): her iron pan, held upright before her right shoulder on the fence, and hanging
  from her hand at the hearth. The bundle is put down.
- **The child** (`day-4-family-4`): a small pan in the right hand.
- **The old woman** (`day-4-family-3`): her blanket, as by day.

The rows:

1. The watch as the fence stands the four (in a file, facing along the fence), by day, from four sides.
2. Each of the four alone from 4 m, cut at full size from a 1920 by 1200 window.
3. The hearth. Left: from the ending picture's camera, the nearest Night 5 puts to the line (3.5 to 5.8 m), cut at full
   size from a 1920 by 1200 window. Right: the real ending picture, the town held with friends, on a 1280 by 720 screen.
4. By day with their bedding, the group walking at 1 m/s, three moments 0.2 s apart. Last cell: the real screen in the
   town fight at night, from 10 m, enlarged 1.5 times.

The Director's first condition (faces where Night 5's camera comes closer than about 6 m): the ending picture's camera
is that camera. It stands behind the line, so the player sees their backs and the sides of their faces: the man from
3.5 m, the child from 3.5 m, the old woman from 5.1 m and the woman from 5.8 m. Row 3 shows this at full size. On the
fence the player walks where the player likes; row 2 shows their faces from 4 m.

At the hearth the line stands in this order from the right: the man, the child in front, the old woman behind the
child, the woman on the left. In the Day 4 order the child stood behind the woman and was hidden from this camera.

What I see:

- The pole reads as a cut sapling, and his hand is on it (6.9 cm from the pole's middle, 1.2 m up).
- The Walker and Wim bodies have no finger joints, so the hands that hold the pole and the pans are open. From the
  fence's and the hearth's distances the pan's handle reads as held; from 4 m by day the woman's open hand shows.
- On the real screen at night the four read apart by shape: the raised pan, the child's height, the blanket.
- The woman is at the left edge of the ending picture, as the fourth person was before.
- Walking, each load stays where it is carried and the child's hand stays in the man's.

The real screen: Night 5's scene (`tools/scenarios/story-night-5.mjs`) has no night on which the families help, so the
two real pictures came from a copy of that scene, not kept, that plays its `two` night with the fire for anyone and the
families friendly, and stands the player 10 m from the fence. `tools/test-night-5.mjs` and
`tools/test-night-5-last.mjs` now check who stands on the fence and at the hearth.

Not built: the queue's shuffle on Day 4. Nothing in the game moves the line today; the walk above is how the line would
move. The Director decides whether Day 4's queue should step forward.

Verdict: waiting for Argus, the look judge.
