# APP-PROFILE-STORE

The short board entry controls current state, ownership, dependencies and locks.

**For Codex's cloud** (Kyle, 1 December 2026): build on `codex/app-profile-store` from `origin/integration/wasteland`
and open a pull request into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15). List the browser scenarios
and laptop-only checks under "For Claude to run"; Claude runs them at the merge.

Codex's card (Sol: rules, no screens). The third of three cards on `src/app.js`, after APP-SPLIT-LESSONS. It takes the
part of `App` that reads and writes the players' saved record and puts it in one file that can be tested alone.

**This card touches the code that saves a player's progress.** It changes no save's shape and nothing a player can see.
Rule 23 does not apply. Before the merge it gets the lane tier, one independent review and the save check (rules 6 and
17); Claude arranges both. **If any question about a save comes up, stop:** write it to
`docs/board/questions/APP-PROFILE-STORE.md`, push, and do not carry on with a pick (playbook section 15).

## Keep it narrow

The store owns three things and no more: the durable read, the write, and the owner record used to check a retry. The
modes keep every decision: whether a result earns pay, whether a retry belongs to the current run, and what the player
is shown. So all of this **stays in `App`**: every `_settle…` method (`_settleArenaResult` also fills in the result the
player sees and reports story outcomes), `_fuelSettlementRetry`, `_warlordSettlementRetry`, and the fields `players`,
`player`, `profile` and `profileSaved`, which hundreds of lines read.

## What moves

To a new file, `src/profile-store.js`, as plain functions with no state of their own in this card:

1. **The durable read:** `validWarlordRegistry` and `readWarlordRegistry` (lines 128 to 157). Its three answers stay
   three: `absent` (nothing saved yet), `invalid` (something saved that cannot be trusted) and `ready`. `absent` and
   `invalid` are never merged into one.
2. **The owner record:** making the snapshot (`{ownerId, snapshot}`, as `_rememberWarlordOwner` does at line 1324) and
   checking it (`gasSaveOwnerMatches`, line 158).
3. **The write:** the body of `_saveProfile` (line 1295). The function takes what it needs (the session's players, the
   active player's id, the profile, whether this is a retry, the gas-run owner record) and returns what `App` then
   assigns (the players, whether the save succeeded, whether the gas-run owner is cleared). It never reads or sets a
   field on `App`.

## The boundary, settled

- **`app._saveProfile()` stays,** with the same result, as a few lines that call the store and assign what comes back.
  273 files under `tools/` call it to save their set-up, and four replace it; none of them changes.
- **`_rememberWarlordOwner()` and `_adoptWarlordRegistry()` stay on `App`** as the places that set `App`'s fields.
- **`_warlordVerifiedOwner` and `_gasSaveOwner` stay fields on `App`.** `tools/test-arena-fuel-run.mjs` lines 531 and
  532 read `_warlordVerifiedOwner`, `_fuelSettlementRetry` and `_warlordSettlementRetry` and is not edited.
- **The behaviour on failure is the point of the card, so it is kept exactly:**
  - a write that fails leaves `profileSaved` false and the session's progress in memory;
  - a retry never writes over durable data it could not prove (`invalid` keeps `profileSaved` false and writes nothing);
  - a retry for a gas run saves only when the durable owner still matches the recorded snapshot, and clears the record
    only after that save succeeds;
  - a normal save keeps players that another tab added or changed, and a retry keeps the session's copy of the active
    player.
- **The store reads storage through a parameter** that defaults to `globalThis.localStorage`, so the new suite needs no
  page. It adds no storage key and changes no key's contents.

## Acceptance

- For every fixture in `tools/fixtures/saves/`, the text written under the players' key is character for character
  what integration writes today.
- The replay fingerprints and the world signatures are unchanged.
- No assertion changes anywhere.
- `src/profile-store.js` imports nothing from `src/app.js` and nothing that draws or plays sound.

**Checks:** one new suite, `tools/test-profile-store.mjs`, on memory-only storage: the three read answers; each of the
four failure rules above; the fixtures written unchanged. The older suites that cover the same ground, unedited:
`test-warlord-settlement`, `test-arena-settlement`, `test-arena-fuel-run`, `test-run-gas`, `test-save-fixtures`,
`test-progression-integration` and `test-profile-damaged-fields`. Then the lane tier once
(`node tools/run-tests.mjs --tier lane --changed --jobs 4 --keep-going`) and `npm run build`. For Claude to run:
`test-drive-through`, the scenarios `warlord-reward`, `arena-fuel-run`, `run-gas` and `wasteland-career`, the
independent review and the save check. `src/app.js` is a shared file, so the night after the merge is a full one (rule
13). No real player's save is read, written or reset: QA uses memory-only storage. Adds no game event, so no sound cue.

**Removed:** `validWarlordRegistry`, `readWarlordRegistry`, `gasSaveOwnerMatches` and the body of `_saveProfile` in
`src/app.js`, replaced by `src/profile-store.js` in this change. Expect about 60 fewer lines in `src/app.js`; this card
is for a save path that can be tested alone, not for the line count.

**Where the design lives after the card:** one line in `docs/ARCHITECTURE.md`, "Ownership" table: what
`src/profile-store.js` owns, and that settlement stays with each mode.

## Claude answers
**2 December 2026, after APP-SPLIT-BOWL merged.** Two things from that card touch this one. `App` now hands the Bowl
controller `readWarlordRegistry` under the name `readDurablePlayers`: when the function moves to the store, the host
passes the store's function, and nothing in `src/bowl/bowl-controller.js` changes. `App._saveBowlProgress` (the Bowl's
own write of a secret or a school record) stays on `App` exactly as it is; it is not part of this card.
