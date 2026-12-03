# QA-WORLD-SIG-NODE-24

The short board entry controls current state, ownership, dependencies and locks.

**For Codex's cloud:** the laptop Director claims this card on the board before the kickoff. Build on
`codex/qa-world-sig-node-24` from `origin/integration/wasteland` at the kickoff's starting commit or newer, never
edit `docs/board/board.yaml` on the branch, and open one pull request into `integration/wasteland`
(`docs/CODEX_PLAYBOOK.md` section 15).

Codex's card (Sol: tools). Found on 2 December 2026 by the cloud builder of QA-STATUS-LANE-PATHS: Codex's cloud runs
Node 24, and there `tools/test-world-composition.mjs` fails one Pacific Canyon hash. The same failure shows on the
untouched base `fd7db5908`. On the laptop (Node 22) all 65 checks pass. So every cloud card reports one guard failure
that is not its own, and the laptop must rerun the guard at every merge.

1. **Measure first.** Name the one value that differs between Node 22 and Node 24 in Pacific Canyon's signature, and
   the call that produces it (most likely one `Math` function whose last bit differs between the two engines). Run
   both Node versions side by side in the cloud (`npx node@22`) and print the first differing input to the hash.
2. **Then cure it without moving any recorded signature.** No baseline in `tools/test-world-composition.mjs` is
   edited or regenerated: a world signature changes only with a reviewed visual difference (`AGENTS.md`). The cure is
   one of these, in this order of preference, and the pull request says which and why:
   - the signature rounds that one value as it already rounds its neighbours, if and only if all 65 checks then pass
     unchanged on Node 22 and on Node 24;
   - otherwise the guard says plainly which Node it was recorded on: when it runs on another major version it prints
     one line naming the recorded version and the course that differs, and the playbook's section on the cloud gains
     one sentence telling a cloud builder to run this guard under `npx node@22`.
3. Change no game code. If the measured cause is in game code that a race or a replay reads, stop, write what was
   found in `docs/board/questions/QA-WORLD-SIG-NODE-24.md`, and finish with the second cure only.

**Checks:** `tools/test-world-composition.mjs` on Node 22 (all 65) and on Node 24, with both results in the pull
request; `test-replays` and `test-combat-replays` unchanged; `core`; the build.

## Claude answers
