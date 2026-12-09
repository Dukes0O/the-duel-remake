# NIGHT-5-COLD-ENDING, round 3: Claude's review, 9 December 2026

Sheet: [round-3.jpg](round-3.jpg), about 275 KB. Tiles 1 and 3 are the arrival for one ember and for two. Tiles 2 and 4 are "The cold town" card for one ember and for two. All four were taken through the game's own steps with a memory-only save (the same scratch driver as the earlier rounds, because this container draws about 1.4 frames a second).

**Verdict: both asks are done. Accepted.**

- **The card now stands at the dead hearth in Tin Town** (tiles 2 and 4). A short last step, `cold-card`, follows the arrival: the camera cuts to the hearth, with Auntie Solder beside it and the pot as the count leaves it (one lump and a low flame for one ember, two lumps and a taller flame for two). If the pot was handed down at the surround, the card's pot shows the one ember that was kept back, because the step is rebuilt with the new count.
- **The arrival was on open ground because the yard was never drawn there** (tiles 1 and 3). The Scrapdome yard (its wall, container towers and mast) is drawn only for a job that says `yard: true`, and only Night 1 does. Night 5's road to the yard was never given it, so the car arrived at the right place, inside the ring, and saw bare ground. A step can now ask for it (`showYard`, read by `src/world/scablands-scene.js`), and every step of the cold road asks for it when the road ends at the yard. The yard is drawn only; its walls are not made solid for this road, which stays as it was. The other three havens (the Walkers' camp, Dot's oven and the ships) are unchanged: I did not check whether their arrivals show their places, and they do not carry the flag.
- **A fault found on the way and fixed:** Tin Town's hearth and shacks are drawn only while the car is near them, so a card cut to the hearth with the car left at the yard showed Auntie and the pot on bare ground. The card step brings the car back to Tin Town, parked behind the camera, the same trick as the arrival.
- **The card panel.** Since the last integration merge the result panel is a large box over the middle of the screen. The card's picture is framed low and wide so that the hearth, Auntie and the pot stand below it. Auntie's head touches the bottom of the "Continue" button; nothing else is covered.

**Faults that show, left for later.**
- Auntie's head sits against the "Continue" button.
- On the arrival, the dusk-to-night sky depends on how many frames were drawn before the photograph, as before.
- The yard's walls are drawn but not solid on this road.
