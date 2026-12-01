# Director decisions

Standing decisions D1-D7 are approved in [SPEC.md](../../SPEC.md), section 15.
This log is for choices the spec does not settle. Record the choice, reason,
and how to reverse it before continuing.

## Keep these: fun that looks like a bug (Kyle, 24 October 2026)

Never "fix" these. A card that would change one must say so and ask Claude first.

- **Summit Run hillside:** fly off the edge and you can drive along the side of
  the mountain and jump back up onto the course. Keep it driveable.
- **Monster truck big air:** the Titan launches off cars it drives over
  (restored by FUN-TITAN-LAUNCH).
- **Out of the Bowl (Kyle, 20 November 2026):** a truck that jumps high enough
  flies over the Bowl's wall into the stands and beyond. Kyle: the best moment
  of the night. Keep it; BOWL-OUT-SIM gives it ground to land on and a way back in.
- **A front flip, then a backflip, in one jump (Kyle, 20 November 2026):** "totally
  impossible physics but amazing." Keep it; BOWL-TRICKS-ALL names it the Yo-Yo.
- **Back in through the Bowl's wall (Kyle, 29 November 2026):** after Gratian leaves the arena he can drive right through
  the wall to get back in. "He'd like to keep the ability to drive right through the wall after he leaves the arena."
  Keep it; no Bowl card may close it.
- **Rock jumps at the monster truck training ground (Kyle, 29 November 2026):** Gratian "was absolutely loving" taking
  massive jumps off the rocks there with the Koenigsegg. Keep the rocks and the air.

## Over the top on purpose (Kyle, 29 November 2026)

Kyle, on Gratian's play: "He loves the funny glitches, the unexpected things that aren't realistic....just loves the Show
Night tricks. So with that in mind, we should always have certain mechanics in mind that bend the laws of physics from
time to time, or even just comically over the top things, like all those air tricks in the truck, or if you hit a person
in the mad max, you could send them just flying off into the distance. and if they had a rocket launcher shooting at you,
maybe go flying far enough into the air and then explode into fireworks. I know he'd love to ram things, blow things up
etc... the kind of things an 11 yo boy loves and finds funny."

- Every new mechanic's design names one physics-bending or comically over-the-top moment, beside the real numbers that
  run the rest of it. Realism stays the base (photo-real looks, real numbers in lessons and work); the comedy is the
  spike on top, never a replacement for it.
- People hit or blown up go flying, comically far, and never bleed (no gore for people); a raider with a rocket launcher
  goes up and bursts into fireworks. Ramming and blowing things up should feel big and pay off.
- A glitch Gratian laughs at is reported to Claude before anyone fixes it; it may belong in "Keep these".
- Kyle, the same night: in the Scablands, when you run raiders down on Night 2's chase, "that'd be a perfect, absolutely
  perfect way to show the guy flying into the darkness and explode into a series of fireworks", and "maybe not all of
  them explode. some might just go flying. others might explode." Card RACE-RAIDERS-FLY.

## A mission board in Tin Town, and a tunnel under an enemy's wall (Kyle, 29 November 2026)

Kyle: "maybe one mission could include clandestinely using the boring machine to bore under an adversary's wall into
their base and we could create a secret way in where we could walk around, explore, buy things, see people, talk to
people, avoid detection, be detected, steal things, including fireworks or ammunition and weapons. we could sabotage
buildings by setting charges and exploding them, then quickly returning back through the bored tunnel to our vehicles to
rush to safety, then we'd be chased and have to engage out in the scablands. The tunnel would have to have a shed or
building or door that would hide it, but initially, the boring machine must be transported and hidden somehow, maybe in a
building that needs to first be built. we'd need to have a scout find a few places to choose from, and destinations to
get to. this would probably be later in the story. I think missions would need to be offered on a mission board that he
could check on. Kind of like a board somewhere in Tin Town that would give ideas of what he could do, the value and
potential of what the reward is. They wouldn't all be opening up at once either. there'd need to be progressive reveal."

- **The mission board** (card STORY-MISSION-BOARD, Claude designs it first): one board in Tin Town that shows what he
  could do next, what each is worth and what it might win, a few at a time, more as the story and his ground allow.
- **Under the wall** (card STORY-TUNNEL-RAID, later in the story): a scout finds places to choose from; a shed is built
  to hide the boring machine, which has to be hauled there unseen; he bores under an enemy's wall and comes up inside
  behind a door that hides the tunnel; inside he walks, looks, talks, buys, sneaks or is caught, steals fireworks,
  ammunition and weapons, and sets charges; then back through the tunnel to the vehicles, and a chase and a fight out in
  the Scablands.
- Kyle, the same night, on the first brief: "the mission board itself is one thing, but the design of the mission is
  another. it's the latter that I thought needed Fable." And: "Sounds like you've taken the entire idea of the tunnel raid
  and turned it into something that was done by a scout, not by a player. This would be a complex design, not a simple
  little mission. a lot of freedom from within that town. GTA VI style, or other RPG style of possible design." So the
  player does everything (the scout only points at places worth a look), and inside the wall is an open, living town with
  real freedom, designed as systems that make many stories, a feature of many cards. Fable designs it at high effort in its
  own session; the Director designs the mission board.
- Kyle, then: "the over the top moment should really be that the boring machine or a vehicle could end up driving around
  the adversary's yard creating massive havoc. Maybe able to bore through the side wall and smash up and collapse
  buildings." And: "this is better, the idea gets proposed by someone and a scout is dispatched. a scout is a scout, not a
  builder. and the direction you're going with systems not scripts is exactly the right way."
- Kyle, 30 November 2026, on the six questions at the top of `docs/story/under-the-wall.md`: he agreed with the first
  five. The Rats' Nest is the front yard of Ratchet, a town of about forty. He may knock down people's homes; everybody
  gets out, and it is never rewarded. This is the boring machine's first job in the story. Sump may be dealt with, and
  peace is always the player's to refuse. Sump's account book shows the water company paying the Rats by the raid. On
  the sixth, what the stolen fireworks do on Show Night: "a fireworks night but without spelling anyone's name out.
  just a great fireworks show."


## Kyle, 17 November 2026: earned cars race in most places; what the helicopter needs

- "An earned car should be able to race in most places." No limit that differs by difficulty: that "is adding difficulty
  without adding anything interesting". Perhaps one top of the line car must be flown to a top of the line course, "maybe
  that's it" (card EARNED-CARS-ANYWHERE: the McMurtry Speirling).
- Gratian is not excited about the helicopter at this point. Kyle expects two things to change that: the wildlife, and a
  joystick ("that's gonna make a big impact on the fun of playing").
- "It took me over 40 minutes to put out a forest fire yesterday, so that makes gameplay challenging." Not yet acted on:
  the helicopter's story waits for Kyle's word.
- Open, Kyle's own question: how a player is meant to discover the other courses from the air. The map shows many places;
  the world cannot be a hundred kilometres.

## Kyle, 16 November 2026 (evening): rounds and slices are a guide, not a stop

Said on seeing a Codex job stop several times on the Everburn's sixth slice: "at some point the rule was 3 turns, then I
said it could increase to something more, like 6, but it ended up being taken as a hard rule. if we need more slices, then
we need more slices. there comes a time when another slice wastes time, but I think we're improving with the
photorealistic multi-turn cuts and builds. it's turning out nicely. We just need to make sure the game play remains
engaging."

- No count of rounds or slices stops a card. A card gets another for as long as each one makes the thing better; it stops
  when two in a row have not, and then the method changes (SPEC 0.11, AGENTS.md "Stop rule").
- The look built in several rounds is going the right way.
- What every round is for is play that stays engaging. Claude judges that by playing by hand before Kyle tries a thing.
- What stopped Codex that evening was not this rule (Claude's note): Claude's own script ran each job for eight starts
  and ended it after three starts with no commit, and four times Codex rightly stopped to ask for a design ruling.

## Kyle, 14 November 2026: the Scablands (after playing the Everburn, and on seeing the land rebuilt)

- The Everburn's first two jobs are not fit to be seen and Gratian must not find them. Both
  switches are off until Kyle has tried a remade job (card EVERBURN-REMAKE).
- Build the land before the jobs: "doesn't it make sense to expand the scablands first so we
  have a larger canvas to work on?"
- "When our race courses run many km, then the scablands must be even larger. The art must
  reflect a new land, the danger must be felt from game play. Route choices must be decisions
  the player should weigh."
- The small map on screen "is entirely ridiculous".
- Hills and other terrain: "hills and obstacles that we can hide behind or drive over and
  likewise the opponents do the same". "A wide flat land is great for a major skirmish, but
  sometimes a hide and seek game could be fun too."
- An idea for later: a version of the old "Scorched Earth" game tied to the Lab's lessons on
  parabolas, with "our tank in one place" firing at fixed places, "or maybe a catapult".
- "You can't walk or drive through buildings. If we drive through buildings, they must collapse
  and cost scrap to rebuild."
- On seeing the new map and the regions: "This is so far really good. Coming along nicely."
  "Curious what it would take to make things more photo-realistic? I think more photo realism
  (doesn't need perfection) could make a lot of the game play really enticing."

Where each is built: card SCABLANDS-LAND, round 4.

## Kyle, 19 November 2026: the Bowl must be far larger

On the Bowl as rebuilt that day (a 140 m ring with 16.5 m between the wall faces): "it's absolutely tiny... this would
even be too small for bmx riders. A larger bowl would allow much more diversity of play and options. The current bowl must
be substantially expanded and be proportional to the bodacious and fun gameplay that we can introduce." Card BOWL-EXPAND,
built by a Fable session at high effort.

## Kyle, 19 November 2026: three Blender art cards go ahead

Asked whether to start the held Blender model cards on Fable overnight: "Yes, start them." The 11 November hold on new
Blender art cards (below) is lifted for CAR-ART-BULLY, WILD-ART-DESERT and WILD-ART-CITY only. Every other new Blender
model card still waits for the list of code-drawn work.

## Kyle, 11 November 2026: draw in code before building model files

On Old Smoke's furnace, round 2: "this art looks toy like." Then: "are we putting effort into creating 3d assets
where we could instead just be using impressive HTML?" and "elsewhere in the game I see the potential ... we're
grinding away on assets that are insufficient."

- Fire, smoke, sparks, light, dust, water, weather and surface wear are drawn by the game's own code.
- Flat pictures (story cards, portraits, maps, menus, Lab pictures) are drawn as HTML pictures.
- Model files are for shapes a player drives around; their surfaces come from photos (`docs/ART_LINE.md`).
- Claude lists where code-drawn work would lift the rest of the game most, and new Blender art cards wait for that
  list. To reverse: Kyle says so; the art line's older kits are unchanged.

## Kyle, 11 November 2026: a boss needs a reason

"Each of these bosses just runs around in a circle... We should have something lead up to a boss fight that is
compelling, not just new bosses." "Escorting cargo could be a kind of recurring mission in the scablands that results
in skirmishes and battles." "I just don't want all this effort being put into a graphic if we're not going to bring
it out for good reason." On Claude's design page: "I won't have time to read it - do your best then build from it."

- The design is `docs/FEUDS_AND_RUNS.md`: feuds between communities, recurring escort runs, field battles and
  Scrapdome challenges, and three rules every boss must pass. Claude builds from it.
- A machine gets photo-quality art only when that page gives it minutes on screen. To reverse: Kyle says so.

## Kyle's decisions on how we work (moved here from AGENTS.md, 9 November 2026)

`AGENTS.md` now states today's rules only. These are the decisions behind them, oldest first.

- **24 September 2026.** AI-written code: redoing is cheap, so fix forward, keep the recipe and
  not the output, one version of every binary, evidence used once, replace means remove, delete
  and do not archive (SPEC 0.7 and 0.8). History was rewritten that day (CLEAN-09).
- **4 October.** Build more, record less: this is a game for two people on one laptop. Check
  once, 30 minutes at most on one failure, one run-log line per merge, extra helpers only for
  saves, releases, money and pay, and art rounds (rules 1 to 6).
- **11 October.** "Yes", after one shared test slot held every team's merges back for hours:
  only frame timing needs a quiet laptop; a frame check is one simple run; no frame checks on
  art; no new test machinery without a card (rules 7 to 10).
- **12 October.** The factory (`docs/FACTORY.md`): test by what changed, merge as soon as it is
  green, one daily full check, limits on lanes, Kyle sets direction (rules 11 to 15). Claude
  answers a question on its card (rule 16). Reviews by kind (rule 17). Kyle follows the build
  in Cockpit (rule 20; merged 25 October).
- **13 October.** Codex's lead may settle a small question after an hour (rule 16). The Release
  Manager pushes `integration/wasteland` after every release, replacing D8 of 24 September.
  Claude may run the binary compaction and force-push it without asking; `master` is never
  rewritten (rule 22).
- **14 October.** A first-race load over 5 seconds is a warning, not a failure (rule 8).
- **15 October.** Ship when green: "many things are being held up because they need my
  explicit approval to merge or go live after tests pass... it's a bottle neck when I'm not
  around, and it's a bottle neck when I am around... I trust yours and Codex' ability to run
  these builds together. I don't need much involvement during the building phase." Standing
  approval and never redo a passing check (rules 18 and 19). Fix forward covers live releases.
- **24 October.** Right-sized checks replace "lane tier before every merge" (Gates). At most
  two heavy jobs at once: three caused timeouts that cost reruns (rule 7). Cloud sessions start
  from `integration/wasteland` and never merge.
- **30 October.** "Use Performance": the frame check gates on Performance on the HDMI screen
  alone; High keeps its pass while its scene and code are unchanged (rule 8).
- **5 November.** "We don't have to recreate absolutely everything": a permissively licensed
  library may be named on a card by Claude (`docs/MACHINES.md` section 12).
- **6 November.** Art generally needs more than three rounds; six rounds per art card (SPEC
  0.11). The factory learns: what we learn goes where the next job will read it (rule 21).
- **Undated.** Stop rule: if a card cannot meet its acceptance with the tools we have, stop
  and ask; never ship a placeholder or stub as the finished thing.

## 2026-09-22 PDT — FND-10/FND-11 order

- Decision: Use FND-10's integrated seven historical fixtures as the
  prerequisite for FND-11, then complete FND-10's storage-budget design with
  FND-11's verified pre-migration backup in place.
- Reason: Four valid archived ghosts exceed the 4 MB localStorage budget.
  Moving them safely requires a recovery copy before changing their storage
  format. The fixture work is complete; the budget work remains open.
- How to reverse: Revert the archive migration and keep the unmodified raw
  localStorage shape; the FND-11 export/import and backup feature can stand
  independently behind its development switch.

## 2026-09-22 PDT — BUG-10 D-pad direction map

- Decision: Up fires UFO swap, Right fires bomb storm, Down fires crossbow,
  Left fires star shield. Each weapon fires once per new press.
- Reason: This follows keyboard weapon order 1–4 clockwise from Up and leaves
  analog steering, pedals, camera, and gear controls unchanged.
- How to reverse: Change the mapping in `src/app.js`, its fake-gamepad test,
  and the HUD/help text together, then rerun the input and browser gates.

## 2026-09-22 PDT — FND-10 storage unit and scope

- Decision: Interpret the 4 MB budget as 4,000,000 bytes of localStorage
  keys and values across the whole game origin. Count UTF-16 storage bytes.
  Keep gallery images and automatic backups in IndexedDB, as the spec says.
- Reason: The spec allocates gallery images and backups to IndexedDB and
  allows up to 60 gallery images per player; a 4 MB limit on every storage
  system combined would contradict that design. Four valid archived ghosts
  already push the modeled localStorage origin to 4.08 MB, so the hard budget
  still needs a lossless storage change after career backup is in place.
- How to reverse: Change the budget definition and rerun the seven save
  fixtures and the storage model before moving any production save data.

## 2026-09-22 PDT — FND-05 base

- Decision: Build the integration branch from the isolated green foundation
  commit that contains FND-04 and FIX-01..03.
- Reason: The checkout called `master` remains the live game. Its three known
  red suites make it an unsafe branch point for parallel work until these
  repairs land. Keeping it untouched avoids a source reload during a race.
- How to reverse: Move `integration/wasteland` to a later tested `master`
  commit before feature work; preserve the foundation commits as a separate
  branch.

## 2026-09-23 PDT — CMB-07 initial aim bounds

- Decision: For the first aimed-bolt implementation, cap homing at 12 degrees
  from launch direction and turn at no more than 90 degrees per second.
  Bombs inherit thrower motion and may lead at launch, but do not steer later.
- Reason: Section 3.2 calls for a small homing cone but gives no angle or turn
  rate. These bounds are narrow enough to keep misses and counterplay while
  allowing a bolt to track a car that changes lane during flight.
- How to reverse: Tune the two values in `src/wasteland-tuning.js`, update the
  CMB-07 tests, and rerun the crossbow hit-rate and Wasteland balance checks.

## 2026-09-23 PDT — SAVE-01 completed combat loss reward

- Decision: A completed armored Wasteland loss can earn the positive hit and
  wreck bonus, within the spec's 25% base-win cap. It does not debit saved
  credits. Abandoned or timed-out events earn no bonus.
- Reason: The approved design rewards combat actions and says saved credits
  are never taken by combat. A player who fights well but loses should still
  see that bounded reward. CMB-03 records actions; SAVE-01 alone changes money.
- How to reverse: Change SAVE-01 eligibility and rerun save migration,
  settlement-idempotence, result and balance tests before release.

## 2026-09-23 PDT — CMB-02 active front spikes

- Decision: The front spikes already visible on every Wasteland combat rig
  count as equipped when `wasteland2` is on. Only a front-face strike applies
  the 1.5× damage bonus to the other car. A rear or side contact does not.
- Reason: The art shows the spikes on each combat car, while the armor rule
  already reserves a 1.5× spike multiplier. The visual and collision rules
  should agree before kit purchases arrive.
- How to reverse: Add an explicit equipped-bumper state with its future kit
  purchase, update the rig and CMB-02 contact tests together, then rerun the
  three-car browser scene and ordinary replay controls.

## 2026-09-23 PDT — CMB-03 initial combat style tuning

- Decision: Use a separate combat combo with a five-second window and a
  maximum multiplier of five. Each positive player-owned armor hit earns
  100 times the current combat combo in style points. A player-caused wreck
  earns 400 more, once. Apply the existing score multiplier.
- Reason: Combat actions should appear in the existing style score without
  changing the near-miss chain. A five-second window and five-step cap match
  the familiar near-miss timing, while a wreck earns a larger clear reward.
- How to reverse: Tune these values in `src/wasteland-tuning.js`, update
  CMB-03 score tests, and rerun combat balance before the switch leaves dev.

## 2026-09-23 PDT — CMB-04 on-foot ammo timing

- Decision: Define the capped ammo pickup effect in CMB-04, but do not spawn
  ammo crates in car-only races. Activate them when the on-foot inventory
  and fighter controls exist.
- Reason: A car cannot use foot ammo yet. Showing crates that nobody can
  collect would mislead players and consume useful pickup slots.
- How to reverse: Enable ammo spawn when FOOT-01 provides an on-foot actor,
  then test player and CPU collection, save behavior and road visibility.

## 2026-09-23 PDT — CMB-08 roadside traffic callouts

- Decision: A low-tier traffic hit says `TRAFFIC SHOVED CLEAR`; a high-tier hit
  says `TRAFFIC OBLITERATED`. The existing traffic-wreck browser scenario now
  checks the new event, visible debris and no player crash or time penalty.
- Reason: The new physics replaces the old traffic wreck and crash rule. A
  short callout confirms the outcome during a fast race, while the old browser
  assertion describes behavior Kyle asked us to remove.
- How to reverse: Change the two callouts and the CMB-08 focused and browser
  assertions together, then rerun the full browser and balance gates. Keep
  the flagged no-crash rule unless Kyle changes it.

## 2026-09-23 PDT: GFX-01 presentation and evidence

- Decision: Read crew, pose and action state through a pure presentation
  selector. Missing visual event windows may be recorded by the simulation,
  but they cannot delay an action, grant immunity, consume ammo or change
  movement. Keep the old injected-loader seam for the pipeline controls.
- Reason: Twelve required animations need reliable successful-action timing;
  reacting to a held fire key would animate shots that never occurred.
- How to reverse: Replace the presentation contract and its focused tests
  together while retaining the existing simulation behavior and fingerprints.
- Evidence: Test assets and renderer behavior automatically. Independently
  review each actual reference/Blender/game sheet and measured frame cost.
  A metadata score or three generated sheets alone cannot prove likeness.

## 2026-09-23 PDT: GFX-02 first-person allocation

- Decision: Allocate at most 8,000 visible triangles and three material draws
  to the hands and selected first-person tool. Reuse the crew's 1024-square
  texture set where practical; RPG and wrench may each share one additional
  1024-square set across crews. Measure added cost in the real course scene.
- Reason: SPEC 0.3 defines fighter budgets but gives no separate allowance
  for the new held-gear view. This is a Director allocation, not a quoted
  spec limit. Existing steering hands and flying projectiles are separate.
- How to reverse: Adjust this allowance with measured course-frame evidence
  before implementation exceeds it; retain the overall combat frame target.
- First-person motion uses the simulation's existing successful-action clocks.
  Empty last-rocket recoil remains visible, while reload must not insert ammo
  that is absent. Overhead/inspection views explicitly suppress the model.

## Decision template

## 2026-09-23 PDT: BUG-07 raider accuracy candidate

- Decision: After preserving enemy aim error, try a separate raider cone of
  20 degrees on Easy and 10 on Medium. Keep Hard at 0.03 radians and leave
  CPU accuracy, firing cadence, damage, target selection and limits fixed.
- Reason: The corrected report meets win and crossbow targets, but Easy has
  one CPU plus five raider hits and Medium has six CPU plus four raider hits.
  These two excess-hit rows justify testing less accurate raiders; they do
  not justify weakening target bands or changing the rival's working rules.
- Verification: Two short owner-hit probes first, then one complete candidate
  report. The shared CPU-cone test expectation changes to the explicit raider
  cone only because these are now separate approved settings. Independent
  review must retain all other behavior checks and exact player/legacy controls.
- How to reverse: Restore the reviewed 61a5e9 rule candidate's shared spread
  if the measured tradeoff is worse, retaining its correct seeded guidance.

## 2026-09-24 PDT: retain Medium improvement and revert Easy regression

- Decision: Reject the measured Easy 20-degree raider setting. Restore its
  previous 10 degrees, retain Medium at 10 degrees and keep Hard at 0.03
  radians. This reverts the setting that worsened the result; it does not
  introduce another guessed value. Rival accuracy and all target bands stay
  unchanged.
- Evidence: The wide candidate has wins 10/5/3 and enemy hits 5/4/6. Medium
  hits now pass, but Easy wins exceed the 95-percent upper limit and its hits
  still exceed three. A final report is required for the retained settings.
- Guidance: Wider bias exposed a numerical error: midpoint velocity was
  retained as endpoint velocity. Independent diagnosis supports steering with
  half the budget before movement and half from the actual endpoint after
  movement. The total turn limit and player/legacy paths remain unchanged.
- Tests: Independent checks retain all timing and control tolerances. Because
  Easy and Medium now share the same cone and seed, the strict RMS ordering
  becomes equality within 1e-12 for those two, with Medium still above Hard.
  The explicit map and wider-than-CPU check follow the selected settings.
  An added turn-budget regression rejects a deliberately doubled budget.
- How to reverse: The rejected wider candidate remains committed as d61a2d3.
  Restore prior reviewed configuration if the final report shows a regression;
  do not relax target bands to claim completion.

## 2026-09-24 PDT: CPU UFO is a defensive AI action

- Decision: Keep physical CPU pickup and the safe actor-specific jump API,
  but reject immediate automatic use. Medium/Hard AI holds a collected UFO
  until an incoming player crossbow bolt meets the existing defensive threat
  check. Preserve its reaction time, cone, height, closing-path and shield
  rules, as well as all checkpoint/lap limits and attack scheduling.
- Evidence: Candidate 9c519fd changes Medium wins from 6 to 4 with the flag
  off, and 5 to 4 with it on. Both fall below the 45-percent lower limit.
  Flagged seed 1989 enemy hits rise from 4 to 7. Forty pinned Medium races
  identify the lost winning seeds as off 1989/1995 and on 1992; their jumps
  began about 130/184/82 m behind. A simple minimum deficit would not prevent
  those regressions. The original immediate-use candidate remains committed.
- Verification: Independent tests first prove holding without a threat,
  ignoring a harmless bolt, defensive use, unchanged attack cadence and
  common-time outcomes. The two previous AI-immediate-use test groups change
  to the explicitly selected policy; direct safe-use assertions stay intact.
  Then run short affected probes before final off/on reports and lane/build.
- Scope: Root takes the narrow combat-ai.js implementation hook. This does
  not change the player's UFO, stock range, collected charges, damage, aim
  tuning, saves or target bands. It does not claim defense against every
  weapon type. Broader tactical choices remain future AI work.
- How to reverse: Restore 9c519fd's immediate-use policy for comparison;
  keep the candidate out of integration if its measured regression remains.

## New decision format

- Date and card:
- Decision:
- Reason:
- How to reverse:

## 2026-09-24 - EGG-02 wall grounding

- Decision: Widen only the final salt-flat half-width from 120 to 225 metres.
  Keep the hidden road centerline, floor height, entrance and wash unchanged.
  Existing ground support and fitted rendering derive from the same width.
- Reason: All three route probes place terrain at 62 to 73 metres beside a
  gate floor near 34.44 metres. A 420-metre wall on the current flat would have
  its outer sections buried by 28 to 39 metres. The wider flat leaves a
  15-metre ground margin beside the required wall.
- Verification: Independent red tests first cover outer wall support on all
  routes and unchanged wash, ordinary road and shortcuts. Actual browser
  fidelity images must confirm grounding. No visual-only terrain workaround.
- How to reverse: Restore the previous final width in hidden-road.js and keep
  the wall feature in development until another measured placement is ready.

## 2026-09-24 PDT: CAR-01 scrap, hold and migration

### Economy

Scrap belongs to each named player's Wasteland career. It never converts to or from racing credits. After that player has discovered the gate, a completed Wasteland event awards 80 scrap for finishing, another 120 for winning, 15 per player-owned armor hit (at most 10), and 60 per player-caused wreck (at most 4). Before discovery, the existing Mad Max Duel keeps its current reward rules. A completed loss keeps its earned scrap. An abandoned event earns none. Each settled run key pays once, including after reload. Existing ledge salvage crates award 25 scrap each, capped at three in a completed event. The simulation records collection; scrap stays unbanked until event settlement. The settled-run identity prevents duplicate payment after reload, with no new pickup journal in the save. No difficulty or Pro multiplier changes scrap.

At full rockets and armor, the current ledge crate refuses collection. Once the player has discovered the gate with `wasteland2` enabled, collecting on foot and in reach may take the crate for scrap even when those resources are full. Keep the old resource-only rule before the gate and with the switch off. This is a small change to the existing pickup, not a new spawn or currency event.

The four starter weapons stay free. Levels bought with credits before migration keep their levels. A later upgrade costs 150, 300, or 600 scrap for levels 1, 2, or 3. A new weapon costs 400 scrap; crew costs 300 at its rank gate; each car's Scrapper, Raider, and Warlord armor kits cost 350, 950, and 2,500 scrap. Content without a working purchase or grant action remains unavailable rather than charging for a placeholder. The shop shows scrap and prices when `wasteland2` is enabled; the ordinary garage still shows credits. Post-gate Wasteland events add no racing credits or racing milestones. These prices let a player buy an early upgrade after one or two wins while keeping the top kit a long goal.

### Territory map

The eleven existing combat courses are assigned exactly once. Warlord order is the order in SPEC 3.9:

| Warlord | Courses or arena |
| --- | --- |
| Sawtooth Sal | Pacific Canyon, Red Mesa |
| The Dustmonger | High Country, Ridge Rally |
| Mother Mirage | Azure Riviera |
| Gearhead Gunn | Eifel Crown |
| Kettle Kingpin | Titan Monster Arena, Scrapdome events |
| The Twin Vultures | Alpine Serpent |
| The Tollkeeper | Neon Docks, Salt Flats Convoy Raid |
| Baron Blackiron | Harbor & Highlands, Cloudbreak Skyway |

The Scrapdome and Salt Flats entries are future event venues, not extra copies of a course. Only playable, completed Wasteland events after gate discovery can add hold. A win adds 25 hold to its territory, capped at 100; a loss adds none. Four wins, including repeats on an available course, fill it. This avoids locking progress behind racing garage purchases. Full hold opens that warlord's fight once its event exists. Beating that fight once claims the territory, adds the banner and grants its specified kit parts. Full hold does not itself grant the parts. A claimed territory cannot lose hold. Future venue and boss events must use stable event IDs and the same settlement rule.

The map is available after this named player discovers the gate. It shows the eight territories, assigned courses, hold out of 100, locked or available warlord fight, and claimed banner. It does not let a player start an unbuilt event.

### Save and migration

Keep `profile.wasteland.version` at 1 and add `scrap: 0` and one default entry for each of the eight territories to the existing versioned object. Each territory value is `{hold: 0, claimed: false}`. Keep existing `discoveredGate` and every other established field. Normalize missing or damaged scrap and hold to bounded nonnegative integers; preserve unknown fields. For any future version, preserve the nested object without modification and block writes. Existing `profile.weapons.levels` moves to `profile.wasteland.weapons.levels` unchanged through the established backup-first migration. Additive defaults never erase levels, credits, cars, records, gate discovery, or other existing player data. Use the existing `settledResults` identity for race payouts including collected salvage. Later warlord grants must share their completed event identity. Each historical fixture must load through memory-only storage, with a verified pre-migration backup when a write is needed.

### Why and reversal

The event rates reward a finish and visible combat without making repeated hits unlimited income. Four wins make hold legible and reachable on the first free course. Reusing version 1 fits the existing additive normalization and backup gate. To reverse the tuning, change the pure economy catalog and tests; do not remove earned scrap or claimed territories from saves. To change territory allocation or hold thresholds after players have progress, write a migration that preserves each named player's earned hold and claims.

## 2026-09-24 PDT: GFX-01-P1 Rook technique trial

- Decision: Trial one continuous skinned body with connected jaw and neck on Rook, with padded painted UV islands for skin, hair, clothing, gloves and boots in the existing texture/draw budget. Compare matched round-3 and trial views in Blender and game. Convert the other seven only if Rook likeness rises from three to at least four without another score or budget regression. If it fails, keep the round-3 GLB and try a retopologized sculpt. Two stalled rounds and visible projection seams require the approach change.

## 2026-09-24 PDT: EGG-02-P1 wash banks and Rustwall materials

- Decision: Trial a continuous eroded bank inside the existing collision box and instanced placement, with asymmetric slope variation and an overlapping foot. Paint distinct steel, soot, hulk paint and localized rust within the existing wall draw and texture allocation. Round-3 wall and wash resemblance remained three and two. Reverse by rebuilding prior GLBs from the previous rustwall.py revision while retaining collision and scene contracts.

## 2026-09-24 PDT: BAL-02 proof before tuning

- Decision: Add a legal deterministic strong-player policy to measure CPU wrecks before changing weapon damage. The current `all` policy fired no crossbows, landed one rival hit and caused no wreck in a flagged Easy seed-1989 trace. Trace Easy raider hits by owner and shot before choosing a narrow correction; earlier retained sample attributes five of six Easy hits to raiders. Preserve the flag-off path and existing win bands. Reverse by removing the new policy or restoring the prior seeded aim parameters.


## 2026-09-24 PDT: BAL-02 accepted candidate for review

- Decision: Extend only Easy camp shot spacing from 0.8 to 1.6 seconds. The pinned trace showed paired raider hits about 0.8 seconds apart. Medium/Hard retain 0.8; aim, damage and CPU cadence retain their existing values. The first candidate passes flagged wins 8/5/3 and enemy hits 3/4/6, crossbow 12/26 and UFO/own-bomb limits. Revert the spacing if independent review or the lane gate finds a regression.
- Decision: Keep a separate legal-input pursuit sample that follows normal steering and adjusts throttle/brake to remain about 30 m behind the rival. It causes 2/2/0 player-owned CPU wrecks on Easy/Medium/Hard without changing damage. It does not replace the original seven policy runs or ten-seed no-weapon balance samples.
- Board completion: retired old BUG-06/07 active-slice instructions, named AUD-03 for residual full-race listening, and made first-person art wait for GFX-01-P1's technique while the yard depends directly on CAR-01. These complete the phase-2 board triage; old integrated work is preserved.

## 2026-09-24 PDT: CAR-01 migration and result review

- Decision: Validate the new scrap value and all eight territory entries in the raw startup migration check before any normalization write. Existing current-v1 careers also need a verified backup when those fields are absent. The failing regression reproduced the omission; failed and unverified backups preserve the original bytes.
- Decision: Results describe the currency actually settled. Post-gate Wasteland shows no racing-credit bonus or loss-charge promise. Course purchases still follow the existing racing garage, and the map labels future warlord fights as unavailable. Later warlord event work owns the boss fight and claim grant; CAR-01 only earns hold and presents progress.
- Reversal: Keep backup protection and earned balances. Any later reward or territory schema change needs its own backed-up migration and result copy.

## 2026-09-24 PDT: EGG-02-P1 joined canyon and smaller wall atlas

- Decision: Build two continuous presentation ribbons from existing collision bounds instead of repeating standalone bank modules. Preserve route, collision, RNG and floor; tests require bounded geometry, deterministic UVs, material/disposal safety and continuity. The documented replacement of instancing assertions must retain their geometric safety contracts.
- Decision: Trial 512-pixel wall atlases while retaining the wash atlas at 1024. Wall output falls from 15,394,464 to 7,236,656 bytes. Matched round-7 views preserve visible texture detail, but likeness remains three and needs changed salvage geometry. Texture size alone is not an art approval.
- Reversal: Rebuild with the previous recipe or atlas resolution if visual or frame review fails; keep the physical road unchanged.

## 2026-09-24 PDT: first art polish wave verdicts

- Rook round10 likeness remains2. Restore the reviewed round3 asset and generator; remove the rejected experiment and its test together. Keep the text recipe in107bb21, six compact scored rounds, and the next approach on GFX-01-P2. Hands wait for a winning Rook technique. No other crew conversion or beta promotion.
- Rustwall round10 and wash each score3. Accept the joined banks and smaller wall as a development improvement only. Final wall7,777,248 bytes and wash3,898,584 bytes; quiet render-CPU cost at most1.077 times baseline, under1.10. EGG-02-P2 owns the remaining facade depth, repetition, strata and grounding. Hidden Road stays dev.
- Arrival QA needs a new temporary memory-only player for each quality's first invitation. Reusing the discovered player correctly auto-enters and invalidates the old second invitation setup. Preserve all invitation and navigation assertions.

## 2026-09-24 PDT: yard and fitted kits before code

- GFX-03 uses nine car-specific Blender kit files, named tier/breakable parts and shared painted metal design. Keep existing thresholds, CPU Scrapper default, socket ownership and loose-part timing. Authored geometry replaces the visible primitive path after loading; any fallback serves loading/failure only. Proposed advisory targets are 4,000 near and 1,000 far triangles per car and 5 MB for the family; measure actual draws and four-car frame cost within 10 percent. Purchases and race rules are unchanged. Reversal restores prior presentation without changing inventory.
- GFX-04 keeps the car in the existing exploring/arrived journey, with live yard scenery behind career/map/Armory/crew panels. A single App guard checks both switches, discovery, active player/state ownership and the revisit marker when present; check again after profile refresh before spending. Scenic arrivals need no revisit marker. Credit garage, player switching and race setup remain menu-only. The old arrival dialog hides only for the active yard home, and panel navigation does not end the visit.
- Yard art sits behind the physical gate and uses actual A/B/C ground support. Keep x +/-8 m and gate-local z 5.5 to45 m clear for current cars. The camera frames the parked selected car in both screen aspects. Initial yard allocation: at most25,000 triangles,8 draws,3 local painted atlas sets; validate full scene frame cost within10 percent. Arena bowl is scenery until the future arena framework exists. Three independently scored art rounds are required. Reversal removes yard scene/panel hooks together and restores the temporary endpoint without changing discovery or inventory.
- Independent red tests: kit assets/runtime4 failed as expected; yard App5 and yard scene/assets9 failed as expected. Scenic tests preserve the existing one zero-charge abandoned-history entry, rather than incorrectly requiring no history change. Real saves remain untouched.

## 2026-09-24 PDT: measured yard and kit corrections

- The first yard game review exposed a rendered ground wedge about 2.6 m above the existing flat physical yard. The new vertical-ray regression fails on routes A/B/C. GFX-04 may change only hiddenRoadGroundGeometry in world-surfaces.js to follow the actual flat boundary in its presentation mesh. Keep collision, ground support, route, obstacles and simulation signatures unchanged. This is a renderer correction, not an expanded driving area; review whole-scene frame cost afterward.
- GFX-04 may extract the existing Armory content in screen-armory.js for the yard panel, preserving its menu output. Use one content scroll region and keep the parked car visible beside desktop panels and below the compact portrait home panel. A separate scrapdome-review scenario owns art captures; the yard-home scenario owns UI behavior. Two agents sharing a lane must not build its fixed QA output folder at the same time.
- Profile refresh retains each tab's selected player. Another tab selecting a player must not redirect the local purchase to that wallet. If refreshing the local registry actually changes the active profile, the parked visit must be rejected before spending. Independent tests cover both cases without reading real saves.
- GFX-03 first review found a Blender/game axis mismatch. Correct it before fitting panels. The new resource regression also found duplicate geometry/material disposal and an undisposed texture; release cached resources by identity, including late loads. Likeness remains two through round 2, so the next round derives plate contours from body and axle landmarks rather than scaling the same rectangles.

## 2026-09-24 PDT: actual vehicle fit and yard review

- GFX-03 may use `tools/audit-armor-kit-fit.mjs` to read production car geometry and sockets. Whole-car bounds include wheels, spoilers and mirrors; they cannot locate armor contact surfaces. The round-4 Titan and Viper views fail fit despite passing structural GLB tests. Use body-specific surfaces and cabin landmarks, keep wheel and glass clearance, and prove those two cars plus Falcone before rebuilding the family. Round-4 likeness remains two. Every car still needs an actual in-game fit check.
- A dropped authored plate must retain its shape and start at its fitted world location. Empty part nodes with offset mesh vertices do not supply the plate's location. An independent regression reproduced the center-of-car fallback drop; preserve the existing damage thresholds, 1.5-second lifetime, bounded pool and source-resource ownership while correcting presentation.
- Yard round 3 reaches likeness three with denser hulk banks and a clearer crane. Keep refining the irregular piles, dark metal, ground edge and barrier ring before measuring the final scene. The independent desktop Armory and portrait home review confirms a visible car, selected navigation focus and one content scrollbar. All-nine-car entry and camera checks remain required.
- Reversal: remove an unsuccessful art candidate while preserving the existing runtime assets and purchases. Do not change simulation, sockets or saved inventory to compensate for poor model fit.
## 2026-09-24 PDT: Rook neutral source before another rigged trial

- Start GFX-01-P2 in its own lane from 157639c. Commit explicit control-mesh and reference-landmark JSON plus the rebuilding script. Reconstruct the ignored Blender working file from those inputs on a clean checkout. First review front, profile and back neutral silhouettes at the reference scale. Rigging, paint and candidate export follow only after that silhouette is accepted and their independent tests are written. Current runtime Rook, other crew assets and the original generator stay unchanged during the trial.
- Source version 1 records metre coordinates, named garment roles and explicit near/far vertices and faces. Landmarks identify the exact approved image by hash and its measured pixels. Three independent tests start red on absent inputs and build script; they cover connected head/neck topology, source geometry budgets, reference controls and output-path isolation. Those structural checks cannot grant likeness approval.
- New Blender model generators must retain the existing no-write, Blender-free output plan. GFX-03 and GFX-04 initially failed that check and now implement it. The kit renderer and contact-sheet compositor are explicit review helpers: separate checks verify their ignored PNG or compact review-sheet output and that they never emit runtime models. The inventory still covers every script. Completed round sheets cannot be overwritten.
- Reversal: retain a rejected trial's small text recipe and review verdict, remove its unaccepted output, and keep the current crew usable. Hands continue to wait for likeness and all other art scores of at least four with the measured frame budget.
## 2026-09-24 PDT: combat body wear and all-car yard framing

- GFX-03 may extend the existing vehicle damage renderer with an optional combat-wear scalar. Read armor and wreck state only when active Wasteland rendering has its switch enabled. Keep the existing private paint owner, garage preset and collision deformation; grade scorch below 30 percent armor and use full wear for a combat wreck. Traffic, police and old callers retain zero wear. Reset pooled cars and repaired finishes exactly, without detaching wheels or inventing collision damage. Independent tests reproduced the missing selector and pristine low-armor paint before implementation.
- The first yard projection check used synthetic mesh-box corners and stale resize measurements. Replace that measurement with actual visible vertices, the identified player vehicle and a settled canvas/camera aspect. Its calibrated result failed four of eighteen car/aspect views. The presentation-only camera correction now passes all eighteen views plus five shop captures, with no wallet, history or journey contamination. Root reviewed corrected Titan portrait and Heritage landscape screenshots; both show the full car clear of the home panel.
## 2026-09-24 PDT: second-wave review corrections

- Kit body scorch now has an independent repair-step regression: changes to finish wear must not invalidate collision geometry. Split finish and shape caches. A second red case shows that scorch must never add clearcoat to a matte preset or polish an already rough finish; preserve exact preset reset. These remain presentation-only changes.
- The all-nine kit matrix now passes actual mounted-car, canvas and frame-readiness checks. Root reviewed all 36 car/tier/quality views. Glass and wheels are clear; low tiers remain too similar and Titan/Viper armor is sparse. This is fit evidence, not likeness approval. Batch the roughly 60 source primitives inside their stable named parts before measuring frame cost; preserve independent breakage and debris shape.
- Yard round 7 falls to likeness two after over-decimation turns car hulks into roof shards. Fix forward with fewer, larger recognizable bodies and retained tire/window volumes, taller inner barriers and supported industrial structures. Preserve the independently accepted eighteen car/aspect camera views. The baseline timing recipe pins 85fe35f and compares whole-scene A/B/A samples, both qualities and two views, with matching cameras, viewport, warmup, hashes and mirror strata.
- Rook's first neutral blockout is structurally valid but visually rejected. Its next source pass uses paired front/profile contours recorded against the approved reference, replacing generic symmetric sections. No rigging, painting, runtime replacement, other-crew conversion or hands work follows until the neutral silhouette is accepted.

## 2026-09-24 PDT: preserved budgets and measured surface corrections

- Yard round 10 remains within the original 25,000-triangle allocation: 24,190 triangles, three source draws and 7,612,148 bytes. Automatic approval review rejected a proposed increase to 29,000 as a weakened assertion; no test change was made. Removing broken filler and retaining twelve welded car hulks provided a compliant alternative. Root scores likeness/readability/grounding/consistency three; GFX-04-P1 owns remaining pile density, barriers and cranes. No beta promotion.
- Imported vehicle triangles must be welded before decimation; disconnected face vertices otherwise produce shards. Preserve recognizable body and tire silhouettes before composing a pile. For kit part batching, normalize the active UV layer name before joining. An independent binary-asset regression reproduced a full shell with only 0.8 percent usable UV area, then passed after the correction across all nine cars.
- The kit rear shell intersected actual loaded Falcone paint by 18.8 mm. An independent three-ray test now requires 2–65 mm exterior clearance. Fit the copied rear band against actual paint geometry with a local taper; preserve side, roof, wheels and glass. This is a presentation correction, with no changes to car physics or sockets.
- Yard Armory change handlers must accept either the menu Armory or the guarded yard Armory. A real-DOM test first reproduced ignored weapon/car selections. The narrow guard fix passes unchanged; the expected later wallet changes from 2,200 to 1,850 because this test now buys one additional 350-scrap kit. Purchases retain App ownership checks.
- The first 120-frame yard A/B/A sample keeps an unfavorable Performance-home CPU p95 result. Stable RAF cadence alone cannot grant the frame pass. Before optimization, repeat the same frozen scene with 600 ordered samples and dynamic quantiles to resolve baseline drift; retain both runs and the unchanged ten-percent CPU/RAF limit.

## 2026-09-24 PDT: accepted development yard and Rook method change

- GFX-04 final scene is the round-10 asset at 24,190 triangles, three source material draws and 7,612,148 bytes. It preserves existing physical support and route data; the rendered flat boundary follows the circle and includes its exact 225 m tip. Current home camera and all nine cars pass eighteen landscape/portrait projections; five shop/action views bring the browser run to 23 captures with zero issues. Independent Save Guardian and UI review cleared refresh ownership, rollback, historical fixtures and the 3.47 MB storage model. Shops keep guarded App operations and no arena/boss rewards.
- The approved 600-frame A/B/A yard gate uses pinned pre-card 85fe35f, matching cameras, 1280x720 pixels, two qualities, approach/home views and the complete production renderFrame. CPU p50/p95 and RAF p95 pass against both baselines: maximum CPU p50 ratio 1.10 and p95 ratio 1.0833. All mirror samples were reused; no refreshed-mirror or GPU timing claim is made. Retain the unfavorable Performance-home mean ratios 1.115/1.055 and the earlier 120-sample CPU p95 failure in the review verdict. Round10 remains 3/3/3/3 visually; GFX-04-P1 owns remaining density, barriers and cranes. Ten per-round review notes preserve the intermediate findings; the redundant task note is removed after merge.
- GFX-01-P2 neutral review rejected repeated elliptical garment rings and planar hair spikes. The next method is one connected trouser pelvis/crotch branching into shaped legs, independently traced front/back garment surfaces and curved irregular hair clumps. Record measured reference bands and an independent red topology/contour test before rebuilding. Reallocate existing detail within 8,000 near/2,000 far triangles. No rig, paint, runtime replacement or hands until the neutral silhouette passes.

## 2026-09-24 PDT: measured kit merge and next Rustwall wave

- Nine authored kit GLBs total 4,383,060 bytes, below the proposed 5 MB family target. Total source geometry is 3,440–5,094 triangles per car and eighteen independently named primitives. Some cars exceed the advisory 4,000-near/two-draw goals; keeping breakable parts distinct serves existing damage behavior. The quiet four-car 600-frame A/B/A test passes full renderFrame CPU p50/p95, means and RAF against both baselines: maximum p95 ratios High1.0572, Performance1.0678. Every branch contains300 refreshed and300 reused mirror samples;120 repair frames preserve body geometry buffer versions in each quality. This establishes the measured scene scope, not GPU completion time or a far-detail claim.
- GFX-03 final round8 scores3/4/4/3/frame4. Keep dev. GFX-03-P1 owns individually segmented plate shapes and stronger reference likeness. Preserve the existing local async cache, cloned actor finishes, deduplicated source-resource disposal, actual subtree debris placement and1.5-second lifetime. Body scorch is gated presentation only, never adds clearcoat or polishes matte paint, and resets pooled finishes without geometry churn. Primitive kits remain only while authored models load or fail; successful authored mounting hides them. Remove that fallback only with a later proven replacement path.
- EGG-02-P2 replaces repeated facade microdetail with welded/decimated existing car hulks and an authored unequal elevation/depth map, while retaining60,000 wall triangles,24 draws and three512 atlases. Reclaim rivets/interior tile geometry before adding macro forms; preserve400m×35m core,9m×7m moving gate and clear opening. Wash changes only joined ribbon contour/UV preparation inside the unchanged collision-box union, with shared XYZ/UV seams, two draws and existing1024 atlas. Root selected the top-right canyon background of the existing wasteland-art-direction.png as the labeled slope/strata/color target; it is environment context, not a close geological reference. Independent tests and a written reversal precede implementation; matched game review and whole-scene timing decide acceptance.


## 2026-09-24 PDT: phase-2 janitor evidence fold

- BAL-02 retained every nearest-target, stationary-exclusion, per-member and lap-renewal assertion when the old default-Easy 0.8-second fixture failed. The reviewed fixture now checks all three difficulties at 1.6/0.8/0.8 seconds. No target or shot-count check was removed.
- GFX-01-P1 restored the round-3 Rook GLB with SHA-256 `9dfa853187b707d30e7cd19f029efc3b1219e914d13ce68029d30eedeb8b911a` and generator `661eb808f94c338ba913b0fc8efdb9118d12984d0ba0669bc2e1de932d391857`. Round 6 was a failed topology/active-UV technical build before game capture; it was never a completed fidelity round. Its absent sheet is not an omitted passing result. The rejected recipe remains in text checkpoint `107bb21`.
- EGG-02-P1 replaced obsolete instance-count, prototype-reuse and half-turn checks after independent review because the new presentation uses joined banks. The stronger contract checks every vertex and triangle centroid inside the original oriented collision-box union within 2 mm on A/B/C, at least 100 exact shared seams, winding, deterministic positions/UVs, unchanged route/RNG, material/disposal safety, at most 30,000 triangles and two draws. Neighboring boxes may support a shared seam; physical boxes stay exact-hashed.
- Retain the unfavorable EGG-02-P1 concurrent round-6 High approach render-CPU p95 result: 10.6 ms loaded versus 5.8 ms baseline. The mirror's 30 Hz refresh changed the sample mix; this is a measurement caveat, not a passing result. Later quiet round-10 aggregate ratios were 1.069/1.077/1.000/1.000, with refreshed/reused strata recorded in its review. The model toggle establishes neither whole-terrain nor GPU cost.
- Janitor scope: fold these facts and remove the four consumed task notes. Keep current review sheets, runtime assets, licensed sources and active lane work. The literal-reference audit reports no candidates for unused modules, removed-feature tests or fully enabled switches; uncertain dynamic assets and exports require the scoped CLEAN-11 follow-up before removal. No history rewrite is authorized.


## 2026-09-24 PDT: neutral Rook trial and Rustwall coverage correction

- Rook neutral source checkpoint 5f663be is approved by Director and independent reviewer as the foundation for one rigged, painted candidate trial. Its explicit connected face profile follows measured brow, nose, lips and chin within two native reference pixels; source tests pass five of five. Near geometry is 7,986 triangles, far placeholder 184, crown 1.82999 m. Hair contact is corrected, but its angular cap and ribbon shapes remain a likeness risk for game review. This is not a likeness-four verdict. Candidate design and independent tests precede rigging/UV/paint; existing runtime Rook and the other seven remain unchanged until the trial wins. Prefer exact-Rook fetch substitution inside the guarded private QA scenario, following the existing test-fighter control, over a production renderer hook.
- Rustwall P2 round 1 remains rejected: Director and independent reviewer score wall 2/3/3/3 and wash 3/3/3/3, frame unmeasured. Its 58,573 triangles and 13 draws meet hard caps but place dense cars over less than nine percent of the facade. Broad horizontal panels and peaked crowns dominate. The next method targets about half the facade as recessed source-car relief, retaining actual 3D cars at foot, gate and skyline, with grounded vertical framing and stepped salvage. One bay proof precedes another full wall.
- The relief bake uses existing F42/Banshee sources and the existing 512-square hulks texture set. Preserve body tiles 0,2,4,5,13, tire tile 3, glass tile 8 and trim tile 9. Free tiles 6,7,10,11 form one 256-square area with four-pixel padding; tiles 1,12,14,15 provide smaller patches. Four 256-square relief regions would overwrite the live car palette and are rejected. Exported UV/pixel/provenance tests precede implementation. Keep wall 60,000 triangles/24 draws/three 512 sets and wash collision/route/gate constraints unchanged.
- P2 comparison sheets use a separate immutable review family. Five wall rows retain numeric camera checks; the wash row labels the approved canyon crop as environment context and distinguishes Blender source module from game joined banks. Independent tests caught and fixed permissive missing-SHA and substring-scope validation; six sheet checks now pass. Keep the existing P1 review path unchanged.

- Rook candidate build reuses the local baseline skeleton and exactly twelve clips as a read-only donor, with explicit normalized weights on the accepted near mesh and a meaningful decimated far mesh. One 1024-square atlas set contains opaque sRGB base color, linear AO/roughness/metallic channels and optional tangent normals; eight-pixel bleed requires sixteen pixels between chart interiors and eight at atlas edges. Trial maps stay ignored. A promoted GLB retains its embedded maps, with extraction/reapplication recorded in text rather than duplicate source PNGs in public. Private QA validates the real candidate path, requires Rook-only mode, substitutes only the same-origin Rook pathname after memory/private-tab guards, records candidate and baseline hashes plus substitution count, and delegates all other requests unchanged. Director owns these QA/review hooks while Career builds the candidate and Crew writes independent tests.


## 2026-09-24 PDT: exported candidate checks before painted art

- Rook P2 uses private Rook-only browser substitution of the ignored candidate GLB. The loader records the candidate hash separately from the unchanged runtime Rook hash, requires a positive substitution in each quality and rejects ordinary tabs. Its comparison helper verifies source hashes, fixed cameras, idle pose/time and distinct Blender view images. Round 1 loaded the candidate in High and Performance with 44 captures and no browser issues. Its plain materials score resemblance two; this is technical evidence, not a winning technique.
- Actual game aiming stretches Rook's outer jacket panels toward the knees. The initial visual attribution to the vest was wrong: exported vest, pockets, straps and pack already remain torso-bound. Source jacket edges crossing the abrupt torso/sleeve weight boundary stretch from 6-9 mm to 368-404 mm (up to 59.9 times). Define explicit sleeve and torso regions with a smooth armhole transition, then prove those same exported edges and genuine sleeve motion. Preserve accepted neutral geometry and the existing torso accessory bindings.
- Nonoverlapping UV coordinates alone do not make the model paintable. The face needs one continuous eyes-to-chin island with its seam behind the ears or hairline, and hidden torso polygons must leave that chart. Every distinct painted island needs eight pixels of bleed, so adjacent interiors need at least sixteen pixels of clearance. Use authored garment seams and the unused atlas area before shrinking meaningful face or clothing detail. Image generation follows review of the actual layout.
- Rustwall P2's source-car relief must survive export as visible front-facing geometry with the intended embedded image pixels. A correct Blender preview does not prove the game asset: reversed faces were culled, and stale packed image bytes retained the old atlas after the visible Blender image was edited. Regressions inspect the exported GLB before correcting winding and repacking. Failed round captures remain failed evidence; no palette or budget increase follows from these rendering defects.
- Reversal: keep current runtime crew until a candidate passes art and frame gates. Correct or retire an unsuccessful ignored candidate without changing saves, simulation, approved budgets or the other seven crew.


## 2026-09-24 PDT: calibrated Rook paint and central Rustwall composition

- Rook's first built-in image generation produced an opaque 1254-square face source, SHA-256 cc48bbd07c6b436771537fcf416cf0c0d503e2afa5fab4c2b31b5582d46de358. Its skin and beard detail are suitable for a trial, but the generated features do not follow the requested UV coordinates. Keep that source unchanged and calibrate its measured landmarks to the fixed face island in Blender. Commit only the small calibration JSON and exact prompt/recipe; the unaccepted PNG and painted candidate stay ignored. A selected source requires its exact hash and a valid monotonic calibration before any build writes. The default structural build and all runtime crew remain unchanged. Painted trials use their own output directory so ordinary tests cannot overwrite reviewed evidence.
- The face unwrap gives most horizontal texture space to the front of the head, keeps the seam behind it and preserves one continuous island. Its two measured eye-width controls now have more than seventy atlas pixels between them. Those controls establish usable width, not the final painted eye height; the reference guide sets that height. The jacket uses separate front, back and sleeve charts. Cloth base colors follow the reference: faded blue-green shirt, tan vest/scarf, brown-khaki trousers and dark leather.
- Rustwall round 4 still scores likeness two after its texture export is corrected. Prove a new central sixty-metre composition before extending it: a dominant armored portal above the unchanged nine-by-seven-metre opening, grounded flanks, deeper irregular salvage edges and fewer long X braces. Keep the 420 m span, 35 m core, current vertical envelope and original geometry/material limits. Independent exported mass/clearance tests and an actual game review precede propagation. Reversal retains the recorded round-4 recipe without changing the route or saves.


## 2026-09-24 PDT: replace the central shelf composition

- Rustwall P2 round 5 remains below acceptance. Director scores wall 2/3/3/3; independent reviewer scores 2/3/2/2. Both score wash 3/3/3/3, with frame cost unmeasured. The irregular crown still looks suspended above two flat shelving grids. Its 57,072 triangles and fourteen draws do not establish likeness. The recorded images precede a node-only correction that moves crown geometry from the fixed 35 m wall-body into scaffold-steel; the next round must capture the final export.
- Change the central sixty metres before extending anything outward. Replace thin gate framing with two grounded armored pylons, eight to ten metres wide and two to four metres deep, plus a thick connected lintel. Recess salvage behind their visible side faces, remove the central regular shelves and displayed crown cars, and use broad weathered vertical plates. Preserve the physical nine-by-seven-metre moving opening, 420 m span, 35 m core, existing vertical envelope and geometry/material limits. Independent exported depth, grounding and clearance tests precede this build. Actual High and Performance game views decide whether the method improves resemblance.


## 2026-09-24 PDT: Kyle's overnight continuation and external audio owner

- Kyle extended the run until morning. Finish remaining phase-2 cards, then follow phase 3 in next-run.md. BETA-01 prepares a reviewable candidate; release still waits for Kyle. No history rewrite is authorized.
- Kyle's documentation branch precedes his audio sourcing branch. Keep both original branches. The separate lane/audio/aud-10 session owns AUD-10, AUD-11, AUD-14, the gatekeeper.welcome wiring and all ElevenLabs credit use. This Director does not use its worktree or start another audio lane. Readiness is an explicit ready-to-merge change note followed by the normal current lane/build gate.
- Preserve Kyle's exact selected Callum MP3 take, catalog and crossbow E recipe. Do not regenerate the line or treat the general FLAC source guidance as authority to replace its original bytes. A reproduced post-generation credit-query failure is assigned to that audio owner as AUD-12-R1.
- The generic 1,500-credit overnight allowance in next-run.md does not authorize this Director to spend credits: Kyle's latest direct assignment overrides it. Ending work by the old percentage budget is also superseded.


## 2026-09-24 PDT: grouped garment paint and final wall trial

- Rook round 5 closes the actual waist gap in both quality settings; two independent reviews score 2/3/3/3. The existing sixteen lower core vertices now overlap the trousers, with source/exported ray guards. Seven existing hair-cap vertices then fix sampled scalp contact, with 19/19 focused checks. Do not spend another likeness round on that isolated technical repair.
- Change the garment method before the next scored Rook round: trace the actual reference's knee/calf/cuff contours onto existing vertices, replace fragmented trouser UVs with two padded sewn front/back panels, and bake one inspected four-material cloth source through explicit hashed calibration. Face/hair pixels, waist coverage and runtime crew remain unchanged. The source stays ignored; only the recipe/calibration and eventually selected embedded runtime maps are kept. Independent source, UV and pre-write validation tests precede implementation. The full crew conversion still waits for Rook likeness four.
- Rustwall round 9 improves the broad lintel and two tower tops but remains 3/3/3/3 in both independent reviews. Round 10 reuses the successful grey/olive/rust plate paint on two unequal full-height panels in each of four outer non-relief sections, breaking the long blue/orange bands at a physical plate scale. Keep the third section broken rust/iron with dark joints. Name intentional new atlas consumers rather than weakening unchanged-region protection silently. Preserve span, core, gate, existing geometry/material budgets and route.
- A centroid-only wall test missed large valid faces crossing its bands. Its reviewed correction clips actual triangle surface area to the same regions, retaining all area/depth/composition targets. Equivalent rectangle tessellations measure identically. This is a measurement correction; the original round 8 GLB was not retained, so no exact revised-metric red on that old export is claimed.


## 2026-09-24 PDT: painted garment trial and native mirror sampling

- Rook round 6 improves to 3/3/3/3 in two independent actual-game reviews. The 44 High/Performance captures show material detail and closed waist coverage. The side/back crown still has tan patches, so sparse hair contact rays did not establish full hair appearance. Next group: authored dark scalp/hair base above the measured hairline, overlapping clumps, layered scarf and rolled cuffs. Preserve the painted eyes/beard, measured body envelopes, working bindings and budgets. Matching seven trouser-width bands is a reason to avoid arbitrary narrowing; inspect real intermediate fold contours instead.
- The generated garment sheet is 1254 square, SHA-256 793ee85733cd1ed0446b54d0cf5ef3746d5dba311aaf8b79d4fda6828e93e928. Its alpha is 216-250 despite the opaque prompt. The source stays unchanged. The explicitly reviewed RGB-only bake ignores source alpha, writes a final opaque atlas, and retains exact face/hair pixels; independent source-hash/output-opacity checks pass. The committed calibration records actual crop coordinates, and the exact prompt stays in the task recipe. No duplicate source PNG enters Git.
- Private native Rustwall A/A diagnostics prove exact mirror Boolean sequence matching is invalid: equal 300/300 refresh counts still had 64 or 600 position mismatches; another view had 300 versus 299 with 445 mismatches. Keep native clocks. The revised comparison allows phase differences while requiring each refresh count within six of 600 versus both baselines; it retains aggregate and separate refreshed/reused CPU ratios against both baselines and the unchanged ten-percent cost limit. The highly unbalanced 1/599 fixture remains rejected. Concurrent dry runs are functional evidence only, never performance acceptance.


## 2026-09-24 PDT: close the bounded wall wave without hiding visual debt

- Rustwall P2 reached the ten-round limit with two independent final scores of 3/3/3/3 for wall and wash. SPEC 0.3 moves remaining differences to a new polish wave. Re-slice P2 as a measured development improvement, still requiring its original frame and lane/build gates. EGG-02-P3 retains the original likeness-four target and names regular bays, straight columns, perched cars and artificial strata. No visual pass, beta approval or release is inferred from this re-slice.
- Rook round 7 pairs a calibrated dark scalp mask with broad projected hair coverage, layered scarf edges and rolled cuffs. Preserve painted eyes/beard and the connected core. Reclaim detail triangles from boot laces before adding folds; retain the 8,000 near and 2,000 far caps. Independent red tests on actual crown area and atlas pixels precede source changes. No other crew converts until Rook passes.
- The external audio owner marked only AUD-12-R1 ready. Isolate commits 96cf90a and 9268cb9 plus readiness note 631deed in a temporary integration-owned checkout and rerun its lane/build gate. Do not merge the unfinished AUD-10 sound-bank series. Both Kyle branches and the external session branch remain intact; no credit use is needed.


## 2026-09-24 PDT: first-person design audit before the next build

- GFX-02-P1 remains behind the Rook technique decision. Read-only inspection found the fingerless glove generator closing a skin terminal ring with the first leather tile, plus very narrow radial tip caps. Repeated digit lofts and separate palm/thumb pads explain the mitten silhouette; the shared sleeve ring/noise recipe explains generic cloth. These are concrete starting defects for independent red tests, not a visual pass for a replacement.
- The proposed proof is one connected Rook hand with a shaped thumb web, staggered curled digits, rounded terminal loops, explicit glove/skin material boundaries, authored cuff seams and padded painted UV charts. Keep wrist/finger bone names and tool sockets. Test actual exported geometry, cap pixels/normals and continuous clip-to-grip contact, then judge both game qualities before extending to eight. Preserve 8,000 visible triangles, three draws and current runtime lifecycle/selection. A measured runtime issue requires a separate named hook; none is authorized by this audit.


## 2026-09-24 PDT: janitor consumer audit and exported counts

- Read-only CLEAN-11 traced all 55 literal asset candidates: 29 are dynamically loaded runtime assets (eight crew, ten first-person, three kits, two wall/wash, six terrain textures); eleven are audio sources/metadata, licenses or exporter provenance; thirteen are documented art references; one is the test-fighter QA fixture; one is scrapyard-dirt with documented future use but no current runtime load. None is proven safe to delete. The sixteen export candidates were already confirmed internally used. Keep the unresolved dirt use visible until the arena work settles it.
- The non-P2 Rustwall generator still has concrete consumers in test-blender-output, test-runtime-art-sources and test-review-evidence, alongside legacy P1 comparison handling. Removing it requires deliberate migration of those consumers while keeping historical sheets readable. It is not dead solely because the current runtime wall uses P2; EGG-02-P3 should settle the current rebuild recipe before deleting the old construction.
- Actual exported wall triangles are 55,834, versus source 56,122. The 288 difference is six cloth banners times 24 cells times two reverse coincident triangles in wall-details; the exporter omits those duplicate faces. It is unrelated to the wash. Baseline exported wall was 58,626 versus source 58,914. Use actual exported geometry for budget reports; all prior limits and pass/fail conclusions remain intact.
- The clean-checkout test failure is a separate issue: runtime verification must not read consumed art scratch. Keep runtime path/hash-schema, source-car hashes and actual geometry/UV/material checks. Exact source-render byte equality and embedded atlas pixel equality belong to each fresh isolated full-wall/probe build. That preserves generator source-to-export verification; it cannot retrospectively prove a historical source PNG's bytes after that PNG has been consumed. Independent review approves this narrow relocation, with a fresh integration full pass required before feature merges resume.


## AUD-14 test hooks (25 September 2026)

The external audio lane may own tools/test-combat-audio.mjs and tools/scenarios/combat-audio.mjs for tests-first weapon sound and full-throttle context checks. Runtime changes stay within its existing bank, audio and app listener hooks. No simulation changes or ElevenLabs credit use by the Director. The AUD-10 baseline tolerance decision remains pending; this scope approval does not waive it.

AUD-14 also has the narrow .gitattributes hook to mark *.ogg binary, preventing text newline conversion of Vorbis data. Test exact compressed bytes through the Git attribute path before keeping runtime assets; no unrelated attribute changes.

## 2026-09-25 PDT: selected Rustwall asset after the ten-round wave

- Accept EGG-02-P2 only as a measured development improvement. Two independent reviews score the final wall and wash 3/3/3/3; the scoped full-render CPU/RAF frame score is four, with worst required A1/B/A2 ratio 1.0833 against 1.10. The actual exported wall has 55,834 triangles in 14 primitives; its 56,122 source total includes 288 duplicate reverse cloth faces omitted by export. EGG-02-P3 retains likeness four, denser interlocked salvage, irregular tower silhouettes, natural joined strata and the selected-paint recovery work. Hidden Road remains dev.
- The selected steel paint is embedded in the committed wall GLB and originated from the exact generated image and prompt retained in `docs/ASSET_PIPELINE.md`. The generator's no-input P2 route is only a procedural fixture. A Git restore recovers the selected GLB but does not reproduce its image source. Preserve the original generated image by hash; require explicit verified input or hashed embedded-atlas extraction before modifying that paint. No source PNG is committed under `public/`.

## 2026-09-25 PDT: change Rook silhouette construction for round eight

Two actual game rounds remain at 3/3/3/3 despite better paint, scalp coverage, scarf and cuffs. Before more code, approve the written grouped method: a scalloped cap edge with rooted three-dimensional curl locks, reference-traced intermediate trouser folds while freezing seven measured width anchors, and small separated fingertip/thumb silhouettes attached to the existing gloves. Independent actual exported contour, contact, uniform-skin UV and motion tests precede implementation. Keep dense scalp coverage, face paint, waist continuity, broad padded garment charts and near/far limits of 8,000/2,000 triangles. Label occluded reference edges as inferred. Attribute the straight upper-back projection in the bent pose before changing it. Three rounds remain in this bounded wave; no other crew converts or runtime candidate replaces the baseline before likeness four.


## 2026-09-25 PDT: external voice-candidate preparation

Approve the external audio lane narrow tools/test-voice-candidates.mjs hook for independent fake-only budget, no-keep and resume checks before service use. AUD-17 preparation retains the SPEC ceiling and any tighter budget set in that session; all credits belong to that owner, none to the Director. Only Kyle selects takes. The unresolved AUD-10 baseline and pending human listening remain visible and are not waived by preparation on later cards.


## 2026-09-25 PDT: Rook upper skull and hair must match together

The narrower curl outline exposed a real scalp-coverage failure. At native side rows77/85, the connected upper skull projects rearward to x238.8/241.3 while the reference outer hair is about x253/246; the candidate hair at x245.6/242.1 lies inside that oversized skull. Restoring the old cap alone would cover scalp but keep the broad helmet silhouette. Approve a measured upper-rear core contour correction, tapering out before the lower hair/jaw bands, plus an exterior hair shell. Preserve the front face profile, eyes/beard paint, UVs, jaw, connected topology and rig. Independently test the existing reference head-back polyline at rows67/77/85 before code, then require both corrected profile and unchanged dense scalp coverage, face and motion guards. No coverage threshold is relaxed and no runtime crew is replaced.


Pending AUD-17 auditions are not consumed evidence: the external owner holds ten unselected MP3 candidates, receipts and listen.html under its ignored .evidence/audio/voices/. Preserve them until Kyle selects or rejects them; none is a kept or runtime take. That lane remains in progress. If it must retire first, its owner must transfer the pending files to a named ignored integration evidence folder and verify hashes before cleanup. The Director must not access the external audio worktree. The reported400-credit batch is finished, with no further API calls planned.


## 2026-09-25 PDT: preserve the flag-off audio summation graph

The strict AUD-10 comparator explicitly constructs both engines with every feature flag false. Its remaining residual is introduced after unity bus regrouping and amplified by the unchanged compressor. The Director approves a bank-owned flat routing path for that disabled mode: all cue recipes and parameters still come from the bank, and SoundMixer chooses the original destinations/addition order. Do not restore a second handwritten engine or duplicate recipes. Physical grouped buses, ducking and moving playback remain required for their enabled features, including independent Hidden Road voice ducking. This reconciles the bus implementation with Kyle's requirement to preserve existing behavior and keep new features switched off.

The same five strict baseline cases and thresholds remain, including the long race. This is an implementation change, not a comparison bypass. Write the routing and flag-transition design first, prove the disabled route red before code, and retain meaningful enabled-bus, voice-limit, moving-source and cleanup checks. Any graph assertion whose setup now needs enabled mode must state that premise explicitly and preserve its original routing condition; add the disabled and off/on/off transition checks rather than dropping coverage. Finish the currently frozen external full gate before tracked edits. Root independent review and a fresh lane/build gate follow the changed implementation; no ready or merge verdict is granted here.


## 2026-09-25 PDT: first-three warlord sequencing question

Read-only review confirms that the first three bosses promise Side Saws, Smoke Screen and Decoy Drone as early rewards, while the ordered arsenal cards implement them later. Existing ram, shortcut and UFO primitives can support encounters but do not implement those named weapons or their counters. Kyle has been asked whether WAR-02 may include those three working mechanics, or whether rewards should be explicitly pending until later arsenal waves. The question remains unanswered; do not create fake usable unlocks or silently change the order. Phase-2 work and independent preparation continue. Boss-specific kits, weather and stencil rewards also need actual consumers before being advertised as available.


## 2026-09-25 PDT: Rook round nine changes torso construction

Both round-eight reviews remain3/3/3/3. Change the large torso assembly rather than another small contour adjustment. Rebuild the existing vest grids as reference-traced asymmetric cloth surfaces with a visibly open teal center, unequal front edges/hems, curved lapel returns and shallow overlapping folds. Recompose the repeated square pockets as unequal attached hanging canvas volumes, and replace redundant rear rolls with one diagonal fabric flap meeting the retained lower satchel. Reuse existing role charts, one material, chest/pelvis bindings and actual armhole/waist contact guards. Reducing redundant vest grid faces funds the folds; near/far caps remain8000/2000.

Use the existing verified cloth source with deterministic broad edge wear, seam shadow and desaturated trouser values. Freeze trouser geometry and its seven measured width bands for this round; the torso is the grouped construction change. No new image or boot/hair geometry is part of round nine. Independent tests must first fail on the actual traced front/quarter opening, asymmetry, lapel/pocket depth and cloth attachment; unchanged UV padding, skin/motion and budget guards remain. Do not accept invented exact mesh counts as a substitute for the visible result. The next private High/Performance review decides likeness. Two rounds remain in this wave, and all runtime crew remain unchanged until the acceptance decision.


## 2026-09-25 PDT: Rook promotion frame evidence

The private 44-view Rook trial deliberately has no crowd/frame verdict. The old crew crowd sample performs an additional isolated render and cannot establish promotion cost. If the visual trial reaches four, add a quiet baseline/candidate/baseline comparison on one frozen source bundle, using the existing private same-origin Rook substitution and fresh memory-only pages. Exercise twelve near Rook rigs and one near plus eleven far rigs in both qualities, with matched route, state, camera and pose controls. Use one complete production render per native frame, twenty warm frames and six hundred ordered samples; retain full-render CPU, RAF intervals, actual LOD/draw counts and asset hashes. Never call CPU submission time GPU time.

Before measurement, set an additional Rook asset regression limit of ten percent for mean and p95 full-render CPU and RAF p95 against both baselines, with baseline-drift diagnostics and the existing mirror refresh/reuse safeguards where applicable. This is a Director choice for the new comparison, not a claim that SPEC assigns that relative threshold to crew. SPEC's separate combat-versus-ordinary average frame budget still applies; this scoped asset comparison does not replace it. Keep twelve figures within twenty-four color draws, near/far at8000/2000 triangles, and one1024-square texture set. No helper implementation or promotion is authorized by a score of three alone.


## 2026-09-25 PDT: correct the Rook trouser reference before round nine

Two independent native-pixel reviews found an error in the stored front inner-leg traces. The reference SHA remains af27e7925f95972c5ec842f5573640f2b8d36aece5429c0357325f7c28078058. At y455 the visible background gap is about x95–133, at y525 x88–141, and at y556 x81–144. Stored inner edges put the right leg about20–24 pixels into clear background and the left about5–12 pixels into it. Adjacent rows confirm the visible gap; no hand or holster obscures these samples. Existing source tests had validated the incorrect stored trace.

Revise the earlier round-nine trouser freeze only to correct this proven reference error. Finish a second check of outer edges and the affected bands, label occluded points as inferred, then have the independent test author write the corrected native-edge regression before changing geometry. Record the changed reference assertions and their image evidence in the lane note. Update inconsistent front polylines/bands together; do not relax tolerances or arbitrarily narrow the garment. Preserve the connected pelvis, front/back sewn UV panels, waist and boot contact, rig/motion, and triangle limits. The paint implementation can continue independently, but no scored round-nine capture proceeds until this correction passes. Hair and boots remain outside this geometry correction unless a reproduced contact failure requires a separately written scope decision.


## 2026-09-25 PDT: preserve Rook ankle contact while correcting stance

The independent native reference and authored-face intersection audit proves that the boots share the incorrect inward stance. At native y565, visible boot shafts are43–81 and147–185; source shafts project57.5–98.3 and125.7–166.5. At y600 the reference is44–74 and153–182 versus source60.1–95.9 and128.3–164.1. Adjacent rows vary only1–3pixels. Correcting trousers alone would separate the cuff and boot laterally by about5–7cm.

Approve translating each complete boot, trim and sole with its ankle contact to the independently measured stance, asymmetrically outward. Preserve shaft widths, floor height, toe shape, material/UVs and rig bindings. This is contact correction, not boot redesign. Independent native shaft/stance and posed cuff-contact reds must precede the source change; unchanged animation, foot-floor and triangle guards remain. Hair remains frozen for round nine.

## 2026-09-25 PDT: status inspection scope

Kyle excluded the external audio worktree from this Director's access. The current status helper calls Git status inside every registered lane. FIX-STATUS-SCOPE adds repeatable --skip-lane exact-branch arguments and an equivalent collectStatus skipLanes array. Skipped branches remain listed using integration Git refs, with unknown dirty state, explicitly skipped inspection and removable false. The helper must make no filesystem or Git call inside a skipped lane. Default behavior and normal lane inspection remain unchanged. Independent throwaway-repository tests precede code; no real external folder is used. This small QA fix precedes the next required status update.


## 2026-09-25 PDT: measured rear trouser contour

The independent back-view check resolves the apparent pose conflict. At native y500 the visible legs are370–414 and463–507; y490 and510 stay within1–2pixels. The old back band359–406/464–510 was approximate. Using the existing back center439 gives the first leg world x+.079..+.219m, compatible with the corrected front opposite leg+.098..+.231m. The current rear surface+.160..+.278m is displaced outward, not evidence that the reference poses are incompatible.

Approve correcting the y500 back band to those independently measured native intervals, preserving the10pixel geometry tolerance. An independent corrected-reference/source red precedes a depth-dependent rear calf contour adjustment that keeps the accepted front surface fixed and tapers toward knee/cuff. Check connected cross-sections, unchanged sewnUVs, boot contact and poses. Do not change other back bands without independent visible-reference evidence.


## 2026-09-25 PDT: final Rook wave round uses broad rooted hair locks

Round9 again scores3/3/3/3 in two actual-game reviews. Its44 High/Performance captures pass on private20428; the90,800byte sheet and verdict are committed in lane91cc77c. Improved torso construction and measured trouser/boot stance do not meet likeness four. The apparent aim-waist hole was disproved by native pixels; no waist repair is justified by that image.

Approve the builder's written round10 method: replace fourteen narrow hair strips with eight broad curved overlapping locks over an irregular dark undercap. Keep the undercap outside the actual scalp, preserve the existing dense four-view coverage and measured crown/forehead/side bounds, and root each lock into the cap. Sweep the locks across temples and nape with staggered ends and curved volume. Replace arbitrary SmartProject hair islands with explicit connected root-to-tip UV strips inside the existing padded hair chart; reuse the verified source crop, one material and unchanged face/garment pixels. The source grain is visibly longitudinal in the existing atlas and must follow each lock. Budget estimate near7596 is advisory; actual8000/2000 limits remain.

Independent silhouette, scalp/contact, exported UV direction/padding, paint-isolation, rig/motion and actual-count tests precede code. The final private matched views decide the score. This is the last round in the current ten-round wave; any remaining likeness differences become a new polish card under SPEC0.3. Runtime Rook and the other seven crew stay unchanged unless the complete promotion gate passes.


## 2026-09-25 PDT: close the Rook research wave and isolate the hand proof

Both final round10 reviews score3/3/3/3 with frame cost unmeasured. The private26162 capture passed44 High/Performance views without warnings or errors; candidate32628d4c has7500/1833 triangles. The final90,844byte sheet and review retain the verdict. Close GFX-01-P2 after its ordinary lane/build gate as a non-promoted research result, preserving the reusable recipe, independent fixture tests and original paint inputs. GFX-01-P3 carries sculpt/retopology/bake work and the remaining full-crew likeness/frame gate. No round11 is part of this wave.

The failed body likeness does not establish a winning whole-character method. It does establish useful connected-surface, explicit-UV and source-verification techniques. Re-slice GFX-02-P1 so that, after P2 closure, it first proves only Rook's hand anatomy independently: joined palm/thumb web and separated curled digits, rounded exposed-skin tips, authored sleeve cuff and padded material charts. Keep wrist/finger bones, sockets, clips, current runtime bytes and the other seven hands. Use an opt-in generator path to ignored candidate output, independently tested private same-origin substitution, a separate immutable review folder and actual High/Performance motion/camera checks. Existing all-eight baseline review behavior remains available. No all-eight conversion or runtime promotion until its own visual and measured budget gate passes. Write the detailed construction/UV/contact design and independent failing tests before code; runtime changes need a reproduced defect and separately named hook.

BETA-01's requested Experimental promotion conflicts with the still-unmet SPEC0.3 art gate. Kyle has been asked whether to preserve the4/5 gate or permit an explicitly unfinished-art Experimental beta. The question is pending; no flag change or release is authorized by elapsed time. Phase2 hand work continues independently.


GFX-02-P1's detailed pre-code design is frozen in lane a8766dc. Construction uses camera-local metres (X right, Y up, forward -Z); Blender conversion happens once. The Rook crew crop supplies visible sleeve/glove appearance, while hidden palm anatomy is explicitly inferred and current unchanged RPG/wrench meshes supply grip references. Independent tests use a0.1mm weld tolerance,12–40mm useful thumb web,6–15mm rounded tip region and8texel chart padding. Contact limits are15mm for the primary grip and20mm for support/rocket guidance, with intentional release phases excluded and5mm penetration limit at contact regions. Actual posed geometry, not manifest assertions alone, must establish those results. Start with deliberate procedural material charts; propose any new verified image source separately. Default generator/runtime outputs stay unchanged, and private candidate evidence has its own family. A quiet whole-render A1/B/A2 check is required before any frame score; the old120-frame result remains limited. No runtime code hook or release is granted by this design.


## 2026-09-25 PDT: janitor audit scope

The ten-merge sweep is overdue: eleven first-parent merges followed the last recorded sweep. No feature merge proceeds before the sweep. Inspection found that repo-audit, like the repaired status helper, still calls Git status in every registered lane. Do not run that path against the protected external audio folder. FIX-AUDIT-SCOPE adds repeatable --skip-lane exact branch arguments and audit(root, {skipLanes: []}), retaining ref-only inventory with unknown dirty state, explicit skipped inspection and false cleanup eligibility. Default behavior stays unchanged. Independent guarded throwaway-repository reds precede code; then review and normal gates. The sweep follows immediately, with no deletion inferred merely from literal-reference candidates.


## 2026-09-25 PDT: first-person round two addresses cloth construction

Rook hand round1 on private43649 produced28High/Performance captures with zero browser issues and one verified candidate fetch per quality. Root actual-game review is resemblance3/readability4/grounding3/consistency3; frame and continuous contact remain unmeasured. Runtime hands/tools remain unchanged. Source-module Blender views and actual course views have different lighting and are labelled separately.

Approve the written round2 method after independent review and red tests: open overlapping beige wrist-wrap shells, asymmetric forearm compression/tension folds, broad cloth fading/seams and dark leather panel wear, and a rounded visible thumb glove/skin boundary. Preserve connected hand topology, existing grip landmarks, rig/clips and selected-tool8000triangle/three-draw limits. Inferred clothing constraints: cover at least70percent of the previously exposed interval between sleeve hem and glove edge, shell thickness1–4mm, padded named wrap chart and no tool-grip intrusion. Keep deliberate procedural paint for this round; if two rounds stay below likeness improvement, change technique as SPEC0.3 requires. No runtime promotion, tool movement or camera workaround is approved by this choice.


## 2026-09-25 PDT: measure actual first-person contact surfaces

GFX-02-P1 gains QA-only tools/first-person-contact.mjs and its independent test. Before code, freeze APIs for selecting a connected contact-facing patch once in bind pose, measuring its actual skinned vertices against fixed corresponding tool triangles, and assessing ordered action phases. Each named hand region contributes at least six real surface samples; back-of-hand vertices are not all required to touch the handle. Keep selected vertex/triangle IDs and source hashes through the sequence. Compute closest-surface distance against the intended handle or rocket; use the entire closed handle component for ray-parity penetration. Open or nonmanifold targets report unsupported, never passing.

Retain15mm right grip,20mm support/rocket and5mm penetration limits. Reload.18 is release; .48/.76 are rocket guide/insertion; .90/1.0 must regain support. Wrench left hand is free. Use actual SkinnedMesh bone transforms and world matrices after production presentation updates. Require fresh ordered render/sample stamps and actual clip/progress matching the requested phase. Geometry hashes are recorded, but identical hashes at legitimate held/returned poses are allowed. Independent known-gap, penetration, open-target, stale-stamp and wrong-phase fixtures precede implementation. This adds measurement, not permission to move runtime tools, change simulation or infer a frame pass.


## 2026-09-25 PDT: change the Rook hand method after two flat rounds

Round2's actual private59189 game views keep the independent scores at2/4/3/3 and Director3/4/3/3; frame cost remains unmeasured. Candidate531be2b3 has4260 hand triangles,7536 with the unchanged RPG, and its wraps pass coverage. It still reads as smooth bands, narrow sleeve tubes and flat ochre leather. The review uses the captured standard candidate, not the separately exported candidate-r2 file. Preserve both immutable round sheets and their exact input hashes.

Approve round3's authored R/L compression and tension fold surfaces, replacing scalar sleeve ring warping inside the existing connected skinned shell. Fold curves have local crest/trough support and end in surrounding cloth; they are not floating ridges or full circumference rings. The builder records exact inferred paths and bounds before independent exported-geometry reds. Preserve connected hands, tip skin, bones, clips, sockets and the8000 loaded-triangle/three-draw limit.

Use one explicitly selected image-painted source with three equal vertical panels: weathered teal cloth, dark leather and beige woven wrap. Neutral diffuse illumination avoids baking the game light. Exact source path/hash, full prompt, normalized crop mapping, protected skin pixels and clean-checkout recovery belong in the recipe. New --p1-paint and --p1-paint-sha256 arguments must be paired, verified before writes and candidate-only. Default synthetic fixtures prove construction, not reproduction of selected paint. Tests use their own deterministic source and inspect embedded output pixels. The selected original remains recoverable outside disposable lane output; a source recipe and atlas extraction path survive cleanup.

Build round3 under its own ignored candidate-r3 folder while the actual contact diagnostic uses frozen round2. No runtime promotion or all-eight conversion follows from topology or paint tests; the game likeness, actual contact and measured frame gates remain separate. Further rounds follow SPEC0.3 and the run budget.


## 2026-09-25 PDT: measure the actual reload boundary

The production selector enters reload only while now is less than nextFireAt. Thus an exact reload-progress1 sample is impossible: at that instant the actual action is already idle. Correct the contact proof to sample reload.999 followed by a fresh post-completion idle render, advancing the same shot state across nextFireAt. Retain actual presentation timing and normalize the idle clip's repeating phase from its real motion time. This adds a boundary observation; it does not loosen the15/20mm gap or5mm penetration limits. Independent acceptance first reproduces the old assessor's rejection of the valid.999 in-action pose. No runtime selector change is justified.

Choose per-tool contact patches using each tool's own posed hand bind snapshot. Mixing RPG-pose hand coordinates with wrench-pose tool coordinates is invalid. For sparse triangulated hand regions, a face centroid inside the existing region may select the complete real face and its corners; requiring every corner inside the small sphere had left only one palm face. Preserve the exact sphere size, record selected IDs/bounds and keep them fixed through motion. Region centers must be transformed through the actual skin pose, with any nearest-vertex anchor approximation explicitly recorded. These changes repair measurement selection, not demonstrated grip clearance.


## 2026-09-25 PDT: compare hand cost against the actual current asset

Prepare the GFX-02-P1 budget proof as three fresh memory-only pages per quality on one frozen source bundle: A1 loads current runtime Rook hands, B substitutes the exact reviewed candidate, A2 loads current runtime hands again. Keep course, camera, tool and pose fixed. A hidden-hand baseline would answer a different question and is not this replacement-cost gate. Record zero candidate requests on A legs and one on B, actual quality and both asset hashes.

Reuse existing armor-kit native-frame pacing instrumentation with30 warm frames and600 ordered samples per leg. Stop the app loop and issue exactly one complete production renderFrame per saved native animation frame. Measure CPU submission and RAF intervals, their means and p95; compare candidate CPU mean/p95 and RAF p95 against both baselines with a10percent regression limit and report A1/A2 drift separately. Do not call CPU submission time GPU time. Existing overall combat budget remains independent. Record active gear draws/triangles and unique texture dimensions/mipmap byte estimates separately from the renderer's whole-scene texture count. Run the measured pass in a quiet window after builds stop.

Keep this as an explicit opt-in mode in the card-owned first-person-polish scenario and independent fixture tests in its existing hand test hook. The written API and failing evidence-contract cases precede implementation. Visual likeness and contact are separate gates; preparation of this measurement does not promote a candidate with incomplete art/contact evidence.


## 2026-09-25 PDT: put hand paint on the surfaces the renderer samples

The frozen R3 export965a1347 contains the selected paint in PNG top rows8..248, but its cloth TEXCOORD_0 V values are.783..967. Blender UV v.033..217 is flipped during glTF export. With the production GLTFLoader's unflipped image texture, direct exported V addresses the PNG bottom row. The prior1-minus-V color-distance calibration inspected a similar unused palette row; it did not prove material consumption. Actual garment-face sampling is red on the frozen export, despite the separate atlas-presence test passing. Treat those earlier checks as limited evidence, not a visual win.

Keep all mesh UVs, geometry, clips and skin pixels fixed. Move selected cloth/leather/wrap paint to Blender image-buffer rows8..248, saved as PNG rows776..1016, and move the declared PNG chart rectangles to their actual sampled bottom row. Correct the skin chart's coordinate reference too, preserving its actual bottom-row pixels exactly as well as the old protected pixels. Remove selected paint from the unused top row in the same change. Independent tests must follow actual exported face UVs to decoded PNG pixels, using distinct test colors or exact selected-crop correspondence rather than a nearest-palette guess. Record the changed coordinate assertions and the old/fixed consumer results in the change note. No runtime asset or threshold relaxation is authorized by this repair.


## 2026-09-25 PDT: close the bounded first-person hand proof without promotion

The formal R3 game capture on private49797 uses candidate8b985010, with28 High/Performance screenshots, one verified candidate fetch per quality and zero browser issues. Both independent and Director reviews score likeness/readability/grounding/consistency3/4/3/3. Actual selected paint consumption, connected hand topology, protected skin pixels and4260 hand/7536 loaded RPG triangles are proved; complete contact remains unsupported and the separate frame comparison is still running.

Follow the P1 design's written reversal rule: after its ordinary lane/build gate, merge the reusable candidate recipe, independent tests and three review sheets as a non-promoted research closure. Preserve the current runtime hands, shared tools and original generated material source. GFX-02-P2 retains the unmet art and contact acceptance. Its next method must establish broad asymmetric sleeve silhouettes and sewn cloth volume at game scale before fine texture work, then correct oversized weave, rigid wraps, glove articulation and wrist transitions. Any next implementation needs a new written source design and independent reds; this decision does not authorize a runtime replacement or a new unreviewed round.

The quiet A1/B/A2 result will be recorded separately, including failures. A frame pass cannot grant likeness or continuous contact. BETA-01's pending Experimental/art-gate question remains unresolved; no release or flag promotion is inferred from closing this research slice.


## 2026-09-25 PDT: first-person P2 starts with broad cloth construction

P1 is merged without runtime promotion. Both actual-game R3 reviews remain at likeness three despite correct painted material consumption and measured local folds. Approve a separate P2 opt-in recipe and authored source JSON, leaving the P1 flag/source recipe reproducible. Use the existing verified image initially; no new image generation or paint adjustment precedes the silhouette proof.

The builder's inferred construction replaces each monotone sleeve loft with a welded cut/sewn shell whose broad outer/front panel and taut inner panel share edges. First controls in authoring metres are an asymmetric elbow-side bulge of15–25mm at axial t.34–.52, gathered pinch of8–12mm at t.60–.68, and two diagonal compression ridges of8–15mm near t.68–.80. Freeze wrist/grip geometry at t>=.82. These are inferred cloth controls, not measurements copied from the differently framed reference image. The detailed panel boundaries and seam construction must be frozen in the new change note before independent tests and code.

Independent tests compare actual exported P1/P2 contours at the same approved camera and hand/tool landmarks, connected seam incidence, meaningful broad contour inflections, cuff overlap, actual UV/material sampling, unchanged hand anatomy/rig/clips and8000 loaded-triangle/three-draw limits. Reallocate hidden uniform detail before using the remaining464 triangles. Tests distinguish this construction from the P1 tube but do not supply its likeness score; matched High/Performance game views decide that.

Contact remains a separate open question. Fixed barycentric points on a connected actual palm patch may replace the sparse-vertex restriction after an explicit method contract, area/spread calibration and independent deformation/gap reds. Skin each triangle corner first and interpolate afterward. Do not widen the15mm selection region or choose a farther tool component for closure. Read-only exported topology shows closed main RPG grips and wrench handle, but open decorative bands and an intentionally hollow RPG barrel; no prior live selected-component IDs survived the early patch failure. Record those IDs before any tool topology change. No proxy, runtime tool edit or contact pass is approved by this sleeve decision.

## 2026-09-25 PDT: P2 sleeve export keeps the independent shape threshold

The first actual P2 export passes protected hand/skin/wrap records, frozen
sleeve ends, connected cloth topology, rig/clips/sockets and the loaded triangle
budget. Its second measured right outer azimuth reaches11.963mm beyond P1,
just below the independently fixed12mm threshold. A test selector first needed
correction because it classified left sleeve vertices as right frozen records;
that correction does not relax protection of either real sleeve.

Before the next source change, approve increasing only the t=.40 outer node
from18 to20mm on R and21 to23mm on L, within the existing15–25mm construction
envelope. Remove an unapproved hard-coded2mm Gaussian crest from the candidate
implementation and use the written linear seam-angle interpolation. Other
exact nodes and the12mm threshold stay fixed. This creates a measurable broad
contour; only matched game views can grant a likeness score.

Contact method remains design work only. Whole-face area can overstate the
surface inside the15mm selection sphere, so future calibration must measure
the clipped actual facing patch. A valid two-triangle surface may support six
well-spread barycentric samples; minimum triangle count is not a substitute
for physical area and spread. No new area threshold, measurement code or tool
geometry change is approved until actual clipped-patch calibration and its
independent fixtures are reviewed.

- P2 first-proof scope clarification: remove the unused cross-panel crest-drift JSON field and defer that separate construction control. The sleeve retains implemented seam-angle drift and the exact axial bulge/gather/ridge nodes. Retain P1 fold displacement on all frozen rings rather than describing their absolute displacement as zero. No new contact threshold is approved.

## 2026-09-25 PDT: P2 round two isolates game-scale cloth material

Both actual-game P2 round-one reviews remain 3/4/3/3, with frame cost
unmeasured. The broader sleeve silhouette is visible, but coarse high-contrast
weave dominates the cloth. Keep the exact R1 mesh, UVs, rig, clips, tools and
camera for a material-only comparison before changing garment construction
again.

Approve one new built-in image-generated dark-teal tightly woven canvas source,
with low-contrast fine grain and broad subtle wear under neutral illumination.
No baked folds, directional shadows, lettering or objects. Use the entire native
square image to represent about half a metre of cloth and box-filter it into
the existing 240-square cloth chart. A centre crop would enlarge the threads;
do not use one. Preserve the original image outside disposable output and
record its full prompt, exact native dimensions, full crop and SHA. Accept
square inputs from 1024 to 2048 pixels; a synthetic 1024-square fixture can
prove the path independently.

Add optional paired P2 cloth path/hash arguments, verified before output and
confined to the existing ignored/original-image source homes. Keep the
original three-panel source for leather, wrap and skin; distinguish its
selected-source flag from the optional cloth source flag. Change only saved
PNG x8..247/y776..1015 in the color, surface and normal maps. The cloth surface
is matte near0.9 with bounded small variation; reduce normal height/slope to
one quarter and renormalize, rather than scaling encoded RGB channels.
Independent reds must prove actual exported-face source consumption, exact
outside-chart bytes in all three maps, and unchanged mesh/UV/rig/clips/tools.
The scored High/Performance result decides whether this helps; no runtime
promotion or contact pass follows from material tests.


## 2026-09-25 PDT: close P2 research and carry construction acceptance forward

Both P2 rounds score 3/4/3/3 in independent and Director reviews. R2 improves
cloth scale but does not solve sleeve, wrap, wrist or glove construction. Close
P2 as a bounded, non-promoted recipe and test slice after final quiet frame
measurement, independent review and ordinary lane/build gates. Add
ASSET_PIPELINE to its ownership so its recovery recipe and limits live in the
current guide before the temporary change note is consumed.

GFX-02-P3 owns the unfinished construction, contact, frame/resource and
all-eight acceptance. No third paint-only round is authorized. The proposed
continuous cuff ends at old glove markers and does not yet prove coverage to
the actual leather surface; its endpoints remain unapproved. Future contact
must use the actual mounted facing patch, clipped physical area, spread and
fixed barycentric samples, with each triangle corner skinned before interpolation.
No guessed area threshold or tool topology change is approved here.

Morning is approaching. Finish the current measured slice and final run gates;
do not begin a new 35–45 minute construction slice. Preserve both original
material images outside the disposable lane. Reversal is a separately designed
P3 recipe, never replacement of current runtime assets without acceptance.


## 2026-09-25 PDT: Kyle approves Experimental beta with current art

Kyle answered the pending gate question: **Allow Experimental beta with current
art.** This explicitly permits BETA-01 to put wasteland2 and hidden-road under
Experimental despite current visual scores below four. Keep the unfinished
polish visible in the What to try note; preserve the art follow-on cards and
their acceptance gates. The exception does not select the research hand/body
assets and does not grant release approval. Keep career-backup in dev.

Prepare BETA-01 as the last active card before the morning handoff. Tests first,
then the flag change and real private menu/journey checks, ordinary lane/build,
exact integration full and supporting checks. After this card finish the run;
do not start the arena or warlord cards tonight. Release still waits for Kyle.


## 2026-09-25 PDT: keep Experimental reachable in compact menus

BETA-01 browser QA found the real Experimental control hidden at 1280 by 720:
it shares build-label styling, and the compact-height and compact-width media
rules hide that class. Grant a narrow src/style.css hook to preserve decorative
label hiding while keeping the interactive beta control visible and clickable
at 1280 by 720. Record the failing real DOM state
before the fix and verify the result. Increasing the QA viewport
would leave the player blocker intact. No other menu redesign is part of this
card; retain the existing layout and unpack only rules that are rewritten.


## 2026-09-25 PDT: release the Wasteland as a Mad Max easter egg (Kyle)

Kyle: "I don't want settings selectable from the main menu beyond just the mad
max option. I want this to be an easter egg that is found when racing in the
mad max setting." Recorded as SPEC 0.12. The Experimental button, panel and the
menu on-foot camera setting are removed; `wasteland2` and `hidden-road` go to
`on`; the Hidden Road exists only in Mad Max Duel; the Wasteland rules apply
only to a player who had found the gate when the race began (Q9, now enforced
by `src/wasteland-access.js`). To reverse: set the switches back to `dev`.
The release itself still needs Kyle's written go-ahead.


## 2026-09-26: Scrapdome and warlord design (Claude, at Kyle's request)

Kyle asked Claude to design the arena and warlords and build the foundation,
with Codex (Sol) building the rest from a handoff. Recorded in
`docs/SCRAPDOME.md` and SPEC 0.13. Decisions a later card should not reopen
without Kyle: Last Car Rolling is every car for itself; the hunter cap (1, 2,
3 by difficulty); computer cars share the player's car physics; the Scrapdome
floor speed limit near 70 mph (without it the bowl played as laps); wreck
credit to the last attacker within five seconds; two seconds of spawn
protection that also blocks dealing damage; warlords as first-to-three duels
whose reward is their signature move, working immediately. The last one
answers the parked first-three-rewards question.


## 2026-09-26: crash physics and Muddy Hollow (Claude, at Kyle's request)

Recorded in `docs/CRASH_PHYSICS.md`, `docs/MUDDY_HOLLOW.md` and SPEC 0.14.
Not to reopen without Kyle: crashes are solved as rigid-body impacts in every
mode, including ordinary races (Kyle asked for Rival Duel too), so contact
fingerprints may be re-pinned with reasons; the player crashes on their own
change in velocity in Rival Duel; Mad Max's approved roadside rule (shoved
traffic clears the lane and stays clear; small speed cost for the attacker)
is kept, with physical motion; smashed traffic stays wrecked in all modes.
Muddy Hollow sits over a Titan-only ridge beside High Country's Alpine Summit,
has no main-menu entry, and follows the Hidden Road leaving-the-race flow.


## 2026-09-26: gate crash physics and preserve the exact reversal

Independent tests found that CRASH-01 had replaced contact behavior before it
had a feature switch. Add `crash-physics` in `dev`. On enables the settled
rigid-body solver and knocked motion in every mode. Off restores the exact
`integration/wasteland` armored ram, roadside traffic, traffic-wreck and
ordinary-contact paths; it is the reversal, not a second physics design.

Two narrow corrections are required for the enabled path. A car that had a
knock at the start of a simulation tick consumes that full tick even when the
knock settles, so normal driving cannot move it a second time. Low roadside
traffic becomes non-collidable at knock start but keeps the existing
`roadsideMotion.visible` render marker until it settles beyond the nearest
shoulder, then becomes a zero-motion, zero-roll wreck. These are transition and
visibility correctness fixes. They do not change the settled impact model.
The final roadside parking move must also pass the same swept solid test as
normal motion. Search the nearest deterministic whole-car-clear pose without
crossing a wall. If none exists, keep the car visible and non-collidable with
zero motion, run normal solid and boundary resolution, and retry next tick.
Never create an in-lane "parked" wreck or hide a path through a wall.

## 2026-09-26: keep armored Wasteland control below 70 mph own delta-v

CRASH-01 balance failed with solver motion applied to every non-nudge player
impact: crash physics on produced 9/4/2 wins under legacy Wasteland rules and
8/5/1 with `wasteland2`; Medium and Hard missed their target bands, one Hard
baseline race did not finish, and Medium UFO gain reached 11.29 seconds.

Keep the rigid-body result for both cars, but leave the armored Wasteland
player in driving motion when its own change in velocity is below 70 mph. The
struck car still takes the full solver shove, spin and launch. Hits at or above
70 mph can still knock the player loose. Rival Duel keeps its 6 mph knock and
22 mph crash rules. This is the narrow threshold called for by the settled
CRASH-01 handoff, not a solver or pace change.

The four balance combinations then passed: crash off gave 9/6/2 and 8/5/3
wins by difficulty; crash on gave 9/5/2 and 8/5/3. No race was unfinished and
all UFO, combat, wreck and pacing targets passed. A 130-to-25 mph protected
rear-ram fixture measures 58.86 mph player delta-v and retains control; the
260-to-25 mph fixture measures 131.68 mph and still knocks the player.

## 2026-09-26: TITAN-01 slope gravity is Titan-only

The first red TITAN-01 contract treated slope gravity as a rule for both the
Titan and the rally car. Implementing that interpretation changed the pinned
`ridge-rally-duel` physics fingerprint from
`58535e5a13d35cd4ef16e35d740c52b4ae3e77666074ea4a16878be8d20eadef` to
`6a0536d5f14b95951e8d25447a12918896bd561a87d40ed2a2d6317d9e7589a2`.
The card also requires the rally limits and replay fingerprints to remain
unchanged. Slope gravity therefore applies only to the Titan. The rally keeps
its existing accumulated-climb cap and speed behavior; ordinary cars remain
unchanged.

## 2026-09-26: widen the Muddy Hollow phase-1 boundary blend

The first phase-1 height field joined the ordinary High Country ground within
one centimetre at its outer edge, but the inner blend made the intended Titan
entry reach a 63.2-degree grade. That exceeded the switched Titan limit of
58.8 degrees and contradicted the settled Titan-only access design.

Start the deterministic quintic boundary blend at normalized radius 0.65.
The maximum measured intended-entry grade is then 1.098, below the Titan limit
of 1.65, while the full ellipse remains within 0.00245 m of ordinary terrain
at the edge on route seeds 1989, 42 and 17. This changes only the transition
shape. It does not move the Hollow, change the road, or redesign its landforms.

## 2026-09-26: show failed Muddy Hollow departure saves in the existing pause panel

Save Guardian review denied profile storage during phase-3 departure. The
abandonment remained safe in memory and cleared the active race, but the
exploration pause panel did not tell the player that the change was session
only. The garage would show the warning later, after the player had already
left the event.

Re-slice EGG-03 narrowly to allow `src/screen-results.js`. When an exploration
pause follows a failed profile save, append the same session-only storage
warning used by the ticket screen. This is safety feedback in the existing
pause panel. It adds no Muddy Hollow screen, control, menu entry or save field.

## 2026-09-26: correct Muddy Hollow ridge grounding in phase 6

Phase-3 browser QA first captured a stale Falcone frame while the Titan asset
was still loading. That image and its grounding verdict are invalid. The
corrected memory-only run proves the simulation car, ready renderer asset and
only visible vehicle are all the Titan. Its rendered X/Z position and refreshed
terrain pitch and roll match the simulation exactly, yet the body still
intersects the steep departure slope.

Keep phase 3 limited to deterministic departure behavior. Muddy Hollow remains
behind its dev switch, and phase 6 already owns the detailed ground and visual
pass. Extend phase-6 acceptance to correct this verified Titan intersection
before the playground is visually complete. This is a required grounding fix,
not a change to the settled ridge location, Titan-only access or departure
rule.

## 2026-09-26: give Dirt Kickers 2 and 3 enough lift

The phase-4 tests drove the Titan through all five settled ramp sites at the
same 120 Hz step. The first red run stopped at Dirt Kicker 2: its four-metre
bump was cancelled by the underlying valley grade at 58 mph. After that site
matched the already proven mega-site lift, the continuing run found the same
problem at Dirt Kicker 3 with its 4.5-metre lift. The mega jump, Dirt Kicker 1
and the log ramp produced shared off-road flight without lift tuning.

Keep both sites, footprints, roles and approaches unchanged, but raise their
authored lift to 5.5 metres, matching the already proven mega-site lift. The
phase-4 acceptance trace must prove the resulting flight. This does not change
the racing line, ordinary course features, random stream or any flag-off
course.

The first test also assumed that every site used the local-along approach.
The log site lies on a 28.6-metre local-along descent, while its cross-slope
profile contains the intended crest. Retain its settled 3.8-metre lift and
record the cross-slope approach in the authored site. The acceptance trace
still requires real flight; this corrects the test path instead of inflating
the ramp to overpower unrelated terrain.

The settled mega jump must carry a fast Titan over the pond. Its phase-1
five-and-a-half-metre placeholder launched the truck but landed before the
pond. At 92 mph, 12, 13 and 13.5 metres reached nearest normalized pond radii
of 1.188, 1.097 and 1.024, respectively, where 1.0 is the pond edge. A
14-metre lift is the first tested half-metre value that enters the pond span.
Keep the existing site and footprint and use that lift. Phase 6 still owns the
visual review of the detailed ramp and landing.

## 2026-09-26: isolate Hollow support from ordinary mountains

Independent phase-4 review drove the sites through the public exploration
step instead of assigning positions. Dirt Kicker 1 stopped before its centre.
At local position 105.24, 210, the authored Hollow ground is 72.495 metres,
but an ordinary High Country mountain supplies 76.679 metres of support; at
the kicker centre it rises to 114.168 metres over 74.692 metres of Hollow
ground. The unchanged mountain field physically buries the authored site.

Inside the installed Hollow boundary, use the Hollow's own ground and
zone-owned rocks for tyre support. Keep ordinary mountain support unchanged
outside the boundary and on every flag-off course. Phase 6 must also mask or
replace the overlapping ordinary mountain visuals when it builds the detailed
Hollow scene; physics isolation alone is not visual acceptance.

The same real-step review found steep support entries on the first rock group.
Keep all seven centres and heights, widen their deterministic footprints, and
anchor each support base to the minimum of 16 fixed samples around its support
radius. This removes the terrain-height step at the downhill edge and lets the
Titan crawl across each boulder without bypassing its max-grade rule.

## 2026-09-26: use the exploration clock for Hollow airtime

The race clock correctly freezes after departure, but shared jump physics also
used it to measure airtime. A real mega-jump stayed airborne for 114 fixed
ticks, about 0.95 seconds, while reporting only 0.008 seconds. Pass the
deterministic departure elapsed time into the shared jump step during Hollow
exploration. Ordinary race and arena calls keep the existing race-clock
default. This changes no scoring or outcome clock.

## 2026-09-26: repeat Hollow obstacles on each course lap

The first rock query compared raw authored course distance. On lap two, rock 1
was absent near distance 7,222.956 and Titan support fell from 71.3997 to the
69.9997-metre base. Project each fixed rock onto every queried course lap and
return that lap's absolute distance. IDs, world positions and authored order
stay fixed, while shared support and solid-contact lookup now repeat exactly.

The card did not originally name `src/sim-contacts.js`, although its settled
rock garden requires the shared rock support and static-contact query. Re-slice
EGG-03 narrowly to add that hook. The hook may only combine the installed
zone's fixed obstacles with the existing query and suppress ordinary mountain
support inside the zone boundary. Ordinary obstacles, contact damage and
flag-off behavior stay unchanged.

## 2026-09-26: keep Muddy Hollow phase-5 progress bounded and reward-only

Phase 5 stores one additive `wasteland.muddyHollow` object per named player:
`discovered` is a boolean, `hubcaps` is a unique allow-listed set of the five
authored IDs, and `titanHighCountryFinishes` is an integer clamped from zero to
five. Unknown nested fields remain intact. The existing startup migration gate
must require and verify a backup before it writes this new normalized shape.

The five hubcaps are fixed zone data at the settled sites. Exploration uses a
swept pickup test so frame rate and speed cannot skip one. The simulation emits
each ID once and changes no race clock, score, record, wallet or reward. The App
accepts that event only from the current player, run, installed Hollow and live
exploration state before it saves the ID. Entering the Hollow marks it
discovered through the same guarded departure event. Denied storage remains a
session-only success with the existing warning.

All five IDs make `titan_gold` an owned, free, appearance-only Titan finish.
The entitlement is derived from the validated hubcap set, not a second reward
flag. It cannot be bought, forged onto another car or shown before it is
earned. It is not selected automatically. Applying it uses the existing paint
snapshot path and cannot change physics or competitive record keys.

The settled garage hint counts completed High Country races in the Titan only
when the `muddy-hollow` switch and found Wasteland gate are both present in the
race snapshot. Wins, losses and time trials count; abandoned, incomplete,
practice, other-car, other-course, duplicate and flag-off results do not. The
count stops at five. The exact tip appears only on the Titan garage page and
only until the Hollow is discovered. It adds no menu action.

Re-slice EGG-03 narrowly for the existing save, migration, paint and garage
hooks needed by this contract: `src/wasteland-progress.js`,
`src/career-backup.js`, `src/paint-presets.js`, `src/screen-garage.js` and their
focused tests. These hooks may add only the bounded fields, reward finish and
Titan-page tip described above.

## 2026-09-26: keep the earned Hollow finish behind the live switch

Independent phase-5 review found that an earned and selected `titan_gold`
finish remained visible after `muddy-hollow` was turned off. That leaked a new
Wasteland feature beyond its development switch even though its entitlement
was valid in the saved profile.

Preserve a legitimately earned selection in the version-1 save, but require
the current `muddy-hollow` switch for every catalog, garage operation and race
appearance snapshot. Turning the switch off hides the finish without erasing
it; turning it on restores the saved selection. A non-Titan car, a profile
without the found gate, a missing hubcap set and an opaque future Wasteland
schema cannot expose it. This clarifies switch isolation and does not change
the settled five-hubcap reward.

## 2026-09-26: replace coarse Hollow cover and calibrate Phase-6 readability

Browser review of Phase 6 at `a64e16c` found ordinary near and far terrain
triangles spanning the authored Hollow as large pale slabs. The same review
found a broken, ten-metre vertical pond surface, hubcap markers that were too
small at driving distance and water spray that did not read behind the Titan.
Follow-up review proved that a centroid-only cut left a far-terrain wedge 4.82
metres above the detailed ground. When the `muddy-hollow` switch is on, give
every coarse triangle that overlaps the Hollow ellipse private vertices fitted
to the authored height field. Keep its ordinary outer edges and topology, then
cover the authored core with the four-metre mesh. Keep the flag-off geometry
exact. Give the reflective centre of the shallow pond one waterline at its
settled one-metre centre depth, and show the rest of the unchanged water-contact
field as a blue-green saturated margin. Submit no buried water triangles.
Increase only marker height and size and spray size and brightness; do not move
sites, change pickup radii or change surface physics.

Independent code review also measured the first departure correction with the
real Titan model. It left the lowest tyre vertex about 0.73 metres above the
authored slope. A second review found that the centre/radius approximation
still floated 0.16 to 0.21 metres at local lateral 60 to 65 and penetrated about
0.05 metres at lateral 80. Cache a bounded support hull from the imported tread
and compare those points with the installed Hollow height field. The three
departure-boundary samples and the ridge approach at laterals 60, 65 and 80
must leave the lowest real tread 0.005 to 0.03 metres above the surface and the
body clear. Keep the correction render-only and absent outside the installed
Hollow.

Re-slice EGG-03 narrowly for the focused scene test and the existing
`src/world-surfaces.js`, `src/effects.js` and `src/vehicle-grounding.js` hooks.
These hooks may only provide the switched Phase-6 presentation and correction
described above.

Final browser review showed that the first fitted mesh had downward-facing
triangles. The normal above-ground camera therefore culled the replacement and
looked through the deliberate coarse-terrain cut at the sky, which appeared as
a flooded basin with floating sheets. Reverse only the fitted ground and pond
face order so their normals point upward. Keep the settled vertices, materials,
height field, surface field and physics unchanged, and protect the normal
direction in the focused scene test.

A later raycast found that the broad 1.3-times skirt used to cover whole
removed triangles reached High Country's race tunnel and left a new clipped
outer seam against ordinary terrain. The pale slab was `Circuit rock surface`,
not a Hollow mesh or overlapping mountain. Retire that broad skirt. The private
coarse replacements above keep their original outer edges and let the dense
mesh end at the authored ellipse, away from the race road and tunnel.

## 2026-09-26: subdivide coarse Hollow cover and taper its boundary

Review of the first private-vertex replacement at `c8121c9` found that copying
only each coarse triangle's three corners did not fit its interior. Near
terrain rose 2.086 metres above the detailed mesh, far terrain rose 17.900
metres above it, and one fitted-to-unfitted far edge opened a 1.636-metre
crack. Browser review showed the same failure as buried ground and pond.

Subdivide only near and far triangles that touch a 1.08-times Hollow ellipse.
Use two fixed subdivision levels for near terrain and three for the coarser far
grid. Interpolate every existing non-position attribute and keep the source
triangle's material group. Inside the authored ellipse, place this coarse
underlay 0.7 metres below its authored height. Across the outer eight-percent
band, use a smooth deterministic taper back to the exact source triangle
height. This prevents a large triangle from bridging above the detailed mesh,
keeps the outside seam continuous and does not widen the detailed Hollow mesh
or alter the race tunnel. Flag-off geometry remains on the unchanged path.

## 2026-09-26: settle Last Car Rolling scrap and hold

Use CAR-01's existing 80-scrap finish and 60-scrap credited-wreck values for
the Scrapdome. Add 40 scrap for each computer car that finishes behind the
player. Count at most four credited wrecks, matching CAR-01's bounded wreck
contract. Multiply that subtotal by computer difficulty: 1.0 on Easy, 1.2 on
Medium and 1.4 on Hard, then round to the nearest whole scrap. This makes a
larger field pay more without adding a second currency rule or rewarding an
unfinished event.

A player win against at least two computer cars adds 25 hold to Kettle
Kingpin's territory, capped at 100. A one-computer-car win still pays scrap
but adds no hold. Settle only the player who started the event, once under
`arena:<runId>` in `wasteland.settledResults`. A failed save restores the
complete previous profile and shows no new award. Abandonment emits no arena
result and therefore costs and pays nothing. Preserve unknown profile,
Wasteland and Kettle fields throughout.

Independent review of the first candidate proved that current-version profile
normalization already preserved unknown Wasteland and Kettle fields but
dropped unknown fields at the profile root during the actual player-registry
save. Re-slice ARENA-02-PAY to the existing `src/progression.js` normalization
hook. Preserve unknown root fields for supported profile versions before
validating every known field. Keep invalid and future profile versions on the
existing fresh-profile path, and keep future Wasteland versions write-blocked.
The regression must pass through `replacePlayerProfile`, `savePlayers` and
`loadPlayers`, not only the pure settlement helper.

## 2026-09-26: split CRASH-02 visual and audio work

CRASH-02 keeps Claude's settled design. Implement it in two isolated lanes so
the visual work does not overlap the external audio owner. The VIS lane owns
sparks, contact-point crumple presentation, knocked-tyre smoke and launched
traffic roll checks. A later AUDIO lane owns the existing
`vehicle.crash-impact` cue, its change-in-velocity scaling and full-throttle
measurement under SPEC 0.9. Neither lane may edit the other's files.

Add `crash-effects` as a new dev switch. It gates every new CRASH-02 visual
and audio presentation. `crash-physics` remains the independent simulation
switch: turning `crash-effects` off must preserve the exact current renderer,
event and audio paths. The visual layer may subscribe to the existing
`vehicleSmash` event and keep its own bounded, presentation-only lifetime. It
must not add state to the deterministic simulation or consume simulation RNG.

Re-slice the visual lane to own `tools/test-crash-presentation.mjs` and to use
the existing feature-flag inventory tests. This records test ownership before
code. Existing localized damage zones provide the permanent crumple; the new
event effect must place the immediate spark/crumple flash at the exact supplied
world point. Knocks produce smoke only while `actor.knock` exists. Launched
traffic keeps the physical wreck roll already authored by CRASH-01.

A read-only integration probe then found two settled-design gaps. The armored
contact helper returns before the normal path's `vehicleSmash` emit, so a real
130-to-25 mph Wasteland rear impact launches the rival but provides no CRASH-02
presentation event. Re-slice narrowly to `src/sim-contacts.js` and the existing
armored-impact test. Emit one event for the player-visible struck car from the
already-computed solver result and contact point. Add the actor and contacted
damage zone so the renderer can resolve height and the existing crumple without
guessing. Do not change motion, armor, damage, incident latching or balance.

The same probe found that police can receive `actor.knock`, but
`src/sim-police.js` does not step it. Its age stays at zero while ordinary
police driving moves the car, which would make knocked-tyre smoke permanent.
This also contradicts the settled CRASH-01 rule that police become free bodies.
Re-slice narrowly to `src/sim-police.js` and a new focused test. A knock present
at tick start must consume that police tick, including the tick on which it
settles, while preserving solid and boundary checks and pursuit-distance
bookkeeping. Flag-off police driving remains exact.

Independent review of the first CRASH-02 visual candidate proved that a direct
stage load rewinds `stageTimeSec` without visiting the menu, so a renderer-only
impact could remain at the prior course's world point. Clear presentation
impacts whenever the course identity changes or simulation time rewinds. This
does not change the settled effect lifetime during a stage.

The review also proved that route-relative smoke offsets detach from a knocked
car while its rendered body spins. Place the two rear-tyre sites from the same
course heading, reverse direction and `headingError` used by the vehicle
renderer. Keep the sites presentation-only. Replace the per-frame actor arrays
with a fixed sixteen-actor scratch pool. If an artificial scene exceeds that
bound, preserve the most player-visible order: player, racing opponents,
police, then traffic. This meets the fixed-pool rule without changing knock
motion or simulation state.

The exact-candidate review then found that removing array creation was not
enough: course samples and atlas UV helpers still returned short-lived objects
on changing crash frames. Re-slice CRASH-02 to `src/combat-vfx-atlas.js` for an
output-object UV helper. In production, resolve smoke from the already-placed
vehicle wheel meshes instead of sampling the course again. This both removes
the new ground objects and makes the smoke follow the exact rendered tyres.
The renderer bridge must have a behavioral subscribe/dispose test, and the
pool test must cover all sixteen actors plus a seventeenth overflow actor.

The same review's screenshots proved that mesh visibility is not a visual
verdict. The first spark/crumple and the twin tyre plumes were not readable in
either quality mode. Keep Claude's effect design, but move the reused atlas to
readable authored frames and tune size, phase and opacity only as needed to
make the settled cues visible. Browser screenshots, not object flags, decide
the correction.

The delayed screenshot check then proved that the contact layers remained
live but were hidden by their blend and draw treatment. Keep the reused spark
and smoke sheets as the authored effect. Add one small, code-native wireframe
flash at the same exact point, drawn after vehicle bodywork, so the atlas stays
readable against both asphalt and bright paint. Bound the flash, spark and
crumple scales so the cue stays local to the struck panel. The browser recipe
may freeze the presentation only after a real collision has emitted its event;
it must hide the QA pause modal, wait 500 ms and recheck all contact layers
before capture. This changes presentation evidence only, not simulation time,
collision rules or live pause behavior.

Exact-candidate review found that the route-space smoke fallback could run
after the production wheel resolver rejected a hidden or incomplete vehicle.
When a resolver is supplied, treat its result as authoritative: failure hides
both tyre plumes and never samples the course. Keep route-space fallback only
for direct users that supply no renderer resolver. Remove the remaining combat
actor spread, and apply the flash scale cap after its age expansion so the
settled panel-local maximum holds for the full lifetime.

The independent Performance screenshot also proved that visible object flags
can precede completed renderer warmup. The browser verdict now requires a
settled renderer warmup state and ready combat effects before it stops the
race, creates the reviewed collision and freezes the evidence frame. A
`scheduled` warmup is not acceptable capture evidence in either quality mode.

## 26 September 2026: smashed cars slide to rest off the road (CRASH-03)

Claude's morning review measured five staged crashes with `crash-physics` on.
A Rival Duel sedan hit from behind at 55 mph closing stopped within about
15 m and stayed in the lane: smashed traffic used the released scripted
wreck motion, which damps speed away in about half a second. A Mad Max
roadside shove parked as a still wreck the moment its sideways slide ended,
halting from about 76 mph in one tick, and parking pulled a car that had slid
past the clear line 6 m back toward the road. Kyle asked for cars to be
smashed out of the way as real physics would, and asked Claude to fix it.

Physical wrecks now slide on constant friction (6 m/s² along the road,
7.8 m/s² sideways), leave by the side the hit pushed them or the nearest
shoulder, stop at solids and park where they come to rest. A roadside shove
parks only once nearly stopped (within 9 seconds at the latest). The released
wreck motion is unchanged with the switch off.

## 26 September 2026: Muddy Hollow art sources (EGG-03 phase 6)

Kyle picked Surface A (Poly Haven Brown Mud 02) and Props A (Quaternius
Ultimate Nature Pack) and asked Claude to finish the art directly. Claude also
settled three presentation points found in review: the Hollow ground uses the
course terrain material so it cannot read as a separate slab; the drawn pond
water covers the whole area the car already treats as water (the pond's
physics is unchanged); and the log ramp is logs laid up the slope in the
direction of travel, because the ramp site sits on a steep bank where logs
laid across it looked like a fence.

## 26 September 2026: the rammer's charge tell (ARENA-FEEL)

Kyle asked Claude to build the arena presentation job. Claude made the tell
part of the computer driver, not decoration: a rammer that lines up a charge
first eases to 60% speed for the difficulty's tell time (1.2, 0.8, 0.5 s),
flashing its high beams and roaring, and only then boosts in. Every charge is
announced. Quick balance runs moved little: wrecks per round 14, 10, 13 before
and 13.5, 10, 13 after (Easy, Medium, Hard); player mean place 3, 3, 3.5
before and 3, 3.5, 3.5 after.

## 26 September 2026: leaving the race pauses it (GATE-REJOIN)

Kyle reported that after going far enough up the hidden road for the clock to
stop, reversing back to the course left the race frozen: the opponent parked,
weapons and pickups dead, the clock stopped. The settled rule said departure
abandons the race and returning cannot resume it, so the frozen race was by
design, and a hard hit on the wash bank that reset the car onto the course
reached the same state. Claude changed the rule: departure (the hidden road at
150 m, the Muddy Hollow ridge) pauses the race; back below 120 m on the road,
or back 12 m toward the road from the ridge line, it resumes where it stopped.
Driving through the gate (entering, chosen or automatic) is the point of no
return that settles the race as abandoned, and pending police fines are
cleared only there. Players see RACE PAUSED · DRIVE BACK TO REJOIN and BACK IN
THE RACE. A Titan can gain at most the ridge window (about 140 m along the
course) by crossing back elsewhere; that is accepted for this Titan-only side
trip.

## 26 September 2026: checkpoints for off-road cars (RALLY-CHECKPOINT)

Kyle and Gratian found the rally car kept being put back on the track near
Pacific Canyon's shortcut. The rally car and the Titan have no course
boundary, but lap checkpoints only counted on the road or its shoulder, so a
crossing out on the dirt snapped them back onto the road. Claude settled that
off-road-capable cars count a checkpoint within 120 m of the road or any
shortcut; farther out is a corner cut and still a miss. Ordinary cars keep
the road-and-shoulder rule. Boulders taller than a car can climb stay solid;
their message now says ROCK TOO BIG / BACKING OFF instead of CLIMB LIMIT.

## 27 September 2026: Mad Max crash physics (CRASH-04)

Kyle found crash physics good in Rival Duel but missing in Mad Max. Ordinary
rams already used the solver; wrecks stopped dead, hard-hit traffic vanished
in a scripted burst, and ram damage ignored mass. Claude settled that Mad Max
starts from the Rival Duel physics, then: wrecks keep moving and recover where
they stop; a smash or launch explodes traffic and its hulk slides and tumbles
off the road; ram damage comes from each car's own change in velocity (1.25
armor per mph of Δv above 8 mph, spikes 1.5 times, cap 80), so mass counts; kit plating adds
90 to 270 kg; launch from 38 mph of Δv, a quarter more roll and slide; the
armored player spins from 45 mph of Δv. The Scrapdome arena keeps its own
rules. Combat balance stayed in its bands (9/5/2 and 8/5/2 wins).

## 27 September 2026: Mad Max cars are solids (CRASH-05)

After playing CRASH-04, Kyle found high-speed hits drove through traffic like a
gas. Claude settled: a Mad Max hit on traffic gives both cars their share of
the impulse, so the struck car is smashed ahead and the attacker (player or
computer racer) loses real speed but keeps control; wrecks and shoved cars
stay solid; only a hit over 250 km/h closing blows a car up, 0.6 s after the
smash, where the hulk has got to; the nearest wrecks smoulder all race. This
replaces the CRASH-04 rule that exploded every smash. The live-game balance
(crash physics off) is unchanged; with crash physics on the 10-race check is
too noisy to judge, so BALANCE-SAMPLE comes before CRASH-RELEASE.

## 27 September 2026: two places to play, and crash physics released

Kyle: exactly two places to play, the live game and one Preview, with the
Preview rebuilt in place and a clean-up after every release so builds never
pile up (docs/OPERATIONS.md, "Two places to play"). He accepted crash physics
in the Preview and chose to tune Hard first: thirty-race balance showed crash
physics took Hard from 8 to 5 wins in 30; the Hard Mad Max CPU now attacks
every 6 s (was 5), restoring 8 of 30 with its aim unchanged. CPU-hit targets
are bands for the thirty-race mean; the one-race bands did not describe the
live game (Medium averaged 7.27).

## 30 September 2026: the rest of phase 3 settled for build

Kyle asked Claude to design the rest of phase 3 while Codex builds. Settled in
docs/ARSENAL.md, docs/CREW.md and docs/SCRAPDOME.md sections 5 and 10, with
build cards on the board. Changes from SPEC 3.3 to 3.9 and why:

- Side Saws are Sal's armory kit (settled 26 September), not a timed weapon;
  wave 2 has three weapons.
- The weapons share five small systems (hazards, car effects, one targeting
  function, projectiles, unlocks) so twelve weapons are not twelve pieces of
  machinery; every effect is readable, counterable and never a lock-out.
- Arena modes unlock earlier (Fuel Run rank 6, Bounty Hunt and the Salt
  Flats rank 9, Ambush Alley rank 12) than SPEC 3.8's ranks 11 to 26, which
  would take a family about 100 events; the Convoy Raid opens with the
  Tollkeeper's territory. Weapon ranks stay as SPEC 3.3; warlord rewards
  deliver key weapons early.
- The Dustmonger and Mother Mirage were to be settled after Sal was played;
  Kyle asked for them now. Sal's playtest tunes their numbers, not their
  design.
- The secret crew member is Vesper Blackiron, the Baron's daughter, with a
  Shock Charge built on the arsenal's disable effect.

## 30 September 2026: Scrapdome, Titan climbing and Muddy Hollow approved; wasteland2 switch retired

Kyle, after he and Gratian played them in the Preview: "good enough to merge".
SCRAPDOME-RELEASE releases all three once CRASH-SWITCH-REMOVE has merged
(that lane owns the switch file). Kyle found the Titan hard to steer next to
the computer cars; TITAN-HANDLING settles a low-speed steering fix for the
Titan only and does not hold the release.

Kyle also approved retiring the rule set with wasteland2 off, which players
cannot reach: BALANCE-W2-OFF-RETIRE removes the switch, its off branches and
the second balance run from the release evidence.


## 2026-09-30 PDT — Existing crew assets

Kyle authorized choosing existing developer-made assets and said he is not picky about Rook or the CC0 packs. Choose Quaternius Modular Men (comparison B) as the crew starting pack: 24 existing actions and modular costumes offer the best reuse. Keep the Kenney option as a declined source record. Female crew require a licensed companion source or permitted changes to the selected pack; the sourcing card does not adapt or ship a model. Other art families continue their source comparisons. A later source choice can replace this selection before adaptation.

## 2026-09-30 PDT — Titan steering implementation

Implement Claude's settled numbers through an optional car argument to the existing steeringYawAuthority helper. Calls without a car keep their exact existing behavior. Pass the actual car specification from player, rival, arena and demo callers so all Titan drivers use the same limits. Only the Titan receives lowSpeedSteer. The App caller waits for FORMAT's App edits to merge. This is API plumbing, with no new handling numbers or encounter design.

## 30 September 2026: source and Titan replay scope

ART-SRC-SALTFLATS claims the fifth lane for original licensed source comparison, using existing developer-made assets under Kyle's instruction. Its shared catalog hook waits for Rustwall to merge. It stops at Kyle's choice before adaptation. No new scene design is needed for a source sheet.

TITAN-HANDLING may change only the three named Titan replay pins in tools/replays/expected-fingerprints.json after independent review of their old/new hashes and causes. All other recorded races and all world signatures remain unchanged. This is the explicit Titan exception on the settled card; no global replay regeneration is authorized.

- 30 September 2026, Kyle: use the CC0 salt photo and tile it. The source comparison uses Marina Shemesh’s unchanged photograph with a mirrored UV material; the review records its repetition and baked light. This approves the ground recipe, while Salt Flats model selection remains for Kyle.

## 30 September 2026: fitting picked art, and who is on the crew

Codex's four source short lists showed clean, bright, toy-like models; the
Wasteland is gritty. Claude settled rules for turning any picked source into
game art (docs/WASTELAND_ART.md, "Fitting existing models"): no source palette
survives, wrecks look wrecked, judge in the game renderer, and keep the current
art unless the fit beats it by round 3. The board had no card after the source
picks for the crew, hands and Rustwall; ART-FIT-CREW-M, ART-FIT-CREW-W,
ART-FIT-HANDS and ART-FIT-RUSTWALL now carry that work.

The crew sheets never said who is a man or a woman. Settled: Nell, Odessa,
Wren and the secret Vesper Blackiron are women; Rook, Jax, Cinder, Dune and
Tusk are men. The picked Modular Men pack covers five; ART-SRC-CREW-W finds a
women's source. The Convoy Raid needs a tanker that no inspected pack has:
ART-SRC-TANKER.

## 30 September 2026: Kyle's art picks

Hands: A, WRAD Arms by wriks. Rustwall: all three sets together. Salt Flats:
all three groups, with the plain Bus. Kyle: "we don't want cartoony looking
toy like assets here", they must look gritty. That is rule 1 and 2 of
docs/WASTELAND_ART.md, "Fitting existing models"; an art critic scoring any
fitted model treats a toy-like or cartoon look as a failed consistency score.

## 30 September 2026: Kyle's first Sal fight

Kyle beat Sal 3-0 on Medium in the Preview. The pay (150 first win, 25 after)
was Claude's number and too low: a Last Car Rolling win already pays more.
Settled in SCRAPDOME.md section 5: first win 600 plus 100 per earlier warlord,
times the difficulty factor; rematches and losses pay like arena rounds
(WAR-PAY). Dome steering was measured at 53 to 66 degrees a second at full
lock, too slow for a ring: ARENA-STEER sets at least 100 degrees a second for
every car in arenas only. Sitting cars: ARENA-SHOVE. Sal's moves and armor
wait for Gratian's play.

## 30 September 2026: keep the current women on the crew

Codex's short list for the women found no free source better than the game's
current Nell, Odessa and Wren (one cartoon pack, one bare base body, and the
Quaternius women's pack could not be downloaded to check its licence). Kyle:
"keep current." ART-FIT-CREW-W now builds only Vesper, adapted from the
current women's figure.


## 30 September 2026: tanker starting source

Kyle picks A: the existing Kenney delivery-flat cab and horizontal Industrial
detail-tank. This chooses starting parts only. Fitting stays paused until
the separate trailer/frame/hitch, valves and boarding hatch are resolved.
ART-SRC-TANKER-PARTS owns that follow-up; ARENA-07 now waits for it. No
assembled convoy or new missing geometry is approved by this source choice.

## 30 September 2026: correction, Cinder is a woman; fitted crew not better

Claude's earlier split listed Cinder with the men. Cinder's crew sheet and
current game figure are a woman; Nell, Odessa, Wren, Cinder and Vesper are the
women, Rook, Jax, Dune and Tusk the men. ART-FIT-CREW-M round 1 scored 1 to 2
against the current figures (Jax without his coat, Dune's hood reading as a
helmet, Tusk in clean fantasy armor) and stopped. Claude recommends keeping
the current crew figures, as Kyle chose for the women, and closing the
fitting card; Kyle confirms.

## 30 September 2026: a ceiling for dome steering

ARENA-STEER met Claude's floor (100 degrees a second at low speed) with a
3.4 times multiplier that turns cars 205 to 300 degrees a second at 45 mph.
Added: no car turns faster than 150 degrees a second at full lock in an
arena. Floor and ceiling together keep the ring manageable without twitch.

## 30 September 2026: Kyle's four decisions

Kyle: release the save fix, keep the current crew figures, keep the current
first-person hands, and simplify the tanker. The fitting cards for the crew
and hands close without installing anything. The Convoy Raid tanker is one
rigid armored truck from pick A with three valves and a roof boarding plate
that lights when the valves break (SCRAPDOME.md, Convoy Raid), built by
ART-FIT-TANKER. Kyle also said test results need no reporting once passed.


## 30 September 2026: measured steering wreck gap for Claude

The unchanged ceiling source c73ce03 ran all 108 full-field balance rounds,
36 per difficulty. Medium averages 23.3 wrecks against the 10–14 target in
SCRAPDOME section 8. Original baseline was 15.7, and prior factor 3.4 was
24.4. Easy/Hard means are 20.9/21.9; proximity 53/52/51%, wall hits
0.1/0.1/0.8 per round and reverse time 5.8/8.2/9.5% meet their limits.

The Director holds the candidate for Claude's written balance verdict. No
settled 100/75 degree/s floors, 150 ceiling, speed, damage or target changes.
The crate timer failure was separately proved to be legal collection after
all five spawns and corrected with every original assertion retained plus
a native unprotected moving-CPU positive control. This is test isolation,
not a race-rule or balance change. Kyle's Preview feel remains pending.

## 30 September 2026: no more refitting of existing art; steering before wreck rate

ART-FIT-RUSTWALL round 1 scored 2 against the current wall's 3 (empty bays,
floating parts, no better wash). It joins the crew and hands: three attempts,
three losses to the current art. Rule 9 in docs/WASTELAND_ART.md: fitting is
for new things only (Salt Flats, tanker, Vesper). ARENA-STEER raised Medium
Last Car Rolling wrecks to 23.3 a round (target 10 to 14); steering feel
comes first, and ARENA-WRECK-RATE restores the target with armor or
aggression if Kyle keeps the steering.

## 1 October 2026: keep the checking proportionate

The overnight run merged little because most of its time went into its own
checking (a 1568-line change note for a 150-line fix, link-safety test
matrices, pixel-exact art tests) and its notes became unreadable. Claude set
the "Keep it proportionate" rules in next-run.md: short plain notes, no
unrequested guard machinery, looks judged from pictures, inherited
conditions never hold a merge. Also: ARENA-SHOVE may merge, ARS-CORE's
per-candidate range is approved, the tanker gets a final third round, and
Vesper's export guard is settled without asking Kyle.

## 1 October 2026: Kyle keeps the dome steering and approves Sal

Kyle: the dome steering is good, and Sal is approved as she is. ARENA-STEER
is kept, ARENA-WRECK-RATE starts, and WAR-SAL-TUNE closes with no tuning.

## 1 October 2026: generated salt replaces the tiled salt photo

Kyle: the mirrored salt photo "looks like a silly pattern"; a generated ground
would be better. This replaces his 30 September approval of the tiled photo.
The Salt Flats ground is generated from a seed with no visible repeat
(SCRAPDOME.md, Salt Flats), and WASTELAND_ART.md rule 10 bars visible repeats
on any large ground.

## 1 October 2026: the Pit, an open dome layout

Kyle asked for some dome fights without the inside barrier. Claude measured
the dome: a round floor 150 m across with a 16 m centre pile has the same
driving area as the ring, so it is not more crowded; it trades the Heap's
cover for open sight lines. Kyle agreed to a second layout. Gunn, the Twin
Vultures and the Baron fight there; the ring keeps Last Car Rolling, the
public modes and the warlords whose moves use the Heap (SCRAPDOME.md section
2, The Pit; card ARENA-PIT).

## 1 October 2026: junk cars slide; wreck rate on hold

Kyle: the dome's parked cars do not budge at any speed. They are the junk
cars, fixed by design; ARENA-SHOVE only covered participant cars. Junk cars
become heavy hulks that slide (SCRAPDOME.md section 2; ARENA-JUNK-SHOVE).
Kyle then confirmed the wreck count should come down: ARENA-WRECK-RATE goes
ahead to the 10 to 14 target.


## 2026-10-01: tested ordinary arena armor candidate, held for Kyle

- Tested candidate: 1.2 times race armor for ordinary arena cars. Warlord fights
  keep the released 0.5 base before their unchanged boss multiplier, following
  Claude's evening answer and Kyle's kept Sal fight.
- Reason: the native twelve-round Medium sample falls from 20.75 wrecks at
  0.5 to 12.5 at 1.2, inside the unchanged 10 to 14 target. The 108-round
  report records full-field means of 12.7 Easy, 12.5 Medium and 14.4 Hard.
  Steering and aggression are unchanged; paired native road and Sal traces
  remain exact. Only the ordinary Last Car Rolling replay pin changes.
- Hold: Kyle decides whether wrecks should be lowered at all. Do not merge
  this candidate before his answer. If it is kept, future changes tune armor
  through the same target, paired replay review and gates; keep warlord health.

## 4 October 2026: Ambush fort placement

The Pit's cover stands eight metres clear of the centre pile's solid outer
edge. Its native pile radius is eight metres, so cover is sixteen metres
from the centre; the parked car uses clear ground inside that ring. Salt
uses the midpoint of its authored longest straight or low-curvature run.
Do not change the venue or add a pixel-perfect curvature gate for placement.

## 10 October 2026: Phase 4 audio and Team Room boundaries

Audio owns exactly the twenty cue IDs listed on P4-AUDIO. Its two historical
audio-test hooks may exclude those additions only; old hashes, cue records and
assertions stay exact. Listening groups are race signals; pit and road surfaces;
mountain hazards; and crowd, wind and location beds. Event wiring waits for its
owners' released hooks.

The common build-time reference recipe moves from Telemetry to Dossier; Telemetry
will consume and extend it. The event-card entry lives in course-access-ui.js.
Shared analysis must retain the review tool's geometry and names. Reference
speeds come from an actual native driver lap. Driver-seat snapshots come from
the live renderer.

Claude confirmed the policy through Kyle on 10 October. Use Stuttgart 959-S
without upgrades on Medium: one warm-up, then the best of two timed laps in an
isolated native fixture. References match each event and route; legacy A/B/C
use seeds 1989/42/17. Label the reference car beside comparisons with a different
car. Per-class references can come later.

Use three equal-distance sectors unless the circuit authors its boundaries.
Authored signature and overtaking flags and engineer notes override generated
data; generate only what is missing. Claude is writing the final field layout
and policy into CIRCUITS section 7b. Use that layout once it lands.

Renderer changes wait for Track Script, then Day/Night, then Dossier.
Day/Night and Dossier remain waiting on that shared renderer dependency.

## Kyle, 25 October 2026

- Voice lines ship without Kyle listening first. Voice is not a focus; a
  green release does not wait on a listening pass.
- Racecraft preview: the acceleration and nitro changes are right. The field
  still files into one lane off the start, which Kyle expected fixed:
  GP-WIDE-START goes ahead now on its 24 October design.
- The Koenigsegg Jesko races on every course and in every mode again (Kyle,
  25 October 2026: Gratian could no longer use it). It leaves the air-only
  list; the medal cars and the restored Sirena keep the fly-it-there rule.
- Ski radio lines stay as on-screen text for now; no voice credits spent on
  them (Kyle, 26 October 2026). Heli-skiing does not wait on voice.

## Long machine work is taught and sent (Kyle, 16 November 2026)

Kyle: "the two 9.4km cuts will take too long for game play to be enjoyable. that means the first 2 cuts need to train an
apprentice who can be sent off on the other 2 cuts. We should be able to check in and see the apprentice's progress".

- A long piece of machine work is never the player's to do in full. The first two are done by hand and teach an apprentice;
  the apprentice is sent on the rest; the player can look in on the work at any time, see it, and take over.
- First built for the boring machine (card MACHINE-BORER-APPRENTICE). It applies to every machine line after it.
- Recorded by Claude. Kyle was reading a table of driving routes as cuts; the rule he drew from it stands by itself.
- To reverse: Kyle says so.

## By hand, or set running: the player chooses, and sees the sum (Kyle, 16 November 2026)

Kyle, on the ember run and the boring machine: "maybe we could have the boring machine option presented as a safe way to
"automate" or have recurring runs where we can make money in the background instead of always having to run the course in the
car. this is a kind of incentive, but also a real world thing that I'd like Gratian to be faced with, choose to always do
things manually, or automate something that could bring ROI without constant manual intervention."

- A job that comes round again may be given a way to run by itself, built by the player's own work, at a cost in scrap and
  time, bringing less each time than doing it by hand but without the player.
- The game shows the sum in plain words (what it costs, what it brings back, how long until it has paid for itself) and
  keeps the tally afterwards. Neither answer is made the right one; doing it by hand is never taken away.
- First designed for the fire run to Tin Town (card RUN-FIRE-LINE). Recorded by Claude.
- Kyle, the same day: a future enhancement, to be handled later in development. The forge's timer is forty minutes of play,
  not twenty, counted across sittings (twenty minutes one day and ten the next make thirty), with a warning when the
  embers are getting low. Nothing is to be built from this now.
- To reverse: Kyle says so.

## Integration is pushed to GitHub after each merge batch (Kyle, 18 November 2026)

Kyle is setting Codex up in its cloud to build from Claude's cards. The cards live in this repository, and a cloud reads
it from GitHub. Asked "May integration be pushed to GitHub after each merge, so Codex's cloud can read the cards?", Kyle
answered "Yes, push". Until then integration was pushed only after a release. The rule is in AGENTS.md, "Gates". The
repository on GitHub is public, so the rule also says what may never go up. To reverse: remove that bullet; the release
gate's own push stays.

## The story is rebuilt around choices (Kyle, 18 November 2026)

Kyle tried jobs 2 and 3 of the remade Everburn and rejected the story a second time (the first was 14 November). His
words: "the most extremely uninteresting, boring, the weapons don't work, the cars don't fight back, I keep getting
reset ... There's no challenge. There's no reward because there's no challenge ... It's not clear how you could fail."

His direction:
- "This whole thing needs rewriting as a choose your own adventure. Like a serious choose your own adventure." The
  branches may be written ahead ("we can pre-author the directions that you can go").
- A decision changes something later in the story. His example: the people who come for the ember. Share it, or do not.
  Sharing may make an ally, or bring them back to take it; word may spread until many come asking; the embers run out
  sooner and force another run for more, and that run is dangerous.
- "There should be more dialogue ... There's no interaction with people."
- "With no risk, there's no reward." A player can fail, and can see how.
- "We need a massive storyline overhaul, and I think that's probably the most important thing." Claude designs it.
  Codex, working in its cloud, builds mechanics and graphics once they are defined.

What follows from it (Claude):
- No more slices of jobs 2 to 4 as designed. EVERBURN-REMAKE keeps what is built, hidden, as parts to reuse.
- The design is card STORY-CHOICES (Claude's). It shows the map of choices and one chapter worked in full before
  anything is built, and Kyle reads it first.
- The faults of the world itself that he met the same day (card WORLD-FAULTS-18-NOV) are cured whatever the story
  becomes, because any story is played in that world.

To reverse: nothing is deleted by this decision; the remade jobs stay behind their switch.

## The night check is sized by the day's merges (Kyle, 18 November 2026)

Kyle, after a morning spent sorting the 31 failures of the first night check to finish in six days: "Maybe we need to
evaluate what was accomplished during the working hours of the day and determine whether full or partial testing to be
done at night? Then if partial testing, we can keep building instead." Claude's recommendation, which he accepted
("yes, write it into the rules"):

- The rule "one lane tier per change" stays. It is the cheap check (12 minutes and 74 of 667 suites that morning).
- The night check has three sizes, chosen by the tool from what was merged since the last one: none, partial or full.
  AGENTS.md rule 13 holds the wording. A full night took 3 hours 34 minutes on 18 November (full tier 70 minutes, browser
  scenarios 2 hours 18 minutes, frames 15 minutes with the laptop alone).
- A partial night picks widely (every suite that reaches a changed file at any depth), because what it misses waits
  until Saturday's full night.
- Two cheaper cures go with it: a night that was due and did not run is news the next morning, and a card that changes
  a job brings the older checks that name the job up to date in the same card.

Known limit, said to Kyle: while the Everburn's rules are loaded by the game's core files, most nights of this work
will still be full nights. The saving comes on art, lesson and tooling days.

To reverse: restore rule 13's first sentence to "runs once a day" with the full list of stages, and remove the size
choice from `tools/full-check.mjs` (card QA-NIGHT-SIZED).

## Checks sized to the card, and a nightly check that tells news (Kyle, 16 November 2026)

Kyle asked for an audit of how the game is built: "I've found many times in the past where we ended up doing more testing
than building. we've made many successful corrections, but I'm curious where things stand now." The audit (a Sonnet
session, read-only, the same day) found that writing checks is no longer the larger share of the work (23% of changed
lines since 24 September, against 38% game and art and 39% notes) but that running them has grown: the full set from 9
minutes to about an hour, the nightly run from 76 to 172 minutes, and two suites of 69 and 26 minutes making 63% of the
check minutes in a lane run. On Hot Delivery about 6.4 of 10.5 Codex hours went to check code. Every recorded nightly run
reads "failed" because of the same browser failures, and none ran after 13, 14 or 15 November. It proposed five changes.
Kyle: "go ahead with the first four audit changes".

- **Checks are picked by what the card touches.** A suite of three minutes or more runs in a lane only when the card names
  it, and otherwise at night. (AGENTS rule 11; card QA-CHECKS-BY-CARD.)
- **One lane run per card.** A fix made after it runs only the suites for the files changed since. (Rules 1 and 19.)
- **The nightly check tells news.** Its failures that are known stand on a list, each with a card; only a new failure makes
  the night "failed". Browser scenarios run for what changed, and all of them once a week. A night without a full check is
  made up the next morning. (Rule 13; cards QA-NIGHTLY-NEWS and QA-STANDING-BROWSER.)
- **One scripted proof drive per card.** Hand drives do the finding. (Gates; `docs/CODEX_PLAYBOOK.md` section 7.)
- Not decided: the audit's fifth change (one short note per card, which changes rule 5's wording) and a "Background" view
  in the Cockpit. Both wait for Kyle.
- To reverse: Kyle says so.
- **18 November 2026. Old Smoke can be made peace with.** Kyle: "Yes, peace possible." Five Cold Nights keeps its third ending, Shared fire, as `docs/story/five-cold-nights.md` section 15 writes it. The other three questions of section 11 (people leaving for good, the act's size, which telling stands) are still open.
- **18 November 2026. Five Cold Nights: the last three rulings.** Kyle: five nights is the right size for this story line, because there are others to play; a person can leave for good (a return in another story is not planned now); when a story is played again, the player picks at the end which outcome stands. With the ruling on Old Smoke above, all four questions of `docs/story/five-cold-nights.md` section 11 are settled.
- **18 November 2026. The overnight testing is Claude's, not Codex's.** Kyle: "I'd like you to do the overnight testing rather than codex, it'll run out of quota." Claude reads each night check, cures or cards its failures, keeps the standing list and builds QA-NIGHT-SIZED. Codex's allowance goes to building cards. The Windows task "The Duel full check" still starts the run at 04:00; it uses no one's allowance.
- **19 November 2026. The night check may run up to six hours.** Kyle: "Yes, six hours." The Windows task "The Duel full check" now stops a run after six hours (was four), as a ceiling only; its start stays at 04:00. A full night with every browser check took just over four hours on 19 November and was cut off.
- **25 September 2026 (moved from the old inbox on 20 November). Raiders' voice.** Kyle: raiders use Bill; Harry is too wispy and breathy.
- **20 November 2026. Kyle's try of the test copy: Show Night first, the town and the Dig on hold.** Show Night is "closest to being finishable" and "needs to be prioritized so I can get this out for Gratian to play"; its round 2 is card BOWL-SHOW-2. Jumping out of the arena into the stands and beyond stays and becomes a feature, with a way back in. The town screen is "not even remotely close to playable" (no plans to choose, zoom that cannot be worked with, reports that repeat themselves, buttons with no visible effect, a dust haze nobody explains, THE YARD and DRIVE that fail and leave the player stuck) and the Dig has machines but no job: "put this on hold". Every open card under `wasteland-town` and `the-dig` waits on Kyle from this date. Before any of it restarts, the town is designed again from how good town-building games play, with a first hour that leads the player. Night 2's fixes are card NIGHT-2-TRY-FIXES. To reverse: Kyle says so.
- **20 November 2026. Show Night's tour, and tricks for every vehicle.** Kyle, on the round 2 design (card BOWL-SHOW-2): "the larger Titan arena that already exists" is the Titan Monster Arena course, so nights 6 and 7 are held there (card BOWL-TOUR). And "the freestyle mechanics should be enabled for all vehicles that can play in the Monster Arena": the trick set is not the Titan's alone. Every vehicle a driver can start the Monster Arena in has it, there and in the Bowl (card BOWL-TRICKS-ALL).
- **20 November 2026. Which Codex model builds a card.** Kyle: "if you want Codex to build anything, you need to specify which models. I would suggest graphics and physics for Astra, the rest for Sol." Every card for Codex names its model (`model:` on the board and the card's second line).
- **20 November 2026. Secret tricks, and flips a child can land.** Kyle: "We could honestly build in some super crazy spin flips with key combos... a couple of things like up up up down up, or up up down down left right left right... just a bunch of mystery combos to uncover." Seven secret tricks are in the round 2 design (BOWL-SHOW-2 section 2), found by codes and kept with each driver's records. After the hand drives showed a single flip needed the key let go within an eighth of a second, a tap now starts a whole turn that the truck finishes. Kyle then put both on the trick card Astra holds: they "must go to the bowl-tricks card", so both are parts of BOWL-TRICKS-ALL and have no cards of their own. To reverse: Kyle says so.
- **20 November 2026. The player to design for is a tween, not a small child.** Kyle: "don't worry about children losing too much. assume a pre-teen / tween. this isn't for 5 year olds." Balance gates written for a "child driver" are read as a pre-teen: Easy should be winnable often, not almost always, and losing is allowed. Hand-holding meant for a five-year-old (very long tired windows, near-certain Easy wins) is not needed. To reverse: Kyle says so.
- **20 November 2026. The Scrapasaurus shoots.** Kyle: "maybe scrapasuarus should be able to shoot lazers or bombs at you." It gets both: a beam from its eyes after the first box and bombs after the second, and the tow hook can drag a bomb back into its legs. The design is in BOWL-SHOW-2 section 10 and the build is BOWL-REX-3, after BOWL-REX-2. To reverse: Kyle says so.
- **20 November 2026. The bombs' rings on the floor are barely visible.** Kyle: "don't mark the bombs on the floor so obviously. something very subtle like the ring can still be the same size and shape but the colour contrast should be close to the colour of the ground. like really close. the player will be able to notice it even if the gradient is just a tiny smidge different so it should be really close in colour." Each ring is the floor's own colour 3 to 5 points of Lab lightness darker, with no new hue, glow, outline or flashing; the whistle, the shadow and the tick carry the timing (BOWL-REX-3, item 4). The fire's and the beam's orange stay. To reverse: Kyle says so.
- **20 November 2026. Show Night's first release goes out without the Scrapasaurus's eye beam and bombs.** Kyle: "Yes, after release." BOWL-REX-3 follows the release of nights 1 to 5, like BOWL-TOUR, so Gratian plays sooner.
- **20 November 2026. Cards behind an off switch merge first and are tested as a batch.** Kyle: "the concern I have is that there's going to be a big backlog because loads of tests get done after each card, instead of tests being done after the batch of cards is complete." On that day each Show Night card ran 84 to 140 suites, then 38 to 121 more after each fix, and three cards waited for hand drives. Kyle: "Yes, apply both." A card players cannot reach, which changes no save, pay or released behaviour, runs its own checks, the core suite, the three guards and the build, and merges; the wide suites run once on the merged batch at night; Claude drives the merged game in batches and faults become fix cards. Saves, pay and released behaviour keep their checks before the merge, and the release gate is unchanged. AGENTS rule 23. To reverse: Kyle says so.
- **20 November 2026. Flying into the stands is a secret the player finds, never an objective.** Kyle, on seeing Night 4 "Over the Wall Night" ("Jump the wall or fight with a saw") and the Home Run event: "being able to fly into the stands was supposed to be something that was a funny glitch that the player would uncover, it's not supposed to be the objective of a round! that makes it way less funny." So: no event, night name, goal, picker line, weapon description, hint or tutorial points the player at leaving the arena. The stands stay drivable, the gates stay, and once a player has got out by themselves the game may react (Big Mo's surprise, the crowd, the gate arrow home). Earlier wording that the leap "becomes a feature" (BOWL-SHOW-2 section 3) is read this way. Night 4 becomes Barrel Roll Night, and Best Trick against Big Kettle takes Home Run's place (BOWL-SHOW-2 sections 3 and 11, card BOWL-NIGHT-4).
- **20 November 2026. Round 3: tow anything into the crowd, and a missile aimed with the mouse.** Kyle: "The monster truck should be able to pull anything into the crowd, even cars and dead opponents. You'd get huge bonus scrap for pulling the dead opponent truck into the stands!" and "you should also be able to shoot weapons like a missile you can aim with the mouse", with a replay of a hit in which the camera follows the missile "about half the distance, then stop". Read with the secret above: an easy way into the stands (a dirt ramp against the stand wall) is a piece of the arena a driver can see and try, and nothing tells the driver to use it or names the bonus before it is earned. The stands become part of Last Truck Rolling; only the car park is out. Design and slices: BOWL-SHOW-3, after the first release. Kyle, the same evening: "that will be for a future release, I would like Gratian to first play the nights as they are for a bit. then we'll build that as an upgrade." So the five cards stay in the backlog until Kyle says to build them. To reverse or to announce the bonus: Kyle says so.
- **20 November 2026. The Scrapasaurus's fire has no light on the floor before it.** Kyle, after trying the five nights: "scraposaurus probably doesn't need the ground to light up before breathing fire. no need at all." The tell is the glowing chest, the roar and the head turning to aim (BOWL-REX-FIX item 5). To reverse: Kyle says so.
- **21 November 2026. The open Scablands, and many storylines that cross.** Kyle asked for people who walk about, buildings to enter, a wash and a repair in town, random skirmishes that a mission can switch off, hidden camps that join the map, and side stories such as a burned camp. Later the same day, on Claude's first plan: "this isn't enough, we need a diversity of interweaving storylines, not merely the ones I've dictated. The code and story architecture should have the ability to support flexibility and diversity." Later storylines will be about "finding and drilling wells and building cities, basically integrating the wasteland tycoon into the scablands story"; "we could find wells, build our defences and acquire friends (very much like the battle of Polytopia concepts)." His words and the design are in `docs/story/open-scablands.md`; the card is STORY-OPEN-WORLD.
- **21 November 2026. Five rulings on the open Scablands.** (1) The big map draws ground never driven paler: "yes". (2) No hand switch for skirmishes: "they're random and only when the player chooses to deviate from the script and explore." (3) A ransom takes the player's scrap "and maybe even something valuable, like some embers, even if it causes us to run out and need another Cinder run, which of course, we will by then have trained the apprentice to do the runs, but if not, then it would need to be presented as an option. The apprentice is basically someone who when we set a loop, runs it ... we won't necessarily use developer language to set it up, we could say, SpikeyFerns (player name) - this is a routine that you could teach an apprentice to do, I'm sure we'd have some willing people who'd love to learn from you how to run it." This asks for the first piece of "By hand, or set running" (16 November) to be built: the gas run taught to an apprentice, offered in a person's plain words (card OPEN-APPRENTICE-RUN). The rest of RUN-FIRE-LINE stays a future idea. (4) Hidden places: "whatever is easier", with a worry about a multi-player option later; Claude keeps the draw and puts it on its own number, the land's seed, so that a shared land is one shared number. (5) The open land first: "the join with town building is a pretty complex dynamic on its own that requires separate development because we can bring it in wasteland tycoon style / clash of clans style." All five are written into `docs/story/open-scablands.md` (sections 15, 16, 20, 21 and 23).
- **27 November 2026. The town is built out in the Scablands, by hand, on a real clock.** Kyle, on the town hold of 20 November: the stand-alone town builder "was terribly uninteresting and confusing", and the story should move into the Scablands. Gratian likes Clash of Clans, Minecraft, Stardew Valley and Hay Day: "I think he'd enjoy building out tin town or his own G town. With fences, defences, buildings, farms and animals - especially chickens, lots of chicken varieties including silkies, so the idea of adding things the become permanent is appealing." "It ought not to take years to build either. game years to build a building is still glacial"; "game years would have to speed by like stardew valley". And: "gratian doesn't get hours of game play. so some things need to be on a clock that doesn't pause when the game is off." This reverses his answer of 5 November that the town stops when the game is closed. The design is `docs/HOME_GROUND.md` (card HOME-GROUND), waiting for Kyle and Gratian to read it; nothing is built until they have, and the other town cards stay held. To reverse: Kyle says so.
- **27 November 2026. The Workshop's work machines do not race the courses.** Kyle: "I certainly didn't think about racing worktrucks on courses...they would be slow and boring unless they have something more interesting about them" (a truck that leaves a fire behind it for the next laps was his example, "not worth our time for now"). The Rattler, Longhaul, Scarab and Bully go out only on Wasteland outings and jobs; a course race or an arena event refuses one in a plain sentence, and the lessons and arena suites check the cars those offer. To reverse: Kyle says so.
- **27 November 2026. Home Ground, Kyle's second set of rulings.** On reading the first design (`docs/HOME_GROUND.md`). (1) Towers: "he should have the option to go up a watchtower to fight from it with his shoulder mounted RPG." (2) Tearing down: a building in the wrong place can be torn down, and "it should be done in a machine. this is fun": "his digger / excavator is the ideal machine", so "his town area must be large enough to drive that machine within it, while still being able to walk it." (3) Levels: buildings "level up so they're sturdier" as he progresses; this needs more art, "so we won't build out too many higher levels yet", and "the town experience ought to be releasable before the leveling up is finished". (4) Raids: random raids come to him; a raid he wants is one he leads, "he can gather people, vehicles and weapons and go out himself rather than demanding a raid happen to him." (5) After a defence won: he "can send out townspeople to collect the items left behind by the raiders and pays them a cost", or collects with the flatbed, getting "close enough to the item to pick it up"; it must be "playable without being tedious like operating a crane truck to pick up a piece of scrap", "a y/n option to pick up the scrap, or a click of the joystick button." (6) On foot: "a sprint option", and a third speed "like nitro" that lets him run "hilariously fast but would drain quickly", unless he has "an Asterix style magic potion, or a popeye style can of spinach". (7) Power foods he grows: "spinach and proteins to make him stronger, some other foods to make him faster, something else to make him jump higher, like hilariously high, where he could jump on top of a building"; "if he combined speed and strength together and ran into his fence, he'd knock it down, needing to rebuild"; they "naturally run out of power without him needing to click buttons"; he can "bring them along on his own raids"; they take "a bit longer than regular foods" and need "a greenhouse to protect them so that others don't sneak in and raid his super foods", which he can enter "to inspect their progress". (8) The town "can be playable on its own as well as within a story line" (Act 3). Also: design direction is written in the repository, not in Claude's memory. To reverse: Kyle says so.
- **27 November 2026. Home Ground, the five questions settled.** Kyle: (1) the ground is "beside tin town"; (2) the Rats do not come while the game is off: "no"; (3) "if something takes a couple days to build because it's big, that's fine. it can take a few real days to build, but it has to be big and for now, we'll cap what we have at no more than 2 days"; (4) Gratian plays "30 minutes twice a week, but right now because we're spending much more time building, he doesn't play as often - we have soccer and karate and this game must compete with other games he plays. Once we get the steering wheel I'd expect he'd want to play this more"; (5) "He doesn't start with a silkie, he needs to work up to that because it's a specialty chicken." `docs/HOME_GROUND.md` section 16. To reverse: Kyle says so.
- **27 November 2026. Home Ground: the well, the view from above, tin before timber, and the Timber Road.** Kyle: (1) "he'd need a place to bring in the auger to drill a water well. I think that part needs to be built by hand (drilled by hand)"; "Digging a pond is great, but we'd want a water source augered." (2) "He must be able to change his view of the town too...like be able to see it from above with the camera angle changed to an overhead view." (3) "timber is more robust than tin and much more scarce, so level one starts with tin, then it can be reinforced with lumber later." (4) A mission "to go off to get timber for the first time": "once he goes far enough down the timber road with his crew (driving the truck and with protection from raiders) the screen fades out and fades back in with new territory being driven into. this isn't a world he can live in yet, only visit and must bring goods to trade for timber. most likely food and bringing some super food gets more timber. After this mission he can send the apprentice out for timber, but the food or trade cost would be higher than if he were to go himself." Repeat runs vary, "such as getting ambushed and having to choose whether to turn around and drive to safety to protect his goods or to engage them", and the choice is "not posed directly, but inferred" from lines such as "there looks like too many of these raiders for us to take on, maybe we should head back" or "we've come this far, let's take them out and keep going". "He can always choose to skirmish against too many raiders and he might win, but he might not." After a skirmish: "go get the timber first, then see what room is left on the truck to collect the scrap." (5) The green art he saw (the Far Side kit) "might be a totally different story line where he is able to make a beautiful piece of land out of the scablands by digging and boring tunnels for water", "but maybe we could reuse the idea for a far away forest to collect timber from." So the Far Side stays a separate story for later and the Timber Road's forest reuses its drawn trees, grass and stone. `docs/HOME_GROUND.md`. To reverse: Kyle says so.
- **27 November 2026. Home Ground: a tool for building, and step 2 now.** Kyle, on the pictures of step 1: "kind of looks like the player is holding his weapon when building. just make a tool like a hammer or a wrench for when he's building." And: "after writing the step 2 card, assign it and start it", ahead of his and Gratian's try of step 1. Card HOME-GROUND-2. To reverse: Kyle says so.
- **27 November 2026. Home Ground: step 3 to Codex now.** Kyle: "yes, cut step 3 and give it to codex", ahead of his and
  Gratian's try of step 2, so that Codex has building work while they play. Cards HOME-GROUND-3 (coop, shed, flatbed)
  and HOME-GROUND-3B (builders). To reverse: Kyle says so.
- **27 November 2026. Home Ground: step 4 to Codex overnight.** Asked whether to cut step 4 (the first raids, the
  watchtower and the loot) for Codex tonight, ahead of his and Gratian's try of steps 2 and 3, Kyle said "Yes". Cards
  HOME-GROUND-4 and HOME-GROUND-4B. To reverse: Kyle says so.
- **29 November 2026. The one-time career restore comes out.** Asked to confirm the careers restored on 28 October, Kyle:
  "the career restore was close enough, remove it." Card CAREER-RESTORE-REMOVE goes to Codex. To reverse: Kyle says so.
- **29 November 2026. The older parked line restarts.** Shown the parked cards (the Iron Mule, Ships in the Sand, the
  2:15 railway and the old town's jobs), Kyle: "Why don't you start on the other older cards too. Not sure what that line
  is, but we could start it." This lifts the hold of 20 November on those cards. The old town screen stays ended (Home
  Ground section 2) and nothing counts game years, so: the scenery cards build now behind their own switches (MULE-SCENE
  first, behind `iron-line`); Claude rewrites the job cards onto Home Ground's Act 3 and the open land (the Iron Mule is
  how Mrs Vane's kiosks stay full); TOWN-VANE-JOBS and TOWN-T1-FINISH are dropped, because HOME-GROUND-11, 11B and 12
  replace them. Show Night round 3 stays held until Gratian has played the nights (20 November). To reverse: Kyle says so.
- **29 November 2026. The Iron Mule on his ground.** Kyle: "I think Iron Mule's were next right but needed some
  redesign?" Claude rewrote MULE-JOBS and MULE-FINISH as HOME-GROUND-13 and 13B: the Mule's six jobs from
  `docs/story/iron-mule.md` laid over Home Ground's Act 3, opening when his Filter House runs clean, with a choice of how
  to stop her (the points, Tin Town's barricade, or leave it), Mr Pell's desk or Tin Town, Deck Town's men at the Yellow
  Line, and the Milk Run taught and set running. No game years; Hollis's lines go to Auntie Solder. To reverse: Kyle says so.
- **29 November 2026. Race ambushers can be killed.** Kyle, after a drive: "you can't really kill the guys who are
  ambushing you. You should be able to run them over or blow them up with your rocket launcher." Card RACE-RAIDERS-DOWN:
  a car strike at speed or a rocket to 0 health puts a race camp raider out for the rest of the race; no gore for people.
  To reverse: Kyle says so.
- **29 November 2026. Story talk looks like the wasteland.** Shown four drafts of dialogue boxes, Kyle: "I pick option A,
  the riveted tin plate for regular talking and I pick option C, the salvaged radio set for over the radio." Card
  STORY-TALK-LOOK; portraits are a later card. To reverse: Kyle says so.
- **29 November 2026. Night 1 is built, and the Preview starts at the story.** Told that Night 1 of Five Cold Nights was
  written but never built, and that a fresh Preview player must find the hidden gate before the story shows, Kyle: "Yes,
  both." Cards STORY-NIGHT-1 and PREVIEW-STORY-START. To reverse: Kyle says so.

- **30 November 2026. The rest of Five Cold Nights waits until Nights 1 and 2 are played.** Asked when to cut the cards
  for Day 3, Day 4 and Night 5 (all written in full in `docs/story/five-cold-nights.md`), Kyle: "After we play 1 and 2."
  Claude drives Nights 1 and 2 by hand first; Kyle and Gratian then play both from the Preview; their findings are
  cured; then the three chapters are carded. To reverse: Kyle says so.

- **1 December 2026. Kyle played Night 1: simple prose, plain labels, people who look and act like people.** Kyle, on
  the board's note: "little truncated sentences ... not sentences ... force too much interpretation back onto the
  reader. Simple prose avoids that." A note shows its facts as labelled fields ("Mission time: about 15 minutes",
  "Danger: Risky" with two skulls) and describes the task in prose. On the words: "getting to the point is really what
  you're missing here"; a line says the thing plainly ("Each lump you deliver keeps the town warm for another night.",
  "The embers lose heat the longer you take and the bumpier the road.", "If I take the fast road, I'll be seen. If I
  take the slow road, I can stay hidden."). "We need another huge upgrade ... a full scale, entire review of making the
  prose simple and direct." On the choices: questions and roads must be told apart in words, not only by shape;
  "Can the pot be fed?" means nothing to a player; what picking a road does, and what happens if he changes his mind,
  must be clear. Claude's decision on the last: the road chosen at the gate is his plan, and the game follows the road
  he actually drives. On the people: Cinder's figure has extra arms over her own, a head not joined to the neck, a
  garbled face, background showing between arm and body and hooves for feet; the Walkers hold flat plates and a shawl
  that is a solid plate; "I don't think you should be able to just drive through people." Still people must look human,
  even if moving people are not yet perfect. At Tin Town he did not know he had to get out and carry the pot. Cards
  NIGHT-1-PLAY-FIX, STORY-PEOPLE-BODY-FIX, and a full prose review of the story (Claude). To reverse: Kyle says so.
