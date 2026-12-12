Status: part 2 camera fix in progress
Built a corrugated lean-to behind Odessa's forge, with matching frame, floor and light, a shut inside door,
and one sheet-covered upright. Only the forge changes; its rack moves against the lean-to's west wall. Own north cutaway.
Design: 3.6 by 2.4 metres, shortened to avoid the existing north shack. The gift card owns opening and unveiling.
No save, money or pay functions changed. No new player text or sound events. Existing service-shed dev gate retained.
Checks on 60f3cce32: PASS core, test-replays, test-combat-replays, test-world-composition, test-walk-solids, test-open-doors.
PASS test-arcade-cabinet/games; test-open-roam/start/routines/shared/state; test-wall-room-camera/cutaway/dress; build, board, repo-hygiene PASS.
PASS test-arcade-hold-the-wall/picture/sound-kit on 9e6cdc451 (unaffected by camera fix). Final affected run: 16/16, 331 s.
Changed assertion: the forge's old north-wall approach now starts inside its back room, so roomAt returns forge-shed/back-room;
the test additionally requires the walker to stop north of the shared wall. Other wall assertions are unchanged.
Added assertions cover all new walls, the sheet-covered solid, both directions at the shut door and a full walking loop.
Walking cells were recut from the drawing with fine edges for the narrow passages. No world signature regenerated.
Claude: run open-forge-shed and look-arcade-cabinet; take forge-back-room-doorway (from inside forge at shut door)
and forge-back-room-inside (stage memory-only feet inside; use forge-shed/back-room interior; show cabinet, rack and light).
Removed: no building or playable cabinet; the rack's former position and the forge's unbroken drawn north panel.
