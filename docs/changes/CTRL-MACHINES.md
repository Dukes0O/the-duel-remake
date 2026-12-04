# CTRL-MACHINES

Ten yard machines and the two borrowed Home Ground rigs now use the shared action table and Controller setup. The active controls card names each machine's steering and work controls.
- Node 22.23.5 at `bbe1948e6` passed 174/175 Cloud lane suites, including the five card suites and four guards, plus `test-town-view-art` and the production build. Controls Help passed at `10e567031` after updating the stale machine assertion. The Dig scenario program parsed. Saves were memory-only.
- **Changed assertions** Machine fixtures send named actions through the production readers. Setup expects the new machine aliases for skipped controls. Help checks that Slash belongs to machine Help. The prompt check retires 73 hard-coded occurrences, and The Dig scenario looks for the action and its resolved key.
- **Removed** Machine-only setup helpers, the unused control diagram, raw per-machine keyboard readers and fixed control labels. Legacy calibration still migrates through the general setup.

## For Claude to review
Check that paired controls use the wheel and pedals to drive and the joystick to work. Review the legacy Borer calibration and the borrowed rigs' save boundary.

## For Claude to run
In private QA, work each machine on keyboard, standard gamepad and wheel plus joystick. Run The Dig, Borer, drill, road, plant and Home Ground browser checks with memory-only saves. The PR lists the laptop-only lane entries.
