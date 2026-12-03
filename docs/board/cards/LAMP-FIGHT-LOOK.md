# LAMP-FIGHT-LOOK

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** no, a laptop lane: it has to be judged in pictures and by ear on the laptop.
**Order:** after `LAMP-FIGHT-RULE`. It opens `LAMP-PLAY`.
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 4, part 4a. Facts and file lists: [the audit of the same day](../audit-2026-12-03-player-actions.md).

Kyle on blood, 3 December 2026: "Having a little pool of blood, having a little bit of realism is not gore in an
unacceptable sense." Ash Men can be "blasted flat with a small pool of red, just like how we did that with animals".
Not fine: blood spurting, a cut face, limbs detached. Keep it about PG.

## Draw in code, with no model file

1. The brand's swing in the player's own view, and its arc.
2. The Ash Men walk. `src/onfoot-figures.js` never advances their walk steps today. Their legs move at the pace the
   rule gives.
3. The strike's wind-up, and the sack in flight from the thrower's hand to where it lands, with a puff of ash there.
4. A man struck down by the brand goes down flat with a small pool of red under him, after the animals' stain in
   `src/wildlife-view.js:23-71`. Nothing spurts and no body comes apart.
5. A lamp that is being smothered shows it: the flame gutters and the man's arms are over it. It reads from 20 m.
6. When the player is hurt, the screen's edge shows it for a moment, and the health that is left is shown while it
   is not full.

Name a cue in `src/sound-bank.js` for each new event: the swing, a strike that lands, a sack that lands, a man
going down, a lamp guttering. Write the browser scenario `look-night-1-lamp` with its row in `SCENARIO_AREAS`
(`tools/run-browser-scenarios.mjs`).

## Design home

`docs/ON_FOOT.md`, section "The fight": what each event looks and sounds like, and Kyle's mark for blood.

**Checks:** `test-onfoot-figures`, `test-night-1`, `test-wildlife-view`, `test-audio`, `test-browser-scenarios`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** the browser scenario `look-night-1-lamp`; listen to each new cue.
