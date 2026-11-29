# HOME-GROUND-12A implementation choices

- The original north-west grid origin stays fixed. North and west strips use negative grid cells; existing things never move.
- The starter fence has eighty free panels and no later purchase rule. Options: free new panels or one scrap per new panel. Pick: six scrap buys the six extra panels needed by a strip. Reused panels remain free. A seeded salvage crate pays four scrap, less than the purchase.
- One strip is worked at a time. The original bounds remain owned until the new perimeter is closed. Stakes protect that open side as weak tin; hens keep to the owned bounds.
- Deeds may close a side through deeds[side] with holder Vane, or walked false. Missing deeds preserve earlier play; vaneCanGrow remains authoritative.
