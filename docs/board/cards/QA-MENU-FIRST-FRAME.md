# QA-MENU-FIRST-FRAME

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: renderer, read-only). While staging the 30 November release, the first load of the production build
on a private port logged, once: `TypeError: Cannot read properties of undefined (reading 's')` in `Course._frame`, from
`worldAt`, from render3d's open-course `worldAt` wrapper (`il` in the bundle), from the menu showcase camera
(`let e=il(X, rt+6.4, ...)`, the branch for the menu's car). Later loads of the same build, and the live build of
22 November, logged nothing. The likely cause is a first frame drawn before the menu's race state has a finite `s`, so
`_frame` reads a sample at a NaN index.

Reproduce it first (a fresh profile in a fresh origin, the production build, many cold loads with the cache off), then
make the menu camera wait for a finite position, or make the wrapper refuse a non-finite `s`, without changing race
state. The renderer reads state and never writes it.

Checks: a small renderer check that a non-finite `s` draws without throwing; the menu browser scenarios
(`git grep -l "menu-" -- tools/scenarios`); the guards; the build. The released menu changes, so this card keeps the
lane tier (not rule 23).

## Claude answers
