# HOME-SOUND

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol), behind `home-ground`: every Home Ground sound cue registered with a chosen sound, so the ground is no
longer silent. Steps 1 to 9 named about seventy cues (`home.*`: hens, eggs, hammering, building stages, the gate, raids,
the tower, loot, the drill and pump, the tank, beds and greenhouse, power foods, the digger, the crew and folk, the
order board, the Timber Road and the Sawpit's ambience) and play them by name; only the five drill aliases are
registered. Kyle's direction of 28 November ("keep cooking"); it runs beside the Home Ground fix cards because it
touches only the sound bank and its catalog, not the Home Ground files.

## Design, settled by Claude before code

- **Where:** register each `home.*` cue in `src/sound-bank.js` behind the `home-ground` switch, as HOME-GROUND-5 did for
  the drill. Find every cue the Home Ground code plays (search `src/world/open` and `src/arena/modes/home-ground.js` for
  `HOME_CUES` and `home.`), and list them in the change note with the sound each got.
- **Which sound:** reuse first. An existing cue or recipe that is the right sound gets an alias (a hammer strike, a door,
  a crate, a bike, a buggy's ram, a rocket, an engine). Library sounds come in as recipes in `tools/audio/catalog.json`,
  with their credits, never as new files in the repository unless the game loads them. Code-made tones only where they
  suit (a bell on the board, a soft pop for a pot ripening). Real and gritty: hens that sound like hens, tin that sounds
  like tin.
- **How loud and how often:** the sound bank's existing groups and levels; a cue that repeats (the hammer, hens clucking,
  the drill's grind) never stacks into noise, using the bank's existing repeat limits.
- **Listening:** Claude listens in a batch drive after the merge and swaps anything that sounds wrong; Kyle does not
  listen first (his standing rule for voice and sound).
- **Not this card:** Bowl and open-Scablands story cues (BOWL-SOUND, OPEN-SOUND stay as they are).

## Checks

The suite that names the sound bank (`tools/test-p4-audio.mjs`: new cues are left out of the historical hash, as for every
earlier feature, and each new alias is checked against its source), `tools/test-home-ground.mjs`, the rule 23 guards and
`npm run build`. A memory-only browser run of `open-home-ground` with no audio error.

## Claude answers

## Implementation handoff

- 85 names registered; full sound table in `docs/HOME_GROUND.md` section 16 and checks in `docs/changes/HOME-SOUND.md`.
- Written assertion review requested: P4's historical projection excludes only these declared Home Ground names,
  including building/crop metadata and the three foot cues; both historical hashes stay unchanged. The five drill
  aliases keep their recipes and now require one voice. New checks cover native playback, PCM, credits and repeat limits.
- The lane's Deep-loader failure was fixed by reusing the existing ford splash; its assertion stays unchanged.
- The browser route timed out at `promptStarts` with zero browser/audio errors; see `docs/board/questions/HOME-SOUND.md`.
  Claude's completed route, listening drive and independent code/assertion review remain due.
