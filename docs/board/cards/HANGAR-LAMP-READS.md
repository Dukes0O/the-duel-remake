# HANGAR-LAMP-READS

The short board entry controls current state, ownership, dependencies and locks.

OPEN-T-FINDS driven by hand on 7 December 2026. The game counts the Hangar's lamp as seen at 1,584 m with nothing on
screen (`hangar-01`, `hangar-02`), and it is still invisible at 950, 270 and 110 m; it first shows from inside the ruin
(`hangar-06`). Causes: `seenWithin` 1800 (`the-hangar.js`, `HANGAR_SEEN_WITHIN`), a sight check that tests distance
and line of sight but not whether the lamp shows, and a flame drawn at about 0.2 scale (`town-lamp-look.js` near line
100, used by `the-hangar-look.js`). The Boneyard road passes no nearer than 919 m. Make the lamp a sign a player can
find from the road at night, and count it seen only where it shows. Done when a hand drive finds the Hangar by its
lamp. Pictures are in Claude's scratchpad `drives-B` until the card is done.

Design, settled 7 December. The three roads pass 790 to 980 m north of the ruin, behind it, and the lamp hangs inside
the arched tin bays, whose fallen back hid even a large glow from the north (measured in the scenario's picture from
the Boneyard road). Seen from afar, the lamp is drawn as the lit inside of the standing bays: an orange point about 1.6
degrees across at any distance, which fog does not swallow, drawn up to 24 m nearer along the line of sight so the
ruin's own ribs and sheets do not hide the light leaking through their gaps, while a hill in front still does. Within
40 m it gives way to the lamp itself. The glow is drawn, and the sign counted seen, after dark within 1,100 m
(`HANGAR_SEEN_WITHIN` and the sign's `seenWithin`, was 1,800 m) with the land clear between, from any side.
