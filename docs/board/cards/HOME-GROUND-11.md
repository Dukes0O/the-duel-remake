# HOME-GROUND-11

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: story, choices, words), Home Ground's step 11, first chapter of Act 3 on his ground: **Not My Hand**
and **Kiosk One**. Kyle's direction (`docs/HOME_GROUND.md` section 14: Act 3 laid over the ground as choices with
consequences, in the open land's form; Kyle's ruling of 18 November that a story is real decisions with consequences,
dialogue and danger, never a fixed route; "keep cooking", 28 November). The old Act 3 page
(`docs/story/the-polite-letter.md`) is the source of Mrs Vane, Mr Crisp, the kiosk and the bottle; its town cast (Odessa,
Hollis) is replaced here by Home Ground's. The Filter House (Clean Enough to Drink) is HOME-GROUND-11B. Behind
`home-ground`; it changes the save, so it keeps the lane tier and one independent review.

## Design, settled by Claude before code

**When it opens.** From what is true of his ground, never a clock: his tank stands, at least two people live with him,
and he has played at least two sittings since his tank was finished.

**Not My Hand.** At the start of a sitting, a note is pinned to his news board: cream card, very good paper, a neat hand,
signed V. Its words, read with F: "What a capable little ground. I do admire people who make things. I expect we shall be
neighbours. V." The same outing, a man with a measuring tape (Mr Crisp: thin, tidy, apologetic, a clipboard) walks the
outside of his fence once, writing, and nods if spoken to: "Just measuring, sorry. Lovely fence. Sorry." He leaves by Tin
Town's road. Auntie Solder, at the board: "Nobody out here has paper like that. Nobody out here signs a V, either. Keep
your eyes open." Wren: "He measured the gate twice."

**Kiosk One,** the next sitting: a small white kiosk outside his fence by the gate's road, clean in the dust, a sign
"PURE. SAFE. YOURS.", an attendant inside ("That's two scrap, please. Thank you for choosing Vane. Have a safe day."), and
his own people queuing at it at times of day (drawn with their routines). His tank water is brown (it has always been
well water), and the kiosk's is clear. Nobody asks him to choose; he answers by what he does, and more than one way is
open at once:

1. **Buy a bottle** (2 scrap) and carry it carefully to Auntie Solder in Tin Town on foot or in a vehicle; a hard knock
   breaks it ("That was two scrap, and now it's a puddle. She'll be delighted."). Delivered, she boils a cup dry: "There's
   nothing left in the pan. No mud, no salt, nothing. It tastes of nothing, and water always tastes of something." Then:
   "One bottle costs what a thousand litres out of your pipe costs. And they're queuing. There's no well under that kiosk
   either, so somebody's bringing it." This sets a ledger mark and opens the Filter House plan (11B) with her line: "Clean
   water out of your own tap and she's selling bottles to nobody."
2. **Forbid it.** The kiosk stands on land he does not own, so he cannot build over it, but he can tear it down with the
   digger, or tell his people not to buy (F at the board: "Tell everyone not to buy her water."). Tearing it down: the next
   sitting a letter from Mrs Vane on the board, polite as ever ("How unfortunate about the kiosk. Accidents happen to
   everybody. V."), and the land on the side where the kiosk stood is hers: his ground cannot grow that way (until a
   later chapter, The Deeds), and her money pays the Rats: their next raid has one raider more. Telling his people not to
   buy: half of them stop queuing; the other half do it anyway, and Slack, if he lives there, says why: "It's clean, boss.
   Ours isn't."
3. **Leave it.** While the kiosk stands and his water is brown, his people spend on her water, and the order board pays a
   fifth less (Dot: "Everybody's spending their scrap on bottles.").

What it changes is remembered in the ledger (`vane/note`, `vane/kiosk`, `vane/bottle-tested`, `vane/kiosk-torn`,
`vane/no-buying`), so later chapters and other storylines can read it.

**Fair for a pre-teen:** nothing here can lose him his ground, his hens or his people. The worst is a raid one raider
harder and a smaller order board for a while.

**The save:** the next version adds `vane` (`{note, kiosk, bottle, torn, noBuying, land}`). Older versions load unchanged
after the verified backup.

**Sound cues** to name (and register as aliases, `docs/HOME_GROUND.md` section 16): `home.vane.note`, `home.vane.tape`,
`home.vane.kiosk`, `home.vane.bottle`, `home.vane.bottle.break`, `home.vane.letter`.

## Checks

- `tools/test-home-ground.mjs` by behaviour: opens only when its conditions are true; the note, the measuring man and
  the kiosk in order across sittings; the bottle breaks on a hard knock and its delivery opens the plan; tearing the kiosk
  down brings the letter, the lost side and one raider more; telling people not to buy halves the queue; leaving it
  lowers the order board by a fifth while the water is brown; the ledger marks; a save from the previous version loads
  unchanged.
- The lane tier, the rule 23 guards, the suites naming the ledger and the open land's people, `test-p4-audio` with the new
  cues, and `npm run build`. One independent review of the save and the story's branches. Claude drives every branch.

## Claude answers

## Independent Codex save review

Approved through `8c3c3ebc0`. Five findings were fixed and confirmed with memory-only repros: damaged raid data returns false without throwing; F reads the whole note and both voices; Vane dialogue respects the switch; moving the gate cannot move the kiosk or its claimed side; Finch queues instead of returning to his tower.

The follow-up confirmed stopped-vehicle delivery, all four of Auntie's lines, readable consequences, finite adjusted drawing positions and renderer immutability. All 27 historical fixtures passed 1,145 preservation checks, and the backup failure and recovery checks passed. No career credits change. Existing assertions and replay pins are unchanged; only new checks were added. Claude's drives of every branch remain due.
