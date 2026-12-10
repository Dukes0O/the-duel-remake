# SOUND-CUE-SHEET: sound with a clear role

Status: part 1 of seven, the arcade kit, is ready to merge. The card stays open for the parts after it.

Built by Claude (laptop session, the Sound line, Fable at high effort), 10 December 2026, on `lane/SOUND-CUE-SHEET`,
with `origin/integration/wasteland` merged in. The sheet is `docs/audio/cue-sheet.md`; its section 5 lists the parts.

## Part 1: the arcade kit (`arcade/kit/beeps.js`, `arcade/kit/page.js`)

- **What a game can now write.** `sound(seat, parts, {gap, db, every})` gives a cue one of six seats (alarm, turn,
  reward, own, world, bed). The kit sets its level from the seat, fades the oldest voice when the seat is full, drops a
  play that comes inside the cue's own gap, and lowers music and lesser sounds while an alarm or a turn plays. Parts
  may sound together, a hiss lasts as long as it is asked to and can be dark or bright, every part starts softly, a
  play can be raised in pitch or lowered in level, a cue can repeat while something is true, and a tune of several
  lines loops in time and waits while the game is paused.
- **No game sounds different yet.** Every sound table in the arcade is written the old way, and the kit plays those
  exactly as before: all 64 cues of Hold the Wall, Junk Giant, Raider Run and the cabinet rendered through the old kit
  and the new one are the same, sample for sample (largest difference 0). Each game changes when its own `sounds.js`
  does, in parts 2 and 3.
- **The numbers** (`node tools/test-arcade-sound-kit.mjs`, 45 checks, the kit's own code played offline). Each seat
  peaks within 1.5 dB of its level. Music drops 12 dB under an alarm and is back within 0.3 s of its end. With music,
  a rotor, a gun, world ticks, a climbing chain of stars, a jingle and two hits on the car all at once: peak -8.2 dB,
  -23.8 LUFS, and the hit stands 13.8 dB above everything else as it starts.
- **A fault fixed in the measuring tool** (`tools/audio/offline-web-audio.mjs`): the kit's own level was ignored when
  a go's first sound came later than its first instant, so Raider Run's scripted go was read 19.2 dB too loud. The
  sheet's figures for it are corrected (a go measures -33.6 LUFS, not -14.5; five raiders destroyed at once peak at
  -3.6 dB, not over full scale). Each cue alone, Junk Giant's go and every "how far above the rest" figure were right.
- **The board.** Nine recorded-sound cards for Five Cold Nights (`SOUND-STORY-FIRE` first), every recording CC0 and
  already in the laptop's library. Nothing was downloaded.

## Checks

CHECKS

## What is left

Parts 2 to 7 of the sheet's section 5, each when the Director says its place is free. Nobody has listened to the kit:
that is Kyle's standing choice, and no game plays a seated cue until part 2.
