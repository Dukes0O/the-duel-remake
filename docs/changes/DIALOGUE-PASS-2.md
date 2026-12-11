# DIALOGUE-PASS-2: the second whole-sentence pass

Status: ready to merge. Built by Claude (laptop session, the Lines line, model Fable) on 10 December 2026, on
`lane/DIALOGUE-PASS-2`, from `origin/integration/wasteland` at `919f74142`, with integration merged in again before the
checks. The Director asked for it after FIVE-COLD-NIGHTS-LINES merged in batch 47.

Kyle's standard of 19 November 2026: every line a player reads or hears is a full conversational sentence with a clear
job. In this pass no line was added or removed, no id changed, and no cost, number, name or choice changed its meaning.
A character's own turn of speech stays where it is a whole sentence (Captain Imre's "Nothing to report.", the clerk's
"Sorry.", Mrs Vane's "V.", Pim's "All aboard.").

Every switch these lines sit behind is `dev` (`story-choices`, `iron-line`, `home-ground`, `under-the-wall`), so the
checks are those of rule 23. None of the changed lines has a recorded voice.

## The pieces, one commit each

| Commit | Piece | Lines changed |
| --- | --- | --- |
| `95a2191f3` | The Iron Mule: `src/story/iron-lines.js`, the same text in `docs/story/iron-mule.md` section 3, and the two adapted copies in `src/world/open/content/home-mule-jobs.js` | 34 of 80, and 2 |
| `27de5a447` | Under the Wall: `wall-town-asks.js`, `wall-town-trade.js`, `wall-town-bell.js`, and `docs/story/under-the-wall.md` | 8 |
| `92bd40783` | Home Ground's smaller files: `home-collection.js`, `home-deeds.js`, `home-filter.js`, `home-mule.js`, `home-vane.js` | 17 |
| `567055494` | The gas run's passenger line: `src/story/scenes/routine-offer.js` | 1 |
| `89f739336` | Night 2's road and town captions: `src/world/jobs/bellows-rule.js`, `src/world/jobs/brand-rule.js` | 8 |

`37738f4a9` merges integration in. The Director's card of the same name arrived in that merge; the card file is the
Director's text with one paragraph added for what the survey found.

## Every changed line, for the look judge

### The Iron Mule (`src/story/iron-lines.js`)

- "The first switch is by the water crane, and it has a long red handle. Walk up and lean on it."
- "The second one is behind the coal heap. There is no coal, but it is still called the coal heap."
- "The last one is by the old signal. Tuesday is sitting on it, so ask nicely."
- "Here she comes, with no lights, no timetable and no shame."
- "So sorry, everyone, we have had a points failure. We'll be off now, without that last wagon. There are people in it who asked questions, and it's nothing personal."
- "Driver? It's about time. I said I'd go and have a look at that train. I've had a very long look."
- "My name's Jax Harrow. I went to have a look at this train. I've had a very long look. If you've got food, I like you."
- "There was another one in here, a little fellow with a ledger. He wandered off up the line to find a desk."
- "I'm Pell, from Accounts. I asked why the water bills don't add up. I was told it wasn't my department. Then I was told this wagon was my department."
- "She slows down for the old bridge, on the far side of the lake bed. Get me right beside her before that. I want a long look at how she's put together, and I've got feelings about this."
- "This is Deck Town's afternoon watch. A train is going by at speed, with a car behind it. Nothing to report."
- "I got my look. She has a big old screw coupling, with steel as thick as my wrist. And past the bridge she crawls, because she's two hundred tonnes going up the bank. Tell Nell."
- "Back up you go. Nobody saw that. Well, I saw it, but nobody else did."
- "The cab has stopped dead. The wagons are rolling away with Crisp on them. He's waving, and I think he's apologising."
- "I'm not leaving a boiler half mended, so that's me staying put. I'd guess there will be three lots of them. I can mend anything if nobody's shooting at me."
- "It's nothing personal, but we do have a train to collect. So sorry about the platform."
- "They got to my boiler! Fight that lot again from the start, and keep them away from me this time."
- "This is Deck Town's afternoon watch. A stolen train is turning in our loop, and we rang the bell once, to be polite. Nothing to report."
- "She is a hundred tonnes at seventy kilometres an hour, and nobody has told that gate. Give her full throttle. I have written this in the timetable and I do not want to cross it out."
- "It's salt. Go on, taste it."
- "Say that again. Did you say salt?"
- "It is two fifteen, and she is on time. All these years I've kept a timetable for trains that do not exist. Tuesday, sit up. We have a railway."
- "I'm back in the crew, if it's all the same to you. I've got a grudge now, and it's a good one."
- "Today's working is from the Halt to Tin Town, a kilometre and a half of single line. Here is the token. Mind your speed past Deck Town. They will not report it, but I will."
- "There's a train in my town! Put it down gently, I've only just got this place how I like it."
- "She ran on nineteen nights of thirty, and never at the same hour. She pulls two tank wagons, full going out and empty coming back, because the rail sits lower under her on the way out. That is forty thousand litres each, and a litre weighs a kilo."
- "So we use the points, the rails that move. The old siding points have not moved in decades. They need new rods, a lot of grease, 300 kilos of steel, two people and two weeks. It is dull work, and it stops a train without hurting anyone."
- "Give me a desk at the Town Hall and every invoice of hers you can find, and give me three months. I will not be hurried, because I have been in a wagon."
- "She carries eighty thousand litres a run, and she sells it at her bottle price. That train earns more than your whole town does. And on every run, it slows to a crawl at the same place, past the old bridge."
- "The bridge lookout reports that the Mule is running eastbound, full, with no lights. I have stopped being surprised."
- "A coupling that thick needs a proper charge, and that takes two months at Tin Town's forge. Don't ask me how it works. Ask me how it goes bang."
- "One truck can bring her in. She weighs seventy tonnes, but a steel wheel on a steel rail hardly rubs at all, and it is downhill to me. That is the whole point of a railway."
- "Her boiler's split and her tubes are solid with scale. It needs six people, two tonnes of plate and about three months. I won't rush it. A boiler mended quickly kills people."
- "A cab with no wagons is only a very loud shed. We'll put two old fuel tanks on two flat wagons from the Boneyard, forty thousand litres each. That takes six tonnes of steel and about four months, so stop asking."

### Home Ground's copies of two Iron Mule lines (`home-mule-jobs.js`)

- "Her boiler's split and her tubes are solid with scale. It needs two people, two tonnes of plate and two real days. I won't rush it. A boiler mended quickly kills people."
- "It is two fifteen, and she is on time. I have kept a timetable for trains that do not exist. Tuesday, sit up. We have a railway."

### Under the Wall

- Jinx, in `wall-town-asks.js` and `wall-town-trade.js`: "I won't say." is now "I won't tell anyone."
- The drain prompt: "Go down the drain by the pen, and keep out of sight."
- The player's answers to Sump: "Send word to Tin Town, and my people will pay you." and "I'll buy the fireworks from you at a fair price."
- Spanner's list: "The Show Night box and the Whistler were taken from the Bowl.", "Marigold's cart, its glass and the marked
  crate were taken from the Glasshouse.", "The marked road crate was taken on the Mall Road.", "The tin panels and the
  eggs were taken from your fence."

### Home Ground's smaller files

- `home-collection.js`: "This is a notice of collection for tomorrow at noon. Do please have it ready. V."; "I'm terribly
  sorry, but it is all in the form. Sorry."; "I am told that it is a very reasonable figure."; "It is dated next Tuesday,
  so they have come early. Take it back. They can practise waiting."; "That was a clerical error, and it won't happen
  twice. V."
- `home-deeds.js`: "It's yours. Interest is the only thing I've ever really loved, and you've paid cash, which is
  disappointing."; "That's a good deed, with three stones right where the paper says. Sign here."; "That is clean water
  from a man with a fence, and Deck Town will remember it. Nothing to report."
- `home-filter.js`: "Then add a pinch of chlorine, so that it stays clean in the pipes." (inside the three-steps line);
  "This is Deck Town's afternoon watch. There is a vehicle on the beach, and I'm told you want the sand. There are shells
  in it. Do mind those, because they're ours."; "A pinch keeps the pipes clean, but too much tastes like a swimming
  bath."; "This is a true story. In 1829 a man in London…"
- `home-mule.js`: "She runs three nights in five, full going out and empty coming back. Nobody pays to fill her."; "She
  has gone out full again. I've stopped expecting anyone to mind."; "You can mend the points and throw the three
  switches on a Mule night, or you can tell Odessa in Tin Town, or you can leave the line alone. Sit a while and watch
  her pass before you make up your mind."
- `home-vane.js`: "I'm just measuring, sorry. It's a lovely fence. Sorry."; "There's nothing left in the pan, no mud and
  no salt. It tastes of nothing, and water always tastes of something."

### The gas run's passenger line (`routine-offer.js`)

- "{the learner} is watching, and has learned most of the road by now." The old line said "They have most of it" of one
  learner.

### Night 2's captions

- Cinder, on the bellows chase: "They will patch. Keep the flamethrower, because you've earned it."; "They're scorched,
  but Auntie can sew them. Keep the flamethrower, because you've earned it."; "Don't use the flamethrower! The bellows
  are leather, and leather burns."; "He has reached the furnace, and they have had their hands on the bellows. He is
  slowing down, so chase him again from the Boneyard's edge."
- Auntie Solder, in the lamp job: "The fire is in the hearth. Now light the lamps. There are three of them, and they have
  been dark for a year."; "That's three lamps lit. Now we can see how bad it is."
- The knock-down notice: "Down you go, back to the hearth." and "Down you go, back to the lamp." These stay short on
  purpose: the game holds the player for as long as the notice shows, and a longer notice made that hold longer.
  `test-brand-rules` caught the longer wording, and no check was changed for it.

## Changed assertions (rule 18)

Each one is the same check with the line's new words. No check was loosened or removed. The Director reviewed and
accepted all eight on 10 December 2026.

- `tools/test-home-ground.mjs`, at `95a2191f3`. (1) Jax's check: `startsWith("Name's Jax")` becomes
  `startsWith("My name's Jax")`. (2) Pim's check: `startsWith('Two fifteen.')` becomes
  `startsWith('It is two fifteen')`. Both accepted by the Director on 10 December 2026: they find the same lines and
  test the same thing, following the rewritten text.
- `tools/test-under-the-wall.mjs`: the drain prompt is compared with its new sentence.
- `tools/test-bellows-rules.mjs`: Cinder's warning and the two closing lines on the result screen are compared with
  their new sentences.
- `tools/test-world-job-mode.mjs`: the `brand.awake` caption is the new sentence, and the count of that caption looks
  for "three lamps lit." (was "Three lamps.").

`tools/test-iron-lines.mjs` is unchanged. It compares all 80 Iron Mule lines with the table in `docs/story/iron-mule.md`,
which holds the same new text.

## Checks

On `37738f4a9` (integration merged in), in one run: the four guards (`core`, `test-replays`, `test-combat-replays`,
`test-world-composition`) and every suite that names a changed file: the `test-iron-*` suites, `test-home-ground`,
`test-home-vane-walking`, `test-boneyard-walking`, `test-p4-audio`, `test-under-the-wall`, `test-wall-room-dress`,
`test-mission-board`, `test-open-roam`, `test-open-routines`, `test-open-apprentice-run`, `test-open-runaway`,
`test-story-people`, `test-story-talk`, `test-career-backup`, `test-browser-scenarios`, `test-bellows-rules`, the
`test-brand-*` suites, `test-world-job-mode`, the `test-night-2*` suites, `test-forge-hold-camera`, `test-night-1`,
`test-scablands-scene`, `test-walk-solids`, `test-audio`, `test-crew-motion`. Then `npm run build`.

Result: 40 suites passed, 0 failed, 0 not run, in 535 seconds, and the build passed. The change note was committed
after the run and changes no file the checks read.

No browser scene was played for any of these lines.

## Read and left as written

- The storylines written after the first review (Burned Camp, Dog Came Back, Night Mail, Salt Mile, The Beacon, The
  Hangar, Whose Tools) already meet the standard. The few short sentences in them are answers inside a longer line
  ("No. Tin Town doesn't pay tolls to anybody.").
- Home Ground's main file, `home-timber.js`, `home-mule-two-rule.js`, `talk-forge.js`, `talk-sites.js`, `needs.js` and
  `routines.js` already meet it.
- `wall-town-people.js` and the rest of Under the Wall already meet it.

## Not reached, for the next card

These hold clipped lines and were outside this card, or a building card holds their files.

- Held by building cards: the road storylines (Long Haul, Rolling Roadblock, Ash Wagon), Show Night and the Bowl, the
  arcade cabinets, the radio's trade talk, the Far Side (`far-lines.js`, the largest set, about 79 clipped lines of 181).
- Waiting for Kyle and Gratian: the helicopter's radio lines.
- Released, so a change needs the release checks: the race courses' pace notes (`src/circuits/*.js`, for example "Flat
  out. A touch left, stay off the wall."), the Water Road's notes, the Everburn's lines and its chase calls in
  `src/story/story-lines.js`, and Rook's "Salt riders" call in `src/arena/modes/world-job.js`.
- Shared screen text in `src/world/world-hud.js` ("Too far. Step closer to strike.", "Delivered. The forge takes the
  fire.", "Nothing yet. Drive, and look."). DAY-4-SCREENS and FAR-REGION are changing that file now, so these waited.
- The mission board's time labels in `src/story/mission-board.js` ("Several sittings. Some repairs take two days.").
  They are labels in a list, and the other labels are written the same way, so they want one decision for the list.
- Machine and lesson readouts (`src/machines/dig-sandbox.js`, `dig-game.js`, `src/lessons/`). These are instrument
  readings and lesson text, which follow the lessons' own wording standard, not this one.
