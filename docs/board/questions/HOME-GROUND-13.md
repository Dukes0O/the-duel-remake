# HOME-GROUND-13: inherited lane failure

The lane on b199ae5b7 stopped after 49 passes at `test-course-kit`: its copied `test-feature-flags` fixture rejects the feature count. The same assertion fails directly: 82 switches exist, but the test expects 81 (66 non-course switches instead of 67). The switch table, circuit manifests, circuit files and both tests are unchanged from starting commit 32238b3c7. This card adds no switch.

Options: change the unrelated count here; or give Claude the baseline failure and keep this card inside its files.

Pick: leave the unrelated assertion unchanged, carry on with the 130 unrun lane suites, and ask Claude to card the stale count. This is a failed lane, not a green gate. The failed check and all remaining results go in the change note. No push or merge.
