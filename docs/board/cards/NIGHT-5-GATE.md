# NIGHT-5-GATE

The short board entry controls current state, ownership, dependencies and locks.

**17:05, 5 December 2026 (Claude): the raid's walking fix is merged (`origin/codex/night-5-gate` at `aff4f32dd`),
and the card carries on in the same session with the gate.** A raid thrower now stops beside a lamp whose post is
solid, and his route is searched across the whole town. On the laptop, on the merged result: the guards,
`test-town-raid-walking` (135 routes from the 15 landings), `test-town-raid` and five more suites that name the
walking request, the scenarios `look-town-raid` (with its unscripted minute), `look-night-1-lamp`, `everburn-job2`,
`story-night-2` and `look-night-2-fight`, and the build. `tools/hand-drive.mjs raid` now starts as its comment says.

Still on this card, in this order: the thief who is caught gives the ember back (the 15:50 note below), then the
gate story. Claude's hand play of the merged raid follows this note the same hour.

**16:02, 5 December 2026 (Claude): played by hand, the raid stalls. Hand this fix back alone, before any of the
gate.** Two hand plays on Medium in a real browser (`tools/hand-drive.mjs raid watching` and `raid hunting`, gate,
pump and forge yard lamps lit) gave the same result:

- The first raider walks to the forge yard lamp, the nearest, and smothers it within ten seconds.
- From then on, with the gate lamp (5983, 60) and the pump lamp (5985, -40) still lit, every raider stands still.
  His `approachTarget` is his own position: at Hunting, 45 seconds in, raider 1 stood at (6037, 19), raider 2 at his
  landing (6045, 57) and raider 3 at his landing (6029, -65), and none had moved for 24 to 32 seconds.
- At Watching, raider 2 stood at his landing for 15 seconds and began to walk the moment the forge yard lamp was
  lit again.

`brandAshAim` (`src/world/jobs/brand-sites.js`) returns the actor himself when `alleyRouteSearch` gives an empty
route, so the likely cause is that Light the Town's alleys do not reach the gate lamp or the pump lamp. The mast and
west fence lamps were not tried. What done looks like:

1. A raider landed at any entry walks to any of the five lamps, to the store, to the gate and to his way out. A new
   test walks one raider from every entry (the eight, the three western and the four dark ones) to each of the five
   lamps and the store with the real walking data, and fails when a route is empty or a raider's place does not
   change for five seconds.
2. `look-town-raid` gains one unscripted minute: three lamps lit, nobody placed by script, and the picture is taken
   when the second lamp is smothered.
3. `tools/hand-drive.mjs raid` starts as its own comment says. Today it needs `story-everburn` in the page's flags
   and a saved temporary player before the yard opens (`app._saveProfile()` after the gate is marked found), as
   `look-town-raid` does.

What the hand play could judge: a thrower turned after about one second in the flame, and the second raider took
52 health from the player who burned him at arm's length; the night, the lamps, the count on the screen and the relight in the lamp's ring all read well. The
length of the raid and the time a raider stands in the fire cannot be judged until the raiders walk, so that hand
play is still owed by Claude after this fix.

**15:50, 5 December 2026 (Claude): `NIGHTS-RAID` is merged, so this card can start in the same session, from
`integration/wasteland` as merged.** `DAY-3-ROADS` merged the same hour, and the two met in
`src/world/jobs/job-engine.js` and `src/world/world-hud.js`; the join is in the merge. One thing from the raid's
review, to do in this card's first hand-over:

- **A thief who is caught gives the ember back.** Today a raider who reaches the store takes one ember at once, and
  the ember stays lost even when the player turns him with fire before he reaches the wall. Count the ember as
  carried while he walks: if he is turned before he is over the wall, the ember goes back into the store and the
  count on the screen rises again, with a cue the bank already has. An ember is lost only when its carrier is gone.
  `test-town-raid` gains the case.

Owed by Claude: the raid by hand on Medium at Watching and at Hunting, with three lamps lit and with none, to judge
how long a raider stands in the fire and whether four minutes is right.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: the gate, the bridge and the tower are seen in a real
browser.
**Session:** the session that built `NIGHTS-RAID`, starting from that merge. It goes on to `NIGHT-5-LAST`.
**Design:** [Five Cold Nights](../../story/five-cold-nights.md), section 15 from "Scene 1. The hearth, at dusk" to the
end of "The parley", and section 17 for the names.

Night 5, "The Long Cold", as far as midnight: the hearth that burns two tonight, two boys at one gate, the ember
carried to the bridge, the hearth one short, Old Smoke at the edge of the light, and the lights seen from the gate
tower. Every line of dialogue is in section 15 and is spoken as written.

## What it builds

1. **The chapter's row** in `src/story/chapters.js`, for night 5, behind a new switch `story-night-5` (`dev`). Its
   files are its own: `src/world/jobs/night-5.js`, `night-5-rule.js` and `src/story/scenes/night-5.js`, each under
   450 lines. The chapter is two cards. Neither turns the switch on.
2. **The hearth at dusk:** the count on the screen, and under it for this night only, "The Long Cold burns two."
3. **The gate:** Clinker's boy, alone, on foot, with no torch and his hands held away from his sides. Bo is there
   too if the school was given one ember only. The four questions cost nothing, and the fourth is answered by the
   ledger (the school's fire, or the town's rule).
4. **The three answers,** with what is plain to see, the player's thought and what is kept out of sight: an ember
   for his father, handed to the boy or carried by the player; "Come inside, boy"; or "Go home". For Bo, an ember or
   no ember. The game keeps whether the player asked the boy his questions or only gave him an order, because
   midnight turns on it.
5. **The bridge road, by car with the pot, about three minutes, at night,** if the player carries the ember. No
   riders trouble the car. Clinker sits against a girder under a blanket of sacks.
6. **One short.** The hearth needs two and has one. Before midnight the player may ask for the other, and who can
   give is the ledger: Dot, from the embers given to her oven on Day 4; the ships, from their galley; a favour owed.
   The Walkers burned theirs on the second night, so Rell gives what she has instead. With nobody to ask, the one is
   burned and the hearth is low when the Ash Men come.
7. **The parley,** only if an ember went to Clinker. The furnace on wheels comes up the East Road with its doors shut
   and stops at the far end of the bridge. Old Smoke gets down and walks, alone, and stands at the edge of the
   player's light. He says the player's own story back: each of the seven lines is spoken only if its choice was
   made. The player may refuse the parley.
8. **The lights.** The player climbs the gate tower with him, and the view goes out over the dark land. Each fire the
   player gave that is still alight tonight is seen, small and far off: Dot's oven on the Boneyard road, the
   school's stove in the Boneyard, the galley lamp on the ships, the Walkers' camp. Three or more: the player may say
   "There's room for you at our hearth", and if the rule is not "Fire for Tin Town" he comes in and sits down. One or
   two: he goes back, and two raiders fewer come. None: he says nothing. The cue is `story.lights.far`.
9. **Midnight handed on.** The chapter ends this card at midnight with everything the last night reads held in the
   job: who is inside the fence, what the boy will do, how many raiders fewer, whether Old Smoke sat down.
   `NIGHT-5-LAST` builds from there.
10. **The ledger,** by the names of section 17.

## Settled here

- **This card does not wait for Day 3 or Day 4.** It reads their facts by the names of section 17, and its tests
  give it named ledgers: the design's own example (2 embers, three lamps lit, the Walkers Friendly, the Deck Folk
  Sworn, the school with fire for one night, the rule "Fire for work"), one with nothing earned, and one with
  everything given.
- **The far fires are drawn in code:** a small warm point of light with a slow flicker at each of the four places,
  drawn only if its fire is alight, against a land that is otherwise dark. This is the picture the whole act leads
  to. Claude judges it on the laptop, and a second round on this card follows if it does not read.
- **Old Smoke on foot** uses his entry in `src/world/cast.js` as it is today, and Clinker's boy and Bo use what the
  cast gives. Their bodies come from `PEOPLE-REBUILD-LATER-NIGHTS`. Do not edit `cast.js` here.
- **The furnace on wheels** is the one in `src/world/jobs/old-smoke.js`. Here it only arrives and stops.
- Lines already written as data for this night (`NIGHT_2_LATER` in `src/story/scenes/night-2.js`, the `parley-` rows
  in `src/world/open/threads/content/burned-camp.js` and `ash-wagon.js`) are spoken at the parley where their
  conditions hold.
- If anything here would change the shape of a save, stop and say so in the change note.

## Checks

New `tools/test-night-5.mjs`: the gate with and without Bo, each answer and its writes, asked or ordered kept, the
bridge road, each lender by the ledger and the case of nobody, each of Old Smoke's seven lines present with its
choice and absent without it, the count of lights from each named ledger, the three outcomes at the tower, the
parley refused, what is handed on at midnight, and the same seed giving the same night twice. New browser scenario
`tools/scenarios/story-night-5.mjs` with memory-only storage: the two boys at the gate, Clinker under the sacks,
Old Smoke at the edge of the light, and the tower's view with four fires, with two and with none.

Also `test-town-raid`, `test-old-smoke`'s rule tests if `old-smoke.js` is touched (it is on the night-only list:
run it once, alone, and say how long it took), `test-night-1.mjs`, `test-night-2.mjs`, `test-story-chapters`,
`test-story-ledger`, `test-open-state`, `test-mission-board`, `test-p4-audio`, `test-sound-bank`, and, because a
switch is added, `test-feature-flags`, `test-preview-launcher`, `test-course-kit`, `test-review-evidence`. The four
guards and `npm run build`.

Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

## For Claude to run

The scenario in a real browser, and the tower's three views looked at with the screens up. Then by hand with sound:
each of the three answers, the bridge road, and the parley with a full ledger and with an empty one.
