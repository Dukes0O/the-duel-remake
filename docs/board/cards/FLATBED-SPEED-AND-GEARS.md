# FLATBED-SPEED-AND-GEARS

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 10 December 2026, watching Day 4: the flatbed truck "is pretty slow. I hope that it doesn't need to be driven
far, otherwise that's boring and we'd need to speed up it's top speed." Speed matters so a haul is not a long boring
drive, and it "could be an exciting drive if we get additional gears to upgrade so we're going into gear 8 or 9 and
getting that thing up to speed", shifting up one gear at a time (no high and low ranges). He also suggested a load that
is not tied down "could slide or bounce off if it takes a jump or corner too fast", and that a load might slow it.

**Settle the design in writing first** (on this card, before code):
- Measure every story drive the flatbed makes (Day 4's hauls and any other job), its distance and the time it takes
  now at the flatbed's top speed. Set a top speed so no haul is a long empty drive, and say the times before and after.
- Gears: how many the flatbed starts with, and how gear upgrades (up to 8 or 9) are earned and fitted, using the
  forge and upgrade systems that exist (Odessa's workshop, RADIO-FORGE-UPGRADES); each gear shifted up one at a time;
  what the driver sees and hears per gear.
- The load: whether a load slows the truck, and whether a loose load can slide or bounce off over a jump or a hard
  corner, with tying down as the player's choice. For a pre-teen player, losing a load must be fair and recoverable,
  never a restart of a long drive.

Then build it. Keep every fun quirk in `docs/board/decisions.md` "Keep these". Replays may move: each changed
signature is a rule 18 item for the Director. Checks: the driving and flatbed suites, the Day 4 suites, the four
guards, the build, and a hand drive of a Day 4 haul before and after.
