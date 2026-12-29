# What Málaga taught us

- **The national laser scan sees castle walls.** `spainRoofs` in `builder/spain.mjs` gives the heights of 32,750 of the 40,000 buildings drawn, and the same grid has every wall and tower of the Alcazaba and Gibralfaro. OpenStreetMap has their lines, to within about a meter. Together they make both castles without guessing a height.
- **It also takes those walls for houses.** `outsideWalls` in `builder/cities/es-malaga.mjs` leaves out what it adds inside two outlines drawn by hand.
- **A theatre cut into a slope needs finer ground.** With a height every 16 m the hill would cover the seats. `finer` reads the scan's own ground around both castles, and the slope of the seats appears by itself.
- **The name of a satellite day** has no processing version on Planetary Computer: `S2A_MSIL2A_..._R094_...`, without `N0512`. With it, the build goes on without any green.
- **Family tombs are buildings on the map,** with names of people. They are in `private`, like named homes.
- **After `npm run new`,** run `node site/scripts/art/malaga.mjs places/es/malaga` and then `npm run roads -- places/es/malaga`.
- **Ships look like houses to the scan, and the sea isn't `natural=water`.** OpenStreetMap gives only its coastline, so 16 ships and cranes stood in the harbor as buildings. `ashore` in `builder/spain.mjs` now counts the sea too.
- **Roofs of large sheds can stay in the "bare" ground.** Five sheds stood on tables 8 to 14 m high. `settle` in `es-malaga.mjs` takes them out.
- **A room on a roof can float.** OpenStreetMap gives its floor (`building:min_level`), and the scan gives the building's real height, so about 80 rooms and tanks hung 5 m or more over their roofs. `onRoofs` in `builder/spain.mjs` lowers them onto the measured roof.
- **Seats cut into a slope need the map's ground, not a fixed start.** 685 of 886 flat pieces of the Roman theatre were under the hill, by up to 1.7 m. `malaga.mjs` now sets the rows, the walk and the stage just above the highest ground under them, and `site/tests/malaga.test.mjs` checks it.
