# WALL-BELL-PEN

The short board entry controls current state, ownership, dependencies and locks.

**For Codex's cloud:** the laptop Director claims this card on the board before the kickoff. Build on
`codex/wall-bell-pen` from `origin/integration/wasteland` at the kickoff's starting commit or newer, never edit
`docs/board/board.yaml` on the branch, and open one pull request into `integration/wasteland`
(`docs/CODEX_PLAYBOOK.md` section 15). Round 1 only: a fix round is built in a laptop lane.

Codex's card (Sol: rules, words and saves). Slice 2, card 8 of "Under the wall" (`docs/story/under-the-wall.md`; the
cut is in `docs/board/cards/STORY-TUNNEL-RAID.md`). It follows WALL-ASKS, which adds the asks and every line of
section 15. This card builds what happens when the town is sure of him: the bell, the hunt, the ways out on foot,
the pen, Sump's talk and its four endings, and the people he can bring out. Behind `under-the-wall` (`dev`), with
`home-ground`. It adds to what is saved, so it keeps the lane tier and one independent review, which Claude arranges
at the merge.

## What it builds

The page's sections 13 ("The lamps on the bell post", "The bell", "Between his visits"), 14 ("People to bring
out"), 18 ("When the bell rings", "The ways out of a town that is hunting him") and 19 ("If he is caught") are the
specification. Sections 17 (havoc) and 18's run, chase and fight belong to slices 5 and 6: leave a named hook for
each and build none of it.

1. **The bell.** It rings when somebody who is sure of him reaches the bell post (a person at notice step 3 who
   walks there: he can stop that person on the way), and at a bang (the hook WALL-KEPT left for the fireworks; the
   machine's hook is slice 5's). The gate is chained, the lamps are turned up, and the guards hunt in pairs from
   where the shout came from, a building at a time. It rings for five minutes after anybody last saw him, then
   stops, and three lamps are lit. Name a cue for the bell (a brake drum struck with a wrench) and one for the
   chain going across the gate, and register them.
2. **The families shut their doors, and where a district is Sworn one opens.** Under that bed he waits out the bell
   and leaves when it stops; whatever he carried stays with the people who hid him and is given back on his next
   visit.
3. **The ways out on foot that need no tunnel:** the drain (he comes out under the south rim, half a kilometre from
   where the barn will be); the gate on one of theirs (a Rat's bike or buggy, his to keep, with the chain down or
   the gate guard out of the way, one crate at most); over the east wall on jumping beans from the Market, carrying
   nothing; under a bed; hands in the air. His own doors are slice 3's: leave the hook, and prove with the hook set
   by hand that a door he is seen to use becomes known.
4. **Caught by day in the Market with no tag:** nothing is rung. Chain walks him to the gate and says the page's
   line, word for word.
5. **Caught anywhere else: the pen** (`open.taken`, which the land already has). The scrap in his pocket is taken.
   His friends are put in with him, except Slack. Sump comes with a chair: his two opening lines (or the other one,
   if no door was found), the three questions with their answers, and the four things the player may say, each
   under its condition and with its result exactly as the page's table gives it: the ransom (a tenth of the scrap
   in his store and never more than thirty), the gate on the tunnel (only if a door was found and he asked the
   third question; behind slice 3's hook), saying nothing (Finch at the drain's grating, or Slack with help, and a
   creep past one lamp; caught again, the ransom is the only way), and buying the fireworks (only if the Market is
   Friendly and nothing counted has ever gone missing; six scrap a crate). The pumpkin line is said only if the
   saved fact it names is true: if nothing saved today can say so, keep the line behind a named hook and say so in
   the questions file.
6. **People to bring out.** The pen holds whoever the land's stories have put there: the Glasshouse's growers if
   that story ended with them taken or left, otherwise a tinker of the Bus Ring held for a debt of thirty scrap.
   He may pay the debt at the counting house by day, take the key from Chain's hut, lead them through the drain, or
   leave them. Leading them out through his own door is slice 3's hook. Spanner's list of what was taken, and from
   whom, is read in the pen through the hook WALL-ASKS left.
7. **Afterwards.** The lamps come down as section 13 says. A drawing of him goes up on the bell post after any
   night the bell rang, showing the dress he wore that night: in that dress everybody looks at him twice, and in
   another they do not. Save the dress; drawing the picture is Claude's (a named hook for the look).

## Saves

Add to the town record only what must outlast a visit: whether the bell has rung and on which night, the dress on
the drawing, a door that is known (behind its hook), what the people who hid him are keeping for him, who is in the
pen and who has been brought out, the debt paid, Sump's questions asked, the ending chosen, and the Rat's vehicle
he kept. Bump the town record's version with a migration from WALL-ASKS's version, never touching the enclosing
open record or anything already saved. An old save keeps its bytes until he visits, and is settled once on the
entry that migrates it (as WALL-KEPT-SAVES made the rule). WALL-ASKS wrote that rule for "a record older than the
current version", with no number in it: this bump inherits it, and its checks cover every older version from
`WALL_TOWN_SAVE_VERSION`, never from a list.

## Settled before code (Claude)

- No line of the page is changed, shortened or joined. A line whose condition cannot happen before a later slice
  stays in the content file behind its hook.
- Being caught never wipes or hides anything he owns beyond what the page names: the scrap in his pocket, and what
  he was carrying. The ransom is never more than thirty scrap. Nothing else is taken, at home or in the town.
- The player is a pre-teen. The pen is a room with a lamp and a talk, and every ending lets him go on playing the
  same evening.
- The renderer never writes state. A pure rule file imports no DOM, no Three.js and nothing from `src/app.js`.
- The talk key gives one menu. Where a named person has something to say and a thing to use is also in reach, the
  menu lists the person first (WALL-ASKS made it so in the kept buildings). The pen, the bell post and Chain's hut
  follow it, and every new talk is proved through the people part's own step, never through one rule alone.
- Path work stays inside `ROUTINE_ROUTE_RULE`'s budget: guards hunting in pairs walk with `followRoutine` and add
  no search of their own.

## Checks

Grow `tools/test-under-the-wall.mjs`, with the rules proved without driving: each thing that rings the bell and
the one thing that stops it (the sure person stopped on the way); the five minutes and the three lamps after; the
hunt's order from the shout outward; a Sworn district's door and what it keeps for him; each way out with what it
wins and what it costs; the Market by day with no tag; the pen with each of Sump's questions and each of the four
endings under its condition, the ransom at a tenth and at its limit of thirty; saying nothing, then caught again;
the tinker's debt paid, the key taken, the drain; the lamps coming down over visits and sittings; the drawing's
dress; every line of sections 18 and 19 present word for word; the save fixture from WALL-ASKS's version,
round-tripped, with an old save's bytes kept until entry. One scripted way through: seen in the Stores with a
crate at dusk, the bell, under a bed in the Rows, out when it stops, and three lamps in the morning.

Then every older suite that names the wall town, the open record, `open.taken`, the pen, the ledger or the home
raid rule (`git grep -l` in `tools/`; run each once and list every failure with its cause); the lane tier once;
`npm run build`. A test's assertions change only because this card changed what is true, and each is listed. The
cloud's Node 24 fails `tools/test-world-composition.mjs` and `tools/test-deep-look-zone.mjs` on any base: run those
two under `npx node@22`.

**For Claude to run:** the `look-wall-town-people` browser scenario, extended with the bell post at three lamps, the
chained gate and the pen with Sump in his chair; the independent save review; Claude's reading of every new line on
the screen; Claude's hand play of slices 1 and 2 together.

## Claude answers

**Before the kickoff (Claude).** Built in the cloud, round 1 only. Never pause for an answer: write a question to
`docs/board/questions/WALL-BELL-PEN.md`, push it and carry on with your pick. Stop only if a field that is already
saved would be removed, renamed or retyped; a value that play changes is not a change to the save.

**3 December 2026, at the review of round 1 (pull request 149 at `a5122d722`): not merged yet. One fix round, in a
laptop lane.** The independent save review ran the code. What it proved holds: the migration from 4 to 5 only adds
`bell`; every older record keeps its bytes until he enters; 62 bell states read back the same after a save and a
load; a catch takes the scrap in his basket and what he carried and nothing else; the ransom for stores of 0, 9, 10,
299, 300, 301 and 5000 scrap is 0, 0, 1, 29, 30, 30 and 30 and is charged once; the debt is 30 once; the fireworks
are 6 a crate, charged and delivered once; what a Sworn district keeps for him comes back once. The lines are the
page's. Four things are left.

1. **A Rat's vehicle can be taken again and again in one bell.** With the gate guard away and the bell ringing,
   choosing the bike at the gate, walking back in and choosing it again gave `trade.rides.bike` 4. The page gives
   him one of theirs, his to keep: once, ever. The offer in `stepTownBell` never reads `bell.vehicle`. A check that
   fails first: the same step four times, and a bike then a buggy.
2. **Two menus on one tap.** By day in the counting house with the tinker held, and at the drain with a crate while
   the bell rings, one step asks for `ratchet/kept` and `ratchet/escape` together, and the game shows the bell's
   menu and drops the kept one: the door, the window and every kept choice cannot be reached while the bell's menu
   has something to offer. This card settled it before code ("The talk key gives one menu"). One menu that lists
   the person first, then the bell's choices, then the kept ones. Prove it through the people part's own step.
3. **A save and a load in the pen put him outside it with nothing said and nothing paid.** The pen is held in the
   sitting only. Save that he is in the pen, which stage of Sump's talk he has reached, and whether he chose to say
   nothing and is on the creep, so that a load puts him back where he was with the same choices. Add the field to
   the version 5 record before it ever ships (no new version). If this cannot be made safe in this round (a load
   must never leave him unable to play on), say why in the questions file and leave the pen in the sitting.
4. **The new choices are labels and the rest of the game uses sentences.** Write each as a short sentence with a
   full stop, as the kept and trade menus do: "Read Spanner's list.", "Go out through the drain.", "Leave on a
   Rat's bike.", "Jump over the east wall.", "Put your hands in the air.", "Pay the tinker's debt of 30 scrap.",
   "Take the pen key.", "Lead them out.", "Lead them through the drain.", "Go out through your own door."

Accepted as built: the pumpkin line waits behind `wallTownPumpkinPassed` until the toll story saves that fact; his
"pocket" is the scrap in the town basket, and the land's own scrap is never touched; crates taken from him when he
is caught count as missing, so the fireworks are not offered afterwards, as the page says.
