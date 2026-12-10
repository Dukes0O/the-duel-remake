# Review: RAIDER-RUN-LOADOUT (933958feb)

Independent save and pay review, 10 December 2026, by Claude (Sonnet 5.5). Read the diff against integration, the change note
and the cabinet's keep rules (`src/arcade/cabinet-rule.js`), and ran the record through the real functions. No browser run.

**Verdict: PASS.** No fault found that holds the merge.

What was checked:

- **Old saves load unchanged.** `cleanProgress` reads `systems` and `equipment` with optional chaining and falls back to 0. An
  old record with 120 stars and gun level 3, and no `systems` or `equipment`, comes back with the same stars and upgrades, every
  system at 0 and every choice on standard. Storage key and record version are unchanged (`duel_arcade_raider_run_progress_v1`).
- **The record still fits the cabinet.** The cabinet drops a record over 1,500 characters, deeper than 3 levels, or with a key
  that is not 1 to 12 lowercase letters, digits or dashes. The fullest possible record (99,999,999 stars, every upgrade and
  system at level 5, every medal, every card at 99, every slot on gear) is 377 characters, passes `plainProgress`, and the new
  keys (`main0`, `special1`, `defence0`) fit the key rule. A keep cannot be refused for size.
- **Bad values cannot buy anything.** Levels are held to 0 to 5. An equipped choice survives cleaning only if it is standard or
  that system's level is above 0, so a hand-edited record cannot equip gear it has not bought.
- **Stars are spent once, and never below zero.** Buying checks `stars >= systemCost(level)` before it takes the cost, one buy
  per press. Equip is free; a refused press (full level, too few stars) spends nothing. Every buy and equip calls `keep` at
  once. Two drivers buying in the same step each pass the check against the stars left, so the total cannot go below zero.
- **Shared levels, separate choices.** Levels live once in `systems`; each driver's pick is `slot + 0|1`. The second driver
  never changes the stage, difficulty or ride row (guarded by `index === 0`), and only driver 1 can start the ride.
- **Stars and power-ups.** Each car's magnet reach is its own, so with two cars each draws stars independently. Power-up levels
  are per run and not saved; a car lost gives up one level, as the POWER-UPS card says.
- **The garage opens for everyone.** `begin` opens it unless the old balance helper turns loadouts off, so a new player with
  no stars still sees the gear and its price of 60. Not a pay fault.

Notes, none holding the merge:

1. Hit Shield blocks refill at each new stage (`newCar` sets `blocks`), so "block one hit per level" is per stage, not per go.
2. `carWeapons` is called for every star each step (the magnet test). Cheap now; if stars ever number in the hundreds, work out
   each car's reach once per step.
3. A system's first level costs 60, then follows the upgrade curve (`upgradeCost(1)` is 80), so the second level costs more than
   an old upgrade's second level (also 80 at level 1, but 30 at level 0). That matches the card.
4. Not run: the arcade-games browser scenario and the garage look sheet, which the change note gives to Claude's browser turns.
