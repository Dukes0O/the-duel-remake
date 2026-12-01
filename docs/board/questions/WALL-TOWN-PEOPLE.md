# WALL-TOWN-PEOPLE decisions for Claude

- Words: Lug has no never-met greeting, Sump only a new-lad line, Tappet's greeting names an apron.
  Options: invent greetings, omit them, or reuse the page's non-memory words without granting friendship.
  Pick: Lug's work question and Sump's unaware greeting; Tappet's exact never-met line. No memory or rewards change.
- Basket: packing eggs at the home gate is not built yet. Options: treat the remote store as carried, or expose
  `wallTownCargo` for the later packing/trade card and accept the existing carried food tin meanwhile.
  Pick: the named cargo hook plus carried tin; never spend or sell the remote egg store. QA supplies a packed basket.
- Integration: use the existing people part for visit rules and `waitSeconds`; add only the named cargo view hook
  to world-job.js so packed baskets reach it. Reuse threadFootPosition for the physical walk out. No save shape changes.
- Clock: the land clock stops at dark. Keep a visit-local dark elapsed timer for the last song and guard rounds;
  the host accepts `waitUntilDawn` only when wallTown exists. This advances the existing clock to dawn, without
  banking a hearth, granting rewards or changing the save shape. `daySeconds` exposes the host clock to the part.
