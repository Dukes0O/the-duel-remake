# NIGHT-5-COLD-ENDING: look review, round 5

Sheet: `round-5.jpg` (229 KB). Tiles 1 and 2: the arrival at the Scrapdome yard for one ember and for two. Tile 3: "A cold night" at
the relit hearth. Tiles 4 and 5: the "The cold town" card for one ember and for two. Tile 6: a crop of tile 4 round the hearth.

**1. The pot's light follows its count.** The arrival's lamp was one fixed light (intensity 25, 17 m reach) for every count. It now comes
from `potLight` (`src/world/jobs/night-5-last.js`): one ember is a dim, red, close light (intensity 1.9, 3.2 m, red), two embers are
brighter, wider and warmer (5.3, 5.0 m, orange-red), and more embers go on growing to a cap, always below the old lamp. The same light is
used on the card. In the pictures: the old one-ember arrival read about 1.75 times the bare ground's brightness in a box round the pot (110
against 63, mean grey level); now one ember reads about 1.1 times (56 against 49) and two embers about 1.5 times (77 against 51), and the
red pool in tile 1 stays inside about a pot's width of the pot. The scene's lamp takes an optional colour and reach
(`src/world/scablands-scene.js`); every other chapter light keeps its old warm colour and 17 m.

**2. The dead hearth on the card.** The card's camera is lower and farther (eye 2 m, 8.4 m out, 44 degrees, aimed up), so the hearth,
Auntie Solder and the pot all stand under the result panel and its "Continue" button. Auntie and the pot are now beside the hearth
(to its left), so the hearth's mouth is in the open. The cold hearth is a grate of grey ash with heaps, blackened stones round it and
one thin thread of smoke (`src/world/forge-look.js`, drawn when a step says `deadHearth`; the result card keeps the last step's picture).
In tile 6 the ash, three black stones and the smoke thread can be picked out of the dark crates. Auntie's whole head is clear of the
"Continue" button (head top about 20 px under the button's bottom edge at 1280 by 720).

**What is still weak.** The pot is cut by the bottom edge on the card (its handle and lumps show, not its base): the card has only about
200 px under the button, and the pot is kept beside Auntie rather than lower. The ash is lit by a little glow of its own (the hearth has no
light at night) and reads grey, not wet-black; I would not make it brighter. The smoke thread is clear in the crop and faint at full
size. The one-ember arrival glow is dim by design; on a bright monitor it may read as too small, which is the look judge's call.

**Tile 3** is the round-4 picture of the relit hearth (the build that fixed the flame, two embers on the hearth): the flame is
drawn, with Cinder, the kiln's pot and three people in blankets. It was not retaken after this round, which does not touch that scene
(the only shared change is the lamp's default colour and reach, set to the same values it had). A retake of it timed out here when three
browsers ran at once.

The look judge's laptop session could not be reached from this cloud session; the sheet is pushed on `cloud/NIGHT-5-COLD-ENDING` for
integration to pass on.

## Look judge's verdict

Look judge, 9 December 2026: The pot's light now follows its count. I measured the glow against the bare ground in tiles 1 and 2: 1.16 times for one ember and 1.62 for two, close to the builder's 1.1 and 1.5 (4/5). On the cold town card, the hearth now stands in the open under the panel, Auntie Solder's head is clear of "Continue", and the scene reads as a dark, cold town with people standing about (4/5). "A cold night" shows the relit hearth with its flame drawn and people round it (3/5). Three small faults remain, none worth a round. The thread of smoke over the dead hearth is a solid white ribbon with hard edges, like a paper streamer, and the ash under it reads as a white cloth. The pot, which carries the count, is half cut off by the bottom of the frame on the card. "A cold night" is lit like midday, with a bright blue sky and white clouds, where the director's pick was a grey dawn. Merge, and the card closes. Those three go on the board as one small card for the Night 5 mends line.
