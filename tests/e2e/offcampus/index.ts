import { BETA_THETA_PI_VIEWS } from "./beta-theta-pi";
import { KAPPA_DELTA_VIEWS } from "./kappa-delta";
import { TRI_DELTA_VIEWS } from "./tri-delta";
import type { View } from "../views";
import { HILLSBORO_ROW_VIEWS } from "./hillsboro-row";
import { PANCAKE_BELCOURT_VIEWS } from "./pancake-belcourt";
import { MIDTOWN_STRIP_VIEWS } from "./midtown-strip";
import { WESTEND_STRIP_VIEWS } from "./westend-strip";
import { TOWERS_WESTEND_VIEWS } from "./towers-westend";
import { TOWERS_ELLISTON_VIEWS } from "./towers-elliston";
import { TOWERS_LOEWS_VIEWS } from "./towers-loews";
import { TOWERS_MIDTOWN_VIEWS } from "./towers-midtown";
import { GREEK_WEST_VIEWS } from "./greek-west";
import { GREEK_MID_VIEWS } from "./greek-mid";
import { GREEK_VANDY_VIEWS } from "./greek-vandy";
import { GREEK_NORTH_VIEWS } from "./greek-north";
import { GREEK_EAST_VIEWS } from "./greek-east";

export const OFFCAMPUS_VIEWS: View[] = [...GREEK_WEST_VIEWS, ...GREEK_MID_VIEWS, ...GREEK_VANDY_VIEWS, ...GREEK_NORTH_VIEWS, ...BETA_THETA_PI_VIEWS, ...KAPPA_DELTA_VIEWS, ...TRI_DELTA_VIEWS, ...GREEK_EAST_VIEWS, ...TOWERS_WESTEND_VIEWS, ...TOWERS_ELLISTON_VIEWS, ...TOWERS_LOEWS_VIEWS, ...TOWERS_MIDTOWN_VIEWS, ...HILLSBORO_ROW_VIEWS, ...PANCAKE_BELCOURT_VIEWS, ...MIDTOWN_STRIP_VIEWS, ...WESTEND_STRIP_VIEWS];
