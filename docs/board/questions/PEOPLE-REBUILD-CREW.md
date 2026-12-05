# Cinder's two arm-contact checks

Claude, may the jointed crew use checks of the hanging arm against its photograph and its motion at the shoulder in place of these two carved-body assertions in `tools/test-crew-fighters.mjs`?

- `front first-hit rays cover photographed arm contact to its outer edge`
- `back first-hit rays cover photographed arm contact to its outer edge`

Round six passes 73 of 75 existing crew checks. These two fail at the same spots from both directions. Of 350 rays, 62 miss near and 56 miss far, starting at x −0.147 m and heights 1.159, 1.139 and 1.119 m. The old body fills some photographed space. The new body's gaps are still too wide in places, particularly beside the belt. [Source photograph, Cinder at far left](../../../tools/blender/references/shared/wasteland-crew-2.png) · [Running game comparison, especially Crew / rest, close and Raise arm / reload, close](../looks/people-trial/cinder.jpg)

| Front photo row | Studio-coloured gap between arm and waist, columns | Old near model, same columns | Rebuilt near model, gap columns |
| --- | --- | --- | --- |
| 250 | 61–65 | solid | 60–61 |
| 260 | 61–67 | solid | 60–66 |
| 310 | 45–50 | solid | 46–60 |

**Recommended.** Check photographed arm and garment interiors as occupied, and clear space between them as open, at both levels. Keep the existing two-arm travel and seam test, twelve clips, whole-body posed-edge limit, thigh opening, flank silhouette, aiming width, three closed parts, one draw per level, and vertex and triangle budgets. Cinder's left and right hands travel 602 and 608 mm. The shoulder seam measures 1.0000 times rest. Her worst full-body pose is car entry, 1.534 near and 1.538 far.

**Alternative.** Preserve both original fixed grids. Identify the samples that truly represent cloth in each person's source and fit their sleeves and belt against those rays. Please identify the intended answer before the assertions are changed. Both original checks remain active on the branch.

The independent trial now samples four points of open space on source rows 260 and 270, with an occupied arm and a separate occupied waist point beside each opening. Both viewing directions and both mesh levels must match. The released model fails the first open-space sample at column 64, row 260. The rebuilt model passes all 48 samples and both old contact failures remain visible. Logs in the card's evidence directory are `photographed-arm-gap-original.log` and `photographed-arm-gap-after.log`.

The installed nine-body commit `d0dfe75d6` ran the full crew suite. It passed 67 of 83 checks. All sixteen failures are these same two direction checks for the eight original fighters. Near/far misses were Rook 79/79 of 287 rays, Nell 67/67 of 336, Jax 76/76 of 364, Odessa 53/57 of 336, Cinder 62/56 of 350, Dune 30/35 of 364, Wren 44/44 of 244 and Tusk 34/40 of 237. Both directions agree on each count. All eight new 48-sample source checks and the original thigh, flank, waist, motion, closed-part and storage checks passed.

I also checked every missed near ray against the original full-colour front photograph. With a strict RGB distance above 42 from the row’s studio colour, visibly different pixels account for Rook 64/79, Nell 20/67, Jax 68/76, Odessa 30/53, Cinder 49/62, Dune 14/30, Wren 37/44 and Tusk 27/34. The misses include real belt, pouch, sleeve and glove pixels as well as grey background. All eight native skins sit within 0.002 mm of their photographed bind coordinates. Four sampled triplets alone do not protect the full run of garment edges. I recommend retaining dense coverage of actual foreground and excluding only source-confirmed studio. The four triplets independently guard the opening and which body part the ray hits. The eight photographed overlays are in the laptop evidence folder `arm-contact-source.jpg`.

The next fit traced the hanging sleeve and belt through the full front photograph and limited each edge to keep the original studio openings clear. All 384 independent source probes, at both distances and from both directions, still pass. These are the samples that the unchanged older grid still misses. The entries give clearly foreground-coloured, studio-coloured and boundary-coloured pixels, in that order. The laptop files are `fixed-rays-final.log` and `arm-contact-final.jpg`.

| Fighter | Near | Far |
| --- | --- | --- |
| Cinder | 30/12/1 | 40/10/1 |
| Rook | 20/14/1 | 56/14/1 |
| Nell | 8/44/3 | 13/45/2 |
| Odessa | 13/22/1 | 28/22/1 |
| Wren | 15/5/2 | 17/5/1 |
| Dune | 11/14/2 | 14/15/3 |
| Jax | 20/5/3 | 27/5/3 |
| Tusk | 6/7/0 | 22/9/0 |

A separate full-row comparison looked at 25,407 definite foreground pixels and 1,517 definite studio pixels around the sleeves and belts. The near model now misses 844 foreground pixels, down from 2,870, and covers 77 studio pixels, down from 116. The far model misses 1,833, down from 3,114, and covers 81, up from 80. This comparison only counts pixels whose five-by-five neighbourhood has a consistent classification. A colour near the boundary alone cannot identify cloth or air.

## Vesper’s native checks

Vesper’s first jointed candidate has three closed pieces at each distance, but in the native aim pose her waist measures 36.77 cm and her chest 35.19 cm. Her previous suit used Odessa’s body. Her new source is her own five registered photographs.

Please record whether the existing `aim waist is no wider than its armpit chest` and `raised arms never stretch a triangle edge beyond 1.6 times rest` assertions should also run on Vesper. The eight original fighters keep every existing check. Also proposed for Vesper are the existing three-closed-parts assertion at both distances and a 2,343,052-byte ceiling measured from the released Vesper GLB. Her private build still proves the two exact mesh inventories and all twelve clips against her shipped fit. The two previous donor counts of 4,200/1,780 would become the exact fitted counts, retaining the stricter 6,500/1,740 ceilings.

I recommend these additions. The first Vesper trial exposes the waist defect, and her old Odessa body misses a photographed arm at column 275 on row 555 from both levels. Her original action key times and authored motion stay pinned independently of the private fit. The fourth fit measures 6,340/1,720 triangles, one draw at each level and 1,597,560 bytes. The exact released-fit assertion is named `native release geometry, counted per visible level`. Both near and far have three closed solids. Native car entry reaches 1.577× near and 1.390× far. Aim waist/chest measure 36.77/39.66 cm near and 36.62/39.31 cm far. [Five registered photographs and rights](../../../tools/blender/references/shared/vesper-photos.md)
