# RACE-RAIDERS-FLY

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Astra: combat, physics, effects), after RACE-RAIDERS-DOWN. Kyle, 29 November 2026 ("Over the top on
purpose", `docs/board/decisions.md`): "if you hit a person in the mad max, you could send them just flying off into the
distance. and if they had a rocket launcher shooting at you, maybe go flying far enough into the air and then explode into
fireworks." RACE-RAIDERS-DOWN makes a race camper stay down when run over or blown up; this card makes it funny. It
changes the released Wasteland races, so it keeps the lane tier, combat balance and one independent review.

## Design, settled by Claude before code

1. **Run over at speed:** a camp raider struck at 25 km/h or more is launched, not just flung: a long, high, spinning arc
   along the car's heading, comically far (about 40 to 80 m, more the faster the car), arms and legs flailing on the
   existing fighter figure, landing with a puff of dust and a bounce, then lying out for the race. A small "+STYLE" call
   and the existing knockdown score, counted once.
2. **Rocket raiders go up in fireworks:** a raider carrying a rocket launcher who is run over or blown up rockets
   straight up, trailing smoke, and at the top bursts into a fireworks shell (coloured stars that fall and fade), with a
   firework bang. Nothing of the raider falls back; he is out for the race. Code-drawn particles in the existing pooled
   bursts (`src/combat-scene.js`), made by the simulation and only read by the drawing.
3. **No gore for people**, ever: no blood, no parts.
4. Repeatable from seed and inputs; the arc and the burst are simulation state, so replays show them the same.
5. Name the cues: `raider.launch` (a cartoon whoosh, from the existing library as an alias where one fits) and
   `raider.fireworks` (a firework bang and crackle).

## Checks

The ambusher card's headless check extended: a strike at 60 km/h launches the raider at least 40 m and he stays out; a
rocket raider's fireworks burst happens once at the top and leaves nothing behind; repeatable from the seed. Every suite
naming raiders or knockdowns, `node tools/combat-balance.mjs --check`, the replays (re-record a moved race fingerprint
with a one-line reason each), `test-p4-audio` or the cue check that applies, the lane tier and `npm run build`. One
sheet `docs/board/looks/race-raiders/round-1.jpg` with its note `round-1-review.md`: the launch arc in three frames and
the fireworks at the top, by day and at dusk. Claude drives a race by hand.

## Claude answers
