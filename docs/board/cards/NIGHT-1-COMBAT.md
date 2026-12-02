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

## Claude answers
