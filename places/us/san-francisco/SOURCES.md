# Mission High School

The model is drawn in code in [san-francisco-mission-high.mjs](../../../site/scripts/art/san-francisco-mission-high.mjs). It uses no third-party mesh or picture. Sources checked December 30, 2026.

**Measured.** The plan, roofs and heights come from the points of the [USGS 3DEP](https://www.usgs.gov/3d-elevation-program) laser scan CA_SanFrancisco_1_B23 of 2023, in the public domain. The block stands 4.5 degrees off the compass. The scan puts the top of the dome at 61.6 m above the sea and the flagpole at 70.9 m, with 18th Street at about 15 to 17 m. The [ordinance that made the school a city landmark](https://www.sfbos.org/ftp/uploadedfiles/bdsupvrs/ordinances07/o0027-07.pdf) gives the bell tower 127 ft (39 m), about 7 m less. The model follows the scan.

**Read by eye.** Windows, carved terra cotta, tiles and colors come from these photos on Wikimedia Commons. The model copies no pixels from them.

- [San Francisco Mission High School January 2026 1.jpg](https://commons.wikimedia.org/wiki/File:San_Francisco_Mission_High_School_January_2026_1.jpg), 4300streetcar, CC BY 4.0: the 18th Street front, the tower and the tiled roofs.
- [Mission High School.jpg](https://commons.wikimedia.org/wiki/File:Mission_High_School.jpg), Dale Cruse, CC BY 2.0: the carved entrance and the lettering.
- [Football field, Mission High School, San Francisco (July 2020).jpg](https://commons.wikimedia.org/wiki/File:Football_field,_Mission_High_School,_San_Francisco_(July_2020).jpg), Billie Grace Ward, CC BY 2.0: the side on the athletic field.
- [Mission High School - San Francisco (20316956190).jpg](https://commons.wikimedia.org/wiki/File:Mission_High_School_-_San_Francisco_(20316956190).jpg), trophygeek, CC BY 2.0: the tower and the dome.
- [Mission High School - San Francisco - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Mission_High_School_-_San_Francisco_-_panoramio.jpg), David Broad, CC BY 3.0: the front from Dolores Park.
- [Mission Hight School Tower.jpg](https://commons.wikimedia.org/wiki/File:Mission_Hight_School_Tower.jpg), Kpts44, CC0: the belfry, the urns and the tile pattern of the dome.
- [Mission High School, The Architect and Engineer (1930) (14589906049).jpg](https://commons.wikimedia.org/wiki/File:Mission_High_School,_The_Architect_and_Engineer_(1930)_(14589906049).jpg), Internet Archive Book Images, no known restrictions: the building when it was new.
- [Dolores Park, Mission District, San Francisco, with Mission High School.jpg](https://commons.wikimedia.org/wiki/File:Dolores_Park,_Mission_District,_San_Francisco,_with_Mission_High_School.jpg), Guerinf, CC BY-SA 4.0: the skyline of the roofs.
- [Mission High School San Francisco 1.jpg](https://commons.wikimedia.org/wiki/File:Mission_High_School_San_Francisco_1.jpg), Ed9, CC BY-SA 2.5: the southeast wing.

**Estimated.** No open photo shows the Church Street and Dolores Street sides, the west hall, the courts or the small west tower up close. Their windows repeat those of the sides that photos show, and the small tower has the size from the scan with a plain look. The carving is a simplified drawing of the real ornament.

To build it again, for example after the map's ground has changed, run `node site/scripts/art/san-francisco-mission-high.mjs places/us/san-francisco andyszy` from the repository root.
