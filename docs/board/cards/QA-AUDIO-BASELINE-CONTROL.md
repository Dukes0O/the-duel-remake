# QA-AUDIO-BASELINE-CONTROL

Low priority: the original native audio-baseline on76826758 first fails only the existing repeated legacy compressor control (race repeatPeak0.0000164806842804 > unchanged0.000002); pre-mastering controls and all four shorter cases pass. One same-source rerun passes all5cases, maxrepeat/pre-mastering0.0000002384185791. Runtimeaudio, samples, baselinecf72d9c, case scheduling and limits were unchanged. Cause is unproved; this is an unreliable check under AGENTSrule3 and does not hold feature merges.

Use the existing recipe and native report, at most30minutes per diagnosis. Do not alter mastering, sound, waveform, assertions, tolerances or timeouts, and do not add machinery. Existing note records both actual receipts. Evidence: .evidence/2026-10-14/QA-BROWSER-SWEEP/runtime-76826758/audio-baseline and audio-baseline-rerun. No job starts with this card creation.

## Removed

None. Keep both actual packets for the bounded follow-up.

## Claude answers

Night check of 3 December 2026 (Claude): **the cause is in the check, not the game or the load.** The control renders
the old sound engine twice in one offline context and compares the two after the old engine's limiter. It failed on 8
of the 14 nights it ran since 24 October and passed on the others, with no pattern by load. On 3 December it failed at
night (race case 0.000022009015083312988) and again alone on an idle laptop at 09:47 (race case
0.000016480684280395508, the very value of 14 October). Before the limiter the two copies agree to 0.00000024 or
better on every case, every time. So the copies differ only by float rounding (one or two steps of the last digit,
which Chrome's mixing order does not fix), and on the loudest case the limiter sometimes turns that into one of a few
fixed larger values. The judged comparison is already the one before the limiter, with the same 0.000002 limit; the
final output is informational only (the scenario's own header).

Proposed cure, for one independent review before anyone builds it: the repeat control checks the signal that is judged
(`beforeLimiterControl` against the unchanged 0.000002), and the final-output repeat stays in the written report as
information, like the final-output difference. Until that review agrees, nothing in the check changes and it is on
the standing list (`docs/board/checks/standing-failures.json`).

QA-AUDIO-SWEEP, 27 November 2026, `edad56dd0`: **still open**. Existing `audio-baseline` run `baseline-1` passed all five cases (private port 27047, memory-only, no browser errors); maximum repeat difference 0.000001773238182067871 is below the unchanged 0.000002 limit. One other heavy test job was running. This offline compressor control has no live recorder; the clean run does not establish the old failure's cause or a sample-witness cure. No baseline code or limit changed.
