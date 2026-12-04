# MENU-DIRECTIONS

The controls-setup switch lets keyboard and wheel use one visible highlight in menus, results and conversations. A standard pad steps with its shoulders. Wheel owners can assign Next and Previous in Controller setup. Trade rows keep Up and Down for quantities.
- The lane tier started on 8da15ab07 and passed 137/137. The follow-up from that commit passed 59/59 on 87597b860, including the replay and world guards.
- The six named suites passed. The existing Team Room, Story, gate and replay-choice suites passed. Private Chrome passed menus-by-wheel on 87597b860 and also passed menus-stay-put and controls-first-use during the card.
- npm run build passed on 87597b860. The three wheel screenshots and build log are in .evidence/2026-12-03/MENU-DIRECTIONS-87597b860.
- Changed assertion in test-input-contexts. Simultaneous menu edges now include directions and shoulder steps. The story look scenario's source loader now supplies the scope registration stub.
- **Removed** None.

## For Claude to review
Check screen priority, the input assertion, and the defaults for the first choice on each screen.

## For Claude to run
Run menus-by-wheel on the merge if the menu routing changes there. The physical wheel check is in CTRL-HARDWARE-SITTING.
