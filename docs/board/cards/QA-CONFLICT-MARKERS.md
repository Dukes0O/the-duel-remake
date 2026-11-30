# QA-CONFLICT-MARKERS

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: tools). On 30 November Claude found git conflict markers committed in tracked files: two of
Claude's own merges of 29 November left them in `docs/ART_LINE.md` (repaired in the RACE-RAIDERS-FLY merge), and
`public/assets/models/wasteland/town/textures/CREDITS.md` has carried nested markers since `a3998371d` (9 November),
890 lines with both sides of several merges.

1. **Repair the credits file:** keep every true credit once, in order, with no markers; where the two sides disagree,
   keep the newer wording and list every texture the folder holds (check against the files in the folder).
2. **Guard it:** `tools/test-repo-hygiene.mjs` fails when any tracked text file holds a line that starts with `<<<<<<< `,
   `>>>>>>> ` or is exactly `=======` (Markdown tables and code that need `=======` as a line, if any, named as exceptions
   with the reason). Kyle has not asked for new machinery, but committed conflict markers have now slipped through
   merges twice, which is the reason for this one check.

Checks: `test-repo-hygiene` (failing on a planted marker in a temporary file, passing on the repaired tree), `test-board`.

## Claude answers
