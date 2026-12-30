# Lessons from San Francisco

- **Highway 1 in the Presidio has a script of its own,** `site/scripts/art/san-francisco-highway-1.mjs`. The General Douglas MacArthur Tunnel was missing: the road climbed the hill and stopped on both sides, because the map's builder leaves tunnels out. The script cuts both ends open at the heights of the USGS scan of 2023, lays the road through and builds the two fronts. Run it again after `npm run roads`.
- **The coarse ground had the portals 7 m too high.** It has a height every 32 m, and the cutting is about 20 m wide. The scan has the road at 65.4 m at the south portal and 74.2 m at the north one.
- **The scan's bare ground takes bridges off,** so it only gives the height of roads that lie on the ground.
- **What is estimated:** the 17 m by 7 m opening, the plain concrete fronts and their color.
- **Without the National Map's own server,** its 1 m ground can be downloaded in squares of 10 km from the USGS store on Amazon S3, as the script does.
