# Lessons from Honolulu

## Kaalawai Place

- `node --experimental-strip-types site/scripts/art/kaalawai.mjs places/us/honolulu` draws the lane, its 27 houses and gardens, and plants their trees. Run it again after `npm run new`, `npm run measure` or a change of the ground. It is safe to repeat.
- **After a conflict in `scene.json`, `facts.json` or `trees.bin`,** take main's files and run it again.
- **The 2020 laser scan is far sharper than the map uses.** It has about 25 points to a square meter here, and `npm run measure` keeps one. A roof made of a few hipped rectangles, fitted to all the points, is mostly within 3 cm of the scan.
- **The scan doesn't label plants in this city,** so `npm run measure` found only 3 trees around this lane. A pulse that comes back more than once marks leaves. That finds hedges and treetops without an infrared photo, and could plant the other neighborhoods too.
- How strongly the ground reflects the laser tells asphalt, concrete and grass apart. Pools show as holes, because water returns nothing.
- OpenStreetMap calls the lane a service road, so the builder leaves it out. It is part of the model, because the viewer would give a road from `scene.json` raised sidewalks, and this lane has grass beside it.
- **Feet and walls.** The paving lies 14 cm over the map's ground, so `floors` in `scene.json` holds people up. The strips overlap, and each lies as low as the ground beside it, because the highest one counts on a slope. `open` on a model lets people through everything, so this one has `houses` instead, with an outline for every garden wall and hedge too.
- **Making a model lighter flattens thin things,** and people bump into the light version. The garden walls are added after that step.
- Pools and solar panels made of `glass` light up like windows after dark. Use `paint` and `metal`.
- `island-houses.mjs` draws a house from a list of roof parts, for other neighborhoods with low houses and deep eaves.
- Colors, doors, windows and the kinds of plants are typical ones. No openly licensed photo of the lane was found.

## Tradewinds School

- `node --experimental-strip-types site/scripts/art/tradewinds.mjs places/us/honolulu` makes the ground around the school finer, draws the school as one model, clears the first map's trees from its yard, puts its banyan there and names the school. Run it again after `npm run new`, `npm run measure` or a change of the ground. It is safe to repeat, and it keeps the fine ground of other drawings.
- **After a conflict in `scene.json`, `facts.json` or `trees.bin`,** take main's files and run it again.
- **A wall beside a road cut needs finer ground.** The map's 20 m grid drew the freeway's bank as a slope across the campus, 6 m too high at the wall. With `hills.fine` the ground follows the scan every 2.5 m. The drop itself lies behind the drawn wall, under a slab, so its steps don't show.
- **Draw a raised floor as part of the model, over level ground.** The lanai, its ramp and the slab at the door stand 0.4 to 0.7 m over the parking lot in the scan. Laid on the ground they came out as a wavy slope. Pulses that slip in under the eaves show such a floor and its rail.
- **Average the ground under thin paving.** The scan's noise of a few centimeters came through asphalt that lies 5 cm over it.
- **OpenStreetMap's outlines lie 3.5 m west of the scan here.** The model is measured in the scan and moved to the outlines, so it fits its neighbors and the streets.
- OpenStreetMap calls the hall next door The Cole Academy, a school that has left. The script takes that name out.
- `slate` draws the seams of a metal roof. For shingles, use `dull` with thin lines.
- The tree over the yard is a banyan, as a person who knows the school told us. The captions on the school's site call it a monkeypod.
- **One famous tree can be a model of its own.** The banyan comes from the [Tree Maker](https://github.com/andyszy/treemaker): `ficus-microcarpa` with `height: 14.8, width: 27, lean: [-3, 3.1], roots: 0, seed: 5`, fitted to the laser scan. To change it, save `tradewinds-banyan.glb` and a plain `tradewinds-banyan-light.glb` in a folder and add that folder to the end of the command above. Without it, the script keeps the tree that is there.
- **Split the leaves of such a tree over several materials,** each on fewer than 2,500 triangles, or phones drop their picture. From far away no picture shows at all, so the light version is a closed green crown.
- **Keep the outline of its `houses` to the trunk,** so people can walk under the crown.
