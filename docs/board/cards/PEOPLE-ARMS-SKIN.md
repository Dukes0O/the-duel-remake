# PEOPLE-ARMS-SKIN

The short board entry controls current state, ownership, dependencies and locks.

**02:02, 6 December 2026 (Claude): the merge check passed, so only Kyle's yes is left.** On `c/arms-skin` at
`c1d3bda95` merged with `integration/wasteland` at `7fe02f8f3` (with the Ash Men): the guards,
`test-first-person-gear`, `test-people-bodies`, `people-stand` and the build. If `integration/wasteland` has moved
by the time Kyle answers, the merge is redone and `people-stand` with the gear suite runs again on the result.

**01:45, 6 December 2026 (Claude): the round is built and waits for Kyle's yes (`c1d3bda95` on `c/arms-skin`).** Each
of the eight hands has one even skin tone in its person's face colour, a plain fingerless leather glove that ends in a
clean ring on each finger, and the wrist piece read from the crew photographs; Rook keeps his cream linen wrap. The
card's checks, `people-stand` and the older hand suites passed on the final files. Kyle has the pictures
(`armsodessa.jpg`, `armsrook.jpg` and the close sheet of all eight). Claude merges on his yes; until then the hands
stay out of the release. Still short, for a later card: the pale gloves of Rook, Cinder, Dune and Jax, Dune's forearm
strap, and zigzag edges at the wrist.

**Kyle, 5 December 2026, 23:20, on the merged first-person hands:** "these are totally discoloured. is it supposed to
be a glove? the skin colour looks like a skin condition! there must be one more round on the arms/hands that fixes the
colour." Claude accepted PEOPLE-REBUILD-ARMS (`564e95192`) on the shape of the hands and judged colour only as an
average within 15 of the body in the same light; that average hid what the skin looks like up close. This card is
that one more round. **Builder:** Claude, tonight (Kyle: Codex's new cards may go to Claude for this night).

## What is wrong (read from `odessa.glb`, the same in all eight)

Each hand file has one material, "<name> skin and glove", with three pictures: `-arms-skin`, `-arms-fabric-relief`
and `-arms-finish`. In `-arms-skin`:

1. **The hand's skin is a bake of the base body in overlapping patches.** Hard-edged polygons of lighter and darker
   brown cross the back of the hand and the fingers, so the bare hand looks blotched.
2. **The bare forearm is a photograph enlarged about thirty times.** The "bare forearm" box on each crew photograph
   (`tools/blender/people-arm-colours.json`, region `wrap`) is about 11 by 11 dots. Stretched over the forearm, it
   shows as pale and grey zigzag blocks, which is what Kyle read as a skin condition.
3. **The glove tile is the same kind of enlargement**, a blur of brown with no leather in it.

The sleeve cloth (the orange tiles) is drawn at the atlas size and is not part of this round.

## Settled before the code

- **Skin is one even tone per person, drawn at the atlas size.** Take the colour from the person's rebuilt body (the
  face and hands of their `people` model) under the game's lights, as `docs/ART_LINE.md` says for sleeves and gloves.
  Draw soft darkening into the knuckle creases, between the fingers and at the wrist, faint nails a little paler than
  the skin, and a fine grain no larger than a pore at the screen's size. No hard edge anywhere on bare skin, no patch
  from a bake, no dot of an enlarged photograph. Code-drawn (in Blender's shader nodes or a script that paints the
  atlas) first; a CC0 skin texture at its full size, tinted, only if code-drawn reads as plastic.
- **A glove only where the photograph shows one.** Look at each person's crew photograph at full size. Where the hand
  is gloved, draw one plain worn leather glove in the photograph's colour: grain, creases at the knuckles, a paler
  wear on the palm and fingertips, a clean edge at the cuff. Where the photograph is not clear, the hand is bare. Write
  each person's answer (bare, glove, fingerless glove) in a table on this card.
- **A cloth wrap only where the photograph shows one**, drawn as strips of cloth with a visible weave in the
  photograph's colour, never the enlarged photograph itself.
- **Nothing else changes:** the shape of the hands, the grip, the sleeve, the file sizes within 10 percent, and every
  check from PEOPLE-REBUILD-ARMS stay as they are.

## Checks

1. A new check, seen failing on today's eight files first: in each `-arms-skin` picture, the skin area holds no hard
   edge (for example, no step in brightness of more than a set amount between neighbouring dots inside the skin mask,
   and no run of identical 8 by 8 blocks), and its average colour is within 15 of the rebuilt body's skin in the same
   light. Put it beside the existing arm checks (`tools/test-first-person-gear.mjs` or `tools/test-blender-output.mjs`).
2. The guards, `test-first-person-gear`, `test-first-person-polish`, `test-people-bodies`, `test-blender-output`,
   `test-runtime-art-sources`, the `people-stand` scenario and the build.
3. **Pictures for Kyle, at the game's own size, not sheet cells.** For each of the eight: one 1280 by 720 frame of
   the hand round the hammer and one round the ember pot, today beside rebuilt, plus one close crop of the back of the
   hand at twice its size. Replace the eight sheets in `docs/board/looks/people-trial/` with the new ones.

Kyle judges the colour. Claude sends him the pictures before the merge.
