# FIVE-COLD-NIGHTS-LINES: Night 5, with the earlier hand-overs below

Night 5 is the last night of this card. Night 1 was handed over at `d506a8400`, Day 3 at `15778f503`, Day 4 at
`b98c13301` and the Director's two answers at `12fb75faf`; their parts of this note are unchanged below, in case this
merge carries them too. If an earlier merge has already taken them, only the Night 5 part is new.

## Night 5

**What changed.** Twenty-five lines: the twenty-one that the review lists for Night 5 with the old words beside the new
(`docs/story/five-cold-nights-lines-review.md`, "Night 5: The Long Cold"), and the four helper lines of the last night,
which the review lists under Day 4's raid and which play only on Night 5. No rule, cost or choice changed. Story
switches are `dev`.

**The new player lines, for the look judge** (where the line shows, then the words on screen):

1. Under the ember count, this night only: "Tonight the Long Cold burns two embers."
2. Chapter note at the hearth: "Go to the hearth. Tonight the Long Cold burns two embers."
3. Goal on screen: "Go to the gate and see who rang the bell."
4. Choice, Bo at the gate: "Here is an ember for the school, Bo."
5. Choice, Bo at the gate: "I'm sorry, Bo, but I can't spare an ember tonight."
6. Choice, at the hearth: "Call in the favour you are owed."
7. Choice, the parley: "Listen to what Old Smoke has to say."
8. Old Smoke, the rule of Day 4 remembered: "Your rule is fire for Tin Town. That's my rule too, only your furnace is smaller."
9. Old Smoke: "Your rule is fire for work, so you sell your fire. I understand selling."
10. Old Smoke: "Your rule is fire for anyone. I didn't think anybody really did that. I thought it was only something people said."
11. Choice, where to stand: "I'll take the car and stop the furnace on the East Road."
12. Choice, where to stand: "I'll stay on foot and hold the lamps in Tin Town."
13. Choice, the bill: "Hand over every ember in the store."
14. Choice, the bill: "Refuse to pay, and fight."
15. Choice, his fire: "Take his fire home, and bank it in Tin Town's kiln."
16. Choice, his fire: "Leave his fire burning, and leave it his."
17. Choice, his fire: "Put his fire out."
18. Cinder, the kept ember: "I kept one ember back, as I always do, so we still have one to carry."
19. Captain Imre, radio: "This is the Deck Folk, reporting. The watch can see his furnace on the East Road, and it will be a minute before you can see it yourself."
20. Cinder, radio: "Our friends have come through the tunnel, and they are behind the furnace now."
21. Rell, radio: "Call in that favour whenever you need us, and we'll come in through the west side."
22. Clinker's boy, the last night: "You asked me questions at the gate, and nobody at home ever asks me anything. So I fetched a brand and lit the pump lamp again."
23. Dace, the last night: "I've got a brand, so I'll light this lamp again."
24. Rell, the last night: "We came in through the west side, behind the raiders. That pays what we owe you."
25. Auntie Solder, the last night: "That raider has just met six people with pans and poles. Look at him go!"

**Changed assertions (rule 18).** `tools/test-night-5.mjs` finds Old Smoke's three rule memories by their first words; each
now names the new first words of the same line, and the check is the same (the line is there with the mark and absent
without it). `tools/scenarios/story-night-5.mjs` reads the count line and picks seven choices by their words; each now
names the new words. Nothing is loosened.

**Design pages.** `docs/story/five-cold-nights.md` quotes the new count line, Old Smoke's three memories and the three
ends of his fire.

**Left as it is.** `tools/test-hand-drive.mjs` uses "Hear Old Smoke out." as sample text for its screen reader. It checks
the reader, not the game's words, so it is unchanged.

**Checks.** On `834722881` (the lane with `integration/wasteland` at `678109077` merged in), the off-switch set of rule 23:
`core`, `test-replays`, `test-combat-replays`, `test-world-composition`, the six `test-night-5` suites, `test-town-raid`,
`test-town-raid-walking`, `test-day-4`, `test-day-3-screens`, `test-job-solids`, `test-hand-drive`, `test-hand-drive-walk`,
`test-river-crossings-walking`, `test-story-talk`, `test-story-talk-input`, `test-story-chapters` and
`test-story-replay-pick`: 22 passed, 0 failed. `npm run build` passed. The first run failed `test-night-5`: it found Old
Smoke's three rule memories by their old first words. `test-field-battle` was not run: it is a night suite and it compares
none of the changed lines. No browser scenario was run, so `tools/scenarios/story-night-5.mjs` is changed but not played:
the look judge reads the lines on screen.

**Removed.** Nothing: words were replaced in place.

## The Director's two answers (Night 1 and Day 3)

**What changed.** Five lines, on the Director's answers to the review's open questions (recorded in
`docs/story/five-cold-nights-lines-review.md`, "Three questions, and the Director's answers"). No rule, cost or choice
changed.

1. Cinder's first line on Night 1 now says what the Everburn is: "This pot holds the last fire that was lit at the
   Everburn well, so please don't drop it."
2. Day 3's ground beside the road home is no longer "the plate", which is Odessa's word for steel on Day 4. The
   Director suggested "the hardpan" and left the word to the ground's look. The game's own record of the land says the
   crossing is about two fifths black broken rock and a quarter cracked earth, and the rest runs along the road's
   edge, so the lines say "the open ground", as the design page already did:
   - Moss, radio: "She has 83 units in her. The open ground beside the road has six bad bumps on it, and every bump
     shakes a unit out of her."
   - Moss, radio: "Over the open ground, she'll come home with 77 units, which is 3 embers instead of 4." And when no
     ember is lost: "Over the open ground, she'll come home with 80 units, and that's still 4 embers."
   - Choice: "Take her over the open ground."
   - Goal on screen: "Lead Bess over the open ground to Tin Town's gate."

**Changed assertions (rule 18).** `tools/test-day-3.mjs` compares Moss's two radio lines, the choice and the goal word for
word, in twelve places. Each now compares the new words in full.

**Design pages.** `docs/story/five-cold-nights.md` and `docs/story/day-3-pace.md` quote the new lines.

**Left as it is.** The names inside the code (`road-plate`, `take-plate`, `day-3-plate.first`) are kept: a player never
sees them, and a saved game may hold them. The land's own name for black rock, "Scab plates", which the map shows, and
Odessa's line in the Long Dry about "the plates" belong to the land and to another story.

**Checks.** On `a5f1ea2aa` (the lane with `integration/wasteland` at `19a5fce6e` merged in): `core`, `test-replays`,
`test-combat-replays`, `test-world-composition`, `test-night-1`, `test-night-walking`, the four `test-day-3` suites,
`test-gas-load-rules`, `test-story-talk`, `test-story-talk-input` and `test-story-chapters`: 14 passed, 0 failed.
`npm run build` passed. `test-night-1-easy` (30 minutes) was not run again for the one changed Night 1 line: the
Integrator's booked Night 1 merge run includes it. No browser scenario was run.

## Day 4

**What changed.** Twenty of Day 4's lines, as the review lists them with the old words beside the new
(`docs/story/five-cold-nights-lines-review.md`, "Day 4: Word gets round, and the raid that night"). No rule, cost or choice changed. Story switches
are `dev`. The review's four helper lines of the last night (Clinker's boy, Dace, Rell and the families at the fence) are
not in this hand-over: they play only on Night 5, so they go in with Night 5.

**The new player lines, for the look judge** (where the line shows, then the words on screen):

1. Chapter note, what to do: "Listen to the people queuing at Tin Town's gate, and decide who shares the fire."
2. Chapter note, what it is worth: "The rule you give Auntie Solder decides who gets fire from now on."
3. Choice at Dot's turn: "I'll give you two embers a week for the pies."
4. Choice at Dot's turn: "I can't spare any embers this week, Dot."
5. Choice at Miss Quill's turn: "Take two embers, one for tonight and one for the Long Cold."
6. Choice at Odessa's turn: "Take two embers for the forge, and plate Bess's tank."
7. Choice at Odessa's turn: "Bess will have to stay as she is."
8. Cinder, the outing: "There is only time for one outing today, so choose the one that matters most."
9. Auntie Solder, a friend's errand: "A friend who owes you a favour could take the pot to the ships while you're busy."
10. Cinder, the tower: "Where do you want the tower to stand?"
11. Auntie Solder, the tower: "Who is going to keep watch from it?"
12. Auntie Solder, rule 1: "Fire for work is a rule I can shout, and it even sounds fair, which worries me. Things that sound fair usually have a catch."
13. Auntie Solder, rule 2: "So it's fire for anyone. Then you'd better be very good at fetching gas."
14. Auntie Solder, rule 3: "Fire for Tin Town is what I would have said myself, and I don't like that it is."
15. Dot, the morning pie: "Here's today's pie, hot, at your gate, just as I promised. Who is going to have it?"
16. Road caption: "Auntie Solder: There are Ash riders on the ridge, so keep moving."
17. Road caption: "Auntie Solder: There are more Ash riders on the salt road, so keep moving."
18. Cinder, the raid, when the scout counted the lamps: "They went straight for our weakest lamp, so somebody must have counted our lamps. Nobody kept a proper watch on our fence the night the Walkers came, did they?"
19. Auntie Solder, the raid's end with no lamp lit: "Every lamp was dark at dawn, and two families decided that our fire won't hold. They walked out by the East Road."
20. Auntie Solder, the raid's end with the tower lost: "Nobody was keeping watch in the tower, so the Ash Men burned it down."

**Changed assertions (rule 18).** `tools/test-day-4.mjs` and `tools/scenarios/story-day-4.mjs` pick a choice by its words,
so each now names the new words of the same two choices (Dot's refusal and Odessa's refusal). `tools/test-day-4.mjs` also
waited a fixed 22 seconds for the raid to end; it now waits 26. Line 19 is longer than the line it replaces, the game
keeps a caption up for longer when the line is longer, and the raid ends only after its last caption. No comparison
changed.

**Design pages.** `docs/story/five-cold-nights.md` quotes the new words for Dot's and the school's choices, the three rule
replies and Cinder's raid line.

**Checks.** On `030ba0f42` (the lane with `integration/wasteland` at `19a5fce6e` merged in), the off-switch set of rule 23:
`core`, `test-replays`, `test-combat-replays`, `test-world-composition`, `test-day-4`, `test-town-raid`,
`test-town-raid-walking`, the six `test-night-5` suites (the raid's rule and the chapter notes are shared with Night 5),
`test-day-3-screens`, `test-job-solids`, `test-story-talk`, `test-story-talk-input`, `test-story-chapters` and
`test-story-replay-pick`: 19 passed, 0 failed. `npm run build` passed. The first run failed four parts of `test-day-4`:
the raid had not ended inside the suite's 22 seconds, for the reason given above. No browser scenario was run: the look
judge reads the lines on screen.

**Removed.** Nothing: words were replaced in place.

## Day 3

**What changed.** Thirteen of Day 3's lines, as the review lists them with the old words beside the new
(`docs/story/five-cold-nights-lines-review.md`, "Day 3"). No rule, cost or choice changed. Story switches are `dev`.

**The new player lines, for the look judge** (where the line shows, then the words on screen):

1. Map, the Girder Bridge: "This is the short road, but it crosses the Ash Men's ground, and they will want a toll or a fight."
2. Map, the long road by the ships: "This is the long road. There will be riders on it, and somebody lives on the ships beside it."
3. Map, the South Ford by night: "The Walkers lead Bess across after dark. There are no riders at the ford, but Bess will leak gas the whole way over the rough ground."
4. Map, under the mesa: "Bess makes no gas run today. You start cutting a tunnel instead, and when it is finished it is a road under the Ash Men for good."
5. Toll choice: "Pay the toll. Cinder hands down the pot with one ember in it."
6. Toll choice: "Refuse the toll, and fight to get Bess across the bridge."
7. Toll choice: "Turn back, and take the long road by the ships."
8. Moss, riders sighted (one line for each side): "Moss: Riders are coming in from the north!" The same words with east, south and west.
9. Moss, flamer fired beside the leaking tank: "Moss: Don't use the flamer near the tank while she's leaking! You just burned off some of our gas."
10. Moss, car put back on the road: "Moss: You're back on the road, just behind Bess."
11. Tunnel radio choice: "Hold on. I'm coming to the tunnel now."
12. Tunnel radio choice: "Stay where you are. I'll send the Walkers to you by the footpaths."
13. Tunnel radio choice: "Start the machine again, and cut your way out through the far side."

**Changed assertions (rule 18).** `tools/test-day-3.mjs` pinned the ford's map words and `tools/test-gas-load-rules.mjs`
pinned Moss's rider call and flamer call word for word. They now pin the new words, compared the same way as before.
`tools/test-day-3.mjs`, `tools/scenarios/story-day-3.mjs` and `tools/scenarios/look-girder-men.mjs` pick a choice by its
words, so each now names the new words of the same choice. Nothing is loosened.

**Design pages.** `docs/story/five-cold-nights.md` (the map table, the bridge choices and the tunnel radio rows) and
`docs/story/day-3-pace.md` (the ford's words) quote the new lines.

**Checks.** On `12f8cd62b` (the lane with `integration/wasteland` at `c34272553` merged in), the off-switch set of rule 23:
`core`, `test-replays`, `test-combat-replays`, `test-world-composition`, `test-day-3`, `test-day-3-mesa`, `test-day-3-looks`,
`test-day-3-screens`, `test-gas-load-rules`, `test-barricades-walking`, `test-job-solids`, `test-scablands-size`,
`test-story-talk`, `test-story-talk-input` and `test-story-chapters`: 15 passed, 0 failed. `npm run build` passed. The first run
failed `test-day-3`: five places in that suite still picked the toll choices by the old words ("Pay." and "Refuse, and
fight"). They now name the new words of the same choices. `test-run-gas-medium`, `test-old-smoke` and `test-field-battle`
were not run: they are night suites and none of them compares a changed line. No browser scenario was run: the look judge
reads the lines on screen.

**Removed.** Nothing: words were replaced in place.

## Night 1

**What changed.** Nineteen of Night 1's lines, as the review lists them with the old words beside the new
(`docs/story/five-cold-nights-lines-review.md`, "Night 1"). No rule, cost or choice changed. Story switches are `dev`.

**The new player lines, for the look judge** (speaker, then the words on screen):

1. Cinder, yard gate: "There are six lumps of fire in the pot, and Tin Town's hearth has been cold for eleven days. Every lump that is still red when you reach the town keeps its people warm for one more night."
2. Cinder, yard gate: "The lumps lose heat with every minute you take and with every bump in the road. Tin Town is about eight kilometres away by the East Road, so drive gently, but keep moving."
3. Cinder, East Road answer: "Clinker works for Old Smoke, and he guards the Girder Bridge. He throws ash at anything that glows, and if he sees your fire, two of his riders will follow you towards Tin Town."
4. Cinder, Boneyard answer: "The long road passes Dot's diner and then a field of wrecks, where scavengers drag scrap across the road to stop cars. Drive through the gap they leave and keep moving, so that they can't reach the pot."
5. Cinder, dust answer: "Stop at a brazier and feed the pot a scoop of kiln dust, which keeps the fire hot for longer. There is one at the Halfway Camp on the East Road and another at the Wash camp. You can stop again for more, but dust can't relight a lump that has gone grey."
6. Cinder, Old Smoke answer: "Old Smoke leads the Ash Men, and he thinks every fire belongs to him. He would rather let a whole town go cold than let a fire burn that he doesn't own."
7. Thought, yard gate: "Every road has its own danger: Clinker on the bridge, soft sand and a scout in the Wash, and scavengers among the wrecks on the long road."
8. Thought, the Wash choice: "If I keep to the stones and drive steadily, the scout won't see any dust from my car."
9. Clinker, car wrecked: "Your car is wrecked, and the fire is mine now. I'm leaving you one lump, so that you can carry it home and tell them who took the rest." Then: "You'll have to walk from here. Your people can tow your car home at dawn."
10. Dot's greyed-out gift: "The fire in the pot has gone out."
11. Auntie Solder, the count: "That's five lumps still red, so we have five embers. The hearth burns one every night, so by morning we'll have four left." With the kept-back lump: "That's the only lump in the pot, so we have one ember, and the hearth will burn it tonight."
12. Auntie Solder, lamp lost with one ember: "The Ash Men put the gate lamp out. I can't light it again tonight, because our last ember has to stay here in the hearth."
13. Auntie Solder, carried in: "Lie still. Our people carried you in from the gate. The lamp is still burning, because you knocked down the man who came to smother it before you fell." Or: "Lie still. Our people carried you in from the gate. Nobody was left to guard the lamp, so the Ash Men put it out, and we'll light it again tomorrow."
14. Road captions: "Falling ash put out a lump in the pot." "A lump went grey while the car was stuck in the soft sand." "You are back on the bridge, and the pot is safe." "You are back on the road, and the pot is safe."

**Changed assertions (rule 18).** `tools/test-night-1.mjs` and `tools/scenarios/look-night-1-lamp.mjs` pinned three of Auntie
Solder's closing lines word for word. They now pin the new words. Nothing is loosened: the same lines are compared in full.

**Checks.** On `b58348f69` (the lane with `integration/wasteland` at `b787105db` merged in), the off-switch set of rule 23:
`core`, `test-replays`, `test-combat-replays`, `test-world-composition`, `test-night-1`, `test-night-1-easy`, `test-night-walking`,
`test-day-3-screens` and the twelve `test-story-*` suites: 20 passed, 0 failed. `npm run build` passed. The first run caught the
dust answer at 271 characters against the talk rule's 260; it was shortened to 252. No browser scenario was run: the look judge
reads the lines on screen. `test-night-1-easy` takes 30 minutes alone, so a later night of this card does not run it again.

**Removed.** Nothing: words were replaced in place.
