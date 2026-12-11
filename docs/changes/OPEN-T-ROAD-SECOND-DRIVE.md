# OPEN-T-ROAD-SECOND-DRIVE

Built by a Claude cloud session on `cloud/OPEN-T-ROAD-SECOND-DRIVE`, 11 December 2026, behind `story-choices`, from the
play-tester's second drive of the road storylines (`docs/changes/PLAY-TEST-OWED.md` section 11 on `lane/PLAY-TEST-OWED`
at a2021c8ab).

**What changed.**

1. *The axle stop.* A defence can now send its men one at a time. The mission rule's `setOutSeconds` gives each entry's
   time, and the rule's lines with `moment: 'begin'` and `'coming-ahead'`, `'coming-left'`, `'coming-right'` or
   `'coming-behind'` are said as the fight begins and as each man sets out (`mission-kinds.js`, `comingFrom`). A
   waiting man stands at his entry with his lamp lit and gets no order to walk. He sets out sooner if he is hurt or the
   player comes within 10 m of him. At the axle the two riders set out at 4 s and 16 s, and Tally says, as she starts,
   "Two of them have left their buggies, one on each side of the road. Keep them away from me while I work." As each
   one sets out she says where he is coming from, as the player stands: straight at you (within 15 degrees), on your
   left, on your right, or up behind you (more than 135 degrees round).
2. *Tally and Sump's rider.* Both were drawn, but with Walker 7's and Walker 2's old drawings, and their speech anchors
   kept those figures' names. The talk looks up its speaker's head by the speaker's own name, so it never found them and
   never framed them. `story-people-view.js` now names the anchor for the person.
3. *The roadblock's wrecks.* `looks/rolling-roadblock-look.js` draws each of the four stacks as two wrecked cars, the Rats'
   Nest's stripped shells (`wreckShellGeometry`): one on its wheels and a second crushed on its roof, turned a little. Every
   car stays inside its stack's solid (3.7 m across and 6 m along the road), and each stack stands 2.7 to 2.9 m high. The
   whole gap is three meshes. `sign-view.js` draws these in place of the squashed lookout heaps.
4. *The 28 s wait.* The gap's trucks come at 20 m/s, not 10, and brake over the last 30 m (`gap-mission.js`,
   `truckPace`, never below 35 per cent of full speed). They now jam in 12.5 s on a plain run, 15.5 s after a clean scout
   (it was 28 s) and 9.5 s when the Rats were alerted. The hold after the jam is unchanged.
5. *The ash wagon's stand.* The three Ash Men already draw as the Ash raider body with a lamp at the belt in this build
   (pictures below). The "dark box-shaped" men the tester saw were not reproduced here on the same code. They now come one
   at a time: the man on the road at 4 s, then the man on one side at 12 s and the other at 20 s. Rell says, as the
   stand begins, "The first one is coming down the road. The other two are waiting out in the dark on either side of it,"
   and says where each one is coming from as he sets out. No radio call is heard near a road fight: a scene marked
   `quiet` (the wagon's answer and stand, and the haul's break, axle and hold) holds every other storyline's call and
   Radio Hill's call while the player is within 300 m of its place (`friends-threads.js`, `friendsQuiet`). The call is
   heard once the player has gone.
6. *SUMP'S RIDER.* The talk box takes a name with an apostrophe from the people list (`talk-view.js`, `speakerName`).

**Claude cloud decided.**
- Fair damage on Medium comes from the men coming one at a time, not from a lower hit. The Ash searcher's hit (16, times
  1.3 on Medium) is the one every foot fight in the game uses. The tester's 110 to 26 in about 2 s was three men
  striking at once. One man alone strikes about once every 1.2 s.
- The wait at the gap is shortened, not filled, because the card allows either and a shorter wait adds nothing new to
  learn.
- The radio waits within 300 m rather than being cut, so the night mail's call is not lost, only heard later.
- Rell and Tally's warnings take the side from where the player faces as each man sets out, as the camera shows it.

**Checks.** The lane tier is running on `e2b5b2f59a`, which holds `integration/wasteland` at `1771807bbf`. The results,
the build and the pictures follow in the next commit on this branch.

**Changed assertions.** `test-thread-shape`: long-haul lines 47 to 52 and ash-wagon lines 24 to 29 (the new warning
lines). No other assertion changed. Added: `test-story-talk` (the apostrophe in the talk box's name),
`test-story-people` (Tally's and the rider's anchors carry their own names, seen failing without the fix),
`test-open-long-haul` (Tally's warnings and the riders' set-out times), `test-open-ash-wagon` (Rell's warnings, the set-out
order, a man setting out when the player walks up, the radio waiting near the camp), `test-open-rolling-roadblock` (the
jam's time for a plain, scouted and alerted run, and the wrecks drawn as two cars inside each solid).

**Not right yet.**
- The Road Rats on foot at the axle draw with the Ash raider body, as every defence's men do. This came before the card.
  It belongs with the people rebuild or a card of its own.
- The toll's wreckage gate still draws as squashed heaps.

**For Claude to run.**
- A hand drive of the refused run's stand at the axle and the wagon's stand at the camp on Medium with a real mouse.
- The browser scenarios `open-long-haul`, `open-rolling-roadblock`, `open-ash-wagon` and `open-ash-wagon-stand`.
