# QA-TOWN-RAID-LIVE-START

The short board entry controls current state, ownership, dependencies and locks.

**23:15, 5 December 2026: built by Claude tonight** (Kyle: the cards Codex has not claimed go to Claude tonight).

## The raid scene fails now and then (Claude, 5 December 2026, from the review of `PEOPLE-REBUILD-ASH-MEN`)

`look-town-raid` failed once at 22:33 on the Ash Men merge (`fab3d9604`), with "The dusk controls did not leave the
forge lamp as the sole light", and passed four minutes later on the same commit with seven pictures and no warnings.
Nothing in the Ash Men change touches the lamps' rules.

The scenario restarts the raid (`townRaidTrial('watching')`) and lets the game run in real time until `raidReady`,
and only then stops its clock. How far the raid gets in that time depends on how busy the laptop is. The check that
three lamps are lit passed, so either a different three were lit or a press of the use key at the gate lamp or the
pump did not reach it.

1. Make the lamps at the dusk check the same on every run: stop the clock from the restart, or step it by a fixed
   amount, and say in the error which lamps were lit before and after each press.
2. Run the scenario five times in a row, twice of them while another browser check runs on the laptop. All five
   pass.

**Checks:** `look-town-raid` five times, `test-town-raid-walking`, the four guards and `npm run build`.

**Builder:** Codex, model Sol. **Cloud:** no: a browser scenario on the laptop.
