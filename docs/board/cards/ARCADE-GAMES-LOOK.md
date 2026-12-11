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
the wrecks' fire dimmed) is in `look-5.jpg` and `look-6.jpg`. The change
note is `docs/changes/ARCADE-GAMES-LOOK.md`.

**Junk Giant's sky, light and street are built as a game file, and the scene does not call it yet.** The Director
chose dusk for Tin Town, a red sunset for Ratchet's Wall and stacks above the Giant's head (10 December), and asked
for the sky, light and backdrop now, in files the roof blow does not touch. They are in
`arcade/games/junk-giant/look.js` and `look-fx.js`; the test page lays them over the scene from outside. The lines
in `scene.js` that call the look wait for the Director's answer, because the roof blow changes that file. The Giant's
body, animation and stacks wait until the roof blow has merged; the plan's last section gives the order of work. The
card stays open
until then.
