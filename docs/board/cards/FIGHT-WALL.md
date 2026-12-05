# FIGHT-WALL

The short board entry controls current state, ownership, dependencies and locks.

## Merged; last items for the same session (Claude, 5 December 2026, 07:52)

Pull request 200 at `784297142` is merged. One rule now moves, strikes and fells the searchers of the open land's
stands, `missionAsh` is gone, and Night 2 lends the Wash flamer when the player steps out of the car, which is
accepted. On the laptop: the guards, 24 more suites and the build passed, with `open-runaway`,
`look-night-2-fight`, `look-night-1-lamp` and `story-night-2` in a real browser. The card stays open for these, on
the same branch from current `integration/wasteland`, in one hand-over:

1. **`story-night-2` stopped once on a busy laptop** ("Runtime.evaluate timed out") and passed when run alone.
   Its page function `advanceChase` steps up to 240 seconds of the chase inside one call. Cut it into calls of a
   few seconds each, waited on between, so that the night check's three browsers at once cannot time it out.
2. **The balance figures say too little.** The note gives 97 of 100 and then 93 of 100 on Easy, Medium and Hard
   alike, from a scripted player who never misses, with no figure from before the change and no assertion. Say in
   the note what differs between the three levels at a stand, or that nothing does and why, and pin the measured
   share in a test with a range, as the town fight's balance does.
3. `tools/fight-wall-balance.mjs` line 47 still handles a `missionAsh` request, which no longer exists. Remove it.
4. **A searcher driven out by the hand flamer makes no sound.** Give the retreat the cue the brand's does, or say
   in the note which cue plays.
5. The change note uses long dashes after its bold labels. Use plain punctuation (a colon).

Owed by Claude, on `FIGHT-HIT-PLAY`: Runaway's stand at the west gap played by hand on Medium.

**Builder:** Codex, model Sol. **Cloud:** yes: rules and their node tests.
**Session:** the one that built `FIGHT-NIGHT-2` and `FIGHT-NIGHT-2-REST`, which knows the fight rule and the arena's
brand code (`docs/board/next-run.md`, "One session for each line of work"). No new session.
**Order:** after `FIGHT-NIGHT-2-REST` and `FIGHT-EVERBURN-TOWN`, which holds the same lock on the laptop.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 4, part 4b: one rule moves, strikes
and fells every opponent on foot.

**For Codex's cloud:** build on `codex/fight-wall` from `origin/integration/wasteland` and open a pull request into
`integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). A cloud cannot run Blender or a browser: list those
under "For Claude to run".

## Claude answers (4 December 2026, 22:28): the card is cut again

Codex measured at `1ea7f0e0e` and asked which fight this card means (pull request 200). Codex was right and the card
was wrong. Ratchet's wall has no fight on foot: its own-door escape sends `wallTownFightHook`, which nothing hears,
and the guards notice, follow and capture by the town's rules. That fight belongs to `STORY-TUNNEL-RAID`, in a slice
that waits for Kyle, and it will use the shared rule from its first day. Leave the hook as it is.

The fight that is played today and is not on the shared rule is the open land's `defend` mission. One storyline
uses it now, Runaway's `runaway/the-wall-fight` at Tin Town's west gap, and five storylines of the second shelf name
it (The long haul, The ash wagon, The Hangar, Whose tools, The beacon). So this card converts the kind once, before
they are brought in.

**What it does today** (Codex's measure): any man within 2.2 m sends `missionAsh` every 1.5 seconds, which takes 25
health from the player with nothing to see coming. A hot swing within the brand's reach sends the man home at once.
His health never changes.

## First, from the review of FIGHT-NIGHT-2-REST (23:04, 4 December 2026)

`FIGHT-NIGHT-2-REST` merged (pull request 202 at `aea473451`) with no blocking fault. Its independent review left
these for the same session, each with a node test seen failing first:
1. **A knock-out at the Wash while the fight is undecided, on a night the Ash Men took the Walkers' camp.** The
   waking line says only "We did not drive the riders off at the Wash.", because the new branch returns before
   the check for the camp. Say both sentences.
2. **The loan at the Wash is made while the player is still in the car,** and the loan sets the crew to Cinder.
   Show in a test that the car's weapons, its HUD and its voice are what they were before the step, or make the
   loan at the moment he steps out.
3. Tests the review asked for: the undecided knock-out with the car wrecked (the tow and the new mark are both
   written), and a chase where no free cell with a path exists for the pursuer (say what the chase does then).
4. The last assertion of the weapon test compares a map that nothing writes to. Make it check something real, or
   remove it and say so in the change note.

## What to build

1. **The men of a `defend` mission are men of the shared fight** (`createFootFight` in
   `src/world/jobs/foot-fight-rule.js`): each walks, strikes at arm's length with the wind-up a player can see, takes
   the brand's damage and the difficulty's numbers, as at Night 1's lamp and in Night 2. One new row in the table of
   kinds, `ash-searcher`, starting at pace 3.2, health 40, reach 1.2, damage 20, and no throw.
2. **A man whose health is gone is driven out.** He turns and goes back the way he came, by the retreat the mission
   has today, and counts toward `drivenOutEndsIt`. He does not lie down here: the storyline's words are "Fire turns
   them, and when two are driven out the rest go." A Hand Flamer hit drives a man out at once, as it puts Night 2's
   scout down at once.
3. **`missionAsh` goes,** with its 25 health and its cue, from the kind and from `src/arena/modes/world-job.js`.
   The strikes of the shared rule take its place.
4. **Won and lost stay as they are:** won when `drivenOutEndsIt` men are driven out; lost when the player is knocked
   out, leaves his feet for the car, or the minutes run out. A knocked-out player sees "You are knocked out." and
   then the storyline's own lost scene. The Night's sentence about the night ending is not shown here.
5. **The loaned brand burns for the whole fight,** as now. `brandBurnsUntil` stays in the rule unused; the comment
   in `world-job.js` that says this card decides can say so.
6. **Keep it about as hard as it is.** Before changing anything, measure a scripted player who faces the nearest
   man and swings when he is in reach: 100 seeds on each of Easy, Medium and Hard, with four searchers and with six.
   Write the shares won in the change note. After the conversion measure again, and bring the new row's numbers
   (and nothing else in the table) so that Medium with four searchers is within ten wins in a hundred of the first
   measure and Easy is not below sixty. Claude judges the feel by hand afterwards.
7. **No new sound.** `FIGHT-NIGHT-2-LOOK` holds the sound table tonight. Use the cues the shared rule already
   sends, and list any cue that is wanted under "Cues owed" in the change note.

**Not in this card.** How the men look and fall. Ratchet. Any storyline's words. The other kinds of mission.

## Files and locks

`src/world/open/content/mission-kinds.js` (the `defend` kind only), `src/world/jobs/foot-fight-rule.js` (one row),
`src/arena/modes/world-job.js` (the `missionDefence` and `missionAsh` branches and the view they read), and their
tests. Lock `brand-rule`. The lines of the open Scablands add rows to `mission-kinds.js` tonight: change only the
`defend` kind, and merge `origin/integration/wasteland` before the last run of the checks.

## Checks

Each test seen failing first, in `tools/test-open-runaway.mjs` or a file of its own: a man walks and strikes by the
shared rule; two brand hits drive a man out and he retreats; a Hand Flamer hit drives him out at once; two driven
out wins and the rest go; a knock-out loses and leads to `taken`; no `missionAsh` is sent anywhere in `src/`. Then
`tools/test-open-missions.mjs`, `tools/test-fight-hit-feel.mjs`, `tools/test-night-1.mjs` and
`tools/test-night-2.mjs` by name with the extension (never the suite filters `night-1`, `everburn` or
`everburn-easy`), every older suite that names a file this card changes, the four guards once and `npm run build`
(rule 23). A test's assertions change only because this card changed what is true, and each one is listed in the
change note.

**For Claude to run.** The browser scenario `open-runaway`, and Runaway's fight at the west gap by
hand on Medium.
