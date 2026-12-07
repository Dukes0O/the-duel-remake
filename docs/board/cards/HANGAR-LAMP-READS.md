# HANGAR-LAMP-READS

The short board entry controls current state, ownership, dependencies and locks.

OPEN-T-FINDS driven by hand on 7 December 2026. The game counts the Hangar's lamp as seen at 1,584 m with nothing on
screen (`hangar-01`, `hangar-02`), and it is still invisible at 950, 270 and 110 m; it first shows from inside the ruin
(`hangar-06`). Causes: `seenWithin` 1800 (`the-hangar.js`, `HANGAR_SEEN_WITHIN`), a sight check that tests distance
and line of sight but not whether the lamp shows, and a flame drawn at about 0.2 scale (`town-lamp-look.js` near line
100, used by `the-hangar-look.js`). The Boneyard road passes no nearer than 919 m. Make the lamp a sign a player can
find from the road at night, and count it seen only where it shows. Done when a hand drive finds the Hangar by its
lamp. Pictures are in Claude's scratchpad `drives-B` until the card is done.
