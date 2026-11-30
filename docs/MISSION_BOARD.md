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

F on a note picks it: the note is unpinned and goes in his pocket (shown at the top of the screen while it is his), the
place is marked on his map, and the person who asked is told. He can carry up to three. F at the board on a carried
note puts it back.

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
