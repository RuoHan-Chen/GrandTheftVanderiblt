import { toLocal } from "../../../shared/coords";
import type { View } from "../views";

// Greek row south-west end (Sigma Chi, Chi Omega, Alpha Chi Omega, Alpha Delta Pi) on Vanderbilt Pl. Eye-level views stand at
// the Street View pano positions saved in data/reference/greek-north and look along the same heading.
const pano = (angle: string, lat: number, lon: number, heading: number, aim = 4, reach = 25): View => {
  const { x, z } = toLocal({ lat, lon });
  const h = heading * Math.PI / 180;
  return { name: `fit-greek-north-${angle}`, pos: [x, 2.5, z], target: [x + reach * Math.sin(h), aim, z + reach * Math.cos(h)] };
};
const row = toLocal({ lat: 36.14541, lon: -86.80635 }); // middle of the block

export const GREEK_NORTH_VIEWS: View[] = [
  pano("sigmachi-corner", 36.1449351, -86.8067817, 20),
  pano("sigmachi-west", 36.145183, -86.8069664, 60, 3, 15),
  pano("sigmachi-front", 36.1450385, -86.806474, 315),
  { name: "fit-greek-north-chiomega-entry-close", pos: [-318.63, 2.2, -331.07], target: [-320.30, 3.6, -321.60] },
  { name: "fit-greek-north-chiomega-rear-close", pos: [-337.52, 2.2, -299.26], target: [-329.66, 3.0, -306.22] },
  pano("chiomega-front", 36.1451291, -86.8062946, 330),
  { name: "fit-greek-north-chiomega-bird-front", pos: [row.x + 13, 38, row.z - 45], target: [row.x, 3, row.z] },
  pano("chiomega-rear", 36.1457155, -86.8065386, 164, 4, 28),
  pano("chiomega-rear-north", 36.1457674, -86.8064255, 179, 4, 28),
  pano("chiomega-sigmachi", 36.1451291, -86.8062946, 310),
  { name: "fit-greek-north-chiomega-bird-top", pos: [row.x, 42, row.z + 0.5], target: [row.x, 0, row.z] },
  pano("axo-front", 36.1452708, -86.8060095, 335),
  pano("axo-east", 36.1452243, -86.8061049, 22, 4, 30),
  { name: "fit-greek-north-axo-close", pos: [-290.5, 2.4, -322.0], target: [-296.0, 4.0, -309.0] },
  { name: "fit-greek-north-axo-roof", pos: [-295.0, 30, -318.0], target: [-297.0, 2, -305.0] },
  pano("adpi-front", 36.145365, -86.8058193, 330),
  { name: "fit-greek-north-adpi-entry-close", pos: [-275.1, 2.2, -307.0], target: [-279.0, 3.0, -292.6] },
  pano("adpi-east", 36.1455067, -86.8055313, 285, 4, 40),
  { name: "fit-greek-north-adpi-roof-close", pos: [-278.5, 22, -292.5], target: [-278.5, 0, -293.0] },
  { name: "fit-greek-north-bird-front", pos: [row.x + 20, 45, row.z - 60], target: [row.x, 3, row.z] },
  { name: "fit-greek-north-bird-top", pos: [row.x, 110, row.z + 0.5], target: [row.x, 0, row.z] },
];
