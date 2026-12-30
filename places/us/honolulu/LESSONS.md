# Lessons from Honolulu

## The university, the civic center, Ala Moana and Ossipoff's buildings

- Five scripts draw them, all with `node --experimental-strip-types site/scripts/art/NAME.mjs places/us/honolulu`: `manoa-quad`, `manoa-campus`, `honolulu-civic`, `honolulu-ossipoff` and `honolulu-sections`. Run them again after `npm run new`, `npm run measure` or a change of the ground. **After a conflict in `scene.json` or `facts.json`,** take main's files and run them again.
- **The map's ground is wrong under Ala Moana Center.** It takes the parking deck for the street, so the ground is 8 m up on the Ewa side and 1 m on the other. `honolulu-sections.mjs` works in meters above the sea and takes the map's ground off, so roofs line up from one piece to the next.
- **The arena and Ala Moana Center have simple sections,** because the arena and parts of the mall are from after 1990. The other buildings are older. Sculptures and murals are left out.
- The map gives the State Capitol 31 m and Honolulu Hale 23 m. The 2020 laser scan shows the crown and the tower higher.
- ʻIolani Palace already has a detailed shape in `buildings/w67136074.json`. The Capitol's two pools are on the map, so its model has none.
- Colors are estimated from openly licensed photos. Sides that no photo shows are plain. The files in `models/` say which.
- **A terrace or porch under a roof needs `floors`, or feet sink into it.** Where a roof hangs over a floor, people stand on the map's own ground. Give the building `floors` in its script, and `honolulu-kit.mjs` lays strips into `scene.json`. `ways` lets people in under the roof. A way can only be left at its ends, so Jefferson Hall has one across each corner. Keep a floor at least 10 cm over the ground, or the ground shows through.
