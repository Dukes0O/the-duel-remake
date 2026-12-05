# Whose tools

A feud in [the open Scablands](../open-scablands.md), with the same lines in `src/story/threads/content/whose-tools.js`. OPEN-T-FRIENDS brings it into the land.

## What the story reads and writes

| It reads | It writes |
| --- | --- |
| Night and the thread's own start record. The Bus Ring's word. The Glasshouse's word. Gasket and Marigold mended their quarrel at the market. A family was housed in the Hangar's east bay. The Ring refused the Rats' work. | Finds the Bus Ring and the Glasshouse. Changes the words of both peoples and raises the Road Rats' feud if the player holds the Ring. Marks record the decisions, the restored trade and the results at the buggy. |

## When it begins and what you notice

From Night 2, the named start draw can put a buggy on blocks as the player comes into the Bus Ring in daylight to pick up a part. The sign is a **thing** seen from within 35 metres. It stands for up to three nights. The Director can draw it on a fresh ledger, and the visits put the two camps on the player's map.

## The cast

| Role | Who fills it | What they want |
| --- | --- | --- |
| Host and repairer | Gasket at the Bus Ring | She wants to keep the tinkers fed and their tools on their benches. |
| Neighbour who must hear it | Marigold at the Glasshouse | She wants her people safe from the buggies and wants to hear where the driver stands. |
| Customers who come to collect | Sump's Road Rats | They want their buggy running. If Gasket refuses, they threaten to take the tools that their work paid for. |
| Visitor who carries the words | The player | The driver came for a part and can carry a message or stand with either neighbour. |

These parts are fixed to the Bus Ring feud. The data names each person and place directly.

## Where things stand, in this example

The Bus Ring is Friendly and the Glasshouse starts at Friendly. The market truce was never written, and the Ring's usual Rats' work still pays for the benches. The example follows the courier who brings Gasket to the Glasshouse gate. The other choices begin from the same visit.

## The scenes

### Scene 1. A buggy on blocks

A Road Rats' buggy rocks on its blocks when Gasket pulls on the spanner. There is a part waiting for you on the bench. If the market ended in an apology and a gift of frames, she remembers it.

> **Gasket** Your part is on the bench. I would have brought it out, but Sump wants this buggy by dark.

> **Gasket** I mend anything with a wheel on it for anybody. I mended the buggy that went through the Glasshouse, and I've been sorry every day since.

> **Gasket** *(`market-day/quarrel-mended` is recorded)* Marigold took the frames I made her. I don't know if she'll take my word about another buggy.

> *I only came for a part. I can see the Rats' paint under the mud.*

**The ledger on arrival.** Put the Bus Ring on the map.

| You do | Plain to see | Your thought | Kept out of sight |
| --- | --- | --- | --- |
| "Will you turn the Rats away if I stay when they come?" | Gasket sets the spanner down. The buggy is still on blocks. | *If they can't get their buggy, they'll try to put her shop out of work.* | Gasket tells the Rats she won't finish the buggy. Sump's riders come at dusk. |
| "I'll go to Marigold and tell her what you told me." | Gasket looks across at the buggy. | *I can tell her what Gasket regrets, but I can't promise she'll ever stop taking their work.* | Marigold hears the message. Her welcome depends on the Glasshouse's word for the player. |
| "I'll take my part and leave you to your work." | The part is ready on the bench. | *They'll still be angry with each other tomorrow.* | The usual work goes on. Marigold hears who was at the Ring. |

**If you choose "Will you turn the Rats away if I stay when they come?"**

> **Gasket** I'll tell them no. If Sump's riders take our tools, we won't have a way to earn our keep.

**The ledger when you leave.** There is no new world fact. Continue to `hold-the-ring`.

**If you choose "I'll go to Marigold and tell her what you told me."**

> **Gasket** Tell her I knew whose buggy it was and I'm sorry I took that job. Tell her exactly that, please.

**The ledger when you leave.** There is no new world fact. Continue to `at-the-glass`.

**If you choose "I'll take my part and leave you to your work."**

**The ledger when you leave.** There is no new world fact. Continue to `passed`.

### Scene 2. Sump comes to collect

At dusk, the driver comes back to the Ring. Sump's riders climb out and try to get to the tool chest. A pair of loose wheels rolls down the aisle when the blocks shake. The driver steps into the yard with the Brand. If the riders get through, they hold the chest until Gasket finishes the buggy.

> **Gasket** Those are Sump's riders. They want their buggy, and if they can't have it, they're taking the tools they paid us to use. Come out here with the Brand and help me hold the yard.

> *I told Gasket I'd stay. If they get past me to the bench, I can't keep that promise.*

**Won.**

> **Gasket** They've gone. We haven't got their pay, but we still have our tools, and I'm telling them no next time too.

**The ledger when you leave.** `whose-tools/ring-refused-the-rats` reads "You stood with Gasket when the Bus Ring refused the Road Rats' work." The Bus Ring moves up one word. The feud with the Road Rats rises one word. Continue to `at-the-glass`.

**Lost.**

> **Gasket** They took the tool chest and said I could have it back when their buggy runs. I've got people to feed, so I'd better finish the job.

**The ledger when you leave.** `whose-tools/ring-overrun` reads "Sump's riders took the Ring's tool chest until their buggy was finished." Continue to `at-the-glass`.

### Scene 3. Marigold at the gate

Gasket is still at the Ring. At the Glasshouse, Marigold holds the gate with one hand. When she hears the driver is a friend of the Ring, she leaves the gate shut and speaks through it.

> **Marigold** *(the word for The Bus Ring is Friendly or above)* I heard you were at the Ring. A friend of theirs can leave the car outside my glass until I know where we stand.

> **Marigold** *(`whose-tools/ring-overrun` is recorded)* I heard the riders took Gasket's tools when you stood with her. Is she finishing that buggy to get them back?

> **Marigold** *(the Ring's word is below Friendly)* What have you come to tell me about the tinkers?

**The ledger when you leave.** Put the Glasshouse on the map. The Glasshouse goes to Wary if the Ring calls you Friendly or Sworn and the Glasshouse's word is above Cold. Continue to `say-it`.

### Scene 4. What you are asking her to hear

If the Rats were turned away for good, Marigold offers paid work and lets go of her plan to spoil the buggy. Otherwise the injured grower asks for the work to be quietly undone. She speaks only for what she knows of the broken frames and the trade.

> **Marigold** *(`whose-tools/ring-refused-the-rats` is absent)* The last buggy took eleven frames. If the Rats stop trusting her work, they won't bring her another one.

> **Marigold** *(`whose-tools/ring-refused-the-rats` is recorded)* If Gasket has really turned them away, I'll take my cart there myself. I need it mended, and I won't ask her to do it for nothing.

> **Marigold** *(`whose-tools/ring-refused-the-rats` is absent)* I want you to go in after dark and undo what she tightened. They'll blame her work, and there won't be any more trade between them.

| You do | Plain to see | Your thought | Kept out of sight |
| --- | --- | --- | --- |
| "Gasket knew whose buggy it was, and she's sorry she took the job." | Marigold waits by the gate. | *I can give her Gasket's words. I can't ask her to forget the glass.* | If the Glasshouse is Cold, Marigold ends the talk at the gate. If she's Wary, she asks to hear from Gasket herself unless they made peace at the market or Gasket stood up to the Rats. Otherwise Marigold agrees to bring her cart to the Ring. |
| "I'll go back to the Ring after dark." (`whose-tools/ring-refused-the-rats` is absent) | Marigold looks towards the Ring. Nobody there knows what she has asked. | *The Rats will walk away, and Gasket will lose the work that feeds her people.* | The player can spoil the job only if nobody sees. A witness stops the work and tells Gasket. |
| "The Ring is my friend as well, and I'm still coming here if you'll have me." | Marigold moves aside but leaves the gate shut. | *I can keep both friendships, but I can't make them like each other.* | Marigold keeps the Glasshouse Wary if it was Wary, or cools a warmer welcome to Wary. The Ring keeps its word for the player. |

**If you choose "Gasket knew whose buggy it was, and she's sorry she took the job."**

**The ledger when you leave.** `whose-tools/spoke-for-gasket` reads "You carried Gasket's own words to Marigold." Continue to `cold-answer` if the word for The Glasshouse is Cold, `wary-answer` if (the word for The Glasshouse is Wary and neither `whose-tools/ring-refused-the-rats` nor `market-day/quarrel-mended` is recorded), `trade` otherwise.

**If you choose "I'll go back to the Ring after dark."**

**The ledger when you leave.** There is no new world fact. Continue to `night-at-the-ring`.

**If you choose "The Ring is my friend as well, and I'm still coming here if you'll have me."**

> **Marigold** I'll speak to you at the gate. If you bring Gasket with you, I'll speak to her too, but I won't lay two more places at my table.

**The ledger when you leave.** `whose-tools/kept-both-and-said-so` reads "You told Marigold that the Bus Ring was your friend as well." The Glasshouse goes to Wary if its word is above Cold. Continue to `both-said`.

### Scene 5. The gate stays closed

Marigold listens from behind the closed gate. She accepts the message as something she has heard, and leaves the player standing outside.

> **Marigold** I heard what you said. If Gasket wants to say it to me herself, she knows the way. I'll leave you at the gate.

**The ledger when you leave.** There is no new world fact. Continue to `words-left`.

### Scene 6. The second stool

Marigold will hear Gasket there in person.

> **Marigold** I believe you. I want to ask Gasket myself what she'll do the next time the Rats bring her a buggy.

| You do | Plain to see | Your thought | Kept out of sight |
| --- | --- | --- | --- |
| "I'll ask Gasket to come to your gate herself." | Marigold pulls a second stool up to the gate. | *I'll have to go back for her. She might say something Marigold doesn't want to hear.* | Gasket walks to the gate with the player. Marigold agrees to bring her cart to the Ring even though Gasket still takes work from the Rats. |
| "I'll leave you with what she said." | The second stool is empty. | *I can leave her words here without making promises for her.* | The Glasshouse stays Wary, and Marigold keeps the cart at home. |

**If you choose "I'll ask Gasket to come to your gate herself."**

**The ledger when you leave.** There is no new world fact. Continue to `ask-gasket`.

**If you choose "I'll leave you with what she said."**

**The ledger when you leave.** There is no new world fact. Continue to `words-left`.

### Scene 7. Back to the bench

Gasket sets down her tools and walks with the driver to the gate. If the family occupies the Hangar's east bay, Gasket says why she cannot move a bench there.

> **Gasket** I'll walk up with you. I can mend her cart, but I won't tell her I've shut my doors to anybody when I haven't.

> **Gasket** *(`the-hangar/family-housed` is recorded)* I can't even move a bench into the Hangar these days. There's a family in the east bay, and they need the room.

**The ledger when you leave.** There is no new world fact. Continue to `trade`.

### Scene 8. The first cart

Outside the Glasshouse, the grower agrees to pay the Ring to mend her cart. If the player fetched Gasket, both women are present. A Wary grower hears a courier without a second visit if the Ring's refusal stands or if she remembers the market truce.

> **Gasket** *(you chose `bring-gasket`)* I'm still sorry about your glass. I could start by mending your cart, if you'll let me.

> **Marigold** I'll bring my cart to the Ring for you to mend. I still wish the Road Rats would stay away from your yard.

**The ledger when you leave.** The Glasshouse moves up one word. `whose-tools/trade-again` reads "Marigold agreed to take the Glasshouse cart to the Bus Ring again." Continue to `trading`.

### Scene 9. Back after dark

After dark, the buggy is still on its blocks. The driver leaves the car and walks between the pools of lamplight. The wrench moves in the dark beside the buggy. If a tinker sees the driver there, Gasket comes out and the work stops.

> *That's the Rats' buggy. If anyone sees me by it, Gasket will know who did it.*

**Unseen.**

**The ledger when you leave.** `whose-tools/spoiled-the-buggy` reads "You spoiled Gasket's work unseen, and the Rats took their trade away from the Ring." Continue to `no-more-work`.

**Seen.**

> **Gasket** That's my work you're undoing. Leave it where it is, and please go.

**The ledger when you leave.** The Bus Ring moves down one word. `whose-tools/caught-at-the-buggy` reads "Gasket caught you trying to spoil her work on the buggy." Continue to `caught`.

### Scene 10. An empty bench

The driver comes back in daylight. A bench has been cleared and the buggy is gone. If the Hangar's east bay is occupied, Gasket keeps the closed bench at the Ring. Otherwise she can try making a living with one bench at the Hangar, for passing haulers. The Ring has already lost the Rats' trade either way.

> **Gasket** The buggy wouldn't move out of the yard. They took it away on a rope and said they'd take all their work somewhere else.

> **Gasket** We've run out of work for our second bench. I sent the tinker who works there home this morning.

> **Gasket** *(`the-hangar/family-housed` is recorded)* There isn't room to move a bench into the Hangar either. There's a family living in the east bay.

> **Gasket** *(`the-hangar/family-housed` is absent)* I can try taking a bench to the Hangar and mending the haulers' wheels there. It won't pay enough to keep this yard open all week.

> *Marigold wanted the Rats gone. I hadn't thought about the tinker who'd be sent home.*

**The ledger when you leave.** The Glasshouse moves up one word. Continue to `spoiled`.

## How you can lose

Sump's riders can take the tools. Gasket finishes their buggy to get them back. If you are seen by the buggy, the Ring's word falls. If you are unseen, the plan works and the Ring loses the trade that kept its benches occupied.

**If you never follow the sign.** After three nights the Rats collect the buggy and the growers still mend their own cart. The same report follows if you buy the part and go without speaking to Marigold.

**The ledger when you leave.** `whose-tools/left-the-buggy` reads "You left the Ring to finish the Road Rats' buggy." Continue to `passed`.

## What this changes later

At the Ring, a closed bench means fewer days of walk-in work. If trade restarts, the growers bring their cart to the Ring and pay Gasket for her labour.

**When `whose-tools/left-the-buggy` is recorded**

> **Gasket** The Rats collected their buggy. The growers are still fixing their own cart.

**When `whose-tools/spoiled-the-buggy` is recorded**

> **Gasket** We don't take walk-in work every day now. There aren't enough jobs to pay someone to wait by the bench.

**When `whose-tools/ring-overrun` is recorded**

> **Gasket** The chest is back where it belongs. I had to finish the Rats' buggy before they let me have it.

**When `whose-tools/spoke-for-gasket` is recorded**

> **Gasket** Marigold told me what you said at her gate. Those were my words, and I'm glad you let her hear them.

**When `whose-tools/kept-both-and-said-so` is recorded**

> **Marigold** You told me you were Gasket's friend too. I'll remember that you had the nerve to tell me to my face.

**When `whose-tools/trade-again` is recorded**

> **Marigold** The cart came back from the Ring this morning. I paid Gasket, and the wheel is still on it.

**When `whose-tools/caught-at-the-buggy` is recorded**

> **Gasket** I still remember finding you beside that buggy. If you want work done here, you'll have to ask me at the bench.

## When nobody wrote the fact

| It reads | If the fact is missing |
| --- | --- |
| Night and the thread's own start record | Night 2 and a named start draw. A fresh run gets the same chance each eligible day. |
| The Bus Ring's word | If no word was earned, the Ring is Strangers and its visit does not cool the Glasshouse. |
| The Glasshouse's word | The Glasshouse starts at Strangers. A prior Cold word is preserved, and a wary listener needs more than just the message. |
| Gasket and Marigold mended their quarrel at the market | Without that mark, Marigold has no prior apology to weigh. A wary Glasshouse asks to hear from Gasket directly. |
| A family was housed in the Hangar's east bay | Without a family there, Gasket can consider taking a bench to the Hangar when Ring work dries up. |
| The Ring refused the Rats' work | Until the player holds the Ring, Marigold has no proof of refusal. She asks the player to undo the work. |

## Crossings

| When this has happened | This changes |
| --- | --- |
| The market quarrel was mended (`market-day/quarrel-mended`). | Gasket remembers the frames, and a wary Marigold can accept a message without a second visit. |
| The family was housed in the Hangar's east bay (`the-hangar/family-housed`). | A bench cannot go to the Hangar. Gasket says whose home it is. |
| The Ring stood by its refusal (`whose-tools/ring-refused-the-rats`). | In The rolling roadblock, the Ring's road spikes are available to borrow. |
| The Ring stood by its refusal (`whose-tools/ring-refused-the-rats`). | In The long haul, more Road Rats come for the parts. |

## What it takes to play

Up to three sittings of about ten minutes. See the buggy and take a side, stay for the dusk defence or visit the Glasshouse, and return at dark or in daylight to finish the chosen business. The courier can finish in two. One player uses the keyboard.

## What it needs made

| What | New or in hand |
| --- | --- |
| Bus Ring bench, loose tyre, Road Rats' buggy, blocks and work lights | In hand or assembled from existing workshop pieces. |
| The Glasshouse gate, stools and cart | In hand from the Glasshouse and market scenes. |
| Gasket, Marigold and Sump's riders | Existing people and figures. |

## Sound cues

- `open.ring.ratchet` Gasket works the spanner when you see the buggy.
- `open.ring.spotted` A tinker calls out when someone sees you beside the buggy.
- `open.ring.tool-down` The spanner touches the bench once when the unseen work is done.

## New names

The people, places and workshop things already stand. This story adds the ledger marks below.

- `whose-tools/ring-refused-the-rats` "You stood with Gasket when the Bus Ring refused the Road Rats' work."
- `whose-tools/ring-overrun` "Sump's riders took the Ring's tool chest until their buggy was finished."
- `whose-tools/spoke-for-gasket` "You carried Gasket's own words to Marigold."
- `whose-tools/kept-both-and-said-so` "You told Marigold that the Bus Ring was your friend as well."
- `whose-tools/trade-again` "Marigold agreed to take the Glasshouse cart to the Bus Ring again."
- `whose-tools/spoiled-the-buggy` "You spoiled Gasket's work unseen, and the Rats took their trade away from the Ring."
- `whose-tools/caught-at-the-buggy` "Gasket caught you trying to spoil her work on the buggy."
- `whose-tools/left-the-buggy` "You left the Ring to finish the Road Rats' buggy."
