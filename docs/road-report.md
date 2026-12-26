# Road report

Written by `npm run report:roads`. 244 junctions: 81 traffic lights, 27 all-way stops, 127 side-street stops, 9 with nothing.

Where it comes from: `city` is Metro Nashville's signal list, `osm` is OpenStreetMap, `aerial` was read off the city's 2026 aerial photo,
`rule` is worked out from the road classes (the smaller street stops) and was compared with the aerial.
Lanes are those arriving at the corner, with the direction the driver is heading.

| Junction | Control | Lanes arriving | Source | Notes |
|---|---|---|---|---|
| [10th Avenue North / Commerce Street](https://www.openstreetmap.org/?mlat=36.15923&mlon=-86.78496#map=19/36.15923/-86.78496) | stop, side street | NW 1, SW 1 stops, SE 1 | rule |  |
| [11th Avenue North / Porter Street](https://www.openstreetmap.org/?mlat=36.15816&mlon=-86.78702#map=19/36.15816/-86.78702) | stop, side street | SE 1, NW 1, NE 1 stops | rule |  |
| [12th Avenue North / Grundy Street](https://www.openstreetmap.org/?mlat=36.15800&mlon=-86.78840#map=19/36.15800/-86.78840) | stop, side street | NW 1 stops, NE 1, SW 1 | rule |  |
| [12th Avenue North / Porter Street](https://www.openstreetmap.org/?mlat=36.15764&mlon=-86.78816#map=19/36.15764/-86.78816) | stop, side street | SE 1, NW 1, SW 1 stops | rule |  |
| [12th Avenue South / McGavock Street](https://www.openstreetmap.org/?mlat=36.15556&mlon=-86.78681#map=19/36.15556/-86.78681) | stop, side street | SE 2 (1 left), NW 2 (1 left), NE 1 stops, SW 1 stops | rule |  |
| [12th Avenue South](https://www.openstreetmap.org/?mlat=36.15606&mlon=-86.78713#map=19/36.15606/-86.78713) | stop, side street | SE 2 (1 left), NW 2 (1 left), SW 1 stops, NE 1 stops | rule |  |
| [13th Avenue South](https://www.openstreetmap.org/?mlat=36.15548&mlon=-86.78853#map=19/36.15548/-86.78853) | stop, side street | NW 3, SW 1 stops | rule |  |
| [14th Avenue North / Grundy Street](https://www.openstreetmap.org/?mlat=36.15660&mlon=-86.79042#map=19/36.15660/-86.79042) | traffic light | SE 3, NE 1 | osm |  |
| [14th Avenue South / McGavock Street](https://www.openstreetmap.org/?mlat=36.15461&mlon=-86.78906#map=19/36.15461/-86.78906) | stop, side street | SE 3, NE 1 stops | rule |  |
| [16th Avenue North / Hayes Street](https://www.openstreetmap.org/?mlat=36.15550&mlon=-86.79376#map=19/36.15550/-86.79376) | stop, all ways | NW 1, SW 1, NE 1, SE 1 | rule |  |
| [16th Avenue South / McGavock Street](https://www.openstreetmap.org/?mlat=36.15324&mlon=-86.79222#map=19/36.15324/-86.79222) | stop, all ways | NW 3, SW 1, NE 1 | rule |  |
| [16th Avenue South / Wedgewood Avenue](https://www.openstreetmap.org/?mlat=36.13633&mlon=-86.79448#map=19/36.13633/-86.79448) | nothing | E 2 (1 left), W 2 (1 left) | rule |  |
| [17th Avenue South / Dorothy Place](https://www.openstreetmap.org/?mlat=36.13740&mlon=-86.79556#map=19/36.13740/-86.79556) | stop, side street | S 2, NW 1 stops | rule |  |
| [17th Avenue South / Edgehill Avenue](https://www.openstreetmap.org/?mlat=36.14353&mlon=-86.79442#map=19/36.14353/-86.79442) | traffic light | S 2, E 1, W 1 | city, osm |  |
| [17th Avenue South / Horton Avenue](https://www.openstreetmap.org/?mlat=36.14089&mlon=-86.79490#map=19/36.14089/-86.79490) | traffic light | S 2, E 1, W 1 | osm |  |
| [17th Avenue South / McGavock Street](https://www.openstreetmap.org/?mlat=36.15268&mlon=-86.79355#map=19/36.15268/-86.79355) | stop, side street | SE 3, SW 1 stops | rule |  |
| [18th Avenue North / Hayes Street](https://www.openstreetmap.org/?mlat=36.15403&mlon=-86.79673#map=19/36.15403/-86.79673) | stop, side street | NW 2 (1 left), SE 2 (1 left), NE 1 stops, SW 1 stops | osm, rule |  |
| [18th Avenue South / Acklen Avenue](https://www.openstreetmap.org/?mlat=36.13527&mlon=-86.79703#map=19/36.13527/-86.79703) | stop, side street | N 1, S 1, W 1 stops | rule |  |
| [18th Avenue South / Capers Avenue](https://www.openstreetmap.org/?mlat=36.13908&mlon=-86.79657#map=19/36.13908/-86.79657) | stop, side street | N 1, S 1, E 1 stops | rule |  |
| [18th Avenue South / Chet Atkins Place](https://www.openstreetmap.org/?mlat=36.14864&mlon=-86.79475#map=19/36.14864/-86.79475) | stop, all ways | N 1, S 1, E 1, W 1 | rule | **not certain**: in shade |
| [18th Avenue South / Grand Avenue](https://www.openstreetmap.org/?mlat=36.14700&mlon=-86.79504#map=19/36.14700/-86.79504) | stop, all ways | N 1, S 1, E 1, W 1 | osm, rule |  |
| [18th Avenue South / Horton Avenue](https://www.openstreetmap.org/?mlat=36.14104&mlon=-86.79620#map=19/36.14104/-86.79620) | stop, all ways | N 1, S 1, W 1 | osm, rule |  |
| [18th Avenue South / Roy Acuff Place](https://www.openstreetmap.org/?mlat=36.15027&mlon=-86.79447#map=19/36.15027/-86.79447) | stop, side street | N 1, S 1, W 1 stops | rule |  |
| [19th Avenue South / Adelicia Street](https://www.openstreetmap.org/?mlat=36.14811&mlon=-86.79609#map=19/36.14811/-86.79609) | stop, side street | N 1, S 1, E 1 stops | rule |  |
| [19th Avenue South / Capers Avenue](https://www.openstreetmap.org/?mlat=36.13858&mlon=-86.79792#map=19/36.13858/-86.79792) | stop, side street | N 1 stops, E 1, W 1 | rule |  |
| [19th Avenue South / Grand Avenue](https://www.openstreetmap.org/?mlat=36.14713&mlon=-86.79626#map=19/36.14713/-86.79626) | stop, side street | S 1 stops, E 1, W 1 | rule |  |
| [19th Avenue South / Grand Avenue](https://www.openstreetmap.org/?mlat=36.14721&mlon=-86.79704#map=19/36.14721/-86.79704) | stop, side street | N 1 stops, E 1, W 1 | rule |  |
| [19th Avenue South / Portland Avenue](https://www.openstreetmap.org/?mlat=36.13299&mlon=-86.79866#map=19/36.13299/-86.79866) | stop, side street | S 1 stops, E 1, W 1 | rule |  |
| [19th Avenue South / Scarritt Place](https://www.openstreetmap.org/?mlat=36.14586&mlon=-86.79730#map=19/36.14586/-86.79730) | stop, side street | N 1, S 1, E 1 stops | rule |  |
| [1st Avenue North](https://www.openstreetmap.org/?mlat=36.16246&mlon=-86.77447#map=19/36.16246/-86.77447) | stop, side street | N 2, SE 2, W 2 | rule |  |
| [1st Avenue South](https://www.openstreetmap.org/?mlat=36.16113&mlon=-86.77361#map=19/36.16113/-86.77361) | stop, side street | NW 2, SE 2, NE 1 | rule |  |
| [1st Avenue South](https://www.openstreetmap.org/?mlat=36.16206&mlon=-86.77423#map=19/36.16206/-86.77423) | stop, side street | N 2 (1 left), SE 2 (1 left), SW 1, E 1 | rule |  |
| [20th Avenue South / Acklen Avenue](https://www.openstreetmap.org/?mlat=36.13562&mlon=-86.79963#map=19/36.13562/-86.79963) | stop, all ways | S 1, N 1, E 1, W 1 | rule | **not certain**: no stop bars to be seen |
| [20th Avenue South / Adelicia Street](https://www.openstreetmap.org/?mlat=36.14830&mlon=-86.79797#map=19/36.14830/-86.79797) | stop, side street | N 1, S 1, W 1 stops | rule |  |
| [20th Avenue South / Grand Avenue](https://www.openstreetmap.org/?mlat=36.14731&mlon=-86.79813#map=19/36.14731/-86.79813) | stop, side street | S 1 stops, E 1, W 1 | rule |  |
| [20th Avenue South / Portland Avenue](https://www.openstreetmap.org/?mlat=36.13313&mlon=-86.79999#map=19/36.13313/-86.79999) | stop, all ways | N 1, S 1, E 1, W 1 | rule |  |
| [20th Avenue South / Terrace Place](https://www.openstreetmap.org/?mlat=36.15043&mlon=-86.79863#map=19/36.15043/-86.79863) | stop, side street | NW 3, NE 1 stops | rule |  |
| [21st Avenue North / Hayes Street](https://www.openstreetmap.org/?mlat=36.15148&mlon=-86.80196#map=19/36.15148/-86.80196) | stop, side street | SE 3, NE 1 stops, SW 1 stops | osm, rule |  |
| [21st Avenue South / Acklen Avenue](https://www.openstreetmap.org/?mlat=36.13567&mlon=-86.80101#map=19/36.13567/-86.80101) | traffic light | N 2, S 2, E 1, W 1 | city, osm |  |
| [21st Avenue South / Belcourt Avenue](https://www.openstreetmap.org/?mlat=36.13664&mlon=-86.80088#map=19/36.13664/-86.80088) | stop, side street | N 2, S 2, E 1 stops | rule | **not certain**: bars on 21st may be yield lines for the crosswalk |
| [21st Avenue South / Belcourt Avenue](https://www.openstreetmap.org/?mlat=36.13690&mlon=-86.80084#map=19/36.13690/-86.80084) | stop, side street | N 2, S 2, W 1 stops | rule | **not certain**: bars on 21st may be yield lines for the crosswalk |
| [21st Avenue South / Blakemore Avenue / Wedgewood Avenue](https://www.openstreetmap.org/?mlat=36.13758&mlon=-86.80076#map=19/36.13758/-86.80076) | traffic light | N 2, S 2, E 3 (1 left), W 3 (1 left) | city, osm |  |
| [21st Avenue South / Edgehill Avenue](https://www.openstreetmap.org/?mlat=36.14407&mlon=-86.79984#map=19/36.14407/-86.79984) | traffic light | S 3 (1 left), N 2, W 2 (1 left) | city, osm |  |
| [21st Avenue South / Grand Avenue](https://www.openstreetmap.org/?mlat=36.14744&mlon=-86.79935#map=19/36.14744/-86.79935) | traffic light | S 3 (1 left), N 3 (1 left), W 1 | city, osm |  |
| [21st Avenue South / Magnolia Boulevard](https://www.openstreetmap.org/?mlat=36.13428&mlon=-86.80115#map=19/36.13428/-86.80115) | traffic light | S 2, NW 2, NE 1, W 3 (2 left) | city, osm |  |
| [21st Avenue South / Medical Center Drive](https://www.openstreetmap.org/?mlat=36.14278&mlon=-86.80005#map=19/36.14278/-86.80005) | traffic light | N 2, S 2, E 1 | city, osm |  |
| [21st Avenue South / Pierce Avenue](https://www.openstreetmap.org/?mlat=36.13963&mlon=-86.80047#map=19/36.13963/-86.80047) | traffic light | N 3 (1 left), S 3 (1 left), E 1 | city, osm |  |
| [21st Avenue South / Portland Avenue](https://www.openstreetmap.org/?mlat=36.13326&mlon=-86.80131#map=19/36.13326/-86.80131) | stop, side street | N 2, SW 2, E 1 stops, W 1 stops | rule |  |
| [21st Avenue South / Scarritt Place](https://www.openstreetmap.org/?mlat=36.14607&mlon=-86.79957#map=19/36.14607/-86.79957) | traffic light | N 3 (1 left), S 3 (1 left), W 1 | city, osm |  |
| [21st Avenue South / Terrace Place](https://www.openstreetmap.org/?mlat=36.14952&mlon=-86.80050#map=19/36.14952/-86.80050) | stop, side street | SE 2, SW 1 stops | rule |  |
| [21st Avenue South / Village at Vandy / Childrens Way](https://www.openstreetmap.org/?mlat=36.13874&mlon=-86.80060#map=19/36.13874/-86.80060) | traffic light | N 3 (1 left), S 2, W 1, E 1 | city, osm |  |
| [21st Avenue South / Vivien Thomas Way](https://www.openstreetmap.org/?mlat=36.14072&mlon=-86.80033#map=19/36.14072/-86.80033) | traffic light | N 3 (1 left), S 2, E 1 | city, osm |  |
| [21st Avenue South](https://www.openstreetmap.org/?mlat=36.13458&mlon=-86.80113#map=19/36.13458/-86.80113) | stop, side street | N 2, S 2, NW 2 stops | rule |  |
| [21st Avenue South](https://www.openstreetmap.org/?mlat=36.14821&mlon=-86.79924#map=19/36.14821/-86.79924) | traffic light | S 3 (1 left), N 2, E 3 (1 left) | city, osm |  |
| [23rd Avenue North / Brandau Place](https://www.openstreetmap.org/?mlat=36.15084&mlon=-86.80607#map=19/36.15084/-86.80607) | stop, side street | SE 1, NW 1, NE 1 stops | rule |  |
| [23rd Avenue North / Leslie Avenue](https://www.openstreetmap.org/?mlat=36.15466&mlon=-86.80895#map=19/36.15466/-86.80895) | stop, side street | SE 3 (1 left), NW 2 (1 left), NE 1 stops, SW 1 stops | rule |  |
| [23rd Avenue North / Murphy Avenue](https://www.openstreetmap.org/?mlat=36.15369&mlon=-86.80822#map=19/36.15369/-86.80822) | stop, all ways | SE 3 (1 left), NW 2 (1 left), SW 1 | aerial | 23rd Avenue North / Murphy Avenue: stop bar on 23rd as well; **not certain**: half hidden by the footbridge |
| [23rd Avenue North / Patterson Street](https://www.openstreetmap.org/?mlat=36.15285&mlon=-86.80759#map=19/36.15285/-86.80759) | stop, side street | SE 2, NW 1, NE 2 (1 left) stops, SW 1 stops | rule | **not certain**: the bars are worn |
| [23rd Avenue South / Childrens Way](https://www.openstreetmap.org/?mlat=36.13886&mlon=-86.80297#map=19/36.13886/-86.80297) | stop, all ways | N 1, W 1, E 1 | osm, rule |  |
| [24th Avenue South / Vanderbilt Place](https://www.openstreetmap.org/?mlat=36.14580&mlon=-86.80492#map=19/36.14580/-86.80492) | stop, side street | NW 1 stops, NE 1, SW 1 | rule |  |
| [25th Avenue North / Brandau Place](https://www.openstreetmap.org/?mlat=36.14905&mlon=-86.80972#map=19/36.14905/-86.80972) | stop, side street | NW 2, SE 2, SW 1 stops | rule |  |
| [25th Avenue North / Park View Place](https://www.openstreetmap.org/?mlat=36.15106&mlon=-86.81120#map=19/36.15106/-86.81120) | stop, side street | NW 2, SW 2 stops, SE 1 | rule |  |
| [25th Avenue South / Childrens Way](https://www.openstreetmap.org/?mlat=36.13918&mlon=-86.80701#map=19/36.13918/-86.80701) | traffic light | N 1, S 1, W 1, E 1 | osm |  |
| [25th Avenue South / Garland Avenue](https://www.openstreetmap.org/?mlat=36.14344&mlon=-86.80644#map=19/36.14344/-86.80644) | stop, side street | N 1, S 1, W 1 stops | rule |  |
| [25th Avenue South / Highland Avenue](https://www.openstreetmap.org/?mlat=36.14272&mlon=-86.80654#map=19/36.14272/-86.80654) | traffic light | N 1, S 1, W 1 | osm |  |
| [25th Avenue South / Kensington Place](https://www.openstreetmap.org/?mlat=36.14592&mlon=-86.80755#map=19/36.14592/-86.80755) | stop, side street | NW 1, SE 1, NE 1 stops | rule |  |
| [25th Avenue South / Vanderbilt Place](https://www.openstreetmap.org/?mlat=36.14488&mlon=-86.80678#map=19/36.14488/-86.80678) | stop, side street | NW 1, SE 1, SW 1 stops | osm, rule |  |
| [26th Avenue North / Felicia Street](https://www.openstreetmap.org/?mlat=36.15512&mlon=-86.81556#map=19/36.15512/-86.81556) | stop, side street | S 1, N 1, E 1 stops | rule |  |
| [27th Avenue North / Felicia Street](https://www.openstreetmap.org/?mlat=36.15486&mlon=-86.81690#map=19/36.15486/-86.81690) | stop, side street | N 1, W 1 stops, S 1 | rule |  |
| [27th Avenue North / Poston Avenue](https://www.openstreetmap.org/?mlat=36.14670&mlon=-86.81239#map=19/36.14670/-86.81239) | stop, side street | S 1, NW 1, NE 1 stops | rule |  |
| [28th Avenue / 31st Avenue North / Park Plaza](https://www.openstreetmap.org/?mlat=36.14990&mlon=-86.81794#map=19/36.14990/-86.81794) | traffic light | SE 2 (1 left), W 3 (1 left), SW 1, NE 1 | city, osm |  |
| [28th Avenue North / C1TY Boulevard](https://www.openstreetmap.org/?mlat=36.15250&mlon=-86.81844#map=19/36.15250/-86.81844) | traffic light | NE 2, SW 2 (1 left), E 1 | osm |  |
| [28th Avenue North](https://www.openstreetmap.org/?mlat=36.15296&mlon=-86.81824#map=19/36.15296/-86.81824) | nothing | S 2 (1 left), N 2 (1 left) | aerial | 28th Avenue North: the city lists a light at Road A, but the road is not there yet: plain street |
| [28th Avenue South / Vanderbilt Place](https://www.openstreetmap.org/?mlat=36.14326&mlon=-86.81041#map=19/36.14326/-86.81041) | stop, all ways | NW 1, SE 1, SW 2, NE 1 | rule |  |
| [29th Avenue North / Burch Avenue](https://www.openstreetmap.org/?mlat=36.14698&mlon=-86.81503#map=19/36.14698/-86.81503) | stop, side street | SE 1, NW 1, NE 1 stops | rule |  |
| [29th Avenue North / Poston Avenue](https://www.openstreetmap.org/?mlat=36.14582&mlon=-86.81413#map=19/36.14582/-86.81413) | stop, all ways | SE 1, NW 1, NE 1, SW 1 | rule |  |
| [29th Avenue South / Vanderbilt Place](https://www.openstreetmap.org/?mlat=36.14234&mlon=-86.81227#map=19/36.14234/-86.81227) | stop, side street | SE 1 stops, NE 1, SW 1 | rule |  |
| [2nd Avenue North / Commerce Street](https://www.openstreetmap.org/?mlat=36.16317&mlon=-86.77607#map=19/36.16317/-86.77607) | traffic light | NW 2, E 1, SW 1 | osm |  |
| [2nd Avenue South](https://www.openstreetmap.org/?mlat=36.16083&mlon=-86.77450#map=19/36.16083/-86.77450) | stop, side street | SE 2, NW 2, NE 1 stops, SW 1 | rule |  |
| [30th Avenue North / Burch Avenue](https://www.openstreetmap.org/?mlat=36.14655&mlon=-86.81587#map=19/36.14655/-86.81587) | stop, side street | NW 1 stops, NE 1, SW 1 | rule |  |
| [30th Avenue North / Hedrick Street](https://www.openstreetmap.org/?mlat=36.14437&mlon=-86.81471#map=19/36.14437/-86.81471) | stop, side street | NW 1, SE 1, NE 1 stops | rule |  |
| [30th Avenue North / Poston Avenue](https://www.openstreetmap.org/?mlat=36.14521&mlon=-86.81534#map=19/36.14521/-86.81534) | stop, side street | NW 1 stops, NE 1, SW 1 | rule |  |
| [30th Avenue North / Poston Avenue](https://www.openstreetmap.org/?mlat=36.14539&mlon=-86.81498#map=19/36.14539/-86.81498) | stop, side street | SE 1 stops, NE 1, SW 1 | rule |  |
| [30th Avenue South / Vanderbilt Place](https://www.openstreetmap.org/?mlat=36.14190&mlon=-86.81317#map=19/36.14190/-86.81317) | stop, all ways | NW 1, SE 1, NE 1, SW 1 | rule | **not certain**: no stop bars to be seen |
| [31st Avenue North / 29th Avenue North](https://www.openstreetmap.org/?mlat=36.14813&mlon=-86.81619#map=19/36.14813/-86.81619) | stop, side street | N 3, W 1 stops | rule |  |
| [31st Avenue North / Bellwood Street](https://www.openstreetmap.org/?mlat=36.14523&mlon=-86.81646#map=19/36.14523/-86.81646) | stop, side street | S 2 (1 left), N 2 (1 left), E 1 stops | rule |  |
| [31st Avenue North / Long Boulevard / Burch Avenue](https://www.openstreetmap.org/?mlat=36.14640&mlon=-86.81637#map=19/36.14640/-86.81637) | traffic light | S 2 (1 left), N 2 (1 left), E 1, W 1 | city, osm |  |
| [31st Avenue North / Parthenon Avenue](https://www.openstreetmap.org/?mlat=36.14845&mlon=-86.81627#map=19/36.14845/-86.81627) | stop, side street | N 3 (1 left), S 3, NE 1 stops | rule |  |
| [3rd Avenue North / Commerce Street](https://www.openstreetmap.org/?mlat=36.16287&mlon=-86.77683#map=19/36.16287/-86.77683) | traffic light | NW 2 (1 left), SW 1, E 1 (1 left), SE 1 | osm |  |
| [3rd Avenue North](https://www.openstreetmap.org/?mlat=36.16200&mlon=-86.77631#map=19/36.16200/-86.77631) | stop, side street | NW 2 (1 left), S 2 (1 left), E 1 | rule |  |
| [3rd Avenue South / Symphony Place](https://www.openstreetmap.org/?mlat=36.16050&mlon=-86.77525#map=19/36.16050/-86.77525) | stop, side street | SE 2 (1 left), NE 1, SW 1, NW 1 | rule |  |
| [4th Avenue North / Commerce Street](https://www.openstreetmap.org/?mlat=36.16237&mlon=-86.77807#map=19/36.16237/-86.77807) | traffic light | NW 2, SW 2 (1 left), E 1, W 1 | osm |  |
| [4th Avenue South / Symphony Place](https://www.openstreetmap.org/?mlat=36.15993&mlon=-86.77647#map=19/36.15993/-86.77647) | stop, side street | SE 2, SW 1 stops, E 1, NW 1 | rule |  |
| [7th Avenue South / McGavock Street](https://www.openstreetmap.org/?mlat=36.15835&mlon=-86.78034#map=19/36.15835/-86.78034) | traffic light | SE 2 (1 left), NW 2 (1 left), NE 1, SW 1 | osm |  |
| [8th Avenue South](https://www.openstreetmap.org/?mlat=36.15759&mlon=-86.78127#map=19/36.15759/-86.78127) | traffic light | SE 2, NW 2 | osm |  |
| [8th Avenue South](https://www.openstreetmap.org/?mlat=36.15798&mlon=-86.78151#map=19/36.15798/-86.78151) | traffic light | NW 2, SE 2 | osm |  |
| [8th Avenue South](https://www.openstreetmap.org/?mlat=36.15874&mlon=-86.78199#map=19/36.15874/-86.78199) | traffic light | NW 2 (1 left), SE 2 (1 left) | osm |  |
| [9th Avenue North](https://www.openstreetmap.org/?mlat=36.15966&mlon=-86.78344#map=19/36.15966/-86.78344) | traffic light | SE 1, NW 1 | osm |  |
| [9th Avenue South / McGavock Street / 10th Avenue South](https://www.openstreetmap.org/?mlat=36.15684&mlon=-86.78330#map=19/36.15684/-86.78330) | stop, side street | E 1, SW 1, NW 1 stops | osm, rule |  |
| [9th Avenue South / McGavock Street](https://www.openstreetmap.org/?mlat=36.15732&mlon=-86.78272#map=19/36.15732/-86.78272) | stop, all ways | SE 1, NW 1, NE 1, SW 2 | osm, rule |  |
| [Acklen Avenue / 24th Avenue South](https://www.openstreetmap.org/?mlat=36.13605&mlon=-86.80534#map=19/36.13605/-86.80534) | stop, side street | W 1 stops, N 1, S 1 | rule | **not certain**: in shade |
| [Acklen Avenue / 26th Avenue South](https://www.openstreetmap.org/?mlat=36.13589&mlon=-86.80828#map=19/36.13589/-86.80828) | stop, side street | E 1 stops, N 1, S 1 | rule |  |
| [Acklen Circle](https://www.openstreetmap.org/?mlat=36.13425&mlon=-86.79459#map=19/36.13425/-86.79459) | nothing | NE 1, SW 1, W 1 | aerial | Acklen Circle: campus loop, no bars |
| [Acklen Circle](https://www.openstreetmap.org/?mlat=36.13440&mlon=-86.79446#map=19/36.13440/-86.79446) | nothing | NE 1, S 1, N 1 | aerial | Acklen Circle: campus loop, no bars |
| [Avoca Street / Long Boulevard](https://www.openstreetmap.org/?mlat=36.14623&mlon=-86.81752#map=19/36.14623/-86.81752) | stop, side street | S 1 stops, E 1, W 1 | rule |  |
| [Avoca Street / Parthenon Avenue](https://www.openstreetmap.org/?mlat=36.14752&mlon=-86.81818#map=19/36.14752/-86.81818) | stop, side street | NW 1 stops, NE 1, SW 1 | rule |  |
| [Barton Avenue / 24th Avenue South](https://www.openstreetmap.org/?mlat=36.13339&mlon=-86.80569#map=19/36.13339/-86.80569) | stop, side street | E 1 stops, N 1, S 1 | rule |  |
| [Barton Avenue / 25th Avenue South](https://www.openstreetmap.org/?mlat=36.13350&mlon=-86.80701#map=19/36.13350/-86.80701) | stop, side street | E 1, W 1, N 1 stops | rule |  |
| [Barton Avenue / 25th Avenue South](https://www.openstreetmap.org/?mlat=36.13356&mlon=-86.80760#map=19/36.13356/-86.80760) | stop, side street | E 1, W 1, S 1 stops | rule |  |
| [Barton Avenue / 26th Avenue South](https://www.openstreetmap.org/?mlat=36.13365&mlon=-86.80860#map=19/36.13365/-86.80860) | stop, side street | E 1, W 1, N 1 stops | rule |  |
| [Belcourt Avenue / 18th Avenue South](https://www.openstreetmap.org/?mlat=36.13652&mlon=-86.79707#map=19/36.13652/-86.79707) | stop, side street | E 1, W 1, S 1 stops | rule |  |
| [Belcourt Avenue / 19th Avenue South](https://www.openstreetmap.org/?mlat=36.13664&mlon=-86.79828#map=19/36.13664/-86.79828) | stop, side street | E 1, W 1, S 1 stops | rule |  |
| [Belcourt Avenue / 20th Avenue South](https://www.openstreetmap.org/?mlat=36.13675&mlon=-86.79948#map=19/36.13675/-86.79948) | stop, side street | E 1, W 1, N 1 stops | rule |  |
| [Belcourt Avenue / 24th Avenue South](https://www.openstreetmap.org/?mlat=36.13705&mlon=-86.80519#map=19/36.13705/-86.80519) | stop, side street | W 1 stops, N 1, S 1 | rule | **not certain**: trees over the road |
| [Belcourt Avenue / 26th Avenue South](https://www.openstreetmap.org/?mlat=36.13699&mlon=-86.80813#map=19/36.13699/-86.80813) | stop, side street | E 1 stops, N 1, S 1 | rule |  |
| [Belmont Boulevard / Acklen Avenue](https://www.openstreetmap.org/?mlat=36.13514&mlon=-86.79559#map=19/36.13514/-86.79559) | stop, side street | N 1 stops, E 1, W 1 | aerial | Belmont Boulevard / Acklen Avenue: Belmont Boulevard ends here; **not certain**: no stop bars to be seen |
| [Belmont Boulevard / Acklen Circle](https://www.openstreetmap.org/?mlat=36.13423&mlon=-86.79572#map=19/36.13423/-86.79572) | stop, side street | N 1, S 1, W 1 stops | rule |  |
| [Blakemore Avenue / 23rd Avenue South](https://www.openstreetmap.org/?mlat=36.13784&mlon=-86.80315#map=19/36.13784/-86.80315) | traffic light | E 2, W 2, S 1 | osm |  |
| [Blakemore Avenue / 24th Avenue South](https://www.openstreetmap.org/?mlat=36.13803&mlon=-86.80503#map=19/36.13803/-86.80503) | traffic light | W 4 (1 left), E 3 (1 left), N 1, S 1 | city, osm |  |
| [Blakemore Avenue / 25th Avenue South](https://www.openstreetmap.org/?mlat=36.13824&mlon=-86.80715#map=19/36.13824/-86.80715) | traffic light | E 3 (1 left), W 3 (1 left), S 1 | city, osm |  |
| [Blakemore Avenue / 26th Avenue South](https://www.openstreetmap.org/?mlat=36.13833&mlon=-86.80794#map=19/36.13833/-86.80794) | stop, side street | E 3 (1 left), W 3 (1 left), N 1 stops | rule |  |
| [Blakemore Avenue / 31st Avenue South / Natchez Trace](https://www.openstreetmap.org/?mlat=36.13866&mlon=-86.81085#map=19/36.13866/-86.81085) | traffic light | W 3 (1 left), E 3 (1 left), N 1, S 1 | city, osm |  |
| [Blakemore Avenue / Medical Center Drive](https://www.openstreetmap.org/?mlat=36.13762&mlon=-86.80112#map=19/36.13762/-86.80112) | nothing | E 3 (1 left), W 3 (1 left) | rule |  |
| [Brandau Place / 24th Avenue North](https://www.openstreetmap.org/?mlat=36.14991&mlon=-86.80798#map=19/36.14991/-86.80798) | stop, side street | NE 1, SW 1, NW 1 stops | rule |  |
| [Brandau Place / Reidhurst Avenue](https://www.openstreetmap.org/?mlat=36.14952&mlon=-86.80876#map=19/36.14952/-86.80876) | stop, side street | NE 1, SW 1, NW 1 stops | rule |  |
| [Broadway / 10th Avenue North / 10th Avenue South](https://www.openstreetmap.org/?mlat=36.15797&mlon=-86.78430#map=19/36.15797/-86.78430) | traffic light | NE 4 (1 left), SW 4 (1 left), S 2, N 1 | osm |  |
| [Broadway / 12th Avenue South / 12th Avenue North](https://www.openstreetmap.org/?mlat=36.15661&mlon=-86.78750#map=19/36.15661/-86.78750) | traffic light | NE 4 (1 left), SW 4 (1 left), NW 2 (1 left), SE 1 | osm |  |
| [Broadway / 13th Avenue South / George L Davis Boulevard](https://www.openstreetmap.org/?mlat=36.15601&mlon=-86.78885#map=19/36.15601/-86.78885) | traffic light | SW 4, NE 3 (1 left), NW 4 (1 left) | osm |  |
| [Broadway / 14th Avenue South / 14th Avenue North](https://www.openstreetmap.org/?mlat=36.15564&mlon=-86.78974#map=19/36.15564/-86.78974) | traffic light | NE 3, SW 3 (1 left), SE 4 (1 left) | osm |  |
| [Broadway / 15th Avenue North](https://www.openstreetmap.org/?mlat=36.15525&mlon=-86.79064#map=19/36.15525/-86.79064) | stop, side street | NE 3, SW 3, SE 1 stops | rule |  |
| [Broadway / 17th Avenue South](https://www.openstreetmap.org/?mlat=36.15327&mlon=-86.79400#map=19/36.15327/-86.79400) | traffic light | NE 2, SW 2, SE 1 | osm |  |
| [Broadway / 18th Avenue South](https://www.openstreetmap.org/?mlat=36.15210&mlon=-86.79529#map=19/36.15210/-86.79529) | traffic light | NE 2, SW 2, SE 1 | osm |  |
| [Broadway / 19th Avenue South](https://www.openstreetmap.org/?mlat=36.15101&mlon=-86.79649#map=19/36.15101/-86.79649) | traffic light | NE 3 (1 left), SW 2 (1 left), NW 1, SE 1 | city, osm |  |
| [Broadway / 1st Avenue South / 1st Avenue North](https://www.openstreetmap.org/?mlat=36.16222&mlon=-86.77441#map=19/36.16222/-86.77441) | traffic light | NE 3 (1 left), NW 2 (1 left), S 2 | osm |  |
| [Broadway / 20th Avenue South](https://www.openstreetmap.org/?mlat=36.14963&mlon=-86.79802#map=19/36.14963/-86.79802) | nothing | NE 2 (1 left), SW 1 | rule |  |
| [Broadway / 2nd Avenue South / 2nd Avenue North](https://www.openstreetmap.org/?mlat=36.16189&mlon=-86.77518#map=19/36.16189/-86.77518) | traffic light | NE 3, SW 3 (1 left), NW 2 | osm |  |
| [Broadway / 3rd Avenue North / 3rd Avenue South](https://www.openstreetmap.org/?mlat=36.16154&mlon=-86.77596#map=19/36.16154/-86.77596) | traffic light | NE 3, SW 3, SE 1 (1 left), NW 1 (1 left) | osm |  |
| [Broadway / 4th Avenue North / 4th Avenue South](https://www.openstreetmap.org/?mlat=36.16101&mlon=-86.77718#map=19/36.16101/-86.77718) | traffic light | NE 3, SW 3, SE 1, NW 1 (1 left) | osm |  |
| [Broadway / 6th Avenue South](https://www.openstreetmap.org/?mlat=36.15987&mlon=-86.77985#map=19/36.15987/-86.77985) | traffic light | NE 3 (1 left), SW 3 (1 left), N 2 (1 left) | osm |  |
| [Broadway / 7th Avenue South / 7th Avenue North](https://www.openstreetmap.org/?mlat=36.15940&mlon=-86.78094#map=19/36.15940/-86.78094) | traffic light | NE 3 (1 left), SW 3 (1 left), N 1 (1 left), S 1 (1 left) | osm |  |
| [Broadway / 8th Avenue South / Rosa L Parks Boulevard](https://www.openstreetmap.org/?mlat=36.15890&mlon=-86.78209#map=19/36.15890/-86.78209) | traffic light | SW 3 (1 left), NE 3, NW 2 (1 left), SE 2 (1 left) | osm |  |
| [Broadway / 9th Avenue North](https://www.openstreetmap.org/?mlat=36.15861&mlon=-86.78275#map=19/36.15861/-86.78275) | traffic light | NE 3 (1 left), SW 3, SE 1 (1 left) | osm |  |
| [Broadway / 9th Avenue South](https://www.openstreetmap.org/?mlat=36.15835&mlon=-86.78340#map=19/36.15835/-86.78340) | stop, side street | NE 3, SW 3, NW 1 stops | rule |  |
| [Broadway / Division Street](https://www.openstreetmap.org/?mlat=36.14905&mlon=-86.79867#map=19/36.14905/-86.79867) | traffic light | SW 2 (1 left), NE 1, NW 2 (1 left) | osm |  |
| [Broadway / Lyle Avenue](https://www.openstreetmap.org/?mlat=36.15032&mlon=-86.79726#map=19/36.15032/-86.79726) | stop, side street | NE 2 (1 left), SW 2 (1 left), NW 1 stops, SE 1 stops | rule |  |
| [Broadway / Rep. John Lewis Way North / Rep. John Lewis Way South](https://www.openstreetmap.org/?mlat=36.16048&mlon=-86.77843#map=19/36.16048/-86.77843) | traffic light | SW 3, NE 3 (1 left), SE 1, NW 1 | osm |  |
| [Broadway / West End Avenue / 16th Avenue South / 16th Avenue North](https://www.openstreetmap.org/?mlat=36.15428&mlon=-86.79287#map=19/36.15428/-86.79287) | traffic light | SW 4 (2 left), E 3, NE 2, NW 3 (2 left), SE 1 | osm |  |
| [Broadway](https://www.openstreetmap.org/?mlat=36.15881&mlon=-86.78229#map=19/36.15881/-86.78229) | traffic light | NE 3, SW 3 | osm |  |
| [Broadway](https://www.openstreetmap.org/?mlat=36.15898&mlon=-86.78190#map=19/36.15898/-86.78190) | traffic light | NE 3, SW 3 | osm |  |
| [Broadway](https://www.openstreetmap.org/?mlat=36.16008&mlon=-86.77935#map=19/36.16008/-86.77935) | stop, side street | NE 3 (1 left), SW 3 (1 left), SE 1 | rule |  |
| [Calhoun Avenue / Portland Avenue](https://www.openstreetmap.org/?mlat=36.13337&mlon=-86.80289#map=19/36.13337/-86.80289) | stop, all ways | N 1, S 1, E 1, W 1 | rule | **not certain**: no stop bars to be seen |
| [Charlotte Avenue / 26th Avenue North](https://www.openstreetmap.org/?mlat=36.15452&mlon=-86.81551#map=19/36.15452/-86.81551) | traffic light | W 3 (1 left), E 2, S 1 | city, osm |  |
| [Charlotte Avenue / 27th Avenue North](https://www.openstreetmap.org/?mlat=36.15426&mlon=-86.81673#map=19/36.15426/-86.81673) | stop, side street | E 2, W 2, S 1 stops | rule |  |
| [Charlotte Avenue / 28th Avenue North](https://www.openstreetmap.org/?mlat=36.15396&mlon=-86.81817#map=19/36.15396/-86.81817) | traffic light | E 3 (1 left), W 2, S 2 (1 left), N 2 (1 left) | city, osm |  |
| [Chet Atkins Place / 19th Avenue South](https://www.openstreetmap.org/?mlat=36.14873&mlon=-86.79599#map=19/36.14873/-86.79599) | stop, all ways | E 1, W 1, N 1, S 1 | rule |  |
| [Chet Atkins Place / 20th Avenue South](https://www.openstreetmap.org/?mlat=36.14865&mlon=-86.79793#map=19/36.14865/-86.79793) | stop, all ways | SW 1, N 1, SE 1 | rule | **not certain**: in shade |
| [Childrens Way / 24th Avenue South](https://www.openstreetmap.org/?mlat=36.13906&mlon=-86.80508#map=19/36.13906/-86.80508) | traffic light | W 1, E 1, N 1, S 1 | osm |  |
| [Commerce Street / 7th Avenue North](https://www.openstreetmap.org/?mlat=36.16080&mlon=-86.78179#map=19/36.16080/-86.78179) | traffic light | SW 1, NW 1 (1 left) | osm |  |
| [Commerce Street](https://www.openstreetmap.org/?mlat=36.16126&mlon=-86.78063#map=19/36.16126/-86.78063) | traffic light | E 1, SW 1 | osm |  |
| [Commerce Street](https://www.openstreetmap.org/?mlat=36.16249&mlon=-86.77758#map=19/36.16249/-86.77758) | stop, side street | NE 2 (1 left), SW 2 (1 left), N 1, W 1, E 1 | rule |  |
| [Convent Place / Portland Avenue](https://www.openstreetmap.org/?mlat=36.13347&mlon=-86.80382#map=19/36.13347/-86.80382) | stop, side street | N 2, S 2, W 1 stops | rule |  |
| [Division Street / 17th Avenue South](https://www.openstreetmap.org/?mlat=36.15208&mlon=-86.79315#map=19/36.15208/-86.79315) | traffic light | NW 1, NE 1, SE 3 (1 left) | osm |  |
| [Division Street / 18th Avenue South](https://www.openstreetmap.org/?mlat=36.15137&mlon=-86.79428#map=19/36.15137/-86.79428) | stop, side street | NE 1, SW 1, N 1 stops | rule |  |
| [Division Street / 19th Avenue South](https://www.openstreetmap.org/?mlat=36.15034&mlon=-86.79599#map=19/36.15034/-86.79599) | stop, side street | SW 1, NE 1, SE 1 stops | rule |  |
| [Division Street / 19th Avenue South](https://www.openstreetmap.org/?mlat=36.15050&mlon=-86.79570#map=19/36.15050/-86.79570) | stop, side street | NE 1, SW 1, N 1 stops | rule |  |
| [Division Street / 20th Avenue South](https://www.openstreetmap.org/?mlat=36.14903&mlon=-86.79828#map=19/36.14903/-86.79828) | stop, side street | NE 1, SW 1, NW 1 stops | rule |  |
| [Division Street / Lyle Avenue](https://www.openstreetmap.org/?mlat=36.14990&mlon=-86.79676#map=19/36.14990/-86.79676) | stop, side street | NE 1, SW 1, SE 1 stops | rule |  |
| [Division Street / Music Square West](https://www.openstreetmap.org/?mlat=36.15199&mlon=-86.79286#map=19/36.15199/-86.79286) | traffic light | SW 3 (2 left), E 2 | osm |  |
| [Edgehill Avenue / 18th Avenue South](https://www.openstreetmap.org/?mlat=36.14366&mlon=-86.79569#map=19/36.14366/-86.79569) | stop, all ways | E 1, W 1, N 1, S 1 | aerial | Edgehill Avenue / 18th Avenue South: stop bars on all four arms |
| [Edgehill Avenue / 19th Avenue South / Magnolia Circle](https://www.openstreetmap.org/?mlat=36.14387&mlon=-86.79767#map=19/36.14387/-86.79767) | stop, all ways | E 1, W 1, S 1, N 2 | aerial | Edgehill Avenue / 19th Avenue South / Magnolia Circle: stop bars on both sides of Edgehill |
| [Edgehill Avenue / Appleton Place](https://www.openstreetmap.org/?mlat=36.14375&mlon=-86.79644#map=19/36.14375/-86.79644) | stop, side street | E 1, W 1, N 2 stops | rule |  |
| [Edgehill Avenue / Magnolia Circle](https://www.openstreetmap.org/?mlat=36.14400&mlon=-86.79902#map=19/36.14400/-86.79902) | nothing | E 1, W 1 | rule |  |
| [Elliston Place / 23rd Avenue North](https://www.openstreetmap.org/?mlat=36.15007&mlon=-86.80549#map=19/36.15007/-86.80549) | traffic light | NE 2 (1 left), SW 2 (1 left), NW 2 (1 left), SE 2 (1 left) | osm |  |
| [Elliston Place / 24th Avenue North](https://www.openstreetmap.org/?mlat=36.14868&mlon=-86.80704#map=19/36.14868/-86.80704) | stop, side street | NE 2 (1 left), SW 2 (1 left), SE 1 stops, NW 1 stops | rule | **not certain**: in shade |
| [Elliston Place / 25th Avenue North](https://www.openstreetmap.org/?mlat=36.14746&mlon=-86.80851#map=19/36.14746/-86.80851) | traffic light | SW 3 (1 left), N 2 (1 left), SE 2 (1 left) | osm |  |
| [Elliston Place / Louise Avenue](https://www.openstreetmap.org/?mlat=36.15093&mlon=-86.80456#map=19/36.15093/-86.80456) | stop, side street | NE 2 (1 left), SW 2 (1 left), SE 1 stops, NW 1 stops | rule |  |
| [Elliston Place / Reidhurst Avenue](https://www.openstreetmap.org/?mlat=36.14811&mlon=-86.80772#map=19/36.14811/-86.80772) | stop, side street | NE 2 (1 left), SW 2 (1 left), SE 1 stops | rule |  |
| [Fairfax Avenue / 24th Avenue South](https://www.openstreetmap.org/?mlat=36.13458&mlon=-86.80553#map=19/36.13458/-86.80553) | stop, all ways | E 1, N 1, W 1, S 1 | osm, rule |  |
| [Fairfax Avenue / 25th Avenue South](https://www.openstreetmap.org/?mlat=36.13476&mlon=-86.80744#map=19/36.13476/-86.80744) | stop, all ways | E 1, W 1, N 1 | aerial | Fairfax Avenue / 25th Avenue South: stop bars on all three arms |
| [Fairfax Avenue / 26th Avenue South](https://www.openstreetmap.org/?mlat=36.13486&mlon=-86.80842#map=19/36.13486/-86.80842) | stop, side street | E 1, W 1, S 1 stops | rule |  |
| [Fairfax Avenue / Calhoun Avenue](https://www.openstreetmap.org/?mlat=36.13433&mlon=-86.80276#map=19/36.13433/-86.80276) | stop, side street | E 1, W 1, N 1 stops | rule |  |
| [Fairfax Avenue / Convent Place](https://www.openstreetmap.org/?mlat=36.13442&mlon=-86.80372#map=19/36.13442/-86.80372) | stop, side street | E 1, N 2 stops, W 1 | rule |  |
| [Garland Avenue / 24th Avenue South](https://www.openstreetmap.org/?mlat=36.14320&mlon=-86.80393#map=19/36.14320/-86.80393) | stop, side street | W 1, E 1, S 1 stops | rule |  |
| [Garland Avenue / 24th Avenue South](https://www.openstreetmap.org/?mlat=36.14325&mlon=-86.80469#map=19/36.14325/-86.80469) | stop, side street | W 1, E 1, N 1 stops | rule | **not certain**: trees over the road |
| [Garland Avenue](https://www.openstreetmap.org/?mlat=36.14340&mlon=-86.80218#map=19/36.14340/-86.80218) | nothing | E 1, W 2 | aerial | Garland Avenue: turning circle |
| [George L Davis Boulevard / Grundy Street](https://www.openstreetmap.org/?mlat=36.15717&mlon=-86.78961#map=19/36.15717/-86.78961) | stop, side street | NW 3, SW 1 stops | rule |  |
| [Grundy Street / 15th Avenue North](https://www.openstreetmap.org/?mlat=36.15602&mlon=-86.79127#map=19/36.15602/-86.79127) | stop, side street | SW 1 stops, SE 1, NW 1 | rule |  |
| [Grundy Street / Comers Alley](https://www.openstreetmap.org/?mlat=36.15821&mlon=-86.78808#map=19/36.15821/-86.78808) | stop, side street | NE 1, SW 1, SE 1 stops | rule |  |
| [Hayes Street / 17th Avenue North](https://www.openstreetmap.org/?mlat=36.15480&mlon=-86.79515#map=19/36.15480/-86.79515) | stop, all ways | SW 1, NE 1, NW 1, SE 1 | rule |  |
| [Hayes Street / 19th Avenue North](https://www.openstreetmap.org/?mlat=36.15331&mlon=-86.79819#map=19/36.15331/-86.79819) | stop, all ways | NE 1, SW 1, SE 1, NW 1 | osm, rule |  |
| [Highland Avenue / 24th Avenue South](https://www.openstreetmap.org/?mlat=36.14255&mlon=-86.80479#map=19/36.14255/-86.80479) | stop, all ways | E 1, N 1, S 1 | aerial | Highland Avenue / 24th Avenue South: stop bar on 24th as well, crosswalks on three sides; **not certain**: the bars are worn |
| [Hillside Drive / Overlook Drive](https://www.openstreetmap.org/?mlat=36.13386&mlon=-86.81238#map=19/36.13386/-86.81238) | stop, side street | NE 1 stops, W 1, E 1 | aerial | Hillside Drive / Overlook Drive: a quiet bend, only the side street would stop; **not certain**: trees over the road |
| [Louise Avenue / Hayes Street](https://www.openstreetmap.org/?mlat=36.15037&mlon=-86.80420#map=19/36.15037/-86.80420) | stop, side street | SE 1, NW 1, SW 1 stops | rule |  |
| [Magnolia Boulevard / 18th Avenue South](https://www.openstreetmap.org/?mlat=36.13556&mlon=-86.79719#map=19/36.13556/-86.79719) | traffic light | NE 2, SW 2, NW 1 | osm |  |
| [Magnolia Boulevard / 20th Avenue South](https://www.openstreetmap.org/?mlat=36.13454&mlon=-86.79979#map=19/36.13454/-86.79979) | stop, side street | NE 2, N 1 stops | rule |  |
| [Magnolia Boulevard / Dorothy Place](https://www.openstreetmap.org/?mlat=36.13709&mlon=-86.79457#map=19/36.13709/-86.79457) | stop, side street | NE 2, E 1 stops | rule |  |
| [Magnolia Boulevard / Wedgewood Avenue](https://www.openstreetmap.org/?mlat=36.13658&mlon=-86.79514#map=19/36.13658/-86.79514) | traffic light | NE 3, SE 2 (1 left), NW 2 (1 left) | city, osm |  |
| [McGavock Street](https://www.openstreetmap.org/?mlat=36.15853&mlon=-86.77996#map=19/36.15853/-86.77996) | stop, side street | W 1, NE 1, S 1, NW 1 | rule |  |
| [Medical Center Drive / Childrens Way](https://www.openstreetmap.org/?mlat=36.13875&mlon=-86.80181#map=19/36.13875/-86.80181) | stop, all ways | N 2, E 1, S 1, W 1 | rule |  |
| [Natchez Trace / 26th Avenue South](https://www.openstreetmap.org/?mlat=36.14497&mlon=-86.80979#map=19/36.14497/-86.80979) | stop, side street | N 1, S 1, W 1 stops | rule |  |
| [Natchez Trace / 28th Avenue South](https://www.openstreetmap.org/?mlat=36.14308&mlon=-86.81010#map=19/36.14308/-86.81010) | traffic light | N 1, S 1, SE 1 | osm |  |
| [Natchez Trace / Acklen Avenue](https://www.openstreetmap.org/?mlat=36.13616&mlon=-86.81124#map=19/36.13616/-86.81124) | stop, side street | N 1, S 1, E 1 stops, W 1 stops | rule |  |
| [Natchez Trace / Barton Avenue / Hillside Drive](https://www.openstreetmap.org/?mlat=36.13393&mlon=-86.81153#map=19/36.13393/-86.81153) | stop, side street | N 1, S 1, W 1 stops, E 1 stops | rule |  |
| [Natchez Trace / Belcourt Avenue](https://www.openstreetmap.org/?mlat=36.13710&mlon=-86.81109#map=19/36.13710/-86.81109) | stop, side street | N 1, S 1, E 1 stops | rule |  |
| [Natchez Trace / Belcourt Avenue](https://www.openstreetmap.org/?mlat=36.13730&mlon=-86.81106#map=19/36.13730/-86.81106) | stop, side street | N 1, S 1, W 1 stops | rule |  |
| [Natchez Trace / Blakemore Avenue](https://www.openstreetmap.org/?mlat=36.13811&mlon=-86.81095#map=19/36.13811/-86.81095) | stop, side street | N 1, S 1, E 1 stops | rule |  |
| [Natchez Trace / Childrens Way](https://www.openstreetmap.org/?mlat=36.13959&mlon=-86.81074#map=19/36.13959/-86.81074) | traffic light | N 1, S 1, W 1 | osm |  |
| [Natchez Trace / Fairfax Avenue](https://www.openstreetmap.org/?mlat=36.13512&mlon=-86.81142#map=19/36.13512/-86.81142) | traffic light | S 1, N 1, W 1, E 1 | osm |  |
| [Natchez Trace / Vanderbilt Place](https://www.openstreetmap.org/?mlat=36.14345&mlon=-86.81005#map=19/36.14345/-86.81005) | nothing | N 1, S 1 | rule |  |
| [Park Plaza / 25th Avenue North](https://www.openstreetmap.org/?mlat=36.15415&mlon=-86.81246#map=19/36.15415/-86.81246) | traffic light | NE 1, SW 1, NW 1 | osm |  |
| [Parman Place / 25th Avenue North](https://www.openstreetmap.org/?mlat=36.15335&mlon=-86.81227#map=19/36.15335/-86.81227) | stop, side street | W 1 stops, S 1, N 1 | rule |  |
| [Parman Place](https://www.openstreetmap.org/?mlat=36.15327&mlon=-86.81116#map=19/36.15327/-86.81116) | stop, side street | N 1 stops, E 1, W 1 | rule |  |
| [Parthenon Avenue / 28th Avenue North](https://www.openstreetmap.org/?mlat=36.14863&mlon=-86.81511#map=19/36.14863/-86.81511) | stop, side street | NE 2, NW 1 stops | rule |  |
| [Parthenon Avenue / 29th Avenue North](https://www.openstreetmap.org/?mlat=36.14818&mlon=-86.81593#map=19/36.14818/-86.81593) | stop, side street | NW 1 stops, E 1 | rule |  |
| [Parthenon Avenue / Long Boulevard](https://www.openstreetmap.org/?mlat=36.14488&mlon=-86.82007#map=19/36.14488/-86.82007) | stop, side street | E 1 stops, NE 1, SW 1 | rule |  |
| [Patterson Street / Leslie Avenue](https://www.openstreetmap.org/?mlat=36.15191&mlon=-86.80955#map=19/36.15191/-86.80955) | stop, side street | SW 2, SE 1 stops, NE 1 | rule |  |
| [Pierce Avenue / 24th Avenue South](https://www.openstreetmap.org/?mlat=36.14009&mlon=-86.80513#map=19/36.14009/-86.80513) | traffic light | W 1, S 1, N 1 | osm |  |
| [Pierce Avenue / Medical Center Drive](https://www.openstreetmap.org/?mlat=36.13973&mlon=-86.80165#map=19/36.13973/-86.80165) | stop, all ways | W 1, E 1, S 1, N 1 | osm, rule |  |
| [Portland Avenue / 18th Avenue South](https://www.openstreetmap.org/?mlat=36.13301&mlon=-86.79725#map=19/36.13301/-86.79725) | stop, all ways | W 1, S 1, E 1, N 1 | aerial | Portland Avenue / 18th Avenue South: stop bars on all arms |
| [Poston Avenue / 28th Avenue North](https://www.openstreetmap.org/?mlat=36.14625&mlon=-86.81328#map=19/36.14625/-86.81328) | stop, all ways | NE 1, SW 1, SE 1, NW 1 | rule |  |
| [Rep. John Lewis Way North / Commerce Street](https://www.openstreetmap.org/?mlat=36.16182&mlon=-86.77930#map=19/36.16182/-86.77930) | traffic light | NW 2, E 1 (1 left), SW 1 (1 left) | osm |  |
| [Rep. John Lewis Way North](https://www.openstreetmap.org/?mlat=36.16124&mlon=-86.77893#map=19/36.16124/-86.77893) | stop, side street | SE 2, NW 2, NE 1, SW 1 | rule |  |
| [Rep. John Lewis Way South / outside of tower](https://www.openstreetmap.org/?mlat=36.16012&mlon=-86.77824#map=19/36.16012/-86.77824) | stop, side street | S 2, NW 1, E 1 | rule |  |
| [Vanderbilt Place](https://www.openstreetmap.org/?mlat=36.14131&mlon=-86.81438#map=19/36.14131/-86.81438) | traffic light | NE 1, SW 1 | city |  |
| [Wedgewood Avenue / 17th Avenue South / Magnolia Boulevard](https://www.openstreetmap.org/?mlat=36.13687&mlon=-86.79575#map=19/36.13687/-86.79575) | traffic light | SE 2, NW 2 (1 left), S 2 | city, osm |  |
| [Wedgewood Avenue / 18th Avenue South](https://www.openstreetmap.org/?mlat=36.13719&mlon=-86.79692#map=19/36.13719/-86.79692) | stop, side street | W 2, E 2, N 1 stops, S 1 stops | rule |  |
| [Wedgewood Avenue / 19th Avenue South](https://www.openstreetmap.org/?mlat=36.13732&mlon=-86.79816#map=19/36.13732/-86.79816) | stop, side street | W 2, E 2, N 1 stops, S 1 stops | rule |  |
| [West End Avenue / 17th Avenue South / 17th Avenue North](https://www.openstreetmap.org/?mlat=36.15380&mlon=-86.79440#map=19/36.15380/-86.79440) | traffic light | SW 4 (1 left), NE 4 (1 left), NW 1, SE 1 | osm |  |
| [West End Avenue / 18th Avenue North / 18th Avenue South](https://www.openstreetmap.org/?mlat=36.15302&mlon=-86.79599#map=19/36.15302/-86.79599) | traffic light | NE 3 (1 left), SW 3 (1 left), SE 2 (1 left), NW 1 | osm |  |
| [West End Avenue / 19th Avenue North / 19th Avenue South](https://www.openstreetmap.org/?mlat=36.15231&mlon=-86.79744#map=19/36.15231/-86.79744) | traffic light | NE 4 (1 left), SW 4 (1 left), SE 1, NW 1 | osm |  |
| [West End Avenue / 20th Avenue North / 20th Avenue South](https://www.openstreetmap.org/?mlat=36.15138&mlon=-86.79934#map=19/36.15138/-86.79934) | traffic light | NE 4 (1 left), SW 2, NW 3 | city, osm |  |
| [West End Avenue / 21st Avenue North](https://www.openstreetmap.org/?mlat=36.15046&mlon=-86.80120#map=19/36.15046/-86.80120) | traffic light | NE 3, SW 3 (1 left), SE 3 | city, osm |  |
| [West End Avenue / 23rd Avenue North](https://www.openstreetmap.org/?mlat=36.14883&mlon=-86.80456#map=19/36.14883/-86.80456) | traffic light | SW 3 (1 left), NE 3 (1 left), SE 1 | city, osm |  |
| [West End Avenue / 24th Avenue North](https://www.openstreetmap.org/?mlat=36.14790&mlon=-86.80646#map=19/36.14790/-86.80646) | traffic light | NE 4 (1 left), SW 3 (1 left), SE 1 | city, osm |  |
| [West End Avenue / 25th Avenue South](https://www.openstreetmap.org/?mlat=36.14686&mlon=-86.80861#map=19/36.14686/-86.80861) | traffic light | NE 3, SW 4 (1 left), NW 3 (2 left) | city, osm |  |
| [West End Avenue / 27th Avenue North](https://www.openstreetmap.org/?mlat=36.14550&mlon=-86.81146#map=19/36.14550/-86.81146) | stop, side street | SW 4 (1 left), NE 4 (1 left), SE 1 stops | rule |  |
| [West End Avenue / 28th Avenue North](https://www.openstreetmap.org/?mlat=36.14507&mlon=-86.81235#map=19/36.14507/-86.81235) | stop, side street | NE 3 (1 left), SW 3, SE 1 stops | rule |  |
| [West End Avenue / 28th Avenue South](https://www.openstreetmap.org/?mlat=36.14527&mlon=-86.81193#map=19/36.14527/-86.81193) | traffic light | SW 4 (1 left), NE 3 (1 left), NW 1 | city, osm |  |
| [West End Avenue / 29th Avenue North](https://www.openstreetmap.org/?mlat=36.14456&mlon=-86.81319#map=19/36.14456/-86.81319) | traffic light | NE 3 (1 left), SW 4 (1 left), SE 1 | city, osm |  |
| [West End Avenue / 29th Avenue South](https://www.openstreetmap.org/?mlat=36.14417&mlon=-86.81366#map=19/36.14417/-86.81366) | stop, side street | NE 4 (1 left), SW 4 (1 left), NW 1 stops | rule |  |
| [West End Avenue / 30th Avenue North](https://www.openstreetmap.org/?mlat=36.14370&mlon=-86.81419#map=19/36.14370/-86.81419) | stop, side street | SW 4 (1 left), NE 4 (1 left), SE 1 stops | rule |  |
| [West End Avenue / Louise Avenue](https://www.openstreetmap.org/?mlat=36.14937&mlon=-86.80345#map=19/36.14937/-86.80345) | stop, side street | NE 3, SW 3, SE 1 stops | rule |  |
| [West End Avenue / Lyle Avenue](https://www.openstreetmap.org/?mlat=36.15184&mlon=-86.79840#map=19/36.15184/-86.79840) | stop, side street | NE 4 (1 left), SW 4 (1 left), NW 1 stops | rule |  |
| [West End Avenue / Natchez Trace](https://www.openstreetmap.org/?mlat=36.14630&mlon=-86.80978#map=19/36.14630/-86.80978) | traffic light | SW 4 (1 left), NE 4 (1 left), N 1 | city, osm |  |

## Streets

Lanes are each way. Limits marked * are the usual one for that kind of street, not a posted one, and get no sign. Cars a day is the state's count.
The map also has 1243 unnamed roads (parking lanes, alleys and driveways), which have no controls or signs.

| Street | Pieces | Lanes | Limit (mph) | Cars a day |
|---|---|---|---|---|
| 10th Avenue North | 3 | 1+1, 1+2 | 30* |  |
| 10th Avenue South | 2 | 1+1 | 25* |  |
| 11th Avenue North | 2 | 1+1, 1+2 | 30* |  |
| 11th Avenue South | 1 | 1+1 | 30* |  |
| 12th Avenue North | 1 | 1+1 | 25* |  |
| 12th Avenue South | 1 | 1+1+turn | 30* |  |
| 13th Avenue South | 3 | one-way 3, one-way 4, one-way 2 | 35*, 30* |  |
| 14th Avenue North | 2 | one-way 3, one-way 4 | 35* |  |
| 14th Avenue South | 3 | one-way 4, one-way 3 | 35*, 30* |  |
| 15th Avenue North | 1 | 1+1 | 25* |  |
| 16th Avenue North | 2 | 1+1 | 25* |  |
| 16th Avenue South | 5 | one-way 3, one-way 2 | 30*, 25* | 7948 |
| 17th Avenue North | 2 | 1+1 | 25* |  |
| 17th Avenue South | 5 | one-way 2, 1+1, one-way 3 | 35, 25* | 6205 |
| 18th Avenue North | 3 | 1+1+turn | 30* |  |
| 18th Avenue South | 5 | 1+1 | 25*, 25, 30* | 10825 |
| 19th Avenue North | 1 | 1+1 | 25* |  |
| 19th Avenue South | 6 | 1+1 | 25*, 10* | 694 |
| 1st Avenue North | 3 | 1+1, 2+2 | 25* |  |
| 1st Avenue South | 4 | 1+2, 1+1+turn | 35* |  |
| 20th Avenue North | 2 | one-way 3 | 30* | 5616 |
| 20th Avenue South | 8 | 1+1, one-way 3 | 25*, 30*, 25 | 5616 |
| 21st Avenue North | 2 | one-way 3 | 30* | 5201 |
| 21st Avenue South | 27 | 2+2, one-way 2, 2+3, one-way 3, 3+3 | 35*, 30* | 32022 |
| 23rd Avenue North | 12 | 1+1, 1+2, 1+3, 2+2 | 30* | 4149 |
| 23rd Avenue South | 2 | 1+1 | 25*, 10* | 5256 |
| 24th Avenue North | 2 | 1+1 | 25* | 1040 |
| 24th Avenue South | 6 | 1+1 | 25*, 10* | 7607 |
| 25th Avenue | 1 | 2+3 | 25* | 3242 |
| 25th Avenue North | 5 | 2+2, 1+2, 1+1, 2+3 | 25*, 35 | 3242 |
| 25th Avenue South | 6 | 1+1, 1+3 | 25* | 5749 |
| 26th Avenue North | 1 | 1+1 | 25* | 321 |
| 26th Avenue South | 3 | 1+1 | 25* | 3723 |
| 27th Avenue North | 3 | 1+1 | 25* | 633 |
| 28th Avenue | 2 | 1+2, 2+2 | 30* | 13845 |
| 28th Avenue North | 7 | 1+1+turn, 1+1, 2+2, 2+3 | 30*, 25* | 15484 |
| 28th Avenue South | 2 | 1+1 | 25* | 4350 |
| 29th Avenue North | 2 | 1+1 | 25* | 2058 |
| 29th Avenue South | 1 | 1+1 | 25* | 1293 |
| 2nd Avenue North | 2 | one-way 2 | 30* |  |
| 2nd Avenue South | 2 | one-way 2 | 30* |  |
| 30th Avenue North | 2 | 1+1 | 25* | 289 |
| 30th Avenue South | 1 | 1+1 | 25* | 542 |
| 31st Avenue North | 12 | one-way 2, 1+1+turn, one-way 3, 1+2 | 30* | 13845 |
| 31st Avenue South | 2 | 1+1+turn, 2+3 | 30* | 23323 |
| 3rd Avenue North | 3 | 1+1+turn, 1+2 | 30* |  |
| 3rd Avenue South | 1 | 1+1+turn | 25* |  |
| 4th Avenue North | 3 | one-way 2, one-way 3 | 30* |  |
| 4th Avenue South | 2 | 1+1, 2+2 | 30* |  |
| 6th Avenue South | 2 | 2+2, 1+2 | 30* |  |
| 7th Avenue North | 1 | 1+1+turn | 25* |  |
| 7th Avenue South | 1 | 1+1+turn | 25* |  |
| 8th Avenue South | 7 | 2+3, 2+2+turn, 2+2 | 35 |  |
| 9th Avenue North | 3 | 1+2, 1+1 | 30* |  |
| 9th Avenue South | 3 | 1+1 | 25* |  |
| Acklen Avenue | 7 | 1+1 | 25, 25* | 1203 |
| Acklen Circle | 1 | 1+1 | 25* |  |
| Adelicia Street | 1 | 1+1 | 25* | 60 |
| Appleton Place | 1 | one-way 2 | 25* |  |
| Avoca Street | 1 | 1+1 | 25* | 669 |
| Barton Avenue | 1 | 1+1 | 25* | 255 |
| Belcourt Avenue | 4 | 1+1 | 25* | 436 |
| Bellwood Street | 1 | 1+1 | 25* | 1106 |
| Belmont Boulevard | 1 | 1+1 | 25 | 1203 |
| Blakemore Avenue | 10 | 2+3, 1+1, 2+2+turn, 2+4 | 30*, 25*, 35 | 23323 |
| Brandau Place | 1 | 1+1 | 25* | 458 |
| Broadway | 49 | 1+1+turn, 1+1, 1+3, 2+2, 2+3, 3+4, 3+3, 3+3+turn, 2+2+turn | 35* | 11738 |
| Burch Avenue | 1 | 1+1 | 25* | 1239 |
| C1TY Boulevard | 1 | 1+1 | 25 |  |
| Calhoun Avenue | 2 | 1+1 | 25* | 32 |
| Capers Avenue | 3 | 1+1 | 25*, 10* | 80 |
| Charlotte Avenue | 7 | 2+3+turn, 2+2, 2+3 | 45, 40 | 26936 |
| Chet Atkins Place | 2 | 1+1 | 25* | 848 |
| Childrens Way | 2 | 1+1 | 25* | 2217 |
| Church Street | 1 | 1+1+turn | 30* |  |
| Comers Alley | 1 | 1+1 | 25* |  |
| Commerce Street | 12 | 1+1, 1+2, 1+1+turn | 30* |  |
| Convent Place | 2 | one-way 2 | 25* | 112 |
| Division Street | 6 | 1+1+turn, 1+1, one-way 3, one-way 2, 1+2 | 30* | 7529 |
| Dorothy Place | 1 | 1+1 | 25* | 20 |
| Downtown Loop | 2 | one-way 3 | 55* |  |
| Dudley Avenue | 1 | 1+1 | 10* |  |
| Edgehill Avenue | 3 | 1+2, 1+1 | 30* | 4953 |
| Elliston Place | 5 | 1+1+turn, one-way 2, 1+3 | 35 | 20974 |
| Exchange Lane | 1 | 1+1 | 25* |  |
| Fairfax Avenue | 3 | 1+1 | 25* | 338 |
| Felicia Street | 2 | 1+1 | 25* | 45 |
| Garland Avenue | 3 | 1+1, one-way 2 | 25* | 13028 |
| George L Davis Boulevard | 3 | one-way 3, one-way 4 | 35* |  |
| Grand Avenue | 1 | 1+1 | 25* | 763 |
| Grundy Street | 2 | 1+1 | 25* |  |
| Hayes Street | 5 | 1+1 | 25* | 263 |
| Hedrick Street | 1 | 1+1 | 25* | 103 |
| Highland Avenue | 2 | 1+1 | 25* | 4350 |
| Hillside Drive | 1 | 1+1 | 25* | 255 |
| Horton Avenue | 1 | 1+1 | 25* | 897 |
| Kensington Place | 2 | 1+1 | 25* | 3723 |
| Kirkland Esplanade Circle | 2 | one-way 1 | 10* |  |
| Leslie Avenue | 2 | 1+1 | 25* | 1324 |
| Long Boulevard | 1 | 1+1 | 25* | 1239 |
| Louise Avenue | 1 | 1+1 | 25* | 397 |
| Lyle Avenue | 1 | 1+1 | 25* | 588 |
| Magnolia Boulevard | 8 | one-way 2, one-way 3 | 35, 30* | 7948 |
| Magnolia Circle | 1 | one-way 2 | 25* |  |
| McGavock Street | 7 | 1+1, one-way 2 | 25* |  |
| Medical Center Drive | 3 | one-way 2, 1+1 | 25* | 4027 |
| Murphy Avenue | 1 | 1+1 | 25* | 1216 |
| Music Square West | 1 | one-way 2 | 30* |  |
| Natchez Trace | 6 | 1+1 | 35 | 3561 |
| Overlook Drive | 1 | 1+1 | 25* | 195 |
| Park Plaza | 1 | 1+1 | 25* | 3278 |
| Park View Place | 1 | one-way 2 | 25* | 1026 |
| Parman Place | 1 | 1+1 | 25* | 419 |
| Parthenon Avenue | 2 | one-way 2, 1+1 | 25* | 2502 |
| Patterson Street | 4 | one-way 2, one-way 1, 1+1 | 25* | 1235 |
| Pierce Avenue | 1 | 1+1 | 25* | 9574 |
| Platform Way | 1 | 1+1 | 25* |  |
| Porter Street | 1 | 1+1 | 25* |  |
| Portland Avenue | 4 | 1+1 | 25*, 25 | 10825 |
| Poston Avenue | 1 | 1+1 | 25* | 1156 |
| Printers Alley | 1 | 1+1 | 25* |  |
| Reidhurst Avenue | 1 | 1+1 | 25* | 438 |
| Rep. John Lewis Way North | 2 | 1+1, 1+2 | 30* |  |
| Rep. John Lewis Way South | 2 | 1+1 | 30* |  |
| Rosa L Parks Boulevard | 3 | 1+2, 2+3 | 35 |  |
| Roy Acuff Place | 1 | 1+1 | 25* | 638 |
| Ryman Alley | 1 | one-way 1 | 10* |  |
| Scarritt Place | 1 | 1+1 | 25* | 458 |
| Stevenson Center Lane | 1 | 1+1 | 10* |  |
| Terrace Place | 1 | 1+1 | 25* | 892 |
| TriStar Centennial Medical Center - Physicans Park | 3 | one-way 1 | 10* |  |
| Vanderbilt Place | 3 | one-way 2, 1+1 | 25* | 20155 |
| Village at Vandy | 1 | 1+1 | 25* | 164 |
| Vivien Thomas Way | 1 | 1+1 | 25* |  |
| Wedgewood Avenue | 5 | 2+2, 1+1+turn, 2+3 | 35, 30* | 23323 |
| Wellington Avenue | 1 | 1+1 | 10* |  |
| West End Avenue | 44 | 2+3+turn, 4+4, 3+3, 3+4, 3+5, 3+3+turn, 2+4, 2+3, 2+2+turn | 30, 40, 35* | 40312 |
