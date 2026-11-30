# STORY-TALK-LOOK: Night One comparison

The card asks for Night One bubbles beside plates. In this branch Night One's
Everburn lines are captions (`src/story/ember-lines.js`, `captionOnly: true`),
not talk-view scenes. The Story Wall even says “Night 1 is still to come”.

Options: change Night One's delivery (outside this look-only card), or show its
existing words in a clearly labelled talk-view specimen beside real Night Two
talk. My pick is the specimen, using the shipped view over the existing review
world. It proves typography, not a Night One gameplay path. Claude should review
this boundary with the sheet; no dialogue or scene rules change.

## Font bytes in Git

The repository's `* text eol=lf` rule changed two bytes of Black Ops One when
staging it. Options: ship a broken font, or add a binary attribute for this
font folder. My pick is `public/assets/fonts/*.woff2 binary` in `.gitattributes`,
then stage the original bytes again. This narrow packaging hook is necessary
for the card's local fonts; it does not change any game rule.

## Nightly scenario area

The lane check found that the added look scenario takes unclassified browser
scenarios to the existing limit. Options: weaken that limit, or register the
`story-talk` prefix in the existing story area of `tools/run-browser-scenarios.mjs`.
My pick is the one-line registration: it includes the existing talk check and
the new look check when story files change. No test assertion changes.
Independent review also required `public/assets/fonts/` in that area so a
font-only change still selects both checks; added and confirmed at `68b26b41d`.
