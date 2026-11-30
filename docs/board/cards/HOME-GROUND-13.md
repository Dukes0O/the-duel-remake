# HOME-GROUND-13

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: story, choices, words), Home Ground's step 13, a thread that crosses Act 3: **The Iron Mule, part one**
(Pim's log, the night the Mule is stopped, the wrong wagon). Kyle's direction: the older line restarts (29 November,
`docs/board/decisions.md`), a story is real decisions with consequences, dialogue and danger, never a fixed route (18
November), storylines cross (21 November), no game years on Home Ground (`docs/HOME_GROUND.md` section 4). The source
is `docs/story/iron-mule.md`: its story, its lines (section 3) and its job data (section 4) stand, cut to his ground and
recast as choices here; the old town's chapter graph, Hollis and the game years are gone. The Iron Line's scenery is
merged (`iron-line`, MULE-SCENE) and its step kinds exist (`board`, `drivetrain`, MULE-RAILS). Part two (the bridge, the
coupling, the Yellow Line, driving her home) is HOME-GROUND-13B. Behind `home-ground` and `iron-line`; it changes the save,
so it keeps the lane tier and one independent review.

## Design, settled by Claude before code

**When it opens.** When his Filter House runs clean (step 11B), because that is when the question "who is bringing her
water?" matters to him. Auntie Solder, at the board: "Her kiosks are still full everywhere else. Water doesn't walk.
There's an old signalman out at the Rail Halt who says he hears a train at night with no lights. His name is Pim. Go
and see him." It runs beside The Deeds and later chapters; neither waits for the other.

**Pim and Tuesday.** Pim is the old signalman who lives at the Rail Halt (`LAND.at('iron-line', 8, 0)`), with his slow old
dog Tuesday. Both are new open-land people with their routines. Tuesday uses an existing dog figure if the game has one;
if it has none, Codex writes that in the questions file and Claude cards the dog's art (no stand-in ships).

**Pim's log** (real work, real clock): someone has to sit at the Halt at night and count. He can do one night himself
(stay at the Halt after dark until the Mule passes, F to log it), and one of his people can do the rest: two sittings at
the Halt in their routine. Pim: "She comes through when she pleases, which is the worst thing I can say about a train."
After the log, Pim knows her nights: "Three nights in five, full going out, empty coming back. Nobody pays to fill her."

**The choice: what to do about the train.** He answers by what he does; more than one way is open:
1. **Points Failure** (job 1 of the old page, on foot): mend the old points first (a real hour of his builders and 300 kg
   of steel rods, carried in the flatbed), then on a Mule night follow Tuesday to the three switches and throw them, so she
   runs onto the old siding and stops. Pim's lines from section 3. Mr Crisp then cuts the last wagon loose and takes the
   rest away (job 2 below).
2. **Tell Tin Town.** Odessa's people put a barricade on the bridge. The Mule smashes through it at night (he can watch or
   chase), Mr Crisp gets away with the whole train except the last wagon, which he drops as he flees, and from then on
   the line is watched: part two's jobs have one more guard. The people in the wagon are freed either way (never
   punished for the choice).
3. **Leave it.** Her water keeps flowing and her other kiosks stay full. Pim logs her every few sittings and says so ("Out
   full again. I've stopped expecting anyone to mind."), and either way above stays open.

**The Wrong Wagon** (job 2, rescue): the dropped wagon holds people who asked questions. Stop beside its door; Jax is one
(both of his versions from section 3, by whether Jax is already in the crew). Mr Pell, from Accounts, has wandered up the
line to find a desk; find him and drive both to the Halt. Then Mr Pell's own choice, with his line: "That train goes out
full most nights and nobody ever pays to fill it. I've written that down three times. That is water from nowhere."
- **A desk on his ground.** Pell lives with him (a new resident, drawn with his ledger) and reads her invoices for two
  sittings. After that, The Deeds changes: Pell tells him which side she will bid on next and that she always bids 20
  scrap over what she needs, so outbidding costs 101 instead of 121.
- **Send Pell to Auntie Solder.** He works in Tin Town; Auntie reads his books and finds the train's water comes from
  the Dry Dam: part two's last job is marked on his map from the start.
Jax joins the crew if he was not in it (CREW-STORY-JOIN); if he was, he rides with him for part two.

**Words.** Reuse section 3's lines; Hollis's lines go to Auntie Solder; nothing mentions years, the Story Wall or the
town's chapters. Every sentence whole and plain, each person in their own voice.

**Fair for a pre-teen:** nothing he has can be lost. Every job restarts its step with one press; there is no racing clock;
the Easy numbers of section 4 stand (a child-pace driver wins jobs 1 and 2 at least 8 times in 10).

**The save:** the next version adds `mule` (the log's nights, the points mended, the choice taken, the wagon freed, Pell's
place). Older versions load unchanged after the verified backup. Ledger marks: `iron/logged`, `iron/points`,
`iron/told-tin-town`, `iron/wagon-freed`, `iron/pell-desk` or `iron/pell-tin-town`.

**Sound cues** to name and register as aliases behind `home-ground`: `home.mule.pass` (a train with no lights going by),
`home.mule.points`, `home.mule.wagon`, `home.mule.barricade`, `home.pim.whistle`.

## Checks

- `tools/test-home-ground.mjs` by behaviour: opens on the clean Filter House; Pim's log by his night and his people's
  sittings; each of the three ways and their consequences (the siding, the barricade and the watched line, leaving it);
  the wagon freed on both stopping ways; Jax by both versions; Pell's desk changes The Deeds' price and next bid; Pell in
  Tin Town marks the dam; a save from the previous version loads unchanged.
- `tools/test-iron-mule-easy.mjs` for jobs 1 and 2 on Easy (8 in 10, every place's `y` on the ground), the lane tier, the
  rule 23 guards, the suites naming the ledger, the open land's people, the crew and the rail steps, `test-p4-audio` with
  the new cues, and `npm run build`. One independent review of the save and the branches. Claude drives every branch.

## Codex handoff

- Independent save and branch review completed. The helper cap, actual grower assignment, all-side Pell discount, Pim's spoken report and Pell's findings dialogue are fixed and confirmed.
- Changed assertion scope for Claude's rule 18 review: the generic invitation loop keeps all six original residents and their assertions; Pell has a separate physical recruitment test and cannot use a generic invitation. No existing rule or tolerance was loosened.
- The full Home Ground suite passes 6,757 checks. Both Easy jobs pass 10/10 on the merged Iron Line layout. Claude's switch-count fix passed both requested rechecks. The lane and named set now has 184 passes and three inherited failures: the preview flag, art-note filename and old-town platform clearance. Evidence and picks are in `docs/board/questions/HOME-GROUND-13.md`; this is not a green lane gate. Build, board and repository hygiene passed; results are in the change note.
- Claude's branch drives and written changed-assertion review remain due. No browser scenario or frame check was run.

## Claude answers

**29 November 2026, the inherited lane failure** (the questions file, commit `2aed29ad1`): your pick was right; the count
was stale from MULE-SCENE's `iron-line` switch, and Claude re-recorded it on integration in the commit before this
one. Merge `origin/integration/wasteland` and rerun only `test-feature-flags` and `test-course-kit`.
