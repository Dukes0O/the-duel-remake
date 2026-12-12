# The art line: what works and what to watch for

Every art job reads this before it starts. Whoever finds a new kind of fault
(Kyle, Claude or a job) adds it here in the same commit as the fix, so that no
job has to learn it twice. The kits' own instructions are in
[ASSET_PIPELINE.md](ASSET_PIPELINE.md).

## The method

Kyle, 6 December 2026: a hand hammer made from scratch looked worse than an existing asset would have. Before making any model, search the game's own models and the credited asset sets for one that serves, and adapt it. Make a new one only when nothing fits, and say in the change note what was searched.

STORY-TALK-LOOK-3, 1 December: a choice page can omit the current line even though its spoken history remains.
Retain the last non-player line in the drawing only, and flow speech, weighed thought and answers together.
Test the complete radio grid too: a fixed percentage height can force scrolling while wider columns fit.
Scope paper-note selectors to the talk view; the Story Wall already has a `.story-note` with its own font.
Move an existing signature into a footer without changing its text. Check repeated empty frames after closing
the talk, and hide both temporary-save and performance QA panels in matched screenshots.

WALL-TOWN-POLISH, 30 November: an old site's ground marks can cross a new room even after its old
building is hidden. Trim the old wall skin, rubble and mark triangles at the room and doorway;
keep generating seeded pieces in order so removing one does not move the rest. For stacks beside
an aisle, put worn stencils on the aisle-facing sides as well as the ends. Judge them from the
production room camera. Open cot frames and draped blanket edges read better than solid bed boxes,
and all of these details can share the existing material batches.

WALL-ROOM-DRESS, 30 November: check every production room camera, not only the biggest three. A neighbouring
balcony and roof road can pass through a room camera even when its own roof is cut away. Tag those drawing ranges
with the near-wall cutaway and keep their walking supports. Keep named things as bounds and ranges in existing
material batches; one mesh per crate would multiply draws. A small whole photographed wreck reads as a toy car:
reuse a full-sized panel from its geometry instead. Before/final captures also distinguish inherited ground or
old-site overlap from new furniture; name the old source and ask for its own slice when it is outside ownership.

WALL-ROOM-CUTAWAY, 30 November: merged town surfaces still need room ownership. Tag roofs, walls and their
dress before merging, then filter the drawing index on room changes to keep material draw counts unchanged.
Cut away the near wall's signs and cladding too, and upper floor decking when the room camera is below it.
Keep floors and far walls, restore every triangle outside, and never change collision to clear a camera.

WALL-TOWN-LOOK-3, 30 November: dress outside the actual wall thickness, not just the nominal building edge.
Ratchet's room walls extend 8 cm beyond that edge; panes at 6.5 cm were buried and warped sheets at 7.5 cm flickered.
Project quarry textures per fracture face before batching: smooth vertex normals can change UV axes within a
triangle and turn a shelf into a grey stripe. Put lit windows on the face seen from the district camera.
When a lean-to becomes a bus, check its roof clutter against existing plank routes; Nan's perpendicular link
also needs a gap in the curved roof shoulder. Separate dusk-only and lasting panes inside one indexed batch;
drawRange and the existing phase/last-song clock can switch them without extra draws or a renderer-owned timer.

WALL-TOWN-LOOK, 30 November: decorative bus glass, roof patches and signs must leave the authored openings clear.
Ray-check both the walls and roof hatches after dressing them. Corrugated textures are shared; a town must not
dispose them. Fit a quarry skin above the installed terrain samples as well as the analytic cut, and use hard
normals for fractured rock. Smooth normals can turn ledges back into an earth bank. Keep camera views clear of
roof walks and face the shed's open end when inspecting its contents. Count color-pass draws separately from
shadow passes. Bone names come from the loaded figures: `upper_arm.L` becomes `upper_armL`, not `upperArmL`.
Batch rigid clothing into one skinned, vertex-color mesh, with one bone weight per piece and inverse binds from
the dressed pose. Ratchet's factory takes a loaded GLTF and returns `group`, `body`, `bones`, `update`, `dispose`;
the PEOPLE lane owns loading and placement. Call `update` after moving it. The loader keeps all source assets.

NIGHT-1-LOOK, 30 November: replacing a world-carried prop with first-person hands must retain the prop in the
overhead view too. Use the same held-item projection for both cameras and the HUD; capture all three together.
An oven's photographed black mouth needs a real opening in the carved mesh so fire and food can sit inside it.
Check which way the top photograph runs before using a vehicle projection. Reversed row coordinates can export
a valid GLB containing only a tiny fragment; check the exported bounds as well as the triangle budget.
Cloth split across several glTF materials needs boot contacts from every skinned part. On a tilted bridge,
place the drawn figure on the deck's actual plane; the natural floor at the same coordinates can sit below it.
Floor shadows can seal the background between boots away from the image border. Seed that inner gap when
carving a figure, and check the front view in-game for a pale web before accepting the model.

RAIDER-FIREWORKS-2, 30 November: share a fixed point pool across shells instead of reserving a sparse batch for
all 32 burst slots. More heads and trailing samples can fit the same 768-point ceiling in one draw. Use a burst's
existing identity for shape selection: a flight can leave the active list in the same step as its last shell, so a
renderer-history cache can miss that shell and draw a replay differently. A light at a 35 m apex needs enough range
and intensity to reach the ground; increasing star brightness alone cannot light cars. Keep the original camera
and ages beside the new captures, and label close-view clipping rather than hiding it by reframing only the new shot.

STORY-TALK-LOOK-2, 29 November: a radio aside in a face-to-face conversation must not recolour its answers.
Use the other speakers' delivery history for the decorative radio tab, ignoring the player's own questions.
Check the complete four- and seven-answer grids at the speaker's text size, including detail lines and focus rings.
Hide the QA control panel in matched look captures: it can cover enlarged answers despite sound layout bounds.
Literal typography samples need prose, not internal mission IDs; keep full answer groups beside those samples.
DECK-TOWN-LOOK-2, 29 November: a luminous sphere hides a lamp's construction. Keep the bulb small and separate
from stepped glass and its brass cage. Put tangible lamp fittings under the collision root; a light's `noSolid`
group must not also hide its pedestal or rail from collision. Check the stair landing after adding the guard.
A light comparison must view the side that receives the light and wait for settled dusk. Park the inspection
car away from the camera too: its bonnet can look like interface bars even after every HUD element is hidden.
An exterior stencil on a negative-Z face must face negative Z; a default plane faces inward and disappears.
IRON-LINE-LOOK-4, 29 November: compare the complete material path before correcting dark concrete normals.
The lake buttresses had outward normals but multiplied a dark aggregate photograph into their finish while the
adjacent wall used an untextured finish. Sharing the wall material fixes that mismatch without changing the model.
For a rotated portal, draw pours and vertical runoff in its own frame; keep a distinct shader cache key for that
variant. Inspect its sunlit view too: the lake wall's grey clips to chalk on the portal. Lower its base colour and
use relative darkening for repairs, so stains survive the sunlight. Shallow pour steps must come from the same
layout for drawing and collision, with broken-leaf clearance kept. A square pattern across those steps can come
from the shader, not shadows: test once with wear removed, align front-face runs across the pours, and avoid
random colour jumps on the small risers. Finish board fixture checks before rebuilding
the default QA bundle: both use `.qa-dist`, and the rebuild clears that folder.
RACE-RAIDERS-FLY, 29 November: give an airborne effect its own simulation pose, so a wave ending or a Home Ground
resync cannot snap it back. Put living fighters ahead of old landed figures in a bounded drawing pool. When adding
procedural limbs to a Three.js animation, restore the last animated pose after the override, not the rest pose:
the mixer caches an unchanged frame. Check the same held frame twice, then check the transition back to knockdown.
Use soft round masks for airborne puffs: translucent low-poly spheres read as solid balls. A flipbook texture needs
one atlas cell selected; mapping its entire sheet onto a sprite draws a grid of tiny puffs.

STORY-TALK-LOOK, 29 November: a medium-grey metal plate cannot give small black type 7:1 contrast.
Keep the darker steel on the rim and give the words a lighter steel face; measure the darkest grain too.
Keep rivets, rust and hazard paint out of the text area. Check both window sizes after the local fonts load.
WOFF2 needs a binary Git attribute: this repository's default text rule otherwise changes compressed bytes.
Compare the staged font with the source bytes, not only the working file that the browser loads.

IRON-LINE-LOOK-3, 29 November: remove a freestanding shell when the entrance belongs in a larger mass;
changing its colour leaves the shed silhouette. Join the portal's pours to the dam, and use the same dimensions
for drawing and solids. Check both broken gate leaves before placing new cheeks. Split a notched wall into bays
before extracting its collision boxes, or a whole-wall box fills the notch. After splitting, inspect the imported
mesh parents: multi-material glTF parts get their own groups, so an old name filter can miss the new runoff face.
A shaded grey material can turn chalk-white in sun. Reuse its aggregate photo for the sunlit pours; apply repairs
as relative darkening there, because a fixed repair colour becomes a pale rectangle over a dark photograph.

IRON-LINE-LOOK-2, 29 November: check which side of a model the game camera sees before changing its art.
The Dry Dam's downstream face wears the approved photo; the lake-bed camera sees its tiled upstream shell.
Keep the front's projection and give the back its own pours and crest runoff. Check the terrain against the
spillway and the real crown height: buried fittings cannot be rescued by a brighter material. A distant
ground mesh also needs enough samples to show a rail shoulder's smooth height blend. Wait for the lighting
blend at each day/dusk change; one simulated second did not settle the first round's sky.

MULE-SCENE, 29 November: apply a building's raised pad after nearby rail or road grading. A rail shoulder cut the Dry Dam gatehouse's support by 14.6 m. Check the final ground at the model pad's centre and corners, as well as along the rails.

Six rounds per card is a guide, not a stop (Kyle, 16 November 2026), counted per building or
vehicle on a card that holds several. A piece gets another round for as long as each one makes
it better. If two rounds in a row show no improvement, stop adjusting and change the method. A round that moves the
score by a few points counts as no improvement (the '69 Boss 429 went 70, 72, 74% on the builder's gauge while Kyle
scored it about 35%, 11 December 2026). For a real car or anything that curves every way, use the method the table
below names (`carve_object`) unless a card says otherwise and why.

1. **Start from what already passed.** Read the recipe nearest your subject, and
   copy its structure.
2. **Get photos first.** Generate dead-on photos of one original object from the
   side, front, rear and straight above, all showing the same object, in flat
   light on a plain pale background with an even floor. Parts stand clearly
   apart. No logos or real makers' names. Keep measured and generated source images with their credits in
   `tools/blender/references/<family>/`. Only game-loaded assets belong in `public/`.
3. **Measure on a grid.** Run `python tools/photo_grid.py photo.jpg .evidence/grid.png`
   for each photo and read off the ground, the ends, the centre line, each wheel's
   centre and radius, and each lamp. Do not read numbers by eye. All of an
   object's photos should share one scale.
4. **Split the piece between photos and drawing code** (Kyle, 11 November 2026). Photos give a body its surface;
   the game's own drawing code gives it everything that moves or glows. Fire, smoke, sparks, firelight, dust and
   scorch marks are never modelled: they are drawn by `src/world/scrap-look.js`, which also draws rust, runs and
   grain over plain-coloured parts that have no photo. Flat pictures (story cards, portraits, maps) are drawn as
   HTML pictures, not rendered from models. A piece that is only boxes and flat colours is not submitted.
5. **Choose the kit by the shape:**

   | Subject | Kit | Worked example |
   | --- | --- | --- |
   | Vehicles, buildings, anything that curves every way | **`carve_object` in `photo_carve.py`: fill in a table, write no carving code** | Dot's Diner in `town-outposts.py`; the table at the top of `photo_carve.py` |
   | A person seen close | A jointed base body dressed from the photographs, with the head carved ("A person on a jointed base body", below) | `people-story.py`, `people-crew.py` with `people-head.py`, `people-arms.py` |
   | A person's head, a crowd figure far off, and anything `carve_object` cannot reach | `hull_model.py` directly | `town-walkers.py`, `rattler-photo.py` |
   | Lattices, booms, masts, anything with open holes | `trace` and `slab` in `photo_model.py` | the tow rig's boom in `town-trucks-1.py` |
   | Plate-work, planks, drums, a steam engine | `photo_model.py` flat parts and lathes | `rail-trains.py` |
   | Wheels, lamps, reels, cannon | `tyre`, `headlamp` and `lathe` | `town-trucks-1.py` |

6. **One piece first, then the family.** A job with a long list adjusts old
   recipes and fails. A job with few pieces and an example passes. Jobs asked to
   copy carving code kept going back to shapes made by eye, so the code is one
   call now: if you find yourself writing boxes, stop and fill in the table.
7. **Moving parts are their own pieces,** with their origin on their true pivot.
8. **Render from the exported model,** imported into an empty scene, beside the
   photo at the same camera, in flat light with the Standard view transform.
   In Blender, give cameras a valid local up axis. For a camera tracking local
   `-Z`, use local `Y` as up; using `Z` for both track and up creates an arbitrary
   roll and can make a correct Y-up model look tipped.
9. **Finish it before you submit (Kyle, 11 December 2026).** Look at it yourself at the player's camera, beside the
   reference. A fault you can see there means the round is not done: fix it, or change the method, before the sheet
   goes to the look judge. Never pass a known fault forward for review to find. Commit after every piece, a poor
   result included, with honest scores, and never delete work because it falls short; but a commit is not a
   submission.

## Route test: who builds, and how (Old Smoke's furnace, 10 and 11 November 2026)

One piece taken three ways, all judged in the game on the card's four points (facing and doors, stoke and glow,
damage, a gritty furnace on wheels), each out of 5.

| Route | Turns | Facing | Glow | Damage | Gritty | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Boxes and drums in flat colours, Claude in Blender (round 2) | 2 | 4 | 4 | 3 | 1 | Kyle: toy-like |
| The same boxes with wear, fire, smoke and sparks drawn in code (round 3, A) | 1 | 4 | 5 | 3 | 3 | better, still a simple shape |
| Body carved from four photos, plus the code-drawn fire and smoke (round 3, B) | 1 | 5 | 5 | 4 | 5 | Claude's pick |

What the test showed: the photo job for Codex was small (four pictures, about six minutes), the carve took Claude
one turn with the table kit, and the drawn effects took one turn and serve every later machine. The slow part of
the old way was restyling shapes by hand. A Sonnet helper then carved Big Bess from four photos in one job with
this recipe as its example (four build rounds, scores 4, 3.5, 4, 4), so carving goes to helpers and Claude judges in
the game.

## What to watch for

- **An open cage is not a roof.** The Scarab's roof weapon probe found the floor through its cage. Give an open vehicle a supported weapon bridge and check all four mount feet against its real geometry; do not raise the socket until the weapon appears to fit.
- **Generic kit dimensions do not prove a fit.** Probe each stack against the tyre rubber and each cage foot against the body below it. Scarab needed inboard stacks seated on its chassis; Longhaul needed the whole cage and turret moved onto its cab. A single roof-centre height cannot place feet over a truck bed.
- **Imported paint needs the full finish contract.** A standard GLB material has no clearcoat value. Convert painted surfaces to physical materials with an explicit factory clearcoat before preparing damage, so switching paint back to Factory restores the original finish exactly.

- **A family export can omit special-stage geometry.** When a recipe conditionally adds shared ground or drift meshes, include the family/export stage as well as the review stages; the GLB check caught missing standalone ship drifts in `scablands-ships.py`.
- **A branch-level `continue` can omit every later building.** Keep it inside the matching building branch, then confirm each registered child is actually emitted; the helipad's top-level `continue` skipped the notice board in `town-services-2.py`.
- **Something left on the ground, parented to a moving machine, is drawn twice as far out** (MACHINE-YARD-NEXT, 20 November). The yard's dust puffs were children of the machine's own moved and turned root but were given map places, so a puff stood as far from the machine as the machine stood from the map's centre: 47 m for the roller at its start. Put dust, marks and anything else a machine leaves behind in a world group, at the ground's own height, and check one puff's world place against the machine's.
- **A named part can sit at the world origin.** Geometry helpers return independent objects; parent every piece that belongs to a place before family export. Otherwise local coordinates are read as map coordinates and can look like a stray prop on the horizon.

### Flat photographed shapes

- **Smoothing turns flat things into cushions.** A carve rounds the edge of a
  flat crushed car into a pillow. Trace the side-photo silhouette and extrude
  it with `trace` and `slab`; keep the faces flat and do not smooth them.

ASH-VEHICLES, 6 December: check both ends of each shock in the front three-quarter view.
The tyre hid the missing upper mounts in the side view. Trace the attachment down to a rail
on each side, and check that an open seat has supports underneath its photographed cushion.

### Photos and masks

- **Studio background below the sky threshold.** `Photo.sky()` refuses an edge
  seed darker than 185 average grey. A warm grey background then becomes a solid
  slab when traced. Brighten only the temporary mask pixels and restore the
  photo's real colors before building its material.
- **A scaled photo reused for later masks.** `Photo.rgb()` reads the image at
  its original dimensions. If a recipe downsamples a cached image before all
  masks are made, later reads fail or use the wrong grid. Finish every mask
  first; downsample the packed image copies only before export.
- **Background walled in by the subject** (Kyle, 6 November). The flood from the
  frame's edge cannot reach a patch between a person's legs, a window, the gap
  under a truck or the space inside a frame, and it may not match the studio's
  colour, so the carve keeps it as part of the subject. Look at every mask beside
  its photo. Take each patch out by a measured shape.
- **Ground stains and shadows** carve as a block under feet or tyres. Trim each
  mask below the ground line.
- **Background on an edge.** Bleed each photo using a wider colour match that
  takes in the ground shadow, so the studio's colour cannot show.
- **A photo cropped or off-centre.** Measure each photo's own centre line. A
  face its best photo does not show uses the next best.
- **Panels in a generated view board at different scales.** Measure a shared
  door or other feature in each crop. A multi-view board can make its overhead
  panel shorter or narrower than its side and end panels. Normalize the crop
  to the shared feature scale before carving, and check roof and centre-line
  landmarks on a grid.
- **A single generated picture contains several views.** The generator may
  return a four-panel perspective sheet despite a multi-view request. It is not
  a dead-on reference: request each side, end and plan view in its own call,
  inspect it, and regenerate any picture that contains a second view or
  perspective.
- **Separate orthographic pictures can disagree in shape.** Even when each
  generated picture is a clean single view, roof heights or profiles can
  conflict after scaling by a shared door. Compare the same landmark in every
  view before carving; settle the unavoidable silhouette mismatch and record
  which view controls it. The toll-bank front peak measured about 2.8 m while
  its side profile limited the crown to about 2.4 m.
- **A view label can be ignored.** A separate prompt for a side view may still
  return the front elevation. Check the projected silhouette and depth against
  the named camera before tracing; regenerate until the camera is correct.
- **Pale paint eaten by the background match.** Silver or white paint can match a wide colour test, and it comes out as flat blotches (the tanker's tank). Lower `bleed_tolerance`. White subjects need photos on a darker ground.
- **A photo lying sideways.** Say so in the table with `'along': 'x'`. If only part of the object comes out, a top photo's direction is the first thing to check.
- **Top-view front and rear pixel order follows `forward`.** With `forward: -1`, the top view's front pixel is before its rear pixel; with `forward: 1`, it is after. Reversing them can leave only a thin sliver where the top mask overlaps the elevations. Print the carved bounds and check the mask overlap before trusting the export.
- **Whole-picture recolouring** dyes faces and boots too (a green face, Kyle's
  people). Generate a real photo set for a new colour.
- **A photo shows two material states side by side.** Do not map that full
  picture onto either state: both surfaces will show both materials. Crop the
  requested state and repeat only that crop across its surface (formwork,
  TOWN-ART-PLANTS, 7 November).

### Vehicles

- **A narrow scripted bike needs both tyre contacts on the drawn ground** (ASH-VEHICLES scout, 6 December).
  Placing a level bike at its centre buried the rear tyre on the East Road's slope. Fit its pitch and height from
  both measured wheels after the normal ground drawing shift, keeping decks and tunnel floors at their own height.
  Fit the rider after that turn. Wheel travel belongs to the drawing too; a repeated held frame must not spin it.

- **Measure a bike by its empty spaces as well as its outline** (HOME-RAID-BIKE-LOOK, 28 November 2026).
  Grid the reference's wheel centres, radii, saddle, tank and steering head first. The TC90's wheelbase is about
  four wheel radii. Thin round tubes, small hubs and crossed spokes made the raid bike read; darker box bars did not.
  Merge the spokes and rims per wheel, and the tread blocks with the tyre: the detailed bike needs only five draws.
- **A mounted prop can belong to the person, not the vehicle.** The raid bike's tall lamp came from the lamp-carrying
  Rat. Use the existing lookout figure on bikes. Wait for the figure group's `userData.ready` before each picture,
  including after a wreck-to-ridden change; a loaded source asset does not mean its new figure has been assembled.
- **A seated person is not fitted to a motorcycle.** Place the hips on the saddle, then fit the arms and legs to the
  actual grips and pegs in the drawing. Start each fit from the shared pose and reset unanimated wrists, or repeated
  fits turn the hands a little further each frame. Check both sides, the boot soles and repeated identical frames.
  Keep aluminium cases grey and dirty; the painted steel tank can carry brown rust.

- **A replacement driver can share the seat with the car factory’s original driver.** The Ash Dusthawk already
  draws a helmeted racer. Fit against its drawn cushion and wheel, carry the whole car transform onto the seated body,
  and photograph the vacant seat after the crew exits. Reuse the mesh for another crew and check its original driver.

- **A part that stands on a different side in each photo** (Old Smoke's chimney: left in the rear view, right in the
  overhead view, centred in the front view) is carved away to nothing. Cut it from every mask and build it as its
  own piece wearing the side photo (`old-smoke-photo.py`).
- **A shield made from a crop of the photo wears a tyre** if the crop reaches into a wheel arch. Read the crop's box
  on the grid like any other measurement.
- **Lights that sit on a photographed door** hide the door when they are dark. Hide them until they glow.
- **A one-sided part lands on the wrong flank.** For a vehicle (`forward: 1`) `carve_object` reads the overhead photo
  mirrored left to right, so a part that is on one side only (Big Bess's ladder) lands on the other flank. Turn the
  overhead photo left to right in a working copy at build time and check a one-sided part. (`big-bess-photo.py`,
  11 November.)
- **A part built after the carve is painted over.** The carve's bleed paints over everything outside the mask,
  including cut rectangles, in its own copy of the photo. A part built after the carve must read a fresh copy of the
  photo. (`big-bess-photo.py`, 11 November.)
- **A tube that wears the photo's outline shows the photo's pale edge** along its sides. Sample inside the outline,
  at half the tube's radius. (Big Bess's exhaust stack, 11 November.)
- **An end photo that shows the tank behind the cab makes the cab as wide as the tank.** Use `ends_split` with a
  cab-only `keep` test, so the cab keeps the front photo and the tank keeps the rear one. (`big-bess-photo.py`,
  11 November.)

- **An overhead photo that disagrees with the side photo along the vehicle** (the Bully, 19 November: its roof began
  0.89 m behind the bumper from above and 1.08 m from the side). Read four or five landmarks on both photos and move
  the overhead photo's rows between them in a working copy before the carve (`working_top` in `bully.py`). The same
  copy is where its tyres are painted out, and where it is turned left to right.
- **Wings the overhead photo does not show.** A carve keeps only what every photo shows, so a bonnet came out as
  narrow as the overhead photo's with bare tyres beside it. Let `keep` allow a shell over each front tyre, and lay a
  strip of the vehicle's own plate where the shell's top will be in the working overhead copy, or its top wears tread.
- **A pale line under the body** is the studio floor seen beyond the vehicle between its wheels, walled in by the
  tyres and their shadow. Cut that rectangle from the side mask, from the skirt's lower edge down.
- **A pale streak down the bonnet's corner** is the headlamp's glass seen edge-on in the side photo. Lay the rust
  beside it over it in a working copy; the lamp is its own piece.
- **A curved plate (a plough blade) is a curve read from its side photo and swept across, wearing its front photo.**
  Take the first subject pixel of each row; bolt heads notch the ends, so give each point the middle value of five.
  Trace the arms a few pixels behind the blade's face so that no edge lies in the blade's surface. The back wears a
  plate photo at its own size: a narrow strip stretched across it comes out as stripes.
- **Lugs in one colour read as boxes stuck on a tyre.** Give each a piece of the tread from the end photo.
- **Wheels and lamps can wear the carve's own copies of the photos** when they lie inside the subject. Opening fresh
  copies embedded three photos twice, 1.2 MB of the file.
- **Tyres** (Kyle, 6 November). Use `tyre` and `wheel_well`. Without them, the
  arch's wall wears a ghost of the photo's tyre, the tread shows the background,
  and the tread smears into stripes.
- **Wheels that sit wrong in their cutouts** came from wheel numbers read by eye,
  up to 40 pixels out. Measure them on a grid.
- **An axle's end** pokes through a wheel face if it runs the full track. Stop it
  inside the tyre.
- When wheels on opposite sides share one `lathe` axis direction, the far wheel
  can shift inboard and sit on the wrong side of its rail. Put each wheel's
  stations outward from the track centre and cap the face that points outward.
- **Lamps** (Kyle, 6 November). A lamp carved on a curved surface wears two photos
  and garbles. Use `headlamp`. If it shows doubled, the front photo's centre or
  scale is wrong.
- **A body that comes apart at an angle** means it was built from flat parts. Carve it.
- **Bits that stand beside a wheel.** The overhead photo's tyres can reach further
  than the side photo's. Keep only wings near a wheel outside the body's width.
- **A thin boom vanishes in a carve.** Trace it, so that its holes stay open.
- **A detail appears on every vehicle in a family render.** World-positioned
  fittings left outside their vehicle root stay visible when the other roots
  are hidden. Parent each named part to its vehicle root.
- **Photo parts float after carving.** Remove photo details that are built as
  separate geometry (such as a hook or mirror) from that view's mask, or the
  carve makes a second copy.
- **A mask crop selects the wrong picture area.** Array masks are row, then
  column; check the crop against the source photo before carving. A swapped
  crop can turn a mirror or the background into floating geometry.
- **A crop on an end photo cuts the whole vehicle at that height.** The carve keeps a block only where the side, the
  top and one end photo all show the vehicle, so cropping the front and rear photos above 1.73 m to drop the flatbed's
  cargo took its cab roof, windscreen and bonnet top too, though the side photo kept them (TOWN-FLATBED-CAB, 7 December
  2026). Crop only the photo that shows the unwanted part, then look at the model from the side and the rear.

- **A tank under a tied cloth** (Dust's tanker, 6 November). Turn the tank and dress it with the side
  photo laid straight on, so that it shows bare metal where the canvas stops. Build the cloth as one
  draped surface from its hanging edge up to the crown, drawn in to the tank at that edge. Close the
  ends with the end photos as thin traced plates. Flat slabs of cloth standing beside a tank fail from
  every angle.
- **Choosing a vehicle's size.** Measure the same height on the side and front photos. Their ratio
  gives the width that goes with a length. The tanker's invented 11.2 m made its end photos 40% too
  narrow for its height, which squashed the goggles and tilted the look of everything.
- **Black steel judged only at dawn turns olive at noon** (ASH-VEHICLES-FIXES, 7 December 2026). The ember hauler was
  tuned in Night 5's dawn light; in the Bellows job's noon sun (warm, linear 1, .72, .41) its code-drawn cage and rails,
  left with their full sheen, read khaki, and its photographed body yellow-dark. Give every part of a black vehicle the
  same matte finish (photographed and code-drawn alike), give its soot a blue cast that takes back part of the sun's
  warmth (`SOOT_CAST` in `src/ash-ember-hauler.js`), and judge it in full sun as well as at dawn and at night.

### Buildings

- **A carve fills everything,** so an open building comes out a solid box with a picture on its front: it looks right head on and false from any angle. Cut the open bay out with a `keep` box and stand its contents in it as their own pieces.
- **Open bays that erase the whole front:** cuts wider than the measured openings remove the posts, and a `keep` box that reaches above the door removes the header and transom. Measure each bay and preserve its frame and upper wall.
- **Anything standing in front of a wall or roof** (a porch, a sign, a pump) gets painted flat on the wall, and on the far wall too, since both sides wear one photo. No mask can separate it, because the wall is behind it. Generate the same object again, same camera, with those things removed (Dot's Diner: `dot-diner-wall.jpg`, `dot-diner-roof.jpg`), and carve from those. The removed things are their own pieces, wearing the full photo. A generated clean photo lined up within a few pixels of its reference.
- **An overhead photo at a slant** shows side windows on the roof. Ask for a true plan view with no wall showing.
- **A round tube comes out square** wherever it tapers, because side and top photos alone cannot round a corner. Set `round` to 2 in the table.
- **Wide thin parts cannot be carved.** An aeroplane's wings fill the front photo's silhouette, and the carve fills that width along the whole length (the plane school, round 6). Photograph the body without them. Trace wings and fins as their own `slab`, or leave them out if the card does not ask for them.
- **A round tube comes out square** wherever it tapers, because side and top photos alone cannot round a corner. Set `round` to 2 in the table.
- **Two bodies joined end to end** (an aircraft nose and a bus) come out with the wider one's shape along the whole length. Set `ends_split`.
- **A windscreen pieced together from three photos** on a curved nose: set `front_favour` to 3 so that the nose wears its front photo further round.
- **End photos at a different scale** make a body far too wide, and it fails the eye before it fails a check. Each end photo now states its roof's pixel row as `top`, and the carve stops if it is missing. Choose the length from something you know in the photo: a door, a chair, a wheel.
- **End photos mirrored** against the side photo: work out which hand the porch should be on from the side photo, and set `front_x_flip` if the end photos show it on the other.
- **A photo the carve has used is painted over** outside the subject. Open a second copy for anything else traced from it (the diner's wings).
- **A named texture is not necessarily a material swatch.** `corrugated-tin.jpg` is a useful roof/detail photo but includes diner imagery; using it as a repeating whole-wall material puts unrelated photographic fragments across every tin panel. Inspect a proposed tile and use a clean standalone corrugated-tin swatch for broad surfaces.
- **Dark studio pixels are rejected as sky.** `Photo.sky` ignores seeds whose mean is below 185. Use `lift_if_dark` on the measuring photo before flood-filling, and inspect the saved mask; this changes only the in-memory mask copy, not the packed source photo. Without it, a tower traced from the original fire-station composite includes the grey studio as a solid plate.
- **Mirrored.** Check the front photo's `pick` direction: cans on a shelf swapping sides show it.
- **Separately generated orthographic views can describe different aircraft.** Even with a shared prompt, front/rear/plan references may disagree with the side view on fuselage proportions, wing sweep, tail or engine placement. Compare landmarks across all grids before carving; a mathematically measured but unrelated end photo still produces broken geometry.
- **Separate generated views can have different image sizes, framing and details.** A front photo with a taller canvas than the side photo can give the same figure two different measured heights; separate generations can also produce different faces and plate layouts. Use the first photo as an image reference for later views, check image dimensions and landmarks, scale each view to a shared physical landmark, and inspect the masks before carving.
- **An open frame photographed dead on still shows its far frame.** A generated end view of an open shed shows the far posts inset behind the near ones and the roof's underside, so a trace of the photo's mask takes them all in. Read each member of the near frame off the grid as a polygon and trace those (`polygon_mask` in `town-works.py`). Give the photo one scale for width and height: stretching it to reach a width made short stubs (the sawmill, rounds 2 and 3, 19 November).
- **A roof over an open shed hides what the card asks to be seen.** The mayor's camera sees about as far in under an eave as the eave is high. Leave a bay or two unsheeted over the machine, with the purlins showing (the sawmill's saw).
- **A small carved shed comes out as a cushion.** Smoothing rounds a carve by about two voxels. A 7 m shed at a 0.12 m grain had pillow corners; at 0.07 m they are rounded by a hand's width. Seat the body too: voxel centres leave its lower edge about 6 cm above the ground (the salvage yard's shed, 19 November).
- **A heap that is one flat shape wearing a picture reads as paper.** A low spiky mound of clay and a "tumble" of bricks wearing a photo of a wall both looked like sheets laid on the ground. A heap is several rounded mounds run together; loose bricks are separate bricks (62 cost 620 triangles) on a bank of rubble (19 November).
- **A heap wearing its overhead photo shows the studio at its foot.** The mound's outline wobbles beyond the photographed heap. Take the picture from the middle three-quarters of the photo's heap. The same holds for a side photo of a heap wrapped round a mound: take only the heap's middle (the sawdust's grey patch, 19 November).
- **A function that places a picture on a mound is handed points already measured from the mound's centre.** Adding the centre again put a metre of studio floor across every grave (Old Ground, 19 November).
- **Round boughs built along a photo's limbs smear it.** Wrapping the photo's width of a bough round a tube gave mirrored grain, then bands, and pale streaks of studio wherever a radius was guessed too wide; two rounds did not cure it. A bare tree is three cut-outs of the photo's own outline standing through the trunk a third of a turn apart, the middle one mirrored (`cutout` in `town-works.py`).
- **Ground cannot be dug in a model:** the town's ground hides everything below it. A pit or a trench is the photo's dark floor laid just above the ground, between a raised lip and the spoil bank, so that its depth is read from the banks (the test pit and trench, 19 November).
- **Generated views of one object disagree in proportion.** The flatbed's rear photo made its deck 2.7 m wide, its overhead photo 1.8 m and its front photo 2.0 m. Choose the width, give each end photo its `scale` from it, and set `ends_split` so the front photo shapes the cab and the rear photo the deck.
- **A wheel arch cut as large as its tyre comes up through a flat deck** and shows from above as two dark notches. Give `wheels` a smaller radius for an axle under a deck; the tyre built separately keeps its true size.

### People

- **A figure shows its face or arm twice from three-quarter views.** Flat views carve each limb square, and its corner faces wear the front and side photos at a slant. Set `round` to 2, and `ends_split` at the middle with `front_favour` and `rear_favour` at 3; carve a square plinth separately (the statue, 7 November).
- **A part the game moves must not also be carved into the body.** The mixer truck (round 7, 8 November) was carved whole from photos that showed its drum, then given a turning drum as well: two drums from above, a hole at the rear, the work pose turning one drum through the other. Carve only what is one solid (a cab from photos of the cab alone); build each moving part separately, and keep it out of the carve photos.
- **Machines: photograph the machine with its moving parts removed, and carve only from the frame up.** The mixer truck passed on 8 November after four failed rounds: photos of the same truck with its drum taken off, all four views showing the same cab (one front photo had shown a different truck); the carve cut at the bottom of the frame rails so the ground shows between the wheels; axles, tanks and tyres built as pieces; the drum a closed lathe built once. Generate all four photos in one go and check that they show one machine before carving.
- **Leave out of the carve photos anything that hides the body in any view.** The roller (rounds 20 and 21, 8 November) was photographed with its canopy; from above the roof covered the body, the recipe cut that region away, and the carve came out as a fragment. A canopy, a boom, a drum or a hopper is built as a piece and kept out of all four photos.
- **Never cut a part out of the one view where it hides the body.** The roller's rear tyre covers most of its body from the side; cutting the tyre from the side photo removed the body behind it and left a flat strip at 2 m for three rounds (9 November). Cut a wheel from the front, rear and top photos, where it stands beside the body, and keep it in the side photo; the separately built tyre covers that region.
- **Old joint code may face the other way from the carve.** The loader (rounds 28 to 30, 9 November) kept its arms and bucket at the back for three rounds: the carve faced front along game -Z (Blender +y) as the card says, but the older joint code put the front frame at Blender -y. Before placing moving parts, print the exported bounds of the body's front end and of each moving part, and check they agree.
- **A cut can sever the solid and make `largest_part` discard the cab.** Check each carve mask at every bridge between the cab, frame and bed. Do not cut a folded crane or deck support that is the only connection to the frame; remove only the separate moving cargo.
- **An open bed can carve as a solid cargo block.** The side silhouette includes the air inside stake walls, even when the top photo shows an empty bed. Measure and clear the volume above the deck before adding cargo as separate pieces.

- **Legs shifted out from the hips, wide stance** (Kyle, 6 November). A leg pivot's
  offset was counted twice. Check each foot's world position against the photo.
- **Four legs** (Kyle, 6 November). A coat's sides kept below the hip read as extra
  legs. A coat is one closed skirt.
- **Hats that float, or shards behind a head:** photos that do not show the same
  person, or a part not joined. Use `largest_part` and check all views.

- At conversation distance, a photo hull can carry a second profile on a cheek, a bright studio edge on a sleeve and a patch of floor between the boots. Measure the garment and each limb separately. Give the head one continuous front-to-back texture, keep the two boot soles separate, and inspect the exported skin in a turned pose. A long coat retains one skirt across both thighs with a vent down the front (STORY-PEOPLE, 18 November).
- A rigid outfit added to a skin can appear metres away even when its head anchor is correct. Transform the garment vertices from their old world position through the new joint's inverse bind pose. Check the actual deformed garment bounds in standing and resting poses.

### Placement and export

- **Two ground layers can share the wrong shader.** A material that changes the
  fragment shader in `onBeforeCompile` needs a distinct Three.js program cache
  key. Otherwise drawing the near ground first can make the coarse horizon cover
  the car. Compare the compiled program IDs and the pixels under the car with
  the horizon visible and hidden. On Tin Road the coarse layer stood 1.388 m
  above the car's support. (WORLD-FAULTS-18-NOV, 18 November 2026.)
- **An empty render sheet or a tiny prop:** an exported glTF is Y-up, but a
  Blender render scene is Z-up. Convert camera positions and targets with the
  same game-to-Blender transform as the model before judging framing; inspect
  one whole-object shot before assembling the sheet. (WW-ART-SEA, 7 November.)
- **A top-down comparison can be rolled a quarter turn.** The top photo may
  already put the building's front at the top of the frame. Check the roof
  courses and front edge against the source before copying another camera's
  roll; a needless 90-degree roll turns both. (TOWN-ART-PLANTS, 7 November.)
- **A model that is black in the game** had its colour made by a noise texture. The exporter writes no colour for a
  material whose colour comes from a texture node; the material arrives white, and any metal setting then draws black
  where there is no sky to reflect. Set plain base colours and keep metal at .2 or less for Scablands art. (Old Smoke's
  furnace, 10 November.)
- **A vehicle standing on its nose in the game** was authored +Y up and then exported with the exporter's own Y-up turn.
  A recipe authored +Y up exports with `export_yup=False`. (`scablands-vehicles.py`, 10 November.)
- **Fine gravel can make interrupted wheel marks look like continuous rails in chase view.** Measure the tyre centres
  on the driving mesh. Break up the marks over metres using the road's world-space wear texture, then use its fine
  grain inside each impression. Check the gaps from the moving driver's camera. At a gate, fade the old grader ruts
  across their whole width so the approach shows a single pair. (Tin Town, 18 November.)
- **Check a road lamp from the driver's approach.** Tin Town's first pool was too faint to read from 24 m in the
  game's dusk chase view. Compare the same exposure at 24 m and at 5 m. Up close, check that gravel and wheel
  marks remain legible inside the light. (Tin Town, 18 November.)
- **Look at the piece in the game before accepting it.** Both faults above passed three rounds of Blender renders,
  because the renders showed the noise colour and the review camera was turned to suit. A piece nobody has loaded in
  the game is not checked: its scene test must use the names and the file the real loader gives.
- **Art near black in the game while its file has good colours** was darkened in the game's code once for every part
  that shared a material: a rust used by forty parts ended at a thousandth of its colour, while a paint used by three
  kept most of it. Code that tints loaded art copies each material and tints it once. If one colour of a model reads
  and another is black, count the parts that share each material before touching the recipe. (`tintArt` in the
  Scablands scene, 10 November; round 1 of the furnace lightened the recipe's colours for nothing.)
- **Boxes and drums in flat colour look like a toy** (Kyle, 10 November, Old Smoke's furnace round 2). A recipe of
  plain cubes and cylinders with one colour per part reads as a furnace at 30 m and still looks like a toy, however
  the colours are chosen. A piece the player looks at for a whole chase is built from photos with the kits in "The
  method" above. Do not spend a round restyling box art.
- **Roof pieces float** when placed at the table's `height`, which includes the photo's roof kit. Read the carved body's own surface under each piece (the Vane escort's beacons, 7 November).
- **A piece built from raw points stands on end** when glTF points (Y up) go straight into Blender mesh data (Z up). Convert each point (x, y, z) to (x, -z, y) (the crusher's belt).
- **A trace takes in whatever lies in its box.** A leg box drawn where the photo has gravel made a false leg. Check each traced part against the photo before keeping it.
- **Wide seat-band cuts break a scaffold.** Removing horizontal seat bands from one whole stand mask also cuts through the posts and braces where they cross those bands, leaving broken supports. Trace seat rows as separate pieces and build or trace the open frame independently; inspect the full side view.

- **A part stands 22 m from its machine because a name was used twice.** `town-machines-2.py` named a paver track
  wheel `roller` inside a loop, after `roller` already meant the road roller. The line that lays the family out in a
  row then moved that one wheel to x = 22 and left the roller on top of the loader. Every sheet hid the other machines,
  so nobody saw it until the paver was loaded in the game, where a black lump hung in the air beside another machine.
  A recipe that builds several machines gives every loop its own names, and its last step prints each machine's
  bounds: a machine wider than its own table is this fault. (MACHINE-ROADS, 19 November 2026.)
- **A stand-in shape hides a model that was never loaded.** The yard drew a yellow box for the roller and a green box
  for the paver when their models were missing from the file it loaded, and so it never failed. The models had been
  finished in another file for eleven days. Where a model is missing the game should say so, not draw a box.
  (19 November 2026.)

- **Double-counted positions.** Set a child's position from its true world point,
  as `attach` does. Subtracting a parent's position in a chain doubles it.
- **A drum spins around the wrong axis in a Blender review.** Town models convert game Y-up to Blender Z-up, so a part whose long axis is game Y spins around Blender Z (local Euler Z), after checking its imported joint orientation. The mixer-truck review pose originally rotated around Blender Y and looked unchanged end-on.
- **A small bank becomes a ramp.** Blender Euler rotations take radians. Passing a value converted to degrees into a rotation field turned a half-metre ship bow slope into a steep ramp; keep the `asin` result in radians.
- **A horizontal beam turns upright.** `to_track_quat('Z', 'Y')` is ambiguous
  when the beam points along Blender Y. Use an axis-aligned box or a different
  non-parallel up axis, then print and check its bounds.
- **Moving parts can sit away from their parent.** A gate leaf was parented to a
  hinge empty after its planks were made at world origin, so the exported leaf
  stayed in the road instead of under the gate header. Place each child at its
  true world point before attaching it, put the empty at the real hinge, then
  render both closed and rotated poses from the exported GLB.
- **Shared mesh instance moved on the wrong up axis.** `Mesh.finish` converts
  Y-up vertices into Blender's Z-up coordinates. Convert an instance's Y-up
  translation too: `(x, -z, y)`. Otherwise a reused load can float above its deck.
- `carve_object` already returns a Blender Z-up mesh: `voxel_surface` maps the
  photo grid's game coordinates while it builds the vertices. Applying
  `game_vector` to that mesh a second time swaps length and height and separates
  it from Blender-built parts (roller, round 21).
- **Which way is forward.** A town object's front is -Z; a car's is +Z. Check one
  box before modelling. A model that lies on its side, or a side view running
  backwards, is this.
- **Flat colour where a picture should be:** lost picture coordinates. Every
  layer is named `UVMap`, and each primitive has only `TEXCOORD_0`, with a range.
- A joined home can have a healthy UV range even when an entire wall samples
  one line of the picture. Compare the UV area of each triangle on the colour
  texture's sampled channel with its area in square metres. Recover the original
  island from a secondary channel where possible. A vertical wall needs a
  horizontal coordinate that varies along that wall (Founding homes, 18 November).
- **Text reads backwards** on a far side, whose coordinates run the other way.
  A sign is its own `slab`.
- `metallicFactor` at most 0.3, since nothing is there to reflect.

### Ground that a machine has changed

- **Dug ground that reads as paper** (pale patches with hard straight edges) was three grounds drawn in one place: the
  yard floor, the coarse near ground and the fine edited chunks, and only the chunks know what was heaped or cut. Where
  either of the other two stood above them the player saw the wrong one. Measure it in the running game with a ray
  straight down over every changed cell and name the mesh it meets first; cure it by keeping the other grounds below the
  edited ground inside every edited chunk. (The Dig, 16 November 2026.)
- **Every heap was drawn as a tunnel's spoil**, grey broken rock, because the drawing of made ground was written for
  Mabel. A heap of topsoil or clay is the ground's own earth turned over, darker and duller. The chunk carries which
  it is (`aSoil` in `src/world/ground-view.js`). (16 November 2026.)
- **Tell colour from light before changing a colour.** Switch the sun off in the running game: what stays pale is colour,
  what goes dark was only lit. A heap's body turned out to be light and its pale ring colour. (16 November 2026.)
- **Work painted on a ground that lies under another ground is never seen.** The road machines coloured the yard's
  floor, and the floor lies under the edited ground wherever a machine has worked, so a finished road showed nothing at
  all for five days. A picture from straight above after one pass settles it. Worked ground is now its own thin surface
  0.07 m above the ground (`createRoadWorkView` in `src/machines/roads-view.js`), on the same one-metre corners and the
  same diagonal as the edited ground so that the two lie parallel, with its states drawn by a shader the way wear is
  drawn on a machine. (MACHINE-ROADS, 19 November 2026.)
- **A drawn ground colour comes out two or three times too pale.** A colour written into a shader is multiplied by the
  yard's sun and sky light before the picture is toned. Loose earth written as it should look came out as pale sand, a
  road mat as grey, and standing water as a white disc. Start from about a third of the colour wanted, look at it in
  the game beside the ground it lies on, and keep a made surface rough: a smooth one mirrors the pale sky and reads as
  mist. (MACHINE-ROADS and MACHINE-DRILL, 19 November 2026.)
- **Cracks drawn from the level lines of a noise picture run in loops** and read as worm trails. A surface that has
  broken up is a net of small plates: draw the walls between scattered cell centres (`roadPlates` in
  `src/machines/roads-view.js`). (19 November 2026.)
- **A heap or a pit taken for worked ground.** The yard starts with a one-metre heap and a one-metre ditch recorded as
  road cells. Drawn as "cut" they came out as one flat pale slab, the paper fault again. Only what a tool did is drawn as
  work; a heap or a hole is the ground's own shape and the ground draws it. (19 November 2026.)

### A site drawn in code, stood in the open land (OPEN-LOOK-RATS-NEST, 26 November 2026)

- **A cloud session can take the pictures itself.** The browser harness ran in the cloud container: `DUEL_CHROME_PATH` set to a two-line script that starts the container's Chromium with `--no-sandbox` (it runs as root there), and the harness's own `--enable-unsafe-swiftshader` draws without a graphics card. A look scenario of seven pictures took about four minutes, the QA build included. They are pictures on Performance from a software renderer: good for shape, colour against the land, and what hides what, and never the laptop's verdict.
- **Colours chosen without seeing the land are wrong.** The cutting's walls were drawn in pale tan and stood in red earth: the wreck fields north of the Boneyard are red. Take one picture in the land before choosing the colour of anything that is cut from it or lies on it.
- **The land's near ground stands inside a deep cut.** The near ground is drawn in cells of about 23 by 17 m (`src/world/near-ground.js`) and the coarse ground in larger ones, so a cut 9 m deep with steep sides showed red dunes across its floor: the three-grounds fault of the Dig at a larger size. `tools/open-look-stand.js` cures it for pictures only (it has the edit layer draw every 32 m square round the site and sinks the near ground's corners there). A site with ground of its own needs a real join in the card that places it.
- **A mark's strength multiplied into a dark colour makes it darker.** Worn ground at "a third of the strength" came out as black blots like the shadows of clouds. Strength belongs in the alpha (a `color` attribute of four numbers) for a mark on the ground, and in the colour only for a pool of light that is added.
- **A fire's smoke column between a viewpoint and what it looks at hides it.** `createSmokeColumn` is one upright sheet and it is wide a few metres up. Keep every fire a few metres off the line from each place to look from to its target, and keep `foot` under a metre.
- **A wreck on its side, seen from its roof, is a box.** A shell built from stations along its length reads as a car from the side (arches, window openings, pillars). Stack wrecks upright where they face the viewer.
- **The rear view is drawn into the game's own canvas,** so hiding the page's other elements leaves it in every picture. Give `.rear-view-frame` no size (`display:none`) and send a `resize`: the rear view is not drawn while its frame measures nothing.
- **The nearest road may not see the site** (OPEN-LOOK-BUS-RING). The Ridge Road passes the Bus Ring 740 m off but 40 m up, behind the ridge's edge, and the first far picture was of a bank. Pick the far view by sight line (`sees` along each road, sampled every few metres), and face the gate and the tell towards that road.
- **A light-card for a far tell needs a least size.** A welding flash sized for the yard was a second sun close up and nothing at 700 m. Give the card a least angle (its size grows with distance only beyond it), so that it is small near and a few pixels far.
- **A point light beside thin tube makes it neon.** The arc's light a few centimetres from the buggy frame lit its tubes white. Stand the light off the work, a metre up and out towards the viewer, and keep it near the lamps' strength.
- **Vertex rust in whole-number cells reads as planks.** Weathering picked per cell of `floor(z), floor(y)` came out as boards on a bus side; interpolate the noise smoothly, and keep `createScrapWear`'s `paint` near 0.45 on long metal sides.
- **Judge a colour by the pixels, against the land's own rocks** (OPEN-LOOK-RADIO-HILL, 26 November 2026). The open land is lit hard and the tone mapping squeezes every sunlit face: halving a stone's colour moved it on the screen from 222 to 205. Sample the picture (the land's rocks read about 165, 140, 95 lit and 88, 71, 52 in shade on the hilltop north-west of Tin Town) and keep pale things few and broken up; a heap of identical pale slabs reads as cardboard whatever its colour.
- **A far view stands on the road, not on the ground drawn under it.** The East Road crosses a wash on a truss bridge 1.35 to 1.47 km from Radio Hill: the first far picture was taken under the deck, the second inside the truss. Pick the point by the road's own height, level with the land either side, and test that it sees the tell (`roadView` in `tools/scenarios/look-radio-hill.mjs`). Nothing is drawn beyond `tellWithin`, so never pass it.
- **Unlit things glow at night.** Lines, the smoke column and any shader without the scene's light keep their day colour when the land goes dark: wires showed white and the smoke a bright streak. Take them down by hand at night. A glow's level must be the same uniform object the update sets, or it never lights.
- **Every wire ends at something.** A dipole drawn to a point in the air read as a broken line from the mast's foot. End each wire at an insulator, a rope and a stake.
- **In software drawing the dusk blends one frame at a time,** so blend it with the camera on a near view and only then turn to the long one, or the wait runs out.
- **A lamp's glow that only adds light goes white at dusk** (OPEN-LOOK-RADIO-HILL-2, 26 November 2026). Hetty's red lamp, added to a pink dusk sky, read 255, 255, 206: the red channel was already near full and the tone mapping turns a strong red to white. Let the lamp's core and haze cover what is behind them a little (blending one and one-minus-alpha, the colour given already weighed by how much it covers) and keep the core below the brightness where the tone mapping whitens it. A warm glow inside a lit doorway only adds light: covering the doorway made a grey hole in it.
- **A mast at 1.4 km is a line one pixel wide,** and a real flag on it is half a pixel. Draw the far outline as upright strokes at least 1.5 pixels wide, one for each 2.5 m of mast so the land in front hides each length on its own, seen only beyond about 320 m where the lattice itself has thinned; and a coloured patch for the rag at least 4 pixels across. The strokes, the rag and the lamps share one draw of points with that blending, which can both darken and add. Draw the lamp last in that draw, or the outline covers it.
- **Take one picture close to a light that falls on the ground.** From 50 m at eye height the pool of light in front of a door is a line; the change only showed from 10 m (`camp-night-door`).
- **Wear written for scrap turns timber orange and dark rock pale** (OPEN-LOOK-DACE, 26 November 2026). `createScrapWear` paints rust on whatever wears it, and its dust colour is several times brighter than a dark stone: boards came out orange, and basalt at a quarter of the land's rock colour still read as pale tan. Timber, stone, concrete and rubber wear a grain of their own (`createGrainWear` in `src/world/open/looks/dace-look-kit.js`: grain, darker blotches, bleached tops, dust at a third). Keep rust for iron and tin.
- **A thing stood at a rule's spot can stand in its neighbour.** The pickup's spot is 2.75 m in front of the forge shed and the key's spot is a hand's width off the shed's wall. A five-metre truck centred on its spot stood with its tail inside the shed, and a key drawn on a post of its own stood against the wall like a grave marker. Take the first picture where the story puts the thing, with its neighbours, before choosing where its origin lies and what it hangs on.
- **A light on the ground that writes no depth is painted over by the road.** The pickup's lamp light was missing from five sets of pictures. First it was outside the frame: it lies seven metres ahead of the truck and the camera stood five metres off looking at the grille. Then neither more strength, nor another blending, nor lifting it showed it, while the scenario's count of draws said that it was drawn. What found it was the same mesh in plain opaque red, which showed whole: the roads and the marks of the land are drawn late (`renderOrder` 1 in `src/world/scablands-draw.js`), after a sheet that writes no depth, and so over it. Give a doubtful mark a plain opaque colour before changing anything else, and give any light or mark laid on the land a `renderOrder` above 1. The light is a sheet 22 cm up that follows the ground (`groundAt` in `dace-pickup-look.js`) and multiplies what lies behind it, so that it reads at dusk and does not vanish in the land's hard light.
- **Sheets taken off a roof one by one read as a checkerboard** from inside, dark squares against the sky. A storm takes them in patches: pick the gaps from a smooth noise over the roof (the Hangar).
- **A cloth in the truck's own shade reads near black.** The same canvas was pale sand as a heap in the sun and a dark blob hanging on the shaded side. Give a cloth a paler hem, seams and a patch, so that it has a shape in either light.
- **A small thing is found from a car by its outline against the sky** (OPEN-LOOK-DACE round 2). A stack of stones 1.3 m high, pale, lay under the skyline from a seat 1.2 m up and could not be found at 40 m. At 2 m its top stands above the skyline; make that top dark, since the sky is pale, and give it a shape that nothing natural has (a slab across).
- **The look stand stands a thing on the surface the rules read; the open land's own views stand it on the ground as drawn.** A row of the stand that sets `onDrawnGround` is lifted by the difference, as the game's `positionAt` does, so that a mark laid a few centimetres up is judged as the player will see it.

### Trains, and white things (WW-ART-MULE, 27 November 2026)

- **A white subject is photographed on a blue backdrop and cut out by colour.** Ask for one flat saturated blue with no floor line or shadow, and say that nothing on the object is blue. Everything not blue is the subject, so gaps walled in by the subject (between wheels, through a lattice) open with no seed points. `keyed` and `Shot` in `tools/blender/scablands-mule.py` do this and hand the mask to `hull_model.py` in place of its pale-sky flood. Fifteen photographs needed no mask repair.
- **Read the game's own distances before asking for photographs.** The image generator draws a wagon about three and a half times as long as it is high whatever length the prompt names. The job code stood the tank wagons' roof plates 20 m apart, and the photographed wagon scaled to 12 m. A tank is turned and its frame traced in two lengths of the same photograph, joined on a riveted band (`tank_wagon`), which costs a second truss and valve and no stretching.
- **The kit gives every face its own points, and the exported file carries each of them.** Joining points that share a place before export (`weld`) took the Mule from 2.97 MB to 1.96 MB with no change to the picture. A traced plate's edge costs four points a corner in `slab`; `plate` shares them and suits anything about 5 cm thick.
- **A dark box under a wagon, down to the axles, reads as a block the wagon sits on.** Stop it at the solebar's lower edge, so that daylight, axles and rods show between the wheels as in the photograph. An engine with skirts keeps its box low.
- **A door hung at a carved body's widest measure floats off the wall.** A roof's eaves are wider than the walls. Read the wall's width from the end photograph's mask at wall height.
- **A wheel half hidden by a skirt or a bogie frame wears its lower half twice** (`lower_only` in `wheelset`), or its upper half shows the frame's picture through every gap.
- **Bars are traced with the dark between them left open,** taking the dark pixels inside the window out of the door's mask, and the wagon is given a dark wall down its middle: with a barred door on each side, daylight otherwise shows straight through.
- **A chimney or dome carved with a body comes out as a ridge as wide as the end photograph shows it.** Cut it from the side mask for the carving and turn it (`turned`), its crown wearing the overhead photograph.
- **Codex's image tool still answers on an older model when its configured one is refused:** `codex exec -m gpt-6.1-sol` made thirteen pictures in about ten minutes on 26 November, with the first picture of each object given to its later views.

### Bolt-ons and laid strips (COMBAT-ROOF-BOW-LOOK, 26 November 2026)

- **A long straight piece set at its middle's height floats over rolling land and sinks into it.** Each town road was one flat
  box: the road from the Dome's gate stood 1.9 m over the land, and from a truck's hood its unlit underside filled the top of
  the view as a near-black slab. Lay a road or strip as a ribbon on the drawn ground (`createStripRoadsDraw` in
  `src/world/scablands-draw.js`), and check the middles of its triangles against `nearGroundHeightAt`, not only its corners.
- **Ribbons that meet end to end show a hard edge** where one's square end crosses the other. Run each ribbon on past its ends
  and fade it there (a `color` of four numbers); whole at the meeting point, so a crossing is never bare.
- **One bolt-on for every car is seated from the car's own skin,** not from its socket: the socket stands at the model's
  bounding height, which on a car with a tall wing is 0.3 m over the roof. Read the roof from the model's triangles
  (`roofSkin` in `src/combat-roof-bow.js`) and keep only faces that face up: a steep panel seen from above is a sliver whose
  heights run its full height, and a one-sided lining turned down is not drawn from above. Both held a foot 0.26 m in the air.
  Check each foot with a ray that ignores the bolt-on itself (`tools/test-vehicle-sockets.mjs`).
- **The point of a roof weapon decides where it can stand.** A bolt reaching 0.36 m past the prod pushed the whole bow back off
  a short roof onto the engine cover. Keep what sticks forward short, and let the butt overhang the back instead.

### Loads and loose pieces (TOWN-HAUL-LOAD-LOOK, 27 November 2026)

- **A bed measured from the model's own load is the load's size, not the deck's.** The flatbed's model carries a heap of sacks on
  the 1.8 m behind its cab, and the haul's stack was laid inside that heap's box: a full load stood as a tower on half the bed.
  Take the deck from the truck's own figures (`tools.bed` in `src/vehicles/content/work-vehicles.js`) and only its height and front
  edge from the model.
- **Things stacked by their outer boxes make a tower with air in it.** A gear leg's box is mostly air, so a spar laid on "its top"
  floats. A load of scrap is a heap: put each piece where the heap is lowest and let it settle half way between the mean height
  and the highest point under it, tilted where the two halves differ (`stackHaulPieces` in `src/vehicles/view/haul-load-look.js`).
  Thin open things (seat frames, lattices) read as wires that the next piece floats on; fold or fill them into a solid thing.
- **A thin piece laid at the rules' ground height is buried.** On sand the drawn ground stands some centimetres over the height the
  rules use, and a 2 cm steel plate vanished under it. Lay loose things on the ground as it is drawn
  (`userData.drawnGroundHeightAt` on the Scablands' group), and prop a flat piece on one edge so that it catches the light.
- **Bare aluminium does not rust.** `createScrapWear` draws brown rust, which is right for steel and paint. Salvaged aluminium
  takes grey grime, scratches along its length and the land's dust on what faces up. Zinc-chromate primer written as the colour
  it should be came out lime in the hard light; a dull olive at about two thirds of it reads as primer.
- **A seeded deal hides kinds from the pictures.** Two rounds of pictures had no seat frames in them at all. A look scenario of
  anything dealt from a seed ends with one of every kind, written straight into the job for the pictures only.
- **A look scenario named after its area runs every night that area changes.** `town-...` matches the `town-` row of
  `SCENARIO_AREAS`. Name it `look-...` and give it its own row with the look's files, as the open land's looks have.

### Moments (a thing that happens, not a thing that stands)

- **A drawn moment that no player sees.** Hot Delivery's hand-over and the
  forge taking the fire played behind the results screen, which comes up within
  a second of the car stopping (found by hand, 16 November 2026). Before drawing
  a moment, take pictures in the real game at that moment and for the seconds
  after it, with the game's own camera and every screen the game puts up. Three
  things must hold: the camera faces it, no screen covers it, and the game waits
  for it. Where the game does not wait, the cure is a rule (a timed hold in the
  job) and a camera, built by Codex, and it comes before the drawing.
- **A moment keeps one clock.** The drawing's timing is set in seconds after
  the event that starts it (`FORGE.times` in `src/world/forge-look.js`), never
  by how far something has to travel, so that the job's rule and its sound can
  be timed to the same numbers and a test can hold the two equal.
- **A blow seen end on from the driver's seat.** The Bowl hammer's arm points straight away from the chase camera when
  it lands, so its hit vanished in the game's own pictures (BOWL-WEAPONS-LOOK, 20 November 2026). Check each weapon's
  hit from the driver's seat; where the part is end on, the hit is carried by something facing the viewer (a flash,
  sparks, grit thrown up over the struck truck). The same check moved the saw up and threw its sparks back over the
  bonnet, where the driver sees them.
- **Under or behind the chase camera.** A box dragged 5 m behind the truck sits under the chase camera, so sparks
  thrown back off it never entered the picture (BOWL-LOOK-FIX, 21 November 2026). Put a moment's effect where the
  camera looks: at the hitch, over the cab, or thrown high enough to rise into view. Close up, cap how much of the
  picture an additive card may cover (`nearCap` in `src/bowl/bowl-fx.js`), or a fire floods the screen.
- **A frozen rule is still drawn.** The weapon rules stop a wrecked truck's clock wherever it was, so a drawing that
  reads the weapon's phase kept a wreck breathing fire. A drawing gates on the wreck and on the event still running.
- **Another mode's fittings on a new mode's vehicles.** The arena draws its armour kits, spiked bumper and roof
  crossbow on every fighting truck, and they buried the Bowl rivals' own bolt-ons. Before judging a vehicle's look,
  take a picture of it with the new drawing off and name every part that is still there.

- **Water thrown from the player's own truck is seen end on** (TOWN-FIRE-STREAM-LOOK, 27 November 2026). From the chase camera
  a jet is a short streak over the cab, as the Bowl hammer's arm was. What tells the player is where it lands: the spray,
  the steam and the dark wet patch. Judge the jet's own shape from the side, and the moment from behind.
- **A plot is not the building on it.** The rules land the water on the nearest side of the building's plot. The soup kitchen is
  drawn 4 m wide on a plot 16 m wide, so water drawn to the plot's side fell in the open three metres short. Carry the jet on
  along its own line, across the plot, to the first thing of the town it meets (`surface` in
  `src/vehicles/view/work-vehicle-view.js`), and call that a wall only when four more lines of sight round it end on the same face:
  a post or the edge of a roof wets the ground under it, never a patch hung in the air.
- **A column of soft discs is a beam of light.** Steam drawn as discs rising in a line read as a searchlight. Tear each puff with
  the shared noise picture, give each its own drift and rise, and throw a cloud out as separate puffs over its first second.
- **A drawing that keeps its own state must keep it on the game's clock.** The wet wall counted a tenth of a second for each
  drawn frame, and a look scenario that steps the game without drawing gave it four frames in four seconds. Count the game's
  seconds, and in a look scenario draw a frame after each half-second step. Three views of one moment need the game's clock
  held (`app.stop()`), or the second and third are later moments.
- **A step holds its last state while its closing lines are said** (the frozen rule again). The fire call's last state says
  "spraying", so water was drawn on a fire that was out. Gate the drawing on the fire still burning.
- **A dark patch on a sunlit pale wall must take nearly all of its light.** A wet patch that took 0.6 of a cream cloth's light
  changed it on the screen from 234, 219, 187 to 228, 210, 174: the tone mapping squeezes anything that bright. By eye the patch
  was "not there" for three rounds, and four tries at its depth and draw order changed nothing. Sample the pixels with and
  without the effect before looking for any other cause. At 0.93 it read 206, 185, 148; at 0.94 to 1 it reads 186, 166, 134.
- **Look at the building before giving it a part in a picture.** A warehouse of steel and tin has nothing to burn and is no part
  of a fire call (`fuelHours` in `src/town/town-fire.js`); the school is a bus under a roof with a black board, on which no
  darker patch can show.

### Animals (WILD-ART-WASTE, 19 November 2026)

- **Judge an animal beside a photograph of the real one, at the player's distance.** `tools/blender/wildlife/waste_sheet.py` puts a public-domain photograph beside close views of the exported GLB and beside 1:1 crops of a 1080p frame from a car at 10 and 30 m and from the town's camera 60 m up. Fetch the photographs with `waste_references.py` (Wikimedia Commons, public domain or CC0 only); they stay in the art library.
- **A dark coat comes out grey.** The default material's shine lays a grey veil over black fur and feathers, in Blender and in the game. Give dark animals roughness 1 and a low specular (`MATTE` in `adapt.py`; `roughness` and `specular` in a bird's table or in `original.finish`).
- **A review scene that is too bright washes every coat out.** In Cycles a sun of strength S lights a white surface to S divided by pi. A sun of 2.7 with a weak sky exposes white at about 1; a sun of 4 made a black goat look grey for two drafts.
- **Dust over the whole animal flattens it.** Keep dust to the legs and belly, a few per cent above.
- **A tail or crest made of one sheet reads as a paddle.** Fan it from separate feather blades (the chicken).
- **A sprawled limb built from two straight tubes with a pad reads as a peg from above.** Run one bent tube from inside the body through the elbow to the wrist, and give the foot separate toes (the desert monitor).
- **Paint a pattern no finer than the mesh.** Coats are painted on vertices and then baked, so spots and narrow bands need vertices at their size: the monitor's body went from 14 to 18 sides and 12 mm steps before its bands could break up.
- **Markings finer than the mesh are drawn when the coat is baked** (WILD-ART-DESERT, 19 November 2026). Streaks, flecks and spots cannot be painted on vertices inside the triangle budget: the roadrunner's streaks came out as ribs, then as blotches. A recipe now says where the marks go and in what colour (`a.mark = function(point) -> (r, g, b, strength)` before a part; `P['marks']` in a bird's table), `MARKS` in `adapt.py` gives the pattern in the animal's own metres (a stretched noise for streaks and flecks, `spots` for round spots), and `common.finish_coat` draws it at the map's resolution.
- **A mark that must have a clean edge on a wing is a sheet of its own.** A wing has four rows of vertices from front to back, so a patch painted on it blurs into a band. The condor's underwing triangles and wing bars are thin white sheets a centimetre clear of the wing, weighted to the same bones.
- **The underside of a flying bird is lit only by the ground,** in the sheet and in the game, so white there shows as tan. Make an underwing mark larger and whiter than the photograph's, and judge it against the black beside it, not against white.
- **Bands painted by a vertex's own x come out as a checker where the spine climbs,** because the rings of a loft lean with it. Band by where the vertex's ring crosses the spine (`along` in `collared-lizard.py`).
- **Horns centred behind the head leave a ring of daylight.** A ram's curl is centred on the cheek, so the face fills it (the desert bighorn's first horns were a doughnut on the nape).
- **Breathing on a bone that carries the legs lifts the feet.** Scaling a bone scales everything under it: the jackrabbit's feet rose and sank 4 mm. Breathe on a bone with no leg beneath it, or not at all.
- **A bound made of joint angles needs the ground put back.** After posing, read the lowest foot bone, allow for the foot's thickness there, and move the root so that it touches (`bound` in `jackrabbit.py`).
- **Two animal cards at once: add to shared files in different places.** Each card puts its rows in its own block, apart from the last card's (in `sources.json`, `adapt.py`, the model table, the test lists), so that the two branches merge without a conflict.
- **Stilt legs, or a tail through the ground, on a standing bird:** in `bird.py` the tail's drop below the hip is about its reach behind the hip times the sine of `tilt`. Work it out before choosing `leg`.
- **A smoothing pass rounds a faceted bird.** `refine` (one subdivision, then back to budget) now reaches birds through the table; the vulture's body and folded wings were flat plates without it.
- **One Blender turn can carry a whole round.** With many sessions sharing two heavy places, build every animal and render every view in one batch, and judge the pictures while the next batch waits.

### City animals (WILD-ART-CITY, 19 November 2026)

- **A colour that changes part of the way down a bird's leg smears along half of it.** `bird.py`'s leg has three rings. Put a sleeve over the part with the other colour (`city_parts.stocking`): a raptor's feathered thigh, a heron's black shank above yellow feet, an owl's white legs.
- **A bar on a folded wing is its own strip.** The folded wing has six rings, too few to carry a painted bar, and the cut back to budget moves what vertices there are. The pigeon's two bars are narrow blades lying just proud of the wing, on the fold bone, so they hide with it in flight (`city_parts.fold_bar`).
- **A tail that forks, or ends in a dark band, is fanned from feathers** (`city_parts.fan`): a fork is the middle feathers shorter, a round tail the outer ones shorter. Give `bird.py`'s own tail a width of a few millimetres so that it hides underneath.
- **The smoothing pass takes a face's rings with it.** `refine` subdivides and then cuts back to budget wherever it likes. The barn owl's face (white dish, tan rim, eyes) is lofted ring by ring so each colour has its own vertices, and the owl is built under 2,000 triangles with no `refine` at all.
- **A heron's folded neck in flight, with one neck bone:** scale the neck bone down evenly and the head bone up by the inverse (`fly_pose` in `little-egret.py`). An even scale brings the head onto the shoulders without squashing it; an uneven one shears the head.
- **A bird of prey on the thin-necked head reads as a dove.** The kite stood as a brown pigeon through five drafts. Use the `merged` head that the golden eagle uses (a big head sunk into the shoulders), add its brow ridges, and fade the head's pale colour into the body within one head radius, because the neck is painted by the head's function. A hooked bill drops further than it reaches forward, so tell the yellow cere from the dark tip by height, not by distance along the bill.
- **One flat brown is not a brown bird.** The kite read as a kite only when its head and whole breast were tawny against dark wings: paint the breast by how far forward a point is as well as how low. Streaks narrower than the mesh average to nothing; `ROUGH_FUR` in `adapt.py` lays a coarse grain along the body that reads as streaking close up.
- **The bake's grain darkens a coat by about a quarter.** White birds painted at 0.74 and then at 0.84 came out light grey beside their photographs; 0.97 reads as white under the review sun of 2.7 without burning out.
- **A cat from the wolf donor:** a cat is deeper in the body and shorter in the leg. Bones cannot be shortened, so raise the back and let the belly down in the donor's frame and then scale the whole animal to a cat's height. Thin the legs only a little, enlarge the skull by a third, shorten the muzzle to a third, and set the ears forward on top of the skull.
- **An original quadruped's legs read as flat boards when they taper fast and are paler than the body.** Keep them nearly even in width and darker than the coat above (the raccoon); leave the claws off a foot that is seen from 10 m.
- **A photograph cropped close to the sheet cell's shape is cropped again to fit it.** Keep reference crops nearly square, so they are padded instead and nothing of the animal is cut off.
- **A species that the course tables already name goes onto its courses the moment it has a model.** The city animals have rows on Harbour Lights and the city courses, so their models are listed in `HELD_FROM_COURSES` in `src/wildlife-models.js` until a placement card lets each one go.

### Sheets

- **Sheets show other buildings.** A family file holds every building at its own origin, so a building's review views must hide the others, or a stray block appears (the big wheel, 7 November).
- **Triangles run away in traces and rings.** A traced seat at a fine tolerance cost 4,880 triangles and a ring of 128 by 12 steps 6,144 (the big wheel). Count each piece's triangles before submitting, and coarsen what the mayor's camera cannot see.
- **Check open drift meshes before UV export.** In Blender 4.5.13, the joined two-sided ship sand bank had loops pointing beyond its vertex list. `mesh.validate()` repaired the mesh before export; use a coarser source grid for this broad surface and validate meshes before assigning UVs.

- **A rule that hurts and draws nothing.** The furnace's cinders took Big Bess's health under a caption and a sound, with nothing in the air and nothing on her, and the machine's death drew nothing either (the field battle, 12 November). Every event that costs health, and every death, needs something drawn. Find these by taking pictures from a camera placed beside the machines while the fight runs; the game's own camera sits on the player's car, and a parked car's pictures prove nothing.
- **Points drawn too small to see.** A point's size is given in pixels of the drawn picture, not in metres: lumps sized at 23 pixels at 30 m showed as dots in the game's pictures. Size a drawn point for the far end of the distance it will be seen from, and look at it in a picture from there.

- **Pictures taken by the clock miss their subject.** A hand play on a busy laptop runs slower than the clock, and on a
  free one faster: the same script photographed a dozer with a full blade in one round and an empty one in the next,
  and a strip of fill and then bare ground. Take each picture by what the game says (the load carried, where the fill
  lies), read from the page, not after a count of seconds. (MACHINE-ROADS round 2, 19 November 2026.)
- **`tools/test-blender-output.mjs` starts Blender for every recipe.** It is a heavy job and takes a turn
  (`docs/FACTORY.md` section 8), and it is not a quick look at one file. To check one model file's own claims, read the
  file's node list, positions and bounds with a few lines of Node. (19 November 2026.)
- A scale figure in rust and leather vanishes against a rusty vehicle. Stand it clear, against the grey ground.
- Eleven pictures of one vehicle came back from one `codex exec` job in about twelve minutes, alike from every side,
  because the brief gave the first picture to every later call as its reference and named what must not be on the
  vehicle (plough, mirrors, stack) so that those could be photographed alone.
- Cameras aimed at each piece's own bounds. A blank frame means the camera is wrong.
- A camera can point at its target and still roll a reverse three-quarter view. Set the camera's screen-up vector from a world-up direction, then check both sides in the sheet. (Town Fun coaster, 8 November.)
- The whole subject in every frame, on plain mid-grey ground, in one even light,
  with labels off the pictures and no white gaps.
- Photo beside model at the same camera, three-quarter views, the mayor's view
  and the view from the road. A close-up of wheels and lamps on any vehicle.
- A sheet you can see is empty or cropped is not a round.
- A recipe that holds a whole family builds one piece into a trial file for its sheet (`--only` in `town-works.py`), so that a trial never overwrites the file the game loads, and renders several sheets in one Blender job (`--render sawmill:3,heaps:1`), which takes one heavy-job turn and not five.
- Review views of one part of a building (a shed inside its yard, a tree behind a wall) show only that part: name the parts to show, or the walls stand in the way.

### A wet green place, built with no new photographs (WW-ART-FAR, 26 November 2026)

- **A family can be built when nobody can generate photographs.** Codex's picture tool was out of quota. The Far Side's kit (`tools/blender/far-side.py`) wears photographs the repository already holds (the dam's stone, the town's timber and canvas, the borer's and the handcart's photo sets, the walkers, the goat's coat) and pictures drawn in the recipe (slate, moss, grass, spruce boughs, wool, bark). Look through both `textures` folders before deciding that a card needs new pictures.
- **A cut-out of fine strokes vanishes at distance.** Spruce boughs drawn needle by needle average below the cut-off once the card is small on the screen, and the tree becomes a bare pole. Close the picture up wherever it is dense and keep only its edge ragged (`thicken` in `far-side.py`), and set the cut-off at about 0.4.
- **A cut-out the importer leaves blended is missing from Blender's mist pass,** and takes the sky's mist: the same bare poles, for a different reason. In a review scene with mist, set every cut-out material to `DITHERED` after import.
- **Dye paint, not rust, by brightness and strength of colour.** The borer's yellow and its rust are 7 degrees of hue apart, too close to separate; the paint is brighter and more saturated. PRUDENCE's green came from a test on saturation and value with only a loose test on hue.
- **Dye a person's clothes below the neck row and keep skin by a colour test.** That gave Maud and Wick oilskins from the town walkers' photo sets without the green face of a whole-picture recolour. A hat built in code sits on the brow: 6 cm below the top of the head it covered the eyes.
- **The walker rig has no photo for a person's left.** Faces there took the overhead photo and smeared. Add a fifth view that reads the profile photo turned over (`left` in `build_person`), and keep it out of the carve's tests. The walkers face +Z.
- **A game animal's skin is split along every seam of its picture.** Moved along its normals as it comes from the file, a fleece tears into strips. Join the vertices first (`take_animal`), then reshape; horns and a beard are then separate pieces that can be found and taken off.
- **A wall that leans in 2 cm for each metre is a toy.** It reads as a tent at mill height. Old rubble walls lean well under 1 cm a metre; corner stones standing 4 cm proud do more for the outline.
- **Water and wet slate at low roughness mirror the review sky and come out white.** Judge colour at a roughness of 0.3 or more and leave the wet shine to the game's rain.
- **A part far longer than 15 m cannot be judged whole from 15 m.** Frame the review picture on the stretch a player looks at, and fit the lens to the part's own points, not to its bounding box, or the subject is small in the frame again.

### Keeping the work

- A job that loses its task after its memory is compacted reads
  `.qa-dist/YOUR-TASK.md` and carries on. In practice it often does not:
  twice on 7 November a ships job reread only `AGENTS.md` after compaction
  and stopped to ask. Size each job so it finishes before compaction (one or
  two numbered points, about 55,000 log lines), commit after every point, and
  resume a stopped job with a "where you are" note at the top of its brief.
- Never edit a script a running queue is reading.
- Never stop processes by matching a folder name: name each job's own process.
- **Photos embedded at full size break a family's size limit.** Twenty-one pieces with about fifty photos came to over 9 MB. Shrink each photo to what its surface needs just before export, after every mask is made (`PHOTO_LIMITS` in `town-works.py`): the family is 6 MB.
- **A helper named like an older piece's variable is overwritten.** When a recipe grows from one building to a family, a new helper called `log` was replaced by the kiln's `log = ...` and failed as "object is not callable". Give helpers names no piece would use for a thing.
- `node tools/test-blender-output.mjs` is a heavy job: it starts Blender builds of truck candidates and runs for more than ten minutes on a busy laptop. Take a turn for it. To check one family while working, run that family's check on its own.
- When Codex's configured model is refused, `codex exec -m <another model>` still reaches its image tool; a brief of one object per numbered item, one view per picture, returned 32 usable photos in about ten minutes.

- **Four-view generator sheets** (Kyle, 7 November). A prompt for multiple orthographic views can return a perspective collage or incompatible panel geometry, which cannot serve as measured photo references. Generate one dead-on orthographic view per image call; inspect it and regenerate any grid, extra view or perspective result.

- **Isolated render sets can inherit hidden objects.** When rendering several buildings from one imported family scene, visibility flags left by a previous building can hide every piece of the next one and produce an empty grey view. Before each isolated render, explicitly show the selected root's descendants, hide other buildings, and show the review ground.
- **A separately modeled moving assembly is duplicated in a tower trace.** Remove its measured silhouette from each static photo mask before 	race; otherwise dish faces and drive housings become fixed flat plates beside the real moving part. Check side and end masks against their photos.
- **Low-chroma greenhouse glass can match a pale grey studio background and be carved out as a hole.** Compare the photo and mask at the same grid coordinates. Lower the `grey` chroma threshold enough to keep the pane in the silhouette while keeping the photo edge background outside; then check the roof mask and bleed in the render.
- **Low-chroma silver steel can be flooded as sky in the top mask.** A pale studio and a roof of galvanized panels can make connected silver patches disappear from a top carve. The shopfront roof needed `grey: 5`; check that its top mask stays whole and all four silhouettes still match (7 November).
- **Bevel modifiers can hide real triangle growth.** Count the evaluated meshes or read the exported GLB; raw cube faces undercount rounded parts. The shop sign bevels added 192 triangles per shop after export (7 November).

- **Photo-mapped surfaces need the photo material assigned at export.** A surface can have measured UVs and still render as a flat colour if its shader is replaced after carving. Keep the source image on the exported material, then tune each copy's roughness for the intended state (TOWN-ART-PLANTS, 7 November).
- **Lettering that grows from its origin lands off its sign.** A Blender text object starts at its origin and grows to the right (left-aligned). Turn it half way round to face the other side and it grows the other way, so three of five shop words in the mall stood 6 m from their boards and one hung outside the wall (SCABLANDS-LAND round 3, 12 November). Set `align_x="CENTER"` and put the origin on the sign's middle, then read the exported GLB's lettering and sign boxes against each other.

- **Timed flame needs contact throughout the burst.** The weapon normally reports a world object once per burst. A four-second burn rule then receives only one frame of heat. Slow Ride's timber blocks report each touching frame behind `step.gasLoad`; Hot Delivery keeps its immediate burn. Check a real burst against the block as well as injected contact facts (EVERBURN-REMAKE, 17 November).
- **A drawn pipe or tunnel needs a floor a walker can follow.** The Rats' Nest drew a pipe under 30 m of earth, but the
  foot mover walks the land's one surface, so the pipe could not be walked, and a scenario that set the fighter's
  position hid it. Give the passage its own floor and walls inside it; do not cut the land above it open. Walk every
  route with the real foot mover. Keep the camera below the ceiling and clear the terrain skin only inside the bore,
  using the same pipe data (OPEN-PEN-DRAIN-BANK, 27 November 2026).

### Living things made from a wildlife model (HOME-GROUND-LOOK-1, 27 November 2026)

- **Rust drawn as round patches reads as polka dots.** Radial-gradient blots on the coop's tin looked painted on. Draw rust
  where a noise field passes a threshold, browner where it is thick, so that its edges are ragged (`coopTinTexture` in
  `src/world/open/looks/home-hens-look.js`).
- **A colour that looks wrong against the dark plain can be right.** The hen looked fox-orange on the cracked ground, yet her
  median pixel was within a few points of the photographed hen's. Measure before recolouring; tone only what is off (here
  her sunlit highlights).
- **A breed made from another breed's model is limited by its bones.** Widening, deepening and repainting the slim village
  hen made a brown laying hen that reads, but two rounds of reshaping moved her little towards a plump Lohmann. When the
  body's proportions are the fault, build the breed's own body with the same bones and clips, not more vertex moves.
- **How the laying hen's own body was built** (HOME-HEN-BODY, 27 November 2026; `tools/blender/wildlife/laying-hen.py`).
  One round of this method did what two rounds of reshaping could not. Take millimetres per pixel from one side photograph
  and a known height, read the body's top and bottom lines at a dozen stations, and turn each pair into a loft ring (centre
  and half-height). Render the model side-on, orthographic, at the photograph's scale, draw the render's outline over the
  photograph, and move rings until the outline sits on the bird. Keep the donor's bone names and clip names, so the
  look's poses and leg band take the new body unchanged; numbers in the look's code that described the old body
  (where the hackles start, the hock, the comb) move to one table (`HEN`) and are set again.
- **A neck that starts on the back flows into the body.** A neck loft whose first ring lies on the shoulders and curves
  up drapes the hackles with no crease; a separate cape laid over the shoulders read as a plate.
- **A tail of thin feathers reads as a fist from behind and to one side.** Give the tail a core: a feathered wedge,
  thin across and deep fore and aft, with the separate feathers lying on it to give the edge.
- **A folded wing built as its own piece showed a bright line along its edge** in the game. Leave the wing flush in the
  body and paint it.
- **Feathers laid in even rows read as brickwork.** Bend the rows with noise and set each feather a little off its
  neighbours (`coatAt` in `home-hens-look.js`).
- **The smoothing pass rounds off a comb's points.** Lay the notches as stations between the points and make the points
  about half as tall again as wanted.
- **A loose test for red finds a chestnut coat too.** When the look finds the comb by the model's texture colour, paint
  the comb a strong red in the recipe and test for it strictly.

### Reusing a tall building at a smaller height (HOME-GROUND-4)

- Timber grain follows each member's length, but cut faces need their own dark end-grain material. Split those
  faces before merging geometry, then share the merged parts across panels. Multiplying a yellow-grey texture
  by another warm tint made Home Ground's braces olive; a neutral material tint retained the weathered grey.

- Scaling a tower's footprint and shortening its height makes its legs read as thick masonry. Scale the support
  cross-sections separately, keep the bracing and ladder, and inspect the actual loaded asset beside a person.
- A model sheet must wait for the figure loader before capture. An empty vehicle can look complete while its
  rider is still loading; inspect the loader's error and readiness state before judging the mounted pose.
- Keep a story-people view's cast array stable between frames. It reloads the models when the array changes;
  rebuilding that array every frame can keep every figure invisible. Update poses in the existing array and
  replace it only when the cast changes (HOME-GROUND-9, 28 November 2026).
- A camera move does not move the player used for distance culling. In a vehicle inspection, set the player in the
  vehicle as well as moving it; otherwise a walker left in town keeps nearby builders hidden (HOME-GROUND-FIX-C).
- A narrow ditch needs an opening in the terrain mesh, with its own walls and floor. A dark plane over metre-spaced
  height samples reads as a stain. Exclude the opening before computing the top-face normals; do not count the skirt
  triangles as top faces after removing cells (HOME-GROUND-FIX-C).

### Corrugated iron without painted stripes (HOME-TIN-LOOK, 28 November 2026)

- Put rounded ribs in a normal map with no colour-space conversion; keep zinc and rust in a separate colour map.
  Strong alternating faces and warm colour multiplication made thin iron read as pale wooden pickets.
- Set UV width from metres, so narrow doors and wide walls keep the same 76 mm pitch. Overlap sheets by one ridge;
  rotating adjacent sheets or drawing separate dark seam strips can suggest gaps. Geometry needs only dents and bent edges.
- Compare 3 m and 20 m in both daylight and settled dusk. Reduce excessive ridge highlights before adding more detail.
  Break bottom rust into ragged patches; a continuous brown gradient reads as an artificial border.
- Check the actual imported buildings too. Home Ground's tower comes from a GLB and does not inherit the shared helper;
  naming an asset family does not prove all its members share a material. Record that boundary beside the pictures.

### A new prefabricated kiosk beside old tin (HOME-VANE-LOOK, 29 November)

- Clean enamel needs a real panel return, narrow gasket gaps and a shallow pressed-seam normal map. White colour and rounded edges alone still read as a box; separate lower panels made the fabrication legible. Reuse the scrap wear with very little rust and keep the dust low, so a new object stays distinct from patched tin.
- Check the whole serving opening before filling a fridge. A sign can hide the bottle caps and a shelf can cut through the bottle above it. The two shelves now leave clearance for the same full-size bottle used in the player's hand.
- A shutter padlock behind the counter is invisible. Its hasp and body must sit just beyond the counter's front edge. Bent demolition panels need thickness and a low resting angle; rotating a flattened sheet around two axes can stand it on end.
- Roof details share their support's pivot. Solar grid lines translated to kiosk coordinates and then tilted floated above the panel; making them panel-local children fixes both position and tilt.
- A distant review camera can land inside a fence or shed. Check the actual view, state the camera's bearing and distance from the skin, and keep full-frame distance views beside close detail views.
- (Claude, at the merge.) Comparison sheets are committed to a public repository. A reference photograph that we did not
  make and that is not openly licensed (CC0, or CC BY with its credit) is linked from the review note, never copied into
  the sheet. Round 1's brochure photograph was removed from the sheet for this reason. The torn-down state read as a
  dropped white sheet, not as wrecked enamel panels: a wreck needs thickness, a frame, the sign face down and a heap, not
  one curved surface.

### A kiosk wreck and deposits at ground contact (HOME-VANE-LOOK-2, 29 November)

- A wreck needs depth at the road camera: retain panel returns, stack panels at distinct heights and angles, and
  let bent frame members rise above them. Tip the whole roof behind the heap; lower it if its broad underside hides the damage.
- A dust wedge with a hard outer edge reads as a mat. Fade through most of its width with the shared tin noise,
  sink its outer toe just below the land, and keep it matte. A rounded roof needs dust following its curved lip;
  a flat strip on top cannot be seen from a standing eye.
- A glossy ground overlay can reflect the sky and become a pale sheet. Damp soil needs a dark, softly masked deposit;
  keep the shine in the scattered glass and bottles. At dusk the wet patch may merge into the ground.
- When a frozen look fixture changes from open to torn or closed, update its people rows too. Otherwise the attendant
  remains standing inside the heap even though the real rule removes that person.

### Fitting ship art to walking plates (SHIPS-SCENE, 29 November)

- A model's visible floor can extend beyond its walking plate. Fit both outlines or put visible solid rails at the working edge; test an outward fighter sweep at every edge.
- Check ladder arrivals against the fitted scenery, not only the climb rule. Old floors, doors, vents and mast tips can obstruct a valid landing. Remove the conflicting visible geometry as well as its collision.
- Derive thin collision cells per mesh. Combining a floor with a rail in one cell can turn the whole gap into an invisible wall. Keep horizontal floor skins out of wall collision.
- After changing graphics quality in a look, wait for drawing readiness and shader warmup to finish. Animation callbacks continue during compilation while the canvas still shows the previous view; a fixed delay does not prove the picture is current.

### A mission board beside the gate road (MISSION-BOARD-LOOK, 30 November)

- A warm point light close to paper washes out its ink. Keep its output low, place the shade above the title,
  and inspect both daylight and settled dusk before brightening the board.
- A rust run drawn as one gradient rectangle still has square sides. Taper it through short, broken strokes
  with uneven opacity; keep that wear separate from the reading face.
- The mirror begins at 90 px and has height 30vw / 3.2. A pocket strip needs a compact title and danger marks;
  the job instruction can sit to its left. Capture the normal HUD too: hiding the mirror masked an overlap.
- An open look's wind uses the renderer's presentation clock. Advancing the app's simulation, or passing a large
  dt to its HUD callback, does not advance that clock. Wait for the drawn state, then verify the record is unchanged.
### People and landmarks at a shared place (HOME-GROUND-FIX-D, 30 November)

- Give a counter attendant an explicit serving position and the kiosk floor's height. Check the actual loaded person
  at Performance and High; a position in the middle can put the body behind the fridge or counter.
- A new view part does not replace old scene props. The first Rail Halt platform stood through the existing radio
  mast. Put the platform on the free side of the rails and move the signalman's routine with it.
- Give a small map place one label. The Halt's first added label overprinted Iron Line; replace the old label when
  the chapter opens, and preserve it when the switch is off.

### A result page over a conversation (NIGHT-1-LOOK-2, 30 November)

- A higher result panel can leave the last talk plate visible above its rim. Hide the whole talk layer while the
  Night 1 result is present, without ending the conversation. Check that it returns on closing the page and that
  race and story state stay unchanged; capture the result at both quality settings.

### Quarry skin, roof routes and local light (WALL-TOWN-LOOK-2, 30 November)

- A cut-rock skin must rise above the installed smooth ground before its benches can be seen. Test the real town,
  not an isolated mesh. Even then, evenly repeated strata and straight drill cuts still look manufactured.
- A roof hatch check does not protect a roof bridge. Clip pitched bays against the authored bridge platforms as well
  as hatch openings, and probe the full walking routes; two low bridges crossed the first roof wings.
- A lamp's glow is not surface light. Use a small warm bounce on nearby materials and preserve their existing shader
  hooks. Turn both bounce and glow off by day; keep unlit landmarks unlit. Attach carried lamps to the hand bone.
- District cameras and cost cameras serve different purposes. If a district camera moves, label that comparison;
  only unchanged cameras support before/after draw counts. Use a photograph of that district's construction type.

### Connected standing people (STORY-PEOPLE-BODY-FIX, 1 December)

- Measure the posed mesh, not its head anchor: a correct bone position can still leave the head above the neck.
- A broad torso projection can paint photographed arms beneath separate arm meshes. Fit a continuous photo hull
  and wrap one face through front, side and rear views; inspect the boots from those same views.
- An apron or poncho is hanging cloth, not a capped body tube. Open its hem and overlap rear clothing with trouser
  hips. Inspect back views for waist gaps after shortening a rear apron.
  In a rear photograph, check that the front apron shows between the thighs down to its hem and the backdrop shows below it.
- Refit inherited goggles, scarves and coat panels when replacing the body beneath them. Budget the complete
  dressed person, including retained accessories, against the triangle limit.
- A gap the body encloses (between the legs, inside a bent arm) is air only if the mask's fill is seeded there. Left
  unseeded it becomes a sheet coloured like the photograph's backdrop. After a rebuild, count the faces near the
  body's middle line between ankle and hip and sample their colour against the trousers (Cinder, 2 December).
- A studio photograph has a floor shadow round the boots, and a mask made by distance from the backdrop takes it for
  the figure: every crew sole grew a flap of floor 4 to 9 cm wide. The shadow is the backdrop's own mix of colour at
  62 percent of its brightness or more; a boot is darker or browner. Leave such pixels out of the lowest 20 cm, then
  measure the gap between the soles against the gap between the boot shafts (CREW-BODY-RECIPE, 2 December).
- One continuous surface is right for a person who only stands. A person who raises the arms needs the arms and the
  trunk carved as separate solids that meet at the shoulder, or a web of skin follows each arm from the hip. Look at
  `aim` and `fire`, never only at the standing pose, and measure the outline's width at the waist in both. A flat dark
  costume on a body with no air between arm and trunk turns the figure into a drum (Rook and Vesper, 2 December).
- Cutting both solids on the same line through the whole depth leaves a see-through slit. Where the photograph
  shows touching cloth, carry a shadowed flank behind the arm and recess the arm around it, keeping the bones' gap.
  Cast front and back rays along the photographed contact at both detail levels; preserve genuine photographed air
  (CREW-BODY-RECIPE, 3 December).
- A full-width return can fill the thighs and widen the hips. Clip it to the original front mask and a narrow seam
  band; take its colour from trunk cloth, with shadow on the return's faces only. Check thigh air from the crotch
  down, both outlines, the full contact band from each direction, and the aim waist against the chest. Check the
  reduced mesh too: simplification can lose a small cloth corner or reduce the arm clearance (CREW-BODY-RECIPE round 4).

### Falling ash, and a warning on a deck (NIGHT-1-BRIDGE-LOOK, 2 December)

- **A thing drawn at the rule's height can lie under the drawn ground.** The Girder Bridge's planks are drawn 6 to
  50 cm above the floor the rules use (the drawn bridge is tipped to lie between its two ends). A warning patch placed
  on the rule's floor passed every check and no pixel of it reached the screen. Place a mark on the drawn surface
  (`drawnDeckHeight` in `src/world/night-1-bridge.js`), and prove it with a count of the pixels it changes
  (`drawnPixels` in `tools/scenarios/night-1-look.mjs`: the view drawn with the thing and without it).
- **Smoke, dust and falling ash have no straight edge** (Kyle: "raining ash shouldn't have clean crisp edges"). A box
  of faces shows its sides and its lid from inside and from the open air. Fade every border by a pattern, let a sheet
  go as it nears the eye, stand several thin sheets one behind another across the line of sight, and darken the
  colour: pale grey on a pale sky reads as mist however thick it is.
- **A warning is the thing itself arriving.** The ash is tipped from the truss and takes the warning second to reach
  the deck, with a dark dusting already on the planks. A coloured rectangle on the road reads as paint.
- **A shader that fails to compile draws nothing and stops nothing.** `out` is a reserved word in the browser's
  shader language; the loose flakes were never drawn until the look scenario listed the console error. Read the
  scenario's `report.json` issues after adding a shader.
- **A heap in code:** a fine grid, a rounded-square foot, lumps from a fixed pattern, flat-shaded faces, dark at the
  foot and pale at the top, one lump in nine nearly black. A smooth pale mound reads as a pillow.

### A thrown thing seen from the car (GIRDER-SACK-READABLE, 8 December 2026)

- **One shade cannot stand out against both the sky and the girders.** The girder sack in pale cloth showed only against
  open sky and was lost against the rust-brown girders and the beams across the top (28 changed pixels halfway through
  its flight, from the car behind Bess). Give the thing one shade and its trail the other: a soot-dark sack for the sky,
  a pale trail of its own ash for the girders. The trail also marks the arc after the thing has gone by. Trail clouds a
  third of the burst's size did not show from the car; at the burst's size they did.
- **Count pixels near the thing, and only steady ones.** `drawnPixels` counts the whole picture. On a bridge with
  flames, dust and walking figures two drawings of the same moment differ in 2,000 to 4,000 pixels, which swamped a
  sack's few hundred. Count within a margin of where the thing falls on screen, and only pixels that are the same in two
  drawings with it shown (`seenPixels` in `tools/scenarios/look-girder-men.mjs`).
- **The rear-view mirror and the captions lie over the picture.** The mirror is drawn into the same picture, so a count
  of the chase camera's own pass leaves out what it covers; check where the moment's middle falls against its frame. A
  warning caption shown as the danger starts lay over the men for the first 40 m; a warning that can be given earlier is
  said while a talk holds the controls.

### Pieces thrown off a moving machine (EVERBURN-FURNACE-LOOK round 4, 8 December 2026)

- **A part's place can be in its shape, not in its node.** The photo-carved furnace stores every part at the model's
  middle, and each shape carries where it stands. Matching a shield to its door by the node's place took the front
  shield off each flank at the first hit. Read a part's place from its shape's bounds (`plateSide` in
  `src/world/scablands-scene.js`).
- **A thing thrown from a moving machine falls back towards the chaser.** In pictures of a stopped game the shields flew
  straight out sideways. In play the furnace drives on and the shields keep only a third of its speed, so they land
  behind it, on the road the player is driving. Picture a throw with the machine moving (`drive` in
  `tools/scenarios/look-furnace-chase.mjs`).
- **Dark iron against black smoke cannot be seen.** The shields, in the furnace's own rusty photo, were lost in the broken
  door's smoke from 30 m. They now come off a dull cherry red and cool to iron in 3 s. A bright red read as a toy.
- **A plate lying flat is edge on to the driver.** The chase camera stands about 2 m above the road, so a plate lying flat
  30 m ahead is a line one pixel tall. A thrown plate comes to rest propped on its bent edge, and kicks up dust.
- **A picture on a slow machine is taken late.** In software drawing one screenshot takes nearly 4 s, so a picture timed
  by the wall clock showed the shields long after they had landed. Film a moment: hold the game's frame loop and draw
  each frame at a clock the scenario sets (`hold` and `frame` in `look-furnace-chase.mjs`).
- **A thing a scenario moves keeps its height.** A job's movers carry their own floor height. Moved along the ground
  without it, the furnace sank into a rise; the car, moved by its road distance with the game stopped, sank as well.
  Carry the height with the move, or move a camera in place of the car.

### A car, whole, before any detail (CAR-RECIPE, 8 December 2026)

Gratian took one look at the McLaren F1 and called it garbage. Every check had passed: the triangle budget, the lamps,
the damage, the grounding. None of them compared the car with a McLaren F1. Its axles had been fitted to a wrong
wheelbase, its roof was a bubble, its lamps were flat decals, its skirts floated and its wheels were toy-sized.
A car is built and judged whole first, the same way a person is (the next section).

**Judge the whole car at the cameras the player uses, against photographs.** The nearest camera is the menu's
three-quarter view; the one a player watches longest is the chase camera. Put photographs of the real car beside the
game's pictures at both, and at a square side view, a front three-quarter and a rear three-quarter. Judge against
the photographs, never against a description or an earlier model. `tools/scenarios/car-whole-look.mjs` takes the five
pictures for any car (`CAR_WHOLE_CARS`), and `tools/art/car-whole-sheet.py` lays photographs, before and after on one
sheet. The photographs are licensed to share alike, so a sheet that carries them stays outside the public repository
(the tool stops rather than write one there); the sheet committed beside the review shows the game's pictures only.

**The order of work.** First the things that make a car read from across a room: proportions, stance, ride height,
the wheels' size and place in the arches, the glass, the lights and the shut lines. Surfaces come next (a crease, a
flat flank, a sharp tail corner). Small parts come last. Time spent on a part while the wheelbase is wrong is
wasted.

**The measuring check.** `tools/test-car-whole.mjs` measures every car that follows a real one, as drawn, against
the maker's published sizes: length, height, the body's width (mirrors left out), wheelbase, both tracks, and each
wheel's diameter worked out from its tyre size. A car not yet rebuilt is in the check's list of expected failures with
the card that rebuilds it. The list may only shrink: the check fails when a listed car starts to pass, so it is taken
off. The collision box is a race rule and is never changed to fit a drawing; a narrower real car simply sits inside it.

**Generated pictures as reference.** When no photographs may be used, Codex generates the five views (Kyle, 8
December 2026, for the F40, the 959 and the Boss 429). A generated picture gives the look, never the sizes: every side
view Codex made stood 4 to 5 per cent too tall for its length, so the car is drawn to the maker's figures and a
picture is only measured to place parts, with its wheel centres as the scale. Read the picture's notes for the parts
it gets wrong (the F40's door intake and rear vents) and draw those from what is known of the real car. Tell the
scorer the pictures are generated and which parts are inexact. The sheet tool reads the folder's `pictures.json`,
labels the column "generated by Codex", and mirrors each picture to face the game's view: the game's side and its two
three-quarter views have the nose to the right, the menu camera has it to the left. A drawn car smaller than the race's
collision box (the F40 sits inside the default 2.04 by 4.70 m box) is reported for its own card, never mended in the
drawing.

**Someone other than the builder scores the car,** from the pictures alone: a reviewer shown the photographs and the
game's pictures, never the code or the builder's notes. The reviewer gives a percentage for each view and one for the
car as the player sees it (menu and chase count most), then the five worst faults against the photographs, worst
first, and anything the round made worse. A car is done at 95 per cent as the player sees it, at the nearest
camera, with no endless rounds: when another round no longer raises the score, the builder puts what is left on a
card.

**Drawing a car in code (`src/car-body.js`).** The old F1 was drawn from boxes and panels and had no closed skin.
`loftSkin` lofts the body through stations along its length (each gives the sill, the widest point, the shoulder and the
roof at that point), with smooth curves between them, real wheel wells cut by the arches and closed ends. Then:

- Give the body its hard lines with `creases`, before any other detail. A soft curve through every point of every
  section made the F1 swollen and pillowed for two rounds, with no waist crease, whatever the stations said. Name a
  section point (`sill`, `waist`, `belt` or `top`) and give its sharpness along the car, from 0 (the old smooth curve)
  to 1. At a crease the section turns a corner (the curve leaves the point straight for each neighbour) and the skin
  keeps a separate normal on each side of the line, so a highlight breaks cleanly along it. Let a crease fade where the
  photographs show the panel rolling over: the F1's sill is sharp all round and its waist fades out over the front
  wing. The stations fix where the line runs; the crease fixes how the surface passes through it. A crease does not
  thin a body: after round 3 the scorer still saw the F1's haunches swollen, because their fullness is in the
  stations' widths, and still missed the shoulder line under the side windows, which is the beltline point, not the
  waist. Read both from the photographs' front and rear views before setting the stations.
- Draw glass, lamps, vents and grilles as `region`s: an outline in a side, top or front view cuts the skin's triangles
  cleanly along the outline, with an optional dark frame inset from its edge. Marking whole triangles instead gave
  staircase edges.
- Press only a shallow recess (a lamp pod) a short way into the skin with `press`, eased to nothing at its edge. A
  deep press along the normals of a curved nose folded the surface into an X, and a pressed scoop on the F1's door
  rippled in its reflections however its ramp was eased, because the skin's rows there are 4 to 5 cm apart.
- Give an opening real depth with a hole and a `pocket`: a `region` with no name cuts the hole cleanly, and `pocket`
  builds dark walls and a back behind the outline, set on the skin as drawn. A dark region on the surface reads as a
  painted slot; the F1's tail band, valance slots and door intakes are pockets 3.5 to 17 cm deep, with the lamps set
  back inside the band.
- Draw a scoop or a recessed panel as a hole with its own floor behind it, meshed finer than the skin and curved
  smoothly (the F1's `scoopFloor`): a step under its top edge gives a crease a real shadow line, and the floor runs a
  few millimetres under the skin at its other edges, so no crack shows. The hole is cut in straight-edged convex
  pieces, but the floor follows its crease lines with their corners rounded: where the floor's rows folded at a corner
  of the outline, the scorer saw hard flat facets. Keep a recess only millimetres deep where a shut line crosses it,
  or the line steps where it meets the recess and reads as a crack.
- Regions are tried in order and the first that claims a face keeps it: list slots before the panel they cut. The
  F40's engine cover was listed before its louvres in the first try, and the cover drew as one plain pane.
- Keep a section's widths from growing again once they start to narrow toward an end. The F40's nose widened by 1 to
  3 cm after narrowing ahead of the front wheels, and the skin folded at the lamp corners.
- Over a wheel, keep the sill corner (`wS`) within 1 to 2 cm of the widest point, and put the widest point (`yM`) at
  the arch's top. Every section point below the arch's top is folded up onto the arch's edge: a sill tucked 4 cm in
  laid a narrow shelf there that lit as white flecks along the Boss 429's arch tops, and the F40's side, widest at
  .40 m and leaning in above, laid a 5 to 7 cm shelf that rippled its front wings' shine. Measure the shelf section
  by section (the outermost folded point against the first point above the arch) before taking a picture. Tuck the
  sill between the wheels and at the ends instead.
- The lofter's curve between stations is smooth in slope but bends at each station, and on a large glossy panel the
  bends show as a ripple in its shine. Rays cast down the F40's bonnet in lines found 1.5 to 2 degree bends at every
  station and none between. Where a panel must read flat and crisp, set its stations from one smooth curve for each
  value, sampled every 5 cm, rather than by hand.
- Mirror chrome (metalness 1, low roughness) on a wheel's face reflects the dark road under the car and reads flat grey
  at the menu and side cameras; the Boss 429's first round-2 render showed it. A bright rim wants a white, more diffuse
  polish (metalness about .55, roughness about .2) with dark paint between the spokes, as the Boss 429 draws it.
- A body that reads as soft is mended with hard lines: the Boss 429 scored 70% with soft fender tops and roof edges,
  and 72% once the beltline and the top edge were creases (sharpness 1 and .9) with the waist rising over the rear
  wheel. Square ends need the sides' widths kept nearly to the nose and tail; narrowing them over the last 15 cm drew
  rounded corners that the scorer named first.
- An end cap's `column` is -1. A `classify` that drops the underside by column (`column < SIDE_START`) drops the caps
  too, unless it tests `face.cap` first. The Boss 429's bonnet scoop lost its front face that way, and its front edge
  showed as a thin dark line across the bonnet.
- A part swept along a path (a bumper) keeps its section on one side of the path for its whole length. Choose that
  side once, at the path's middle, and reverse the faces' order when the section is mirrored, or the faces point
  inward and the renderer draws the inside: the Boss 429's rear bumper first drew as a hollow silver box. A ray from
  outside must hit the bumper's outer face first.
- Place small parts from the skin, not from numbers: the F1's headlamps are found by a ray from ahead and set on the
  surface they hit, at its angle.
- `roadWheel` builds a wheel from the real tyre size (section, aspect, rim): the rim fills the tyre to its bead, and a
  raised lip shines at its edge. The old F1's wheels were toy-sized, with small rims.
- A car's drawing changes no race rule. The physics, the collision box and every replay stay as they were.

Faults found in the F1's rounds, the costliest first: a tail drawn as a panel with lamps on it, where the real car has a
full black band holding four round lamps under a sharp deck shelf; a side scoop drawn as a box on the flank, where the
real one runs along the door into a deep intake; flat lamp slits on top of the wings, where the real lamps sit in
teardrop pods in the wings' fronts; swollen flanks with dents in them, where the real car is taut and flat (still the
F1's worst fault after round 1); the intake drawn at the wrong end of the door in round 1, because its place was read
from one photograph. Read a part's place from two views before drawing it: the F1's side and rear three-quarter
photographs both put the deep end of the door's scoop just behind the front wheel. In round 3 the director read the
same photograph as the opening sitting ahead of the rear wheel: the sheet showed the menu photograph mirrored. Measure a
part's place on the photograph as taken, with its wheel centres as the scale (as a share of the wheelbase from the
front wheel), and say which way the nose points. Measured so, the F1's door scoop also proved to be far longer than
drawn: one sweep from the rear arch to a point behind the front wheel, with a V-shaped lower crease, where round 2 had
drawn only its front half.

### A real car carved from generated pictures (CAR-METHOD-TRIAL, 11 December 2026)

The '69 Boss 429 was built two ways and judged blind beside its references: the loft in `src/car-body.js` scored
about 50, and `carve_object` from the generated pictures about 60 (the look judge; the builder's own scores were 45
and 60). The loft read as a toy at every camera, which is that method's ceiling. The carve read as the real car by its
paint, chrome, grille, wheels and tail, and about 80 at the chase camera, but its front looked crashed. The recipe is
in `tools/blender/trials/` (a trial, not a game generator). The method for real cars waits on Kyle's choice of where
the pictures come from. What the carve taught:

- **Generated pictures of one car are six slightly different cars.** The Boss's side picture stood 3% tall for its
  length and put its wheels 2% too far apart; the front picture made the body 1.87 m wide, the rear 1.83 m and the
  overhead 1.77 m, against a factory 1.81 m. Fit each working copy to factory sizes by moving its rows or columns
  to landmarks (hubs, roof, nose, tail), never the factory sizes to the pictures (`boss-carve-prep.py`).
- **A generated overhead picture is taken from close above**, so the roof, nearer the camera, is drawn larger than the
  bonnet (328 pixels a metre against 247): the Boss's windscreen landed 14 cm ahead of the side picture's. Move its
  rows to the side picture's marks: nose, front hub, windscreen's base and top, rear hub, tail.
- **Grey chrome joins a grey studio in the mask.** The bumper's tip and the tail lamp's surround fell outside the side
  mask, and the carve broke up at both ends. Draw a thin dark line along the true outline across each gap in the
  working copy, and look at the mask laid over its picture before believing a carve.
- **The floor's shadow under an overhang joins the body.** Cut it below the valance with steps read from the grid.
- **The front picture paints whatever stands in front of the glass.** It showed the scoop in front of the windscreen,
  and painted a second scoop on the windscreen's base. Above the nose, keep the front picture off faces that lean
  back (a favour by height and length, passed to `carve_hull`; `carve_object` offers favour only by length).
- **No straight picture sees a nose's corner.** Each of the four sees it edge on, and whichever paints it stretches
  its picture into streaks and a second lamp. A front three-quarter picture sees it squarely: fit its camera from ten
  points on the car with a direct linear fit (numpy, `boss-fit-quarter.py`), and let it paint only the corners, the
  far one mirrored. Fitted to the whole car it missed by up to 58 pixels; fitted to the front, by 1 to 25.
- **What a carve cannot make.** Silhouettes carve only what bulges: a lamp's pocket, the grille's recess and the scoop's
  mouth stay solid, and the side picture's view into the lamp's pocket lands about 10 cm behind the lamp built as its
  own piece. A door mirror is carved as a lump and reads dark beside the scoop. Build hollows and mirrors as their
  own pieces.
- **The grain shows as bands** along a flat door. A volume-keeping smooth after the carve (14 passes) settles them
  without moving the pictures.

### A person, whole, before any detail (Kyle, 8 December 2026)

Kyle saw Marigold with arms like plain tubes and no hands, after rounds of work on her face and hair, and saw the
player carry a crate through Ratchet on knees that bent the wrong way. Both passed every check we had, because every
check looked at seams, stretched edges and the face. A person is built and judged whole first. The limits are one
table in code, `tools/people-limits.mjs`, which the builders and the checks both read; this section says how they are
used.

**One foundation.** Every person a player can meet stands on the jointed base body (the next section), which brings
the hands, the feet and the joints. Nobody new is built any other way. A card that changes a person still on an
older figure moves that person onto the base body instead of patching the old figure. The older figures are the
tube figures of `tools/blender/story-walkers.py` (rigged on the September study figure, `test-fighter.py`), the
builders that copy them (`open-figures.py`, `open-figures-2.py`), the carved Rook of the Scablands folk
(`scablands-folk.py`) and the box stand-in in `src/onfoot-figures.js`. Those builders are closed: each says so on its
first line, and `tools/test-people-whole.mjs` fails when a new file reads one of their figures or a new person is drawn
on one. The rebuild cards move their people (`PEOPLE-REBUILD-BORROWERS-*` and the batches of
`PEOPLE-REBUILD-OWN-BODIES`), and each file is deleted with its last person. A card about a person names the whole
person, never only a face or a coat.

**The first check, standing still, before any face work.** `tools/test-people-whole.mjs` stands every body a player
can meet in its rest pose (it reads them from the game's own tables: `CAST_BODIES`, the Ash men, the Scablands folk
and the town's crowd) and measures it between its own joints against the row for its person in `CAST`
(`src/world/cast.js`): an adult against `ADULT_BODY` and `HAND_PIECES`, a child's head, arm, foot and leg against the
child's row in `tools/blender/child_proportions.py`. The check fails on any measure out of range, and on a body with
no joints.

| What it measures | What it catches |
| --- | --- |
| Cuts across each hand, from half way to nine tenths of the way to the fingertips | A tube's end or a mitten where the fingers should be: every old shared figure cuts as one piece, every rebuilt hand as three to six |
| Arm, shoulder joint to elbow to wrist to fingertip | Short stumps and long rakes |
| Foot, heel to toe along the ground | No foot: the old shared figures' feet are a fifth short |
| Head, crown to chin; shoulders, joint to joint; hand, wrist to fingertip; leg, hip joint to floor | A head, a frame or legs far out of a person's proportion |

The ranges were set by measuring every body built the chosen way, so a rig's joint centres, resting fingers and
gloves do not fail a good body. Girth and the taper of a limb were tried and left out: through a coat sleeve or a
long coat's skirt the measure could not tell a tube from a sleeve (`tools/people-limits.mjs` says how far it swung).
The people still on older figures are named in the check's list of expected failures, each with the card that
rebuilds that person. The list may only shrink, and a new body never joins it.

**The second check: every movement keeps to a body with bones.** `tools/test-crew-motion.mjs` (the crew's fourteen
movements and everyone the crew rig moves) and `tools/test-people-motion.mjs` (story and town people) run each
movement a person makes (stand, walk, run, carry, push, sit, talk) through a whole cycle on the real body. They fail
on any frame where a joint leaves `JOINTS`, a planted foot slides further than `GAIT.plantedSlide`, a stride leaves
the walk or run range for the speed the person moves at, a foot crosses the other's line, or a carried thing leaves a
hand by more than `CARRY_GRIP` or passes through the body. Joint angles are read from where the joints are in the
world, never from the numbers a rig stores: the crew rig's numbers looked right while its knees bent like elbows.

**Movement follows the ground.** A walk or a run is driven by the distance the person covers, with a stride taken
from the person's own leg length. When a movement plays at its own rate while the body travels at another, the feet
slide. The player's speeds stay as they are, and the gait is chosen to fit them. A person who carries something
holds it in a carry pose with both hands on its grip, and the thing is placed from the hands, not from the middle of
the body.

**How the crew rig makes its foot movements (PEOPLE-MOTION-CREW).** `tools/blender/crew_gait.py` plans one cycle of
the walk, the run ('sprint'), the run with a load in both hands ('haul') and the turn on the spot: where each foot is,
its tilt, and the hips. `crew_rig.py` measures the legs on the built body, puts each foot where the plan says and lets
the knee follow (a two-bone reach with the knee pointing over the foot), and writes each movement's stride on the
skeleton. The game (`src/gait.js`) moves the movement by the distance the figure is drawn moving, divided by that
stride, so a foot on the ground keeps still at any speed; a walk up to 2 m/s, a run above. Faults found on the way:

- A swinging foot that travels while it is near the ground slides, even if it lands with no speed. Each swing lifts
  first, then steps, then sets down (`rise` and `settle` in `GAIT`), and the turn's swing does the same.
- Keying a pose while the movement's recording is attached to the rig: every scene update puts the bones back to the
  keys already written, and the reach updates the scene to read the joints. Pose with the recording detached, then
  attach it to key.
- The exporter wrote each movement from 1/24 s, because the keys start at frame 1. Played from 0 by distance, the
  movement held its first pose for a frame and then ran a frame late: one frame of ground under a planted foot.
  `people-crew.py` exports with `export_anim_slide_to_zero`.
- The thread count changes some meshes. Rebuild the crew batch with `-t 2`, then rebuild Dune alone with `-t 4`
  (`--only dune`): his released mesh is the four-thread build, and at two threads his sleeve and belt rows miss
  their limits in `test-crew-fighters` by one or two pixels. Compare every rebuilt body's mesh buffers with the
  released file before installing it. A change to the movements leaves every mesh buffer as it was.
- A seated pose is placed by its lowest skin point. The export sets the lowest point of each frame on the ground, and
  the seats (`src/world/ash-bodies.js`) put that ground on the floor or the seat point, so the Ash raider's boots
  decide where his whole body sits. Lowering his feet, or letting a foot follow a shin that turned, lifted him off
  the hauler's bench and through the Dusthawk's roof. To bring his hips within `JOINTS.hipSwing`, the pelvis rolls
  under while the feet, and each foot's turn, stay where the seats were fitted; the chest takes back most of the roll.
  An extra pelvis roll also turns every child bone that the reach only aims: add the same turn to the thigh first, or
  the knee's own forward flips and the knee reads as bending backwards. Run `test-ash-ember-hauler` and
  `test-onfoot-figures` after any change to the ride.
- A thigh lifted forward pulls the cloth that follows the pelvis over it. Rook's and Odessa's coats stretched past
  1.6 times their length when the step into the car lifted the left thigh .8 rad; .6 keeps them within it
  (`test-crew-fighters`, "raised arms never stretch a triangle edge").

**Holding a thing (`src/hold-pose.js`).** After the movement is posed, each holding palm goes on its grip and the thing
is placed from the palms each frame. The palm is the arm's end in the reach, not the wrist: on the photographed crew
the skinned forearm and glove lie at an angle to the arm bones, so a reach that ends at the wrist bone misses the
palm by several centimetres. The gloves are 12 to 15 cm across, so a hand on a thing has its middle 5 to 7 cm from
the thing, and the check reads the hand's skin. The whistler lies across the forearms and the bonnet is held under
its back edge. A crate is held by its sides, each hand laid along its side:

- A hand that points its fingers at the side touches the crate with its fingertips only, and from the game camera
  it hangs 10 cm off the crate.
- Turning the hand on the forearm to lay the palm flat fails. The skin round the wrist is carried partly by both
  bones, so a turned wrist folds it into the crate, and a glove's cuff or a coat sleeve over the hand (Jax's cuff,
  Odessa's sleeve) stands 8 to 10 cm proud of the palm.
- What works: keep the wrist straight (the hand at its rest turn on the forearm), so the skin round it keeps its rest
  shape exactly; put the elbow level with the wrist off the side, so the forearm runs along the crate; then slide the
  wrist until the hand's middle is over the grip and the nearest skin of hand, wrist or cuff, read from the rest
  shape, rests on the side.
- Every bone a hold turns must be put back before the next pose (`armBones` in `src/rigged-fighter.js`, which now
  holds the hands as well). The animation mixer writes a bone only when its sampled turn changes, so a hand the
  crate had turned stayed turned under the bonnet that followed.
- The grips in `HOLDS` are measured on the thing as it is drawn. When a drawing changes a thing's size or origin
  (WALL-KEPT-LOOK put the crate's origin on its base and made it .62 m across, not .67), change its grips in the same
  commit; `tools/test-crew-motion.mjs` fails a hand left off the thing.

In `ash_smotherer.py`, `place_limb` turns the upper arm about its length so the elbow's hinge lies across the bend it
places, or the arm reads as bending backwards.

**The judge's sheet shows the whole person first,** at the nearest game camera: front, three-quarter, side and back,
and a strip of six frames of each movement the person makes. The judge (someone other than the builder) answers
"a person, whole?" before scoring the face: hands, feet, arms, legs, proportions and the movement. Any "no" fails
the round, whatever the face scores.

### Feet that carry the weight (PEOPLE-MOTION-STORY, 8 December 2026)

On 8 December the story and town people ran with no foot ever planted, slid a stopped carrier along on one foot, bent
knees and elbows past what a body allows, and the box stand-in's knees bent backward. Every check passed. How the
people view (`src/world/story-people-view.js`) and the stand-in (`src/onfoot-figures.js`) move legs now:

- **A foot is a thing on the ground.** Each foot has a place on the ground and stays there while it carries the
  weight. The gait moves on by how far the person has moved, never by the clock, and a foot in the air swings to its
  next place. Setting off, the lead foot starts half way through its swing, so both feet start under the hips. A
  stop turns the swing into a step home, and a person standing still steps one foot at a time to turn, to sit down or
  to stand up. A person held in place while the walked distance runs on (the camera stand) walks on the spot: the
  ground slides back under the feet.
- **The stride comes from the leg** (`src/stride.js`, shared by both): a walking stride from the leg, within
  `GAIT.walkStride`; a running stride from the leg and the speed by Alexander's rule (2.5 legs times the Froude number
  to the power 0.3), within `GAIT.runStride`, so a run has moments with both feet in the air. The speeds stay as they
  are.
- **The legs are drawn from where the feet are.** The hips come down as far as the legs need to reach both feet. Each
  leg is bent by its two lengths, with the knee in front of the line from hip to ankle, square to that line in the
  plane the foot faces. Bending the thigh by a roll and then a pitch flipped the knee (to -134 degrees) whenever the
  leg pointed backward, as a running heel kicks up; turning the leg's frame onto the line does not.
- **The sole's profile.** The underside of each foot is kept as its lowest point in each centimetre from heel to toe.
  A foot rolls on the flat of its sole (a boot's upturned toe is no place to roll on), up onto its toes when the ankle
  would bend past its range, and no point of the underside goes into the ground.
- **Measure the joints as drawn, and correct by the difference.** A body drawn at a different scale across, up and
  forward (auntie-solder-folk is 0.71, 0.91 and 0.81) turns its joints differently from what the rig was told: a
  planted foot crept at a tenth of the walking speed and an ankle read 31 degrees bent. The view now reads the ankle
  from where the joints are, aims again by the miss, and keeps the difference between the bend it gave and the bend
  that shows for the next frame. The joints' ranges are set in `poseBone` from `JOINTS`, measured at rest from where
  the joints are.
- **A carried thing is placed from the hands.** A hauler's sack is set each frame between the palms as they are drawn,
  as wide as the gap between them and no deeper than the room in front of the body; a bucket hangs from the palm by
  its bail, with the arm turned out so it hangs clear of the hip. The drawn sacks of the Tin people are held the same
  way, so the porter no longer carries two at once.
- **The box stand-in was mended, not rebuilt.** Its legs are far shorter for its height than any adult's (hips at
  0.37 of its height), so its stride is drawn, and judged, as for an adult whose hips stand where its hips do.
- **Faults met on the way.** A run that stopped switched its stride to a walk's on the first still frame and dragged
  the planted foot 126 cm; the gait now changes only while the person moves. A running foot that settled at 85% of its
  swing landed far ahead with the hips sinking; it settles at 96%. A foot pitched differently in two passes of the
  leg fit landed twice in one step; each pass places the ankle for the pitch the last pass chose.

### A group that walks, stops and sets off like people (PEOPLE-WALK-NATURAL, 11 December 2026)

Kyle watched Day 4's people march in step like soldiers and halt with a left-right stamp. The walk in
`src/world/story-people-view.js` and `src/world/jobs/story-people.js` now:

- **Each person walks a little differently, the same way every time.** A number drawn from the person's id
  (`personNumber`) sets a stride of the person's own that wanders by 5 per cent over 3 to 5 m, an arm swing of the
  person's own, and where in the step the person sets off (`walkOffset`, spread over the cast by the golden ratio, so
  people near each other in the cast, often one group, are far apart in the step). A fixed difference of 5 per cent
  was not enough over a 7 m walk: two of three still walked in step.
- **A walk gathers pace and slows** (`WALK_EASE`): a beat of the person's own before setting off, half a second to
  gather pace, and the last 0.7 m slower.
- **Arrive with the feet together, not in mid-stride.** Over the last three strides the walker lengthens (by no more
  than 12 per cent, and to no more than 0.82 of the height) or shortens the stride, within its limits, so the body
  arrives as one foot swings past the other (`ARRIVE`), planned against the person's own stride without its wander.
  Planning over five strides reached back into the middle of the walk and brought one pair nearer to walking in
  step (0.71, where round 1 had 0.5). Round 1 let the body arrive wherever the step happened to be: one walker stopped with both feet planted a
  full stride apart and the hips 8 cm down, and the stop then held that stance for half a second, which the look judge
  read as a fencer's lunge at 7.5 m. A step that lasts a tenth of a second in a walk is a pose once the body stops.
  Shortening the last step instead put the last stride below `GAIT.walkStride`, and lengthening strides freely put a
  hip past 30 degrees behind; planning the arrival keeps every stride inside both.
- **Measure hips above the feet, not above the person's place.** The stand's ground is not level: after the 7 m walk
  the feet stood 5 cm lower against the person's place than before it, which read as hips 5 cm down at rest. Above the
  lower foot, the hips stood within half a centimetre of where they started.
- **The browser stand redraws between game steps.** A look stand that steps the game itself also draws frames of the
  game's own in between, with no movement; a walker the view takes for stopped (no movement for 0.07 s) starts the
  step again. A plan found in node can fail in the browser, so film the stop before believing it.
- **At ease, slowly.** A foot a few centimetres out of place stays there; one that must step waits a pause of the
  person's own and steps slowly and low, so the stop is not a stamp.
- **Measure the stop for every person on the stand, not only the one in the picture:** the widest the feet stand
  apart and the lowest the hips sit, from a second before each person's stop to a second after, against the same
  person walking steadily. The camera stand (`tools/scenarios/people-stand/walk-group.mjs`) records feet and hips for
  every frame.

### Arms at ease, and a slit that laps (PEOPLE-REST-ARMS-AND-SKIRT, 11 December 2026)

- **A standing person's arms are not straight.** At rest each forearm bends 0.24 to 0.38 radian at the elbow (from
  the person's id), the upper arm comes a little forward and in, and the forearm turns so the palms face the thighs
  (`EASE` in `src/world/story-people-view.js`). The ease comes in as the walk stops and goes as it starts; a carry, a
  wave, a task, sitting, sleeping, a cart and a run pose the arms their own way.
- **A gesture's yaw is about the upright, not along the bone** (`poseBone` takes the standing figure's axes). Turned
  by yaw, a bent forearm swings sideways, so the same yaw on both arms bends one elbow more than the other (12 degrees
  apart on the stand). Mirror a forearm's yaw by side, and measure both elbows after any turn.
- **Measure a swing frame by frame, not from stills.** The arms followed a stride counted from where each foot last
  stood, so a foot in the air counted where it had left the ground: the hands jumped from one end of the swing to the
  other in one frame at every footfall (0.27 to 0.30 m in 0.05 s). Every still looked right. The stand now records
  each hand and elbow every frame (`walk-group.json`); a hand moving more than about 0.12 m in a twentieth of a second
  while walking is a jump. Count anything that follows the feet from where they are drawn (`swingPlace`), and against
  the person's usual step, never the step of the moment: that falls to almost nothing as a walk ends, and 5 cm between
  the feet then read as a full stride the other way.
- **A slit opens as far as a leg pushes it.** With each edge of a front slit weighted wholly to its own thigh, a
  stride parts the two halves by the whole distance between the legs, and the far leg shows through from the thigh
  down. `slit_part` in the shared builder (`tools/blender/people-story.py`) sets the share of the legs' spread by which
  a front slit opens; the cloth beside it eases to its usual weights over twice the vent's width. Walker 4's smock
  takes 0.35. A rebuild for weights alone keeps the points, picture positions and picture: compare the old and new
  file attribute by attribute before committing it.

### Hands at rest, and a skirt that follows both legs (PEOPLE-REST-ARMS-AND-SKIRT round 2, 12 December 2026)

- **The walker bodies have no finger bones.** Their rig has 17 bones, and a hand is one bone. The fingers are posed
  when the body is built (`hand_pose` in `tools/blender/people-walker.py`), so the build sets how every hand of that
  body looks, at rest and on a carry. Bends of 8 to 16 degrees a joint, on the base hand's spread, read at 1 m as a
  stiff, spread claw. `RELAXED_HANDS` bends most at the knuckle and least at the tip (index 30, 25, 12 degrees, up to
  the little finger's 42, 32, 16), and `gather` (0.7, an option of `add_hands` in `people-story.py`) turns each finger
  toward the middle finger at its first knuckle, so the fingers lie together.
- **Check a rebuilt hand by where the points went, not point by point.** A new bend changes the hand's points and
  their places in the picture, so a file compared attribute by attribute differs nearly everywhere. Instead, find each
  old point in the new file: in the four rebuilt bodies, every near point that moved lies on a hand.
- **The palm faces the thigh from a turn at the wrist.** The bodies' hands are built palm forward, as photographed. A
  turned forearm alone swings the hand in front of the body. `EASE.wrist` turns the hand bone about the upright, mirrored
  by side, by the ease. It never turns a hand that holds something (a held thing hangs from the hand's bone) or an arm
  that a wave, a carry, work or a seat poses.
- **A long skirt's back follows the back leg fully.** With `follow` (1, 0.5), a leg swinging back pulled the smock's
  back only halfway, so side on the thigh showed above the hem. Walker 4's smock now follows both legs fully
  (`follow` (1, 1)); only the weights changed.
- **Film the close views on a sheet of their own.** The 500 KB limit on a looks sheet holds a sheet of four rows of
  four. The stand makes the hands and side-on views as `PEOPLE_WALK_SHEET=close`, and the carries and waves as
  `PEOPLE_WALK_SHEET=work`.

### Two hand shapes in one body, and fingers that read at 1 m (PEOPLE-REST-ARMS-AND-SKIRT round 3, 12 December 2026)

- **One built curl cannot serve every pose.** The relaxed hand that suits rest and carries cups a raised hand into a
  beckoning one and hooks hands held out. With no finger bones, a body carries a second hand shape as shape keys
  (glTF morph targets): `openL` and `openR`, stored only for the hand points, blended by the game
  (`morphTargetInfluences` in `story-people-view.js`). A wave opens the waving hand; showing the hands opens both.
- **Make the open shape before the hand is thinned.** `add_hands` poses the hand a second time from the same points
  and stores each point's move as a point attribute, `open`. Blender's thinning (decimate) carries a point attribute
  with the points it keeps; it cannot be applied to a mesh with shape keys. So the far body is made first, the
  attribute is removed from it, and `open_shape` in `people-walker.py` writes the shape keys on the near body last.
  `fit_rest_pose` turns the arm's points about the shoulder, so the moves are turned by the same angle
  (`turn_open_shape`).
- **An open hand is straight from knuckle to tip, with the thumb out in the palm's plane.** `OPEN_HANDS` bends each
  finger joint back 3 to 6 degrees and spreads the fingers a third again of the base hand's spread (`OPEN_GATHER`
  -0.35). The base thumb stands about 30 degrees out of the palm toward its front, so with the first finger it makes a C;
  `thumb_flat` turns it into the palm's plane and `thumb_out` a further 15 degrees away from the first finger
  (PEOPLE-WAVE-AND-SHOWN-HANDS round 2). The looks that judged the open hand before that round were of the far bodies,
  which have no open hand (next bullet).
- **Film the level the player sees (PEOPLE-WAVE-AND-SHOWN-HANDS round 2).** A body with two levels is drawn near or far
  by its distance from the viewer the scene hands the people view (`FAR_LEVEL_METRES`, 12 m), not from the camera. The
  walk-group stand handed it a viewer more than 12 m away, so every walk-group sheet until that round showed the far
  bodies, even at 1.3 m: the open hand was never on film, the judge scored the relaxed hand built into the far body as a
  "cupped claw", and elbow, cuff, resting-hand and skirt marks were judged on bodies a player sees only beyond 12 m. A
  stand that films people draws, in each shot, the level the game draws for a player at the camera (as the Bo,
  clinkers-boy and Miss Quill stands, and now walk-group, do), and records which body was hidden. Before reshaping
  something a sheet shows, check that the sheet draws the thing changed: read back from the scene which mesh is visible,
  not only what its settings are.
- **Thicker, rounder fingers.** At 1 m the base hand's fingers read as thin, pointed claws. `thick` (1.3) pushes each
  finger's flesh out from its bones' line, `blunt` (0.5) adds up to half as much again toward the tip of the last
  joint, and points past the tip are drawn back, so the finger ends round.
- **A wide garment needs a wider arm.** The bedroll Walker's flared tunic put the hands on its front at rest.
  `EASE_WIDE` in `story-people-view.js` brings that body's arms in less (0.35 radian), named by the body.
- **A file over its limit lowers its picture, not its shape.** The shape keys add about 25 KB to a walker file. The
  export lowers the picture's JPEG quality two steps at a time until the file fits, and prints the quality it used.
- **Find an arm pose by where the palm faces, not by eye (round 4).** An open hand is only as good as the way it is
  turned: the round 3 wave showed the back of the hand edge on, and shown hands faced the ground. Load the body's file
  in Node with three.js, pose the arm exactly as `poseBone` does (the standing figure's axes, the angles in the order
  yaw, pitch, roll, as `angles` is made in `story-people-view.js`, the elbow kept to its range), read the palm's facing
  from the relaxed hand's curl (the open shape's moves, less their part along the hand bone), and search the angles for
  the palm, fingers and wrist place wanted. First check that the script reproduces what the judge saw. A script that
  took the angles in three.js's default order (pitch, yaw, roll) gave poses that looked nothing like its numbers on
  film. The poses live in `OPEN_ARMS`, used only by bodies with the open hand shape.
- **A thumb that stands off the palm turns toward the first finger in three dimensions.** The base thumb stands off
  the palm as well as across it, so turning it within the palm's plane closed little of the gap (12 degrees of 27).
  `thumb_in` (0.55) turns it at its first joint straight toward the first finger's line (23 of 43 degrees).
- **Before easing an arm's angles, look at the body (PEOPLE-REST-ARMS-AND-SKIRT rounds 5 and 6).** Easing the walker
  bodies' elbows from 93 to 75 degrees ended walker-1's flap but not walker-3's block: his shoulders and elbows were set
  on his arms' upper edges, 4 cm outside the middle of the arm measured across the front photograph, so his elbow
  turned about the sleeve's surface, and his upper arm, which runs into his vest on that photograph, was drawn 1.4 to
  1.9 cm thick (the reach from the bone's line to the one edge found). Measure each arm across the front photograph
  (its two edges at points along shoulder, elbow and wrist) and set the joints on its middle line; where only one edge
  shows, give the ring the width of the rings whose two edges were found (the `one_edge` option of `limb`, set on walker-3
  in PEOPLE-WAVE-AND-SHOWN-HANDS round 1). A sleeve's closing disc painted in the wrist's skin reads as the pink inside of an
  empty sleeve as soon as the wrist bends: turn the cuff's cloth in toward the wrist and leave its middle dark. A forearm
  turned off the upper arm's line at the elbow still squashes it, but neither a wider pose nor a gentler wrist mends a
  body: round 5's wider shown hands and round 1's gentler wrist (the fingers turned out to the side) both read as a
  shrug, and once the cuff was turned in, round 4's wrist bent 32 to 35 degrees showed no gap.
- **A person's place is also a walking position (Juno, 12 December 2026).** A seated or standing person's place is
  checked against the walk grid cut from the drawn solids, at the 0.34 m body radius, so a few centimetres can put a
  body inside a kerb, a drum or a post: moving Clinker's seat 6 cm toward the Girder Bridge's kerb (`f35b4c07a`) turned
  `test-river-crossings-walking` red for a night. When a card moves where a person sits or stands, run that place's
  walk suite as well as the look.

### A person on a jointed base body (the chosen way, Kyle, 4 December 2026)

Kyle chose this way for the rebuild of the cast on 4 December 2026, with the head carved from the photographs,
and chose it for the player's own arms the same day ("We will go with B"). Every person seen close is built this way from now on. The batches are the
`PEOPLE-REBUILD-*` cards.

**The recipe, in four parts.**

1. *The body.* Quaternius's "Universal Base Characters [Standard]", CC0, read from `DUEL_ART_LIBRARY` (nothing from
   the library is copied into the repository). A woman is built on the female body and a man on the male body. The
   body gives the hands with their fingers, and the joints. Clothes are shells measured from the person's
   photographs, a ring every few centimetres, bound to the same joints. One picture wraps the body.
2. *The head.* The head, the hair and the neck are carved from the person's photographs, as the carved bodies were,
   and follow the head and neck joints only, so the head turns as one piece and no edge stretches. The cut lies
   under the collar or scarf; the body keeps its own neck inside the carved one. Hold every point of the head inside
   an oval seen from above (`oval` in the head builder): a carve cuts the front outline against the side outline and
   leaves corners that stand out of the brow as spikes from a three-quarter view.
3. *Hard things worn on the body* (a mask, a visor, a pack, pouches) are solid pieces fixed to one joint each. They
   are never painted flat on a shell that bends.
   A rolled sack needs two projections. Paint its length from the full-body views and its spiral end from the profile.
   The smotherer's profile wrapped around the whole sack put bright stripes on the side facing the player.
   For work at a fixed prop, measure both animated wrists against the prop in the ordinary game camera.
   The smotherer's first working pose left each wrist half a metre from the burner.
   A fitting needs a real fastening. Cinder’s belt cylinder disappeared when its separated surface was joined to
   the trunk. The loop from the belt to the cylinder’s shoulder keeps it attached. Hold a fitting on its joint,
   then blend that motion into the surrounding cloth. Picking joint weights independently from the nearest piece
   stretched a trouser edge at her hip when she entered the car. Check that movement as well as the raised arms.
   Compare the front mask to the photograph at each shoulder. Rook's pale vest matched the studio wall,
   and the automatic outline found an armpit inside his chest. Mark the occupied cloth between the
   vest seams by hand. Keep the air beside the arms open.
   A closed-looking glove can still turn into holes in the raised-hand view. Nell's right arm alone kept
   3,238 triangles at the far level. Taking the two outside surfaces of the fitted sleeve and fingers on
   each sightline closed it. A finer surface pass separated seven fingertip edges where four faces met.
   Check the hands raised, the closed edges and the triangle count at both distances.
   A grey hood or worn shirt can match the studio wall. Dune's first cut lost the temple and part of his jacket.
   Trace the inner edge of the cloth on each photograph where that happens. Keep clear air beside the face or sleeve.
   Compare the profile at talking distance and with both arms raised.
     A pack, mask or goggle rim can pull the neck onto the wrong joint. Transfer the carved neck and jaw through
     the reduced mesh, keep the fitting on its own joint, and check the actual story turn at all three sample times.
     For a metal knee pad, trace the space behind it in profile. Bind the plate to the shin and spread the pull
     along its leather backing and the trouser cloth. A straight distance through the space pulls the opposite leg.
4. *The checks.* `tools/test-people-bodies.mjs`: no edge outside the shoulder stretches more than 1.6 times when the
   arm turns, the arm travels, and no patch of backdrop is left. Then the camera stand, beside what the game draws
   today: `PEOPLE_STAND=cinder PEOPLE_STAND_TRIAL=cinder node tools/browser-harness.mjs scenario people-stand`.
   For a photo comparison, read the distance level from the GLB node. The released carved bodies have different mesh names from the jointed bodies. Match the pose in the photograph before casting rays. Vesper’s photograph shows her arms open and her game rest pose lowers them.
   Around the sleeve and belt, count missed garment and covered studio separately for each body and distance. A solid carved trunk can score zero garment misses while filling the photographed gap. Record any accepted excess against the released garment count, with its source coordinates. Future fits may only lower the accepted limits.
   Use Blender `-t 2` to reproduce Vesper’s selected mesh. At four threads the same triangle count gave different vertex and index buffers. Her private fixture compares both buffers with the installed body.

**The three worked examples.** Give a builder the one nearest to its person, and few pieces at a time.

| Kind of person | Builder | What a new person needs |
| --- | --- | --- |
| A story person, who stands, sits, walks and talks | `tools/blender/people-story.py` (Clinker) | One row of `PEOPLE`: the crops, the joints read off the front photograph, the hand boxes, the rows where each garment starts and ends. Four to six rounds of pictures. |
| A crew fighter with the twelve released movements | `tools/blender/people-crew.py` and `people-head.py` (Cinder) | One fitting per person. Place the shoulder joint in the middle of the sleeve. The near and far models each draw three closed parts in one draw. |
| The player's own arms | `tools/blender/people-arms.py` (all eight crew) | One row: three boxes on the photographs (bare forearm, glove, sleeve cloth) and the length of the rolled sleeve. |

Cinder's respirator, belt pouches and cylinder now project from her clothes. The far version reduces the same three closed surfaces to 1,720 triangles. The trial of the player's hands also showed that the fingers did not close fully round a handle. The hands batch records that result.

For a first-person arm with a heavy wrist guard, take the wrist-to-elbow line from the fitted joints. On Tusk, the plate pulled one wrist turn flat in the game. Two cross-sections through the forearm let the plate turn with his hand while his elbow held its angle. A stray finger weight on a vertex 180 mm behind the wrist stretched a sleeve edge. Check the posed mesh and the game picture after cutting those sections.

At a held item, measure the skin on the fingers and the heel of the hand separately. A triangle at the base of a finger can take most of its weight from the wrist. Record the finger weights and the item's closed surfaces before deciding what a finger rotation can fix. Measure a free hand in its wrist frame when comparing two clips that carry the wrist to different places.

When hand models replace the game files, keep the old camera positions and the old pictures for comparison. Read each new hand through the normal crew selector as well as the art stand. Check the model hash at both equipment-camera entries: an empty evidence folder, which uses the last reviewed shot list, and a freshly written manifest. In Blender, count the meshes driven by the exported armature. Import can also create a hidden bone-display mesh; that mesh never reaches the game.

**How a batch of the rebuild runs** (every `PEOPLE-REBUILD-*` card; the card names the people).

1. *Room and one model job.* Before every Blender or browser run: at least 6 GB of memory and 20 GB of drive C: free.
   List the processes named `blender`; if one is running that is not this card's, wait and look again. Never stop a
   process that is not this card's. Blender is `C:/Users/kyleb/AppData/Local/Programs/Blender/current/blender.exe`,
   run without a window.
2. *Photographs first.* A person who has not been photographed gets a set by the recipe in
   `tools/blender/references/night-1/people-photos.md`: front, left side and back with the arms held out, and the
   head from the front and the left. The person's sex, age, build and clothes are those the cast list gives
   (`CAST` in `src/world/cast.js`). Nobody is built from another person's photographs.
3. *One person at a time.* Build the body by the worked example nearest to it, into
   `public/assets/models/wasteland/trial/<id>.glb`. It has to pass `node tools/test-people-bodies.mjs trial/`,
   `node tools/test-people-whole.mjs trial/` and the movement checks (the section "A person, whole, before any
   detail"), stay within 8,000 triangles, and be no larger than the file it replaces.
4. *The sheet.* Photograph it on the camera stand beside what the game draws today, and publish one sheet a person
   in `docs/board/looks/people-trial/`, named with one word and no hyphen (`auntie.jpg`, `armsrook.jpg`: the
   placement check takes a hyphen there for a raw photograph), 500 KB at most. The sheet shows the whole person first
   and a strip of each movement, as "A person, whole, before any detail" says. Look at the sheet, and write in the change note
   what is still wrong on it, in plain words, with the measures: bytes, triangles, seam, arm travel, backdrop, and
   the minutes the person took.
   For a story row, capture the actor that the released location actually loads. Odessa’s old welding-bench body and Wren’s old Dace body differed from their crew bodies. Keep the same camera, action and tools on both sides of the comparison.
5. *The move, as a second commit on the same branch.* The body goes to its own place (a story person to
   `public/assets/models/wasteland/people/<id>.glb`, a crew fighter to `crew/<id>.glb`, a player's arms to
   `first-person/hands/<id>.glb`). The cast list points at it, and that person's stand-in rows and exceptions are
   deleted. Today's file, and the part of its builder that made it, are deleted when nobody else uses them. The
   person's lines leave the list of expected failures in `tools/test-people-bodies.mjs`. The builder is entered
   in `tools/test-blender-output.mjs` and the body in `public/assets/models/CREDITS.md`. The copy in `trial/` is
   deleted.
6. Claude judges the sheet and looks at the person in the game before the merge. A fault that needs another round
   comes back on the card.

**Faults met while building the first one (Clinker).**

- **The game holds no recorded movements for a story person.** Its code turns seventeen named joints each frame,
  about the standing figure's own axes, from the pose the file rests in (`poseBone` in
  `src/world/story-people-view.js`). A body meets that with the same joint names placed at the person's own joints.
  The library body's sixty-five joints and their names are not needed in the file.
- **Join the library body's split skin before thinning it.** The body arrives split along the edges of its own
  picture (down the back of the head, round each ear, round the neck). Thinning opens each split into a crack. Import
  it with `merge_vertices=True`.
- **A mask's outermost pixels are half backdrop.** Spreading colour outward from the whole mask spreads that pale
  rim, and a stretch of cloth that no photograph sees then fills with pale stripes. Spread from the mask shrunk by
  two pixels (`shrink` in `photo_model.py`).
- **A point that no photograph sees repeats the cloth beside it, folded back and forth.** Repeating the one nearest
  pixel draws a ladder of stripes.
- **Arms away from the body in the photographs give each sleeve its own surface.** The sleeve is measured across
  the arm between shoulder, elbow and wrist on the front photograph. The coat is measured row by row with the arms
  left out below the armpit. Nothing joins the two, so the arm check finds no stretched edge.
- **Keep the front of a long coat joined over the lap.** Give only the back vent separate edges. Blend the two thigh
  weights across the centre of the front panel, so one raised knee stretches the cloth between them. Let the lower
  rows partly follow each shin so the hem hangs across seated knees. Sample cloth beside any photographed opening
  when dressing the closed front. Leave the hem uncapped.
- **The neck is a plain column inside the collar.** A strong library body's shoulder muscle climbs beside the neck
  to above the chin's height. Cut off at one height, it stands out over the collar as a frill. Ease the column in
  over three centimetres from just above the chin.
- Check the full length of the gap between the glove and belt against the original front photograph. A few correct samples can miss an entire pouch edge. Compare the colour of a missed ray with the studio on the same row. Preserve one-pixel openings at both distances when fitting the surrounding cloth.
- Fit the carved throat into the reduced story mesh and turn the head through its talking motion. Where a scarf meets a rigid mask, ease the weights through the cloth behind the mount. Cinder's direct chest-to-head join stretched a 3.47 mm edge to 2.407 times its length in repair.
- **A collar's edge is one sloping plane,** low at the throat and high at the nape, drawn in to the neck behind. An
  edge raised only at the back shows sky between neck and collar from the side.
- **Look with back faces hidden as well as shown.** A plain render draws both sides of every face, and that hides
  the cracks and open lids a one-sided view shows.

- **Measure where a fingertip ends as well as what it touches.** A cap touching the side of a handle can disappear behind it in the game. Before replacing an arm, record the old mesh’s visible cap in the mount’s space. Fit the new skin to that endpoint. The base figure’s last joint marker may end before the skin does. Check the whole posed finger surface, including triangles shared with the palm, for overlap. Confirm the four cap patches are still visible in the ordinary camera with the prop drawn.
- **Check the joint weights of the skin that enters a handle.** On Tusk, a corner below the little finger followed the wrist by 99%. Curling the little finger left that corner inside the Taser. A small shape change at that grip cleared it. Swap to another item in the ordinary game and check that the hand returns to its usual shape.
- **Count what the hand covers.** Photograph the ordinary hold first. In the same frame, count the visible pixels of a small light with the hand drawn and with it hidden. Keep the prop in both passes so its own rim casts the same outline. Rook’s coil looked clear on the sheet while his hand still covered 77 of 344 light pixels.
- **Paint bare skin in code, from where each texel lies on the arm** (PEOPLE-ARMS-SKIN, 5 December). A bake of the
  base body's skin left hard-edged patches, and an 11-dot photograph stretched over a forearm showed as pale and grey
  blocks; Kyle read both as a skin condition. `tools/blender/people-arm-skin.mjs` gives every texel its place on the
  arm and draws one even tone from the rebuilt body's face, soft shade where skin meets glove, leather or sleeve,
  faint nails and a fine grain. Two parts of an arm must never share texels: the arm builder laid the forearm over
  the fingertips' patch, so a nail drawn there would also mark the forearm. The painter gives the fingertips their
  own rows first. A glove chosen face by face ends in a zigzag across the finger's last bone (here from a quarter
  short of the joint to two thirds of the way to the tip): draw the skin faces short of the glove's furthest corner
  as the glove's leather, so each finger ends in one clean ring, and start the nail past it. `test-first-person-gear`
  fails any hard step or identical 8 by 8 block inside the bare skin. Before drawing a wrist piece as skin, look at
  today's frames: Rook wears a cloth wrap at the wrist, and drawing it as bare skin turned his forearm a flat doll
  pink at game size. Draw a cloth wrap in code from each texel's place on the arm: turns of a strip about 24 mm wide
  wound round the arm at a slant, a thin dark edge and a soft shade under each overlapping turn, a streaky weave, a little dirt and a
  tucked end. The arm has no forearm joint and the wrist bends, so find the forearm's line from the wrap itself, as a
  tube: its direction is the one most nearly at right angles to every corner's normal, and its centre the middle of
  the circle that best fits the corners seen end on. A line through the wrist and knuckles lies 30 degrees off.
- **A small photograph gives colour, not a close-up texture.** Take the colour of the actual glove and sleeve from the crew photograph. Draw leather grain, knuckle wear and cloth threads at the atlas size. Read the final screen colour from pixels occupied by that material with the game’s lights and camera still in place.
- **Match the arm the player sees to the body they meet.** Sample the sleeve, forearm wrap and glove on the person's rebuilt body. Photograph those same surfaces on the body and the player's arm under the same game lights. Compare each colour channel only where that surface is visible. Put the two pictures beside each other so a dark cuff cannot stand in for the sleeve. Count the visible pixels when choosing the pose. Cinder's wrench showed two sleeve pixels, while her launcher showed more than 200. If the game arm is unexpectedly dark, read the exported texture as well. Converting Rook's sRGB samples twice wrote 20/14/10 into the glove where the source was 79/66/55. Tusk’s reference initially showed only two sleeve pixels because the yard fighter stood in front of his photographed body. Hide that fighter for the reference exposure, restore its previous visibility, and keep the surface mask whenever a measured patch falls below 12 visible pixels.
- **Check a resting hand from its curled pose.** Measure fingertip spacing across the palm after the fingers have curled. Rook's fingers drew closer to the wrist while their tips stayed 80 mm apart. Adjust the sideways angle at the first knuckle, then check the ember pot picture for a loose, gathered hand.
- **Check the wrist after reducing the mesh.** Rook's wrist grew 25 open edges when the reducer treated UV seams as separate pieces. Import the base with `merge_vertices=True`, then reduce it. Cut rings at the photographed cuff and glove edge before assigning materials. A long triangle spanning the edge paints a point of leather down bare skin. When adding rings through a sleeve, give vertices at the same depth the same share of wrist movement. Separate face cuts on Dune gave neighbouring vertices different weights, stretching a 5.4 mm edge to 22.1 mm during a wrist turn.
- **Rest the arms after painting.** Project the sleeves while the arms expose their sides in the photograph. Rotate
  each sleeve, its hand and its joint centres together about the shoulder before export. Curl each successive finger
  joint towards the palm with a smaller bend at the thumb. Ease the index finger open a little more than the ring finger.
- **Carve the face before projecting its portrait.** Trace smooth rings around the occupied front and profile
  silhouettes. The nose projects beyond the cheek only near the centre of the face. Blend the portraits by the
  angle around the head. The side of the nose should still take colour from the front photograph.

### A child's body (PEOPLE-REBUILD-NIGHT-2, 5 December)

- **A child is built from the child's table, never from an adult made smaller.** The table is
  `tools/blender/child_proportions.py`, with a row for 6, for 9-10 and for 14. Each row sets the height, the heads
  tall, the legs as a share of the height, the shoulder width in heads, each bone's length and each part's girth.
  The base body keeps its own joint names. `tools/blender/people-wim.py` builds Wim's plain body on the female base
  from the six-year-old's row, and the plain grown woman beside her for scale.
- **Measure the crotch on the trunk only.** A child's legs meet near the middle line, and a crotch measured on every
  point there runs down the inside of the thighs.
- **A grown woman's chest, waist and hips stay unless the trunk is reshaped.** Stretching the bones leaves them.
  Pull the trunk, with the tops of the thighs, towards the table's sections at the hips, navel and chest, then smooth
  it.
- **Stand bare feet on open ground.** The camera stand's usual spot in the home yard draws its ground a few
  centimetres above where people stand, and bare feet vanish into it. Wim's stand file finds the nearest open ground
  first.
- **The story rig has no finger joints.** A child who points uses the whole hand; the fingers are drawn together
  before export.

### A dressed child from photographs (PEOPLE-REBUILD-NIGHT-2, Wim, 6 December)

`tools/blender/people-wim.py` dresses Wim by the story builder (`people-story.py`, loaded as a library) and the head
builder, then makes the crew's three closed parts at two distances. What was learned:

- **Carry the weights to the closed parts by nearest surface, not by `bind_body`.** `crew_rig.bind_body` expects a
  grown body's proportions. Each closed piece takes its weights from the shells it was made from (a data transfer
  from the nearest face), then at most four joints a point, normalised.
- **Mend the wrapped seams after thinning.** A thinned face that crosses a tube's or the head's wrapped seam takes
  picture from both edges and draws a zigzag streak. Move its corners on the smaller side across to the larger side.
- **Mask the near arm in the profile.** When an arm hangs across the coat in the side photograph, the coat would take
  the arm's colour. Blank the arm's box in the side view's coat outline and draw the coat's front edge straight
  through it.
- **A hat with ear flaps needs its false wall cut.** The two head outlines make the head solid out to the flaps in
  front of them too, and that wall takes the cheek's colour from the side photograph. Keep the head in front of the
  flaps within the skin of the face (not the hair over the cheeks, which leaves a ledge at the mouth), the neck and
  the jaw line, and behind the face below the ears within the neck (`spec['flaps']`, used by `carve_head`).
- **Measure colours in the game, not by eye.** The stand file reads small squares of jacket, face, hat, leggings and
  boots off a picture the game draws and prints them beside the same places on the photograph; `spec['shade']`
  multiplies each part's picture until they agree. The jacket's upper half draws darker than its skirt in the
  Scablands' sun, so one factor cannot bring every place on it within 15 a channel.
- **Measure the neck on a level cut.** Points alone miss a coarse neck. Cut the surfaces that the head and neck joints
  carry at the middle of the neck joint, and the head at its widest, across and front to back.

Round 3, her head alone (`carve_head`, `repaint_head`, `keep_head` in `people-wim.py`):

- **The head builder's method cannot cut under a child's jaw.** `people-head.py` carves in 3.5 mm levels, traces
  the surface in rings from each level's middle and smooths it from level to level, so the notch under the chin
  fills in and the jaw and throat become one slab. Carve in 2 mm cells instead, take the surface from the cells'
  own outer faces, remesh at the cell size and smooth it, and measure the side outline against the side head
  photograph's (`profile_gap`, printed and kept in the file as `profileGapMm`): Wim's is within 2.7 mm.
- **Fit each level's oval to the head in front of the hat's band.** Where the flaps hang free, the band behind
  the neck is far wider than the jaw, and an oval as wide as the band leaves the jaw and neck square. Cut the head
  across at several heights (a section drawing) to see this; the game's picture hides it.
- **Flaps are plates, found from the knit.** Mark the knit in both head photographs (unsaturated and dark), take
  each flap's four edges level by level, fit each edge as one smooth curve over the height, and carve a plate
  between them. Edges taken level by level leave thin fins.
- **Thin the head before painting, and keep it.** The near level keeps the painted head exactly; the far level
  thins it further. Hold one point in each 4 to 6 mm of height down the middle of the face, the one furthest
  forward, or thinning rounds away the brow and the corner under the nose. Holding every point there leaves a
  ridge and a seam down the face.
- **No wrapped picture for a head with flaps.** A picture wrapped by angle and height gives the flaps and the jaw
  behind them the same pixels, and squashes the underside of the chin to a line. Draw the face as one piece seen
  from the front, each flap's outer and inner face as seen from the side, and the rest wrapped by direction round
  a point inside the head. Smart projection of a thinned surface makes hundreds of one-triangle pieces whose edges
  bleed into each other at a distance.
- **Choose each point's photograph by its own facing too.** The story builder chooses by the direction from the
  head's middle, which suits a round head; the sides of a narrow jaw then take one column of the front photograph
  as a streak. `repaint_head` adds twice the surface's own facing.
- **Treat the backdrop blue as missing.** Picture pixels much bluer than red and green (the photographs' blue,
  however dark) are filled from their neighbours, which took the blue specks off the boot soles.
- **Render a body file's shape at rest.** A file opened in Blender shows the first frame of its first movement, so
  set the rig to its rest position before judging a grey picture of it.

Round 4, her lower face (`carve_head`, `repaint_head`, `jaw_gap` in `people-wim.py`):

- **Trace the jaw from inside the front photograph.** Ear flaps and hair hide the jaw in the outline, so the
  outline cannot carve it. Trace where the lit skin meets the shadow under the jaw, the flaps, hair and knit,
  column by column, fold the two sides together, and make the jaw's underside the side photograph's line under the
  chin, raised by the traced edge's rise and set back as the face turns towards the ears. Measure the game's front
  outline against the traced edge (`jaw_gap`, kept in the file as `jawGapMm`) as the side outline is measured.
- **A flattening rule must not read levels it does not belong to.** The head builder flattens the cheeks to a plane
  set from the face's front edge over the levels around each height. Below the mouth those levels reach the throat,
  and the plane cut the chin to a narrow tab with a straight edge each side. Fade such a rule out below the mouth,
  moving the allowed depth evenly from the plane's to the oval's: a fade over a few millimetres leaves a ledge that
  faces down across the cheek and draws a line at the corners of the mouth.
- **A collar that stands up round the neck is carved with the head.** A wall of cells round the neck, its top at
  each angle as both head photographs show the knit, painted from the head photographs and unrolled round the neck
  as its own piece of the picture. The jacket shell stays as it was.
- **Blend photographs by a smoothed facing, after matching their colours.** Smooth the surface's facing over its
  neighbours before weighing the photographs, weigh each by the square of how squarely the point faces it and by a
  softened outline, and match the side photograph to the front's colours (one gain for each colour) where both see
  the head well: Wim's side photograph is about a third brighter than her front one. A surface that no photograph
  faces within 65 degrees takes its colour from the surface beside it; under the chin it is darkened to the front
  photograph's shadow there.
- **Round the hat band's underside.** Below the band, curl its underside in on a quarter circle behind the face, so
  the band sits against the hair as a roll and no shelf throws a dark gap.
- **Stripes in a three-quarter view come from a surface drawn as a view sees it edge-on.** Each time, the cause was
  a face whose picture was laid out from a direction it does not face: a small step left out of the face piece,
  a face turned sideways put into the front-drawn face piece, or a flap's rim drawn as the side photograph sees
  the flap. Lay each face out from a direction it faces, and change a width over a slope, not at a step that faces
  forward beside the cheek.
- **Put the side outline back after smoothing.** Smoothing fills the hollow under the lower lip by 3 mm. Move the
  front of the surface down the middle of the face back to the side photograph's outline, fading the move out over
  12 mm either side, before thinning, and smooth the move a little with height. Do not hold points still when
  thinning: held points down the middle of Wim's face folded the faces round them into a zigzag of creases from
  brim to chin, which drew a pale streak and dark dashes across her brow by lamp light (64 folded edges; 18
  without them, and the jaw gap fell from 4.5 to 2.6 mm). Count the folded edges on the face (neighbouring faces
  more than 60 degrees apart) after each build, and look at the face grey under a light from above and one from
  below: a ledge shows there as a sharp line.
- **Levels that widen at once draw a ledge.** At the plate's top the hat's band joined the levels and they widened
  by 2 cm each side in one step; the oval fitted to them widened with it and drew a ledge across Wim's brow. Fit the
  oval to the same part of each level all the way up to the flaps' top, and even the levels over a wider stretch
  where the band joins them (Wim's face: 2 folded edges after both fixes).
- **A surface no photograph sees takes the colour it should have, not its neighbour's.** The knitted collar's top
  faces up under the jaw; filled from the skin beside it, it drew a pale shelf either side of the neck. It takes
  the knit's colour from a patch of the front photograph.
- **A photograph showing its backdrop at a point gives that point nothing.** From behind, the blue shows between
  the hair and the flaps, where the carved head is solid; `repaint_head` takes no colour from those pixels.

Round 5, her throat, collars and ear flaps (`carve_head`, `repaint_head`, `hug_collar` in `people-wim.py`):

- **Keep a rule for one part away from its neighbours.** The hat band's roll and rounded corners also reached the
  ear flaps: the roll filled the space between the flaps and the head, and the flaps and band became one slab
  jutting back with a stepped lower edge; the rounding cut the flaps' back edges square. Keep the roll within the
  head's width behind the face and leave the flaps' cells out of the rounding. Grow the knit round the neck alone:
  grown round everything near the middle, it grew round the jaw too and stood out beside it as a flat shelf.
- **Round every end.** A flap cut off at the height where the photographs stop showing knit ends in a step; round
  its tip over half its width. Roll a collar's top down over its thickness.
- **Trace the line before raising a part to it.** The knit's top edge on the front photograph, column by column
  (greyish brown below the chin), gave the collar's height at each distance out from the middle.
- **A surface the photograph shows in shadow needs the shadow back in the game.** The throat under the chin is in
  soft shadow on the photograph, but the game lights it as fully as the cheek, so it read as a flat panel with a
  hard edge at the jaw. Draw it from the front photograph alone and shade it, darkest at the jaw and lightening
  over 2 cm.
- **A shell's top follows what stands in it.** The jacket's top outline was as wide and square as the body
  photograph's collar and showed as a squared band behind the knit. Draw it in round the knit over its top
  1.6 cm, closing lid included.
- **Before removing a mark, find where it comes from.** The dark smudge on Wim's right forehead by lamp light and
  the pale streak down her right cheek are the photograph's own hair strands (a brown lock across the forehead,
  a fair lock over the cheek's edge 4.5 cm out from the middle), so they stay.

Round 6, her throat (`repaint_head` and the inner neck in `people-wim.py`):

- **A surface no photograph sees takes the colour of what it joins, not of what lies beside it.** The underside of
  Wim's jaw was filled from the nearest well-seen surface, the hair and flaps at the jaw's corners, and drew a dark
  line from chin to flap that read as a cord tied under her chin. Taken from the side photograph at the same place,
  it drew a brown band with square corners from the front, because there the side photograph shows the flap behind
  her jaw. It takes one even skin colour, her throat's from the front photograph, shaded darkest at the jaw: the
  front sees the underside edge-on, so any change in its colour from side to side is drawn down the throat as bars.
- **Before changing a part to remove a mark, take the part away and look.** Pale and dark bars and a dark point
  beside the knit's V stayed through six changes to the head's colours. Shrinking the inner neck (a plain tube that
  fills the inside of the knit) showed what they were: gaps between her throat and the knit, with the knit's inside
  seen through them. The tube at full size fills them, and comes through the front of her throat above the V as a
  small dark speck. Close the gaps in the head's carving before setting the tube back.
- **Recolour a knitted part from the photograph's knit, keeping its light and shade.** Where the photographs show
  something else at the knit's place (the shirt in its V, skin just above its edge) the knit drew grey and pale
  patches. Every point of the collar takes the knit's mean colour times its own brightness, held between 0.7 and
  1.3 of the knit's, and the whole collar is then matched to the photograph's knit. Choosing points one by one by
  colour leaves a speckle where skin in shadow passes for knit.
- **Paint skin where the photograph's part stands higher than the model's.** The collar's height is both sides
  averaged, so on her left the photograph's knit stands above it and its ribs were drawn on her throat. Throat
  points above the collar that the photograph shows as knit take the throat's even skin colour.

### Rebuilt people in the game (PEOPLE-REBUILD-NIGHT-2, 7 December)

The card's settled designs, kept here now that it is closed. Code comments cite them by the card's section names,
which these entries keep.

- **How a walker body carries two heads and two coats.** Two walkers share one body file. At both its levels the
  file carries a second set of picture positions that differs from the first only on the head, so the second face
  is painted on the same carved head, and a mark on every point of the outer garment. `WALKER_LOOKS` in
  `src/world/story-people-view.js` says which face (0 or 1) and which shade each walker wears; the second shade
  (`WALKER_SHADES`) multiplies the marked points' photographed cloth to another undyed tone, a clear step lighter or
  darker, never a dyed colour. Face and shade are chosen separately, so the camera stand can draw all four mixes of
  one body. `tools/blender/people-walker.py` builds the four bodies, and `tools/test-walker-looks.mjs` checks that
  the second face moves only the head's points and the second shade colours only the marked ones.
- **How Night 2's people move into the game.** The twelve wear their files from `people/` (`NIGHT_2_BODIES` in
  `src/world/cast.js`). A body from `people/` is measured from its person's photographs and keeps its own width; the
  cast list's width applies only to the old shared drawings. A body with two levels draws its lighter one beyond
  `FAR_LEVEL_METRES` (12 m) from the player's eye. Anyone else drawn with one of their figures keeps that figure's
  old drawing (`walker-1-old` and so on, `moss-town` for Moss's), so no borrower wears a Walker's carved face, until
  he or she has a body of his or her own (`PEOPLE-REBUILD-BORROWERS`).
- **What a person carries is built in code and goes with the rebuilt body.** Rell's salt rake, Dace's lantern and
  Moss's deck brush and pail are made in the people view, aimed through the right palm each frame, and put away while
  the person sits or sleeps; a borrower's old drawing never carries them. The body and what it carries together stay
  within the 8,000 triangles a person may have up close (SPEC.md, Budgets), so a recipe's `max_triangles` leaves
  room for the carried thing (Rell's body 7,400 for a rake of 592). Run every people recipe with
  `--python-exit-code 1`: the file is written before its size is checked, and without it a body over its limit is
  still written and Blender ends as if it had passed.
- **A still copy of a story person.** Where an older scene stood a still figure for a rebuilt person (Moss among
  Tin Town's folk, and beside Big Bess at the Slow Ride), the scene loads the person's own body, stands a copy at
  his own height with his arms turned in to hang at his sides (`standingMoss` in `src/world/brand-auntie.js`), and
  hides the old figure. The copy keeps the place's stepping aside, flinch and fall.
- **The walk's foot slide.** Each leg stays on the ground for 55% of the cycle, and the stride comes from the
  person's own leg (`src/stride.js`); `tools/test-people-motion.mjs` measures how far the planted feet move for each
  metre walked (it took over from `tools/test-walk-foot-slide.mjs` on 8 December 2026).
- **When a person is finished.** At 95% as the player sees that person (Kyle, 6 December 2026), judged at talk
  distance (about 2.8 m from the head) and at 8 m by an independent judge who did not build the body, on one scale
  for every person in a batch. A fault found on a close-up sheet earns another round only if it shows at those
  distances. Every round's score and the last sheet are in `docs/board/looks/people-night-2-*/`.

### A new face on an old shared figure (MARIGOLD-FACE, 8 December 2026)

- **A stand-in face derived from another person's portraits.** When no unused photograph fits a person and none can
  be made, a recipe may derive stand-in portraits from another person's set, with clear changes of age and build made
  in code at each build (`derive_portrait` in `tools/blender/open-figures-2.py`): the hair turned grey by its colour,
  the skin browned and its fine lines deepened, the lower face widened row by row. No derived picture is kept in the
  repository. Marigold's come from Auntie Solder's two head portraits; her grey hair, browner skin, fuller jaw and
  tin brim keep the two women apart. This is a stand-in only, until her own photographs exist: nobody is finished
  from another person's photographs. Her next round rebuilds her whole on the jointed base body from her own
  (`MARIGOLD-REBUILD`); patching the old figure part by part is how her tube arms got through.
- **Under a wide brim, a woman's hair must show below the jaw.** At talk distance a wide brim hides the brow and the
  crown, so tucked hair shows only as two tufts at the temples, and the judge of Marigold's first round (72) took it
  for an old man's crop. Locks to the jaw over both ears (`MARIGOLD_LOCKS`, her own hair from above the ear, turned to
  hang and drawn out to twice its length) were still read as a man's side hair (68). Hair that falls past the jaw
  settles it: a grey plait over her left shoulder (`braid`), a kit piece on the chest bone with its own swatch cut
  from her hair. Judges took a thick, even, white plait ending in a pale knob for a cord; it reads as hair when it is
  thinner, in the grey of her hair, ends at mid-chest and is tied with dark cloth above a loose tuft.
- **Carry the person's own hair; never build it from a tiled patch.** A lock made by turning and repeating a patch of
  strands fans out from a seam, and its straight front edge reads as the edge of a grey cap. Marigold's side lock is
  her own photographed hair from behind the ear, carried forward over the ear (`MARIGOLD_FALL`), with its front edge
  broken into wisps along a line that sweeps back to the jaw. Her score rose more in that round than in any other
  (79 to 83). Never tile hair in mirror image both ways: it makes a diamond pattern.
- **Hair needs volume that shows.** At talk distance a head is about a fifth of a pixel to the millimetre, so hair
  lifted 14 mm off the head went unseen. `hair_layer` copies the head wherever its painted picture is grey hair and
  lifts the copy 15 to 30 mm, rising over 30 mm from the hairline so that it meets the skin with no step, in broad
  uneven lumps, with its lower edge at the nape left free. When the lift was counted in rings of the mesh, the hair
  over her ears stayed flat, because her hairline runs close to them. A kit piece placed at her nape sat inside the
  carved bun and showed nowhere: measure the head's outline by angle (radius every 30 degrees at three heights)
  before adding to it.
- **A brim shades the face, and a grower's skin is weathered.** The game's light leaves a photographed face as bright
  under a brim as in the open, and it reads as a picture laid on the head. Darken the portraits' rows under the brim
  before painting (about half at the brow), and keep the studio colour unshaded so the carve still finds the outline.
  A grower's face also needs uneven colour: broad patches gathered on the cheeks and nose, fine freckles and deeper
  lines. Patches spread evenly over the forehead read as smudges by lamp light.
- **Score with one judge across rounds.** Marigold scored 72, 68 and 74 with a new judge each round, then 75, 78,
  79, 83, 85 and 88 with one judge kept across rounds and given only the before and after pictures and the card's
  words. With a new judge each round, the scores differed as much between judges as between rounds.
- **Cutting a visor away under a hat.** Auntie wears a welding visor over her brow. The recipe blanks the portrait
  above the band's row and folds the hair or skin just below the visor's lower edge back up to that edge, so the
  carved skull is whole and the brim covers the cut. Trace that edge on a ruled copy of the portrait with labelled
  pixel numbers, never by reading a screen-sized copy, and stop the fold below the ear, or the ear is copied into the
  hair.
- **A carved head on an old figure.** The head builder (`people-head.py`, loaded through `people-story.py` as a
  library) carves and paints the head, and its picture goes in an unused end of the figure's own strip of the shared
  picture, so the figure keeps one material and one draw. The donor's old head is cut away above a height
  (`donor_cut`) and the new neck starts inside the scarf. The game draws an old shared figure wider by the cast list's
  width (Marigold's 1.21), so the recipe builds the head narrower (`narrow`) to keep the face's proportions.
- **Pillow inside Blender.** The recipe uses Pillow and numpy. Blender 4.5 on the laptop has no Pillow; Blender 5.2
  with `--python-use-system-env` uses the Pillow installed for the laptop's own Python. A rebuild with 5.2 changed only
  Marigold's mesh and the shared picture; compare every other figure's counts and bounds before and after.
- **Arms on an old shared figure.** The walker donors' arms are six-sided tubes, bent hard at the elbow and ending
  in a point with no hand, and the game's cast width stretches them further when the hands rest on the hips. Kyle
  asked for Marigold's to be fixed. The recipe removes the donor's faces that follow an arm's bones most strongly
  (`on_arm`) and builds each arm from the kit on the rig's own bones (`arms`): a sleeve as thick as a grown arm with
  uneven creases, a round elbow on the forearm's bone to fill the outside of the bend, a cuff, and a work glove with
  four fingers and a thumb on the hand's bone. Smooth pale canvas sleeves looked like a wooden doll's arms; faded
  blue cloth with creases reads as a shirt. `test-story-people` counts her whole figure against the people's 8,000
  triangles (sleeves of nine rings of ten sides keep her within it) and measures her palms at her waist when her
  hands are on her hips, so the palm sits 18 mm in from the wrist towards her body. Check every pose on the camera
  stand, sitting and asleep included. The judge read them as arms in sleeves with gloved hands (about 75), but as a
  slim person's arms, with stiff fingers held off the hips: an old figure's rig and poses cannot give an old, wide
  woman's arms, and the base body's can.
