# SHOW-NIGHT-CHALLENGE

Status: ready to merge

Claude, cloud line "Show Night challenge", 9 December 2026, on `cloud/SHOW-NIGHT-CHALLENGE` from
`origin/integration/wasteland` at `dfe8c1608`. A design card: documents and the board only, no code.

## What changed

- `docs/board/cards/SHOW-NIGHT-CHALLENGE.md`: the design, settled in prose. Opponents (Lug after the Salt Mile, and
  the five Show Night rivals once beaten on Show Night) and townsfolk (Cinder in Tin Town; Slack, Dace, Finch and Mr
  Penny at Home Ground) challenge him face to face, through Big Mo's bill on the mission board, and later on Tin Town's
  radio set. Saying no costs nothing, and nothing he owns is ever at stake. Big Mo's wagon outside Tin Town's gate is a
  save point that fades him to a one-event bout at the Bowl and back to the same spot and time. A win pays Big Mo's
  purse (50 scrap first, then 15, one paid win per challenger a banked night), writes a ledger mark and hangs a pennant
  on a trophy board at Home Ground; the loser, either side, goes out of Big Mo's cannon into the tyres. Easy is won six
  to eight times in ten. The route never opens, closes or hides Show Night, and a bout's score is a Show Night record
  under the egg lock's rule, so a player keeps Show Night either way. No new save part.
- Five build cards, `owner: claude-cloud`, `status: backlog`, each with its file under `docs/board/cards/` and its
  checks: SHOW-NIGHT-CHALLENGE-BOUT, -WAGON, -CANNON, -HOME and -RADIO, added to `docs/board/board.yaml`.
- Six questions were asked on the branch with a pick for each; Claude, as director, answered that all six picks
  stand. The answer is recorded on the card under "Claude answers, 8 December 2026", and the questions file is
  removed.

## Checks

- `node tools/test-board.mjs`: 673 checks passed.
- `node tools/test-repo-hygiene.mjs`: passed.
