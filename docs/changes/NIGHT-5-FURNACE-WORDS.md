# NIGHT-5-FURNACE-WORDS

Status: ready to merge

Night 5's furnace fight now tells the player what is at stake before it, counts Bess's falls as they happen, says at once when
the fire is lost and what comes next, and says the move from the road to Tin Town (and back) over a cut. No rule, number,
save, pay or money changes: Moss only reads the furnace. No switch.

## What the first-cut drive found, and what is true

- **Nothing said the stakes.** The road lines were Moss's "falling behind" and "riders on Bess" and nothing else. The furnace has
  always burnt out its coal on Bess's third fall (`spentAfterRests: 3`); after that no door begins to stoke, so with the doors
  not all broken it can never be stopped. That is what the Director's card calls "the fire is lost": `fights.road.stopped` is
  false, "bank his fire" is never offered, and the cold night cannot happen.
- **The move.** It is meant, and it was not 5 km. The last night has two fronts (Cinder: "who is going to hold the one you
  leave?"). The road step ends when Bess reaches the gate; the chapter then begins the other front, and the town raid is
  fought on foot, so the player is put at the hearth (about 100 m from the gate). The 5 km in the drive's note ends at (543, 192),
  which is where a job with no car start puts the car, so it was most likely the car's spot read after the fighter was put on foot;
  I could not reproduce a car moved 5 km. With the town first, the
  other way is a real move: the car is put at the start of the East Road, 1.8 km west of the gate. Both moves had no word and no
  cut: the picture jumped.

## What a player now sees

All of these are Moss over the radio, whole sentences, on the screen as captions. (There are no recorded voice clips for the
road watch lines either; this follows them.)

| When | Moss says |
|---|---|
| The furnace comes out | "The furnace is coming up behind Bess." then "Bess can only go down three times, and after the third the furnace burns out its coal, so then you can't stop it or take its fire home." |
| Bess's first fall | "Bess has gone down once, so she can go down twice more before his fire is lost." |
| Her second | "Bess has gone down twice, so one more fall and his fire is lost." |
| Her third | "Bess has gone down a third time, so the furnace has burned out its coal and his fire is lost." then, with the road first, "Take Bess on to the gate, because you are needed on foot in Tin Town as soon as she is there." (with the town first: "...because the night ends there.") The furnace's own fire-out cue sounds with it. |
| Her third, with the last door still stoking or glowing | "...the furnace is burning out, but its last door is still open, so break it now or his fire is lost." If that door shuts unbroken: "The last door has shut, so the furnace has burned out its coal and his fire is lost." and the same "what next" line. |
| The road ends, the town is next | A short scene at the hearth (`last-gate`): "Bess is through the gate, so you are on foot at the hearth now, and the raiders are coming over the wall." The player is put on foot there while it plays, and the raid begins after it. |
| The raid ends, the road is next | A short scene on the East Road (`last-to-road`), the camera on Bess: "That is Tin Town done, so get into the car, because Bess is waiting on the East Road and the furnace is coming up behind her." The car is put at the road's start while it plays. |

The words are in `src/world/jobs/night-5-furnace-words.js` (and Night 5's `captions`); the two scenes are `toTown` and `toRoad`
in `src/story/scenes/night-5.js`; the steps are made in `beginFight` in `src/world/jobs/night-5-last.js`. A fall is spoken only
on the last road, only once the furnace is out (a fall before that is the riders' doing and burns none of its coal).

## Is Medium fair? (from a player's side)

The numbers, from the sim driver (`tools/night-5-furnace-driver.mjs`, which plays at 60 inputs a second):

- Easy: first door at 32 s after the furnace comes out, no falls. Medium: doors at about 23, 62 and 91 s, one fall. Hard: two falls.
- Variants of the driver (a wide, slow-steering one; a tight one; one that notices riders late) all win Medium, with two falls
  (doors at about 21 to 24 s, then 70 to 83 s, then 100 to 111 s). So a continuous, careful but clumsy driver has one fall to spare.
- A door glows 4.5 s in each 11.5 (6 s stoke, 4.5 s glow, 3 s shut), and once the furnace is on her Bess burns at 4 a second, so a life lasts about 25 s.
  The first door is the hard one: it must be broken in the first life's first 25 s, and a missed glow costs 11.5 s, which is
  nearly half a life. The first-cut drive's script, which steers in 140 to 240 ms bursts, took all three falls for two doors.

My view: nothing in the numbers should change before Kyle drives it. The margin is real but thin, and the thing that made it feel
unfair was that the player did not know there was a budget; this card fixes that. If Kyle's own drive still finds the first door
too hard, the levers, smallest first, are: show the next-door arrow on Medium as Easy does (it is Easy-only today, so a Medium
player has no sign of which door is next except the furnace itself); lengthen Medium's glow from 4.5 to 5.5 s; or allow a fourth
fall (`spentAfterRests: 4`). Each is a one-number change in `fieldBattleJob` (src/world/jobs/gas-run.js).

## Checks

The new suite `tools/test-night-5-furnace-words.mjs` reads every line (a whole sentence of Moss's, one job, held long enough to be read) and
plays the fight in a real Duel: the furnace comes out, Bess is put down three times, and the screen is checked line by line, for the road first and the town first.
`tools/test-night-5-last.mjs` now expects the two new steps and checks that the road ends with the player put on foot at the hearth, and that the town's end puts the car at
the road's start. The furnace's sim driver test is unchanged and passes on all three difficulties; the debug line left in the driver by SOLID-BY-DEFAULT is removed.

On the branch, with `integration/wasteland` (batch 47) merged: the four guards pass (`core` 804, replays 306, combat replays 12, world composition 65), `npm run build` passes,
`test-old-smoke`, `test-walk-solids`, `test-field-battle`, `test-job-solids`, `test-test-runner` and `test-repo-hygiene` pass, and the lane's other suites pass. One lane suite, `test-full-check`, fails
here on `spawnSync pwsh ENOENT`: it makes a temporary copy with PowerShell, which this Linux cloud box does not have, so it is an environment limit and not this card's; the laptop runs it.
Left to the night, as the lane reported: test-convoy-tanker-art, test-night-1-easy, test-night-2, test-opponents, test-radio-holdout-home, test-radio-home.

## Left over

- `story-night-5` (Claude's scene) and a hand drive of the two moves and the three falls: the scene scenarios time out in this
  cloud container, so they are owed on the laptop. The two new scenes use the same pieces as `last-stand` and `cold-surround`.
- Recorded voice for the road watch and these lines (none exists for either).
