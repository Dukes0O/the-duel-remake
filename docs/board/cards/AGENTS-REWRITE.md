# AGENTS-REWRITE

The short board entry controls current state, ownership, dependencies and locks.

**Claude, 27 November 2026** (Kyle, 26 November evening: "these rules are getting out of hand ... rewrite it tomorrow").

Rewrite `AGENTS.md` around three lines, with one short page of how-to beneath them:

1. If it works and makes the game better, it merges.
2. If it is broken, it does not merge until it is fixed.
3. Whatever is left becomes the next card.

Keep every decision Kyle made (`docs/board/decisions.md`) and the "Never" list's protections (the live folder, port
5174, real saves, keys, history). Fold the numbered rules, the gates and rule 23 into the how-to, cut what nobody needs
to read, and bring `docs/CODEX_PLAYBOOK.md` section 15 and the card templates into line. Kyle approves the new page.
Checks: `tools/test-board.mjs`, `tools/test-repo-hygiene.mjs` and any suite that reads AGENTS.md.

## Claude answers

**2 December 2026, after the audit of that day (Kyle and Codex).** Start the rewrite from the `AGENTS.md` on
`integration/wasteland` as it stands now, not from the branch's older copy; rebase `c/agents-rewrite-938047` first.

- Keep these rules, which merged on 2 December: "Keep standing decisions current" (only Kyle's standing product and
  creative rules in `docs/board/decisions.md`; a card's questions and answers in its own file while it is active;
  its final rulings in the change note and the merge message; one current statement of a rule, the old text replaced
  in the same commit), the look-family rule (a finished family keeps only its final accepted sheet and verdict), and
  rule 13's start time and six-hour ceiling.
- `docs/board/decisions.md` is now 117 lines of standing rules. "Keep every decision Kyle made" means that file as it
  is. Do not restore the dated history, the per-card rulings or the quotations that were removed; Git holds them.
- Add nothing to `decisions.md` about how we work. That belongs on the rules page.
