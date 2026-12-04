# LAMP-SMOTHER-PLACE

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Astra. **Cloud:** no, a laptop lane: a browser has to prove it with pictures.
**Order:** after `LAMP-FIGHT-RULE` and `LAMP-FIGHT-LOOK`. It opens `LAMP-PLAY`, which opens Kyle's try (`LAMP-TRY`).
**Design:** [the plan of 3 December 2026](../plan-2026-12-03-foundations.md), step 4, "Two endings at Night 1's lamp". This card cures what Claude's hand play of the lamp found on 3 December 2026. All of it is behind `story-choices`.

## What the hand play measured

While the lamp smotherer puts the gate lamp out, the screen draws him pulled up on the lamp post with both hands
over the lantern (`src/onfoot-figures.js`, the `burner` pose: 0.49 m from the lantern). The fight goes on measuring
him at the place where he stopped walking, which was 1.6 m from the lamp in every play. The two places are about
1.1 m apart, and the player sees only the drawn one.

- The gate lamp is at (5983.00, 59.75). The smotherer stopped at (5981.40, 59.75).
- From (5983.46, 59.56) and then (5983.16, 59.29), on the hearth's side of the post, the player faced the drawn man
  at about a metre and swung the burning brand three times. His health stayed at 60 each time: the fight measured
  2.07 m, 2.07 m and 1.82 m, and the brand reaches 1.75 m. The lamp went out.
- From (5982.07, 59.12), 0.93 m from the place the fight measures, the view straight ahead was empty. A swing at
  that empty place took 20 of his health, and he struck the player twice (25 each) from it while he was drawn on
  the post with both hands on the lantern.
- A man brought down while he is on the post is drawn falling at the place where he had stopped walking, 1.1 m
  from where he was a moment before.

The hearth is on the far side of the post from the Ash Men's way in, so a player who runs straight from the hearth
meets the first case.

## Build (settled by Claude)

1. **One place.** At every moment of the fight the smotherer is drawn where the fight measures him. He walks to the
   foot of the post, to the spot the climb is drawn from, and the four seconds of smothering begin only when he
   stands there. The walk from where he stops today takes about a third of a second at his pace, so the lamp's
   timing stays as `LAMP-FIGHT-RULE` set it. If the post's own solid or the walking grid keeps him from that spot,
   move the spot the climb is drawn from out to where he can stand, and draw the climb from there. He is never
   moved by the drawing alone.
2. **The brand reaches him there.** A swing lands from any side when the player stands within the brand's reach of
   the place he is drawn and faces him, and misses from beyond it. The lamp post does not shield him.
3. **He falls where he is.** Brought down on the post, he falls at its foot, and his ground mark lies there.
4. **His strike is seen.** He still strikes a player who comes within his reach while he smothers, with the same
   damage and the same half-second warning. During that warning he is drawn taking one arm off the lantern and
   drawing it back, as he does on the ground. The other hand stays on the lantern, and the lamp goes on dimming.
5. **No change to the numbers.** Health, damage, reach, the four seconds and the two seconds stay as they are.
   Kyle's try decides whether they change.

## Proof

- `tools/test-night-1.mjs`: with the lamp lit and the smotherer smothering, the place the fight measures is within
  0.3 m of the place the figure is drawn, at the start, in the middle and at the end of the four seconds, and
  after he falls. A swing from 1.5 m on each of four sides of the post takes 20 of his health, and a swing from
  2.2 m takes none.
- `tools/scenarios/look-night-1-lamp.mjs`: two more pictures, each in the real game with its screens up. One is
  taken from the hearth's side of the post and one from the gate's side, each at 1.5 m with the player facing the
  smotherer on the post. Each asserts that the figure is in the picture (its drawn place projects inside the view)
  and that one swing takes 20 of his health. A third picture shows the wind-up of his strike on the post.

**Checks:** `test-night-1`, `test-night-1-easy`, `test-onfoot-figures`, `test-scablands-drawn-feet`, `test-everburn-job2`, `test-crew`, and the scenarios `look-night-1-lamp`, `night-1-look` and `onfoot-figures`. This card is behind an off switch (rule 23): run these, the four guards once and `npm run build`.
Every older suite that names what this card changes is brought up to date in the same card (`git grep -l` in
`tools/` on the changed files' names). A test's assertions change only because this card changed what is true, and
each one is listed in the change note.

**For Claude to run:** the scenario's new pictures, then the attacked route by hand from both sides of the post.
