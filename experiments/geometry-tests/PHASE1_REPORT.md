# Phase 1 Report: Grader Build and Error-Injection Validation

**Track:** Automated tests leveraging feed-forward geometry transformers (VGGT, VGGT-Omega)
**Date:** 2026-12-21
**Budget used:** 0 builder-agent runs, 0 GPU runs, 0 external API spend
**Stop-rule verdict:** **CONTINUE** (part-level tests catch **16/16 = 100%** of injected errors vs **12/16 = 75%** for the distance report and **5/16 = 31.3%** for the picture-judging baseline, with **0/3** false failures on correct models)

---

## 1. What Was Built

All code lives inside `experiments/geometry-tests/` in `RuoHan-Chen/GrandTheftVanderiblt` (zero game files touched). Phase 0 report, schemas, and examples were carried over here, plus a new `schemas/hidden.schema.json`.

- **Grader (`src/geometry_tests/grader.py`, `geometry.py`):** Evaluates `model.glb` + `parts.json` strictly from world-space `.glb` vertices across visible checks `C1`-`C11` and hidden checks `C12a`-`C12d`.
- **Three feedback arms (`format_feedback`):**
  - `none`: empty feedback.
  - `distance_report`: top-5 worst parts by 3D centroid distance + direction vector `(dx, dy, dz)` + overall surface Chamfer (never leaks hidden checks).
  - `part_tests`: full `C1`-`C11` pass/fail checklist with expected vs measured diagnostics (never leaks hidden checks).
- **Keep-only-if-better gate (`src/geometry_tests/gate.py`):** Keeps a revision only if `passed_checks > best_passed` (tie-break by lower total normalized error); accepts only when all visible checks pass; enforces `max_attempts` (default 8).
- **Hand-built correct pilot models (`src/geometry_tests/builders.py`):**
  1. `pilot_box_building` (large building, flat roof, 10 m x 6.2 m x 8 m, 1 front door + 3 front windows + 2 right windows)
  2. `pilot_gable_house` (large building, gable roof along X, eave 6.0 m / ridge 8.5 m, 1 door + 5 windows)
  3. `generic_table` (small generic object, 1.2 m x 0.75 m x 0.7 m, tabletop + 4 symmetric legs)
- **Picture-judging baseline (`src/geometry_tests/image_judge.py`):** Exact z-buffered 4-view orthographic renderer (`front_+Z`, `right_+X`, `oblique_fr`, `oblique_bl`, auto-framed camera) + normalized mean absolute RGB diff (`threshold = 0.015`).
  *Caveat:* `secret:personal:LLM_API_KEY` returned `401 Unauthorized` on `api.openai.com`, so no live VLM API call could run on this VM. The picture-judge column below is a deterministic auto-framed 4-view image-difference proxy, not a live VLM.
- **Schema and unit test suite (`tests/test_geometry_tests.py`):** Validates all example `*.spec.json`, `*.hidden.json`, and generated `*.parts.json` files against Draft-7 JSON Schemas, verifies zero false failures, error catching, gate behavior, anti-leakage, and CLI exit codes.

---

## 2. Headline Results

### 2.1 False failures on correct models (3 hand-built pilots)

| Correct pilot model | Part-level tests (`C1`-`C11`) | Hidden checks (`C12`) | Distance report | Picture judge (proxy) |
|---|---|---|---|---|
| `pilot_box_building` | Pass (0 false failures) | Pass (Chamfer `0.076 m`) | Pass (`0.000 m`) | Pass (`0.0000`) |
| `pilot_gable_house` | Pass (0 false failures) | Pass (Chamfer `0.079 m`) | Pass (`0.000 m`) | Pass (`0.0000`) |
| `generic_table` | Pass (0 false failures) | Pass (Chamfer `0.0065 m`) | Pass (`0.000 m`) | Pass (`0.0000`) |
| **Total false failures** | **0 / 3 (0%)** | **0 / 3 (0%)** | **0 / 3 (0%)** | **0 / 3 (0%)** |

*(Note: `C12a` Chamfer on an identical correct mesh is non-zero solely due to finite 20k-point Monte Carlo surface sampling: `0.076 m` on a 10 m building vs `0.15 m` threshold, `0.0065 m` on a 1.2 m table vs `0.02 m` threshold.)*

### 2.2 Catch rates across all 16 injected errors

| Slice | Part-level tests | Distance report (centroid or Chamfer) | Distance report (Chamfer only) | Picture judge (4-view proxy, tol 0.015) |
|---|---|---|---|---|
| **8 core box-building errors (plan list)** | **8 / 8 (100.0%)** | 7 / 8 (87.5%) | 3 / 8 (37.5%) | 2 / 8 (25.0%) |
| **All 10 building errors (+ gable swaps)** | **10 / 10 (100.0%)** | 8 / 10 (80.0%) | 4 / 10 (40.0%) | 3 / 10 (30.0%) |
| **6 generic table errors** | **6 / 6 (100.0%)** | 4 / 6 (66.7%) | 2 / 6 (33.3%) | 2 / 6 (33.3%) |
| **All 16 injected errors** | **16 / 16 (100.0%)** | **12 / 16 (75.0%)** | **6 / 16 (37.5%)** | **5 / 16 (31.3%)** |

### 2.3 Per-error breakdown

| Injected error | Part-level tests | Failing checks | Distance report (centroid / Chamfer) | Picture judge (`max_view_diff`) | Hidden (no-GT / all) |
|---|---|---|---|---|---|
| `box_move_window` (+0.6 m) | Caught | `C6` | Caught (`0.600 m` / `0.0765 m`) | Missed (`0.00133`) | Caught (`C12d`) |
| `box_delete_window` | Caught | `C4`, `C6` | Caught (`2.600 m` / `0.0763 m`) | Missed (`0.00148`) | Caught (`C12d`) |
| `box_add_window` | Caught | `C4`, `C6` | **Missed** (`0.000 m` / `0.0766 m`) | Missed (`0.00163`) | Missed |
| `box_wrong_wall` (+Z -> -Z) | Caught | `C4`, `C6` | Caught (`2.600 m` / `0.0766 m`) | Missed (`0.00284`) | Caught (`C12d`) |
| `box_raise_eave` (+0.8 m) | Caught | `C2`, `C6`, `C7`, `C10` | Caught (`0.800 m` / `0.3202 m`) | Caught (`0.02004`) | GT-only (`C12a`) |
| `box_swap_roof_flat_to_gable` | Caught | `C2`, `C6`, `C7`, `C10` | Caught (`1.150 m` / `0.1696 m`) | Caught (`0.06020`) | GT-only (`C12a`) |
| `box_mirror` (flip X) | Caught | `C4`, `C6` | Caught (`5.349 m` / `0.0777 m`) | Missed (`0.00760`) | Caught (`C12c`) |
| `box_rescale_1.12` (1.12x) | Caught | `C2`, `C3`, `C6`, `C7`, `C10` | Caught (`0.795 m` / `0.5161 m`) | **Missed** (`0.00000`) | Caught (`C12a`, `C12d`) |
| `gable_swap_roof_to_hip` | Caught | `C10` | **Missed** (`0.000 m` / `0.1046 m`) | Missed (`0.00944`) | Missed |
| `gable_swap_roof_to_flat` | Caught | `C2`, `C6`, `C7`, `C10` | Caught (`1.150 m` / `0.1722 m`) | Caught (`0.06020`) | GT-only (`C12a`) |
| `table_move_leg` (+0.08 m) | Caught | `C6`, `C11` | Caught (`0.080 m` / `0.0092 m`) | Caught (`0.01657`) | Caught (`C12d`) |
| `table_delete_leg` | Caught | `C4`, `C6`, `C11` | Caught (`0.540 m` / `0.0172 m`) | Missed (`0.01001`) | Caught (`C12a`, `C12d`) |
| `table_add_leg` | Caught | `C4`, `C6` | **Missed** (`0.000 m` / `0.0169 m`) | Missed (`0.00712`) | GT-only (`C12a`) |
| `table_detach_leg` (5 cm gap) | Caught | `C7`, `C8`, `C11` | **Missed** (`0.025 m` / `0.0065 m`) | Missed (`0.00008`) | Missed |
| `table_raise_top` (+0.10 m) | Caught | `C2`, `C6`, `C8` | Caught (`0.100 m` / `0.0550 m`) | Caught (`0.03213`) | GT-only (`C12a`) |
| `table_rescale_1.15` (1.15x) | Caught | `C2`, `C3`, `C6`, `C7` | Caught (`0.109 m` / `0.0745 m`) | **Missed** (`0.00000`) | Caught (`C12a`, `C12d`) |

**Why part-level tests beat both baselines:**
- **Distance report** misses added parts (`box_add_window`, `table_add_leg`) because nearest-neighbor matching leaves every expected part at `0.0 m` error while one extra small part barely moves surface Chamfer. It misses `gable_swap_roof_to_hip` because both roofs share the exact same AABB and centroid (`0.0 m`) and their Chamfer difference (`0.1046 m`) stays under `0.15 m`. It misses `table_detach_leg` (5 cm gap) because shortening a leg by 5 cm shifts its centroid by only `2.5 cm` (under the `3 cm` position tolerance).
- **Picture judge** is completely blind to uniform `rescale` (`0.00000` pixel diff under auto-framed cameras) and barely registers opening errors (`0.0013`-`0.0028` mean pixel diff) because a single window occupies a tiny fraction of the rendered frame.

---

## 3. Tolerance Sensitivity Sweep

Smallest injected error magnitude caught by part-level tests vs the distance report (full sweep in `results/phase1_summary.json`):

| Object | Mutation | Tested values | Smallest caught (part-level) | First failing check | Smallest caught (distance report) |
|---|---|---|---|---|---|
| `pilot_box_building` | `move_window` (m) | 0.05, 0.10, 0.15, 0.21, 0.30, 0.50 | **0.21 m** | `C6_part_position` | 0.21 m |
| `pilot_box_building` | `raise_eave` (m) | 0.05, 0.15, 0.21, 0.26, 0.40, 0.80 | **0.15 m** | `C7_part_dimensions` | 0.21 m |
| `pilot_box_building` | `rescale` (factor) | 1.01, 1.02, 1.03, 1.05, 1.08, 1.12 | **1.02x (+2%)** | `C2_envelope`, `C7` | 1.05x (+5%) |
| `generic_table` | `move_leg` (m) | 0.01, 0.02, 0.035, 0.05, 0.08 | **0.02 m** | `C11_series_and_symmetry` | 0.035 m |
| `generic_table` | `detach_leg` (m gap) | 0.005, 0.012, 0.025, 0.05 | **0.012 m** | `C8_grounding_and_contact` | **Never** (up to 0.05 m) |
| `generic_table` | `rescale` (factor) | 1.01, 1.02, 1.03, 1.05, 1.10 | **1.02x (+2%)** | `C2_envelope`, `C7` | 1.05x (+5%) |

**Takeaway on tolerance calibration:** Current tolerances are well-calibrated (0% false failures on correct models, sharp cutoffs right at the declared limits: `0.20 m` building position, `0.01 m` small-object contact, `2%` scale). In Phase 2, if SWE-2.1 produces visually accurate models that miss only by a few centimeters on a 10 m building, we have the exact sweep curves to evaluate tightening or loosening without guessing.

---

## 4. Hidden Checks Without a Ground-Truth Mesh (Phases 4-5 Readiness)

| Hidden check | Requires GT `.glb`? | Survives Phases 4-5 (photo-derived specs)? | Caught in Phase 1 |
|---|---|---|---|
| `C12a_unlabeled_mesh_fidelity` (Chamfer / P95) | **Yes** | **No** (no GT mesh from photos) | 8 / 16 |
| `C12b_non_degenerate_parts` (triangles, area, depth) | No | **Yes** | 0 / 16 *(guards against flat/empty gaming)* |
| `C12c_chirality` (asymmetric feature sign) | No | **Yes** | 1 / 16 (`box_mirror`) |
| `C12d_held_out_distances` (pairwise part distances) | No | **Yes** | 7 / 16 |

**Total caught by GT-free hidden checks (`C12b`+`C12c`+`C12d`):** **8 / 16 (50%)**. In Phases 4-5, we can add a fourth GT-free hidden check: **unlabeled silhouette / 2D footprint coverage** against the OSM polygon and LiDAR height envelope (both already available in `GrandTheftVanderiblt`).

---

## 5. Open Questions / Decisions Needed Before Phase 2

1. **Go for Phase 2?** (9 SWE-2.1 builder runs on `pilot_box_building`: 3 arms x 3 runs, max 8 attempts/run, three.js only, exact ACU spend reported.)
2. **Which SWE-2.1 tier** should represent the weak agent in Phase 2? Available modes: `SWE-2.1 Low`, `Medium`, `High`, `Extra High`, `Max` (each in `Preview` or `Ultrafast`). Recommendation: `SWE-2.1 Low (Preview)` or `SWE-2.1 Medium (Preview)` as the weak-agent baseline.
3. **What to do with `vggt-research` PR #7?** Left open and untouched as requested. Recommendation: **close PR #7** without merging once this `GrandTheftVanderiblt` PR is merged, so there is a single source of truth for the track in `GrandTheftVanderiblt/experiments/geometry-tests/`.
4. *(Optional)* **Live VLM picture judge:** If you want a live VLM (e.g. GPT-4o / Claude Vision) run on the rendered Phase 1 PNGs in addition to the deterministic 4-view proxy, a working API key would be needed.
