# Lessons from San Francisco

- **Walls with many windows show thin cracks up close** when a wall's pieces meet halfway along each other's sides. Cut the wall at the edges of every opening over its whole height. `san-francisco-mission-high.mjs` does this around `k.wall`.
- **Give a building with hundreds of windows its own plain drawing for far away,** with `plain` in `addLandmark`: flat panes, no depth and no carving. Simplifying the detailed one tore the windows into triangles.
- **A scan can correct a published height.** The tower of Mission High School is about 7 m taller in the 2023 scan than in the city's landmark ordinance.
- **The map left out 67,000 houses,** because it was built when a map could hold 13,000 buildings. `san-francisco-houses.mjs` adds them without rebuilding the map: 13,500 keep their own outline, most of them near Dolores Park, and the rest are joined into blocks.
- **Cloud machines can read OpenStreetMap's buildings from Overture's public files,** even when the free map service is out of reach. The script downloads only the parts that overlap the map.
- **A flat field needs finer ground.** The map's ground has a point every 32 m, so the field lay on a slope. `hills.fine` in `scene.json` makes a few squares finer and level.
- **From far away the ground hides a thin surface that lies on it.** Raise the turf in the light drawing by about 1 m.
