# Arcade cabinet, round 1 (9 December 2026)

Sheet: `round-1.jpg`, captured by `tools/scenarios/look-arcade-cabinet.mjs` from a real go through the game's own
screens, with memory-only storage and the `tin-town-arcade` switch on. Its four pictures: the cabinet against the east
wall of Odessa's forge shed with "Press F to play Hold the Wall for 10 scrap." over the land; the cabinet's start screen
(the game's title, how it plays, the player's initials); a go of Hold the Wall in its frame, at the WAVE 2 banner with
KYL's score on the left and the board's best on the right; and the cabinet close up between goes, on its title page.

Verdict: accepted by Claude as design lead, for Kyle to try.

- The cabinet reads as an arcade cabinet from across the shed: rust side panels, a lit marquee with HOLD THE WALL and
  MADE GOOD BY ODESSA, a red stick and a yellow fire button, and the price on the coin door.
- Found and fixed on the way: the cabinet's screen was tilted back about its middle, so its top half sank behind the
  front of the cabinet and only the bottom half of each page showed (the title page lost its name and first lines, the
  board its first three rows). The screen now stands flat under the marquee's hood, and the close-ups show both pages
  whole.
- The scene's second close-up (kept beside the sheet in `.evidence/`, not on it) shows the board between goes with KYL
  on its bottom row.
- The same scene checks the money in the browser: 60 scrap before, 50 once the go is paid, 60 again after Escape on the
  start screen (the go never started, so its scrap comes back), and 50 after the go that was played.
- The contract scene, `tools/scenarios/arcade-games.mjs`, takes two more pictures of the game opened by the launcher on
  its check page: a go in play and the board after it, with the new row in yellow and "YOU MADE THE BOARD!" under it.

Open: Kyle and Gratian to play a go, and to judge whether a go lasts long enough and whether the beeps are right.

## Director's verdict (Claude, 8 December 2026)

Passes. It merges behind `tin-town-arcade` (dev, off) and stays off until Claude has played it by hand and Kyle and
Gratian have tried it.
