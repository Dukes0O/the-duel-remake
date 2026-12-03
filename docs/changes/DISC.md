# Discovery audits — Order 7

Repository hygiene checks active change notes against the board, rejects retained completed cards, and caps decisions at 140 lines and the run log at 400. Only the six named legacy notes are exempt.
**Removed** five completed card files: CAREER-GRANT, DEEP-ART-SRC, FREESTYLE-MOUNTAINS, HELI-EDGE and LAB-CLASSROOM. CAREER-GRANT-REMOVE still tracks the one-time grant. The Deep catalogue and accepted review keep the art provenance.
Current Lab, helicopter and freestyle rules live in their design guides. The Lab comments link there. The Deep Blender recipe checks that its own checkout is the requested root before writing.
New throwaway fixtures prove the six exceptions, exact ID matching, completed cards, inclusive line limits, and blank or unterminated lines. Existing assertions and replay pins were kept.
Base `dc3e5d4fd`, verified implementation tree `ec8bf0590c`. Board 565/565, hygiene passed, fixture suite 226/226, changed lane 52/52, production build and independent review passed. Race and combat replay fingerprints and world signatures matched. Native Deep inspection accepted its own checkout and rejected another root before writing.
