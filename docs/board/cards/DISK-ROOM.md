# DISK-ROOM

The short board entry controls current state, ownership, dependencies and locks.

**Owner:** Claude. It waits on Kyle for the one step only he can take.

At 00:30 on 4 December 2026 the laptop's C: had 1.5 GB free of 475 GB. It had 24 GB free on the afternoon of
3 December. On 28 October 2026 a full C: ended with the browser clearing saved careers.

## What took the room (measured)

- **The Recycle Bin: 46 GB at 00:45, up from 39 GB at 21:30.** A removed lane is moved to the Recycle Bin
  (`docs/OPERATIONS.md`), so removing a lane frees nothing until the bin is emptied. Seven lanes were opened and
  removed on the evening of 3 December.
- Each open lane is about 0.85 GB, and its build and pictures add about 0.6 GB.
- Codex's own history file, `C:\Users\kyleb\.codex\thread_history_1.sqlite`, is 8.9 GB.
- The night check of 3 December left 3.8 GB of pictures in the integration folder's `.evidence`.
- Six other Claude worktrees hold about 6 GB between them.

## While this card is open

- No new laptop lane opens: every ready card that needs one names this card in its `needs`. Cards marked
  `cloud: "yes"` are not held, because Codex's cloud uses no room on the laptop.
- A builder with a lane open runs only the checks its card names, and deletes the lane's `dist`, `.qa-dist` and
  `.evidence` for good (not to the Recycle Bin) before the lane is removed.
- Claude runs no lane tier and writes no build to the disk, and merges switched-off cards on their own suites. A
  card that must be proved in a browser waits in review.
- The night check does not start with less than 10 GB free (`tools/full-check.mjs`).

## Done when

C: has 10 GB free. Kyle empties the Recycle Bin, or tells Claude to; Claude then removes this card and the `needs`
that name it.
