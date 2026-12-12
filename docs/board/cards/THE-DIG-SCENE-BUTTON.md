# THE-DIG-SCENE-BUTTON

The short board entry controls current state, ownership, dependencies and locks.

The browser scene `tools/scenarios/the-dig.mjs` fails at its own step, not at start: "Timed out waiting for The Dig
button without the town" (line 83, a 60-second wait), seen by Ansel on 11 December 2026 in booking 80 with
HARNESS_TRACE=1. The scene or the menu it reads changed three times that day (CTRL-MACHINES and 4457b463d). Find whether
the game lost the button (a real fault: mend the game) or the scene waits for an old name or place (mend the scene to
the current menu, keeping what it proves). Never loosen what the scene checks.

Checks: the-dig passes three times in a browser, the four guards, the build.
