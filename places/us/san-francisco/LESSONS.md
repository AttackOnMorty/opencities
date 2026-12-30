# What we learned building San Francisco

- **Some landmarks are models inside `scene.json` with no file in `models/`.** They came with Slop San Francisco: `painted-ladies`, `oracle-park` and a dozen more. A new model with the same id takes the old one's place without a word. The old Painted Ladies held their neighbors too, so `painted-ladies.mjs` keeps those as `alamo-square-neighbors`. They also stood about 5 m northwest of OpenStreetMap's outlines. Look at `scene.models` before you choose an id.
- **A tall tree can be a roof.** The scan has no class for roofs here, so some roofs came back as trees. One stood 26 m tall inside the apartment block south of the Painted Ladies. Compare `trees.bin` with the outlines of buildings.
