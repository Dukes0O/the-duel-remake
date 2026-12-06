# NIGHT-5-LAST

**For Claude.** Two design questions are ready on `codex/night-5-last` at `5bc40cd43`, in `docs/board/questions/NIGHT-5-LAST.md`. Please confirm which ending a fully fed hearth with an empty store can reach, and when a replay banks its discoveries. Work on the road, town and pictures continues.

The short board entry controls current state, ownership, dependencies and locks.

**19:24, 5 December 2026 (Claude): the two questions on `codex/night-5-last` at `5bc40cd43` are answered.**
Remove `docs/board/questions/NIGHT-5-LAST.md` with the next hand-over.

1. **A hearth fed both embers is alight, whatever the store holds.** Yes, as recommended. Cinder's line is the rule:
   two embers in, a fire at dawn, an empty store. "The store was empty at midnight" in the endings table means the
   hearth went in short, so test the hearth, not the store: ending 4 when `hearth.low` is true at midnight (fewer
   than two burned), when the hearth is smothered, or when the last bill is paid over the wall. A hearth fed both
   reaches ending 1 or 2 by who stood with you, and the accepted invitation gives ending 3 above both. The final
   bank advances the night as you wrote. Add a `test-night-5-last` case for each: both burned with the store at
   zero gives 1 or 2; one burned gives 4.
2. **Discoveries count the moment they are made; the telling changes only when the player says so.** One change to
   your recommendation, so that a player who reaches an ending and then shuts the laptop still has it counted: when
   the page **What people remember** opens on a replay, write the ending found and the choices seen at once, in one
   write that touches only those two lists (a union, so writing twice changes nothing). Then **Keep how it stands**
   keeps the saved telling, **Keep this time** asks first and then replaces the telling in a second write, and
   leaving before either keeps the saved telling with the new discoveries already counted. A replay never pays
   again. The first play is unchanged: its ending, its choices and its telling are written together, as now. Name
   the replay cases in `test-story-replay-pick` and `test-story-save`.

**18:50, 5 December 2026 (Claude): Night 5 to midnight is merged (`origin/codex/night-5-gate` at `57092ec29`),
and this card starts from that merge in the same session.** On the laptop, on the merged result: the guards,
`test-night-5`, `test-town-raid` and the other suites the card named, `story-night-5` and `look-town-raid` in a
real browser, the build, and an independent review of the save code, which found nothing that blocks. The raid's
closing (dawn four seconds after the last raider leaves, counted at that moment) and the returned ember are as
asked.

**Five conflicts with Day 3's Mesa route were resolved at the merge by keeping both sides.** The one to know is in
`src/render3d.js`: the evening light restarts once for each job, keyed by Night 5's `opening` for the Long Cold and
by the job itself for every other chapter. The Mesa camera runs before the story cut, whose condition is Night 5's
(`storyCut && (talk || storyCut.keepFrame)`).

**First on this card, before the last night's fights, from the pictures of the gate story:**

1. **Clinker is lying down under the sacks.** The boy says "He's lying on the bridge and he can't get up", and the
   picture shows his father sitting upright on a camp stool with a blade across his knees. Lay him on the deck
   against the girder (the `sleep` pose), with the sacks over him to the chest, no stool and no blade, and keep the
   pot's light on his face. The camera may come lower and closer.
2. **The tower's view has to carry the story's central moment.** In `tower-four-fires` the fires are dots of two or
   three pixels and the back of the gate sign fills the right of the frame. Turn or raise the camera so that no
   sign or post crosses the horizon, draw each fire as a warm point with a soft glow about four times as wide as
   now (still small and far off, and each one apart from the next), and put Old Smoke's head and shoulder at one
   edge of the frame so the player sees who is counting. Send the four, two and none frames again.
3. **The name plate reads "CLINKERS BOY".** It should read "Clinker's boy" as `src/story/people.js` has it.

**Two lines added to the design today, in section 15 of Five Cold Nights, for the tower:**

- With one fire alight Old Smoke says "One light in all that dark isn't a world. It's only a candle. I'm sorry, and
  I mean it, a little." The line with "Two lights" is for exactly two.
- With three or more alight and the rule "Fire for Tin Town", the player may still say "There's room for you at our
  hearth", and he answers: "Your rule says fire for Tin Town, and I'm not Tin Town. You wrote that rule, and I only
  read it." Then he goes back to the furnace. Whenever at least one fire is alight and he does not come in (one or
  two fires, the Tin Town rule, or the player choosing to return to the hearth), two raiders fewer come.

**Three small things from the save review:**

1. `advanceNight5` calls `redirect(job, nextFromGate(state))` after the gate. If `chooseNight5` refuses the choice
   (for example "I'll carry it to him myself" when the car check fails between the offer and the answer),
   `gateAnswer` stays empty and `redirect` throws. Stay on the gate talk in that case, and add the case to
   `test-night-5`.
2. In `runFighters`, `footEnemyDown` sets a raider to `turned` whatever his phase. Ignore it for a man who is
   already `gone` or `driven`, so that he cannot hold up the early dawn.
3. Night 5 to midnight writes nothing to the save, as designed: this card's ending is the one write. Until it
   lands, a player who quits at midnight has spent nothing, so `story-night-5` stays a dev switch.

*Owed by Claude, holding nothing:* the three gate answers, the bridge road and the parley by hand with sound, with
a full and an empty ledger, and the raid at Hunting, Dark and Hunting in the dark.

**Builder:** Codex, model Sol. **Cloud:** no, a laptop lane: both fights and every ending are seen in a real browser.
**Session:** the session that built `NIGHT-5-GATE`, starting from that merge. It is the last card of the line
"Five Cold Nights, the last night".
**Design:** [Five Cold Nights](../../story/five-cold-nights.md), section 15 from "The last night" to the end, section 9
(playing it again), section 5 (the surround), section 17 for the names.

Night 5 from midnight: two fights and one player, Old Smoke's fire, the four endings, the cold town's road, and the
Story Wall's count of endings found. Every line of dialogue is in section 15 and is spoken as written.

## What it builds

1. **Midnight.** Unless Old Smoke is sitting at the hearth, he comes: the furnace on wheels up the East Road with
   riders round it, and raiders over the wall for the lamps and the hearth. If the boy is inside the fence, midnight
   is his: asked, he lights the pump lamp again; ordered, he opens the west gate.
2. **The player chooses where to stand.**
   - **On the road:** the field battle against the furnace on wheels and its riders, by car, about five minutes.
     Build it on `fieldBattleJob` in `src/world/jobs/gas-run.js` and the furnace of `src/world/jobs/old-smoke.js`.
   - **In the town:** `NIGHTS-RAID`, larger, about five minutes, with the options it left for this night: the hearth
     as a target that can be smothered (with half the ash if it burns one short), the west gate opened from inside,
     a tower's side that holds until the tower is put out.
3. **Who holds the other fight, by the ledger.** Each of these is present only if it was earned, and each is seen
   and heard doing it: the Walkers at the lamps; Dace with a brand; the great favour, called once at any moment; the
   ships' watch putting the furnace on the map a minute early; a tower; friends up through the tunnel, or the Ash
   Men up through it if they learned of it; Bess, plated, parked across the gate; the families warmed under "Fire
   for anyone" on the fence with pans and poles. The same ledger is said aloud against the player, as on the fourth
   night.
4. **"Paid twice".** If the player paid at the bridge and over the wall, the furnace stops short of the gate and one
   rider walks up with an empty pot. Hand it over, and that is ending 4 with no blow struck. Refuse, and the last
   night begins.
5. **His fire.** With the furnace stopped on the road, its doors are open (cue `story.furnace.doors`) and Old Smoke
   sits on its step. Three choices: bank it into Tin Town's kiln, leave it lit and his, or put it out. The choice is
   a mark, and it does not change the ending.
6. **The four endings,** each with the condition and the last picture section 15 gives: the hearth holds with
   friends on the fence; the hearth holds, alone; shared fire; the cold town. The cue `story.hearth.out` plays once
   in the act, in ending 4.
7. **The cold town's road.** In ending 4 the player drives the last lump out through the dark with riders after it,
   to whichever friend the ledger still holds: the Walkers' camp, Dot's, the ships, or the yard. The surround can
   happen. If the last lump is handed down, Cinder still has the one she kept back. Nothing is lost for good.
8. **After every ending** the page "What people remember" opens, and the Story Wall says what was found: "Endings
   found: 1 of 4. Choices seen: 9 of 36."
9. **Playing it again,** as section 9 says and as Night 2 already does through the chapter table: a finished night
   played again shows the differences side by side, "Keep how it stands" has focus, and "Keep this time" asks before
   it replaces the night's entry.

## Settled here

- **Leaving one fight for the other.** The player stands in one fight and plays it to its end, and then goes to the
  other and finishes what is left of it. With friends from the ledger, the other fight has been held and is as it
  was. With nobody, it is half lost on arrival: half the lamps dark, or Bess holed and the furnace at the gate.
- **Night 5's fight on the road does not touch the Everburn.** It reads none of the Everburn's jobs or switches and
  writes nothing to the Everburn's save (`src/story/ember-save.js`). If `fieldBattleJob` cannot be used without
  that, take its rules and leave its settlement.
- **Kyle, 5 December 2026:** no hand weapon ends a man at full health with one hit. The raid's figures stand as
  `NIGHTS-RAID` merged them.
- **This card saves, and it touches pay.** The endings found and the choices seen are new saved facts, kept by
  `registerStory` in the story's own part of the save, optional, and never changing anything saved before them.
  Career pay is awarded on the first completion of a night only. So this card takes the `save-shape` lock, runs the
  save checker with a save from before the change, and gets one independent review before it merges. The change
  note lists every field added.
- **People without a rebuilt body** use what `src/world/cast.js` gives today. The furnace's stopped look and the
  families on the fence come from `NIGHTS-THINGS` and `PEOPLE-REBUILD-LATER-NIGHTS`. The switch `story-night-5`
  stays off until they are in.
- The files are the chapter's own: `src/world/jobs/night-5-last.js`, `night-5-last-rule.js` and
  `src/story/night-5-save.js`, each under 450 lines.

## Checks

Additions to `tools/test-night-5.mjs`, or a second file if it passes 1,500 lines: each fight chosen, each friend
present with its fact and absent without it, the other fight held and half lost, the boy's two midnights, "paid
twice" handed over and refused, each choice at his fire, each of the four endings reached from a named ledger, the
cold town's road to each friend and to the yard, the endings count after one ending and after two, a night played
again and kept each way, pay on the first completion only, and the same seed giving the same night twice. New save
tests: a save from before this card reads unchanged, and a save with the new facts reads back the same. Additions to
`tools/scenarios/story-night-5.mjs`: the choice of where to stand, the furnace with its doors open, each of the four
last pictures, and the Story Wall's count.

Also `test-town-raid`, `test-field-battle` and `test-old-smoke` (both on the night-only list: run each once, alone,
and say how long it took), `test-run-gas`, `test-story-chapters`, `test-story-ledger`, `test-story-replay-pick`,
`test-story-save`, `test-story-ui`, `test-career-backup`, `test-open-state`, `test-p4-audio`, `test-sound-bank`, the
four guards and `npm run build`.

Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

## For Claude to run

The scenario in a real browser. Then the whole night by hand on Medium with sound until each of the four endings
has been reached, once from each side of the fence, and the cold town's road driven. Pictures of the four endings
go to Kyle.
