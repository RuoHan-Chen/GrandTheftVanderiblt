// Every interior written as a plan. Adding one here puts it in the game and under the shared checks.
import type { InteriorPlan } from "../interiorPlan";
import { CHAFFIN_FLATS } from "./chaffin";
import { CHAFFIN_TOWNHOUSES } from "./chaffinTown";
import { COOK_OUT_INTERIOR } from "./cookOut";
import { ESB_INTERIOR } from "./esb";
import { FEATHERINGILL_INTERIOR } from "./featheringill";
import { MEMORIAL_INTERIOR } from "./memorial";
import { STEVENSON_INTERIOR } from "./stevenson";

export const INTERIOR_PLANS: readonly InteriorPlan[] = [...CHAFFIN_FLATS, ...CHAFFIN_TOWNHOUSES, COOK_OUT_INTERIOR, FEATHERINGILL_INTERIOR, MEMORIAL_INTERIOR, STEVENSON_INTERIOR, ESB_INTERIOR];
