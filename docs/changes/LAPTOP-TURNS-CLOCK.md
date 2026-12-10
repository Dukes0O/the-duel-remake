# LAPTOP-TURNS-CLOCK

Status: ready to merge

Found at the start of the LAPTOP-TURNS afternoon trial (10 December 2026): the schedule tool read the laptop's clock through Node, and Node's
timezone tables were an hour behind Windows' (Node said 10:27 while the Windows clock said 11:27). Every HH:MM the Director typed, from the
Windows clock, was stored an hour late: booking 4 ("11:26") would have started at 12:26 and the closed windows covered the wrong hours.

- `tools/laptop-turn.mjs`: every HH:MM, typed or printed, is now the laptop's own clock. The offset is asked of Windows once per process
  (`LAPTOP_TURN_UTC_OFFSET_MIN` fixes it for the test). Dated times (`2026-12-11T14:30`) are on that clock too.
- New Director command `shift <minutes>`: moves every closed window and approved booking, so the entries already made with the wrong clock
  can be corrected once (`node tools/laptop-turn.mjs shift -60 --director`).
- `tools/test-laptop-turn.mjs` runs on a fixed offset and passes in three Node zones (UTC, America/Vancouver, Asia/Tokyo); it also checks
  that the same words are an hour later in a zone an hour behind, and `shift`.
- `docs/FACTORY.md` section 8 says so.
