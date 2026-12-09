# SHOW-NIGHT-CHALLENGE

The short board entry controls current state, ownership, dependencies and locks.

Kyle, 8 December 2026: "we should have another route to play show night, and that might be from inside the Scablands,
where someone is getting challenged to a battle in show night, and so you go up against your opponents in a friendly
rivalry, or you could even go up against your own townsfolk in a friendly rivalry too."

Show Night opens from the menu once the Wasteland's easter egg is found (`SHOW-NIGHT-EGG-LOCK`). This card adds a
second way in, from inside the open Scablands.

The card asked five things: who challenges him, how a challenge reaches him, what is at stake, how he gets to the Bowl,
and the build cards. Claude settled them on 9 December 2026 (cloud line "Show Night challenge"), below. The choices
behind the six picks, and the director's answer, are under "Claude answers, 8 December 2026" at the foot of this card.
Nothing here is built yet. Kyle and Gratian can overrule anything.

## For Kyle: the whole design in one paragraph

Dace, the boy of fourteen who mends Gratian's car at Home Ground, walks up and says, "I've had your car in pieces, so
I know exactly how it takes a corner. Race me at the Bowl and I'll show you how it should be done." Gratian says "You're
on" or "Not today", and saying no costs nothing. If he says yes, Big Mo's wagon, a long car transporter with a monster truck
chained on its top deck, is waiting outside Tin Town's gate. He drives up, the game saves, and the screen fades to the
Bowl, where Dace is sitting in one of Big Mo's trucks painted in his own colours and the people of Home Ground fill a
block of the stands under a bedsheet banner with the name Gratian gave his ground. It is one event, Side by Side,
against Dace. The winner gets Big Mo's purse, and the loser, whoever it is, goes out of Big Mo's circus cannon into a
pile of tyres. Then "Back to the Scablands" puts him back at the wagon, in his own car, at the same time of day. Dace's
pennant hangs on a trophy board by Gratian's gate if he won, and Dace wants a rematch either way. The same works for
Cinder in Tin Town, for Lug of the Road Rats after the Salt Mile, for Slack, Finch and Mr Penny at Home Ground, and for
the show's own rivals, who want a rematch once he has beaten them on Show Night. Nothing he owns is ever at stake, and
Easy is won about six times in ten.

## 1. Who challenges him

Two kinds of challenger, in one table of data. **Opponents** are people he has met across a line: Lug, the Road Rats'
racer from the Salt Mile, and the five rivals of Show Night itself. **Townsfolk** are his own people: Cinder in Tin
Town, and the people who have moved into huts at Home Ground. Everybody on the table is computer driven. Nothing in
this design needs two players at once.

| Challenger | Who they are | Ready to ask when | Where they ask | The bout | Their truck | Card |
| --- | --- | --- | --- | --- | --- | --- |
| **Cinder** | Tin Town's pot carrier | She lives in Tin Town and Night 2 has been played | In Tin Town, face to face | Freestyle on Rookie Night's floor | The Hot Pot: black with orange flames | WAGON |
| **Lug** | The Road Rats' racer | He has raced Lug on the Salt Mile, won or lost | At the Salt Mile at dusk, or at Home Ground if Lug lives there; otherwise Big Mo's bill | Side by Side on Flip Night's floor | The Salt Rat: rust with a white salt crust | WAGON |
| **Old Bess** | Show Night's rival, and Moss's cousin | He has won Rookie Night | Moss passes it on in Tin Town; otherwise Big Mo's bill | Side by Side on Rookie Night's floor | Her own show truck | WAGON |
| **Rust Rhino** | Show Night's rival | He has won Flip Night | Big Mo's bill | Freestyle on Flip Night's floor | Its own show truck | WAGON |
| **Tin Lizard** | Show Night's rival | He has won Hammer Night | Big Mo's bill | Freestyle on Hammer Night's floor | Its own show truck | WAGON |
| **Big Kettle** | Show Night's rival | He has won Barrel Roll Night | Big Mo's bill | Best Trick on Barrel Roll Night's floor | Its own show truck | WAGON |
| **Dragon Wagon** | Show Night's rival | He has won Scrapasaurus Night | Big Mo's bill | Freestyle on Scrapasaurus Night's floor | Its own show truck | WAGON |
| **Slack** | The runaway who keeps his hens, about twelve | He lives in his finished hut at Home Ground | At Home Ground, face to face | Freestyle on Rookie Night's floor | The Egg Run: white with brown speckles | HOME |
| **Dace** | The boy of fourteen who mends his car | He lives in his finished hut at Home Ground | At Home Ground, face to face | Side by Side on Rookie Night's floor | Patch Job: grey primer with one red door | HOME |
| **Finch** | The boy of twelve who keeps his watchtower | He lives in his finished hut at Home Ground | At Home Ground, face to face | Freestyle on Flip Night's floor | The Lookout: tower grey with a white stripe | HOME |
| **Mr Penny** | The old clerk who put a motor on his pump | He lives in his finished hut at Home Ground | At Home Ground, face to face | Side by Side on Rookie Night's floor | Work Completed: navy with a ruled white stripe | HOME |

"Ready" reads facts the game already keeps: the ledger's marks, the open record's threads, Home Ground's folk
(`hasHomeFolk` in `src/world/open/content/home-folk.js`) and Show Night's won nights (`profile.bowl`). A challenger
who has left the land for good, or whose storyline ended without them coming home, never asks. The build card names
each exact fact on its first commit. More challengers are more rows of the same table.

**What a townsperson drives.** Big Mo lends each townsperson one of the show's spare trucks: the same Titan the
rivals drive, painted in the townsperson's colours, with a way of driving taken from the rivals' table (one of the
arena's brains and a start delay) and their own numbers for each level. No new model is made. The show's rivals drive
their own trucks with the numbers they already have.

## 2. How a challenge reaches him

**Face to face first.** A challenger asks in person, in one plain sentence, as the first line of their talk when he
walks up to them and presses F. He answers with one of two lines, the same two for everybody so a child learns them
once: **"You're on. I'll see you at the Bowl."** or **"Not today, thanks."** Saying no costs nothing.

**Big Mo's bill on the board in Tin Town.** A challenge he did not hear in person that banked night, or said "Not
today" to, goes on the mission board as Big Mo's bill: a note like every other note (`docs/MISSION_BOARD.md`), with
who asks, the bout, where the wagon is, about five minutes, what a win brings, and one skull marked "quiet". Taking
the bill from the board is saying yes. The show's rivals, who do not live in the land, always challenge this way, and
Lug does when he is not standing anywhere he can be met. Old Bess's challenge is also passed on by her cousin Moss in
Tin Town. A taken challenge is a carried note in his pocket, so pinning it back is saying no again, and that costs
nothing too.

**On the radio, once the radio is built.** After RADIO-CALLS, a standing challenge can also come over Tin Town's set
when he is within 4 km of Tin Town (`docs/story/the-radio.md` section 4.1). It is answered with the same two lines. A
challenge call is not trouble: it holds no clock, makes no promise, and costs nothing either way, and it takes its turn
in the radio's one-call-at-a-time rule and its 15-minute spacing, so the radio is never busier because of it.

**How often.** At each banked night a named draw (`challenge/<night>`, from the save's seed, as every draw in the land
is made) decides whether a ready challenger asks: one night in three, and for certain on the first banked night that
any challenger is ready, so he meets the feature soon. It picks among ready challengers who have no standing
challenge and did not ask in the last two banked nights, favouring one he has never fought. **At most one challenge
stands at a time**, so the board never holds more than one bill and story notes are never crowded off it; the bill is
pinned only when the board shows fewer than six notes. A bill or carried note that waits three sittings is torn down
with one kind line, and the challenger asks again another day.

## 3. What is at stake

**Nothing of his.** A bout never takes scrap, credits, cars, kit, records, words, favours or saved progress. Lug's
Salt Mile has a stake; the Bowl does not, and Lug says so. A bout never moves a feud, a people's word or a favour: the
Scrapdome settles scores (`docs/FEUDS_AND_RUNS.md` section 4), and the Bowl is for showing off.

**What he can win.** Big Mo's purse in scrap, the challenger's pennant on his trophy board at Home Ground, a sentence on
What people remember, lines from people who heard about it, and the sight of his rival going out of the cannon.

**What losing costs.** A flight out of Big Mo's cannon into the tyres, which is the over-the-top moment, and a friendly
tease from the challenger. That is all. A rematch can be had the next time the challenger asks, or straight away with
"Go again".

## 4. Getting to the Bowl, and back

The Bowl is not in the Scablands, and a drive that long is what a fade is for, as on the Timber Road and in the
helicopter. So he drives to the wagon, not to the Bowl.

**Big Mo's wagon** is a long car transporter with a monster truck chained on its top deck and BIG MO'S BOWL painted
down the side. It parks at the foot of Tin Town's gate road beside the mission board, outside the gate so a player
shut out of Tin Town can still reach it, whenever a challenge is standing, and it is gone when none is. Its spot is
measured with `land.at` on the build card. It is a save point, "Big Mo's wagon", a new row of
`src/world/open/save-point-places.js`.

1. **Arrive.** He stops beside the wagon. The game saves exactly as at any save point ("Saved at Big Mo's wagon"), and
   Big Mo leans out of the cab: "Hop in the cab. The lights are on at the Bowl, and the crowd is already shouting for
   you."
2. **Go.** F at the cab door takes the trip. Driving away does not. The wagon takes him only when the save point's own
   test says nothing is busy (`canSaveOpenArrival`: no mission, talk, encounter, raid, Timber Road run or hammer in
   hand), so a bout never cuts across a fight or a storyline. If a later card adds something carried that a save point
   does not keep, such as the radio's loads, that card makes the wagon refuse it with Big Mo's line: "You can't bring
   that load to the Bowl, so leave it somewhere safe and come back."
3. **The Bowl.** The screen fades out and fades in on Big Mo's card for the bout. He drives his own Titan if he owns one
   and the show's truck if he does not, exactly as on Show Night.
4. **Back.** "Back to the Scablands" fades back to the wagon, in his outing car, with the land's clock where it was
   when he left and the purse in his wallet. He does not pass through the yard or its "Carry on from" question.

Underneath, the trip uses paths that exist. The save point writes the outing. Going leaves the open run as a finished
run returns to the yard (`returnToYard` in `src/app.js`), with nothing left to settle, and starts the bout with
`from: 'yard'`. Back leaves the Bowl to the yard (`leaveShowNight('yard')`) and starts the open land at once with the
wagon as its arrival (`_startOpenRoam` with that save point). If the game is closed or the bout is left at any point,
the next start offers "Carry on from Big Mo's wagon" as at any save point, and the challenge still stands. A bout left
early pays nothing and writes nothing.

## 5. The bout

A bout is **one event against one challenger**, run as Show Night runs a single event: a one-event night
(`startBowlNight` with `eventIndex`, as a Turn Show go is), on the floor of the night the event comes from, with that
night's featured tricks scoring double and its rules exactly as they are. The challenger takes the place of the
night's named rival: their Freestyle score to beat and the run of tricks shown on screen, or their truck in the other
lane of Side by Side. A bout adds no weapon and changes no rule of the Bowl. Leaving the arena stays the secret it is:
no challenger's line, Big Mo's card or bill ever mentions it, and a truck that leaves during a bout meets the same
rules it meets on Show Night.

**Levels.** A bout is fought at the player's own level, Easy, Medium or Hard. **On Easy, a child wins about six bouts
in ten.** The build card measures it with the scripted drivers the Bowl suites already use: the young Freestyle driver
(`createFreestyleDriver('child')` in `tools/bowl-freestyle-balance.mjs`) and the careful Side by Side driver in
`tools/test-bowl-rivals.mjs`. Each townsperson's and Lug's first bout on Easy is won by that driver at least six and at
most eight times in ten. The show's rivals keep their own numbers, which the Bowl suites already hold to at least six in
ten. **Practice:** each bout he wins against a challenger makes their next bout one step harder on Medium and Hard
only (a Freestyle target a tenth higher, or a lap two percent quicker), three steps at most and never past the Show
Night numbers of the rival whose event it is. On Easy a challenger never gets harder.

**After the event,** the cannon fires (section 6), then the result card offers **"Go again"** and **"Back to the
Scablands"**. Each go is settled on its own.

## 6. What winning and losing leave behind

| | He wins | He loses |
| --- | --- | --- |
| **At the Bowl** | Big Mo: "That's the bout! The purse goes to you, and Dace is going in the cannon." The challenger goes out of the cannon | Big Mo: "Dace takes it! Chin up, because the cannon is waiting and the crowd loves a good flight." His own driver goes out of the cannon |
| **Scrap** | Big Mo's purse: 50 scrap the first time he beats each challenger, then 15, with at most one paid win against each challenger in a banked night | Nothing paid, nothing taken |
| **Show Night's records** | The event's score goes into his Show Night bests and the shared show board, as a Turn Show go's does | The same: a good score still counts |
| **The ledger** | A mark and a sentence: "You beat Dace at the Bowl in Side by Side." | A mark and a sentence: "Dace beat you at the Bowl in Side by Side, and you went out of the cannon." |
| **Home Ground** | The challenger's pennant hangs on his trophy board by the gate | Nothing changes |
| **Later** | People mention it in a `later` line: "People in Tin Town are still talking about that jump of yours at the Bowl." | People mention it kindly: "You flew a long way out of that cannon. Dace says it was the best thing he's seen all year." |
| **Next time** | The challenger wants a rematch, one practice step harder on Medium and Hard | The challenger wants a rematch, no harder |

**The over-the-top moment: Big Mo's forfeit cannon.** A red-and-gold circus cannon stands on Big Mo's booth on top of
the Spine. When the event ends, the loser climbs in, Big Mo lights the fuse, and with a bang the loser sails the length
of the Jump Straight, arms and legs out, into a heap of old tyres at the open end, which bounces them once. They climb
out, wave to the crowd and walk off. If the challenger lost, he watches them go from his truck. If he lost, the camera
watches his own driver go. Each challenger flies in their own body, the one the game has assigned them (`src/world/cast.js`).
A show rival has no body of its own, so Big Mo fires its helmet instead: "Old Bess has a bad back, so she's sending her
helmet instead." The flight lands on the floor, never in the stands, so it shows no way out of the Bowl. Nobody is hurt,
and Space skips it after the first second.

**The trophy board.** A riveted tin board stands beside his gate at Home Ground, next to the news and order boards. The
pennant of every challenger he has beaten hangs on it, in their truck's colours with their name stitched on, and a
small tin cup hangs over a pennant once he has beaten that challenger three times. It is drawn from the ledger's marks
each time, so nothing new is saved, and a player who wins bouts before he has a ground sees every pennant appear when
his gate is hung.

**The home crowd.** When a challenger from Home Ground asks, his own people come to watch. One block of the stands
behind the Jump Straight fills with the people who live at his ground, under a bedsheet banner with his ground's name
painted on it (the name he gave it, `home.name`). Big Mo calls it before the bout: "All the way from G-Town, it's the
home crowd!" They cheer every trick he lands and cheer the challenger too, because both drivers are theirs. They sit
in seats the crowd already uses and do whatever the crowd already does when a truck lands among them. Nothing about
the stands changes.

## 7. How this route and the egg route live together

The egg is the fastest way to Show Night, and it is also the only way into the Wasteland, so every player who can stand
in the open Scablands has already found it and already has Show Night on the menu. The challenge route is a second way
to play Show Night, never a second gate: it opens, closes and hides nothing on the menu, the Show Night board or the
school.

A bout writes its event score to his Show Night bests, which is a Show Night record under SHOW-NIGHT-EGG-LOCK's rule,
so a player who has fought a bout keeps Show Night on the menu whatever else happens. The menu feeds the land too: the
show's rivals challenge him in the land only after he has beaten them on Show Night. A bout never counts toward the
five nights: it opens no night, wins no night and pays no night's purse, and no townsperson waits for a night won on
the menu.

A bout belongs to the active player, in their own save, as every Show Night run does. It never runs inside a Turn
Show, and a Turn Show never offers one. Kyle and Gratian each have their own challengers, bouts, pennants and purses,
and take turns at the laptop as they do today.

With `titan-bowl` off, nobody asks, no bill is pinned, the wagon does not park, and a note already in his pocket stays
hidden until the switch is on again. Nothing is lost. The whole line is behind a new switch, `show-night-challenge`
(`dev`), and plays only where `story-choices`, `save-points` and `titan-bowl` are on as well; the Home Ground part also
needs `home-ground`, and the radio part `scablands-radio`.

## 8. What is saved, and what never is

| Kept | Where | Card |
| --- | --- | --- |
| The bout's event score | Show Night's bests in `profile.bowl`, through the record keys that exist | BOUT |
| Big Mo's purse | The Wasteland wallet, `profile.wasteland.scrap`, paid once per settled go | BOUT |
| What happened, in plain words | The ledger's marks with their sentences, `challenge/<who>/night-<n>/won` or `/lost`, at most one of each for a challenger in a banked night | BOUT |
| A standing or carried challenge | The mission board's own entries, as a note | WAGON |
| The wagon as the last stop | The open record's `savePointId`, as at any save point | WAGON |

**Never saved:** a bout in progress, the draw within a sitting, the home crowd, the cannon's flight, the practice step
and the trophy board (both worked out from the marks each time it is asked). No new part is added to the save, and a
save from before this line loads unchanged. The bout pays scrap and writes the ledger in one profile write, through a
new `settleChallengeBout` beside `settleShowNight`, guarded by the run's id as Show Night's purse is, so a go is never
paid twice. BOUT and WAGON touch pay and the save point, so each gets one independent review.

## 9. The first lines

Each line is a whole sentence with one job. The build cards write the rest in this voice, in `src/bowl/bowl-lines.js`
for the Bowl and in the talk tables for the land.

| Who | When | Line |
| --- | --- | --- |
| Cinder | Asks | "I've carried the pot through worse than a dirt floor, so I'm not scared of your jumps. Meet me at the Bowl and we'll see who the crowd likes best." |
| Cinder | Hears "Not today" | "Suit yourself. I'll pin it on the board in case you change your mind." |
| Lug | Asks, if Lug won the Salt Mile | "I beat you on the salt. Come to the Bowl, and I'll beat you again in front of twenty-four thousand people." |
| Lug | Asks, if he beat Lug | "You beat me on the salt, and I've thought about it every night since. Race me at the Bowl, where there's no soft ground to blame." |
| Lug | His terms | "There's no stake at the Bowl. Big Mo pays the winner, and the loser goes out of his cannon." |
| Moss | Passes on Old Bess's | "My cousin Bess says she'll take you on at the Bowl any night you like. She also says to tell you she isn't slow, she's careful." |
| Slack | Asks | "I've watched you on the jumps from the coop roof, and I reckon I can do a better backflip than you. Will you take me on at the Bowl?" |
| Dace | Asks | "I've had your car in pieces, so I know exactly how it takes a corner. Race me at the Bowl and I'll show you how it should be done." |
| Finch | Asks | "I've spent so long looking down from your tower that I want to see how high a truck can go. Come to the Bowl and jump against me." |
| Mr Penny | Asks | "I have read the rules of the Bowl twice, and I believe I could beat you. Shall we put it in the book?" |
| The player | Says yes | "You're on. I'll see you at the Bowl." |
| The player | Says no | "Not today, thanks." |
| Big Mo | At the wagon | "Hop in the cab. The lights are on at the Bowl, and the crowd is already shouting for you." |
| Big Mo | Before a bout | "Tonight is a friendly rivalry. In the far lane, all the way from Tin Town, it's Cinder in the Hot Pot!" |
| Big Mo | First bout ever | "Here's how a friendly rivalry works. The winner gets my purse, and the loser goes out of my cannon into the tyres." |
| Big Mo | Slack is up | "Slack is sitting on three cushions so he can see over the wheel, so try not to laugh." |
| Big Mo | A show rival's helmet | "Old Bess has a bad back, so she's sending her helmet instead." |
| The board | A bill torn down | "Cinder got tired of waiting for you at the Bowl. She says she'll ask again another day." |

## 10. The build cards

Five cards, each one lane round, all `claude-cloud`, each behind `show-night-challenge`. Their checks are on their own
pages.

```
 SHOW-NIGHT-EGG-LOCK (building now)
        |
        v
 BOUT --------+--> WAGON --+--> HOME
              |            |
              |            +--> RADIO (also needs RADIO-CALLS and RADIO-GOODWILL)
              |
              +--> CANNON
```

| | Card | What a player can do when it merges | Needs | Locks | Saves or pay |
| --- | --- | --- | --- | --- | --- |
| 1 | **SHOW-NIGHT-CHALLENGE-BOUT** | Nothing yet in the land: a bout at the Bowl against any challenger on the table, run, settled and paid, with "Go again", reached by its suite and its scenario | SHOW-NIGHT-EGG-LOCK | `bowl-night`, `bowl-rivals`, `bowl-screens` | Pay and the ledger. Review |
| 2 | **SHOW-NIGHT-CHALLENGE-WAGON** | Be challenged by Cinder, Lug and the show's rivals, face to face, through Moss, or on Big Mo's bill; drive to the wagon, fight the bout, and come back to the land | BOUT | `busy-game-files`, `sound-bank`, `walk-solids` | The save point. Review |
| 3 | **SHOW-NIGHT-CHALLENGE-CANNON** | Watch the loser of every bout fly out of Big Mo's cannon into the tyres | BOUT | `bowl-night`, `sound-bank` | No |
| 4 | **SHOW-NIGHT-CHALLENGE-HOME** | Be challenged by Slack, Dace, Finch and Mr Penny at Home Ground, with the home crowd in the stands, and hang their pennants on the trophy board | WAGON | `sound-bank`, `walk-solids` | No |
| 5 | **SHOW-NIGHT-CHALLENGE-RADIO** | Hear a standing challenge on Tin Town's set; a Tin Town bout counts as a good turn; the wagon refuses a load | WAGON, RADIO-CALLS, RADIO-GOODWILL | `sound-bank` | No |

BOUT and CANNON hold `bowl-night`, so CANNON waits for BOUT anyway and runs beside WAGON. The Bowl's other cards that
hold `bowl-night` (BOWL-INSANE-MODE, BOWL-TOW, BOWL-MISSILE, BOWL-TOUR) take turns with these by the lock.
**For Claude to run on the laptop** after WAGON has merged: the whole route by hand, from Cinder's challenge in Tin Town
to the wagon, a bout on Easy and on Medium, and back to the land; after HOME, a Home Ground bout with the home crowd and
the trophy board. Claude adds those drives to CLAUDE-HAND-DRIVES, and they never hold a merge.

## 11. Left for later

- A bout against the other player's best go: Big Mo's bill reads "Kyle scored 4,200 in Freestyle. Can you beat it?"
  from the laptop's shared show board. It needs no two players at once, and waits until both of them have played the
  route.
- More challengers as more people are written: Wren and Rook of the crew, Odessa at the forge, a beaten warlord who was
  driven off and wants a friendly go. Each is a row.
- Big Mo's purse paid in gas once Five Cold Nights' join with the Bowl is written (`docs/story/five-cold-nights.md`).
- A bout in Last Truck Rolling against three townsfolk at once, if Gratian asks for it.

## 12. New names

| Name | What it is |
| --- | --- |
| **A challenge** | One person's invitation to a bout, standing until it is fought or torn down |
| **A bout** | One event at the Bowl against one challenger |
| **Big Mo's bill** | A challenge pinned on the mission board |
| **Big Mo's wagon** | The car transporter outside Tin Town's gate, and its save point |
| **Big Mo's purse** | The scrap a won bout pays |
| **The cannon** | Big Mo's forfeit cannon on his booth |
| **The trophy board** | The board of pennants beside his gate at Home Ground |
| **The home crowd** | His own people in the stands at a Home Ground bout |
| `show-night-challenge` | The switch for the whole line |
| `challenge/` | The beginning of every mark the line writes |

**Sound cues**, named by the cards that add them as aliases of sounds the game has: `open.wagon.horn` (the wagon
arriving or leaving, WAGON), `bowl.cannon.fuse`, `bowl.cannon.boom` and `bowl.cannon.tyres` (CANNON),
`home.trophy.hang` (a pennant going up, HOME).

## Claude answers, 8 December 2026

The line asked six questions on its branch and carried on with a pick for each. Claude, as director, answered that
all six picks stand. None needed Kyle: none touches direction beyond what he asked, real money, accounts or keys, or
anything that wipes or hides a saved career.

1. **Where the trip starts:** Big Mo's wagon at one place, the foot of Tin Town's gate road beside the mission board,
   outside the gate (section 4). Not a wagon that comes to each challenger's place, which is three spots for a child to
   remember, and not the yard's Show Night picker, which is the menu route again.
2. **What losing costs:** Big Mo's forfeit cannon into the tyre pile for the loser of every bout, the player included,
   with a show rival's helmet fired in its place (section 6). Not the winner's pennant over the loser's gate, which says
   "you lost" every time he comes home.
3. **What a bout pays:** 50 scrap for the first win against each challenger and 15 for a later one, at most one paid
   win against each challenger in a banked night, a loss paying and costing nothing, and one independent review of the
   pay on SHOW-NIGHT-CHALLENGE-BOUT (sections 6 and 8). Not Show Night's own purses, which are for a three-event night.
4. **Goodwill:** only a bout with a Tin Town challenger, won or lost, counts as a good turn for Tin Town, at most once a
   banked night, and only once RADIO-GOODWILL exists (SHOW-NIGHT-CHALLENGE-RADIO).
5. **Fighting again at once:** yes, "Go again" on the result card, each go settled on its own under the pay cap in 3.
6. **Feuds:** a bout never moves a feud, a word or a favour. The Scrapdome settles scores; the Bowl is for showing off.

## Checks

`node tools/test-board.mjs` and `node tools/test-repo-hygiene.mjs` for the design.
