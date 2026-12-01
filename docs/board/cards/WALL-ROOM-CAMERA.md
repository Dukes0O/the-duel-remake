# WALL-ROOM-CAMERA

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Astra: renderer). A small fix found by WALL-TOWN-NOTICE: with the player inside one of Ratchet's fifteen
rooms (the Flat Tyre, for one), the room camera throws, because `roomCamera` looks the room up in the open land's
generic building list, which has no row for a `ratchet/` room. Ratchet's rooms come from
`src/world/open/wall-town-ground.js` (`town.rooms`, and `view.wallTown.roomAt` used by `parts/buildings.js`).

Give the room camera Ratchet's rooms the same way the buildings part finds them, so standing in any of the fifteen
rooms draws with the room camera and no error. The renderer reads state and never writes it. With `under-the-wall` off
nothing changes. No sound cue: no event is added.

**Checks:** a small check that the room camera returns a camera for every one of Ratchet's fifteen rooms and for an
ordinary open-land room as before; `look-wall-town-people` (or `look-wall-town`) extended with one shot inside the Flat
Tyre and one inside the wash-house, memory-only, no page errors; `test-under-the-wall` unchanged; the rule 23 small
set; the build.

## Claude answers
