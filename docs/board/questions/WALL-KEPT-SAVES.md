# WALL-KEPT-SAVES round 2

- Startup call: duplicate the budget backup expression in tests, or export a named function used by main and tests. Pick: export `backupBeforeOriginBudget` from career-backup; keep the startup order unchanged.
- Old baskets: enable all old-record trade writes, or save only the basket after an explicit gate pack/unpack. Pick: only the basket, following Claude's ruling; automatic writes remain disabled.
- Store checks: add a runtime dependency, or use a small memory-only IndexedDB stand-in. Pick: a shared test fixture with add collisions, cursor reads/errors and transaction completion; no runtime dependency.
