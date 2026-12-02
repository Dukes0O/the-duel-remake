# Connected story bodies

The [comparison sheet](body-fix-round-1.jpg) covers all 30 figure profiles, Night 1 Clinker and Dot. Each has its source photograph and front, side and back views before and after. These are actual Three.js standing poses rendered in Blender, not browser captures. Cinder is enlarged at the top. Hollis has dialogue but no drawn figure.

Cinder and Jax now have connected heads, one pair of arms, a continuous face and shaped boots. Clinker and Auntie share the repaired body beneath their existing clothes. The Walkers' apparent plates were capped clothing tubes; open, folded hems now overlap the trousers. A follow-up seated Clinker's goggles and scarf against his body and closed the rear waist gaps on Walkers 3 and 5.

The independent visual review inspected all 32 triptychs, then inspected those three follow-up repairs. Resemblance, readability and grounding scored 4/5 throughout; materials and consistency scored 4 except legacy Clinker at 3. No body-connection blocker remains. Clinker's stretched coat texture and flat orange tabs need later outfit polish. Small sheet figures carry lower confidence. Still renders do not establish motion, racing-speed readability, HUD clearance or frame cost; Claude's final in-game verdict remains owed.

The geometry review found and resolved a complete-outfit triangle excess. The final rebuilt exports were checked again: Clinker is 7,948 triangles and six draws; Auntie is 4,468 and five. Every profile retains its previous draw count, so the figure changes add zero draws to the same eight-car scene. Cinder and Jax each use one body draw. The automated figure check inspects loaded, deformed vertices at three standing times: each mesh appears once, boots touch ground, heads meet necks and rendering leaves frozen story state unchanged.

Reproduce: run the `story-bodies.py`, `story-walkers.py`, `open-figures.py` and `open-figures-2.py` Blender recipes. Run `node tools/art/story-people-poses.mjs <folder>/after --body-fix`, then Blender with `tools/blender/story-people-review.py -- <folder>/after --body-fix`. Generate the same `before` folder from the parent assets and renderer. Run `python tools/art/story-people-body-sheet.py <folder>` to retain one JPG below 500 KB.

## Claude's verdict, 2 December 2026: accepted and merged

Judged on the sheet and on each figure's own three views, against the card.

- **Connected bodies: yes.** Every head sits on its neck, no figure shows a second pair of arms, each face is drawn
  once, and the boots are shaped and planted. Cinder and Jax are the clear gains: both now read as the people in their
  photographs.
- **One fault found and fixed at the merge.** A sheet of studio grey filled the gap between Cinder's trouser legs,
  front and back: 790 cm2 of faces from 0.30 to 0.70 m that sampled the photograph's backdrop (130, 120, 112) beside
  trousers at (59, 51, 45). The mask's fill had taken the enclosed gap for cloth. `story-bodies.py` now seeds that gap
  as air; her file was rebuilt (7,400 triangles, one draw) and her panels on the sheet were rendered again.
- **Walker clothing: yes.** Aprons and ponchos hang open at the hem, Rell's coat splits over her legs, and no figure
  holds a plate.
- **Still wrong, on card STORY-PEOPLE-OUTFITS.** Auntie Solder is drawn on Clinker's bearded body with a board hung in
  front of her legs and a block over her head. Dot is drawn as a bearded man in a poncho. Away from Night 1, Clinker
  wears four flat boards with orange blocks. Walker 1's bedroll stands straight out of her back. All four were there
  before this card and are plainer now that the bodies are right.
