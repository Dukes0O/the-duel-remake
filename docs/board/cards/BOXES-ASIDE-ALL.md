# BOXES-ASIDE-ALL

The short board entry controls current state, ownership, dependencies and locks.

## Kyle's direction (7 December 2026)

On three first-person pictures of Night 2: "the text boxes, whether they're health measures or map directions, are
all directly centered. This causes the main game to be occluded by these little information boxes. Those should be
off to the side where they don't interfere with the player's view of the screen. The health box can be near the
person of course [...] but the placement of other informational boxes shouldn't by default occlude the screen. This
is different from story line items that must be promoted to have the player's attention on them, where story line or
decisions etc. are presented."

Then, on `FOOT-BOXES-ASIDE`: "this will likely be a default location of where those kinds of boxes show up on screen.
that is something that needs wholesale correcting throughout the game, not just this level."

`FOOT-BOXES-ASIDE` moved every on-foot box (races, arenas, Night 1, Night 2, the Everburn, Home Ground share one
layer). This card does the same for every other screen, and makes the side the default for any box added later.

## The default (settled by Claude, 7 December 2026)

Every box on a play screen belongs to one of three places:

1. **In the world, beside what it measures:** a health bar over a person or a car, a mark over a bounty target, a
   name over a person. It moves with the thing.
2. **In the middle, only what asks for the player's attention:** the aiming mark and the hit marks, story captions,
   spoken and radio lines, talk, choices, title and result cards, the countdown, and maps or menus the player opens.
3. **At the edges, everything else:** the way (routes, pointers and their distances) in the column at the right edge
   under the compass or map key; what is held or driven (weapon, fuel, rounds, speed, the prompt about the thing held)
   in the lower right corner; the player's own measures (health, armour, burst) at the lower left; job progress at the
   upper left under the heading; a brief reward line just above the lower right corner; the objective line in the
   strip along the top. A bar along the bottom edge (the weapon buttons, drift and style panels) stays there: it is the
   edge, not the middle.

"The middle" for the check below is the centre 60% of the width between 15% and 85% of the height.

## The boxes that stand in the middle today, and where each goes

| Screen | Box | Today | Goes to |
|---|---|---|---|
| Car | `.fuel-screen-arrow` (the way to fuel) | top 20%, centred, a 72 px arrow over the rear-view mirror | a row of the way column (`.combat-foot-ways`) with its turning arrow in the depot's colour and "CYAN DEPOT · 53 m". In races and arenas the right edge holds the clock, the placing and the standings, so there the whole column stands at the upper left under the course heading, where the job's own words already are ("BRING FUEL TO YOUR CYAN DEPOT"), in the car and on foot; it stands at the right edge under the map key only while the Scablands map shows. (The first before picture showed FOOT-BOXES-ASIDE's YOUR CAR row on an arena's placing line; this fixes that too.) |
| Car | `.combat-xp-toast` | bottom 175 px, centred | in the car, the lower right just above the speed readout, as on foot it stands above the hands |
| Scablands | `.world-hud-seen` (being seen, Everburn job 1, in the car) | top 100 px, centred, on the rear-view mirror | the job bars' place at the upper left under the heading (left 35 px, top 170 px). The wave and well bars that use that place belong to other jobs and never show with it |
| Home Ground (`dev`) | `.world-hud-burst` | bottom 184 px, centred | the lower left, between the small map and the health strip, with the player's other measures |
| Home Ground (`dev`) | `.world-hud-home-stack` ("Keep holding B to hammer it up" and its bar) | bottom 128 px, centred | the lower right, above the hands column, since it is a prompt about the hammer in the player's hand |
| Helicopter | `.heli-notices` ("Job taken", "Hooked on", "Autopilot on") | top 110 px, centred, a stack that grows downward | the strip along the top edge (top 20 px), where nothing else stands on the flying screen; brief lines that go after a few seconds |
| Helicopter | `.heli-hook-prompt` ("Press H to hook") | bottom 196 px, centred | the lower right corner, just above the instrument bar, beside the fuel and weight readouts the load changes |
| The Deep | `.deep-objective-tick` (a goal ticked off) | top 22%, centred | the right edge at the same height (right 4%), above the logging ring that already stands at the right edge |

Stay where they are, by the default above: `.convoy-prompt` ("PRESS F TO GET OUT", "RUN TO THE TANKER", "HOLD E TO
PLANT THE CHARGE", with the boarding window's seconds), which is the objective banner of the boarding and the one thing
the player must act on before the window closes, the kind Kyle's brief lets keep the middle; the aim, hit and damage marks; `.combat-fight-subtitle`, `.race-callout`,
`.heli-radio`, `.sirena-caption`, `.hidden-road-subtitle` (spoken and story lines); `.deep-choice`, `.world-hud-name`,
talk and the mission board (choices); `.sirena-title`, the ski cards, the countdown (title and result cards); the big
maps and the controls list (opened by the player); the top strips (`.world-hud-line`, `.mission-pocket`, `.bowl-hud`,
`.deep-edge-notice`); the bottom-edge bars (`.weapon-hud`, `.combat-slot-bar`, `.drift-panel`, `.style-score`,
`.bowl-hud-mo`, `.ski-keys`, the Lab's strips and the lesson lights); the lesson panels (teaching, Kyle's lesson
rules).

## How it is built

The moves are small changes to stylesheets (and one row's markup for the fuel way), so they are built and checked
together on one branch, with before and after pictures for each screen at 1280 by 720: the fuel run in the car and on
foot, a reward in the car, Everburn job 1 while seen, Home Ground's hammer, the helicopter's hook and notices, and a
ticked goal in the Deep. The same branch adds the one check this card asks for, `tools/test-screen-places.mjs`: it reads every stylesheet and fails when a box placed on a
play screen is centred inside the middle and is not one of the attention kinds above, so a box added later goes to the
side by default. The design that outlives the card goes into `docs/ARCHITECTURE.md`, "Where things stand on the
screen".

Waiting on Kyle: whether the default above becomes a standing rule in `docs/board/decisions.md` (only Kyle adds one).
