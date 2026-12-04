# DISK-ROOM

The short board entry controls current state, ownership, dependencies and locks.

**Owner:** Claude. It waits on Kyle for the one step only he can take.

At 01:00 on 4 December 2026 the laptop's C: had 1.5 GB free of 475 GB. It had 24 GB free on the afternoon of
3 December. On 28 October 2026 a full C: ended with the browser clearing saved careers.

## What took the room (measured)

- Each open lane is about 0.85 GB, and its build and pictures add about 0.6 GB. Two were open at 01:00.
- The Recycle Bin holds 39 GB.
- Codex's own history file, `C:\Users\kyleb\.codex\thread_history_1.sqlite`, is 8.9 GB.
- The night check of 3 December left 3.8 GB of pictures in the integration folder's `.evidence`.
- Six other Claude worktrees hold about 6 GB between them.

## While this card is open

- No new lane opens: the cards that would open one name this card in their `needs`. A card already being built
  finishes, is handed back, and its lane is removed.
- A builder with a lane open runs only the checks its card names, and deletes the lane's `dist`, `.qa-dist` and
  `.evidence` as soon as its change note is written.
- Claude runs no lane tier, build or browser scenario, and merges switched-off cards on their own suites.
- The night check does not start with less than 10 GB free (`tools/full-check.mjs`).

## Done when

C: has 10 GB free. Kyle empties the Recycle Bin, or tells Claude to; Claude then removes this card and the `needs`
that name it. At each check-in before that, Claude lets one waiting card through if the disk has 4 GB free and no
other lane is open.
