# STORY-TALK-LOOK

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Astra: look and interface). Kyle, 29 November 2026, on Claude's four drafts: "I pick option A, the riveted
tin plate for regular talking and I pick option C, the salvaged radio set for over the radio." Today's speech bubbles
(`src/story/talk-view.css`) are plain rounded paper shapes with a tail, closer to a comic than the RPG style of the
story's choices. This changes the look of the released game's Night One, so it keeps the lane tier, the story browser
scenarios and Claude's look; it changes no rule, save or line.

## Design, settled by Claude before code

The drafts Kyle chose are drawn in code (CSS and inline SVG), and the game draws them the same way: no image files for
the panels.

**A. Riveted tin plate, for people talking face to face** (`.story-speech`):
- A grey steel plate (#7d8186 family), a 3 px dark frame, a code-made grain (SVG `feTurbulence`, as in the draft), one
  rust streak below a rivet, rivets in the top corners, and a yellow hazard stripe along the bottom edge.
- The speaker's name on a dark stencilled name plate set into the top edge, in a stencil face (Black Ops One), gold on
  near-black; the words in a typewriter face (Special Elite), near-black on the steel.
- It still stands over the speaker in the 3D scene, as today, so the player sees who is talking; the tail becomes a
  short bent tin tab pointing at the speaker. No portrait slot until portrait art exists (a later card).
- The thought clouds and answer choices (`.story-cloud`, `.story-options`, `.story-thoughts`) become small tin tabs
  of the same family: the focused or weighed one dark with a "›" mark, the others mid-grey; the `weighing` state keeps
  its amber. The inner voice and the controls follow the same steel; the stocks counters stay as they are.

**C. Salvaged radio set, for voices on the radio** (`.story-speech.radio`, every line that today uses it):
- A dark green screen (#0e2414) in a dented olive case with a darker outline, scan lines across it, the caller's name in
  the CRT face (VT323) in yellow-green ("DECK TOWN / AFTERNOON WATCH"), the words in bright green.
- Radio choices, where a radio line offers them, as numbered green tabs ("[1] ...").

**Fonts.** The three faces ship with the game, so nothing is fetched while playing (no network requests): Black Ops One
and VT323 (SIL Open Font License) and Special Elite (Apache License 2.0), taken from the official Google Fonts
repository, as `woff2` in `public/assets/fonts/` with their licence files and a `CREDITS.md`, loaded by `@font-face` in the
story's stylesheet. Each falls back to a plain system face if it fails to load.

**Readable first** (playability): the words keep today's size or larger, contrast at least 7 to 1 on the steel and the
screen, and every line of the existing scenes still fits its plate at 1280 by 720 and 1920 by 1080 on the laptop. Nothing
for small screens.

## Checks

- `tools/test-story-talk.mjs` and `tools/test-night-2-scenario.mjs`, every suite and browser scenario naming
  `story-speech`, `story-talk` or the radio style (search `tools/`), the lane tier and `npm run build`.
- One sheet `docs/board/looks/story-talk/round-1.jpg` (500 KB at most) with its note `round-1-review.md`: today's bubbles
  beside the new plates in Night One, Night Two, a radio line and a choice of answers, at both window sizes. Claude
  judges it and drives a scene by hand. No frame check.

## Claude answers

**29 November 2026, the Night One comparison** (the questions file): approved. Night One is not built yet (STORY-NIGHT-1
is building it now in another lane, through the talk view you are restyling), so show its written words in a clearly
labelled talk-view specimen beside real Night Two talk, a radio line and a choice of answers. Change no dialogue or rule.

**29 November 2026, font bytes and the scenario area** (the questions file, commit `3e9548a30`): both approved. Mark
`public/assets/fonts/*.woff2 binary` in `.gitattributes` and stage the original bytes again; register the `story-talk`
prefix in the story area of `tools/run-browser-scenarios.mjs`. No assertion changes.
