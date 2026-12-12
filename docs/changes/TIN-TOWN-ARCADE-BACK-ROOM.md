Status: checking

Built a corrugated lean-to behind Odessa's forge, with matching frame, floor and light, a shut inside door,
and one sheet-covered upright. Only the forge changes; its rack moves against the lean-to's west wall. Own north cutaway.
Design: 3.6 by 2.4 metres, shortened to avoid the existing north shack. The gift card owns opening and unveiling.
No save, money or pay functions changed. No new player text or sound events. Existing service-shed dev gate retained.
Checks: 19 suites PASS on 9e6cdc451 (305 s); interior-camera fix: open-doors PASS, affected rerun and build pending.
Changed assertion: the forge's old north-wall approach now starts inside its back room, so roomAt returns forge-shed/back-room;
the test additionally requires the walker to stop north of the shared wall. Other wall assertions are unchanged.
Added assertions cover all new walls, the sheet-covered solid, both directions at the shut door and a full walking loop.
Walking cells were recut from the drawing with fine edges for the narrow passages. No world signature regenerated.
Claude: run open-forge-shed and look-arcade-cabinet; take forge-back-room-doorway (from inside forge at shut door)
and forge-back-room-inside (stage memory-only feet inside; use forge-shed/back-room interior; show cabinet, rack and light).
If the world guard needs a new signature, review those pictures plus the named failing scene before recording it.
Removed: no building or playable cabinet; the rack's former position and the forge's unbroken drawn north panel.
