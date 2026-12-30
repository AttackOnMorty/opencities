# Lessons from Honolulu

## Kaalawai Place

- `node --experimental-strip-types site/scripts/art/kaalawai.mjs places/us/honolulu` draws the lane, its 27 houses and gardens, and plants their trees. Run it again after `npm run new`, `npm run measure` or a change of the ground. It is safe to repeat.
- **After a conflict in `scene.json`, `facts.json` or `trees.bin`,** take main's files and run it again.
- **The 2020 laser scan is far sharper than the map uses.** It has about 25 points to a square meter here, and `npm run measure` keeps one. A roof made of a few hipped rectangles, fitted to all the points, is mostly within 3 cm of the scan.
- **The scan doesn't label plants in this city,** so `npm run measure` found only 3 trees around this lane. A pulse that comes back more than once marks leaves. That finds hedges and treetops without an infrared photo, and could plant the other neighborhoods too.
- How strongly the ground reflects the laser tells asphalt, concrete and grass apart. Pools show as holes, because water returns nothing.
- OpenStreetMap calls the lane a service road, so the builder leaves it out. It is part of the model, because the viewer would give a road from `scene.json` raised sidewalks, and this lane has grass beside it.
- `island-houses.mjs` draws a house from a list of roof parts, for other neighborhoods with low houses and deep eaves.
- Colors, doors, windows and the kinds of plants are typical ones. No openly licensed photo of the lane was found.
