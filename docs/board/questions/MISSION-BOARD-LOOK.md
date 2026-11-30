# MISSION-BOARD-LOOK: town rule blocks the live look

30 November 2026. The memory-only browser run reaches open roam with mission-board enabled, then throws
`TypeError: Invalid choice id.` from `open-effects.js`. The merged board part builds an effect id from
fractional `seconds` (`mission-board/` + seconds); `storyId` rejects the decimal point.

Options: change the merged rule in this art card, or keep the rule boundary and give Claude a separate fix.
Pick: keep this card drawing-only. Capture the actual board view and HUD from a frozen memory-only open-roam
fixture before any rule ticks. The scenario checks that rendering leaves its record unchanged. Claude should
fix the fractional choice id in MISSION-BOARD-RULES before enabling the board for player use.

The loose note has no chase/bonus rule in the merged code. Its flight remains presentation, as instructed;
it does not grant scrap, change availability, or save a timer.
