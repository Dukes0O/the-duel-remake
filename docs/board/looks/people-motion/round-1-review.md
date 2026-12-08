# PEOPLE-MOTION-STORY, round 1: Claude's review, 8 December 2026

Sheet: [round-1.jpg](round-1.jpg), 469,987 bytes. Four movements, each as six frames from the game camera: first as
the game drew them on 8 December before this card (with `integration/wasteland` merged in), then from this card's
branch. Every picture uses the real bodies, the town's own ground and light, and memory-only storage. The numbers
below come from `tools/test-people-motion.mjs`, run on both versions.

**Verdict: the feet carry the weight, and a carrier stops on both feet with the sack still in her hands. Kept.**

- **Walk, Rell.** Before, her stride was 0.43 of her height, short for her leg, and one ankle bent to 31 degrees, past
  the 30 a body allows. Now each foot stays where it lands until it lifts, her knees point forward, and her stride is
  drawn from her own leg (0.67 to 0.79 of the height across the cast). The walking speed is as it was.
- **Run, Dace.** Before, his legs swung through long arcs with nearly straight knees, and his planted foot slid about
  20 cm for each metre he ran. Now the stride comes from his leg and his speed, the knees bend through each step, and
  there are short moments with both feet off the ground, as in a real run. At his speed the stride reads as a jog, not
  a sprint.
- **Carry a sack and stop, Cinder.** Before, the sack hung behind her back, more than half a metre from her hands, and
  when she stopped she stayed frozen mid-stride with one sole 5 cm off the ground. Now she holds the sack in front of
  her with both hands, and by 0.3 s after stopping she has stepped her feet home and stands on both, still holding
  it. From the side the sack is a tall egg shape between chest and waist, the same sack she carried before.
- **Sitting down, Rell.** Nearly the same before and after. Feet now stay put as a sitter lowers onto the stool,
  where before they slid as much as 35 cm.

**What this sheet does not show.** The Tin Town porter's sack, the child's bucket and the box stand-in are checked by
`tools/test-people-motion.mjs`, not pictured here. The home builders' sheet in
`src/world/open/looks/home-ground-look.js` is still placed from the hand bones, not the palms; it is on the board as
PEOPLE-MOTION-HOME-SHEET.

**Rounds.** One round. A second would only have changed how the run looks at Dace's speed, and that speed is set by
the game, not by this card.
