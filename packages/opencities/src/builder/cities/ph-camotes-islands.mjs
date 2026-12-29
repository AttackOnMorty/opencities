import { WORLDCOVER, woodsFrom } from "../landcover.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

// The Camotes Islands: Pacijan and Poro, two islands joined by a causeway through mangroves. The map lacks many of the houses, and most of the forest, coconut groves and mangroves around them, which `woods` adds.
// Ground heights 60 m apart, so this wide map stays about as light as Koh Samui's.
export default {
  step: 60,
  // Coconut palms stand all over both islands, and hardly any tree on the map says what it is. The share is an estimate from openly licensed photos.
  palms: () => 0.5,
  // Most homes are one low story, and nobody has recorded a height here. The map counts the floors of only 25 buildings, mostly two. Estimated from openly licensed photos.
  usual: [4.2, 5.5, 7],
  // The shores of Lake Danao, Santiago Bay, Buho Rock and Bukilat Cave, so the woods are full at every stop of the tour.
  fuller: [[10.6874, 124.3295], [10.6662, 124.3624], [10.6700, 124.3380], [10.5897, 124.3057], [10.6285, 124.4013], [10.6597, 124.5146]],
  box: [10.46, 124.25, 10.74, 124.54], outlines: overturePieces, houses: unmapped, woods: woodsFrom, woodsSource: WORLDCOVER,
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
};
