# HOME-GROUND-12

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: story, choices, words), Home Ground's step 12, Act 3's third chapter on his ground: **The Deeds**. Kyle's
direction (`docs/HOME_GROUND.md` section 14, item 4: "The Tollkeeper arrives with a filing cabinet. Mrs Vane has bought the
land round his ground, so it cannot grow. He can outbid her, or earn the neighbours' word so that they will not sell.";
Kyle's ruling of 21 November that storylines cross each other; "keep cooking"). The old Act 3 page
(`docs/story/the-polite-letter.md`, chapter 19) is the source of the Tollkeeper's lines and of Walk the Bounds. It needs
HOME-GROUND-12A (the ground grows a strip at a time), because a deed is worth what can be built on it. Behind
`home-ground`; it changes the save, so it keeps the lane tier and one independent review.

## Design, settled by Claude before code

**When it opens.** The sitting after Mrs Vane's second letter (step 11B, his water clean).

**The Tollkeeper at the gate,** with a filing cabinet on a hand truck (the warlord he beat on the Salt Flats, now a
clerk). His lines from chapter 19, cut to his ground: "Every stretch of land out here has a deed. Somebody's buying them.
She pays on time and she never asks the price. I'd like to work for someone who asks the price." Then: "There are four
deeds round your fence, one for each side. A deed is only as good as its marks on the ground."

**The four sides.** Each side's land belongs to the neighbour whose place lies that way. Codex measures the directions
with `LAND.at` and writes them in the questions file; the intended four are:
- **Tin Town** (Auntie Solder). Her word is already his: she drew his Filter House.
- **Deck Town** (Captain Imre). His word is his if he did Deck Town the good turn in step 11B; otherwise a fresh good turn,
  200 litres of his clean water in ten cans, earns it. Imre: "Clean water from a man with a fence. Deck Town will remember.
  Nothing to report."
- **The Glasshouse** (Marigold). Her word is his if the growers live with him; otherwise a crate of greens or power food
  from his beds earns it. Marigold: "Nobody sells the ground under a friend's beans."
- **Open waste** with no neighbour. The Tollkeeper holds its deed himself and sells it.

If he tore the kiosk down in step 11, its side is already Mrs Vane's (`vane.land`); see the bad deed below.

**Mrs Vane bids.** On a side whose neighbour has not given him their word, she bids, one side at a time, about every two
sittings. The Tollkeeper pins the bid to the board: "Mrs Vane has bid on the {side} side. You've got two sittings to beat
her price. I'd do it myself, but I enjoy watching." He answers by what he does, and more than one way is open:
1. **Earn the word in time.** The neighbour will not sell: "They won't sell. She'll write to you. She always writes."
2. **Outbid her** at the cabinet (F). Her price is about three sittings of a full order board's pay (Codex measures it from
   the order rule and writes the number in the questions file); he pays one scrap more. The Tollkeeper: "Yours. Interest
   is the only thing I've ever really loved, and you've paid cash. Disappointing."
3. **Let her have it.** That side cannot grow. If it is the gate's side, her toll applies: each order he fills pays one
   scrap less ("You'll pay her toll on that road now. So will your trucks. It's nothing personal. It's just every day.").
The open-waste side has no neighbour to give a word, so only buying it (from the Tollkeeper, at her price, whether or not
she has bid) keeps it from her.

**Walk the Bounds.** A deed counts once its three stones are found on the ground. For each side he holds (by word or by
purchase), the Tollkeeper reads three hints and he finds the stones on foot or in a vehicle, F at each: "People used to walk
the edge of their land every year so nobody could say it was somewhere else. It was called beating the bounds." Hints in
the chapter's style ("by the leaning post", "where the road goes up and thinks better of it", "under the sign that says Do
Not Dig Here"), placed from the ground's seed, within 60 m of his fence. A side is his to grow on (step 12A) once its
stones are walked.

**The bad deed.** If Mrs Vane holds the kiosk side, the Tollkeeper offers to read her deed too. Its third stone is new:
clean, the paint still wet, and the old stone, mossy side down, lies 6 m further out where the hint says. Finding the old
stone voids her deed: "That's a bad deed. Somebody moved the stones and forgot that stones have moss on the bottom." The
side returns to its neighbour, the ledger gains `vane/deed-voided`, and Mr Crisp, if met: "I only measure, sorry. I don't
choose where. Sorry."

**The end of the chapter.** When every side is settled (his, a neighbour's word, or hers), Mrs Vane's third letter: "You do
make it difficult. I admire that, as I said. V." It points at The Polite Raid, a later card. Ledger marks: `deeds/<side>`
with who holds it, `deeds/walked/<side>`, `vane/deed-voided`.

**Fair for a pre-teen:** nothing he already has can be lost. The worst outcome is a side that cannot grow and a one-scrap
toll on each order.

**The save:** the next version adds `deeds` (per side: who holds it, whether the word is given, her bid's sitting and
price, the stones found). Older versions load unchanged after the verified backup.

**Sound cues** to name and register as aliases behind `home-ground`: `home.deeds.cabinet`, `home.deeds.bid`,
`home.deeds.stone`, `home.deeds.won`, `home.deeds.lost`, `home.deeds.void`, `home.vane.letter3`.

## Checks

- `tools/test-home-ground.mjs` by behaviour: opens after the second letter; each neighbour's word from earlier deeds and
  from the fresh good turn; her bid and its two-sitting deadline; outbidding; losing a side closes it to step 12A and the
  gate side's toll lowers each order by one scrap; the open-waste deed bought; walking three stones makes a side growable;
  the bad deed voided by the old stone; the third letter when all sides are settled; a save from the previous version
  loads unchanged.
- The lane tier, the rule 23 guards, the suites naming the ledger, the open land's people and the order rule,
  `test-p4-audio` with the new cues, and `npm run build`. One independent review of the save and the branches. Claude
  drives every branch.

## Claude answers

**29 November 2026, the measurements and picks** (the questions file, commit `7f4fa676f`): all approved. North is Tin
Town, west Deck Town, south the Glasshouse, east open waste, fixed. Her price is 120 scrap from gross pay (three sittings
of a full board, measured at 121), and outbidding costs 121; the open-waste deed sells for 120. A fresh crate is six
portions of one home-grown food; ten 20-litre cans from the Filter House's can record; Deck Town's earlier favour gives
Imre's word at once. One labelled slot per side at the cabinet. Bids run north, east, south, west, one at a time, two
sittings each; a word settles the owner at once and the stones unlock growth; the bad deed stays voidable after the
third letter.
