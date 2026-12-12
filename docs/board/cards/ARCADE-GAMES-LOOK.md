# ARCADE-GAMES-LOOK

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Claude, laptop session, model Fable, effort high. A contractor: it ends when the card closes.

Kyle, 10 December 2026: "we should put some substantial effort into building out those games themselves", graphics
included. Raider Run and Junk Giant play well enough now; make them look finished. Raider Run: the cars, the raiders
and their bosses, shots, rockets, the fan, crates and pickups, explosions and wrecks, and the ground scrolling under it
all. Junk Giant: the giant and Big Henny, the buildings as they break, the street, the people and the sky. Draw in code
first (decisions.md "Art and sound"; the arcade kit in `arcade/kit/`); a model only where a shape needs one.

The two games are being changed by others now: Codex builds RAIDER-RUN-TWO-PLAYER (lock `arcade-raider-run`) and the
Arcade line builds ARCADE-JUNK-GIANT-FACE-WALL and the roof blow (lock `arcade-junk-giant`). So start with a look plan
for each game, `docs/board/looks/arcade-games-look/plan.md`, with test pictures made from standalone scenes that touch
no game file, and build each game's look only once its lock is free; the Director tells you when. Keep every rule,
number and save as it is: this card changes how the games look and nothing about how they play.

Hand back a look sheet per game, before and after, from the play camera, for the look judge, and keep each game above
its frame-time floor (`docs/ARCADE.md`). Checks: each game's suites, the arcade contract and cabinet suites, the guards
and the build; picture runs and `arcade-games` through `node tools/laptop-turn.mjs`, each under 20 minutes.

## Where it stands (10 December 2026)

The look plan is written: `docs/board/looks/arcade-games-look/plan.md`, with a before-and-after test sheet for each
game beside it (`look-1.jpg` Raider Run, `look-2.jpg` Junk Giant).

**Raider Run's look is built in the game**, on top of Codex's two-player round (`aeeb06318`): the painted lands and
their banks, the light, the shots, the blasts and wrecks, the crates and pickups. Its code is `look.js`, `ground.js`
and `look-fx.js` in `arcade/games/raider-run/`, called from `scene.js`; `rules.js` is not touched. The
before-and-after sheets from the play camera are `look-3.jpg` and `look-4.jpg`, for the look judge, whose verdict
was to merge with a round 2 for the raiders' shots. Round 2 (the shots drawn solid, a crimson ball in a black ring;
the wrecks' fire dimmed) is in `look-5.jpg` and `look-6.jpg`, and the look judge passed it (c/look-verdicts
29bdbdf0f): Raider Run's look is done. The change
note is `docs/changes/ARCADE-GAMES-LOOK.md`.

**Junk Giant's sky, light and street are built in the game.** The Director chose dusk for Tin Town, a red sunset for
Ratchet's Wall and stacks above the Giant's head (10 December; Kyle saw the choices and said "those are fine"). The
look is in `arcade/games/junk-giant/look.js` and `look-fx.js`, called from nine lines of `scene.js` that the roof
blow does not change. The look judge said merge (c/look-verdicts cc108f93a) and asked a round 2 for the far smoke,
which is drawn (`look-9.jpg`, `look-10.jpg`) and passed (7f3042b0e). Merge order, by the Director: the roof blow first, then this look.

**The Giant's pack and the monsters' light are built** (`3278526d3`), after the Director's word that the roof blow had
passed. The roof blow (`e4fe529d3`) is merged into this branch. The Giant carries a boiler with a firebox and two
smoking stacks above his head; cooler, darker air behind the buildings in play, a back light from the sun's side and a
glow behind each monster set the monsters apart from the town. Sheets `look-11.jpg` to `look-14.jpg` are with the
look judge. The guards, the arcade suites and the build pass; the real scene passed without a window on a scratch copy
with the scene mend.

**The Giant's limbs are spread on a wall** (`b9299465a`), on the Director's word after the look judge's note that his
near arm and both legs crowded together on the right edge. His far boot stands round the corner on the building's side
wall, his near boot steps out along the face and his near hand grips higher; all four still touch the building, and the
suite holds the spread. Sheets `look-15.jpg` and `look-16.jpg` are with the look judge. The guards, the arcade suites,
the build and the real scene (without a window, on a scratch copy with the scene mend) pass.

**The look judge passed the pack and the monsters' light** (c/look-verdicts a92d1723e) and asked a round 2 for the bonus
day's air, not held. That round is built (`de4cc53d6`): the bonus day's air is a pale warm gold, so the town keeps its
gold, and the stacks smoke as he climbs. Sheet `look-17.jpg` is with the look judge.

**The look judge passed the spread limbs and the bonus day's round 2** (c/look-verdicts ba8accb7f and 395a4c07f), so
every sheet of this card has passed. Not held, for later cards: a little light on the Giant's far boot, which is
nearly black on an edge whose side wall the camera cannot see, and more smoke on the nearer stack while he climbs at
dusk.

Everything merges in the arcade batch of 11 December. The card stays open until that merge.
