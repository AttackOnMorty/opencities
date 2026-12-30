# What we learned building San Francisco

- **Some landmarks are models inside `scene.json` with no file in `models/`.** They came with Slop San Francisco: `painted-ladies`, `oracle-park` and a dozen more. A new model with the same id takes the old one's place without a word. The old Painted Ladies held their neighbors too, so `painted-ladies.mjs` keeps those as `alamo-square-neighbors`. They also stood about 5 m northwest of OpenStreetMap's outlines. Look at `scene.models` before you choose an id.
- **A tall tree can be a roof.** The scan has no class for roofs here, so some roofs came back as trees. One stood 26 m tall inside the apartment block south of the Painted Ladies. Compare `trees.bin` with the outlines of buildings.
- **People stand on the light version of a landmark, also up close.** Simplifying turned front stairs into walls and holes. Give `landmark` a simpler drawing as `plain`, with every flight as one smooth slope that runs on for 1.2 m under the sidewalk (`ramp` and `simplest` in `victorian-kit.mjs`).
- **A landmark can stand where the map had plain blocks without an id.** They then show through its walls. `clear` in `san-francisco.mjs` takes them away, with the trees that were really the roof.
- **Leave the sky out of the scan.** Above Sutro Tower the scan has stray points up to 26 m over the masts. Count points close to a mast, not the highest one.
- **Write grids as posts and strips for the light version.** The Transamerica Pyramid's light shape went from 542 to 104 KB when each post ran up the slope in one piece.
