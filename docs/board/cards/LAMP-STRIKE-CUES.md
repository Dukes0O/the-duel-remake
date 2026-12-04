# LAMP-STRIKE-CUES

The short board entry controls current state, ownership, dependencies and locks.

**Builder:** Codex, model Sol. **Cloud:** yes: the work is in the fight rule's result, the screen's lines and their
tests. A cloud cannot run a browser: list those checks under "For Claude to run".
**Order:** can start now. `FIGHT-NIGHT-2` copies this fight to Night 2 and needs this card first, so that the cues are
copied with it.
**Design:** Kyle's own try of Night 1's lamp on 4 December 2026 (`LAMP-TRY`). The fight rule is
`src/world/jobs/foot-fight-rule.js`; the men are drawn by `src/world/brand-ash-view.js`; the lines and bars are in
`src/world/world-hud.js`.

**For Codex's cloud:** build on `codex/lamp-strike-cues` from `origin/integration/wasteland` and open a pull request
into `integration/wasteland` (`docs/CODEX_PLAYBOOK.md` section 15).

## What Kyle found (4 December 2026)

"With the guy at the post, the second guy, I kept lighting the lamp without being able to strike him. I didn't
realize I was too far away from him. But the third time I tried this, when I got close enough, I could hit him. And I
took a handful of smacks and he went down. I don't even remember if he had a damage bar. Maybe there was. There were a
couple of bars on the right. One was for the dawn, and the other one was for how much time I have left burning on my
rod."

The numbers behind it, measured by Claude in `LAMP-PLAY`: the lamp lights from about 3.2 m, the brand reaches 1.75 m
(`brand.reach`), and the smotherer stands about 0.8 m from the lamp. A player who stops where the lamp starts to light
is between 2.4 m and 4 m from him, so every swing from there passes through air and nothing on the screen says so.
No Ash Man shows how much health he has left.

## What to build

1. **A swing that reaches nobody says why.** When the player swings and the swing lands on no one, and a standing Ash
   Man is in front of the player (inside the brand's arc) within 5 m, the prompt line shows for two seconds:
   "Too far. Step closer to strike." The rule's result carries the reason (for example `missed: 'far'`), and the
   screen only shows it. A swing with no man in front shows nothing new. A man behind a wall or a post that stops
   the swing shows "Something is in the way." The test for "would this swing land" is the rule's own
   (`canUseFrom`, `brand.reach`, `brand.halfArc`), read once, so the line can never disagree with the blow.
2. **The aiming mark shows when a swing will land.** While a standing Ash Man is inside the brand's reach and arc,
   the mark in the middle of the screen changes to its striking shape (larger and in the brand's orange). Outside
   reach it is the plain mark. No words, no sound.
3. **A man's health is shown once he matters.** A short bar is drawn over the head of each Ash Man who has been
   struck, or who stands within 6 m of the player: his health over his kind's full health (`kinds[kind].health`).
   It goes when he falls. It is drawn in the scene above the man, not among the bars on the right, so the DAWN and
   BRAND bars keep their corner. It reads against the night sky and against a lit wall.
4. **Being badly hurt is said in time.** Kyle: "I took a bunch of damage, then I'm like, whoa, gotta put an end to
   this. But it was too late." He liked the choice between going back to the hearth and staying to fight, and called
   it "a decision that I didn't realize I was making". Say in the change note what shows the player's own health
   during the fight today. When that health first falls below 40, the prompt line shows for three seconds: "You are
   badly hurt. The hearth will warm you." It shows again only after the health has been above 60.
5. **The other nights get it free.** The cues come from the rule's result and the shared view, with no Night 1 name
   in them, so `FIGHT-NIGHT-2` and the fights after it show them without more work.

## Not in this card

Every number of the fight (reach, damage, health, the 90 seconds, the smothering time): none changes. Lighting the
lamp again from the ring, out of the smotherer's reach, stays as it is; Kyle on 4 December 2026: "I think that's a
fine thing to leave in." How a struck man falls is in `PEOPLE-REBUILD-ASH-MEN`. No new sound event.

## Checks

`test-night-1`, `test-everburn-job2`, `test-controls-help`, every older suite that names a file this card changes
(`git grep -l` in `tools/`). This card is behind `story-choices` (rule 23): run these, the four guards once and
`npm run build`. Never run `test-night-1-easy` or `test-everburn-easy` whole. New tests, written to fail first: a
swing from 3 m at a standing smotherer returns the far reason and hurts no one; the same swing from 1.5 m lands and
returns no reason; a swing with a post between returns the blocked reason; the striking mark is on exactly when a
swing would land, at 1.7 m and 1.8 m and at the arc's edge; the bar's value follows three blows and the bar is gone
when the man is down; replay fingerprints unchanged. Change no older assertion unless this card changed what is
true, and list each one in the change note.

**For Claude to run:** the browser scenario `look-night-1-lamp` with a picture of each cue, and by hand one swing from
3 m, one from 1.5 m and a smotherer taken down, on Easy.
