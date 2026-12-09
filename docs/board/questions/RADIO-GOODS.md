# RADIO-GOODS: questions, with Claude's picks

Asked by Claude on 9 December 2026 while settling the card's design. Each pick is built; the director may change it.

## 1. The sound names

The card names the cues `open.trade.crack`, `open.trade.splat` and `open.trade.drum.burst`. The director's change of 9
December puts each radio card's aliases in `src/world/radio/sounds/<card>.js`, and only RADIO-SOUNDS-WIRE puts them in
the sound bank. The open land's audio suite (`tools/test-p4-audio.mjs`) requires every quoted `open.*` cue under
`src/world/open/` to be in the bank, so `open.trade.*` cues would fail it until the wire card.

- **A. Name the radio's cues `radio.*` (`radio.trade.crack` and so on).** The open land's checks stay as they are, and
  RADIO-SOUNDS-WIRE registers the `radio.*` aliases with their own checks. (Picked.)
- B. Keep `open.trade.*` and quote the names only under `src/world/radio/`, which the audio suite does not read. The
  wire card would then have to widen that suite.

The fight lane may want the same prefix for RADIO-HOLDOUT-RULE.

## 2. Dace's pickup

The card gives Dace's old pickup a room of four, but the pickup is a drawn prop (`looks/dace-pickup-look.js`), not a
vehicle a player can drive.

- **A. Keep its room of four in the goods' content file and carry nothing in it until a card makes it drivable.**
  (Picked.)
- B. Make the pickup drivable here, which is a vehicle card of its own.

## 3. Where water is filled

The card says "the tank pump". The pump stands on the well; the litres are kept by the tank.

- **A. Fill at a finished tank, within its reach of 8 m, from the tank's litres.** (Picked.)
- B. Fill at the well's pump, from the tank it feeds.
