# On foot

## Solid unless marked otherwise

Night 1 uses the meshes drawn by `src/world/night-1-look.js`, including its fitted diner and oven models.
The outline tool cuts them into quarter-metre cells. A part that crosses the band from 0.2 m to 2 m
above the ground stops a walker. The cars keep their separate collision shapes.

Put a short reason in `mesh.userData.walkThrough` only when a person can pass through the mesh.
Examples include flame, smoke, light, cloth, grass and marks on the ground. A transparent material alone
still counts as solid. The test lists every exception. A solid prop that appears during a step uses
the same story condition for its drawing and its collision.

Run `node tools/world-outlines.mjs night-1 --write` after changing the drawing or models.
Run `node tools/test-walk-solids.mjs` to compare the committed cells with a fresh cut and walk the gaps.
The same tool accepts `ships` and `dam` to rebuild their existing model outlines.

## Using a thing

Night 1 checks range and a straight line from the player to the place being used. The lamp
uses the post as its target. The hearth and oven use the working side. A wall blocks the
action even inside its marker. The existing arrival and lighting clocks still apply.

## Hits on foot

From full health, a searcher, thrower, Night 2 scout or Wash fighter (40 health) takes two brand swings, three bops or one second of steady flame. A smotherer or Night 2 pursuer (80) takes four swings, six bops or two seconds of flame. The brand deals 20 within 1.75 m. The bop deals 14 within 6 m and interrupts an attack for half a second. Walking town enemies fall on the third bop, road crews with one health point take three hits of one third each, and a camp raider with 70 health takes five bops. A rival crew fighter has 100 health, or 110 with the crew bonus. Both take eight bops. A friendly bop also deals 14.

## People in the way

In Night 1, a villager on the walker's path steps to the nearest open place to either side.
The villager returns when the walker has passed and the way back is clear. Ash Men are solid
and do not step aside for the player. Wildlife stays passable. Cars keep their original collision list.

## Hands

On foot, the click that captures the mouse does nothing else. If the browser refuses capture, the next click
can act and moving the mouse over the picture still works.

Night 1 uses the same hand choice for the picture and the action. When you carry the brand, press fire once
to swing it. The swing makes the sound `world.brand.swing` even when nobody is in reach. Only a burning
brand hurts an Ash Man in Night 1. With empty hands, the pot or the tongs, pressing fire does nothing.
With the belt enabled, ordinary exits start with empty hands. Fuel Run, Convoy Raid and Ambush Alley
ready the last weapon used in that fight. The launcher is ready if you have yet to use a weapon.
Only the launcher and your crew member's gear count as a weapon used; the wrench and the hammer are tools.
The watchtower draws the launcher and only permits that weapon. You can fire from the top.

The belt holds the launcher, wrench, your crew member's gear, the hammer and your current story tool.
Drawing again puts the item away. Story handoffs put the item directly in your hand. At Home Ground,
draw the hammer and hold fire to build. B is a shortcut for drawing the hammer. Use the wrench to repair.
Get back into your car to refill your rockets. The HUD shows your count when you hold the launcher.

The hand choice controls what fire can do. Pressing fire while empty does nothing. Drawing or changing
items with fire already held needs a fresh press. Drawing plays `repair.start`, stowing plays
`repair.interrupted`, and using an item keeps its own cue, such as `world.brand.swing` for the brand.

## The fight

Kyle, 3 December 2026: “No risk, no reward...total boredom” and “you should always be able to lose health.”

Night 1 uses the shared foot fight rule for the two Ash Men. The smotherer guards the gate lamp.
The thrower stays near the gate and aims an ash sack where the player stands at the moment of the throw. Both can strike
at arm's length. A burning brand hurts the nearest opponent in front of the player when it connects.

At the hearth, a brazier or an unthreatened lit lamp, the brand relights and health comes back
within 3 m. At zero health the player is knocked out and his part in the night ends (Kyle, 4 December 2026: "Yes, it
ends"): the screen darkens over 2.5 seconds, and he wakes at the hearth at full health to one line from Auntie Solder.
The lamp counts as held only if it was lit and the guard was down when he fell.
The lamp's clock and the Ash Men keep going, including when the player leaves to heal.
The guard puts a lit lamp out by smothering it for four seconds, and the player may light it again. The fight ends
when the lamp is lit and both Ash Men have been down for two seconds, when the player is knocked out, or when the
90-second clock runs out.

| Ash Man | Walk | Health | Strike | Throws |
| --- | --- | --- | --- | --- |
| Smotherer | 3.2 m/s | 80 | 25 at 1.2 m | |
| Thrower | 3.5 m/s | 40 | 20 at 1.2 m | A sack that takes 1 second to land |

Both wind up for half a second. Easy gives the player more time between strikes than Medium (1.05 seconds, 0.72 on
Medium and 0.55 on Hard). A blow is multiplied by 1.1 on Easy, 1.3 on Medium and 1.35 on Hard. With those numbers the
scripted player of `tools/test-night-1-easy.mjs` held the Easy lamp in 64 fights of 100 and the Medium lamp in 49
(4 December 2026), with no knock-out. The target for Easy is about six in ten. Nothing measures Hard at the lamp.
A brand swing carries the gloved hand across the view. The burning tip leaves a short amber arc and makes a swish
(`world.brand.swing`). The men's footsteps follow the distance they walk. Before a strike, the right hand draws back.
A landed blow makes a short knock (`night.lamp.strike`). The tied sack leaves the thrower's hand, then bursts into
a grey puff with a soft thud and hiss at its landing point (`night.lamp.sack`).

A fallen man hits the ground with a low thump (`night.ash-man.down`). His body stays together and a small dark red
pool settles beneath him, following Kyle's limit for blood. When the guard reaches a lit lamp, he climbs its rung
and cups his hands around the lantern. Its light sputters across the ground with a broken hiss (`night.lamp.gutter`).
A hit shades the edge of the player's view red for a moment. The health gauge stays visible until health is full.

The fight table in `src/world/jobs/foot-fight-rule.js` holds the settings. Home Ground's Rat on foot uses
that table too. He walks at 3 m/s and runs at 5.2 m/s. He has 40 health and strikes for 15 at 1.2 m
when cornered. Iron beets reduce the blow. His sack carries food home from a raid. See [Home Ground](HOME_GROUND.md).

### A blow that feels heavy

Kyle, 4 December 2026, after his own try of Night 1's lamp: "Those couple frames that slow things down when you
finally knock the guy out... I think it's called hit stop. Like the game freezes for a few seconds when a hit lands,
so the hit feels heavy, and an impact frame, like that exaggerated frame the moment of a hit, like a flash or a smear
or an inverted color that really sells the force. I think that's something we should integrate for man-to-man, like
individual combat. And probably even the impact frame for when the car strikes an ashman or an opponent. Maybe hit
stop for that too. Doesn't need that many frames, but it's just a couple. And really get that boof. And then the guy,
he doesn't just go zinging at 100 meters per second through the air, but you hit it and it's kind of like just a
pause and then a boof. The guy kind of zogs off into the distance and pow, either into a sack of ash dust or into an
explosion."

The whole game holds still for a few frames when a blow lands, and then goes on. It is a hold and not slow motion:
no clock of the game runs during it, so a hold never costs the player time, and a key held through it is still held
when it ends. A longer hold wins over a shorter one, and holds never add up past 10 frames.

| The hit | Hold | Impact frame |
| --- | --- | --- |
| The brand lands and the man stays up | 3 frames | the man is drawn pale for 1 frame, with a short smear along the swing |
| The brand's last blow, which puts him down | 8 frames | the scene goes dark and flat for 2 frames; only the man and the arc of the brand are drawn, in orange and white |
| A man's blow lands on the player | 2 frames | the edge of the screen darkens for 1 frame |
| The car strikes a man on foot who is an enemy, or destroys an opponent's vehicle | 4 frames | 1 frame as for the last blow |

One low, short sound, the boof (`fight.boof`), plays on the frame the hold ends, louder for the last blow and for the
car. A destroyed vehicle's explosions sound in their order after its hold.

After the car's strike the man is thrown along the car's line at no more than 14 m/s, rises no more than 2.5 m and
travels no more than 18 m. Where he comes down an Ash Man bursts into a cloud of ash dust and anyone else into dust.
On Night 2's chase the seeded roll still chooses the ending: on a fireworks roll the man is thrown within the same
bounds and his shells burst where he lands, and a rocket carrier goes straight up, the one exception to the 2.5 m.
A man put down by the brand is not thrown; he lies where he fell.

No frame is a white screen and nothing flashes twice in one second. Under the system's reduced-motion setting the
impact frame is left out and the hold stays.

Story jobs get all of this with `story-choices`. The released race camps keep their long throws and fireworks; the
short throw is there under the switch `fight-hit-feel`, which is off until Kyle has tried both
(`docs/board/cards/FIGHT-HIT-PLAY.md`). The settings are in `src/fight-stop.js` and `src/raider-flight.js`.

## Harm and what follows

Kyle, 3 December 2026. “They should actually get injured. If he shoots an RPG, they should be injured, and they have to
go get medical help.” “They require multiple shots or multiple beatings. They will run away.” “If you actually kill
someone, you get a warning ... the warning is that you'll be thrown out of Tin Town if you do that again.”
“If you injure them, they get medical assistance. If you kill them, you just fail and restart.”

| Person | Hurt | At zero health |
| --- | --- | --- |
| Opponent | Uses the fight for that opponent | Goes down in that fight |
| Resident | Runs from the player and goes to a tended fire | Stays dead in the career. A first killing brings the warning and a second sends the exile event |
| Main character marked on the cast list | Receives care and keeps the story's appointments while bandaged | The outing fails and sends the mission failure event |

In Tin Town people go to the hearth. Auntie Solder tends them, and Dot tends Auntie Solder. In Ratchet people choose the
nearer of the two tended fires. A survivor returns at full health the next dawn and still wears the bandage that day.
During free roam, Dot comes to the hearth when Auntie needs her. In a chapter, the bandage leaves every appointment
in place. Night 1 keeps Dot's diner, Clinker's bridge encounter and the hearth talks. Night 2 keeps the gate group,
Dace's run and catch, the Wash camp, the pump and the hearth. A named person carries the same injury into another
scene, including a captive who later appears at home.

One hit uses the existing shot or strike, including a Bop impact. The warning says “What are you doing? That was one
of ours. Do that again and you are out of Tin Town.” Cinder speaks on the radio (`world.harm.warning.radio`). If Auntie
Solder is within earshot, she says aloud “Put that down! You have killed one of our own. Once more and the gate is shut
to you.” Its cue is `world.harm.warning.aloud`. A resident's impact uses `fight.boof` when it needs a sound. The mission
failure and exile events give their later cards the person, contact and count.

Injuries, deaths and the warning are part of the open land's one saved record. They are kept when the existing save
point or story bank succeeds. Leaving the outing discards anything since the last save. A career from before this
rule opens unchanged. Preview can turn the rule on with `people-harm`.

### Mission failure and the required cast

Kyle, 3 December 2026. “It kind of just goes dark red ... fades out gray ... and says, you have failed your mission.
And then you can restart. And there's no memory that's kept of what you've done”.

A lethal hit to a main character gives a short descending cue (`world.harm.mission-failed`). The screen turns dark red,
then fades to grey and reads “You have failed your mission.” Restart opens the last accepted save point or Tin Town's
hearth when story choices and save points are on. That includes Night 1, Night 2, the gas run, and town jobs.
The saved gas reservation and the town's own saved layout stay as recorded. With save points off, Night 1,
Night 2, a gas run, Town Drive, a town job, or an Ember job returns to its authored opening when available.
Open roaming starts at the hearth. If the restart is refused, Back to the yard leaves the player at the
Scrapdome yard with their working career intact.
Leaving through failure discards a kill, a warning, injuries, scrap, and choices made since the save.
A corrupt optional injuries field is ignored on read. The rest of the saved land and ledger remain available.
An older Preview save keeps its other injuries and warning count when a resident is promoted to the required cast.
A previously hurt resident carries over the same damage. A required actor whose previous death is already saved can
take the appointment again, while the career retains the prior killing and warning.
Before the save is updated, startup verifies a backup containing the original career bytes.

The cast list marks these roles as main because the following steps need them.

| Steps and beats | People the story keeps |
| --- | --- |
| Five Cold Nights, Night 1's lookout and Night 2's gate, camp, camp-won, camp-escape, pump, sleep, chase and caught placements | The lead Walker (`walker-1`) still has Wim's handcart in the sets that use it. The other Walkers in the background and their carts can be absent. |
| Burned Camp, the captives at the pen (sign through buy-back-drive), rescue party, buy-back and the growers at home or at the Glasshouse | The seven growers and the already protected Marigold and Finch keep their own identities across these placements. |
| Lights on the Whites, crew, buoy, two-trips, walk-in, all-hands-home, two-at-dawn and aboard | Fathom reads and records the sounding, Sprat can guide the group and Kedge can ride back. Wick was already main. |
| The Beacon, at-the-buoy, guide-in, by-hand, keep-a-light, first-watch, signal-return, dark-guide and the later message | Fathom and Sprat keep their places and speak their lines. |
| Night Mail, on-the-air and before-dawn | Parrot and Sump's rider relay the call. Sprat asks to tell the others. |
| Radio Hill Voice, first-call, second-voice, climb, pocket, trap, pocket-fight, wheels-off, take-set and on-the-air | Parrot reads the line, makes the offer or speaks at the set. |
| The Dog Came Back, pocket and parrots-release. Salt Mile, offer and mile | Parrot gives the wheel deal and answers at the finish. |
| Long Haul, offer. Mall Road Toll, round and the later toll. Burned Camp, Dace Goes Looking and Stranded Hauler later encounters | Sump's rider delivers the named offer or reminder when its match is drawn. |
| Somebody Else's Flag, site, schedule, price, sold and fight | Miss Pell reads the forms, handles trade and gives the outcome. |
| Under the Wall, the store and lamp patrols. Ratchet bell, the pen opening, freeing the growers or buying back the tinker | The two patrol posts retain their guards. The people in captivity remain distinct when the pen puts another occupant in the same place. |
| Ratchet's kite request, return, and warning whistles | Jinx keeps the exchange and warns as agreed. The other Rattlings can be absent. |
| Home Ground's Timber Road, the Sawpit | Agnes keeps the food-for-wood trade. Bram and Tolly can be absent. Their optional advice and figures are skipped, and Agnes still trades. |

Unnamed Tin Town residents, the remaining Walkers and Ratchet's other crowd figures do not supply a required choice.
If one is dead, that place in the crowd and its optional greeting are absent. These checks use the actual named actor
IDs, including the aliases for captives and the permanent IDs behind Ratchet's pen slots.

### Thrown out of Tin Town

Kyle, 3 December 2026: after a second killing “you get thrown out of Tin Town”. Claude settled what that means in
play on 6 December 2026 (`HARM-EXILE-DESIGN`). The gate is shut until amends are made, and never for good, because Tin
Town is where the story is told. Everything here is behind `people-harm`; with the switch off nothing changes.

**When the gate shuts.** The killing that brings the count to two shuts the gate. After the gate has opened again,
there is no second warning: the next killing shuts it at once. A killing while the gate is already shut adds to what
is owed. A main character's death is still a failed mission, never a killing that counts here.

**Where the player is put.** If the killing happens inside Tin Town's fence, or during a chapter, the picture fades
and the player stands at the camp outside the gate beside the vehicle they were in, or beside their own car if they
were on foot. Auntie Solder speaks over the fade. Anywhere else the player stays where they are, and Cinder says it on
the radio. Being thrown out ends a chapter in progress: the chapter starts again from its beginning once the gate is
open, as after a failed mission, but the killings, the dead and the shut gate are kept, because the camp is a save
point and the player arrives there.

**The gate is shut, and the player can see it.** Every way into Tin Town is closed to the player, on foot and in a
vehicle: the main gate's leaves are drawn shut, and every other opening in the fence (the builder lists each one from
Tin Town's walking outlines) is closed by a barricade of scrap with someone standing watch. People still move inside.
A player who comes within talking distance of the main gate hears Auntie Solder once on each visit (the reminder
below).

**The camp outside the gate.** Beside the road about 40 m outside the main gate, clear of the Night 2 gate queue's
places: a fire ring with a low fire, a bedroll under a tarp, a crate, and Tin Town's old flatbed, lent for the amends.
The camp is there only while the gate is shut, and it is gone (fire out, tarp packed) once the gate opens. It offers
what the hearth offers an outsider, and nothing more:

- **A save point** (`tin-town-camp`): arriving saves, as at every save point. With `save-points` off, the camp is where
  the open land is saved, as the hearth is.
- **The end of the day:** at dusk or after dark the day ends at the camp's fire, as it does at the hearth.
- **The way in:** “Start in Tin Town” puts a player who has been thrown out at the camp. A mission failed while the
  gate is shut starts again from the last save, which may be the camp.
- **The flatbed:** a vehicle lent by Tin Town, under the rule every borrowed vehicle already follows. A flatbed
  wrecked or left far away is back at the camp at the next dawn.

**The amends: one load for each person killed, delivered to the gate.** Each household that lost someone needs what
that person would have brought in. Each amends is a haul with the haul step (`src/world/jobs/steps/haul.js`: load at
the pile, carry, unload at the drop, pieces shed on rough ground and on a hard knock). The pile is a place on the open
land that is always there, and the drop is the outside of the main gate, where two townsfolk unload while Auntie
Solder watches. An amends is done when at least 2,000 kg has been unloaded at the gate for that household; a short
load counts toward it, and the player goes back for the rest. The loads take turns: the first household's is steel
plate and angle from the Boneyard, for a roof and walls; the second's is ship's timber from the Ships in the Sand, for
the winter; a third goes back to steel. The flatbed is the vehicle for it, though any vehicle that the haul step
already loads may be used. The marker leads to the pile, then to the gate, as the girder haul's marker does.
Nothing else is paid or charged: no scrap fine, no button.

**What the player always knows.** The pause card and the map show the camp, and a line such as “Amends: 1 of 2
delivered.” Jobs and chapters that start or end inside Tin Town's fence are not offered while the gate is shut; each
says “Tin Town's gate is shut to you. Make amends to open it.” Everything else stays open: roaming, the roads, Home
Ground, Ratchet, the camps the player has found, and the jobs that never enter the town. The Ash Men's feud and the
raids on the roads go on by their own rules.

**The lines.** Each line is a full sentence, voiced the way the warning was voiced. Where a household is named, the
name is the cast list's name for the person who was killed; an ambient figure with no name is named by the work they
did (“the porter”, “the cook”), a word the builder adds to each ambient figure's row.

| When | Who | Line |
| --- | --- | --- |
| The gate shuts, inside the town or in a chapter | Auntie Solder, aloud | “I warned you, and you did it again. The gate is shut to you until you have made it right with the families of the people you killed. You can sleep at the camp outside the wall.” |
| The gate shuts, anywhere else | Cinder, on the radio | “Auntie Solder has shut the gate to you. Nobody in Tin Town will let you in until you have made amends to the families. There is a camp outside the gate where you can sleep and save.” |
| At the gate, steel owed | Auntie Solder | “{Name}'s family needs steel for their roof. Bring two tonnes of plate from the Boneyard to this gate, and I will see that it reaches them.” |
| At the gate, timber owed | Auntie Solder | “{Name}'s family has no wood for the winter. Bring two tonnes of timber from the Ships in the Sand to this gate.” |
| A load short of 2,000 kg | Auntie Solder | “That is a start, but it is not enough yet. Go back for the rest.” |
| An amends done, more owed | Auntie Solder | “That will help them through the winter. There is still another family waiting.” |
| The last amends done | Auntie Solder | “That will not bring them back, but you have done what you could. The gate is open again. If you kill one of ours again, I will shut it at once.” |

**When the gate opens.** The last load unloaded, Auntie Solder's line plays, the gate's leaves swing open, the
barricades are pulled aside and the camp is packed. The player may drive in at once.

**In the saved record.** The shut gate and the amends owed and done are kept in the open land's one record beside the
injuries and the warning, from the next save onward, and they are undone with everything else by a failed mission or
by quitting before a save. A career saved before this rule opens unchanged, with the gate open. A record that says
the gate is shut opens with the player outside it, whichever way they come back.
