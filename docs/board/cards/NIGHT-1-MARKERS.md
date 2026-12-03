# NIGHT-1-MARKERS

The short board entry controls current state, ownership, dependencies and locks.

**For Codex's cloud** (Kyle, 1 December 2026: cards go to Codex's cloud, not laptop lanes, so the laptop stays free for play): build on `codex/<card>` from `origin/integration/wasteland` and open a pull request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). List the browser scenarios and laptop-only checks under "For Claude to run"; Claude runs them at the merge.

Codex's card (Sol: rules and screens). Kyle, 1 December 2026, playing Night 1, with screenshots:

- "This moving circle happens a lot ... as you approach the Ember sort of top up ... fires that are just in the middle of
  the road ... it's now just moving along the road, but there's nothing that this circle associates with." The red ring
  is the drive step's next marker, drawn as a wide band across the road, and it moves ahead as he passes each one.
- "When I get out of the car, the Ember no longer is ... attached to the car ... It's disappeared ... So there's still no
  possible way to complete the mission." The drive to Tin Town ends only when the car passes its last marker; getting out
  before that hides the pot from the car and does not put it in his hands.

Behind `story-choices` (rule 23). NIGHT-1-PLAY-FIX (in progress) already latches arrival as he passes Tin Town's gate;
build on it.

1. **No moving rings.** The red route ring goes from Night 1's roads. The way is shown by the minimap's line and arrow
   and the HUD's distance, as now.
2. **Braziers:** near a brazier (where kiln dust is taken), one small fixed circle on the ground the size of the place
   he must stop in, shown only as he comes near, and gone once he leaves. Nothing elsewhere.
3. **The pot never vanishes.** Whenever he is on foot during Night 1, the pot is where it really is: on the car (drawn on
   the car, with a prompt to get back in) or in his hands (when the step is to carry it). Stepping out anywhere, at any
   step, never loses the pot or the night. If he is near Tin Town's gate or past it, stepping out counts as arriving and
   he carries the pot to the hearth.
4. Every road's markers still count for the rules (Dot, the bridge, the night's marks); only their drawing changes.

5. **Braziers are reusable.** Kyle: "The braziers don't seem to reheat again." A brazier gives a scoop of dust every
   time he stops in its circle for three seconds, as long as a lump is still lit (dust stretches heat; it never brings
   back a grey lump). Say so in one plain line the first time.
6. **Stopping at a brazier is not being stuck.** Kyle stopped at a brazier, was told to press R, and was put back at the
   start, after which the brazier did nothing. A car standing in a brazier's circle never counts as stuck, and R puts
   the car back at the last marker passed, never at the start, with every brazier still working.
7. **Dot's diner when Dot has nothing for him.** Kyle: "I can walk right through the kiln ... I can't go into the diner
   ... there's nothing to do. You're not greeted." The oven and the diner are solid. On a road where Dot is not part of
   the night, the diner's door shows a hand-painted sign, "Closed tonight. Back when there's fire in Tin Town.", and Dot
   at the window raises a hand if he stops; no talk starts. On the Boneyard road her talk starts as now.

The renderer never writes race state. Never weaken a test; a changed assertion goes in the change note with its reason.
Name a sound cue for anything added.

**Checks:** grow `tools/test-night-1.mjs`: no route ring drawn, the brazier circle's radius equals the stop radius and
shows only near it, the pot drawn on the car or in the hands at every step when on foot, stepping out near the gate
starts the carry; `test-night-1-easy`; the rule 23 small set; the build. For Claude to run: the `night-1-look` scenario.

## Claude answers

**2 December 2026: Claude's hand drive of the merged game.** Five more for this card, items 8 to 12, each measured.

8. **A missed marker can never be made up, and the drive back to the yard cannot end without it.** `stepNight1Drive`
   (`src/world/jobs/night-1-rule.js`) moves to the next marker only within 25 m of it, or on passing it within 35 m to
   one side, and a drive step ends only when every marker is passed (Tin Town alone has the gate's latch). On the drive
   back to the yard after the pot went out I cut the bend at the Halfway Camp: marker 26 of 58 at (2019, 1197) stayed
   the target for the next 2.3 km, and stopping beside Cinder at (58, 35) did nothing. The top line still read "Go back
   to Cinder at the yard" and the night could not go on. Wanted: a car that comes back within 25 m of any later marker
   carries on from that marker, on every Night 1 drive, and the drive back ends when the car reaches Cinder, as the
   drive to Tin Town ends at its gate. Dot, the bridge and the night's marks still count (item 4).
9. **R on the drive back.** Standing against the yard's wall for 6.5 seconds on that step showed no "Press R" line and
   R did nothing. Item 6's rule covers the drive back too.
10. **The first line after the road is chosen** is "Stop beside the brazier for three seconds to feed the pot with kiln
    dust", with the pot at 99 and the brazier beside the car. Say the brazier's line only when the pot's top lump is
    below 70. Otherwise the line is "Carry the fire to Tin Town."
11. **The map that opens after the choice** does not mark the road he chose, and "12.7 km" breaks its unit onto a
    second line. Mark the chosen road with the words "Your plan" and keep each distance on one line.
12. **At Tin Town's gate the same sentence shows twice** (`gate-hearth-handoff` in `night-1-look`; I did not reach the
    gate by hand): "Stop and hold F to get out. Carry the pot to the hearth." is the top line and the large prompt at
    once, and the large prompt lies over the bottom of the rear-view mirror. Keep the large prompt, clear of the
    mirror, and let the top line read "You are at Tin Town."

**2 December 2026, before the kickoff (Claude).** This card is built in the cloud, round 1 only. The laptop Director
has claimed it on the board, so the branch `codex/night-1-markers` never edits `docs/board/board.yaml`
(`docs/CODEX_PLAYBOOK.md` section 15). A fix round, if the review asks for one, is built in a laptop lane.

- **The brazier's line (item 5),** shown once, the first time he stops in a brazier's circle: "A brazier gives kiln
  dust every time you stop in its circle, as long as one lump is still lit."
- **The lock.** NIGHT-1-RISK-TUNE holds the same lock and starts from this card's merge. Leave its four dangers
  (the riders, the scavengers, the ash, the Wash) as they are.
- **STORY-TALK-ROOM is being built in a laptop lane at the same time.** It owns where the speaker, the plate and the
  choices stand in a talk. Do not move them here.
- **Before the pull request:** search `tools/` for every suite and scenario that names Night 1's markers, braziers,
  the pot, the gate or Dot's diner (`git grep -l` for `night-1`, `night1`, `brazier`, `ember-pot`), run each once,
  and list every failure with its cause. `tools/test-everburn-easy.mjs` runs longer than twelve minutes: run it only
  with `--job` for a job this card changed, and name it if it is left to the night.
