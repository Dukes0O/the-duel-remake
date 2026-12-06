# QA-CONTROLS-FIRST-USE-FLAKY

The short board entry controls current state, ownership, dependencies and locks.

In the night check of 6 December 2026 (three browsers at once) the `controls-first-use` scenario failed at the
joystick's extra controls: it presses Back once for each step down the list of actions to reach "Twist"
(`machine.arm`) and found "Roll left" (`heli.rollLeft`) chosen instead (`chooseExtra` in
`tools/scenarios/controls-first-use.mjs`). Run alone the same morning on integration `b761a2622` with nothing else in
the browser, it passed with all 32 pictures. The likely cause, not yet proven: a Back press lost while the laptop is
busy, the fault `MENU-DIRECTIONS-PROOF` already names ("a second press in the same frame is lost").

Done when the cause is named and the scenario passes three runs in a row beside two other scenes without loosening a
check, or a game card is opened if a press is really lost in play. An unreliable check never holds a merge.
