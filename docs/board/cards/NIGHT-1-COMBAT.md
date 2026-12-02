# NIGHT-1-COMBAT

The short board entry controls current state, ownership, dependencies and locks.

**For Codex's cloud** (Kyle, 1 December 2026: cards go to Codex's cloud, not laptop lanes, so the laptop stays free for play): build on `codex/<card>` from `origin/integration/wasteland` and open a pull request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). List the browser scenarios and laptop-only checks under "For Claude to run"; Claude runs them at the merge.

Codex's card (Sol: combat rules). Kyle, 1 December 2026, playing Night 1: "the crossbow does not hit its target. It just
shoots off into the distance, into the air ... when I drive up to the bridge, I can't blow up the barricades, nor can I
blow up the cars that are waiting for me on the other side. The weapons don't cause any damage ... It appears once I
crossed the girder bridge, the adversaries kind of stop to block me, but they don't really do anything. They don't
chase." And: firing the crossbow as he entered Tin Town played a voice line, something like "keep your wheels on the
road". Behind `story-choices` (rule 23), in the open Scablands world job.

1. **Find the causes before changing anything:** why the car's weapons (the crossbow first, then each weapon in the
   player's loadout) fly over targets in the Scablands world job when they hit in races (aim height against the land's
   ground, the target list the world job gives the weapons, or the targets' bodies), and why the bridge's barricades and
   the riders' cars take no damage. Write each cause on the card.
2. **Weapons work in the world job as in races:** they aim at and hit the riders, their cars and anything breakable on
   the way (the bridge's barricades and fences that the design lets him break), and deal the same damage.
3. **The riders fight:** after the bridge, riders who block also chase, ram and shoot by the riders' existing rules,
   and give up or are wrecked as they do in NIGHT-1-BRIDGE-CHOICE's fight. No rider stands still in his way doing
   nothing.
4. **The voice line:** find which cue played when the crossbow fired in Tin Town and why; a weapon fires only its own
   sound, and voice lines play only for their own events.

5. **Risk on every road**, as the design now says (`docs/story/five-cold-nights.md` section 13, "Risk on every road",
   Kyle, 1 December): the East Road's two riders who follow from the bridge when the Ash Men are Raiding; the Wash's
   soft sand that bogs a car driven too hard, and the Ash scout on the rim who sees a fast car's dust; the Boneyard
   road's two scavengers on foot who come for the pot when the car slows among the wrecks. The note's and Cinder's
   danger says what each road holds; the feud's rise shows in one plain line at once. Easy about six in ten for each.
   Kyle: "there should always be risk, and right now there's no risk."
   The words that say a road is safe change with it, in `src/story/scenes/night-1.js`: Cinder's answer to "What is the
   Wash like?" ("Nobody watches it, so nobody will see you"), the Wash choice's two lines ("nobody will see me there"),
   and her Boneyard answer and choice line, which should name the scavengers. Keep each a plain, full sentence.

Keep NIGHT-1-BRIDGE-CHOICE's balance (Easy wins the break-out about 6 or 7 in 10): if working weapons make it easier,
retune the riders and report the numbers. The renderer never writes race state. Never weaken a test.

**Checks:** grow `tools/test-night-1.mjs` with each cause's fix proved without driving (a crossbow bolt hitting a rider
on the Scablands ground, barricade damage, riders chasing after the bridge, the crossbow's sound alone);
`test-night-1-easy` with the break-out's rate reported; every older suite naming the weapons in the world job
(`git grep -l "world-job" -- tools` that also name a weapon); `test-p4-audio`; the rule 23 small set; the build.

## Causes measured on the dispatched revision

- The crossing has two waiting job cars at 100 health and zero native opponents. The lock-on list is empty, so the crossbow launches straight at two metres above its sampled floor with no vertical correction. That is above the low bridge bank and can miss a descending road or a low vehicle. Native car sweeps and rockets also ask for the default surface, without selecting the actor's floor at a crossing.
- The bank supplies a segment and no radius. The generic projectile observer tests a radius, and the drive rule accepts only flame contacts. Bomb and cannon splash did not report bank damage.
- The waiting cars have no native combat participant, and the native road-fight hook runs only on the break-out branch. The normal crossing and the road beyond therefore have no continuing native pursuit.
- The crew voice router treats a weaponFired event as a crew-callout trigger. Rook's cue is crew.rook.callout, "Road is clear. Keep your wheels under you." The danger filter suppresses it by the bank and lets it through at Tin Town.
- The dispatch baseline won the Easy break-out in 7 of 10 child-pace drives.
- The harpoon and ordinary rocket pod originally launched level with the car. Mortar needed a native target. The flame path used a generic fence segment and marked every authored blocker burnable. The hand-drive ruling below supersedes damage to the two ash banks. They remain solid and stop direct shots.

## Claude answers

**2 December 2026: Claude's hand drive of the merged game** (Easy, two drives, the Wash planned and the East Road
taken, visible Chrome and real keys). What a player meets at the Girder Bridge, each with its measure. These join the
card's work as items 6 to 11. Items 6 and 8 are probably what Kyle met when he "couldn't blow up the barricades".

6. **"Burn the fence: get close and press 4" is said of ash banks that cannot burn.** `src/world/world-hud.js` (the
   `nearbyFence` line) shows it within 40 m of any barrier of a loaded pot step. Night 1's two banks
   (`night-1-ash-bank-0` and `-1` in `src/world/jobs/night-1.js`) are `burnable: false`. I held 4 against the first one
   for 1.5 seconds and nothing burned. Make the words and the bank agree. Claude's ruling: the banks are steered round,
   not burned, and the line names the open side ("An ash bank blocks the right side. Pass it on the left.").
7. **A talk that stops the car is counted as a crash.** Clinker's first talk stops the car where it is, and the pot's
   rule reads the speed lost in that step (`src/arena/modes/world-job.js`, `hitKmh` and `severeHit`:
   `worldJob.lastKmh` still holds the speed from before the talk). Arriving at 194 km/h: 6 lumps and 26 before the
   talk, 5 lumps and 4 after (120 heat on Easy). Arriving at about 60 km/h: 6 lumps and 45 before, 5 lumps and 100
   after (45 heat). A stop that the game makes for a talk takes nothing from the pot, at the bridge, at Dot's and
   anywhere else a talk starts from a moving car.
8. **Ash falls on the whole deck and nothing says so.** `stepBridgeAsh` (`src/world/jobs/ember-rule.js`) was written
   for Hot Delivery's river bed under the bridge. Night 1 calls it for the deck (`inBed: onBridge` in
   `src/world/jobs/night-1-rule.js`): every 2 seconds ash falls on one of three stretches that together cover the deck
   from 88 m before its middle to 53 m after it, across its full width, and a car under it loses 50 heat on any
   difficulty. Its warning event is dropped for Night 1. On the second drive, coasting at 25 to 45 km/h, the pot took
   five falls between the start of the deck and the second bank, and went from 5 lumps to 2. The top line said "Burn
   the fence" all the way. Risk at the bridge is wanted (item 5), but it must be one he can read and answer: Cinder
   says one plain line on the radio as the car comes onto the deck, each fall shows on the deck for a second before it
   lands, and a fall takes half as much on Easy. Report the Easy rate for the East Road after the change.
9. **The banks.** The first fills the right half of the deck at (3202.6, 324.3) and the second the left half at
   (3249.2, 271.5); each is 8 m wide, 4 m deep and 1.5 m high. The road's markers go round them, and NIGHT-1-MARKERS
   takes the moving ring away, so the bank itself must show the way. At 108 km/h I did not see the first one in time:
   the car stopped dead and lost a lump. At 24 km/h it reads as a low grey heap beside a falling grey column. Make each
   read as a solid heap from 80 m, with the open side plain to see. (The heap's look is Astra's work: name it in the
   change note for Claude to card if the rules land first.)
10. **"Tip half" with one lump left takes the whole pot.** The choice says "drive on with the rest". With 1 lump it
    left 0 and the night sent the car back to the yard. With one lump left Clinker takes none. His line: "There is
    only one lump in that pot. Keep it, and tell Tin Town who let you pass."
11. **"Press R to put the car back on the bridge. The pot keeps its lumps."** shows when the car has not left the
    bridge: straight after Clinker's first talk on both drives (the talk stops the car at (3118.2, 395.0), which is
    145.0 m from the deck's middle, the very limit in `onNight1Bridge`), and again on the drive back to the yard as the
    car drove off the bridge on purpose. Show it only when the car has fallen from the deck.

Fixed by Claude on the same day, so not for this card: Cinder's radio line at a road change and the heat warning were
set with `_callout`, which the world job's screen never draws, and now go to the caption queue (`_storyCallout`);
Night 1's talk camera stood at a fixed offset that showed the speaker's back, and now stands on the car's side of the
speaker (`talkCamera` in `src/world/jobs/night-1.js`).
