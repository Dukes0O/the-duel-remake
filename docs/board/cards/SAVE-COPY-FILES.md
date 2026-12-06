# SAVE-COPY-FILES

Chrome deleted the game's IndexedDB folder for `localhost:5174` on 28 October and again on 5 December 2026, and the
whole career went with it. Kyle chose on 5 December: the game's own local server writes every career save to an
ordinary file on this laptop, and the game loads the newest file when Chrome has lost its copy. He said yes to the one
same-origin request this needs. Nothing leaves the laptop.

## Design, settled before the code

- The live preview server on 5174 alone takes and returns copies. The dev server, QA and check servers and the Preview
  never do. The game sends only from the built game on `http://localhost:5174`.
- A copy is a complete career export: entries, the older records and the towns. The server checks it with
  `parseCareerExport` before writing it whole, and keeps the newest 20 and the newest of each of the last 30 days that
  have one.
- A save, in the career store or a town, starts a ten-second quiet wait. A copy waits while a drive or flight is on.
  At start a copy is made only when the folder holds none, so an older career opened in another browser cannot move in
  front of a newer copy just by being opened.
- Each check loads the game's rules afresh in its own thread, so a later release needs no server restart for copies.
- Recovery is offered only when Chrome's career is missing or there is no career at all. Nothing is cleared or loaded
  without the player's button, and what is left in the browser is written to the saves folder first.
- If the server keeps copies but cannot answer, the game does not start an empty career over them.

Where the folder is and what the screens say: `docs/OPERATIONS.md`, "Career copies on this laptop".

## Part 2: one rebuild of the two lost careers

From Kyle's memory, 5 December 2026. `src/career-rebuild-2026-12-05.js`, run once by the live game (marker
`duel_career_rebuild_2026_12_05`, which travels inside every copy) after the career is loaded or started fresh. It
saves a copy of the career in the browser first, writes the player list once, then sends a laptop copy at once. A list
it cannot read whole, or a newer game's career, is left alone. A test page runs it only with `?rebuild-careers`.
Players are found by name (spaces and capitals aside), then by the old id, and are updated, never doubled. Progress is
added and never taken away; credits, scrap and notoriety are raised to the figures named, and a higher figure already
saved stays. Other players are untouched.

| Kyle said | Save field | Value |
| --- | --- | --- |
| SpikeyFerns, dukes00 | player `name` (ids `player-spikey-ferns`, `player-dukes00`) | as written |
| Notoriety rank 12 and 10 | `wasteland.xp`, `rank` | at least `xpForRank(12)`, `xpForRank(10)` |
| Wasteland open | `wasteland.discoveredGate`, `pacificFinishes` | true, 10 |
| Story: finished (SpikeyFerns) | The Water Road: `wasteland.warlords`, `territories`, `story.water` | all nine fights, Magnus included; note read, 7 jobs, 7 notes, `end` |
| Story: two thirds (dukes00) | the same | the first six of nine fights (to the Twin Vultures); note read, 6 jobs, 6 notes; not `end` |
| (what a win saves) | claims, story cards, reward kits, weapons, Tusk, the title | the game's own settlement, Easy |
| Armour (SpikeyFerns) | `wasteland.kits[car]` | every kit on every car owned; Warlord plating fitted, whatever was fitted before |
| Weapons at maximum (SpikeyFerns) | `wasteland.weapons.unlocked`, `levels` | all 15 car weapons at 3; the town's water cannon left out |
| Every primary car, Enzo, Koenigsegg | `unlockedCars` | the 8 cars with no earning rule, `ferrari_enzo`, `koenigsegg_jesko` |
| Every car's upgrades maximum | `upgrades[car]` | all seven at 3 on every car owned |
| Every course that can be bought | `courses.unlocked` | every released course with a price (free variants follow by themselves) |
| 40,000 credits, 30,000 scrap | `credits`, `wasteland.scrap` | at least these |
| Medals about half, all colours, earliest first | `medals.cars[car]` | see below |
| Helicopter training passed | `heli.lessons` liftoff, hover, landing, carry | all true |
| Deep: every piece of the car (SpikeyFerns) | `deep.raised`, `kit`, `sonar`, `found` | badge, wheel, road wheel, bonnet, door, car; Kelp Coast |
| Deep: six swimming animals (SpikeyFerns) | `deep.logged` | crab, whale, otter, sardines, then turtle and ray |

Choices where the words had no single field:

- **The Wasteland story** is read as The Water Road, the story the released game calls the Wasteland story.
- **Medals** are saved per car, not per course (a Duel and a Grand Prix row, each Easy, Medium, Hard). "Earliest
  first" is read as the first cars in the game's own list. Over the ten named cars: Duel bronze on all 10, silver on 7,
  gold on 3; Grand Prix bronze on 5, silver on 3, gold on 2. That is 30 of 60 boxes (15 bronze, 10 silver, 5 gold).
- **The McLaren F1** comes with them, by the game's own 12-medal rule. The Bugatti (24 medals, 6 gold) stays one gold
  short.
- **"The fish"** is read as the sardines, the fish on Kelp Coast. "The next two" are the next unlisted in that coast's
  order: turtle and ray.
- **The Sirena car** itself is not put in the garage: its pieces are found, and restoring it is still to do.

CAREER-REBUILD-REMOVE deletes the rebuild once it has run on the laptop.

## Checks

`test-career-copy-server`, `test-career-copy-game`, `test-career-copy-recovery`, `test-career-rebuild`, the four
guards, every suite that names career storage or backup, and `npm run build`. One independent review (saves).
