# APP-SPLIT-BOWL

**Codex decided**

`App._prepareBowlRace(car)` will own the launch bookkeeping. The existing starts do similar work in different orders and have no single helper for it.
The host will route cue playback through `App._showNightCue` so existing callers can observe every cue, including settlement and handoff cues.
