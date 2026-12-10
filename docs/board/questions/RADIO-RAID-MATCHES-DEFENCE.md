# RADIO-RAID-MATCHES-DEFENCE: questions, with Claude's picks

Claude (the radio's fight lane), 9 December 2026. Each pick is already in the build, and the build goes on with it. The
director can change any of them.

1. **What counts as defence.** The card names each keeper at post, each tower and firing step manned, and the braced
   fence and gate. Pick: one table, `HOME_RAID_DEFENCE` in `src/world/open/content/home-ground.js`, gives points. A
   tower or step is manned when a keeper holds it, so Finch, Rook and Wren are the towers' points and Slack is the
   gate's; the table gives no second point for the tower itself. Hetty's mast is a call and holds nothing, so she is
   worth none. A braced fence is worth its share of braced panels, and each braced tower one point. The braced gate and
   the firing steps do not exist yet. RADIO-HOME-TIMBER builds them and adds their rows to this table in the same
   change.
2. **How the points become riders.** Pick: tiers, each opening at a number of points. A tier adds riders to wave 1
   (`first`) and to every later wave (`later`), and the highest tier adds a ram truck to each later wave. The raid keeps
   its kinds, its wave count and its timing.
3. **When the table is read.** Pick: once, when the raid starts, from the ground as it stands then. A keeper whose post
   stands empty (no tank, no gate, no second tower) is worth nothing. The result is kept on the raid (`raid.defence`)
   for the later waves and is never saved.
4. **When it does not apply.** Pick: never to the lesson raid, never with the radio's switch off, and never at
   Watching. Those raids are the raid as built, field for field. A real raid at Raiding, Hunting or War party reads the
   table on every difficulty.
5. **Hetty's line.** Pick: her call at dusk adds "They've seen our towers. They're bringing more." only when the table
   has added riders to this raid, so a bare ground hears the call as before.
6. **The heart's bar.** Pick: unchanged. A bigger party is more riders against the same heart, which is the card's "the
   raid stays the same raid".
