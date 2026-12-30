# Lessons from Honolulu

## Tradewinds School

- `node --experimental-strip-types site/scripts/art/tradewinds.mjs places/us/honolulu` makes the ground around the school finer, draws the school as one model, plants its monkeypod and names it. Run it again after `npm run new`, `npm run measure` or a change of the ground. It is safe to repeat, and it keeps the fine ground of other drawings.
- **After a conflict in `scene.json`, `facts.json` or `trees.bin`,** take main's files and run it again.
- **A wall beside a road cut needs finer ground.** The map's 20 m grid drew the freeway's bank as a slope across the campus, 6 m too high at the wall. With `hills.fine` the ground follows the scan every 2.5 m. The drop itself lies behind the drawn wall, under a slab, so its steps don't show.
- **Average the ground under thin paving.** The scan's noise of a few centimeters came through asphalt that lies 5 cm over it.
- **OpenStreetMap's outlines lie 3.5 m west of the scan here.** The model is measured in the scan and moved to the outlines, so it fits its neighbors and the streets.
- OpenStreetMap calls the hall next door The Cole Academy, a school that has left. The script takes that name out.
- `slate` draws the seams of a metal roof. For shingles, use `dull` with thin lines.
