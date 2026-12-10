Status: ready to merge

- Design settled in the card before code: five optional systems, shared levels, separate choices, old upgrades kept.
- Branch includes POWER-UPS at 940d89501 and integration through ae4d2e03f; never merge or push from this lane.
- Built five systems with five lasting levels, separate driver choices, keyboard/joystick garage controls and equip sound. No card deviations.
- Raider Run rules: 446 checks pass, including memory-only cabinet round trip, old records, every item's five levels, co-op magnets, sound cues and unchanged power-up stacking/reset.
- Checks on 7736a2196: lane --changed --since 28b0386a4 --jobs 4: 24 passed in 853 s; Raider Run 446, arcade contract 604, cabinet 385, core 804, replays 306, combat replays 12, world composition 65 all pass. Extra review-evidence: 889 pass. npm run build: PASS (existing chunk/dynamic-import warnings). First attempt: ffmpeg blocked by sandbox and self-check stopped; both recovered in final checks.
- Independent save review at merge: arcade/games/raider-run/rules.js newProgress, cleanProgress, copyProgress, newGo, applyProgress, begin, stepGarage and keep; main.js inputsFor routes both drivers. Cabinet and storage key unchanged.
- Claude owes arcade-games and a garage look sheet; browser checks cannot run in this sandbox.
- Changed assertions: none. Legacy balance helper disables loadout entry only; new tests prove unconditional garage entry.
- Removed: single-driver-only garage controls and conditional garage entry; no power-up code or assertions removed.
- New names/status: SCATTER GUN; RIG BREAKER; ARMOUR PLATE; STAR MAGNET; HIT SHIELD; STANDARD; THE GARAGE {1|2}UP; HIT SHIELD {hits}; < {item} >; [L{level}] [ON] {BUY {price}|LEVEL UP {price}|EQUIP FREE|FULL}; EQUIPPED; NOT EQUIPPED.
- New effect lines: TWO EXTRA FAN SHOTS; BOSS DAMAGE UP; RAIDER DAMAGE HALVED (one line separated by a semicolon); +20 HEALTH PER LEVEL; +14 STAR REACH PER LEVEL; BLOCK ONE HIT PER LEVEL; OLD UPGRADES STAY ACTIVE.
- New control lines: UP DOWN CHOOSE   LEFT RIGHT BROWSE; I K CHOOSE   J L BROWSE; SPACE: BUY / EQUIP / LEVEL UP / RIDE; U: BUY / EQUIP / LEVEL UP; PLAYER 2: PRESS U TO CHOOSE GEAR. No new spoken lines; equip uses arcade.equip, browsing arcade.move, buying/refusal existing cues.
- Generated build output removed to the Recycle Bin. No runtime code changed after the passing checks; final commit preserves the design in docs/ARCADE.md.
