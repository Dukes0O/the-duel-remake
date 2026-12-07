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
| Car | `.fuel-screen-arrow` (the way to fuel) | top 20%, centred, a 72 px arrow | a row of the way column with its turning arrow and distance |
| Car | `.convoy-prompt` (get out, run, climb aboard, plant) | top 24%, centred banner | its words to the objective strip at the top, its progress bar under them, its arrow and distance to the way column |
| Car | `.combat-xp-toast` | bottom 175 px, centred | above the speed readout at the lower right (on foot already done) |
| Scablands | `.world-hud-seen` (being seen) | top 100 px, centred | with the job bars at the upper left |
| Home Ground (`dev`) | `.world-hud-burst` | bottom 184 px, centred | over the health strip at the lower left |
| Home Ground (`dev`) | `.world-hud-home-stack` (the ground's sentence, the hammer bar) | bottom 128 px, centred | the sentence to the objective strip; the hammer bar to the lower right with the hammer |
| Helicopter | `.heli-notices` | top 110 px, centred, a stack that grows downward | settled in the slice from a picture of the flying screen: the right column is the helicopter's own panel |
| Helicopter | `.heli-hook-prompt` | bottom 196 px, centred | the lower right corner (what the hook holds) |
| The Deep | `.deep-objective-tick` | top 22%, centred | under the objectives list it ticks |

Stay where they are, by the default above: the aim, hit and damage marks; `.combat-fight-subtitle`, `.race-callout`,
`.heli-radio`, `.sirena-caption`, `.hidden-road-subtitle` (spoken and story lines); `.deep-choice`, `.world-hud-name`,
talk and the mission board (choices); `.sirena-title`, the ski cards, the countdown (title and result cards); the big
maps and the controls list (opened by the player); the top strips (`.world-hud-line`, `.mission-pocket`, `.bowl-hud`,
`.deep-edge-notice`); the bottom-edge bars (`.weapon-hud`, `.combat-slot-bar`, `.drift-panel`, `.style-score`,
`.bowl-hud-mo`, `.ski-keys`, the Lab's strips and the lesson lights); the lesson panels (teaching, Kyle's lesson
rules).

## How it is built

One slice per screen family, each with its own pictures before and after: the car and the convoy (released game, so
an ordinary card's checks), the Scablands and Home Ground, the helicopter, the Deep. The first slice also adds the one
check this card asks for, `tools/test-screen-places.mjs`: it reads every stylesheet and fails when a box placed on a
play screen is centred inside the middle and is not one of the attention kinds above, so a box added later goes to the
side by default. The design that outlives the card goes into `docs/ARCHITECTURE.md`, "Where things stand on the
screen".

Waiting on Kyle: whether the default above becomes a standing rule in `docs/board/decisions.md` (only Kyle adds one).
