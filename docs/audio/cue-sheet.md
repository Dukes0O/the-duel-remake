# The cue sheet: what every sound is for

Kyle, 10 December 2026: "Sound fx, music, etc. all need to play a clear role and make sense to when they're played, how
loud, etc." This page is the answer for three places: the arcade's Raider Run and Junk Giant, and Five Cold Nights. It
names every sound and piece of music in them, the event that plays it, what it tells the player, how loud it sits, what
gives way to it and how often it may repeat. Each cue is marked **keep**, **change**, **new** or **remove**, with the
reason. Nobody listens before a sound ships (Kyle's standing choice), so each judgement here is one a number can check,
and section 1 says which numbers.

Card `SOUND-CUE-SHEET`. Until its sounds are built, the "today" columns describe the game as it is and the other
columns describe the game as it should be. A later card that adds a game event to one of these places adds its row
here in the same change.

## 1. The rules every cue follows

**One sound, one job.** A cue has exactly one of the six jobs below. A sound that does two jobs is two cues, and an
event that would play two cues for one thing (a punch that springs a trap plays "trap" and "hurt" today) plays the one
that matters.

**The job sets the loudness.** A cue is never made louder to make it "better". Its job gives it a seat in the mix, and
the seat has a level. The more often a sound plays, the lower its seat: a player hears the gun three times a second and
the hit on the car once in a while, so the hit sits 10 dB above the gun, not below it as it does today.

| Seat | The job | How loud | What gives way to it | Sounding at once |
| --- | --- | --- | --- | --- |
| **Alarm** | The player is being hurt, or is about to be | The loudest thing in the place | Music drops 12 dB, the player's own sounds and the world's drop 9 dB, rewards drop 6 dB, for as long as the alarm sounds | One. A new alarm replaces the old one |
| **Turn** | The game has changed: a stage or a night begins or ends, a boss falls, somebody joins, the go is over | 2 dB under an alarm | Music drops 12 dB (or stops, where the row says so), the player's own sounds and the world's drop 6 dB | One |
| **Reward** | The player gained something | 6 dB under an alarm | Nothing | Two |
| **Own** | The player's key press did something | 10 dB under an alarm | Nothing | Two (one for each player) |
| **World** | Something else in the game acted | 14 dB under an alarm | Nothing | Three |
| **Bed** | Music, and the air of a place | 16 dB under an alarm or lower | Nothing | Its own voices |

Nothing plays over an alarm at its own level, ever: that is what the "gives way" column buys. Nothing plays over a turn
except an alarm. Five Cold Nights adds a seventh seat, Talk, below the other six (section 3.2). If a later card gives
the story recorded voices, a voice sits above everything, and music and air drop under it as they do for the crew's
voices today.

**Pitch has a meaning, and it is the same everywhere.** A sound that rises is good news (a star, a meal, a purchase, a
night survived). A sound that falls is bad news (a hit, an ember going out, a monster shrinking). The player's own
sounds are high and clean. An enemy's sounds are low and rough. A warning repeats; a result plays once.

**A sound lasts as long as the thing it is for.** A tower that shakes for a second rumbles for a second. A helicopter
that hangs over the street for eight seconds is heard for eight seconds, not for half a second as it arrives.

**Repeats are limited by the cue, not by luck.** Every cue has a shortest gap between two plays. A second play inside
the gap is dropped, or where the row says so it raises the pitch of the next one. Two copies of one cue never start in
the same instant: today a special weapon that destroys five raiders plays five copies of one sound at once, and the
five add up to a peak 16 dB above one copy (measured, section 2.1).

**What the numbers must show before a place's sounds merge.** Each is measured from an offline render of the game's
own sound code (`tools/audio/offline-web-audio.mjs` for the arcade, `tools/audio/render-lab-cues.mjs` for the sound
bank), with loudness by the broadcast standard (ITU-R BS.1770, the same measure FFmpeg reports).

1. **Each cue alone:** its length, its peak and its loudness (the loudest 0.4 s), and the cue sits within 1.5 dB of its
   seat's level.
2. **A busy moment of the place,** played from the game's own rules with two players: the true peak stays under
   -3 dB, and the loudness of ordinary play stays between -24 and -17 LUFS (the main game's race mix measures -17.75).
3. **Nothing important is buried:** in that busy moment every alarm and every turn stands at least 6 dB above
   everything else sounding during its first 0.15 s, and every reward at least 0 dB. Today the worst cases are -2 dB
   for a hit on the car in Raider Run and -10 dB for a hurt monster in Junk Giant.
4. **No cue breaks its repeat limit,** counted over a whole scripted go.

## 2. The arcade

Both games play short sounds made in code by the kit (`arcade/kit/beeps.js`), with no sound files. Each game's table of
sounds and of which event plays which is its own `sounds.js`.

### 2.1 What is wrong today, in numbers

Measured on the code as it stands on 10 December 2026 (each game played for two minutes by a script, two players):

- **Every sound has the same seat.** The kit plays each cue at one fixed level with no limit on how many sound at
  once. In Raider Run the stage jingle measures -27.6 LUFS and the hit on the player's car -33.9: the menu is 6 dB
  louder than the danger. In Junk Giant the loudest cue of all is a monster shrinking (-24.2) and the helicopter's
  arrival is -36.5.
- **Important sounds are buried.** In Junk Giant a hurt monster's cue sits 3 dB *under* the rest of the mix at the
  middle play and 10 dB under at the worst, because the punch that sprang the trap plays in the same instant. In Raider
  Run a hit on the car is 2 dB under the rest at the worst.
- **Copies pile up.** Raider Run plays one tick for every bullet that lands (up to about 50 a second on a boss with two
  players), one beep for every star (10 to 40 a second after a boss) and one for every touch of a shielded car on a
  boss (up to 120 a second). Copies that start in the same instant add up exactly: in the scripted go the special
  weapon destroyed five raiders at once, and the five copies of `arcade.down` with the special's own blast peaked at
  -3.6 dB, 16 dB above one copy. By arithmetic, nine raiders destroyed at once reach full scale and distort.
- **The long noises stop early.** The kit's hiss is 0.2 s long and does not repeat, so every "noise" asked to last
  longer (the car wrecked, the boss falling, a tower falling) is 0.2 s of hiss and then nothing until the next tone.
- **A cue's parts play one after another, never together.** An explosion is a hiss and then a thump, in that order,
  where a real one is both at once.
- **The games are 12 to 16 dB under the main game.** A scripted go measures -33.6 LUFS in Raider Run and -29.9 in
  Junk Giant, the main game's race mix -17.75. A player who walks up to the cabinet hears the game drop away.
- **Things that last have no sound.** The boss (20 to 60 s on screen), a helicopter (about 8 s), a truck, low armour,
  a hungry monster, the ten-second count before a monster is gone for good: each has one short beep or none.
- **There is no music.**
- **Several events have no sound at all:** in Raider Run the garage opening and the boss firing; in Junk Giant a car,
  a truck and a helicopter smashed, a monster out, and a monster gone.

### 2.2 What the kit must do (both games, and Hold the Wall)

These are changes to `arcade/kit/beeps.js`, **built on 10 December 2026** and proved by
`node tools/test-arcade-sound-kit.mjs`. A table of plain sounds written the old way keeps playing exactly as it does
today (every cue of the three games and the cabinet renders the same, sample for sample), so the kit merges before
either game's `sounds.js` changes.

- **Seats.** A cue names its seat. The kit holds the six levels, the "gives way" drops (in over 0.01 s, back over
  0.15 s) and the number of voices each seat may sound at once. The newest voice replaces the oldest of its seat with a
  0.02 s fade, never a click.
- **A shortest gap for each cue,** and never two copies in one instant.
- **Parts that sound together** as well as one after another, **noise that lasts** as long as it is asked to, and
  **noise that can be dark or bright** (a low rumble for a fall, a bright hiss for a spark), so that a blast, a crunch
  and a hiss are three different sounds.
- **A soft start** (0.003 s) on every part, so that no sound begins with a click.
- **A pitch step and a level step** a game can pass with a play: the second player's cues a little higher, a chain of
  stars climbing, a harder hit lower and louder.
- **A sound that lasts while something is true** (a helicopter overhead, armour low), started and stopped by the game's
  page, which reads the go each step.
- **Music:** a tune is a list of notes for two voices, a lead and a bass, played in a loop from the game's own clock
  and held while the game is paused. One tune at a time; a change of tune happens at the next bar.
- **The level of the whole game** comes up to the main game's: a busy moment between -24 and -17 LUFS, under -3 dB
  true peak, by the seats' arithmetic and not by a limiter.

### 2.3 Raider Run

A car at the bottom of the road fires on its own; raiders come down the road; a boss ends each stage; stars buy
upgrades in the garage. One or two players. Today's numbers are each cue alone: peak in dB under full scale, and
loudness in LUFS.

**Music (all new).** Four short tunes, made in code, ours alone: none follows any existing game's music.

| Tune | Plays | Tells the player | How |
| --- | --- | --- | --- |
| The road | From `go` until the boss's warning | The stage is running; its pace is the pace of the road | Bed seat. A driving eight-bar loop, square lead over a triangle bass, about 132 beats a minute. Stage 3 and 4 play it a tone higher |
| The boss | From the end of the boss's warning until the boss falls | This is the fight that ends the stage | Bed seat, 2 dB up. A four-bar loop, lower and faster (about 150), on the falling notes of the boss's warning |
| The garage | While the garage is open | Nothing is chasing you; take your time | Bed seat. A slow, light loop, triangle only |
| No music | The banner before a stage, the five seconds after a stage is cleared, and after GAME OVER | The jingle is speaking | The turn cues own these moments |

**Alarms.**

| Cue | Plays when | Tells the player | Repeat | Today | Mark |
| --- | --- | --- | --- | --- | --- |
| `arcade.car-hit` | A shot or a ram hurts a car (`carHit`) | You were hit, and which of you: the second player's is a fourth higher | 1.2 s for each car (the rules' own) | -19.9, -33.9 | **Change.** Today it is quieter than the stage jingle and 2 dB under the mix at worst. Hiss and falling tone together, Alarm seat |
| `arcade.car-down` | A car's armour reaches nothing (`carDown`) | That car is wrecked | Once for each car | -19.2, -28.2 | **Change.** The hiss stops at 0.2 s of 0.5 s today. A long dark rumble under a fall of 0.8 s. The road's music drops for its whole length |
| `arcade.boss-in` | The boss appears (`bossIn`) | Danger is coming down the road, before it fires | Once a stage | -23.0, -33.8 | **Change.** Keep the three low growls; Alarm seat. The road's music stops on the first growl and the boss's tune starts after the third |
| `arcade.armour-low` | A car's armour is under a quarter, every 1.5 s while it is (read from the go) | You are one or two hits from a wreck | 1.5 s | none | **New.** Two short low notes, at the Alarm seat less 6 dB so that a real hit still stands above it. Stops the moment armour is mended or the car is wrecked |

**Turns.**

| Cue | Plays when | Tells the player | Repeat | Today | Mark |
| --- | --- | --- | --- | --- | --- |
| `arcade.stage` | A stage's banner opens (`stage`) | A stage is beginning: get ready | Once a stage | -19.2, -27.6 | **Keep** the four rising notes. Turn seat |
| `arcade.go` | The banner ends (`go`) | Now | Once a stage | -19.2, -31.1 | **Keep.** The road's music starts on its last note |
| `arcade.boss-down` | The boss's last part falls (`bossDown`) | The stage is won | Once a stage | -19.2, -27.5 | **Change.** A long dark blast and, over its tail, a fanfare of its own. Today its fanfare is note for note the sound of a second player joining |
| `arcade.clear` | The medals are shown (`stageClear`) | How well the stage went | Once a stage | -19.2, -26.8 | **Change.** Keep the tune; one extra high note for each medal won, so four medals sounds better than none |
| `arcade.special` | A player sets off the special weapon (`special`) | The screen is cleared: the biggest thing a player can do | A player's presses | -19.2, -28.1 | **Change.** Blast, low drop and falling sweep together, not one after another. Turn seat: "Ramming something should feel big." It covers the copies of `arcade.down` it causes in the same instant |
| `arcade.garage` | The garage opens (`garage`) | You are safe, and you may spend your stars | Once | none | **New.** A two-note shop bell, then the garage tune |
| `arcade.join` | The second player joins during a stage (`join`) | A second car is on the road | Once a go | -19.2, -29.6 | **Keep.** A join in the garage or at the wait gives no event; the second car's first `arcade.stage` covers it |
| `arcade.game-over` | The last car is wrecked (`gameOver`) | The go is over | Once | -19.2, -26.7 | **Keep** the four falling notes. It starts when `arcade.car-down` ends, not on top of it as today |
| `arcade.ride` | A player leaves the garage (`ride`) | | | -19.2, -29.3 | **Remove.** It always plays in the same instant as `arcade.stage`, and two jingles at once are neither |

**Rewards.**

| Cue | Plays when | Tells the player | Repeat | Today | Mark |
| --- | --- | --- | --- | --- | --- |
| `arcade.star` | A star is picked up (`star`) | You have a star, and the haul is growing: each star within 0.6 s of the last plays a step higher, up to twelve steps | 0.045 s; the rest are dropped | -26.8, -47.7 | **Change.** Today 10 to 40 a second after a boss, each a separate full voice |
| `arcade.part` | A part of the boss is destroyed (`bossPart`) | The boss is coming apart: real progress | 0.2 s | -19.2, -28.9 | **Change.** Blast and a short rising chirp together. Today hiss, a gap, then a falling tone, which reads as bad news |
| `arcade.card` | A piece of a bonus card is picked up (`card`) | A rare find | 0.2 s | -19.5, -34.1 | **Keep** |
| `arcade.card-set` | The third piece of a kind (`card` with `done`) | The set is complete and will be used on the next go | 0.5 s | none | **New.** The card's four notes and a held top note |
| `arcade.rescue` | A stranded person is taken in (`rescue`) | You saved somebody | 0.3 s | -19.6, -33.8 | **Change.** Today it is nearly the card's tune. Two warm notes, down and up, like a called "thank you" |
| `arcade.buy` | An upgrade is bought (`buy`) | Bought, and how far along that upgrade is: a step higher for each level | A player's presses | -19.2, -30.5 | **Change** (the level sets the pitch) |

**The player's own.**

| Cue | Plays when | Tells the player | Repeat | Today | Mark |
| --- | --- | --- | --- | --- | --- |
| `arcade.gun` | Every sixth volley (`shot`), one to three a second | Your guns are firing; its beat is the rate of fire | 0.08 s | -28.3, -47.2 | **Keep** the sound. Own seat |
| `arcade.rocket` | A rocket leaves (`rocket`) | A rocket is away | 0.15 s | -25.2, -38.3 | **Change.** Hiss and rising tone together |
| `arcade.move` | The garage's cursor moves | The choice moved | 0.03 s | -27.2, -45.8 | **Keep** |
| `arcade.refused` | A purchase is refused (`refused`) | Not enough stars, or already at the top | A player's presses | -23.6, -37.2 | **Keep** the low buzz |

**The world's.**

| Cue | Plays when | Tells the player | Repeat | Today | Mark |
| --- | --- | --- | --- | --- | --- |
| `arcade.hit` | A bullet lands on a raider (`enemyHit`) | Your fire is landing | 0.06 s; the rest are dropped | -27.2, -47.7 | **Change** (the limit) |
| `arcade.boss-hit` | A bullet hurts a part of the boss (`bossHit`) | You are hurting the boss | 0.06 s | shares `arcade.hit` | **New.** The same tick an octave lower with a touch of hiss, so "hurting it" and "not hurting it" (below) are an octave and a half apart |
| `arcade.ping` | A bullet strikes a part that is still shielded (`ping`) | This does nothing: shoot something else first | 0.09 s | -25.4, -46.4 | **Keep** the high ring. This is the most useful texture in the game, and the limit lets it be heard |
| `arcade.down` | A raider is destroyed (`enemyDown`) | One down. A truck is lower and longer than a bike | 0.05 s | -19.5, -32.6 | **Change.** Hiss and thump together; the raider's size sets the pitch. Five copies in one instant peak 16 dB above one today |
| `arcade.boom` | A rocket bursts (`boom`) | The rocket found something | 0.1 s | -19.2, -29.1 | **Change.** Together, and dark |
| `arcade.shield` | The shield takes a hit (`shieldHit`) | The shield held, and it is being used up | 0.15 s | -24.0, -42.8 | **Change** (the limit: today up to 120 a second against a boss) |
| `arcade.boss-shot` | A part of the boss fires (`enemyShot`), two to four a second | Shots are coming: an enemy's sound, low and rough, where the player's gun is high | 0.12 s | none | **New.** The boss fires in silence today |

### 2.4 Junk Giant

One or two monsters climb towers and punch them down, eat what is in the windows, and are shot at by guards, trucks
and helicopters. Health drains by itself, so a monster must keep eating. Today's numbers are each cue alone, as above.

**Music (all new).**

| Tune | Plays | Tells the player | How |
| --- | --- | --- | --- |
| The city | An ordinary day, from the end of the banner | Stomp on: a heavy, slow march, the weight of a giant | Bed seat. Square bass on the beat, a sawtooth lead, about 96 beats a minute. Each fourth day is a tone higher |
| The feast | A bonus day (food in every window, nobody shooting) | Twenty seconds of free food: hurry | Bed seat. The city's tune at double time, an octave up |
| No music | The banner, the three-second count after a day, GAME OVER | The jingle is speaking | |

**Alarms.**

| Cue | Plays when | Tells the player | Repeat | Today | Mark |
| --- | --- | --- | --- | --- | --- |
| `arcade.hurt` | A monster is hurt by a bullet, a shell, a burst or the other monster (`hurt`) | You were hurt, which of you (Big Henny's is higher) and how badly: a shell is lower and longer than a bullet | 0.5 s for each monster (the rules' own) | -19.8, -35.2 | **Change.** Buried today (3 dB under the mix at the middle play). Alarm seat |
| `arcade.harm` | A punch springs what was in the window: wire, dynamite or a cactus (`hurt` of that kind) | That window bit back, and what it was: a zap, a bang or a prickle | With the hurt | -19.2, -31.0 | **Change.** Today `harm` and `hurt` both play in the same instant. One alarm plays, shaped by the trap; the separate `harm` event plays nothing |
| `arcade.shrink` | A monster's health reaches nothing (`shrink`) | That monster is finished unless it continues | Once a life | -19.2, -24.2 | **Keep** the long fall. It is the top of the Alarm seat, as it is today |
| `arcade.hungry` | A monster's health is under a quarter, every 2 s while it is (read from the go) | Eat something | 2 s | none | **New.** A low two-note stomach growl, Alarm seat less 6 dB. Health drains in silence today and the first sound a player hears is the end |
| `arcade.heli` | A helicopter arrives (`heliIn`) | Something is coming to shoot at you from above | Once each | -24.6, -36.5 | **Change.** Alarm seat less 4 dB for the arrival, then the rotor below |
| `arcade.truck` | A truck arrives (`truckIn`) | Something is coming to shoot at you from the street | Once each | -25.2, -41.0 | **Change.** 0.2 s is too short to notice. A low engine growl of 0.6 s, Alarm seat less 4 dB |
| `arcade.shake` | A tower has enough holes and starts to go (`towerShake`) | This tower falls in one second | Once a tower | -20.9, -33.5 | **Change.** It lasts half the shake today. A rumble for the whole second, growing |

**Turns.**

| Cue | Plays when | Tells the player | Repeat | Today | Mark |
| --- | --- | --- | --- | --- | --- |
| `arcade.day` | A day's banner opens (`day`) | A new day, a new street | Once a day | -19.2, -28.9 | **Change.** Day 1 has no sound today (its event is thrown away before the page hears it): the page plays it as the go opens |
| `arcade.done` | The last tower is down (`dayDone`) | The day is won | Once a day | -19.2, -26.8 | **Keep** |
| `arcade.fall` | A tower comes down (`towerDown`) | The thing the game is about: a tower is down | Once a tower | -19.2, -28.2 | **Change.** Today 0.2 s of hiss, 0.3 s of nothing, then a thump. A dark roar and a deep drop together for the 0.9 s of the fall. The biggest sound in the game after the end of a monster |
| `arcade.out` | A monster is out and may continue, once a second for the ten seconds (read from the go) | Press punch to carry on, and how long is left: the last three ticks are higher | 1 s | none | **New.** The count runs in silence today |
| `arcade.gone` | The count runs out or the continue is refused (`gone`) | That monster is gone for good | Once | none | **New.** Two falling notes |
| `arcade.continue` | A continue is accepted (`continue`) | Back in | Once each | -19.2, -28.0 | **Keep** |
| `arcade.join` | The second monster drops in (`join`) | Big Henny is in | Once a go | -19.2, -29.6 | **Keep** |
| `arcade.game-over` | Every monster is gone (`gameOver`) | The go is over | Once | -19.2, -26.7 | **Keep** |

**Rewards.**

| Cue | Plays when | Tells the player | Repeat | Today | Mark |
| --- | --- | --- | --- | --- | --- |
| `arcade.eat` | The Giant eats (`eat`, first player) | Health is back, and how much: food (a pie, a ham, beans) is three rising notes, a person two | 0.15 s | -19.7, -36.4 | **Change** (the kind sets the length) |
| `arcade.squawk` | Big Henny eats (`eat`, second player) | The same, in her voice | 0.15 s | -22.1, -37.8 | **Change.** Today her squawk rises and then falls, which says "good, then bad". It ends rising |
| `arcade.heli-down` | A helicopter is knocked out of the air (`heliDown`) | You got it | Once each | none | **New.** A whine spinning down for as long as it falls. The rotor stops with it |
| `arcade.truck-smash` | A truck is smashed on its third hit (`truckSmashed`) | You got it | Once each | none | **New.** A crunch and a short blast together |
| `arcade.knock` | A punch or a flap knocks a shot out of the air (`knock`) | You stopped that one | 0.08 s | -19.9, -41.2 | **Keep** |

**The player's own.**

| Cue | Plays when | Tells the player | Repeat | Today | Mark |
| --- | --- | --- | --- | --- | --- |
| `arcade.punch` | The Giant punches (`punch`), up to 3.8 a second | The punch went out | 0.2 s | -20.6, -39.4 | **Keep** the sound, at the Own seat |
| `arcade.peck` | Big Henny pecks (`punch`), up to 5 a second | The peck went out | 0.15 s | -19.2, -33.6 | **Change.** Her peck is 6 dB louder than his punch today for the same act. The same loudness, her own higher sound |
| `arcade.jump` | The Giant hops (`jump`) | The hop | 0.55 s (the rules' own) | -19.8, -40.2 | **Keep** |
| `arcade.flap` | Big Henny's wing beat (`flap`) | The flap | 0.55 s | -24.1, -41.0 | **Keep.** Her `jump` in the same instant plays nothing: the flap is her jump |

**The world's.**

| Cue | Plays when | Tells the player | Repeat | Today | Mark |
| --- | --- | --- | --- | --- | --- |
| `arcade.smash` | A window cracks (`smash`) | The punch landed; one more will open it | 0.08 s | -21.1, -36.5 | **Keep** |
| `arcade.hole` | A window is punched through (`hole`) | That window is open: it counts toward the fall | 0.08 s | -19.2, -33.6 | **Change.** Glass and a low knock together |
| `arcade.shot` | A guard fires (`shot`, a bullet) | You are being shot at from a window | 0.07 s | -25.2, -44.0 | **Keep** for the guard's bullet |
| `arcade.shell` | A truck fires (`shot`, a shell) | The truck fired: a shell hurts twice as much as a bullet | 0.3 s | shares `arcade.shot` | **New.** Low and heavy |
| `arcade.burst` | A helicopter fires (`shot`, a burst) | The helicopter is firing | 0.1 s | shares `arcade.shot` | **New.** A dry rattle |
| `arcade.rotor` | While a helicopter is on the screen (read from the go) | It is still up there | Lasts | none | **New.** A soft chop, World seat, that stops when the helicopter leaves or falls |
| `arcade.car-smash` | A car in the street is smashed (`carSmashed`) | A crunch underfoot | 0.1 s | none | **New** |
| `arcade.truck-hit` | A truck is punched (`truckHit`) | It is dented: three and it is gone | 0.1 s | none | **New.** A clang, higher on each of the three |
| `arcade.heli-hit` | A helicopter is punched on its side (`heliHit`) | The same, for the helicopter | 0.1 s | none | **New** |
| `arcade.smack` | One monster hits the other (`smack`) | A thud under the hurt that comes with it | 0.3 s | -19.2, -34.3 | **Keep**, at the World seat: the other monster's `arcade.hurt` is the news |

### 2.5 The cabinet, and the town behind it

The cabinet's own two sounds are in the main game (`src/arcade/cabinet-sound.js`) and use the kit.

| Cue | Plays when | Tells the player | Today | Mark |
| --- | --- | --- | --- | --- |
| `arcade.scrap-in` | The price is taken as the start screen opens | The scrap went in the slot | Two high notes | **Keep.** Turn seat |
| `arcade.high-score` | The board opens with a new row | You are on the board | The same six notes as Junk Giant's `arcade.done` | **Keep.** It is the one place where sharing a tune is right: both mean "well done" |

**The town behind the cabinet.** Nothing in the main game's sound code knows that a go is up, so whatever Tin Town
was playing keeps playing under the arcade at its full level. The arcade should have the player's ears for as long as
the cabinet fills the window: the main game's sound drops to a quarter (12 dB) while a go is up and comes back over one
second when the player steps away. This is a change in the main game's files, not the arcade's, and is listed in
section 5.

### 2.6 What the games have gained since this sheet was written (12 December 2026, proposed)

Sections 2.3 and 2.4 are not built yet: the three games still play their first beeps. Raider Run has since gained
weapon crates with three levels, equipment in the garage and an end for a go left alone. Proposed, and waiting for the
Director's word:

| Cue | Game | Plays when | Tells the player | Today | Proposed |
| --- | --- | --- | --- | --- | --- |
| `arcade.power-drop` | Raider Run | A truck leaves a crate on the road (`powerDrop`). A crate drifts down; it has no landing of its own | A crate is there to drive over | Two ticks | Keep, Reward seat |
| `arcade.power-up` | Raider Run | A crate raises a level (`powerUp`) | Which level you now have | The same four notes at every level | A step higher for level 2 and again for level 3 |
| `arcade.power-full` | Raider Run | A crate is taken with every level full (`powerFull`) | Nothing more to gain | Four high notes | Keep, Reward seat |
| `arcade.power-lost` | Raider Run | A hit takes a level away (`powerLost`) | You lost a level, not only armour | Two falling notes, in the same instant as the hit | Alarm seat less 6 dB, after the hit has spoken |
| `arcade.equip` | Raider Run | Owned equipment is switched on (`equip`) | That one is on now | Two notes | Keep, Own seat |
| `arcade.card-used` | Raider Run | A completed card set is used as a go starts (`cardUsed`) | Your set is working | none | One high note after the stage jingle, never on top of it |
| `arcade.gun-back` | Hold the Wall | A new gun is put in place (`gunBack`) | You have the gun again, shielded for a moment | none | Two short rising notes, Own seat |

**A go left alone** ends after two minutes and already plays the game-over notes. It gives no warning. A tick in the
last ten seconds would help only with words on the screen to say why, and those words belong to the arcade's screen,
so none is proposed until they exist.

**Nothing new for Junk Giant.** Its silent events are the ones section 2.4 already marks **New**, apart from the grab of
a wall (`hold`), which the hop's sound already covers.

## 3. Five Cold Nights

The story's sounds are cues in the main game's sound bank (`src/sound-bank.js`), nearly all made in code from tones
and filtered noise. A story or job event names its cue, and the game plays it at the place it happened.

### 3.1 What is wrong today, in numbers

Measured from the bank as it stands on 10 December 2026, each cue alone, at the game's master (before its compressor):

- **Loudness follows no rule.** Each cue carries its own volume and nothing else sets a level: the eight buses all pass
  sound through unchanged. The story's code-made cues run from -23.8 LUFS (a bell) to -58.3 (choosing in the ledger),
  a spread of 35 dB. The store being robbed (-40.4) is 16 dB under the bell that says somebody is at the gate (-24.5).
  The town's rule being called out, which the story page calls the largest choice in the act, is -39.2. The lamp that
  marks the fire arriving in Tin Town on Night 1 is -46.2. The two notes that tell the player which way luck fell are
  -41.
- **Nothing gives way to anything.** No story cue lowers the air or the music while it sounds. Only crew voices and
  explosions do that in the game today.
- **One sound has several meanings.** The spark (`world.ember.spark`) plays when a jolt shakes the pot (bad), when a
  scavenger takes a lump (bad), when the kiln bakes an ember (good) and when a lamp is lit (good). The sack
  (`night.lamp.sack`) plays when a lamp is smothered and when the player pays a toll over the wall. The grey lump
  (`night.one.grey`) is both the warning that the pot is cooling too fast and the loss itself. The gate bell is both
  "somebody is at the gate" and "the raid has begun". "Ash thrown" plays when a raider comes over the wall.
- **Written shapes are never played.** Twenty of the cues the story plays describe a hiss that sweeps down or swells in
  slowly (`endFrequency` and `attack` on a noise layer). The game reads neither field for noise, so each plays as a
  flat burst with a hard start: the pencil stroke of the ledger, the hearth going out, the furnace doors, the far
  lights. The same is true of 52 noise layers in 50 cues across the whole bank.
- **One cue is mute.** `gate.latch` has no layers the story's player can use, so the furnace's door opening, the
  recovery with R and the walk home from the bridge make no sound.
- **The moments that matter most have no sound at all:** the start and the end of every night and day, dusk, midnight
  and dawn, four of the five endings, the furnace arriving, rolling, burning and dying on Night 5, the woodpile
  choice, the ships, the school's and Odessa's asks on Day 4, the Walkers arriving and the pump lamp lit on Night 2.
- **The fires are silent.** The story is about keeping a fire, and the hearth, the kiln, the forge and the braziers
  make no continuous sound. Tin Town has no air of its own, by day or by night.
- **The race music plays under the story.** `music.sequence`, the menu's eight notes, keeps running during story jobs
  (nearly too low to hear while driving) and at its menu level under a night's result.
- **Sounds with no place may take a stray one.** By a reading of the code (not yet a measurement), a cue played without
  a position borrows the left-right placing of the last fight sound, wherever that was.
- **Four switches decide what is heard.** The riders' horn needs `scablands-runs`, the rider fights need
  `road-riders`, the harm warnings need `people-harm`. The Preview turns all of them on. A release of the story alone
  would play it without its horns.
- **Nobody speaks.** Every line of the story is text. No voice is proposed here: voices are made with an outside
  service, and that is Kyle's to decide. The tick under each line is the story's "voice" until then.

### 3.2 What the game's sound code must do

- **Seats for the story.** The six seats of section 1, and a seventh, **Talk**, 22 dB under an alarm, for the tick
  under a line of talk (there is one for every line). The alarm seat is -24 LUFS at the master, the gate bell's level
  today, and every other story cue takes its level from its seat. The first build then measures an alarm against the
  engine at full throttle in a recorded drive: it must stand 6 dB above the engine. If it does not, the whole story
  rises together, not the one cue.
- **Giving way.** Two new kinds beside the game's `voice` and `blast`: `alarm` (music to 0.25, air to 0.35) and
  `turn` (music to 0.25, air to 0.5), with the times the game already uses (in over 0.02 s, back over 0.2 s).
- **A shortest gap for each cue** in the mixer, as in the arcade. Today a cue limited to one voice cuts itself off
  when it is asked for twice.
- **Noise layers play as written:** the sweep and the slow start are read. Every released cue that carries them is
  measured before and after, and re-recorded in the released-sounds list with its reason.
- **A cue with no place plays in the middle,** at its full level.
- **The story needs only its own switch.** Each cue the story plays is the story's (`story.` or `night.`), so that
  `story-choices` alone gives the whole of its sound.
- **The race music stops** for the length of a story job and its result.

**Built behind `story-choices`** (`src/story-sound.js`, `tools/test-story-sound.mjs`): the two new kinds of giving
way, the shortest gap, the race music stopping, the story's instruments (section 3.3) and the furnace (10 December
2026), and the levels and new cues of sections 3.4 to 3.9 marked built (12 December 2026). A new cue names its seat in
the bank, and the check measures it against that seat.

A sound that a story job shares with the rest of the game keeps its own entry unchanged. The bank holds a story copy
with the seat's level and its written sweeps and soft starts, and `STORY_VOICES` in `src/story-sound.js` plays the copy
while a story job is up. So a scene keeps asking for `world.brand.catch` and hears `story.brand.catch`. A job's rule
names a new cue only where one sound had two meanings (a lump taken, a lump baked, the pot cooling, a toll paid, the
raid's bell, a body over the wall, the scout stopped, "the Ash Men saw you", his fire put out).

**Still to build:** `story.danger`; the recorded sounds of section 4 (`story.queue`, `story.walkers.arrive`,
`story.air.tin-town`, `story.scavengers.near`, `story.wood.built` and `story.wood.burned`); the sounds that today have
no event at all (the pump lamp on Night 2, the school's and Odessa's asks on Day 4, the ships' outing, the girders);
the swish of `world.brand.swing`; the borer through the mixer; and a cue with no place.

### 3.3 The story's own instruments (all new, made in code)

The act already has two voices that the player learns in the first hour: **the town's bell** and **the Ash Men's
horn**. The story's music is made from those two and from the fire, and from nothing else. Each phrase below is a
Turn: the air and any music drop under it.

| Cue | Plays when | Tells the player | How |
| --- | --- | --- | --- |
| `story.night.begins.1` to `.5` | As a night's job opens: Night 1, Night 2 and Night 5 today | Which night it is: the bell tolls once for each night, one to five | **Built.** The gate bell's own partials, 0.9 s apart. Five tolls on the last night take four seconds, and that weight is the point. Three and four tolls are in the bank for the dusk of Day 3 and Day 4, which no state marks yet |
| `story.day.begins` | As the job of Day 3 or Day 4 opens | A day, not a night: work, not watch | **Built.** Two bright strokes of the forge's iron, a fifth apart |
| `story.night.held` | The night's result, when the job was finished | The fire held | **Built.** Three bell notes rising |
| `story.night.lost` | The night's result, when the job was lost. A townsperson run down keeps its own sound and this one stays out | It did not | **Built.** One low bell, damped short |
| `story.midnight` | Midnight on Night 5 | The last night is half gone | **Built.** One low bell |
| `story.seen` | Night 1, "The Ash Men saw you" | The feud has just changed, and it will cost you later | The horn, far away, answering itself once. Today the general warning tick plays |
| `story.ending.friends` | Ending 1, the hearth holds with friends on the fence | The best ending | **Built.** The three rising notes, answered by a second bell a fifth above, five notes in all |
| `story.ending.alone` | Ending 2, the hearth holds, alone | Won, and nobody answers | **Built.** The three rising notes from one bell, and silence where the answer was |
| `story.ending.shared` | Ending 3, Old Smoke sits at a shared fire | The two sides are one sound | **Built.** The bell and the horn together for the first time, on notes that agree |
| `story.ending.cold-town` | Ending 4, the hearth is put out | The fire is gone from here | **Built.** `story.hearth.out` (kept), then one low bell |
| `story.ending.cold-night` | Ending 5, one cold night and the hearth lit again at dawn | Lost tonight, not for good | **Built.** One low bell, a long pause, then the three rising notes, soft |

**Beds.**

| Cue | Plays | Tells the player | Mark |
| --- | --- | --- | --- |
| `story.fire.hearth` | Within 25 m of a lit fire, louder as the player nears; the nearest two are heard | Where the fire is, and that it is still lit: it stops when the fire is put out | **Built** for the hearth in a town raid and the braziers of the Night 1 road, where the step itself says the fire is lit. The hearth in the talk scenes, the kiln and the forge wait for each night's card: a fire that sounded after it was out would undo what the sound is for |
| `story.air.tin-town` | In Tin Town, day and night | A sheltered yard, not the open land | **New**, recorded wind (section 4), lower and darker by night |
| `ambience.scablands` | On the open land | Open, empty ground | **Keep.** By night its hiss is cut above 900 Hz, so night is heard as well as seen |
| `story.danger` | From the first rider or raider of a fight until the last one is down or gone | The fight is still on. When it stops, it is over | **New.** Two low notes a little apart in pitch, so that they beat slowly, 18 dB under an alarm. It fades over two seconds |
| `story.furnace.roll` | While the furnace is moving, on any job | Old Smoke's furnace is near, and how near | **Built** as a low code-made roll. The recorded fire in it is `SOUND-STORY-FURNACE` |
| `music.sequence` | Race menus and races | | **Built:** it stops for a story job and its result |

### 3.4 Heard on every night

| Cue | Plays when | Tells the player | Seat | Repeat | Today (peak, LUFS) | Mark |
| --- | --- | --- | --- | --- | --- | --- |
| `story.talk.line` | Each line of talk on a plate, at the speaker | Somebody spoke | Talk | The reader's pace | -31.2, -51.0 | **Keep** |
| `story.thought` | A line the player thinks | The player's own thought: softer and lower than speech | Talk | The reader's pace | -35.6, -51.9 | **Keep** |
| `story.talk.choose` | The player picks an answer | The answer is given | Own | The player's presses | -19.5, -37.1 | **Keep** the sound. For a night's one main decision the bell of the ledger follows it (below) |
| `story.ledger.open` | The ledger opens | A page turning | Own | 0.3 s | -31.4, -47.9 | **Change.** The written stroke is not played today **Built** 12 December. |
| `story.ledger.choose` | A choice is made in the ledger | Chosen | Own | 0.2 s | -39.7, -58.3 | **Change.** Not heard today at -58 **Built** 12 December. |
| `story.journal.note` | "Remembered": the night's result is kept | The game has written down what you did, and will read it back | Reward | Once a scene | -31.7, -44.1 | **Change.** The level, and the stroke **Built** 12 December. |
| `luck.kind` | Luck falls the player's way | Good luck: two notes up | Reward | Once a roll | -29.8, -41.1 | **Change** (the level only) **Built** 12 December. |
| `luck.unkind` | Luck falls against the player | Bad luck: two notes down | Alarm less 6 dB | Once a roll | -30.6, -41.3 | **Change** (the level only) **Built** 12 December. |
| `town.gate.bell` | Somebody comes to the gate (Night 2, Night 5) | A scene is beginning: go to the gate | Turn | Once a scene | -15.3, -24.5 | **Keep.** It no longer starts a raid (below) |
| `story.raid.bell` | A raid begins (Day 4's night, Night 5) | They are coming over the wall, now | Alarm | Once a raid | uses the gate bell | **New.** The same bell struck fast, three times **Built** 12 December. |
| `night.whistle` | The watch, a tower or a friend sees people coming on foot; the lamp fight starts | A warning from your own side | Alarm less 6 dB | 2 s | -21.1, -29.2 | **Keep** for warnings. It stops playing for "the scout is caught" (Night 2), which is a win |
| `world.ashmen.horn` | Riders are coming | The Ash Men, by road | Alarm | 6 s (the rules' own) | -17.4, -29.9 | **Keep** the horn. The story plays its own copy, `story.riders.horn`, so it needs no second switch |
| `story.ember.lost` | A lump goes grey; the tally of lost lumps on arrival | One ember fewer, for good | Alarm | 0.5 s | `night.one.grey`: -20.3, -31.4 | **Change.** Today's sound, kept for the loss alone, with its falling hiss played as written **Built** 12 December. |
| `story.ember.cooling` | The pot is cooling too fast, every 2 s while it is | Slow down or feed it | Alarm less 6 dB | 2 s | uses `night.one.grey` | **New.** A short dull tick. Today the loss itself plays as the warning and cuts itself off **Built** 12 December. |
| `world.ember.spark` | A jolt throws a spark from the pot | The pot is being shaken | Alarm less 6 dB | 0.3 s | -15.1, -31.9 | **Keep** for the jolt alone **Built** 12 December. |
| `story.ember.taken` | A scavenger or a raider takes an ember | It was taken | Alarm | 0.5 s | uses the spark | **New.** The loss, with a snatch before it **Built** 12 December. |
| `world.ember.scoop` | An ember is lifted into or out of a pot: relit at a brazier, given, lent, returned, banked | An ember changed hands | Reward | 0.5 s | -26.2, -37.9 | **Change.** The rising scrape is not played today **Built** 12 December. |
| `story.ember.baked` | The kiln bakes an ember (Day 3) | One more night of fire | Reward | 0.5 s | uses the spark | **New.** The scoop and a rising note **Built** 12 December. |
| `world.brand.catch` | A lamp or a brand takes light | Lit | Reward | 0.3 s | -29.9, -42.1 | **Change.** Lamps lit in a raid play this, not the spark **Built** 12 December. |
| `world.brand.out` | A lamp or a fire is put out | Out | Alarm less 6 dB | 0.5 s | -22.4, -34.1 | **Keep** **Built** 12 December. |
| `night.lamp.gutter` | A raider starts to smother a lamp or the hearth | Get to that lamp | Alarm | 1 s for each lamp | -24.6, -39.7 | **Change** (the level, and the falling hiss) **Built** 12 December. |
| `night.lamp.sack` | A sack goes over a lamp, or falls from the bridge | The sack landed | World | 0.3 s | -21.6, -38.0 | **Keep** for sacks. It stops playing for the toll paid over the wall |
| `world.brand.swing` | The player swings the brand | The swing | Own | 0.6 s (the rules' own) | -24.6, -41.5 | **Change** (the swish is not played as written) |
| `night.lamp.strike` | The brand lands | It landed | Own | 0.6 s | -26.5, -43.9 | **Keep** |
| `fight.boof` | A blow lands hard enough to stop the picture for an instant | A real hit | Reward | 0.2 s | -13.7, -28.3 | **Keep.** "Ramming something should feel big." |
| `night.ash-man.down` | An Ash Man is knocked flat | One down | Reward | 0.2 s | -25.4, -41.1 | **Change** (the level) **Built** 12 December. |
| `night.ash-man.poof` | An Ash Man goes up in ash | One gone for the night | Reward | 0.2 s | -18.9, -31.0 | **Keep** |
| `arena.tell` | An enemy winds up to strike | A blow is coming: move | Alarm less 6 dB | 1.1 s (the rules' own) | a released cue | **Keep** |
| `world.ash.throw` | Ash is thrown at the car or the pot | That was aimed at the fire | Alarm less 6 dB | 3 s (the rules' own) | -23.0, -36.4 | **Change** (the falling hiss) **Built** 12 December. |
| `rider.breaks-off` | A rider gives up the chase | One fewer: an engine falling away | Reward | 1 s | -25.2, -35.7 | **Keep.** A real thing sounds like itself: an engine leaving falls in pitch, and that is good news here |
| `rider.crew-bail` | A rider's crew jumps | Their car is finished | World | 0.5 s | -29.8, -44.0 | **Keep** |
| `rider.won` | The rider fight is won | The road is yours | Turn | Once | -27.2, -36.9 | **Keep** the two rising notes |
| `rider.surrounded` | The riders have the player boxed in | The fight is lost | Turn | Once | -24.8, -33.8 | **Keep** the falling notes |
| `story.gate.latch` | The player is set back on the road (R), walks home from the bridge, or arrives with a lump lost | The gate closed behind you | World | 1 s | mute | **New.** The story's uses of `gate.latch` are mute today **Built** 12 December. |
| `world.harm.warning.radio` | A townsperson is in the car's way | Stop: that is one of yours | Alarm | 2 s | -21.3, -40.9 | **Keep** |
| `world.harm.mission-failed` | A townsperson is run down | The job is lost | Turn | Once | -21.0, -31.1 | **Keep** |

### 3.5 Night 1: Carry it in

| Cue | Plays when | Tells the player | Seat | Today | Mark |
| --- | --- | --- | --- | --- | --- |
| `story.night.begins` | The yard's back gate, late afternoon | Night 1: one toll | Turn | none | **New** |
| `story.ember.lost`, `story.ember.cooling`, `world.ember.spark`, `world.ember.scoop` | The pot run | Section 3.4 | | | **Built** 12 December. |
| `world.ground.river-soft` | The car bogs in the Wash | The ground has you: the pot is cooling while you sit | World | recorded mud | **Keep** |
| `story.scavengers.near` | Scavengers appear on the Boneyard road | Somebody wants the pot | Alarm less 6 dB | A borrowed Bowl scrape at volume 4.2 | **Change.** A cue of the story's own from the same recording, measured |
| `story.ember.taken` | A scavenger takes a lump | Section 3.4 | Alarm | the spark | **New** **Built** 12 December. |
| `story.riders.horn` | The second and later warnings at the bridge; before each rider's ram or shot (2 s) | They are on the bridge. Cinder says the first warning in words | Alarm | -17.4, -26.0 | **Keep** **Built** 12 December. |
| `world.bridge.ash` | Ash falls from the bridge | The ash is down: drive round it | World | -29.8, -41.5 | **Change** (the level) **Built** 12 December. |
| `world.ash.throw`, `rider.*`, `night.ash-man.down` | The fight with the riders | Section 3.4 | | | **Built** 12 December. |
| `story.seen` | "The Ash Men saw you" | Section 3.3 | Turn | the warning tick | **New** **Built** 12 December. |
| `night.one.lamp` | The fire reaches Tin Town; the gate lamp is lit | The fire is in | Reward | -39.3, -46.2 | **Change.** The win of the night at -46. Reward seat, and `story.night.held` follows it **Built** 12 December. |
| `night.whistle`, `world.brand.swing`, `night.lamp.strike`, `night.lamp.gutter`, `night.lamp.sack`, `night.ash-man.poof`, `fight.boof` | After dark: the fight at the gate lamp | Section 3.4 | | | |
| `story.night.held` or `story.night.lost` | The night closes | Section 3.3 | Turn | none | **New** |

Nothing plays today when the throwers come out of the dark at the gate lamp: the whistle of section 3.4 is theirs.

### 3.6 Night 2: Strangers at the gate

| Cue | Plays when | Tells the player | Seat | Today | Mark |
| --- | --- | --- | --- | --- | --- |
| `story.night.begins` | The hearth, at dusk | Night 2: two tolls | Turn | none | **New** |
| `town.gate.bell` | Auntie Solder's line at the gate | Strangers | Turn | -15.3, -24.5 | **Keep** |
| `story.walkers.arrive` | The Walkers come up to the gate | Many feet, slow, no engines: these are not riders | World | none | **New**, recorded steps (section 4) |
| `story.ledger.bell` | The night's one main decision is made | It is written, and it will come back | Turn | none | **New.** One soft low bell after `story.talk.choose`. It plays for the one main decision of each night and day, five times in the act **Built** 12 December. |
| `night.whistle` | The watch sees the scout (if a watch was traded for) | Your side has seen somebody | Alarm less 6 dB | -21.1, -29.2 | **Keep** |
| `story.scout.caught` | The scout is caught | He will not carry word of your lamps | Reward | the whistle | **New.** Two rising notes **Built** 12 December. |
| `luck.kind`, `luck.unkind` | Dace steals or does not; how Clinker's offer falls | Section 3.4 | | -41 | **Change** **Built** 12 December. |
| `world.brand.catch` | The pump lamp is lit | Lit | Reward | none | **Change.** Silent today **Built** 12 December. |
| `world.ember.scoop` | The ember given or traded | Section 3.4 | Reward | | **Change** **Built** 12 December. |
| `night.camp.taken` | The crews take the Walkers' camp | A loss that was yours to stop | Turn | -27.0, -35.2 | **Keep** the falling notes |
| `rider.*`, `world.ash.throw`, `night.ash-man.down`, `night.lamp.*` | The fight in the Wash, and the scout on foot | Section 3.4 | | | |
| `story.night.held` or `story.night.lost` | The night closes | Section 3.3 | Turn | none | **New** |

### 3.7 Day 3: Bess goes for gas

| Cue | Plays when | Tells the player | Seat | Today | Mark |
| --- | --- | --- | --- | --- | --- |
| `story.day.begins` | The forge yard, first light | A day's work | Turn | none | **New** |
| `story.ledger.bell` | The road is chosen | Section 3.6 | Turn | none | **New** **Built** 12 December. |
| `story.riders.horn` | The raid on the tanker starts; a second rider; a rider turns on the car | Riders | Alarm | -17.4, -29.9 | **Keep** **Built** 12 December. |
| `world.bess.leak` | The tank is holed, or weeps on rough ground | Gas is running out on the road, and gas is embers | Alarm | -16.6, -29.4 | **Keep** the sound. Alarm seat; shortest gap 1 s **Built** 12 December. |
| `world.bess.plug` | A hole is plugged | Stopped | Reward | -27.1, -44.0 | **Change.** Not heard today at -44. It ends rising **Built** 12 December. |
| `world.gas.flash` | Leaked gas flashes | Fire on the road: keep clear | Alarm less 6 dB | -24.8, -39.7 | **Change** (the level) **Built** 12 December. |
| `night.lamp.sack` | A sack is dropped from the bridge | Section 3.4 | World | | **Keep** |
| `story.ember.baked` | The kiln bakes an ember from the gas | Section 3.4 | Reward | the spark | **New** **Built** 12 December. |
| `world.furnace.horn` | The gas reaches the kiln | The tanker's own horn: she is home | Turn | -17.4, -27.6 | **Keep.** It is the tanker's horn in the story and is named so: `story.bess.horn`, a tone lower than the riders' **Built** 12 December. |
| `world.forge.catch` | The forge takes light | The forge is lit | Reward | -29.7, -38.9 | **Change** (the swell is not played as written) **Built** 12 December. |
| The borer's sounds | Under the mesa | The machine's work | Own | Sent to the master directly, past the mixer | **Change.** They go through the vehicle's path like every other machine, so that a pause, a mute and an alarm reach them |
| `story.gate.latch` | Set back on the road with R | Section 3.4 | World | mute | **New** **Built** 12 December. |

### 3.8 Day 4: Word gets round, and the night they come over the wall

| Cue | Plays when | Tells the player | Seat | Today | Mark |
| --- | --- | --- | --- | --- | --- |
| `story.day.begins` | The gate, first light | A day's work | Turn | none | **New** |
| `story.queue` | While the askers wait at the gate | How many came: the longer the Word on the road, the more voices | Bed | none | **New**, recorded (section 4, the one download) |
| `world.ember.scoop` | An ember is given to Dot, Miss Quill or Odessa | Section 3.4 | Reward | | **Change.** The school's and Odessa's asks are silent today **Built** 12 December. |
| `story.wood.burned` and `story.wood.built` | The woodpile choice | Wood into the kiln (a rush of flame), or wood into a tower (saw and hammer) | Own | none | **New** |
| `world.bellows.load` | A girder is loaded | Loaded | Own | -27.5, -42.1 | **Change** (the level) **Built** 12 December. |
| `vehicle.crush` | A girder is dropped | Dropped | Alarm less 6 dB | a released cue | **Keep** |
| `story.tower.raised` | The tower stands | Built: it will see riders for the rest of the game | Reward | -24.2, -35.6 | **Change** (the level, and the creak as written) **Built** 12 December. |
| `story.rule.shouted` | The town's rule is set | The largest choice in the act, called out across the yard | Turn | -26.7, -39.2 | **Change.** Turn seat, the two calls as written, and `story.ledger.bell` after it **Built** 12 December. |
| `story.riders.horn`, `arena.tell` | The outing's riders and bends | Section 3.4 | | | **Keep** **Built** 12 December. |
| `story.raid.bell` | The raid begins | Section 3.4 | Alarm | the gate bell | **New** **Built** 12 December. |
| `story.raid.over-wall` | A raider drops inside the wall | One more inside, and where | Alarm less 6 dB | "ash thrown" | **New.** A body landing on dirt **Built** 12 December. |
| `night.whistle` | The tower or the watch calls a side | Section 3.4 | Alarm less 6 dB | | **Keep** |
| `world.tintown.gate` | The west gate is opened from inside | The gate is open: they have a way in | Alarm | -27.4, -38.8 | **Change.** The worst turn of the raid at -39. Alarm seat, iron on iron **Built** 12 December. |
| `story.store.robbed` | The store is robbed | Embers are gone from the store | Alarm | -27.2, -40.4 | **Change** (the level) **Built** 12 December. |
| `story.toll.paid` | The player pays the toll over the wall | Paid, in embers | Own | the sack | **New.** The scoop, falling **Built** 12 December. |
| `night.lamp.gutter`, `world.brand.out`, `world.brand.catch`, `world.brand.swing`, `night.lamp.strike`, `night.ash-man.*` | The fight for the lamps | Section 3.4 | | | **Built** 12 December. |
| `world.town.wake` | The raid is broken | The town is up and they are running | Turn | -29.7, -38.9 | **Change** (the level, and the swell as written) **Built** 12 December. |
| `story.night.held` or `story.night.lost` | The night closes | Section 3.3 | Turn | none | **New** |

The ships' outing, the boxed load and the girders coming home or being lost have no sound today. Each takes a cue
from section 3.4 when its lock is free: the scoop for an ember paid, `vehicle.crush` for a load lost,
`story.bess.horn` for a load home.

### 3.9 Night 5: The Long Cold

| Cue | Plays when | Tells the player | Seat | Today | Mark |
| --- | --- | --- | --- | --- | --- |
| `story.night.begins.5` | The hearth, at dusk | The last night: five tolls | Turn | none | **Built** |
| `town.gate.bell` | The boy at the gate | Somebody is at the gate | Turn | -15.3, -24.5 | **Keep** |
| `story.ledger.bell` | The boy is answered | Section 3.6 | Turn | none | **New** **Built** 12 December. |
| `story.lights.far` | From the tower: lights on the road | They are coming, and there are many | World | -36.4, -46.8 | **Change.** Not heard today. Far engines, low, growing **Built** 12 December. |
| `story.midnight` | Midnight | Section 3.3 | Turn | none | **Built** |
| `story.furnace.doors` | The furnace stops at the gate; "his fire" | Iron doors as big as a house | Turn | -19.8, -32.7 | **Keep** the sound, played as written |
| `story.furnace.roll` | The furnace on the road | Section 3.3 | Bed | none | **Built** |
| `story.furnace.stoke` | The furnace is stoked before it throws cinders | Cinders are coming: get clear | Alarm | the warning tick | **Built.** A bellows drawing breath, about a second |
| `story.furnace.door-open` | Its door opens (the time to hit it) | Now | Reward | mute | **Built** |
| `story.furnace.door-slam` | Its door slams | Too late | World | a borrowed landing thump | **Built** |
| `story.furnace.hit` | A hit on the open furnace | That hurt it | Reward | a borrowed hit tick at 1.8 | **Built** |
| `story.furnace.cinders` | Its cinders land | Fire on the road | Alarm less 6 dB | a borrowed flame start | **Built** |
| `story.furnace.dead` | The furnace dies | The fight is won: the biggest sound of the act | Turn | none | **Built.** The roll stops, the doors fall, and the fire in it goes out in one long hiss |
| `story.riders.horn`, `night.whistle` | The party in the tunnel, hostile or friendly; the riders for the last lump | Section 3.4 | Alarm, Alarm less 6 dB | | **Keep** **Built** 12 December. |
| The raid's cues of section 3.8 | The fight in the town | | | | |
| `world.brand.out` | His fire is put out | A choice: you were as he is | Turn | -22.4, -34.1 | **Change.** Turn seat here, and the ledger's bell **Built** 12 December. |
| `world.ember.scoop` | His fire is banked; embers given or lent | Section 3.4 | Reward | | **Change** **Built** 12 December. |
| `story.hearth.out` | The hearth is put out | The fire is gone | Turn | -21.2, -31.1 | **Keep** the sound, played as written |
| `story.ending.*` | The ending | Section 3.3 | Turn | none for four of five | **Built** |

## 4. Recorded sounds, as proposed cards

The story's fires, air, iron and bodies will not sound real made from tones. Each row below is a card on the board, in
the order they are built, since the Director's word of 10 December 2026. Nine of the ten use recordings that were
already in the laptop's sound library (`C:/Users/kyleb/dev/audio-library/freesound/`); the tenth's two were downloaded
on Kyle's yes. Each is recorded in `tools/audio/catalog.json` with its author, its licence and its checksum. Every one
is CC0 1.0 (no credit owed; the game credits them anyway).

| Card | For | Source in the library | Author, licence |
| --- | --- | --- | --- |
| `SOUND-STORY-FIRE` | `story.fire.hearth`: the hearth, kiln, forge and braziers | Freesound 868895, "Fireplace_Outside_Fire_3" | SMKoski02, CC0 |
| `SOUND-STORY-BELL` | The town's bell as struck iron, under `town.gate.bell`, `story.raid.bell` and the section 3.3 phrases | Freesound 270588 "anvil hit 2"; 350616 "bell single" (already shipped as the shrine bell) | michorvath, RP1312, both CC0 |
| `SOUND-STORY-HORN` | A real horn's body under the code-made `story.riders.horn` and `story.bess.horn` | Freesound 131930, "industrial air horn" | mcpable, CC0 |
| `SOUND-STORY-IRON` | `story.gate.latch`, `world.tintown.gate`, the furnace's doors | Freesound 682775 "metal gate closing", 406557 and 399247 metal gate hits, 453961 lock, slide and chain | thomasanthony321, Anthousai, kyles, all CC0 |
| `SOUND-STORY-EMBER` | `story.ember.lost`, `night.lamp.gutter`, `story.hearth.out` (steam on coals); `world.brand.catch` (a flare taking) | Freesound 479296 steam hiss, 348767 "road flare ignite burns" | craigsmith, frankelmedico, both CC0 |
| `SOUND-STORY-AIR` | `story.air.tin-town`, and a night layer for the open land | Freesound 725630, "larrun mountains medwind" | nicotep, CC0 |
| `SOUND-STORY-BODIES` | `night.ash-man.down`, `story.raid.over-wall` | Freesound 504626, "body fall v hvy dirt" | leonelmail, CC0 |
| `SOUND-STORY-SCRAP` | `story.scavengers.near`, `story.wood.built` | Freesound 337830 "long metal scrape", 741351 "Metal Clank (Medium)" | newagesoup, Mish7913, both CC0 |
| `SOUND-STORY-PEOPLE` | `story.queue` (a small crowd waiting and talking low) and `story.walkers.arrive` (many feet on dirt) | Freesound 486186, "R08-02-Outdoor Crowd" (the crowd), and 455773, "footsteps medium crowd ext gravel park good detail" (the feet). **The only downloads,** made on 10 December 2026 on Kyle's word through the Director ("Yes, download it", then "Yes, both") | craigsmith, kyles, both CC0 (each read on its own page first) |
| `SOUND-STORY-FURNACE` | `story.furnace.roll`, `.cinders`, `.dead` | Freesound 381856 "Fireblast full", 260555 "Basic Fire Whoosh 2", 479296 steam hiss | cribbler, LookIMadeAThing, craigsmith, all CC0 |

The arcade needs no recorded sound: its sounds are made in code on purpose.

## 5. The order of building, and the lock each part needs

Each part is built only when the Director says its lock is free, measured as section 1 says, and handed to the
Integrator with a change note.

| Part | Files | Lock |
| --- | --- | --- |
| 1. The kit: seats, gaps, parts together, lasting noise, soft starts, pitch and level steps, lasting sounds, music | `arcade/kit/beeps.js`, the kit's page | None on the board. **Built** 10 December 2026 on the Director's word |
| 2. Raider Run's sounds and tunes | `arcade/games/raider-run/sounds.js`, and its page for the music, the armour warning and the garage | `arcade-raider-run` |
| 3. Junk Giant's sounds and tunes | `arcade/games/junk-giant/sounds.js`, and its page for the music, the rotor, the count and day 1 | `arcade-junk-giant` |
| 4. The story's mixer rules: giving way, gaps, noise as written, a cue with no place, the race music off | `src/sound-mixer.js`, `src/audio.js`, `src/story-sound.js`, the `DUCKING` table | `sound-bank`, and the Director's word on `src/audio.js`. **Built** 10 December 2026, except noise as written and a cue with no place |
| 5. The story's code-made cues, a night at a time: levels by seat, the new cues of sections 3.3 to 3.9. **Built** 10 December 2026: the cues of section 3.3 and the furnace's, which need no scene file | `src/sound-bank.js`, and the line in each night's rule that names a cue | `sound-bank` with `story-day-4` or `story-night-5` for those two; Nights 1 and 2 and Day 3 have no lock held today |
| 6. The main game's sound drops 12 dB while a go is up | `src/arcade/cabinet-screen.js`, `src/audio.js` | Approved by the Director, 10 December 2026; built with the cabinet's two cues, beside part 2 |
| 7. The recorded sounds of section 4 | `tools/audio/` recipes, `public/assets/audio/story/` | `sound-bank`, a card each |

**The Director's rulings, 10 December 2026.** Raider Run's `sounds.js` follows the day's Raider Run batch, and keeps
to `sounds.js` and the lines that play its cues: the arcade's drawing files are being redrawn by another line. Junk
Giant follows the arcade line's wall of faces and roof. The story's mixer (parts 4 and 5) follows the arcade: the game
shares those files, so every change sits behind the switches the game already has, and the comparison with the
switches off in `docs/AUDIO_ITERATION.md` must still pass. The story's music from the bell, the horn and the fire
(section 3.3) is approved as the starting point, and Kyle may redirect it.

The numbers on this page come from `node tools/audio/cue-report.mjs` (its first lines say how to run it).
