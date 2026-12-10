# ARMOR-KIT-COUNTDOWN-LOAD, round 1

Sheet: [round-1.jpg](round-1.jpg). Top: a Wasteland fight at the last second of the countdown (the "1" is on screen).
Bottom: the same fight at 00:00.20. The player (front, Scrapper kit) and the three opponents (Scrapper, Raider and
Warlord kits) each wear a fitted kit in both pictures: roof racks, guns and side plating are on every car. No box
stand-in shows. The grey QA panel on the left belongs to the test page, not the game.

What was measured. The kit file's request now goes out about 50 ms after the fight starts; before, it went out
2.7 s later, when the first fight frame was drawn. The page here draws a frame about every 0.6 s, so the game clock
barely moves while it prepares the road. In both the old and the new code the kits were fitted while the game clock still read 3.0. My round-2 note on
ARMOR-KIT-NO-BOXES said the kits came "0.5 to 0.7 seconds after the 3 second countdown ended". That compared real
seconds on the page with a game countdown that does not run while the page is still preparing frames, so it was
wrong. What the change does fix is real: the file is now asked for as soon as the fight starts and the cars are named,
not 2.7 s later, so a slow disk or a large kit file is much less likely to leave the cars bare after "go".

Builder's verdict: does what the card asked; the look judge has not scored it.

## Look judge's verdict

Look judge, 9 December 2026: kit arrival 5/5. In the last second of the countdown (the "1" on screen) and again at 00:00.20, the player and all three opponents wear their fitted kits, with racks, guns and side plating, and no box shows. A correction to my ARMOR-KIT-NO-BOXES verdict: the half second of bare cars after "go" was never seen in the game. The builder's measurement compared real seconds with the game's clock, which stops while the test page prepares frames, and the kits were already on at 3.0 before this change too. This change still asks for the kit file about 2.7 s earlier, at fight start, so a slower machine is less likely to show bare cars. Merge, and the card closes.
