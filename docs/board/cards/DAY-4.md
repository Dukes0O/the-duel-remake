# DAY-4

The short board entry controls current state, ownership, dependencies and locks.

**18:30, 5 December 2026 (Claude): Mesa is merged (`origin/codex/day-3-mesa` at `ef3067622`), and this card
starts from that merge in the same session.** On the laptop, on the merged result: the guards, eleven more suites,
`story-day-3-mesa`, `story-day-3` and `story-night-2`, the build, and an independent review of the save code, which
found nothing that blocks.

**One fix made at the merge, to keep in mind for this card.** `finishDay3` now lives in the new
`src/world/jobs/day-3-close.js`, and `day-3-rule.js` no longer imports `src/story/ledger-save.js`. The job engine
imports each day's rule file for its steps, and through the engine every race loaded the save module, which
registered the ledger's save sections in a fresh profile and failed `test-story-save` ("no story reads as an empty
one"). **A rule file that the job engine imports never imports `ledger-save.js`**: Day 4's banking goes in a close
file of its own, or in `day-3-close.js` beside Day 3's. Run `test-story-save` with this card's suites.

**Three small things from the save review, for this card's first hand-over:**

1. A radio answer is dropped when the gas run's delivery does not write (a second gas run on the same night, or
   `arrived.ok` false). Nothing is spent twice, but the player's answer is lost. Keep the answer until a delivery
   does write, and add the case to `test-day-3-mesa`.
2. `mesaTrouble` reads `{Raiding: .55, ...}[ledger.feud]`. Look the feud up with `Object.hasOwn`, so that a damaged
   save whose feud is a word such as "constructor" gets the default chance and `namedThrow` does not throw.
3. With `story-day-3` on, Day 3's close now burns two embers when extra heat is running and pays the learner's
   routine on night 3, as the earlier leftovers asked. No change wanted; Day 4's close does the same.

*Not Mesa's fault, and not for this card unless Claude writes so here:* the browser scenario `open-apprentice-run`
fails alone on `integration/wasteland` without Mesa (no talk opens at dusk for "Shall we bank the hearth?"). It
passed on 3 December. Claude is tracing which merge since last night's check broke it.

*Owed by Claude, holding nothing:* Mesa by hand on Easy and Medium with sound, the crossing with Bess, all three
radio answers, and the three original roads on Medium.

**16:02, 5 December 2026 (Claude): start this card from `integration/wasteland` after the raid's walking fix is
merged.** Played by hand, the raiders of `NIGHTS-RAID` stand still once the nearest lamp is out. The fix is the
first hand-over of `NIGHT-5-GATE`, handed back alone. Day 4's night is that raid, so it is not judged before then.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: the day is seen and driven in a real browser.
**Session:** the session that built `DAY-3-MESA`, starting from that merge. It is the last card of the line
"Five Cold Nights, the days".
**Design:** [Five Cold Nights](../../story/five-cold-nights.md), section 14 for every scene, line and choice, section 8
for the watchtower, section 5 for the surround, section 17 for the names.

Day 4, "Word gets round": the day with the most asking in it, one outing, the town's rule, and the first night the
Ash Men come over the wall. Thirteen embers are wanted and six are in the store. Nobody says that sum aloud. Every
line of dialogue is in section 14 and is spoken as written.

## What it builds

1. **The chapter's row** in `src/story/chapters.js`, for night 4, behind a new switch `story-day-4` (`dev`). Its files
   are its own: `src/world/jobs/day-4.js`, `day-4-rule.js`, `day-4-outing.js` and `src/story/scenes/day-4.js`, each
   under 450 lines.
2. **The gate at first light, and who is in the queue,** by the Word on the road: at 0 only Odessa, and Dot if she is
   a friend or was promised; at 1 or more Dot with her van; at 2 or more Miss Quill and Bo; at 3 or more the line of
   families with their bedding.
3. **The five asks,** each with its free questions, its answers, what is plain to see and what is kept out of sight:
   Dot and the pies; Miss Quill and Bo; Odessa and the plate on Bess (two embers, and every later run brings home
   about one ember more, and Bess is slower for the weight); the woodpile, burned or built with; and the ships,
   whose promise falls due tonight.
4. **One outing of three,** and the day has room for one:
   - **The ships, by car with the pot, about four minutes:** two embers in the pot, north by the ships' road, riders
     by the feud. The surround can happen on this road.
   - **The tower, by truck and crane, about five minutes:** the flatbed to the Boneyard, four girders loaded, a slow
     drive home because a girder that slides off is a girder to go back for, then the crane worked by hand to stand
     the frame up, with the cue `story.tower.raised`. Three places it can stand: the open west side of the fence,
     the Wash, the rise above the bridge. It needs a keeper from the ledger.
   - **A second gas run,** by Day 3's roads, through the tunnel if it is open and with the plate if Bess is plated.
   - **A friend who owes the player can do one more outing** in the player's place, and that spends what was owed.
     Dace as a runner, or the Walkers, can carry the pot to the ships: slower, and whether it arrives is a named
     throw weighted by the feud.
5. **The town's rule,** when the named askers are answered: fire for work, fire for anyone, or fire for Tin Town,
   each with what section 14 says it does to the hearth, the fence and the Word on the road, and the cue
   `story.rule.shouted`. Nobody says what the rule has done until the fifth night.
6. **After dark:** the player chooses which lamps to light, and the night is `NIGHTS-RAID`, called with this day's
   ledger. Then its close banks night 4.
7. **The ways to lose,** each as section 14 writes it: the store raided, every lamp dark at dawn, a promise broken to
   the ships or to Dot and said to the player's face, a tower with no keeper burned, girders left on the road, the
   ships' embers handed down at a surround.
8. **The ledger,** by the names of section 17.

## Settled here

- **Reuse before building.** The flatbed and its load come from Home Ground (`src/world/open/home-rule.js`, the
  flatbed outing and the tower load), and the crane is Tin Town's forge crane (`src/world/forge-look.js`). The pot
  and its drive are Night 1's (`src/world/jobs/night-1-rule.js`). The hearth's faster burning uses the ledger's
  facts that already exist (`shareHearth`, `extraHeatFrom`). Say in the change note what was reused.
- **Day 4 does not read the switch `home-ground`.** It calls the flatbed's and the crane's rules directly.
- **A pie each morning** is one line at the next dawn and one Wary word mended, chosen by the player. It needs no
  new screen.
- **People without a rebuilt body** use what `src/world/cast.js` gives today. The bodies come from
  `PEOPLE-REBUILD-LATER-NIGHTS`, and the switch stays off until they are in.
- If anything here would change the shape of a save, stop and say so in the change note.

## Checks

New `tools/test-day-4.mjs`: the queue at each Word on the road, each answer of each ask and its writes, each outing
and each way it goes wrong, a friend doing one outing in the player's place, each rule and what it does on the next
two nights, the promise to the ships kept and broken, the raid called with the right count and the right things
said aloud, the close's count, and the same seed giving the same day twice. New browser scenario
`tools/scenarios/story-day-4.mjs` with memory-only storage: the queue with the line, Miss Quill and Bo, the girders
on the flatbed, the frame standing on the crane, the ships' road, Auntie Solder sitting at the hearth, the lamps
chosen.

Also `test-day-3`, `test-town-raid`, `test-home-ground`, `test-run-gas`, `test-night-1.mjs`, `test-story-chapters`,
`test-story-ledger`, `test-open-state`, `test-mission-board`, `test-p4-audio`, `test-sound-bank`, and, because a
switch is added, `test-feature-flags`, `test-preview-launcher`, `test-course-kit`, `test-review-evidence`. The four
guards and `npm run build`.

Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

## For Claude to run

The scenario in a real browser. Then the whole day by hand on Medium with sound, three times: once for each outing
and each rule, ending in the raid.
