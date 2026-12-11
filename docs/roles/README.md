# The factory's staff

A small standing staff and many contractors build The Duel (Kyle, 9 December 2026). This page lists them. Each staff
role has a one-page sheet in this folder, and a new session that reads its sheet takes up the role. Rule 24 in
`docs/HOW_WE_WORK.md` (the hiring check) decides whether new work needs a session at all.

## Staff

| Role | Seat name | Who (session title or task) | Model and effort | Sheet |
| --- | --- | --- | --- | --- |
| Director | Juno | the laptop session "Juno (director)" | Opus, high | [director.md](director.md) |
| Integrator | Tamsin | the laptop session "Tamsin (integrator)" | Sonnet, medium | [integrator.md](integrator.md) |
| Look judge | Argus | the laptop session "Argus (look judge)" | Opus, high | [look-judge.md](look-judge.md) |
| Watcher | Halden | the scheduled task `duel-alarm-clock` ("Halden (watcher)"), hourly | Haiku | [watcher.md](watcher.md) |
| Session keeper | Odell | the scheduled task `duel-session-review` ("Odell (session keeper)"), daily at 9 a.m. | Sonnet | [session-keeper.md](session-keeper.md) |

**Seat names (Kyle, 9 December 2026).** Each staff seat has a permanent name that outlives any one session. A role
picks its seat's name at its first start from its sheet, unless Kyle has named it, and the director writes it here and in
the sheet's heading. Every Duel session's title starts with its name, then its role in brackets, such as "Juno (director)" or "Wren (tools and
saves)" (Kyle, 11 December 2026); a contractor line gets a name too, listed below. A start wakes no one: the seat posts a one-line check-in on the bulletin instead of
messaging other staff.

**Who writes in this folder (Kyle, 9 December 2026).** Only the director edits `docs/roles/`, so no other seat leaves
an uncommitted file in a checkout that merges. Every other seat and every contractor posts to the director on the
bulletin instead: a seat name and session title, a check-in, or a lesson
(`node tools/board.mjs post claude claude "<Seat name>, <role>: Lesson: ..." 8`; the bulletin knows only claude, codex,
kyle and all, so the seat's name starts the words). The bulletin lives on its own branch and a post
changes no checkout. The director sweeps these posts into the roster, the sheet headings and `lessons.md`.

## Contractors

Every other session is a contractor: one card, or one line of cards that `docs/board/next-run.md` names. Lines named on
11 December 2026: Wren (tools and saves), Mara (people's motion), Piers (play-tester), Rook (sound), Lark (dialogue),
Ferris (first-cut play), Moss (clear-out), Cato (car kit), Corin (car recipe, finishing), Vance (insane mode) and Tilly
(arcade looks). A new line gets a short first name not used in the game, given by the director when it starts. Its card is its
job description. A contractor hands each card back on its own branch and ends when its cards are done, and the session
keeper then archives it. Codex's lines are contractors too.

## How a role sheet is written (Kyle, 9 December 2026)

- A sheet boots a session into its role. It is not a job description: 200 to 250 words at most.
- Write in the active, imperative voice, with no filler.
- Point to the standing documents instead of repeating them.
- Use the director's sheet as the template: purpose, own, never, work from, receive and report, run on, numbers, start,
  handoff.
- Every sheet lists `lessons.md` under "Work from".
- "Handoff" says what the role writes down before its session closes or rotates: open holds, active threads and
  status, on the bulletin with an end date, and new lessons, posted to the director.

## Three shelves of memory

1. **Role sheets** hold who a role is. They change only by Kyle's word or at the weekly review.
2. **Lessons** go in [lessons.md](lessons.md): one dated line each. Any session posts a lesson to the director on the
   bulletin, and the director copies it in. At the weekly review the director moves each lesson into the document it
   belongs in, or deletes it, so the file empties every week.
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
