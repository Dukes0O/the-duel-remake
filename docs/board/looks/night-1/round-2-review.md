# NIGHT-1-LOOK-2: round 2

Builder review, 30 November 2026, on `b17fce4b9`. Claude's verdict remains due.
The 204,838-byte sheet shows only the Night 1 result, at Performance and High, at 1280 by 720.
The memory-only browser run passed on private port 28891: two captures, no warnings or errors.
Both settled views show the whole result and Continue button, with no talk plate above or behind the panel.
The scenario starts with one visible plate, finds zero while the result shows, then finds that plate again on closing.
Serialized race and story state are identical before showing and after closing the result in both qualities.
A CSS rule reads whether the Night 1 result is present. It hides the talk layer without ending the conversation.
Builder scores: resemblance 4/5, readability 5/5, grounding 4/5, scene consistency 4/5. Frame cost is not scored (AGENTS 9).
No remaining difference within this card's result-panel scope; no new art asset or sound event.
The first sandboxed Chrome launch closed before the scenario began. The first successful capture exposed an unfinished
Performance background; the scenario now waits for visual readiness and shader warmup after staging the view.
Rebuild: `node tools/browser-harness.mjs scenario night-1-look --output-dir .evidence/2026-11-30/NIGHT-1-LOOK-2`.
Sheet: `python tools/art/night-1-sheet.py --round 2 --captures .evidence/2026-11-30/NIGHT-1-LOOK-2`.
Raw evidence was removed after builder review. This is a frozen look, not a completion drive or frame-time result.
