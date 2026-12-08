# SALT-MILE-FOUL-STUCK

The short board entry controls current state, ownership, dependencies and locks.

Left by SALT-MILE-AND-TOLL, closed 8 December 2026. When the player shoves Lug off the strip into the soft salt and
crosses the line first (`won-by-a-foul`), Lug says he "had to climb out over the door" and Sump speaks of "that hole",
but the race ends at once and Lug's car is gone: the storyline ends (`door-shut`), so `saltMile.stage` in
`src/world/open/content/salt-mile-places.js` shows no parked car. Lug's car should stand where the shove left it, sunk
in the soft salt, for the rest of that night.

Design settled 8 December 2026:

- **Where it stands.** Lug's car stops where the shove leaves it, off the strip in the soft salt, turned a little away
  from the strip as a car that slid off (before, he drove slowly on and rejoined the strip, which the story's "hole"
  does not allow). The race goes on until the player crosses the line, and ends at once as before; its end now leaves
  his car there, sunk 0.35 m into the salt (a parked car's post may say how far it is sunk) and empty, since he climbed
  out over the door.
- **How long.** The car stands while the open land runs that night, and the Salt Mile clears it when day comes. It is
  not written into the save: a driver who leaves the open land and comes back the same night finds it gone. One car's
  place for the rest of one night is not worth a new field in every player's save.
- **Checks.** The salt mile suite checks that a foul leaves one empty, sunk car more than half the strip's width from
  its line, that it stays at dusk and dark, and that day clears it. A picture from the car shows it.

Done when, after a foul, Lug's empty car stands at the place where it left the strip, low in the salt, until the next
day, seen in a picture from the car, and the salt mile suite checks its place.
