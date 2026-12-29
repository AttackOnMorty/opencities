# What Albi taught us

- **A model of a place with `franceGround` counts its heights from the map's lowest ground.** `groundFrom(scene.hills)` gives meters above that, not above the sea. Add `zeroOf(hills, place)` before comparing it with the laser scan, or the model ends up more than 100 m too tall.
- **The aerial photo shows what the laser scan blurs.** The scan gives the height of the cathedral's wall, but its 28 half-round buttresses could only be placed one by one from the photo.
- **A bridge can have two sides.** The Pont-Vieux is a pointed stone bridge that was widened in brick on one side only, so its model has two sets of arches.
- **A wall that runs into a round buttress needs a corner beside it.** The light is worked out at the corners of each piece of wall. When all of them are hidden inside buttresses, the whole piece turns black.
