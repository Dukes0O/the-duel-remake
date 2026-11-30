# HOME-GROUND-14

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol: story, choices, rules), Home Ground's step 14, Act 3's fifth chapter on his ground: **The Polite Raid**.
Kyle's direction (`docs/HOME_GROUND.md` section 14, item 5: "Her men come with paperwork and a tow truck for his tanker
while Mr Crisp apologises. His defences work on them; stink garlic works best."; choices with consequences, 18 November;
"Over the top on purpose", 29 November). Behind `home-ground`; it changes the save, so it keeps the lane tier and one
independent review.

## Design, settled by Claude before code

**What she comes for.** Mrs Vane takes things back by paperwork, never by force, and always apologises. What she comes
for depends on what he has done, so every player meets her:
- **The Mule** (`iron/mule-owned`): "Repossession of rolling stock, property of Vane Water." Her men come to the Rail
  Halt with a road tractor and a tow bar for the tank wagons.
- **Otherwise, the Filter House** (`home/water-clean` without the Mule): "Unlicensed water works, to be sealed." Her men
  come to his gate with a padlock, a seal and a tow truck for the Filter House's settling tank.

**When.** Two sittings after her third letter (The Deeds), and never in his first raid-free sittings. A pinned notice
the sitting before, on the cream card she always uses: "Notice of collection, tomorrow at noon. Do please have it ready.
V." It is a raid that keeps an appointment: it comes at noon, by daylight, on time.

**Who comes.** Mr Crisp with his clipboard and his tape, apologising for everything ("Terribly sorry. It's all in the
form. Sorry."), two clerks in grey dust coats with satchels of forms, a tow truck (a battered flatbed tow wagon from
the Workshop's existing models), and, if he tore down her kiosk in step 11 or outbid her in The Deeds, two of her hired
Rats on bikes as an escort. The clerks are on foot and never fight; the Rats fight as Rats do.

**How it plays: by what he does,** several ways open at once:
1. **Stop them with his defences.** The raid rules hold for the escort. The clerks walk; anything that would stop a
   Rat on foot turns a clerk back, and a turned-back clerk drops a form. Three forms dropped and they cannot complete
   the collection: they go home. **Stink garlic** (the power food) is the best answer: nobody comes within five metres
   of him, so the clerks cannot reach what they came for while he stands beside it, and they hold their noses and
   fall back ("Is that... garlic? It's very strong. Sorry."). The water cannon knocks clerks flat (they get up, wet and
   cross), and the pumpkin thrower works on the tow truck's windscreen.
2. **Read the paperwork.** F at Mr Crisp: he hands over the collection order. If Mr Pell has a desk on his ground
   (step 13), Pell reads it: "This order is dated next Tuesday. It isn't valid until then, and by then I'll have found
   three more things wrong with it." The clerks have to leave, and the collection cannot return for three sittings.
   Without Pell, he can take the order to Auntie Solder in Tin Town before noon, and she finds the same fault.
3. **Pay.** Mr Crisp offers to settle for 60 scrap ("It's a very reasonable figure. I'm told."). The thing stays, and
   her next letter is warmer, and colder.
4. **Let them take it.** The tow truck hooks the wagons or the settling tank and drives off towards her depot, slowly.
   Nothing is lost for good: what they take stands in her depot afterwards, marked on his map, a reason to go there
   later (the depot is one of the scout's places in Under the wall, `docs/story/under-the-wall.md`). Until he has it
   back: without the wagons the Milk Run pays nothing; without the settling tank the Filter House runs brown again and
   the order board's water discount returns.

**The over-the-top moment.** The tow truck is overloaded by what it tries to pull: hooked to the Mule's wagons it pulls
its own cab off and the cab rolls away down the line, or hooked to the settling tank it rears up on its back wheels and
sits there, nose in the air, its driver climbing down a ladder. He can also ram the tow truck while it tows: a hard hit
unhooks the load and spins the truck, and a hit at speed sends it rolling end over end, its clerks bouncing out unhurt
into the dust with their forms flying.

**Fair for a pre-teen:** nothing he owns is lost for good; the worst is a trip to her depot later, and a few sittings
without the Milk Run or clean water.

**Lines.** Whole, plain sentences in each voice: Mr Crisp apologetic, the clerks bored, Pell delighted to find faults,
Auntie Solder dry. Her letter after each ending: stopped ("You do make it difficult. V."), paid ("Thank you for being
sensible. V."), taken ("We have collected what was ours. V."), void order ("A clerical error. It won't happen twice. V.").

**The save:** the next version adds `collection` (what she came for, the sitting, the forms dropped, the ending, where
the thing is now). Ledger marks `vane/collection-stopped`, `-paid`, `-taken`, `-voided`. Older saves load unchanged after
the verified backup.

**Sound cues** to name and register behind `home-ground`: `home.vane.notice`, `home.collection.truck`,
`home.collection.form`, `home.collection.tow`, `home.collection.crash`.

## Checks

`tools/test-home-ground.mjs` by behaviour: the right target for each player; the notice and the noon arrival; the
escort only after a torn kiosk or an outbid; three dropped forms end it; stink garlic keeps clerks five metres off;
Pell's void and Auntie's before noon; paying; the taken thing in her depot, the Milk Run and the water discount until it
is back; the ram that unhooks and the roll; the letters; a save from the previous version loads unchanged. An Easy proof
that a child-pace player stops a collection about six in ten by defences alone. The lane tier, the rule 23 guards,
every suite naming the raid rules, the ledger or the Mule, `test-p4-audio` with the cues, and the build. One
independent review. Claude drives every ending by hand.

## Claude answers

**29 November 2026, the picks** (the questions file, commit `6065a0a44`): approved, with one change.
- **The depot:** yes, a depot beside the Dry Dam's rail gate where the seized load stands, marked on his map. But getting
  it back is a trip with a choice, not one press: he pays her release fee of 60 scrap at the depot's gate ("Collection
  charges. Terribly sorry."), or he hooks it himself (the flatbed for the settling tank; the Mule's own engine for the
  wagons) and drives it out while two of her hired Rats on bikes chase him to his ground. A later card may add other ways
  in (Under the wall will reuse this depot).
- The defence stations: approved, F at the tank-side water cannon and the garden-side thrower during a collection; water
  knocks clerks down, eggs blind the truck; the existing raid solver for the escort and the flatbed model for the truck.
- Mr Crisp waiting from dawn with the order and a payment tray, noon at 540 play seconds: approved.
- Three forms, a form per distinct knock or blocked approach, 90 seconds to hook and 45 to tow, a void order re-booked
  three sittings later with its notice the sitting before: approved.


**30 November 2026, the recovery route** (commit `33601be12`): approved. The wagons go back by rail to the Rail Halt with
the Mule engine and home by car under the same chase; the tank on the flatbed all the way; sixty scrap at the gate; a
load left behind or lost in a fight stays recoverable.

**30 November 2026, the inherited await failure** (commit `035c3fefa`): right to leave it. It was Claude's (the
SHIPS-SCENE merge) and is fixed on integration: the wait moved into `src/main.js`. Merge `origin/integration/wasteland`
and rerun `test-manifest-await` only.
