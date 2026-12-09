# BOWL-TOW

Status: ready to merge

Insane mode only: drag anything into the crowd. Branch `lane/BOWL-TOW`, cut from `lane/BOWL-INSANE-MODE`.

## What changed

- **The hook on G** in every Show Night event of an insane night, except the Scrapasaurus. It takes the nearest thing
  ahead that is not driving: a junk car, a bus, the camper, a car in the car park or a knocked-out rival. G again lets go.
- **The tow** follows the truck's own track 15 m behind, flies over a jump after it, snaps after a second caught behind a
  solid, and slows the truck with its weight.
- **The crowd ramp** at the head of the Crush Straight, in the course only on an insane night, so the ordinary Bowl's
  world signature is unchanged. BOWL-SHOW-3-LOOK dresses it.
- **Delivery and the bonus:** a thing the truck pulls into the crowd pays points once. The first knocked-out rival of a
  night pays 300 scrap into the driver's own wallet, once a night (`bowl.towBonusNights`).
- **On the terraces** a truck is still in the Bowl; only the car park is out. Rivals follow the driver up the ramp by
  level, never go up first, and one thrown up there drives back down.
- Controls: `tow-hook` on G, controller button 10 and the wheel's draw button, listed only while `bowl-insane` is on.
- The line for a snapped cable says to fire the hook again and names no key; the trick card names the key.
- The settled design choices are on the card.

## Checks

- The four guards, every `test-bowl-` suite, the two screen suites, the save suites, `test-test-runner`, and every older
  suite that names what the card changed (controller layout, input contexts, the arena and crush code, the profile
  save): 174 suites, 174 passed, 0 failed.
- `npm run build`: built.
- Three of this card's own checks were out of date and are fixed, none weakened: the car's gate-tunnel check no longer
  needs the hook still to be on the car (a truck in the stands may have delivered it), the snapped-cable check looks for
  the new line, and the Turn Show bonus check saves night one as won before it starts night two, which stays locked until
  then.
- Current `integration/wasteland` (`9de671e38`) is merged into this branch. The suites below ran before the last two merges of integration, which changed only switch lists (merged with both sides kept) and board documents; the top branch, `lane/RAIDER-DOWN-SOUND`, ran the four guards, every `test-bowl-` suite and the build again after the first of them (see its note).

## Independent review (save and pay)

A reviewer that had not seen the builder's reasoning read `0a987b654..5680f9537`. First verdict: **fail**.

1. A Wasteland fight crashed after any insane night, because the tow's state stayed behind.
2. A knocked-out truck was pulled back onto the floor at every step, so it never lay in the stands.
3. The bonus could be paid for a truck already lying up there, with no tow into the crowd.
4. A rival thrown into the stands had no way down.

Smaller remarks: the "waiting to be saved" words stayed after the save landed; a failed bonus save was not tried again;
the cable stayed on through a jump event's next go; a bus got the car's line; with the switch off a wheel setup could
report the tow hook as unset.

All were fixed in `85b194a83`, with checks in `tools/test-bowl-tow.mjs`.

Second verdict on `85b194a83`: **fail**. In a session that could not be saved, switching players could write an old copy
over a bonus that was waiting to be tried again, and a towed car let go in the air stayed there. Fixed in `af4ea21c4`,
with the two leftovers (some rivals never came down from near the ramp head, and a gate tunnel counted as in the
stands). Third verdict on `af4ea21c4`: **pass** on save and pay. It noted one small older fault, a towed car at rest
over a gate tunnel sinking through the deck, which `126bcf8a2` fixes with a check of its own.

## Removed

The rule that a truck over the wall is out, in insane nights only. Ordinary nights keep it.

## What is left

- Not played by hand. The ramp and a towed car are in BOWL-SHOW-3-LOOK's pictures.
- The tow's own sounds come with BOWL-SOUND. Big Mo's new lines are captions with the PA chime, as all of Big Mo's
  lines are, so there are no voice recordings to make.
- A bonus whose save keeps failing is lost if the game closes before it lands.
