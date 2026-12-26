# Phase 2 Report: Probe 1 Pilot (SWE-2.1 Medium on Box Building)

**Track:** Automated tests leveraging feed-forward geometry transformers (VGGT, VGGT-Omega)
**Date:** 2026-12-26
**Builder mode:** SWE-2.1 Medium (Preview) (`devin_mode="swe21-medium"`)
**Object:** `pilot_box_building` (two-story flat-roof box building, three.js only)
**Hardware / external tools:** 0 GPU runs, COLMAP skipped, pixel-difference proxy only (no live VLM API key)

---

## 1. Headline Verdict Against Design Doc Rules

- **Phase 2 stop rule ("Stop if: SWE-2.1 never reaches green in any arm"):** **NOT TRIGGERED.** SWE-2.1 Medium reached all-green (`10/10` visible checks and `4/4` hidden checks) in **9 / 9 runs (100%)**, on **attempt 1** of every run.
- **Ceiling-effect finding (important caveat before Phase 3):** Because **Arm 1 (no feedback) reached 3/3 all-green on attempt 1 with `0.000 m` max part centroid error**, Arms 2 and 3 never entered a feedback round and had **zero headroom to demonstrate lift** (`3/3` vs `3/3` vs `3/3`, 1 attempt each, 100% hidden-check pass rate).
- **Why this happened:** `pilot_box_building` consists of 8 axis-aligned boxes (`THREE.BoxGeometry`), and the hand-authored brief gave every dimension and coordinate explicitly (`prompts/phase2_box_building.txt`). Translating an explicit coordinate table into 8 `BoxGeometry` calls is below the failure threshold of SWE-2.1 Medium. Separating the three feedback arms in Phase 3 will require either harder geometry (pitched roofs, L-shaped footprints, staircases, multi-part furniture), less-specified inputs (photos or rough prose briefs without explicit coordinates), or a weaker builder tier (`SWE-2.1 Low`).

---

## 2. Per-Arm Summary (9 Runs: 3 Arms x 3 Runs, Cap = 8 Attempts)

| Arm | Runs | All-green (visible `10/10`) | All-green (visible + hidden `14/14`) | Attempts used (per run) | Feedback rounds triggered | Reported `acus_consumed` (API) |
|---|---|---|---|---|---|---|
| Arm 1: `none` (no feedback) | 3 | **3 / 3 (100%)** | **3 / 3 (100%)** | 1, 1, 1 (mean 1.0) | 0 | `0.0` |
| Arm 2: `distance_report` | 3 | **3 / 3 (100%)** | **3 / 3 (100%)** | 1, 1, 1 (mean 1.0) | 0 | `0.0` |
| Arm 3: `part_tests` + keep-if-better gate | 3 | **3 / 3 (100%)** | **3 / 3 (100%)** | 1, 1, 1 (mean 1.0) | 0 | `0.0` |
| **Total** | **9** | **9 / 9 (100%)** | **9 / 9 (100%)** | **9 attempts total** | **0** | **`0.0`** |

---

## 3. Per-Run Results

| Run ID | Arm | Session ID | Attempts | Final visible | Final hidden | All-green | Max centroid err (m) | Chamfer (m) | Pixel-diff proxy (`max_view_diff`, tol `0.015`) | Reported ACUs | Protocol |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `arm1_none_run1` | `none` | `5d7574dea155408a997f027706c2c101` | 1 / 8 | `10/10` | `4/4` | Yes | `0.0000` | `0.0767` | `0.05656` (false fail: color) | `0.0` | Clean |
| `arm1_none_run2` | `none` | `58965c4a4dbb4c13b4b11a1506cdce38` | 1 / 8 | `10/10` | `4/4` | Yes | `0.0000` | `0.0767` | `0.05656` (false fail: color) | `0.0` | Clean |
| `arm1_none_run3` | `none` | `a9828c0a9eea44a79d54a690fe8e4593` | 1 / 8 | `10/10` | `4/4` | Yes | `0.0000` | `0.0767` | `0.05656` (false fail: color) | `0.0` | Clean |
| `arm2_distance_run1` | `distance_report` | `cece7ac8fadb4864a64a402671c30c48` | 1 / 8 | `10/10` | `4/4` | Yes | `0.0000` | `0.0767` | `0.05656` (false fail: color) | `0.0` | Clean |
| `arm2_distance_run2` | `distance_report` | `79ed9538ab35407993088a5951ab84b3` | 1 / 8 | `10/10` | `4/4` | Yes | `0.0000` | `0.0767` | `0.05656` (false fail: color) | `0.0` | Clean |
| `arm2_distance_run3` | `distance_report` | `0e153c2e37be4c4abeb71cb9f07f6c91` | 1 / 8 | `10/10` | `4/4` | Yes | `0.0000` | `0.0767` | `0.05656` (false fail: color) | `0.0` | Clean |
| `arm3_part_tests_run1` | `part_tests` | `6c6be822502947b1ab92f3257122fb31` | 1 / 8 | `10/10` | `4/4` | Yes | `0.0000` | `0.0767` | `0.05656` (false fail: color) | `0.0` | Clean |
| `arm3_part_tests_run2` | `part_tests` | `79c3ac4ed3f14973b9b3e647f08da553` | 1 / 8 | `10/10` | `4/4` | Yes | `0.0000` | `0.0767` | `0.05656` (false fail: color) | `0.0` | Clean |
| `arm3_part_tests_run3` | `part_tests` | `7bebb5c6a873481085bf38897454f56b` | 1 / 8 | `10/10` | `4/4` | Yes | `0.0000` | `0.0767` | `0.05656` (false fail: color) | `0.0` | Clean |

*(All 9 sessions were terminated immediately upon reaching all-green on attempt 1. No red-to-green clip exists because zero runs started red.)*

---

## 4. Spend Reporting

- Both `devin_session_interact(action="get")` and `devin_session_insights(action="list")` returned **`acus_consumed: 0.0`** for every one of the 9 child sessions (total reported `acus_consumed: 0.0`; `session_size=xs`, 1 user message + 2 Devin messages per session).
- The tools available in this session do **not** return a dollar figure (`on_demand_usage_usd` was omitted by the API). Check the organization's Devin consumption page or Devin admin for billed dollar amounts.

---

## 5. Protocol Audit and Secondary Findings

- **Builder isolation:** All 9 child sessions were created with `devin_mode="swe21-medium"` and no preloaded repositories (`repos` omitted). None saw the grader, spec tolerances, or `hidden.json`.
- **Tooling compliance:** `devin_session_insights` confirmed all 9 runs used JavaScript / Node.js / `three.js` / `GLTFExporter` / binary glTF 2.0. Zero runs broke protocol.
- **Harness prompt-field normalization (transparently logged):** `prompts/phase2_box_building.txt` inadvertently used manifest field names `node_name`, `parent_id`, and `object_id` instead of `schemas/parts.schema.json`'s `node` and `parent`. All 9 builders followed the prompt template verbatim; `phase2_harness.py` preserved the raw submission (`parts_raw.json`) and normalized those three keys before Draft-7 schema validation (`0` schema errors across all 9 runs) and grading without altering any geometry or labels.
- **Pixel-difference proxy false failures:** The deterministic 4-view RGB-difference proxy (`image_judge.py`) flagged **9 / 9 geometrically exact models** (`max_view_diff = 0.05656` vs `0.015` threshold) solely because the reference `.glb` had colored materials while the builders exported default gray meshes. Pure-geometry checks (`C1`-`C12`) had **0 / 9** false failures.

---

## 6. Decisions Needed Before Phase 3

1. **How to avoid the Phase 2 ceiling effect in Phase 3?** Options before spending 60 runs:
   - Keep `SWE-2.1 Medium (Preview)` on the harder Phase 3 objects (gable house, L-shaped building, staircase, table) **with prose/photo-style briefs** (no exact coordinate table), OR
   - Drop to `SWE-2.1 Low (Preview)` on the same structured briefs, OR
   - Both (run a tiny 3-run Arm 1 calibration on the harder objects first before launching the full 60-run matrix).
2. **Strong reference agent for Phase 3:** Still open from the design doc (Open Question 1).
3. **Go for Phase 3?** Stopped here awaiting John's decision.
