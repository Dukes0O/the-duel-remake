# OPEN-WRITE-5

## How does The Salt Mile tell whether Parrot owes the player?

OPEN-MISSION-RACE reports `lost` as soon as Lug crosses. It cannot yet distinguish losing by the agreed length from falling behind or going off the line. The story's stake and Dot's response depend on the difference.

- The race can continue timing the player's finish after Lug crosses and report a separate close-loss result when the player took Parrot's deal.
- The story can treat any loss after accepting the deal as deliberate, which would pay for missing the agreed finish.

I picked the first. The data writes a conditional `threw-it` outcome alongside the four planned race outcomes. The race or the Salt Mile integration card needs to emit it only for an accepted deal and a finish one car length behind Lug, with a small tolerance to be set in the hand drive. Ordinary losses stay `lost`.
