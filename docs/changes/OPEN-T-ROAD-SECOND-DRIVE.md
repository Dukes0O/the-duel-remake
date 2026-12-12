# OPEN-T-ROAD-SECOND-DRIVE

Status: ready to merge. All six mends are built and checked, open as pull request 226 into `integration/wasteland`.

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
   left, on your right, or up behind you (more than 135 degrees round). Each warning goes ahead of any other line on
   screen, as a door hit's line does, so the talk's last lines cannot hide it.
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
- Rell's and Tally's warnings take the side from where the player faces as each man sets out, as the camera shows it.

**Checks** on `93b825cc22`, which holds `integration/wasteland` at `ed7d335f64`. The lane tier (`--tier lane --since
origin/integration/wasteland`) ran 99 suites, the four guards among them, and 98 passed. `test-full-check` fails on its
Windows copy test, which needs `pwsh`, and this machine has none. It failed the same way on the first OPEN-T-ROAD.
`npm run build` passes. Before that merge, on `136cb120f9` (integration at `1771807bbf`), the same lane failed only that
`test-full-check` test and `test-browser-scenarios`. The second failed there only because a scratch scenario of mine was
in `tools/scenarios`, and it passes (36) run again without it. On that commit, of the five suites the lane leaves to the night, `test-night-2`,
`test-radio-home`, `test-radio-holdout-home` and `test-arena-shove` pass. `test-convoy-tanker-art` cannot run here,
because it reads the art library from the laptop's own folder. `node tools/thread-crossings.mjs --check` finds no
faults.

Browser scenarios (headless Chromium with software drawing): `open-rolling-roadblock`, `open-ash-wagon` and
`open-ash-wagon-stand` pass. With the men now coming one at a time, the stand's last picture shows the road man at the
edge of the frame as he strikes, as the camera faces one of the side men. `open-long-haul` passed twice while another
browser ran beside it, and four times out of four it timed out waiting for a mission when it ran alone. On
`integration/wasteland` at `1771807bbf` it does the same: it passed twice beside another run and timed out alone. So
this card did not cause it, and it is listed below.

**Pictures at the player's camera** (scratch scenarios, not committed):
- Item 2: Sump's rider at the bend, a man in a poncho and hat, with the talk box's tag reading SUMP'S RIDER and its tail
  at his head (item 6). Tally stands by the cart at the axle as a person in a long coat.
- Item 1: at the axle on the refused run, Tally's first warning is on screen from the start of the stand, then "One of
  them is coming straight at you" and later "One of them is coming up behind you" as the second rider sets out.
- Item 3: from the car in the gap, the stacks on each side are wrecked cars, a green one crushed on a brown one. Item 4:
  the three trucks jammed side by side in front of the car 20 s after the car stopped in the opening.
- Item 5: at the camp at dark, Rell's first warning, then "straight at you" for the road man, "on your right" and "on
  your left" for the two side men, whose lamps show at the left and right of the screen. Close up, an Ash Man is a
  person in a leather coat, goggles and a hood. Standing still without fighting, the player kept 110 health until the
  first man arrived about 16 s in. It had 57 at 20 s, and 4 at 24 s with the second man beside the first. Before the change all
  three came together and took 110 to 4 in about 3 s. No radio line showed through the stand.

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
- `open-long-haul` times out waiting for a mission when it runs alone in the cloud, on integration as well as here. It
  passes when another browser run shares the machine, so it looks like a timing fault in the scenario or its harness.
  It needs a card.

**For Claude to run.**
- A hand drive of the refused run's stand at the axle and the wagon's stand at the camp on Medium with a real mouse.
- `open-long-haul` on the laptop, to see whether it times out there too.
