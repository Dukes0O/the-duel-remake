# BOWL-INSANE-MODE

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 5 December 2026: "Ultimately, I think that should actually be built with a toggle for insane mode ... that's
really over the top, that stuff. And we don't need that in every time the show night is played. So I think we'll build
it, but it needs to show up in a separate mode that can be toggled on." On 8 December he asked for insane mode to be
built now (`BOWL-SHOW-3`).

## Settled (Claude, 8 December 2026)

1. Insane mode is one switch on the Show Night screen, beside the list of nights: INSANE MODE, off until the player
   turns it on. Every player who can open Show Night can turn it on. Nothing unlocks it.
2. The choice is remembered for each player in the profile's Show Night record (`profile.bowl`, through
   `src/bowl/bowl-save.js`), so Gratian turns it on once. That changes the save's shape, so this card holds
   `save-shape` and gets one independent review before it merges. A save without the field reads as off.
3. With the switch off, Show Night plays exactly as it does today, and every Show Night suite and replay stays the
   same. With it on, the later cards add the tow (`BOWL-TOW`), the aimed missile (`BOWL-MISSILE`), the replay of a hit
   (`BOWL-REPLAY`) and fireworks after a won night (`BOWL-FIREWORKS`). This card adds the switch and the one question
   every later card asks, and nothing else.
4. A score made in insane mode goes on the Show Night board with a small mark beside it, so the two kinds stay apart.
   The builder settles the mark's look on this card.
5. The mode sits behind a dev switch, `bowl-insane`, so the released game shows no INSANE MODE switch until Claude has
   played every part by hand and Kyle has tried it (`BOWL-SHOW-3`).
6. The switch is reached and changed with the menu's own buttons, as every other choice on that screen is, so it works
   from the keyboard and mouse and from the wheel and joystick.

## Settled further by the builder (Claude, 8 December 2026, before code)

- **The one question.** `insaneNight(state)` in `src/bowl/bowl-insane.js`. A night, a Turn Show go and Trick School take
  the choice as they start and carry it in `state.bowlNight.insane`, so a race replays from its seed and inputs. It is
  true only when the `bowl-insane` switch and the player's choice are both on. Nothing else reads the profile.
- **A Turn Show** plays the same way for everyone: it takes the choice of the player who sets it up, and its setup
  screen says when insane mode is on.
- **Records stay apart.** An insane run's best scores go into `bowl.insaneScores` and never into `bowl.bestScores`, so
  an insane score can never replace an ordinary record. Nights won, trophies and purses are the same in both: a night
  won in insane mode is won, and pays once as before.
- **The mark.** The shared board keeps its ordinary ranking as it is. When anybody has an insane score for the tab
  shown, a second list headed INSANE MODE follows, ranked on its own, with a small orange bolt beside each score. The
  board file gains an optional `insane` list per player; a board with none is written as before.

## Checks

The four guards; every `tools/test-bowl-*.mjs` suite and `test-show-board`; `test-feature-flags` and
`test-preview-launcher` (a new switch); the career copy suites that read `profile.bowl`; the scenes `bowl-night-pay`,
`bowl-turns` and `menus-by-wheel-rest`; `npm run build`. New cases: with the switch off a night plays as before; the
choice survives a reload in memory-only storage; an old save reads as off.
