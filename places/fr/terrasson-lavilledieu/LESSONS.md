# What we learned building Terrasson-Lavilledieu

- **An old town of steep roofs needs more than one roof for each outline.** `fitRoofs` left most small houses flat. `builder/gables.mjs` tries two slopes, four slopes, one slope and none against IGN's laser scan, and cuts an outline where that explains the heights much better. It takes about 40 seconds for 7,000 buildings. Nothing may be steeper than about 58 degrees, or the wall of a taller neighbor becomes a spike.
- **Trees over a roof look like a tall house.** Houses in the woods came out 20 to 35 m high. Leave out the cells that the scan calls plants, and where the rest is still rough, use the BD TOPO. Its heights stop at the gutter, and half of the measured roofs reach 1 m over that or less. The 45 that went more than 6 m over it were trees.
- **The 34 m building at the lime works is real.**
- **Name a downloaded piece of the scan after its center and its size.** A saved piece that was read with another center moved our measurements of the château by 10 m, and looked like a mistake in OpenStreetMap. Lay the outlines over the scan before you blame the map. Here they agree within 1 or 2 m nearly everywhere, and within 3 m at the church of La Villedieu.
- **The scan can't see under a bridge.** It gives the Pont Vieux's road, width and breakwaters. Its arches come from photos.
- **The Jardins de l'Imaginaire are a recent work,** and France has no full freedom of panorama for those. So nothing of their design is drawn: the terraces are the real ground, the trees are measured, and the paths come from the aerial photo. `shape` makes them clickable. Keep it that way.
- **`npm run new` takes the models off the map.** Run `node site/scripts/art/terrasson.mjs FOLDER` again, then `npm run roads`, so the street lies on the bridge.
- **The old town faces north,** so it stands in the shade in the usual light. Compare the walls with photos in full sun before you make them lighter.
- **The place names its roofs itself.** `style.json` keeps them slate and lauze gray, because the shared French styles gave the town red tiles.
