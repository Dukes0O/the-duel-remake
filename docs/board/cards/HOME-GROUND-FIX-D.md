# HOME-GROUND-FIX-D

The short board entry controls current state, ownership, dependencies and locks.

Codex's card (Sol), from Claude's drive 6 (`docs/board/looks/home-ground/drive-6.md`, items 11 to 17). Behind
`home-ground` (rule 23). Fix by cause:

1. **Number keys answer talk in the open land,** as they do in Night 1, and the walker is never held by a talk that is
   waiting (the answers show and he can still turn and walk away).
2. **The north deed slot stands clear of the order board's F area** (no two F targets overlap on his ground: add a check
   for it); orders never ask for scrap and pay in scrap.
3. **Hints:** each deed slot names its neighbour and what earns the word ("Marigold: a crate of six greens or power
   food."); every G entry names its building.
4. **Words:** Mrs Vane's card in a box labelled with her name ("Mrs Vane", or "A card, signed V."), never "YOU"; no
   "X says" inside X's own box; "Deck Town has salt for the chlorine. Ask Mr Penny for pipe."; Auntie speaks of clean
   water from his tap only after he has it; Pim's line reworded in his voice.
5. **Prompts follow the story:** the board's prompt names what F opens now; Pim never offers to send someone who has gone.
6. **The Rail Halt:** named on the map; drawn as more than a pole (a platform, a signal post, Pim's hut); Pim's talk
   camera kept above the embankment; and logging a night himself offers "Wait for dark" (the sitting's clock runs
   forward, as sleeping in the hut would) instead of 16 real minutes.
7. **The kiosk:** check HOME-VANE-LOOK's merged look appears at Performance and High; the attendant is seen at the
   counter and the queue forms at its times. If the plain box drew because a look file did not load, fix that cause.

Checks: `tools/test-home-ground.mjs` for each fix, the rule 23 guards, the story talk suites, and the build. Claude
drives Home Ground again afterwards.

## Claude answers
