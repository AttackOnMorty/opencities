# What we learned building San Francisco

- **Look for the famous small houses.** The map draws about 13,500 buildings and leaves out most small houses, so the Painted Ladies were bare ground, though `walk` in `place.json` starts people in front of them. A model can stand on such a spot: give it the houses' map ids in `building` and `replaces`.
- **A tall tree can be a roof.** The scan has no class for roofs here, so where the map leaves a building out, its roof can come back as trees. One stood 26 m tall in the apartment block south of the Painted Ladies. Compare `trees.bin` with the outlines of missing buildings.
