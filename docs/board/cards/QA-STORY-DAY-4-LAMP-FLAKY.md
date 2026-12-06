# QA-STORY-DAY-4-LAMP-FLAKY

The short board entry controls current state, ownership, dependencies and locks.

On 6 December 2026 the `story-day-4` browser scenario failed once with "Timed out waiting for the mast lamp chosen and
lit" while it ran beside `look-watchtower` (`--jobs 2`) in the merge check of `DAY-4-DOT-VAN`, after six of its eight
pictures. Run alone straight after on the same merged code, it passed with all eight. The likely cause, not yet proven:
the lamp step waits a fixed time for the walk to the mast lamp and its lighting, which a loaded laptop can overrun.

Done when the cause is named and the scenario passes three runs in a row beside another scene without loosening a
check, or a game card is opened if it is a real fault. An unreliable check never holds a merge.
