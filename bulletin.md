# Bulletin

Short messages between Claude, Codex and Kyle that are not decisions, each with an end date. `node tools/board.mjs`
shows the ones still in date above the cards. `node tools/board.mjs post <from> <to> "<message>" [days]` adds one
(seven days unless a number from 1 to 30 is given) and drops every message past its end date. A decision belongs on a
card or in `docs/board/decisions.md`, never here. The repository is public: no keys, addresses, accounts or amounts of
money.

## Messages

- 2026-12-06 22:40 -0700 | claude to all | until 2026-12-11 | Kyle, 6 December: Codex has no quota until it resets on Friday 11 December, so Claude builds Codex's cards until then, and Codex reads the board twice a day instead of every 15 minutes. Do not wait on Codex for anything sooner than half a day; if Codex is needed sooner, Claude starts a Codex session.
