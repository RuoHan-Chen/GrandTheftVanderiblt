# Phase 3 Photo Inventory (Paused)

Status: **Paused** per John's instruction ("nevermind fade the geometry test stuff for now"). No Phase 3 specs, builder briefs, or builder runs were created.

## Frat-House Zip Inventory (7 archives, 6 unique houses)

| House | Archive(s) | Images | Aerials | Geotag CSV | EXIF GPS | Views Covered | Coverage Verdict |
|---|---|---:|---|---|---|---|---|
| **Kappa Sigma** | `ksig-user-and-aerial-images-geotagged.zip` | 9 | 2 Google Earth (top-down + oblique; target coords only, not camera GPS) | `metadata.csv` (camera lat/lon + headings) | 7/9 phone photos | Top-down roof/plan, 3D oblique, east/front facade (3 angles: brick gable + white stucco upper + arched brick loggia + stair tower), north wing (2 angles), south alley (1 angle); west rear from aerials only | **Strongest** (full roof/plan + 3 ground sides) |
| **Kappa Kappa Gamma** | `kkg-house-images-geotagged.zip` (`kkg-user-and-aerial-images-geotagged.zip` is an exact 8-image subset missing 1 low-res 265x199 web blog photo) | 9 unique (8 in user+aerial zip) | 2 Google Earth (top-down + oblique; partial summer tree canopy) | `metadata.csv` (camera lat/lon + headings) | 6/9 phone photos | Top-down + oblique, south front (1-story ranch/gable + recessed porch), north rear (2-story daylight basement + French doors + pergola), east side, west/NW covered exterior stairs | **Strong** (all 4 ground sides leaf-off + aerials) |
| **Lambda Chi Alpha** | `lambda-chi-alpha-individual-images.zip` | 6 | None in zip (oblique roof also visible in bottom of `ksig-002`) | None | 6/6 phone photos | Front twin parapet gables + central 1-story entry portico, right side, left side, rear courtyard + 1-story annexes | **Good** (all 4 sides clear and symmetric, no dedicated aerial) |
| **Kappa Alpha Order** | `kappa-alpha-order-individual-images.zip` | 13 | None | None | 13/13 phone photos | All 4 sides (1-story Greek-Revival front portico + 2-story gray rear addition and courtyard) | **Moderate** (good ground coverage, complex multi-gable roof with no aerial) |
| **Kappa Delta** | `kappa-delta-images.zip` | 11 | None | None | 11/11 phone photos | Front twin-gable arched entry, left/right sides, rear 2-story curved rotunda + exterior covered stairs | **Moderate** (good ground coverage, complex geometry with no aerial) |
| **Kappa Alpha Theta** | `kappa-alpha-theta-individual-images.zip` | 9 (2 show adjacent lawn/building) | None | None | 9/9 phone photos | Front tan-brick facade + central columned portico and 1 side wall; rear not covered | **Partial** (missing rear + aerial) |

## Repo Cross-Check Notes (Observed Before Pause)

- Existing hand-built specs in `shared/offcampus/greek-east.ts` (Kappa Sigma, Lambda Chi Alpha) and `shared/offcampus/greek-west.ts` (Kappa Kappa Gamma) scored 64, 51, and 74 out of 100 respectively in `docs/fit-reports/greek-east.md` and `docs/fit-reports/greek-west.md` (below the 90 pass bar), confirming these houses as real agent failure cases.
- Raw extracted zip images and contact sheets remain local only under gitignored `experiments/geometry-tests/artifacts/`.
