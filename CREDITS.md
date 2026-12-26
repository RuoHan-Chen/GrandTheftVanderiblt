# Credits

Unofficial fan project. Not affiliated with Vanderbilt University.

| Item | Source | License |
| --- | --- | --- |
| Professor profile names and subject labels | [Rate My Professors Vanderbilt listings](https://www.ratemyprofessors.com/search/professors/4002?q=%2A). Subject mapping references [Vanderbilt Arts and Science](https://as.vanderbilt.edu/about/departments/), [Engineering](https://engineering.vanderbilt.edu/departments/), [Peabody](https://peabody.vanderbilt.edu/about/contact/), and the [Graduate School](https://gradschool.vanderbilt.edu/academics/programs-departments/) | Public listing facts. Character designs and fictional dialogue are original to the game. |
| Professor avatar portrait references | Individual public faculty portraits credited in `src/npc/professorPortraits.ts` | Visual reference for original procedural models. Portrait files remain with their publishers. |
| Campus Overpass snapshot and OpenStreetMap-derived database layers (building footprints and specs, paths, benches, and footprint-matched LiDAR data) | [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) |
| First names of the fake players in the lobby (src/npc/botNames.ts): the 100 most common for girls and for boys born 2000 to 2008 | US Social Security Administration [baby names](https://www.ssa.gov/oact/babynames/), by way of [hadley/data-baby-names](https://github.com/hadley/data-baby-names) | Public domain (US government data) |
| pdf.js (pdfjs-dist), loaded only when a player imports a schedule PDF, to read its text on their device | [Mozilla pdf.js](https://github.com/mozilla/pdf.js) | [Apache 2.0](https://www.apache.org/licenses/LICENSE-2.0) |
| How-to screenshots of the YES menu and Schedule tab (src/ui/assets/yes-step-1.png, yes-step-2.png), shown in the My NPC import steps | Screenshots of the Vanderbilt YES portal taken by the project owner, interface only, no personal data | Used as instructional illustration, no license granted by Vanderbilt |
| Far city round campus (public/world/skyline.json and map-context.json): footprints, mapped tower heights, roads and parks | [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) |
| LiDAR-derived terrain elevations, vegetation, and roof and building heights | [USGS 3DEP, TN_DavidsonCounty_D22](https://www.usgs.gov/3d-elevation-program/about-3dep-products-services) | Public domain |
| Link preview image (public/og.jpg) and the favicon and app icons derived from the SIM logo (public/favicon*.png, apple-touch-icon.png) | Project source. og.jpg is a screenshot of the game; the icons are the existing SIM logo with its white background made transparent | Project source |
| Title screen video and its poster (public/title/) | Project source, rendered from the game by tools/title-video. Map data © OpenStreetMap contributors, elevation and heights from USGS 3DEP, as above | ODbL attribution for the map data |
| Player model, wardrobe details, walk, sprint and idle motion | Original procedural geometry and animation for this game | Project source |
| Mode hotbar icons (src/ui/hotbarIcons.ts) | Original line art drawn for this game | Project source |
| Move-In quest: mini-fridge, ID card, squirrel lanyard, quest marker and dialogue (src/world/questProps.ts, src/quests/moveIn.ts) | Original procedural geometry and text for this game | Project source |
| Ingram Center, Langford, Scarritt-Bennett and Vaughn Home models and mesh preview | Original procedural geometry using the campus footprint and LiDAR above. [Metro Nashville aerials](https://maps.nashville.gov/arcgis/rest/services/Imagery/2026Imagery_WGS84/MapServer), [Vanderbilt Facilities](https://www.vanderbilt.edu/facilities/2026/08/31/raising-the-roof-on-history-vaughn-house-renovation-preserves-a-vanderbilt-treasure/), [Scarritt Bennett site plan](https://scarrittbennett.org/wp-content/uploads/2021/03/SBC_CampusMap_2021.pdf), [VUMC](https://news.vumc.org/reporter-archive/clear-path/) and [The Tennessean](https://www.tennessean.com/picture-gallery/entertainment/music/2014/03/14/blair-school-of-music-over-the-years/6419539/) as references. | Project source. External images and plans retain their original rights and are not shipped. |
| Keck Laser Center, University Club, 24th Annex and Veterans Administration models | Original procedural geometry using the campus footprint and LiDAR above. Google Earth, Street View and Metro Nashville aerials (2022, 2023) were used for private study only | Project source |
| The Wond'ry exterior and [Garland Avenue comparison](docs/images/wondry-before-after.jpg) | Original procedural geometry and in-game screenshots. A private street video informed the facade proportions. | Project source. The reference video and frames are not distributed. |
| Academic exterior fits and in-game comparison images | Original project geometry and screenshots. [Metro Nashville 2026 imagery](https://maps.nashville.gov/arcgis/rest/services/Imagery/2026Imagery_WGS84/MapServer), [Belmont facade photos](https://commons.wikimedia.org/wiki/Category:Belmont_University), and [Blair visitor information](https://blair.vanderbilt.edu/faq/) used for study. | Project source. Reference imagery belongs to its respective owners and is not distributed. |
| Featheringill / Jacobs Hall interior | Original procedural model based on [Vanderbilt Ready](https://ready.app.vanderbilt.edu/ready), the [SmartComp map](https://smartcomp.isis.vanderbilt.edu/assets/SmartComp_FGH_firstfloor.pdf), owner-supplied plan of rooms 140 and 140A, photos and private videos (FGHSouthEntrance.MOV and FGHAtrium.MOV), [Hardaway Construction](https://www.hardaway.net/portfolio/vanderbilt-university-featheringill-hall), [ISORC venue photos](https://isorc.github.io/2023/html/resources/CFP/ConferenceVenue.pdf#page=2) and [Big Bend Studio interior photography](https://www.bigbendstudio.net/featheringill-jacobs). | Project source. Drawings, photographs and video remain with their owners and are excluded from the game. |
| Engineering and Science Building interior, floors 1 to 3 (shared/interiors/esb*.ts) | Original procedural geometry. Walls and rooms are converted from the [Vanderbilt READY](https://ready.app.vanderbilt.edu/ready) floor plans. The atrium openings, room numbers and stairs are checked against Vanderbilt's ESB evacuation floor maps (vanderbilt.edu/esb). Finishes and colours come from published photographs: [Tradeline](https://www.tradelineinc.com) (Anton Grassl), [MoharDesign](https://www.mohardesign.com), [Clark Construction](https://www.clarkconstruction.com), [Acousti Engineering](https://acousti.com), [Viracon](https://www.viracon.com), Vanderbilt University and Vanderbilt School of Engineering photos (Flickr, news, Vanderbilt Magazine), and [The Vanderbilt Hustler](https://vanderbilthustler.com). | Project source. Drawings and photographs remain with their owners and are excluded from the game. |
| Memorial Gymnasium interior (shared/interiors/memorial*.ts, src/world/arena*.ts) | Original procedural geometry and canvas artwork, measured from published photos: [Vanderbilt Athletics](https://vucommodores.com/facilities/historic-memorial-gymnasium), [Stadium Journey](https://www.stadiumjourney.com), [RateYourSeats](https://www.rateyourseats.com), and Vanderbilt's [2023-24 gate and section map](https://storage.googleapis.com/vucommodores-prod/2023/11/EXTERNAL-Basketball-Map_Gates-23-24-scaled.jpg). Hallways also use two 2009 Flickr photos ([one](https://www.flickr.com/photos/39669102@N07/4086047091), [two](https://www.flickr.com/photos/39669102@N07/4086005993)) and [Jack Porter's portfolio page](https://jackporter.com/portfolio/vanderbilt-university) (2022 renovation), as visual reference only. No photos, maps or logos of others included. | Project source. References remain with their owners and are excluded from the game. |
| Chaffin Place interiors, flats and townhouses (shared/interiors/chaffin*.ts) | Original procedural geometry and drawn colors. Walls, doors and stair measured from the 3D tours linked on the [Vanderbilt housing page for Chaffin Place](https://www.vanderbilt.edu/ohare/chaffin-place); flat layout, furniture and finishes also from the project owner's photos and video (IMG_7137 to IMG_7141). No photo, scan or texture is included in the game | Original project work; reference rights remain with their owners |
| Stevenson Center 7 (Chemistry) lobby, stair hall and comparison screenshots | Original in-game screenshots and procedural geometry, furnishings and painted view through the glass, based on the SC7 level 3 and level 5 drawings in [Vanderbilt Ready](https://ready.app.vanderbilt.edu/ready) and the owner's IMG_5733 walkthrough. | Project source. The drawings and video are kept as private references. |
| Featheringill / Jacobs Hall exterior, tower and patios | Original procedural geometry using the campus footprint and LiDAR above. Visual references include the [Vanderbilt SmartComp first-floor plan](https://smartcomp.isis.vanderbilt.edu/assets/SmartComp_FGH_firstfloor.pdf), [Hardaway Construction photographs](https://www.hardaway.net/portfolio/vanderbilt-university-featheringill-hall), [Anton Grassl’s court photos](https://www.bigbendstudio.net/featheringill-jacobs), [ISORC 2023 venue guide](https://isorc.github.io/2023/html/resources/CFP/ConferenceVenue.pdf#page=5), Google Maps and owner-supplied views. | Project source. The drawings and images remain with their owners and are excluded from the game. |
| David K. Wilson Hall exterior, masonry and glazing | Original game geometry and procedural materials. Exterior references include [Architectural Record, August 1990, pp. 88–89](https://www.usmodernist.org/AR/AR-1990-08.pdf#page=60), [World Architecture 61, pp. 74–75](https://www.usmodernist.org/WORLD/WA-1997-61.pdf#page=76), [Vanderbilt Psychology](https://as.vanderbilt.edu/psychology/news/), and [Metro Nashville aerial imagery](https://maps.nashville.gov/arcgis/rest/services/Imagery/2026Imagery_WGS84/MapServer). | Project source. Reference photography and published drawings retain their original rights. |
| Rothschild College exterior model and procedural brick, slate and glazing | Original game geometry and materials, with Vanderbilt floor-plan sheets, OpenStreetMap, USGS LiDAR and exterior imagery used for study | Project source |
| Rothschild College study imagery (local reference archive) | Google Maps, Vanderbilt University, David M. Schwarz Architects, HASTINGS Architecture, Hall + Merrick + McCaugherty, Layton Construction | Respective source rights |
| Ingram Commons residence houses and Commons Center exteriors | Original game geometry and procedural masonry, with the supplied residence plans, OpenStreetMap and USGS LiDAR used for study | Project source |
| Ingram Commons grounds and seated bronze (`src/world/ingramStatue.ts`) | Original procedural geometry, stylized with no likeness, after Bruce Wolfe's 2012 sculpture. Traced from aerials used for study | Project source |
| Ingram Commons study imagery (local reference archive) | Vanderbilt University Housing, Vanderbilt News, VUMC News, Google Earth, Vanderbilt University on YouTube, Google Maps and Street View, Hardaway Construction, SimmonsSTUDIO | Respective source rights |
| Wyatt Center, Commons Center west elevation and Peabody perimeter exteriors | Original game geometry and procedural brick, stone, glass and roof materials, with OpenStreetMap, USGS LiDAR and reference photography used for study | Project source |
| Wyatt and Peabody perimeter study imagery (local reference archive) | Google Maps and Street View, Vanderbilt University, Hardaway Construction, BAUER ASKEW Architecture, Centric Architecture, cmh2315fl on Flickr, and Wikimedia Commons | Respective source rights |
| Highland Quad exterior models and procedural materials (Morgan, Lewis, Chaffin A-F, Mayfield A-E) | Original game geometry and materials, fitted with Vanderbilt plans, OpenStreetMap, USGS LiDAR and exterior imagery | Project source |
| Chaffin Place outlines, grounds, walks and trees (shared/chaffinSite.ts, tools/build/chaffinTrees.ts) | Original geometry. Building corners and tree spots from the Vanderbilt GIS survey, ground heights from the 2022 USGS county lidar, stairs and walls placed from the Metro Nashville 2017, 2022 and 2026 aerials, court details from Google Street View (March 2026, study reference only, nothing copied) | Project source; lidar and aerials public |
| Highland Quad study imagery (local reference archive) | Google Maps and Google Earth, Vanderbilt University, Wikimedia Commons, and student exterior photography | Respective source rights |
| 25th Avenue Staff Garage exterior | Original game geometry, fitted with OpenStreetMap, USGS LiDAR and exterior imagery | Project source |
| 25th Avenue Staff Garage study imagery (local reference archive) | Google Maps and Google Earth, Vanderbilt University and Vanderbilt University Medical Center | Respective source rights |
| Warren and Moore interiors, room furnishings, printed wall and door finishes, moving gallery doors, campus brick patterns, Kissam complex brick color and normal maps, Warren arch doorways and signs, stonework, glazing, exterior lighting, courtyard planting, curved paths, slatted benches, café furniture, terraces and glazed walk | Original procedural meshes and canvas artwork based on five user-supplied walkthroughs and [Vanderbilt READY](https://ready.app.vanderbilt.edu/ready) floor plans. Source footage and plans are private reference material and are excluded from the game. | Project source for generated assets. References retain their respective rights. |
| Warren, Moore and Kissam exterior model, roof, glazing and site details | Original procedural game geometry fitted to the supplied Vanderbilt plans, OpenStreetMap, USGS LiDAR and exterior references | Project source |
| Warren, Moore and Kissam study imagery (local reference archive) | Google Maps and Street View, Brad Feinknopf / EOA Architects, Vanderbilt University photography and YouTube | Respective source rights |
| Alumni Hall interior, basement to level 4 (shared/alumni*.ts, src/world/alumni*.ts, src/world/elevatorPart.ts) | Original procedural geometry. Room layout traced from the Vanderbilt READY floor plans; level 2 heights and finishes checked against the public Matterport tour of Alumni Hall; fitness room, basement lobby, stairs, corridor and Bistro aisle from owner photos 5680 to 5692; Local Java fixtures and original procedural menu graphics based on owner photos 5719 to 5721; other finishes and furniture from published photographs of the 2013 renovation. No drawings or imagery shipped | Project source |
| Alumni Hall café, west hall, stairs and rooms 202 and 206 | Original geometry based on owner-provided interior photos (IMG_5658 to IMG_5663, IMG_5665 to IMG_5675 and IMG_5677, Dec 15). Moving shutter and coffee bar props are original interpretations. No photos included. | Private reference only |
| Alumni Hall interior study imagery (local reference archive) | [Bruner/Cott Associates project page](https://brunercott.com/projects/alumni-hall/) and [e-architect](https://www.e-architect.com/america/alumni-hall-vanderbilt-university) (photos by Richard Mandelkorn), Vanderbilt University READY floor plans | Respective source rights |
| Branscomb Quad exteriors as they stood before 2025 (shared/branscombKit.ts, shared/fitBranscomb*.ts) | Original procedural geometry and materials, fitted to pre-demolition USGS LiDAR, OpenStreetMap, layout read from the Vanderbilt READY floor plans and exterior reference imagery. No drawings or photos are shipped. | Project source |
| Branscomb Quad study imagery (local reference archive) | Google Maps Street View (January 2025) and Google Earth historical imagery, Vanderbilt University, The Vanderbilt Hustler | Respective source rights |
| Kirkland Hall exterior and interior (shared/kirkland*.ts, src/world/kirklandInterior.ts) | Original procedural geometry. Room layout traced from the Vanderbilt READY floor plans; exterior fitted to USGS LiDAR, OpenStreetMap and reference imagery. No drawings or imagery shipped | Project source |
| Kirkland Hall study imagery (local reference archive) | Google Earth and Street View, Vanderbilt University READY floor plans | Respective source rights |
| McGugin Center study imagery (local reference archive) | Google Earth and Street View, Gilbert McLaughlin Casella project photography | Respective source rights |
| Vanderbilt V mark (shared/veeMark.ts) | Drawn by hand as a polygon from Google Street View of McGugin Center. No image file shipped | Trademark of Vanderbilt University, used without affiliation in a private fan project |
| Student Life Center study imagery (local reference archive) | Google Earth and Street View, Gilbert McLaughlin Casella project photography | Respective source rights |
| Ben Schulman Center study imagery (local reference archive) | Google Earth and Street View, The Vanderbilt Hustler | Respective source rights |
| Kissam Center levels 1 and 2 interior (shared/kissamInteriorPlan.ts, src/world/kissamInterior.ts) | Original procedural geometry. Room layout traced from the Vanderbilt READY level 1 and level 2 floor plans; finishes and furniture from published photographs and a C210 photo supplied by the user | Project source |
| Kissam interior study imagery (local reference archive) | [FoodService Director, "A tour of Vanderbilt's Kitchen and Market at Kissam"](https://www.foodservicedirector.com/foodservice-design/a-tour-of-vanderbilt-s-kitchen-and-market-at-kissam) and [its 2016 dining venue story](https://www.foodservicedirector.com/colleges-universities/dining-venue-facilitates-living-and-learning-environment-at-vanderbilt), [Vanderbilt Student Centers Kissam page](https://www.vanderbilt.edu/student-affairs/student-centers/kissam-center/), [Spoon University at Vanderbilt](https://spoonuniversity.com/school/vandy/11-things-didnt-know-kissam/), Vanderbilt University READY floor plans, user photo of C210 | Respective source rights. Kept in data/reference/kissam (gitignored), not shipped. |
| Kissam bicycle racks and handrails | Original procedural geometry fitted to the supplied photos and [Vanderbilt MoveVU bicycle parking map](https://www.vanderbilt.edu/movevu/bike-racks/) | Project source. MoveVU photos used as local study references. |
| Zeppos College and West End Tower geometry, including the bell | Original procedural modeling, based on the supplied floor plans and photos, OpenStreetMap, USGS LiDAR and exterior reference imagery | Project source |
| Zeppos College and West End Tower study imagery (local reference archive) | User-supplied photos and Google Maps captures, Vanderbilt University, David M. Schwarz Architects, HASTINGS Architecture, Bybee Stone | Respective source rights |

| Tree foliage bundle masks and overlap shading | Original procedural game texture | Project source |
| Alumni Lawn fairy-light bulbs and placement | Original procedural geometry based on the supplied Rand Patio reference photo | Project source |
| Rand and Sarratt exterior refinement | [Campus entrance plan](https://www.vanderbilt.edu/student-access/wp-content/uploads/sites/95/2025/09/AccessibleEntrancestoSarrattRand.pdf), [Vanderbilt Fleming Yard photos](https://engineering.vanderbilt.edu/2019/09/11/engineering-professor-students-dive-into-fleming-yard-renovation/), [Metro aerial imagery](https://maps.nashville.gov/arcgis/rest/services/Imagery/2026Imagery_WGS84/MapServer) | Original game geometry and procedural materials. University and Metro imagery used for visual reference only. |
| Reference photos (not shipped, study only) | Wikimedia Commons, see data/reference/ATTRIBUTION.md | Public domain, CC0, CC BY, CC BY-SA per file |
| Birds ambience loop (public/assets/audio/birds.ogg) | [isaiah658 on OpenGameArt, Ambient Bird Sounds](https://opengameart.org/content/ambient-bird-sounds) | CC0 |
| Birds and wind ambience loop (public/assets/audio/wind-birds.ogg) | [OpenGameArt, Birds and Wind Ambient](https://opengameart.org/content/birds-and-wind-ambient-birds-wind-and-synth) | CC0 |
| Footstep sounds (public/assets/audio/sfx/step-*.ogg Sand set for grass, sfx/stone-*.ogg Stone set for pavement) | [Fantozzi's Footsteps (Grass/Sand & Stone), OpenGameArt](https://opengameart.org/content/fantozzis-footsteps-grasssand-stone) | CC0 |
| Web thwip sounds (public/assets/audio/sfx/thwip-*.mp3, takes 3, 4 and 5, converted to mp3) | [Swishes Sound Pack, OpenGameArt](https://opengameart.org/content/swishes-sound-pack) | CC0 |
| Leaf rustle sounds (public/assets/audio/sfx/rustle-*.mp3, 01 to 04, converted to mp3) | [20 Rustles (dry leaves), qubodup, OpenGameArt](https://opengameart.org/content/20-rustles-dry-leaves) | CC0 |
| Wind rush loop (public/assets/audio/sfx/air.ogg) | wind.ogg from [Icy Heights, OpenGameArt](https://opengameart.org/content/icy-heights) | CC0 |
| Helicopter rotor loop (public/assets/audio/sfx/helicopter.mp3) | [Helicopter Sounds by aquinn, OpenGameArt](https://opengameart.org/content/helicopter-sounds) | CC0 |
| Car horn (public/assets/audio/sfx/honk-*.ogg) | Nicholas A. Judy, The Designer's Choice UCS Collection: [Vehicles](https://archive.org/details/Designers-Choice-Collection-Vehicles) | CC0 |
| Car engine loops at idle and at high revs (public/assets/audio/sfx/engine-idle.ogg, sfx/engine-rev.ogg) | [Car Prinz NSU 1200 C, engine](https://commons.wikimedia.org/wiki/File:WWS_CarPrinzNSU1200Cengine.ogg) by Work With Sounds / Technical Museum of Slovenia. Changed: two steady stretches cut, filtered, leveled and made to loop | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Tire squeal loop (public/assets/audio/sfx/tires.ogg) | [Tires Squealing](https://soundbible.com/1178-Tires-Squealing.html) by Mike Koenig, SoundBible. Changed: cut into short grains, overlapped into a loop, filtered and leveled | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| Bike (public/assets/audio/sfx/ride-bike.ogg) | Tires from [Riding My Rusty Bike To the Store and Back](https://archive.org/details/aporee_30897_35527) by kyle-hinton, radio aporee, under ratchet clicks by Nicholas A. Judy, The Designer's Choice UCS Collection: [Mechanical](https://archive.org/details/Designers-Choice-Collection-Mechanical) | Public domain; CC0 |
| Scooter and onewheel (public/assets/audio/sfx/ride-scooter.ogg, sfx/ride-onewheel.ogg) | A car sunroof's motor by Nicholas A. Judy, The Designer's Choice UCS Collection: [Vehicles](https://archive.org/details/Designers-Choice-Collection-Vehicles), over the bike tires above. Changed: pitched, layered and made to loop | CC0; public domain |
| Punch and slap (public/assets/audio/sfx/punch-*.ogg, sfx/slap-*.ogg) | Nicholas A. Judy, The Designer's Choice UCS Collection: [Fight](https://archive.org/details/Designers-Choice-Collection-Fight) | CC0 |
| Volleyball hit, basketball bounce and ball kick (public/assets/audio/sfx/volley-*.ogg, sfx/bounce-*.ogg, sfx/kick-*.ogg) | Nicholas A. Judy, The Designer's Choice UCS Collection: [Sports](https://archive.org/details/Designers-Choice-Collection-Sports), [Fight](https://archive.org/details/Designers-Choice-Collection-Fight) | CC0 |
| Rim clank, upright doink and trash can (public/assets/audio/sfx/rim-*.ogg, sfx/doink.ogg, sfx/tin-*.ogg) | Nicholas A. Judy, The Designer's Choice UCS Collection: [Metal](https://archive.org/details/Designers-Choice-Collection-Metal) | CC0 |
| Backboard thud (public/assets/audio/sfx/board-*.ogg) | Nicholas A. Judy, The Designer's Choice UCS Collection: [Wood](https://archive.org/details/Designers-Choice-Collection-Wood) | CC0 |
| Net swish and disc whoosh (public/assets/audio/sfx/net-*.ogg, sfx/whoosh-*.ogg) | Nicholas A. Judy, The Designer's Choice UCS Collection: [Swooshes](https://archive.org/details/Designers-Choice-Collection-Swooshes) | CC0 |
| Disc on turf (public/assets/audio/sfx/turf-*.ogg) | Nicholas A. Judy, The Designer's Choice UCS Collection: [Fight](https://archive.org/details/Designers-Choice-Collection-Fight) | CC0 |
| Disc golf chains (public/assets/audio/sfx/chains-*.ogg) | Nicholas A. Judy, The Designer's Choice UCS Collection: [Chains](https://archive.org/details/Designers-Choice-Collection-Chains) | CC0 |
| Dog barks, a large and a small dog (public/assets/audio/sfx/bark-big-*.ogg, sfx/bark-small-*.ogg) | Nicholas A. Judy, The Designer's Choice UCS Collection: [Animals](https://archive.org/details/Designers-Choice-Collection-Animals) | CC0 |
| Tower bell (public/assets/audio/sfx/bell.ogg) | [Bastendorf, church, bell](https://archive.org/details/aporee_14369_16722) by Frank Schulte, radio aporee. The last strike | Public domain |
| Footsteps on brick, gravel, wood, carpet, metal, mulch and snow, and the splash on wet ground (public/assets/audio/sfx/brick-*.ogg, sfx/gravel-*.ogg, sfx/wood-*.ogg, sfx/carpet-*.ogg, sfx/metal-*.ogg, sfx/leaves-*.ogg, sfx/snow-*.ogg, sfx/wet-*.ogg) | Nicholas A. Judy, [The Complete Designer's Choice SFX Collection](https://archive.org/details/designers-choice-complete): Footsteps, Cloth, Metal | CC0 |
| Footsteps on tile (public/assets/audio/sfx/tile-*.ogg) | The stone set above, in the hallway of Nicholas A. Judy, [The Complete Designer's Choice SFX Collection](https://archive.org/details/designers-choice-complete): Footsteps | CC0 |
| A cappella singers (public/assets/audio/sfx/singers.ogg) | [Bright College Years](https://commons.wikimedia.org/wiki/File:Bright_College_Years.oga) by the 2006 Yale Whiffenpoofs, words by Henry Durand (1881), from the album Songs of Yale. Changed: first 30 seconds, mixed to mono, filtered and leveled | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| Leaf blower loop (public/assets/audio/sfx/blower.ogg) | [Backpack leaf blower](https://commons.wikimedia.org/wiki/File:WWS_Backpackleafblower.ogg) by Work With Sounds / Werstas. Changed: cut, filtered, leveled and made to loop | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Party music (public/assets/audio/sfx/party.ogg) | "Cut and Dry" by Kevin MacLeod ([incompetech.com](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100852)). Changed: 32 beats cut to loop, muffled as if through a wall | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Night breeze with faint crickets (public/assets/audio/sfx/night.ogg) | Nicholas A. Judy, The Designer's Choice UCS Collection: [Wind](https://archive.org/details/Designers-Choice-Collection-Wind), [Ambiences](https://archive.org/details/Designers-Choice-Collection-Ambiences) | CC0 |
| Barred owl calls (public/assets/audio/sfx/owl-*.ogg) | [Barred Owl (Strix varia)](https://commons.wikimedia.org/wiki/File:Barred_Owl_(Strix_varia)_(W1CDR0000351_BD27).ogg) recorded by Tom Cosburn in Florida, 1979, copyright The British Library Board. Changed: three calls cut out, filtered and leveled | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Meteor rumble (public/assets/audio/sfx/rumble.ogg) | [Jet over Yosemite](https://www.nps.gov/subjects/sound/sounds-jet.htm), National Park Service sound gallery. Made to loop | Public domain (US government work) |
| Meteor impact (public/assets/audio/sfx/boom.ogg) | Nicholas A. Judy, The Designer's Choice UCS Collection: [Weather](https://archive.org/details/Designers-Choice-Collection-Weather) | CC0 |
| Aura farm music (public/assets/audio/aura.ogg) | "swagness" by fss, supplied by the project owner. Changed: one 20 second phrase cut to loop, leveled | Used with permission, confirmed by the project owner |
| Voices, chimes, the trash can squeak and the stand-ins for recordings that do not load | Original procedural synthesis in the game | Original project work |
| Sign lettering: Rye (public/fonts/sign-west.woff2) | [Rye, Google Fonts](https://fonts.google.com/specimen/Rye) by Nicole Fally | SIL OFL 1.1 (public/fonts/OFL-rye.txt) |
| Sign lettering: Lobster (public/fonts/sign-script.woff2) | [Lobster, Google Fonts](https://fonts.google.com/specimen/Lobster) by The Lobster Project Authors | SIL OFL 1.1 (public/fonts/OFL-lobster.txt) |
| Sign lettering: Alfa Slab One (public/fonts/sign-slab.woff2) | [Alfa Slab One, Google Fonts](https://fonts.google.com/specimen/Alfa+Slab+One) by JM Sole | SIL OFL 1.1 (public/fonts/OFL-alfa-slab-one.txt) |
| Sign lettering: Oswald (public/fonts/sign-tall.woff2) | [Oswald, Google Fonts](https://fonts.google.com/specimen/Oswald) by The Oswald Project Authors | SIL OFL 1.1 (public/fonts/OFL-oswald.txt) |
| Barlow font (public/fonts/barlow-*) | [Barlow, Google Fonts](https://fonts.google.com/specimen/Barlow) by The Barlow Project Authors | SIL OFL 1.1 (public/fonts/OFL-barlow.txt) |

<!-- Add one row per model, texture, sound, and font. -->

Cole, Tolman, and McGill Hall use original geometry and drawn materials. Exterior references include Vanderbilt's [Cole and Tolman photographs](https://www.vanderbilt.edu/student-affairs/housing/traditional-housing/), [McGill photograph](https://cdn.vanderbilt.edu/vu-wpfsx/wp-content/uploads/sites/122/2025/11/McGill-House.jpg), and [Metro Nashville's 2026 aerial imagery](https://maps.nashville.gov/arcgis/rest/services/Imagery/2026Imagery_WGS84/MapServer). Photograph and aerial copyrights remain with their respective owners. Reference imagery is not distributed in the game.

The 21st Avenue pedestrian bridge at Edgehill uses original meshes and procedural materials. Its route follows OpenStreetMap. Vanderbilt's [construction announcement](https://news.vanderbilt.edu/2002/08/14/21st-avenue-pedestrian-bridge-placement-scheduled-overnight-saturday-60229/) describes the span, brick columns and iron rails. [Metro Planning's project review](https://www.nashville.gov/sites/default/files/2021-10/Planning-October-25-2001-Staff-Report.pdf#page=37) provides the proposed clear width and road clearance. [Peabodybridge.jpg by SenatorDF](https://commons.wikimedia.org/wiki/File:Peabodybridge.jpg) and [VanderbiltFootbridge.JPG](https://commons.wikimedia.org/wiki/File:VanderbiltFootbridge.JPG) were visual references. Their pixels are not used as game textures.

MRB bridge approach geometry was modeled from the mapped path and visual observation of [Google Street View, March 2026](https://www.google.com/maps/@?api=1&map_action=pano&pano=FtYssXJfB2RP18wJqpukhQ). All geometry is procedural.

Peabody bridge name band and V medallion are an original rendering of the installed Vanderbilt University sign. Appearance reference: [Vanderbilt University street photograph](https://news.vanderbilt.edu/files/20201112JR001-1600.jpg). Vanderbilt University name and marks belong to Vanderbilt University.

- Campus tree inventory and landscape polygons (data/gis/vanderbilt_campus_geodata.json, merged into public/world/trees.json, planting areas into public/world/ground.json, the paving between them into public/world/walks.json): source and license to be confirmed.
- Street furniture and free-standing fences (public/world/props.json): positions from OpenStreetMap under the ODbL as above. Bike racks and repair stands from the layers behind Vanderbilt's public "Bike Racks and Other Bicycle Amenities" map: license to be confirmed. Lawn chairs, and which planted beds are evergreen, were read off Metro Nashville's 2026 aerial, which is not shipped. The models (src/world/sitePropModels.ts) are original procedural geometry, with sizes and finishes from the Vanderbilt Campus Landscape Design Standards (June 2025), used for study only.

Mayfield lodge interiors (all 20 lodges, two floors each) use original procedural geometry and drawn colors. The room layout, wall positions and room sizes are traced from the Mayfield C level 1 and level 2 floor plans supplied by the project owner, and the bedroom and stair furnishing follows two photographs the owner took inside a lodge. Room sizes are cross-checked against Vanderbilt's [Mayfield Place housing page](https://www.vanderbilt.edu/student-affairs/housing/) and an admissions blog post on Mayfield rooms. The plans and photographs remain with their owners and are not distributed in the game. Blocks A, B, D and E reuse the block C lodge layout, because no plans for them were available.

- Cylinder in a Prism (src/world/cylinderInPrism.ts): original procedural geometry, no external asset. Inspired by the 1980 bronze sculpture by Virginio Ferrari at Vanderbilt. Approximate massing, not a scan.
- Harold Stirling Vanderbilt statue (src/world/buttrickStatueGeometry.ts, src/world/buttrickStatue.ts): original procedural geometry and a drawn granite texture, no external asset. Inspired by the 1965 bronze by Joseph Kiselewski east of Buttrick Hall. An April 2024 Google Maps user photo was a private visual reference only and is not distributed. Generic face, not a scan.
- Condition of Man (src/world/conditionOfManGeometry.ts, src/world/conditionOfManStatue.ts): original procedural geometry, no external asset. Inspired by the 1998 bronze sculpture between Calhoun, Garland and Benson at Vanderbilt. Stylized, faceless figures, not a scan.
- Christmas tree on Alumni Lawn (src/world/christmasTree.ts): original procedural geometry, no external asset. Inspired by the tree at Rockefeller Center.

Cuninggim Center, K.C. Potter Center, Cumberland House, 2304G and 2304I Vanderbilt Place use original geometry and drawn colors. Google Earth, Google Street View and one Vanderbilt library photograph were used as private visual reference only. Reference imagery is not distributed in the game.

2402 Vanderbilt Place (Leadership and Service Space) uses original procedural geometry and existing game materials. User-supplied photographs IMG_6029, IMG_6031, IMG_6032 and IMG_6036 and Google Earth views 2402-001 and 2402-002 served as visual references only. No photographs or aerial imagery are bundled in the game.

Baptist Collegiate Ministries uses original geometry and procedural materials. User-provided photos IMG_6033–6035, IMG_6041–6042, IMG_6077, IMG_6081, IMG_6175, IMG_6177, IMG_6190–6191 and Google Earth views BCM-001 and BCM-002 served as visual references only. No photos are bundled in the game.

Alpha Delta Pi House uses original procedural geometry and existing game materials. User photos IMG_6082, IMG_6090, IMG_6170, IMG_6172, IMG_6174, IMG_6176 and IMG_6178–6186 and Google Earth views ADPi-001 and ADPi-002 served as visual references only. The game includes no reference imagery.

Alpha Epsilon Pi House uses original procedural geometry and existing game materials. The supplied Vanderbilt Hustler photo AEPi-001, Google Earth views AEPi-002 and AEPi-003 and user photos IMG_6021, IMG_6023, IMG_6036, IMG_6038–6040 and IMG_6043 were visual references only. No reference images are bundled in the game.

Alpha Chi Omega House uses original procedural geometry and existing game materials. The supplied photos IMG_6167, IMG_6169, IMG_6171–6173, IMG_6090, IMG_6180, IMG_6181 and IMG_6185 and Google Earth images AXO-001 and AXO-002 served as visual references only. No photographs or aerial images are distributed with the game.

Chi Omega House uses original procedural geometry and existing game materials. Supplied Vanderbilt Hustler photo ChiO-001, Google Earth views ChiO-002 and ChiO-003 and user photos IMG_6091, IMG_6164–6168 and IMG_6188 served as visual references only. The game includes no reference imagery.

Zeta Tau Alpha House and the Student Engagement Space (former Sigma Chi) use original procedural geometry and existing materials under the project license. The user-supplied ZTA-003–017 and Sigma-Chi-003–011 photos and Google Earth aerial references 001–002 from each archive informed the models. No reference imagery is included in the game.

Multicultural Community Space uses original procedural geometry and existing game materials under the project license. User photos MCS-003 through MCS-010 and Google Earth aerials MCS-001 and MCS-002 were visual references only. The game contains no reference images.

Zeta Beta Tau House uses original procedural geometry and existing materials under the project license. User photos ZBT-003 through ZBT-013 and Google Earth aerials ZBT-001 and ZBT-002 served as visual references only. The game contains no reference imagery.

Phi Delta Theta House uses original procedural geometry and existing game materials under the project license. User photographs PHI-DELT-003 through PHI-DELT-017 and Google Earth aerials PHI-DELT-001 and PHI-DELT-002 served as visual references only. The game contains no reference imagery.

Sigma Alpha Epsilon House, including its fictional backyard party setup, uses original procedural geometry and the existing rough stone material under the project license. User photos SAE-003 through SAE-015 and Google Earth aerials SAE-001 and SAE-002 served as visual references only. No reference imagery is embedded in the game.

Pi Beta Phi House uses original procedural geometry and existing materials under the project license. User photographs PI-PHI-003 through PI-PHI-014 and Google Earth aerials PI-PHI-001 and PI-PHI-002 were visual references only. No reference imagery is embedded in the game.

Sigma Nu House uses original procedural geometry and existing game materials under the project license. User photographs SIGMA-NU-003 through SIGMA-NU-014 and Google Earth aerials SIGMA-NU-001 and SIGMA-NU-002 served as visual references only. The game contains no reference imagery.

Alpha Tau Omega House uses original procedural geometry and existing materials under the project license. User photos ATO-003 through ATO-014 and Google Earth aerials ATO-001 and ATO-002 served as visual references only. No reference imagery is embedded in the game.

## Rothschild College public rooms

Original procedural geometry and colors for this project. Based on the existing plan registration and five owner-supplied video references used with permission for this game. The source media remain private.

## Medical Center Drive and the Garland walk

Original procedural geometry and glass shader for the project. Campus map and height data use the OpenStreetMap and USGS sources and licenses listed above. The plaza includes a study of Herb Alpert's *Guardian Spirit*, a red steel piece outside Eskind and the open loop near Medical Center North. The artworks and trademarks remain with their owners. Private videos IMG_5715, IMG_5716 and IMG_5718, Google Street View and Vanderbilt reference photographs were used for visual comparison only. No source photos, clips or panorama textures ship with the game. See the [exterior report](docs/fit-reports/medical-drive.md) for references.

## NEW THIS WEEK popup photos

public/news/*.jpg are screenshots of this game, taken in the project's own build. The scenes use the project's original geometry. Field goals, basketball, volleyball, disc golf, spikeball, beer pong, frisbee catch, track dash, K1 Speed go-karting, Warren and Moore interiors and Memorial Gymnasium, December 2026. No outside imagery.

## Stevenson Center library court and Chemistry fronts

The [library court comparisons](docs/fit-reports/stevenson.md#library-court-24-december-2026) are in-game screenshots under the project license.

Original procedural geometry and colors for this project, based on two owner-supplied walkthrough videos (December 2026) used with permission for this game. The source media remain private. The court includes a simplified study of Kasra Paydavousi's *Ascension*, a cast bronze from 2000 on the stair drum, with plain figures and no likeness.

Medical center buildings (Vanderbilt University Hospital, The Vanderbilt Clinic, Light Hall, Robinson and Preston Research Buildings, Medical Center East, Medical Arts, the VA Medical Center, Children's Hospital and a brick office on the west edge) use original procedural geometry and existing game materials under the project license. Google Earth views of October 2025, VUMC Reporter photographs and USGS roof heights served as visual and dimensional references only. No reference imagery is embedded in the game. The labelled map in docs/images/medical-center-map.png is drawn from OpenStreetMap footprints (ODbL, OpenStreetMap contributors).

## Campus conversations

The branching dialogue is original project writing. Campus vocabulary and everyday topics draw on [Vanderbilt's student blog](https://admissions.vanderbilt.edu/insidedores/2017/08/vandy-lingo-101/), [The Vanderbilt Hustler's campus dining coverage](https://vanderbilthustler.com/2024/10/09/sak-what-went-wrong-with-campus-dining/), and public student discussions about [housing and residential colleges](https://www.reddit.com/r/Vanderbilt/comments/1orvo6n/) and [dining halls](https://www.reddit.com/r/Vanderbilt/comments/1tm4drg/how_are_our_dining_halls/).

Selected references for faculty dialogue include [Vanderbilt's conversation and memory project](https://news.vanderbilt.edu/2025/11/07/vanderbilt-peabody-faculty-receive-nsf-grant-to-study-how-conversation-shapes-memory-with-applications-for-ai-and-education/), [Peabody's child development research](https://news.vanderbilt.edu/2025/05/13/peabodys-federally-funded-research-building-knowledge-to-help-children-and-families-thrive/), [Vanderbilt's computational systems biology center](https://news.vanderbilt.edu/2025/01/16/new-center-at-vanderbilt-applies-advanced-technology-to-biological-research/), [Vanderbilt's native meadow and student research](https://news.vanderbilt.edu/2025/11/04/all-hands-on/), and [Vanderbilt Nursing's health equity initiative](https://news.vanderbilt.edu/2024/04/29/vusn-matching-program-to-inspire-philanthropy-drive-research-and-work-to-ease-health-inequities/).

Other references include [the Mersenne prime announcement](https://www.mersenne.org/primes/press/M136279841.html), [Vanderbilt's recognition of mathematical work on relativity](https://news.vanderbilt.edu/2025/09/03/fall-faculty-assembly-reveals-grow-with-vanderbilt-as-guiding-theme-for-academic-year/), [MIT's research on Roman concrete](https://news.mit.edu/2023/roman-concrete-durability-lime-casts-0106), [the FDA's 2023 therapy approvals](https://www.fda.gov/news-events/press-announcements/fda-approves-first-gene-therapies-treat-patients-sickle-cell-disease), [the FTC's fake reviews rule](https://www.ftc.gov/news-events/news/press-releases/2024/08/federal-trade-commission-announces-final-rule-banning-fake-reviews-testimonials), [the National Archives' account of the Exeter Declaration](https://www.nationalarchives.gov.uk/explore-the-collection/stories/the-american-privateer-and-the-secret-copy-of-the-declaration-of-independence/), and [the American Folklife Center's 2024 review](https://blogs.loc.gov/folklife/2025/01/the-american-folklife-center-2024-year-in-review/).

## Centennial Park

Original procedural geometry, figures and materials under the project license. Google Maps photos and satellite view, Google Earth and OpenStreetMap served as visual and position reference and are not shipped. OpenStreetMap data is used under the license listed above. Sources by landmark: docs/centennial-park.md.

## Lower Broadway

Original procedural geometry, signs and materials under the project license. Ground from the USGS 3DEP 1 m elevation model and building heights from USGS 3DEP lidar (TN Davidson County 2022, public domain). Streets, sidewalks and footprints © OpenStreetMap contributors, ODbL. Google Maps photos, satellite view and Google Earth served as visual reference and are not shipped. Business names are used as plain text to identify real places; no logos. Sources by place: docs/broadway.md.

## The roads from campus to Lower Broadway (Broadway and West End Avenue)

Original procedural geometry, signs and materials under the project license. Streets, sidewalks, the interstate, railroad tracks, parking lots, traffic lights and footprints © OpenStreetMap contributors, ODbL. Ground, bridge decks and roof heights from USGS 3DEP elevation and lidar (TN Davidson County 2022, public domain; the lidar is read from the USGS Entwine copy on AWS Open Data). The Metro Nashville 2026 aerial and Google Street View served as visual reference and are not shipped. Business names are used as plain text to identify real places; no logos. Sources and guesses: docs/broadway-road.md.

## Streets round campus

Original procedural geometry, signs and materials under the project license. Footprints, streets and sidewalks © OpenStreetMap contributors, ODbL. Building heights from USGS 3DEP lidar (public domain). Google Earth and Google Maps photos served as visual reference and are not shipped. Business names are used as plain text to name the places. Sources: docs/campus-streets.md.

## 21st and Grand

Original procedural geometry, sign lettering and billboard jokes under the project license. Google Maps photos and satellite view, Google Earth and OpenStreetMap served as visual and position reference and are not shipped. OpenStreetMap data is used under the license listed above. Store names belong to their owners and are plain lettering, no logos. Sources by place: docs/twenty-grand.md.

## Field goal football and tee

Original procedural geometry, colors and kick animation for this project, under the project license. No outside assets.

## Disc golf

Original procedural disc and targets, with original animation, flight physics and synthesized chimes, under the project license. No outside assets.

## Basketball hoops and ball

Original procedural hoop, net and ball, with original animation and physics, under the project license. Court outlines are from OpenStreetMap. Hoop positions at the park and the Rec Center were read from aerial photos, which are not shipped.

## Bikes, scooters and onewheels

Original procedural meshes, drawn in code (src/world/vehicleMeshes.ts) under the project license.

## Traffic lights, road signs and lane markings

Original procedural poles, lights, signs and paint, drawn in code under the project license. Where they stand and what they say (public/world/roads.json) comes from:

- OpenStreetMap: lights, stop signs, lanes, limits, turn bans, crossings and bus stops, under the ODbL as above.
- [Metro Nashville signal locations](https://services2.arcgis.com/HdTo6HJqh92wn4D8/arcgis/rest/services/Choose_How_You_Move_Data_Public_View/FeatureServer/1), a public city map layer. It states no license.
- [Tennessee Department of Transportation traffic counts](https://services2.arcgis.com/nf3p7v7Zy4fTOh6M/arcgis/rest/services/Traffic_Lines/FeatureServer/0), a public state map layer. It states no license.
- Metro Nashville's 2010 signal timing policy for the light timings, and the city's 2026 aerial photo to check corners by eye. Neither is shipped.

## Laptops and their games

Original procedural laptops, screens and interface under the project license. The wallpaper is drawn in code, and the squirrel, shrimp and flag are the player's own system emoji. No outside assets.

- Commodordle follows the public rules of five letter word guessing games such as Wordle. Its word list (src/modes/wordGuess.ts) was written for this project.
- Krillbilt follows the rules of [Krillion](https://krillion.io/), a daily trivia game, as described in [this guide](https://aiidelist.com/blog/krillion-game-guide-how-to-play-rare-answers) and [this article](https://en.everybodywiki.com/Krillion). Its prompts, answers, tiers and tier names (src/modes/rareAnswerBank.ts) were written for this project. No code, art, text or logo was taken, and it is not affiliated with Krillion.
- Squirrel Sweeper is an original take on minesweeper.

## Hyper style surface scans

public/assets/surfaces/*.webp are made from photo scans by [Poly Haven](https://polyhaven.com/textures), license [CC0](https://polyhaven.com/license), repacked by tools/build/scans.ts: white_stucco, red_brick, rustic_stone_wall, granular_concrete, grey_roof_tiles_02, brushed_concrete, clean_asphalt, gravel_embedded_concrete, leafy_grass, dirt, dry_decay_leaves, bark_willow_02, weathered_planks, gravel_floor_02, plastered_wall_05, laminate_floor_02, terrazzo_tiles and dirty_carpet. Each page is polyhaven.com/a/ followed by the name.

The water, sky and clouds of this style are original shader and canvas work for this project, under the project license.

## Hyper style trees, leaves and grass

public/assets/trees/*.bin are trunks and branches from tree models by [Poly Haven](https://polyhaven.com/models), license [CC0](https://polyhaven.com/license), made lighter by tools/build/treeModels.ts: tree_small_02 (round), fir_tree_01 (tall), searsia_burchellii (small), jacaranda_tree (broad), fir_sapling_medium (dense), othonna_cerarioides (shrub).

public/assets/leaves/*.webp are cut from leaf and grass photo scans by [ambientCG](https://ambientcg.com), license [CC0](https://docs.ambientcg.com/license/), laid along twigs by tools/build/leafSprays.ts: LeafSet016 (oak), LeafSet010 (maple), LeafSet024 (beech), LeafSet004 (heart), LeafSet022 (magnolia), LeafSet007 (yellow), LeafSet028 (orange), LeafSet015 (red), Foliage001 (grass blades).

## Hyper style people

public/assets/people/people.bin and *.webp are made from [MakeHuman](https://static.makehumancommunity.org) bodies, clothes, hair and skins, license [CC0 1.0](https://github.com/makehumancommunity/mpfb2/blob/master/LICENSE.md) (section C), posed, fitted and made lighter by tools/build/people.ts. Packs, each item marked CC0 on its page at static.makehumancommunity.org/assets/assetpacks: makehuman_system_assets, shirts01, pants01, shoes01, skirts01, glasses01, hair01, eyebrows01. The prints on the shirts and the photos of the sneakers are not used. Hats, bags, scarf, headphones, cup, sunglasses, hood, locs and the sneaker texture are our own (tools/build/wear.ts, peopleTextures.ts).

## Alumni cafe and Cook Out menu food and drinks

Original low poly models in src/props/cafeModels.ts, and public/cafe/*.png rendered from them by tools/cafe/render.mjs. Photos on Wikimedia Commons were looked at for shapes only; none of their pixels are used or shipped. Project source.

## Cook Out on West End

Original procedural geometry, signs and materials for shared/fitCookOut.ts and shared/interiors/cookOut.ts, under the project license. Outline, drives and roof units were read from the 2026 Metro Nashville aerial, roof height from the USGS 3DEP lidar (TN Davidson County 2022, public domain). Photos on [swmichigandining.com](https://swmichigandining.com/2026/04/23/cook-out-west-end/) and [restaurantguru.com](https://restaurantguru.com/Cook-Out-Nashville) were looked at for shapes, colors and layout only; none of their pixels are used or shipped. The Cook Out name belongs to its owner.
