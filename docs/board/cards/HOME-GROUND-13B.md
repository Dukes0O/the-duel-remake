# HOME-GROUND-13B

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: story, choices, words), Home Ground's step 13B: **The Iron Mule, part two** (the bridge, the coupling,
the Yellow Line, driving her home, the Milk Run). It follows HOME-GROUND-13 and keeps its rules: no game years, choices
by what he does, the lines and job data of `docs/story/iron-mule.md` (sections 2 to 4) cut to his ground, Hollis's lines to
Auntie Solder. Behind `home-ground` and `iron-line`; it changes the save, so it keeps the lane tier and one independent
review.

## Design, settled by Claude before code

**When it opens.** When the wagon is freed (part one) and Jax rides with him. If he told Tin Town, the line is watched:
one more guard in each job below.

**The work between the jobs** is real work on the real clock, done by his own people and his builders while the land goes
on: a timber lookout at the rail bridge (a real hour, two people), Nell's charge from Odessa's forge in Tin Town (20 kg of
steel he brings, ready the next sitting), the cab's boiler mended at the Halt (two people for two real days, two tonnes of
plate hauled by the Longhaul), and two old fuel tanks set on flat wagons from the Boneyard (two real days). Nothing is
hurried with scrap; a site short of steel stops and says so on the board. Two real days is the longest wait (Kyle, 27
November).

**The jobs,** each from section 2 and its lines in section 3:
1. **Before the Bridge** (chase): stay beside the Mule across the lake bed past Deck Town so Jax can see how she is put
   together. Won: the coupling and the slow bank past the bridge.
2. **The Coupling** (board): grapple onto the moving roof, walk the wagons, plant Nell's charge, jump clear. The cab stops
   on the bank and one truck tows it to the Halt.
3. **The Yellow Line** (defend): when the boiler is 70% mended, word gets out and Mr Crisp's people come for the Halt in
   three lots, using the raid rules and his friends and defences from Home Ground's raids. His choice beforehand: hold the
   Halt himself, or ask Deck Town (if Imre gave his word in The Deeds) to send men, who hold one side.
4. **On Time** (drivetrain): out to the Deck Town loop, then flat out through the rail gate at the dam's foot (the gate's
   broken pose, `iron/rail-gate-broken`), find the wet wall that tastes of salt (the clue; nobody explains it), and bring
   her home to Pim's platform, where his clock says 2:15 whenever he pulls in. The Mule is his (`iron/mule-owned`, which
   the merged scene already reads).

**After it.** Mrs Vane's train is gone: her remaining kiosks run dry over the next sittings and close tidily, and her
fourth letter is shorter than the others ("Well. V."). The Milk Run opens: the Mule carries water from the Halt to Tin
Town or to Deck Town, as often as he likes, for a little scrap, Pim commenting on his stopping. Once he has driven it by
hand twice, Jax or one of his people can be taught to run it on its own, 40 minutes of play per run counted across
sittings, with the sum shown (Kyle's "by hand, or set running" ruling of 16 and 21 November).

**Controls for the train:** W throttle, S brake, slow because she is heavy, no steering, Space for the whistle; only
hitting the gate too slowly can fail, and then he backs up and goes again. The real numbers of section 2 (80 kN, 100 kN,
the masses, 295 m to stop full) stand.

**Fair for a pre-teen:** nothing he has can be lost; each step restarts with one press; Easy numbers from section 4.

**The save:** the next version adds to `mule` (the lookout, the charge, the boiler and wagons with their clocks, the jobs
won, the Milk Run's runs and whether it is set running). Ledger marks: `iron/coupling`, `iron/yellow-line`,
`iron/rail-gate-broken`, `iron/mule-owned`, `iron/milk-run`.

**Sound cues** to name and register behind `home-ground`: `home.mule.whistle`, `home.mule.charge`, `home.mule.gate`,
`home.mule.platform`.

## Checks

- `tools/test-home-ground.mjs` by behaviour: opens after the wagon; the watched line adds a guard; each work clock and its
  stop when short; the four jobs and their marks; Deck Town's men only with Imre's word; her kiosks close after the Mule;
  the Milk Run by hand and set running with its sum; a save from the previous version loads unchanged.
- `tools/test-iron-mule-easy.mjs` for jobs 3 to 6 and the Milk Run on Easy (8 in 10), the lane tier, the rule 23 guards,
  the rail-step suites, `test-iron-line-scene`, `test-p4-audio` with the new cues, and `npm run build`. One independent
  review. Claude drives every branch and the train by hand.

## Claude answers

**29 November 2026, the choices** (the questions file, commit `1312b538c`): all approved. Ten 40 kg timber bundles for
the lookout; twelve scrap a Milk Run, the board showing runs, the time toward forty minutes and the total; her other
kiosks run dry in three stages across three later sittings in the `mule` record, with plain reports and the fourth
letter; only the world-job and Home Ground adapters extended for the train controls, roof carrying and raid bodies.

**29 November 2026, the Milk Run's pay and the suite search** (commit `f7468874c`): approved. Twelve scrap a run by hand,
eight a run set running, teaching free after the two hand runs, the board showing both rates; run every matching short
suite and the named guards, and leave the night-only suites to the night.

**29 November 2026, the Blender guard** (commit `e38db93e8`): right to leave it. That stale assertion was Claude's and is
re-recorded on integration (`c6d9d2019`); merge `origin/integration/wasteland` and rerun `test-blender-output` only.

**29 November 2026, the full-check fixture** (commit `0a6417d34`): approved; leave the old fixture in Windows Temp, keep
later fixtures in your lane's ignored scratch folder and recycle them at handover.
