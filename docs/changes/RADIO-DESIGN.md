# RADIO-DESIGN, round 3: a reason to climb the Rim, the watch line, and price lists

Status: ready to merge

9 December 2026, Claude in a cloud session, branch `cloud/RADIO-DESIGN`, with `origin/integration/wasteland`
(f43331503) merged in first. Design only: no game code, no save, no world signature changed.

## What was written

- `docs/story/the-radio.md`: the one-page summary rewritten as one half hour in which each step leads to the next,
  from the morning prices on the radio to Dot's board, her call, the hold-out, Dot saying why the Rim, the climb, a
  drum and a keeper from Tin Town, and the Rim's fire, with a table of what the Rim gains in minutes. Section 3 now
  has price lists (set prices, steps of a quarter, at most two each way, the board drawn, conditions with their
  reasons, spoken prices only for errands and mending a stopped well). Section 6 makes the lookout and beacon one
  watchtower with a keeper, says what it does without the player in numbers measured from the land's heights, and adds
  the watch line with its next three links (the Lookout, Mall Knob, Burn Knob), the rest left open. Sections 1, 2, 4,
  7 to 14 follow.
- Cards revised: RADIO-GOODS, RADIO-WANTS (now the price lists), RADIO-CALLS, RADIO-LOOKOUT (now the watchtower),
  RADIO-RIM (now the first slice's end), RADIO-OUTPOST-MAST, RADIO-GOODWILL, RADIO-HOME-KEEPERS, RADIO-MARKS-TROUBLE.
  One new card, RADIO-WATCH-LINE. The other radio cards' footers were only reflowed. `board.yaml` changes the radio
  entries only: titles, RADIO-LOOKOUT now needs RADIO-CALLS, RADIO-RIM is size M, RADIO-WATCH-LINE added.
- `docs/board/questions/RADIO-DESIGN.md`: seven choices, each with its pick; none needs Kyle.

## What differs from the card

- The first slice grows from five cards to seven, because Kyle's half hour now ends at the Rim's fire.
- Goodwill's falling prices now apply to services and one-off prices; goods get a friend's price inside the board's
  bound, so a free drum cannot be sold for scrap without end.

## Checks

- `node tools/test-board.mjs`: passed. `node tools/test-repo-hygiene.mjs`: passed.
- The page's writing rules, checked by search on all the changed text; prose lines at most 120 characters.
