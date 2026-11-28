# HOME-GROUND-8

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Astra: a fight, the party and the road home), Home Ground's step 8, first raid of his own: the Rats' Nest.
Kyle's direction of 27 November 2026 (night) and of 28 November ("keep cooking"): carry the building and the story on;
Claude settles the design. Design: `docs/HOME_GROUND.md` section 10 (Kyle: "a raid he wants is one he leads"), section 9
(the raids on his ground, step 4), and the Grey Camp, the Ash Men's store and Mrs Vane's depot are later cards. Behind
`home-ground`; it changes the save, so it keeps the lane tier and one independent review.

Reuse before building: the open land's rescue party (`src/world/open/burned-rescue-rule.js` and
`src/story/scenes/burned-camp-home.js`: choosing helpers, riding out together), the Rats' Nest site
(`src/world/open/content/sites.js` `rats-nest`), step 4's raiders, their bikes and buggy and the launcher, the flatbed's
one-tap loading of step 4B, the lunch tin and power foods of steps 5B and 5C, and the land's day and dark.

## Design, settled by Claude before code

**When.** F at his news board offers "Plan a raid on the Rats' Nest." once he has won a raid at his own ground, or at
once after a raid he lost ("They took 4 eggs. We could go and take them back.").

**The plan,** one small panel in the rescue party's style: up to three friends from those who would go (Rook and Wren
once the crew has come; Finch, Dace or Slack once they live at his ground), the vehicle (the car he races, or Tin Town's
flatbed, which carries the most home), and what is in the lunch tin. Each friend has one line saying what they are good
for (Finch: "I know the inside of the Nest. There's a back way through the wire."). Then he rides out from his gate.

**Two ways in,** chosen by what he does, not by a menu:
- **Loud:** drive at the gate. The Nest's guards (three bikes and a buggy at the gate, more inside) fight as step 4's
  raiders do. His friends fight beside him.
- **At night:** arrive after dark and come in on foot. A guard sees 15 m in the dark (night carrots show them all); with
  Finch along, the back way through the wire is open. Unseen, he can take crates without a fight.

**What he takes.** Crates of scrap and the eggs a lost raid took (if any) stand in the Nest's yard; each is one tap of F
into the flatbed's bed, as in step 4B, or one crate carried by hand to the car. When he leaves the Nest's fence with
anything, two bikes chase him on the road home; reaching his gate ends the raid and his take goes into his store.

**What it changes.** A loud raid in which he wrecked more than half the guards makes the Rats harder: their next two
raids on his ground bring one raider more. A night raid in which nobody saw him changes nothing. Losing (he is knocked
out, or every friend is) brings him home with nothing taken and nothing lost from his store. Nothing is ever lost from
his ground for a raid of his own.

**Fair for a pre-teen:** on Easy, loud with two friends wins about six in ten, and at night with Finch about eight in ten.

**The save:** the next version adds `raidsOut` (`{done, quiet, lastLoud}`) and the Rats' added raiders. Older versions
load unchanged after the verified backup.

**Sound cues** to name: `home.raidout.plan`, `home.raidout.go`, `home.raidout.seen`, `home.raidout.crate`,
`home.raidout.chase`, `home.raidout.home`.

## Checks

- `tools/test-home-ground.mjs` by behaviour: the plan is offered only after a raid won or lost; up to three friends,
  only those who would go; loud and night both reachable; one tap per crate; the chase on leaving; a loud win with more
  than half the guards wrecked adds a raider to the next two home raids; a quiet night changes nothing; a loss takes
  nothing from his store; Easy win rates as above, recorded; a save from step 7B loads unchanged.
- The lane tier, the rule 23 guards, `node tools/combat-balance.mjs --check`, and `npm run build`. One independent
  review of the save and the fight numbers. Claude drives it by hand.

## Claude answers

## Builder handoff, 28 November

Built behind `home-ground`; all lane checks, named checks, combat balance and build passed. Independent save/fight
review is clear after the fixes in `docs/changes/HOME-GROUND-8.md`. No old assertion was changed. The durable record,
raid rules and six sound cues are in `docs/HOME_GROUND.md` section 16.

Claude's hand drive and fairness verdict remain due. The fixed-position rules sample won 56/100 loud encounters and
76/100 at night; it supplies 100 armour and a compressed return without player collision. It is a balance baseline,
not measured player win rates. Review the whole journey before treating the pre-teen fairness target as proved.
