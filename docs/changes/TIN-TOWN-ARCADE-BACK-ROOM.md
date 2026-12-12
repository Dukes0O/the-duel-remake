Status: ready to merge
Built the 3.6 by 2.4 metre corrugated lean-to, shut inside door, sheet-covered upright and relocated parts rack.
Part 2: south camera above forge looks north; both shared-wall panels hide only in back-room view and restore on exit.
The rear wall stays drawn. Eye clears the door/lintel: 4 metres above floor, 0.3 metres south of shared wall.
No collision, cabinet position, shack, save, money or pay change in part 2. No new player text or sound. Existing dev gate.
PASS on ae4b97781: core, test-replays, test-combat-replays, test-world-composition; signatures unchanged.
PASS test-walk-solids, test-wall-room-camera/cutaway/dress; test-arcade-cabinet/games/hold-the-wall/picture/sound-kit.
PASS test-open-roam-start/roam/routines/shared/state; combined 18/18, 436 s. PASS build (chunk warnings), board, repo-hygiene.
PASS test-open-doors with new visible-mesh rays to cabinet front and rack; unchanged by ae4b97781's comment.
Final regression against 0234893ed fails at cabinet-front ray on neighbouring shack; fixed source restored byte for byte.
Changed assertions: north camera becomes south/front; rear wall now stays visible; added both shared-panel hide/restore checks.
Earlier assertion retained: north-wall approach starts inside back room and must stop north of the shut shared wall.
Claude: review these assertions; run open-forge-shed and look-arcade-cabinet; retake forge-back-room-doorway and
forge-back-room-inside (memory-only feet, forge-shed/back-room view showing cabinet front, rack and light). No browser run here.
Removed: part 2 replaces north camera and rear-wall cutaway; no building, cabinet or collision removed.
