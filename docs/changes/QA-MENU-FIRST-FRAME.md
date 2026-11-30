# QA-MENU-FIRST-FRAME
Tested tree: parent `1fcd5e0ba` plus this commit's renderer and check edits; notes/status only afterward.
Reproduction: production build, 40 cold loads, fresh private profiles/origins, cache off, disposable storage: 0 errors in 40 drawn menus.
Forced NaN camera aspect: reproduced the exact `_frame -> worldAt -> menu camera` throw in 1/1 production probe before the fix.
The menu uses distance 172; fresh race s starts at 0. An unsized initial camera can have NaN aspect; spontaneous cause remains unconfirmed.
Guard: retain the previous menu camera move until distance, lateral, time and aspect are finite; effects use showcase coordinates in their existing copy.
Race state is never repaired or written. No new event or sound cue.
Renderer check: failed on the original; passes invalid inputs and finite open/closed course frames.
Browser: menu-front-door passes 8 non-finite position/aspect frames with unchanged race state; smoke passes High and Performance, 0 errors/warnings.
Lane: all 41 selected suites passed across the initial run and targeted continuations; renderer-affected passes rechecked after the effects fix.
Environment retries: sandbox Git-copy EACCES passed outside sandbox; nested fixture hygiene passed with Git ceiling. No assertions weakened.
Build: `npm.cmd run build -- --outDir .qa-dist/final` passed; final production NaN-aspect probe drew without throwing (1/1).
Guards: 306 replay, 12 combat replay and 65 world checks passed, fingerprints unchanged; board: 549 checks passed.
Removed: no feature or scenario; finite showcase composition retained. New assertions only; Claude review requested on board.
