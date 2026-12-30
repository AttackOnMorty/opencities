# San Francisco out to Ocean Beach

San Francisco's own map ends about 1.5 km before the Pacific, and it has almost no room left for more buildings. This second map holds the rest of the city: Ocean Beach, the west half of Golden Gate Park, the Outer Richmond, the Outer Sunset and Lands End. It joins San Francisco's map and Daly City's.

`"part": "us/san-francisco"` in `place.json` makes it belong to the city. The address and the name on the screen stay San Francisco's, its buildings have pages, and a search or a link such as `/san-francisco?building=ID` leads to them. It isn't in the list of places.

Add a building or a landmark here the way you would in `places/`, in `buildings/` and `models/`.

## Build it again

```sh
node examples/ocean-beach/build.mjs .cache/SanFrancisco.osm.pbf
```

- The map file must reach from 37.72, -122.57 to 37.82, -122.44. "For a big city, download the map first" in [AGENTS.md](../../AGENTS.md) says where to get one.
- `data/` holds the photo's treetops and the city's street trees. `node examples/ocean-beach/fetch.mjs examples/ocean-beach/data` downloads them again, with the aerial photos, which belong beside `place.json`.
- Afterwards run `npm run neighbors -- us/san-francisco`, and walk across both borders.
