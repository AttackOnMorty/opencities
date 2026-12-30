# Lessons from Santorini

- **The map is 12 km across and holds the caldera towns:** Oia, Imerovigli, Firostefani and Fira, with Skaros, the two Kameni islands and the near side of Therasia. The airport and the beaches in the south lie outside.
- **The ground needs sharp heights.** The usual ones round the cliffs off. `glo30.mjs` reads Copernicus GLO-30, about 30 m apart, and works anywhere. Even so, Skaros looks rounder than it is.
- **OpenStreetMap has few of the houses.** Overture's outlines, found by Microsoft in photos, add thousands. Many of them join a whole flight of cave houses in one outline, which stood as a wall six floors high. `terraces` in `builder/cities/gr-santorini.mjs` cuts those into steps.
- **About 4,000 houses on the rim are our estimate.** Neither map has them, but a satellite photo shows solid white on slopes where only lime-washed roofs and terraces are white. `caveHouses` puts small houses there. That somebody's house stands there is real. Where one ends and the next begins is not known.
- **Nobody recorded heights.** Houses have one or two floors, so `usual` sets lower ones than elsewhere.
- **The satellite photo needed darker rock and less color,** and its white had to stay white. `oneDay` in `builder/ground.mjs` does that with a curve.
- **Two famous churches are missing from the map.** Oia's blue domes are one point without a name in OpenStreetMap, ringed by four viewpoints called "Blue Dome". `CHURCHES` in the city's file keeps estimated houses off that spot.
- **The churches follow written descriptions,** because no open photo could be opened: [Oia's two churches](https://www.santorini-more.com/churches-of-st-anastasia-and-st-spirydon-in-oia/) and [Fira's cathedral](https://www.santorini-more.com/orthodox-metropolitan-cathedral-of-fira/). Sizes, windows and the way they face are estimates. Somebody with an open photo can improve all of them.
- **Ancient sites and castle ruins stay plain.** Greek law has rules of its own for pictures of ancient monuments that the state owns, so nobody should model Akrotiri, Ancient Thera or the castles in detail before that is clear.
- **The cable car is left out.** `engine/gondolas.ts` allows a rope to climb about 1 meter in 2, and Fira's climbs nearly 1 in 1.
- **After `npm run new`,** put `populationSource` back to Wikipedia, which gives the number, then run `node site/scripts/art/santorini-churches.mjs FOLDER` and `npm run check`.
