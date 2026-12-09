# The factory's staff

A small standing staff and many contractors build The Duel (Kyle, 9 December 2026). This page lists them. Each staff
role has a one-page sheet in this folder, and a new session that reads its sheet takes up the role. Rule 24 in
`docs/HOW_WE_WORK.md` (the hiring check) decides whether new work needs a session at all.

## Staff

| Role | Who | Model and effort | Sheet |
| --- | --- | --- | --- |
| Director | the laptop session "Night one character/animation issues" | Opus, high | [director.md](director.md) |
| Integrator | the laptop session "Integration: merge the lanes' hand-backs" | Sonnet, medium | To be written from the director's sheet. Until then: merges each hand-back with the checks of `docs/HOW_WE_WORK.md` section 4 (rule 12), never the whole lane tier, and leaves the wide suites to the night check (rule 23). |
| Look judge | the laptop session "Look judge: score every look sheet" | Opus, high | To be written. Until then: scores every look sheet, sends faults to the line, and sends Kyle the sheets he should see. |
| Watcher | the scheduled task `duel-alarm-clock`, every 30 minutes | Haiku | To be written. Until then: runs `line-watch.mjs` and wakes idle lines, sends ready branches to the integrator, and sends stalls and questions to the director. |
| Session keeper | the scheduled task `duel-session-review`, daily at 9 a.m. | Sonnet | To be written. Until then: archives finished sessions after unlinking each worktree's `node_modules` junction, and reports to the director. |

## Contractors

Every other session is a contractor: one card, or one line of cards that `docs/board/next-run.md` names. Its card is its
job description. A contractor hands each card back on its own branch and ends when its cards are done, and the session
keeper then archives it. Codex's lines are contractors too.

## How a role sheet is written (Kyle, 9 December 2026)

- A sheet boots a session into its role. It is not a job description: 200 to 250 words at most.
- Write in the active, imperative voice, with no filler.
- Point to the standing documents instead of repeating them.
- Use the director's sheet as the template: purpose, own, never, work from, receive and report, run on, numbers, start.

## Three shelves of memory

1. **Role sheets** hold who a role is. They change only by Kyle's word or at the weekly review.
2. **Lessons** go in [lessons.md](lessons.md): one dated line each, from any session. At the weekly review the director
   moves each lesson into the document it belongs in, or deletes it, so the file empties every week.
3. **Passing status** (quota, holds, today's batch, who is away) goes on the bulletin with an end date
   (`node tools/board.mjs post`), never in a role sheet, a lesson or a memory note.

## The weekly review

Once a week the director reads each role's numbers, empties the lessons file and proposes any change to a sheet or this
roster. The director looks for gaps, never for someone to blame.

| Role | Numbers read at the weekly review |
| --- | --- |
| Director | hours a line sat idle with a ready card; questions still unanswered after two hours |
| Integrator | hours from a hand-back's Status line to its merge; merges later reverted |
| Look judge | hours from a sheet's arrival to its verdict; rounds each look card took |
| Watcher | stalls caught; false alarms; idle lines missed, counted from board and branch times at the weekly review, never by the watcher itself |
| Session keeper | finished sessions still open a day later |
