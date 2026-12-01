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

The renderer never writes race state. Never weaken a test; a changed assertion goes in the change note with its reason.
Name a sound cue for anything added.

**Checks:** grow `tools/test-night-1.mjs`: no route ring drawn, the brazier circle's radius equals the stop radius and
shows only near it, the pot drawn on the car or in the hands at every step when on foot, stepping out near the gate
starts the carry; `test-night-1-easy`; the rule 23 small set; the build. For Claude to run: the `night-1-look` scenario.

## Claude answers
