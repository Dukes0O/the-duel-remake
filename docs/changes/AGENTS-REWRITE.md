# AGENTS-REWRITE

- `AGENTS.md` (286 lines to 60) opens with Kyle's three lines, says what "works", "broken" and "left" mean, keeps the
  protections, says where Kyle's decisions and holds live, and lists what waits for Kyle.
- New `docs/HOW_WE_WORK.md` (about 150 lines) holds the how-to by topic. Every rule number from 1 to 23 survives as a tag,
  so citations in cards, notes and tools still resolve. Cut: rule-by-rule history, the "full-tier failure stops feature
  merges" line (rule 13's newer wording lets other merges continue), and frame-check control details.
- `docs/CODEX_PLAYBOOK.md` section 15: cloud cards only for work in their own files (Kyle, 27 November); one finished pull
  request per card; the leftovers become the next card. `docs/FACTORY.md` packet item 9 and `tools/new-line-cards.mjs`
  point at the how-to; item 9 no longer says Kyle's "go live". `docs/README.md` lists the page; `decisions.md` records
  the decision and fixes one moved pointer.
- Checks: `test-board` (640 passed), `test-repo-hygiene` (passed), `test-board-lines` (passed). No suite reads
  `AGENTS.md`'s text; hygiene only lists it as a root file.
- **Removed:** the old numbered rule list, Gates and rule 23 text from `AGENTS.md`, moved into the how-to.
