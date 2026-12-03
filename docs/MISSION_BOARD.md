# The mission board

Claude, 30 November 2026, from Kyle's word of 29 November (`docs/board/decisions.md`, "A mission board in Tin Town"):
"missions would need to be offered on a mission board that he could check on. Kind of like a board somewhere in Tin Town
that would give ideas of what he could do, the value and potential of what the reward is. They wouldn't all be opening
up at once either. there'd need to be progressive reveal." The same day he and Gratian could not find Night One: finding
what to do next is the board's first job.

## 1. What it is

One board, in two places that show the same notes:

- **In Tin Town:** a tall riveted tin board on two posts at the foot of Tin Town's gate road, under a lamp, with a rain
  hood of corrugated tin. Notes are pinned to it: paper, card, a strip of sacking, a scrap of tin with words scratched in.
  He drives or walks up to it; F reads it. It is the place people leave work for whoever will take it.
- **From the Yard:** the Story Wall's "Five Cold Nights" panel becomes **The board in Tin Town**, the same notes as a list,
  so a sitting can start from it without driving there first.

The Story Wall's separate buttons go (each becomes a note). Home Ground's **news board** at his gate stays for news of his
own ground (eggs, raids, letters, his people); a note that is a mission moves from there to the mission board and the
news board says "There's something for you on the board in Tin Town." His **order board** stays as it is: orders are
trade, not missions.

## 2. A note

Each note says, in plain whole sentences a twelve-year-old reads in one go:

| Part | Example |
| --- | --- |
| What | "Carry the last fire from the yard to Tin Town before it goes out." |
| Who asks | "Cinder, at the yard's back gate." (their voice, one line) |
| Where | A place name, and a pin on his map when he picks it |
| How long | "About fifteen minutes." |
| Worth | What he gets for certain: "Tin Town's hearth lit, and Auntie Solder's thanks." Scrap, materials, a friend, a machine |
| Might lead to | One line, no spoilers: "Old Smoke won't like it." |
| Danger | One to three skulls drawn on the note, and a word: quiet, risky, dangerous |

**Reading the board** (Kyle, 2 December 2026: "The player should only see high level summaries first, then selecting
one will produce the broader detail"). F at the board shows the board's face seen close: the riveted tin plate, its
stencilled head "Work in Tin Town", any news chalked under the head, and the notes hanging on their nails. A note on
the plate shows only its title, its one sentence ("What" above), its skulls and its time. The notes he carries are
short slips in a pocket strip along the foot, and a small tin tag at the lower corner leaves the board.

Choosing a note (its number, a click, or Enter on it) takes it into his hand: the plate falls into shadow and the whole
note is read large, each fact with its label in bold and underlined. There, F or "Take this note" picks it: the note is
unpinned and goes in his pocket (shown at the top of the screen while it is his), the place is marked on his map, and
the person who asked is told. He can carry up to three. A carried note opened the same way offers "Pin this note
back". B or "Back to the board" hangs the note up again, and B at the board leaves it (Escape pauses the game, as in
every conversation). Nothing is held in
his hands while he reads. The Yard's list shows the same short slips on a strip of the same tin; a click on a slip
opens the rest of it.

## 3. The progressive reveal

- **Pinned when true, never by a clock.** Each note names what must be true before it is pinned: a ledger mark, what he
  has built, who lives with him, what he owns. The board shows at most six notes at once, the oldest first.
- **Some notes are torn down.** A note that waits too long (counted in sittings) or that a choice has made pointless is
  torn down, and the board says so once in a line: "Someone took the job at Dot's." Story chapters are never torn
  down; side work can be.
- **When the board is thin,** a line at the bottom: "More will come. People notice what you do."
- **A new note** is marked with a fresh pin. The first time a note goes up, Auntie Solder or whoever is nearest says one
  line about it on his next arrival in Tin Town.

## 4. The first notes

Each note's condition comes from what the game already checks (the card cuts the exact checks from the code):

| Note | Pinned when | Worth |
| --- | --- | --- |
| Night 1, Carry it in (Cinder) | The hidden gate found | Tin Town's fire |
| Night 2, Strangers at the gate (Auntie Solder) | Night 1 played, or skipped by taking Night 2's note | Night 2 |
| Go out into the Scablands (Moss) | The hidden gate found | The open land |
| A piece of ground of your own (Moss, Home Ground) | `home-ground` on and the open land reached | His ground |
| The Timber Road (Auntie Solder) | As Home Ground's step 9 opens it | Timber, an apprentice |
| The Rats' Nest (Finch) | As step 8 opens a raid of his own | Loot |
| The white kiosk (Auntie Solder) | As step 11 opens Kiosk One | Act 3 |
| Clean water (Auntie Solder) | As 11B's invitation | The Filter House |
| The deeds (the Tollkeeper) | As step 12 opens | His sides |
| A train with no lights (Auntie Solder, then Pim) | As step 13 opens | The Iron Mule |
| Notice of collection (Mrs Vane's card) | As step 14's notice | The Polite Raid |
| Lamp oil, the Milk Run, and repeat work | As each opens | Scrap |
| Under the wall (proposed by the person `docs/story/under-the-wall.md` names) | As that page sets | The town behind the wall |

## 5. The board's look and sound

Riveted tin in the family of the new talk plates (`STORY-TALK-LOOK`): grey steel with rust streaks and a hazard stripe
along its foot, notes of different stuff pinned with nails, string or a bent bolt, each note's danger skulls in red
paint. Its cues: `board.pin` (a nail tapped home), `board.take` (paper torn off a nail), `board.new` (a quiet bell, the one
the Yard uses).

**Over the top on purpose:** a note he has ignored for long enough comes loose in the wind and blows across Tin Town;
if he chases it down on foot or in the car it is worth a little more ("You caught it. They'll pay extra for keenness.").

## 6. The build

1. **MISSION-BOARD-RULES** (Codex Sol): the notes as data, their conditions from the code, picking, carrying three,
   tearing down, the Yard's list replacing the Story Wall's buttons, the news board's pointer, the save (which notes are
   pinned, carried, torn), its checks and an independent review.
2. **MISSION-BOARD-LOOK** (Codex Astra, after 1): the board in Tin Town, the notes, the pocket strip, the loose note in
   the wind, a look sheet.

## 7. Rules and save contract for the look card

The rules are in `src/story/mission-board.js`. `mission-board` is `dev` and also needs the existing story entry.
The Yard and Tin Town read the same catalog and record. The optional save is `profile.story['mission-board']`,
version 1: `serial`, `entries` and `notices`. Each entry keeps its status, discovery order, sitting, `seen`,
`announced` and `told`. Status is `waiting`, `pinned`, `carried`, `torn` or `filed`. Loading adds nothing. Unknown
fields survive, and unreadable or newer records cannot be replaced. Open-world settlement checks that the saved board
has not changed since the outing began, then saves it with the ledger, ground and wallet in the existing transaction.

Six notes can be pinned and three carried. Eligible notes wait in discovery order. Returning a note to a full board
queues the newest pin. Completed chapters become filed notes so their old routes and the ledger remain reachable.
Side work tears down when its existing offer closes and can return when that offer reopens. No first job supplies a
deadline in sittings, so no new deadline is invented. Tear notices stay until read and dismissed. Story notes never
tear down. New pins are announced on the next arrival in Tin Town. All of this is driven by recorded facts.

`home-offers.js` holds the unchanged coop, tank, apprentice and raid checks shared with the existing Home Ground rules.
Later notes use the recorded `vane.note.posted`, `filter.invited`, `deeds`, `mule.opened`, `collection` and `mule.owned`.
Every Home Ground note needs `home-ground`; the train and Milk Run also need `iron-line`. The first Night 2 note may
be taken before Night 1, as the old route allowed. Choosing it leaves Night 1 available to play later.

The Yard's buttons use the existing router actions. The town adapter is `parts/mission-board.js`; the world-job
adapter supplies the enabled switch, and open effects carry the board record. Map marks read carried notes only while
the board is active. The view draws its own riveted plate, angle-iron posts, corrugated hood and shaded lamp.
Its six slots read the pinned record; silver fresh pins become rusty heads once seen. Paper, card, sacking and tin
use code-drawn surfaces. Carried notes sit above the rear-view mirror, with the current instruction to their left.
F reads the board; the reading screen is drawn by the talk view with the board's own styles in
`src/story/mission-board-read.css` (section 2, "Reading the board").
`board.pin`, `board.take` and `board.new` alias
the existing hammer, paper and Yard bell sounds behind `mission-board`.

Mission briefings retain the original cream card, letters and changing job instructions. Home news keeps eggs,
raids, letters, people and progress on owned ground, with a pointer to Tin Town for mission offers. Trade orders stay
on the order board. The switch off preserves the old Story Wall, home news and map.

Two designed notes still need their source work: there is no Lamp Oil job or opening rule in `src/`, and
`docs/story/under-the-wall.md` is absent. Neither has an invented condition or placeholder note. Their question is
recorded in `docs/board/questions/MISSION-BOARD-RULES.md` for Claude. After one presentation minute with an unseen note,
the look lifts that note and blows it across the gate road, then returns it to its slot between gusts. This is drawing
only: the rule still offers the note, and no catch, extra pay, deadline or timer is added to the save. The look recipe is
`tools/scenarios/look-mission-board.mjs`; `tools/art/mission-board-sheet.py` makes its single review sheet.
