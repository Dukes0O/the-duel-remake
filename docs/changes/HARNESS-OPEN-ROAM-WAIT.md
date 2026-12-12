# HARNESS-OPEN-ROAM-WAIT

Status: ready to merge

The Director, 11 December 2026, after OPEN-ROAM-TIN-COOK (9a7da8391): the two harm scenes advanced time in the same step that started open roam, while the Scablands were still being drawn; the game does not step then, so the advance did nothing and no one in Tin Town had been placed. Every other scene that starts open roam was read the same way.

Seven scenes started open roam and advanced 3 or 4 seconds in the same step: `look-home-fix-c`, `look-home-fix-d`, `look-home-level-2`, `look-home-timber`, `open-home-holdout`, `open-home-keepers`, `open-home-sneaks`. Each now starts open roam, waits for the open land drawn (the same wait OPEN-ROAM-TIN-COOK gave the harm scenes: visual ready, the world job is `open-roam`, `The Scablands` asset status `ready`), then advances the same seconds. Nothing else in them changed.

The others (`look-wall-town`, `look-wall-room-cutaway`, `look-wall-town-people`, `look-ratchet-walks`, `look-mission-board`, `look-radio-goods`, `open-forge-shed`, `open-burned-camp`, `open-checkpoint`) do not advance in the start step and already wait for something drawn (`open-checkpoint` has the same Scablands wait). Syntax checked with `node --check`.

Run, 11 December 2026 (a browser turn, hidden browser, one scene at a time): all seven pass with the new wait: look-home-fix-c (7 screenshots), look-home-fix-d (6), look-home-level-2 (4), look-home-timber (1), open-home-holdout (5), open-home-keepers (3), open-home-sneaks (3), each with 0 warnings and 0 errors. Reading the scenes' failures first: a harness started from a command line that held a turn asked for its own turn and waited; setting LAPTOP_TURN_HELD to a live Windows process id of the holder made it run at once (a card of its own).
