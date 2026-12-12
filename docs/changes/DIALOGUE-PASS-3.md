# DIALOGUE-PASS-3: the third whole-sentence pass, first round

Status: ready to merge, as the first round of the card. The card stays open for the sets whose files are not yet on
integration (below). Built by Claude (laptop session, the Lines line) on 11 December 2026, on `lane/DIALOGUE-PASS-3`,
from `origin/integration/wasteland` at `d05fb6302` (batch 63, which merged OPEN-T-ROAD-SECOND-DRIVE).

Kyle's standard of 19 November 2026: every line a player reads or hears is a full conversational sentence with a clear
job. No line was added or removed, no id changed, and nothing about a cost, a choice or where it leads changed. Every
story switch concerned is `dev` or already released as part of Home Ground, so the checks are those of rule 23.

## The road storylines were already at the standard

Long Haul (with Tally, Sump's rider and the radio calls), the Rolling Roadblock and the Ash Wagon were read line by
line: the spoken lines, the player's choices and thoughts, the marks and notes the player sees, and the places files that
carry their map text (`long-haul-places.js`, `rolling-roadblock-places.js`, `ash-wagon-places.js`). They read as whole
sentences already, because the road mends of `OPEN-T-ROAD` (`1c337fc9d`) and OPEN-T-ROAD-SECOND-DRIVE went through them.
The short strings the scan flags in these files are storyline titles, design notes and hidden notes, which no player reads.
One line used a figurative "quiet" for a road, which Kyle's writing rules rule out, so it was mended.

## Every changed line, for the look judge

- Rell, `src/story/threads/content/ash-wagon.js` and `docs/story/threads/ash-wagon.md`:
  old "Then you can start from the unloading yard and find the wagon's quiet road back. Keep your lamps below the ridge."
  new "Then you can start from the unloading yard and find the road the wagon takes back, where nobody watches. Keep your lamps below the ridge."
- Moss's note on the mission board's first row, `src/story/mission-board.js`:
  old "No race today. Have a look around, and bring yourself home in one piece."
  new "There is no race today, so have a look around and bring yourself home in one piece."
- The mission board's time label for the Iron Mule row, `src/story/mission-board.js`:
  old "Several sittings. Some repairs take two days."
  new "Several sittings, and some repairs take two days."

## "You have already asked this.": every repeatable question speaks for itself (Director's request after Elio's hand play)

Elio read the Night 5 woodpile choice as "Which side do they come from?You have already asked this." The two were
separate in the text: the question is the button's words, and the reason a question cannot be asked twice is a second
small line (`talk-view.js`) added after it. On screen it sits on its own line, but a page read as text ran the two
together with no break. The reason itself was one generic sentence for every question in every scene. The Director then
asked for every repeatable question to carry its own sentence, in the speaker's voice, so that the generic one could go.

- `src/story/talk-view.js`: a space now sits between the question and its reason, so the page reads as two sentences.
- `src/story/talk.js`: every question now needs an `asked` sentence (1 to 260 characters), which is what its speaker says
  when the question is asked again, and it is shown where the generic "You have already asked this." used to be. The
  generic sentence is gone from the code. A question without `asked` is refused when its scene is built, naming the question.
- `src/world/open/check-tables.js`: the storyline checker lists `asked` among a question's keys and refuses a question
  without one, so a storyline cannot ship a question that has nothing to say when asked again.
- About 190 questions now carry an `asked` sentence, each in its speaker's voice and each repeating the answer already
  given, so nothing new is said and no cost, choice or branch changes:
  - Scenes: day 3 (4), day 4 (7, including Cinder's "Which side do they come from?" and Auntie Solder's "Who would keep
    it?" at the woodpile), Night 1 (7), Night 2 (4), Night 5 (4, the boy's own sentence changing with who told him),
    the routine offer (3).
  - Storylines: Burned Camp (including the rescue helpers' questions in `burned-camp-home.js`), Dace Goes Looking, the
    Dry Pump, Lights on the Whites, Mall Road Toll, Market Day (the seven guest questions, one sentence for every role),
    Radio Hill Voice, the Runaway, Somebody Else's Flag and the Stranded Hauler.
- The Director then asked for varied wording: no speaker opens two repeats the same way within a scene, and each opening
  sounds like that person (Moss short and dry, Cinder wary, Auntie Solder sharp, Imre formal, Penny dry, and so on). All
  176 sentences were reworded once for this; each still restates the answer already given.
- The places where a storyline's questions are rebuilt for the talk screen now carry `asked` through
  (`parts/threads.js` three places, `parts/dry-pump.js`, `dace-goes-looking-rule.js`, `mall-road-toll-places.js`,
  `market-day-rule.js`, and `scenes/burned-camp.js`).
- `tools/test-day-4.mjs`: a new test asks the woodpile question and checks that the reason is Cinder's sentence and
  that the other question is still open. An addition, not a changed assertion.

The thread pages in `docs/story/threads/` list each question with its answer and are not changed; the new sentences live
in the content files next to the questions they belong to.

## The radio's trade talk (RADIO-WANTS, merged in batch 64)

The trade talk was written after the standard and was already almost all whole sentences. What was left were the price
board's reasons (short labels such as "For the pies" and "Well's stopped"), the keeper's quoted price ("Dot: 36, as I
promised."), the refusal "Sold out till tomorrow", the errand's refusal "Not today." and the radio price news, which put
a stray full stop after the reason. All now read as sentences in the keeper's voice:

- Board reasons (`content/trade-places.js`, `trade-rule.js`, `docs/story/radio-trade-lines.md`): for example "Dot bakes
  pies with them.", "The well has stopped.", "We are in a dry spell, with no rain.", "We have plenty of eggs this week.",
  "We pay less to people we are wary of.". The longest is 37 characters, which still fits beside its price.
- `content/talk-trade.js`: "Dot: That is 36 scrap, as I promised." (and the board and partial-crate versions, with
  "and here is a pie for the road."), "No, I can't do that today." and the price news "At the Glasshouse, eggs are dear on
  the board. {reason}", where the reason brings its own full stop.
- `looks/trade-board-look.js` and `trade-rule.js`: "I'm sold out till tomorrow."
- `docs/story/the-radio.md`, the design page, now quotes the same reasons, price lines and refusals as the game (the
  price board's picture is a little wider to hold them), so the page and the game agree.

## Changed assertions and fixtures (rule 18)

Eleven edits to tests. Six are because a question now needs its own sentence and five are the trade talk's new sentence forms. None weakens a check.

- `tools/test-open-somebody-elses-flag.mjs`: held "You have already asked this." for the first signing question; now holds
  that question's own `asked` sentence (Miss Pell's "whose water" reply), read from the content.
- `tools/test-story-talk.mjs`: its sample scene's two questions gained `asked` sentences, and the assertion that held the
  generic sentence now holds the sample's own.
- `tools/test-story-talk-input.mjs`: a sample page's disabled reason changed from the generic sentence to a sample one
  (the test is about the number keys and does not read the words).
- `tools/test-day-3-screens.mjs`: three sample questions gained `asked` sentences.
- `tools/test-open-shared.mjs`: the sample storyline that checks the new beat shape gained an `asked` on its question.
- `tools/scenarios/story-talk.mjs`: its sample question gained an `asked` sentence.
- `tools/test-radio-trade.mjs`: five pins, same meaning, now the sentence forms above: the refusal "Sold out till
  tomorrow" is "I'm sold out till tomorrow."; the board reasons "Well's stopped" and "Dry spell, no rain" are "The well has
  stopped." and "We are in a dry spell, with no rain."; the two quoted prices gained "That is" and "scrap" ("Dot: That is
  15 scrap for the 6 whole eggs." and "Dot: That is 36 scrap, as I promised.").

## Checks

On `5bed71ba0`, which has current integration (`d05fb6302`) as its base: the four guards (`core`, `test-replays`,
`test-combat-replays`, `test-world-composition`) and every suite that names a changed file or the road storylines
(`test-mission-board`, `test-open-ash-wagon`, `test-open-long-haul`, `test-open-rolling-roadblock`, `test-thread-shape`,
`test-talk-reads-whole`, `test-open-shared`, `test-story-chapters`, `test-story-talk-input`, `test-screen-places`,
`test-feature-flags`, `test-preview-launcher`): 16 suites passed, 0 failed, 0 not run, in 234 seconds. `npm run build`
passed. No browser scene was played.

The "asked" pass (on top of the above), run on the working tree: the four guards and 67 more suites, every suite whose name
holds open, night, day, burned, story, thread, talk, doorbell, radio, under-the-wall, home-ground, site-reach, job-solids,
screen-places, mission-board, arcade, world-job or feature: 71 passed, 0 failed, 0 not run, in 538 seconds, and
`npm run build` passed. The first run failed seven suites, which were the six fixtures above and the radio scene
(`scenes/burned-camp.js`) dropping `asked`; both were mended and the run repeated. No browser scene was played, so the
page itself has not been looked at.

After the varied wording and the radio trade set (with integration at `8aa6c990a` merged in): the same 71 suites, 70 passed
on the first run and `test-day-4` failed because its own new test pinned Cinder's old wording; that pin was updated and the
suite passed on its own (38 tests), and `npm run build` passed. The merge of batch 64 added no questions, so none needed a sentence.

## The arcade cabinets' text (after the arcade batch, batch 72)

The arcade screens are mostly titles, scores and counters, which are labels and were left as they were. The cabinet's
own refusals and the Junk Giant banners were already sentences. The instruction lines that were fragments now read as
sentences; no key, price or rule changed.

- Cabinet screens (`src/arcade/cabinet-draw.js`, `cabinet-screen.js`): "TYPE THEM OR PRESS UP AND DOWN", "PRESS ESC TO
  GO BACK TO TIN TOWN", "PRESS FIRE TO GO BACK TO TIN TOWN".
- How-to-play lines (`arcade/registry.js`): "SPACE PUNCHES AND F JUMPS", "PLAYER 2 USES IJKL, U AND O", "ARROWS STEER AND
  GUNS FIRE", "STOP OVER PEOPLE TO SAVE THEM", "PLAYER 2 USES THE JOYSTICK".
- Raider Run (`arcade/games/raider-run/hud.js` and `rules.js`): "UP AND DOWN CHOOSE, LEFT AND RIGHT BROWSE", "THE STICK
  CHOOSES AND BROWSES", "SPACE BUYS, EQUIPS, LEVELS UP OR RIDES OUT", "FIRE BUYS, EQUIPS OR LEVELS UP", "YOU HOLD ALL
  FOUR MEDALS, SO HARD IS OPEN", "ARROWS CHOOSE, SPACE STARTS, STICK FIRE PICKS TWO", "PLAYER 2, PRESS STICK FIRE TO
  CHOOSE GEAR", "PLAYER 2, PRESS STICK FIRE TO JOIN", and the rig breaker's effect, "HITS BOSSES HARDER, RAIDERS HALF AS
  HARD". The longer lines were measured against their panels and fit.
- Hold the Wall: "YOU GET ONE SHOT AT A TIME".
- Left alone: the power-level pop-ups in Raider Run ("PLAYER 1: SPEED LEVEL LOST"), which are status labels in code that
  RAIDER-RUN-PICKUPS-MISSED is still changing; the countdowns and score lines.
- No assertion changed. Suites: every arcade suite and the four guards, 8 passed; `npm run build` passed. No browser
  scene played, so no one has looked at these screens yet.

## Not reached: files not yet on integration

Each waits for the card that holds its files to merge. Their cards are in review or building as of 12 December 2026.

- Show Night and the Bowl (`src/bowl/bowl-lines.js`): the SHOW-NIGHT-CHALLENGE cards are in review.
- The Far Side (`src/world/far-side/far-lines.js`) and the shared screen text in `src/world/world-hud.js`: FAR-REGION is
  still building, and DAY-4-SCREENS (merged) is not the only card in that file.

Still outside the card: the helicopter's radio (waits for Kyle and Gratian), lines in the released game (the race
courses' pace notes, the Water Road's notes, the Everburn's lines and chase calls, Rook's "Salt riders" call), and
recorded lines.
