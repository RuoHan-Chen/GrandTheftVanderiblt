import { toLocal } from "../../../shared/coords";
import { gridPoint } from "../../../shared/grid";
import type { View } from "../views";

// Greek row west block. Eye-level views stand at the Street View pano positions saved in data/reference/greek-west
// and look along the same heading. Birds-eye views circle each house from the south-east and north-west.
const pano = (angle: string, lat: number, lon: number, heading: number, aim = 4, reach = 20): View => {
  const { x, z } = toLocal({ lat, lon });
  const h = heading * Math.PI / 180;
  return { name: `fit-greek-west-${angle}`, pos: [x, 2.5, z], target: [x + reach * Math.sin(h), aim, z + reach * Math.cos(h)] };
};
const bird = (angle: string, lat: number, lon: number, dx: number, dz: number, y = 35): View => {
  const { x, z } = toLocal({ lat, lon });
  return { name: `fit-greek-west-${angle}`, pos: [x + dx, y, z + dz], target: [x, 4, z] };
};
// Grid-registered Alpha Tau Omega comparison cameras. u/w are the building-fit coordinates; the front is the high-w end.
const atoWorld = (u: number, w: number): { x: number; z: number } => {
  const [x, z] = gridPoint(58.5, u, w);
  return { x, z };
};
const atoView = (angle: string, cu: number, cw: number, tu: number, tw: number, y = 2.3, aim = 2.1): View => {
  const c = atoWorld(cu, cw), t = atoWorld(tu, tw);
  return { name: `fit-greek-west-ato-${angle}`, pos: [c.x, y, c.z], target: [t.x, aim, t.z] };
};
const block = toLocal({ lat: 36.14610, lon: -86.80735 });

export const GREEK_WEST_VIEWS: View[] = [
  pano("sae-front", 36.1461269, -86.8076675, 245, 6, 30),
  pano("sae-southeast", 36.1458482, -86.8077611, 300, 6),
  pano("ato-west", 36.1462816, -86.8077849, 75, 3),
  { name: "fit-greek-west-ato-entry", pos: [-442.8, 2.8, -224.79], target: [-431.63, 1.9, -217.94] },
  { name: "fit-greek-west-ato-rear", pos: [-412.48, 2.3, -201.16], target: [-413.77, 1.8, -209.58] },
  pano("ato-south", 36.1460105, -86.8073541, 330, 3),
  atoView("front-close", -469.8, -12.0, -469.8, -25.4, 2.2, 1.9),
  atoView("entry-oblique", -459.0, -12.5, -470.0, -26.0, 2.4, 2.0),
  atoView("street-long", -496.0, -37.5, -480.5, -37.0, 2.5, 2.0),
  atoView("side-patio", -493.0, -22.0, -480.0, -33.5, 2.5, 1.8),
  { name: "fit-greek-west-ato-roof-top", pos: [atoWorld(-472.1, -37.5).x + 0.4, 32, atoWorld(-472.1, -37.5).z + 0.4], target: [atoWorld(-472.1, -37.5).x, 4, atoWorld(-472.1, -37.5).z] },
  pano("kkg-south", 36.1461179, -86.8071297, 345, 4, 25),
  pano("kkg-southeast", 36.1462172, -86.8069319, 290, 4, 25),
  pano("pika-front", 36.1457362, -86.8073766, 75, 5),
  pano("pika-north", 36.1460722, -86.807224, 160, 4, 25),
  pano("zbt-north", 36.1462172, -86.8069319, 180, 4),
  { name: "fit-greek-west-mcs-front", pos: [-370.05, 2.5, -226.76], target: [-348.7, 2.2, -234.8] },
  { name: "fit-greek-west-mcs-entry", pos: [-360.61, 2.45, -226.85], target: [-353.85, 1.8, -233.0] },
  { name: "fit-greek-west-mcs-rear", pos: [-329.89, 2.25, -265.49], target: [-333.57, 1.75, -259.88] },
  { name: "fit-greek-west-mcs-roof", pos: [-341.81, 64, -242.42], target: [-341.81, 0, -242.92] },
  bird("sae-bird", 36.14598, -86.807977, 35, -30),
  bird("sae-rear", 36.14598, -86.807977, -38, 8, 26),
  bird("ato-bird", 36.146272, -86.807497, -35, -25, 30),
  { name: "fit-greek-west-ato-roof", pos: [-422.104, 68, -214.224], target: [-422.104, 0, -214.724] },
  bird("kkg-bird", 36.14635, -86.807208, 30, -30, 30),
  bird("pika-bird", 36.145821, -86.807183, -35, -20, 30),
  bird("zbt-bird", 36.145892, -86.806822, -25, 35, 30),
  pano("pdt-lattice", 36.1456270, -86.8074550, 55, 3, 25), // low south oblique across the lattice retaining wall frontage
  pano("pdt-inside-block", 36.1459950, -86.8070050, 225, 4, 30), // inside-block northeast oblique toward the rear/portico edge, matching the Hustler angle
  { name: "fit-greek-west-block-top", pos: [block.x, 110, block.z + 0.5], target: [block.x, 0, block.z] },
];
