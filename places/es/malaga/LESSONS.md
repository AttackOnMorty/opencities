# What Málaga taught us

- **The national laser scan sees castle walls.** `spainRoofs` in `builder/spain.mjs` gives the heights of 32,753 of the 40,000 buildings drawn, and the same grid has every wall and tower of the Alcazaba and Gibralfaro. OpenStreetMap has their lines, to within about a meter. Together they make both castles without guessing a height.
- **It also takes those walls for houses.** `outsideWalls` in `builder/cities/es-malaga.mjs` leaves out what it adds inside two outlines drawn by hand.
- **A theatre cut into a slope needs finer ground.** With a height every 16 m the hill would cover the seats. `finer` reads the scan's own ground around both castles, and the slope of the seats appears by itself.
- **The name of a satellite day** has no processing version on Planetary Computer: `S2A_MSIL2A_..._R094_...`, without `N0512`. With it, the build goes on without any green.
- **Family tombs are buildings on the map,** with names of people. They are in `private`, like named homes.
- **After `npm run new`,** run `node site/scripts/art/malaga.mjs places/es/malaga` and then `npm run roads -- places/es/malaga`.
