# HAND-PLAY-KEEPS-THE-KEYBOARD

The short board entry controls current state, ownership, dependencies and locks.

A hand play needs the keyboard, and a headed browser scene takes it. Kyle found this in November: while a scene runs in
a window, the keys a hand drive sends go to the wrong place, so the drive proves nothing and the player's time is
wasted.

The laptop queue does not know this. In `tools/laptop-turn.mjs`, `decideStart` holds a turn off an approved booking only
when the booking is **alone**: "An approved booking of another that this job would run into: an alone one keeps it out."
Every other booking shares, up to `MAX_JOBS` and `MAX_BROWSER_JOBS`. So on 12 December 2026 a 60-minute film was granted
at 12:59 across a hand-play booking at 13:20, and the only thing that saved the hand play was the Director noticing and
re-booking it alone (bookings 91 and 92 became 97 and 96).

Relying on the Director to remember is not a fix. Make the tool hold the line.

- A booking or a turn that drives by hand says so, and the tool treats it as needing the keyboard.
- While such a booking is in force, or in the minutes before it starts that another job would run into, no job that
  opens a window may be granted, whatever the browser count says. The hand play keeps the keyboard.
- A hand play that is granted while a headed scene is already running is refused with words that say why, naming the
  job that holds the window.
- Say it once in `docs/HOW_WE_WORK.md` where the laptop queue is explained, so a line asking for a hand play knows to
  ask for the keyboard rather than for the browser.
- Do not do this by telling everyone to write `--alone` by hand. Alone means something else, namely a measurement that
  needs a quiet machine, and a hand play may happily share with a job that opens no window.

Checks: the laptop turn suite, with a case for a hand-play booking against a headed scene both ways round, the four
guards, the build.
