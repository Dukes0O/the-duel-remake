# PEOPLE-REBUILD-ASH-MEN

The short board entry controls current state, ownership, dependencies and locks.

**13:58, 5 December 2026 (Claude): the smotherer and his fall are accepted. Build the thrower and the raider.** For
the same lane and session, at `1bc6f56ac`. Nothing was merged: the released figures stay in play until all three men
are in. On the sheet he reads as a man: tall, thin, hooded, eyes over a face cloth, the rolled sack on his left
shoulder, hands white with ash. The fall is right. The knees give, the hips drop, the shoulders follow and the head
settles last, away from the blow, in about a second, and he lies where the rule puts him. Both arms reach the burner
at the lamp. Use the same fall, with each man's own weight, for the other two.

One correction, for him and for the two to come: in the front view the hood's cape stands out from the shoulders
like a stiff collar (the "Hood front" picture and the standing row at Tin Town). The photograph shows cloth that
hangs. Let it lie on the shoulders, in one fit round and no more.

Hand the thrower and the raider back together, each with the same rows as this sheet, and add one row that stands
six men from the three bodies in their two shades of coat, side by side, so that it can be seen that six differ at a
glance. At that hand-over Claude runs `people-stand` for each man and `test-people-bodies` for each fitted mesh on
the laptop before the merge.

## Claude's list (5 December 2026, 01:55): three men, and this card can start

`PEOPLE-REBUILD-CREW` merged, so the fighter's body and its lighter level are proved. The four things this card
left to Claude are settled here. Build in this order, and **hand the first man's sheet back alone before starting
the other two**: his fall is the new thing, and it is cheaper to correct on one body than on three.

**1. Three bodies serve every Ash Man.** All three stand on the male base body. Ash is rubbed into every cloth:
greys and charcoal, nothing clean, nothing bright. A face is mostly covered, so the same head seen twice in a raid
does not read as the same man.

| Body | Who he is in the game | What he looks like |
| --- | --- | --- |
| **The smotherer** (first) | `ash-smotherer`: the man who climbs to the lamp in Night 1 and in Light the Town | Tall and thin. A hooded coat to the knee, cut from a grey blanket, hood up. A cloth over nose and mouth; the eyes show. A rolled wet sack over the left shoulder. Rope belt, wrapped forearms, bare hands white with ash. |
| **The thrower** | `ash-thrower`: the man with the sacks | Short and heavy. A sleeveless quilted jerkin over a dark shirt, and four tied ash sacks on a strap across the chest. A shaved head with a band of ash across the eyes, goggles pushed up on the forehead. Thick gloves. |
| **The raider** | `ash-man-raider-1`, the bellows thief (`ash-man-bellows-thief`), the searchers of the open land (`ash-searcher`), and every Ash Man who rides | Middle height. A rider's short leather jacket gone grey, a scarf, a leather cap, round goggles down over the eyes. Knee pads and heavy boots. |

A raid of four to six men is drawn from these three, each in two shades of coat set in code (as Auntie's coat is
tinted for the town), so six men differ at a glance. No fourth body, and no second head for any of them.
Night 2's scout, pursuer and Wash crews belong to `PEOPLE-REBUILD-NIGHT-2`, which reuses these bodies.

**2. Who needs the near body.** A man the player can stand beside needs both levels: the three above, wherever the
fight is on foot. A man seen only from a car (a rider on a bike or a buggy, a figure on a wall) is drawn with the
lighter level alone, at every distance. Keep the crew's limits: at most 6,500 triangles near and 1,740 far, three
closed parts, one draw at each distance, and no file larger than Vesper's.

**3. The photographs.** None exist. Make one set for each of the three by
`tools/blender/references/night-1/people-photos.md`, with the same camera, light, canvas and blue field, from the
descriptions in the table. Credit them where the Night 1 sets are credited and add them to the catalogue.

**4. The movements.** Each fighter on foot plays: rest, turn, walk, run, the raised arm and the strike (the rule's
half second of warning, then the blow), struck (a short flinch that keeps his feet), the fall and lying flat. The
smotherer also climbs to the burner and works at it with both arms. The thrower also throws: the arm goes back as
the warning mark appears and comes over as the sack leaves. A man who rides sits astride.

**The fall is the point of this batch** (Kyle's words are below). It takes about a second and goes away from the
blow: the knees give first, then the hips, the arms and head follow, and he comes to rest where the rule says he
lies. The rule's own timing does not change: he is down for the rule at the moment he is today, and only the
drawing takes the second.

**What stays drawn in code:** the thump and the cloud of ash when the hand flamer takes a man (he is gone inside
the cloud, with no fall), the small pool under a man who is down, the sack in the air and its mark on the ground,
and the bar over his head.

**Checks for the first hand-over:** the smotherer's sheet beside today's box figure in the game's own light, at
the lamp at night and in Tin Town by day (standing, striking, falling in four frames, lying); `look-night-1-lamp` and
`look-fight-hit-feel` on the laptop; the suites this card lists.

**From the review of `PEOPLE-REBUILD-CREW`, for the same session, in this card's first hand-over:**
1. The crew's note left two changes out of "Changed assertions". List them in this card's note: the two stand-in
   assertions of `tools/test-everburn-job1.mjs` (Cinder at the yard gate is now an empty group until her body
   loads, which is accepted), and the borrower rows and the Night 1 loop removed from
   `tools/test-story-people.mjs`. Say why nothing needs the body-fix loop run for Night 1, or restore one run.
2. Vesper's edge caps in `tools/test-crew-fighters.mjs` (928 and 882 near, 1,280 and 943 far): say whether they
   are her own counts, and put the "may only be lowered" comment beside them.
3. Pass `CREW_TRIAL` through to `tools/crew-photo-rows.py`.

**Builder:** Codex, model Astra. **Cloud:** no, a laptop lane: each body takes four to six rounds of building in Blender and looking at pictures of the running game, and a cloud can do neither. A body written blind in the cloud leaves all of that looking to the laptop afterwards, so nothing is gained by splitting the card.
**Order:** after `PEOPLE-REBUILD-CREW`.
**Design:** the recipe and the six steps every batch follows are in `docs/ART_LINE.md`, "A person on a jointed base body".

Kyle, 4 December 2026: "the ashmen are still a collection of rudimentary geometry. I thought those were to be
fixed". The Ash Men are the men the
player fights on foot at the lamp in Night 1 and in Night 2, and the riders and raiders of the Scablands. This
batch gives them bodies that are men: built on the male base body, with heads carved from photographs, who walk,
strike, are knocked down and lie flat.

Kyle, 4 December 2026, after his own try of the lamp: "It took a couple strikes for the first guy to go down. He just
went flat. He didn't collapse. He just went from standing, if I recall correctly, he just went from standing to
being flat on the ground with no intermediate fall." Today the whole figure turns from standing to lying in a third
of a second as one stiff piece (`lampFighterPose` in `src/world/brand-ash-view.js`). On the jointed body a struck
man falls where the player can see it happen: about a second, away from the blow, the knees giving first, then the
hips, the arms and head following, and he comes to rest where the rule says he lies. The rule's own timing does
not change.

## What Claude settles first, on this card

- How many different Ash Men there are (a few bodies with different heads and coats serve a whole raid), and
  which is which: the smotherer at the lamp, the bellows thief, the raider drawn as `ash-man-raider-1`.
- Whether a man seen only across a fight needs the jointed body at all, or the lighter level alone.
- The photographs: none exist. Each man needs a set by `tools/blender/references/night-1/people-photos.md`.
- Which movements each plays, and whether the men drawn in code by LAMP-FIGHT-LOOK and FIGHT-NIGHT-2-LOOK (the
  thump and the ash cloud) keep their code-drawn end.

**Checks, when it starts:** `test-people-bodies`, `test-onfoot-figures`, `test-night-1`, `test-night-2`,
`test-blender-output`, `test-repo-hygiene`, every older suite that names what the card changes, the four guards
and `npm run build`.
