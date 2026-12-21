# Phase 0 Report: Read and Define

**Track:** Automated tests leveraging feed-forward geometry transformers (VGGT, VGGT-Omega)
**Date:** 2026-12-21
**Budget used:** 0 builder runs, 0 GPU runs, 0 external API spend
**Status:** Complete; awaiting John's go and decisions before Phase 1

---

## 1. Repo Findings That Affect the Plan

We inspected both `RuoHan-Chen/GrandTheftVanderiblt` (the game repo) and `RuoHan-Chen/vggt-research` (existing VGGT / VGGT-Omega / COLMAP adapters and research tracks). Seven concrete findings change or clarify the plan:

1. **Game buildings do not store regular windows as geometry (`GrandTheftVanderiblt`).**
   In `shared/buildingSpecs.ts` and `shared/offcampus/greek-vandy.ts`, buildings are declarative TypeScript `BuildingSpec` / `Massing` objects compiled to `public/world/building-specs.json` (one-line generated file). Geometry is defined on a local rotated 2D grid (`grid` bearing in degrees, `+u` along bearing, `+w` 90 deg clockwise, `+y` up above `buildingBase`). Regular windows on `Volume` walls are painted via procedural canvas textures (`src/world/facade.ts`, driven by `bayWidth` and `floors`), not placed as 3D coordinates or meshes. Only `featureWindows` (round/arched/oriels) and `doors` (`FittedDoor`) have explicit `(u, w, y, width, height, axis, flip)` coordinates.
   **Impact:** Our neutral model format (`model.glb` + `parts.json`) must stay decoupled from `BuildingSpec` (consistent with Premise 1: "The loop is the goal, not Vanderbilt and not the game") so agents emit explicit 3D geometry for every window, door, and part.

2. **Existing game validation has no geometric truth checks (`GrandTheftVanderiblt`).**
   `tools/validate/buildingMeshes.ts` (`npm run validate:buildings`) only validates finite vertices, triangle indices, and unblocked doors. Visual fidelity is checked manually via Playwright screenshots (`tests/e2e/screenshots.ts`) and rubric reports (`docs/photo-fit-validation.md`, `docs/fit-reports/`).

3. **OSM footprints and USGS LiDAR grids already exist for Phase 5 (`GrandTheftVanderiblt`).**
   `shared/lidarMassing.ts`, `data/lidar/out/building-chm.json` (0.5 m roof height grids), and `public/world/buildings.json` already cover Vanderbilt and Greek row (`shared/offcampus/greek-vandy.ts` includes Tri Delt `way/544597197`, Theta `way/544597199`, KA `way/544597231`, KD `way/856050859`). Phase 5 can reuse these exact footprints and LiDAR heights directly as its metric scale anchor.

4. **Repo placement (`vggt-research` vs `GrandTheftVanderiblt`).**
   `GrandTheftVanderiblt` is a shared game repo with another collaborator (`LeoDavynci`) and an issue-linked task board (`CLAUDE.md`). Meanwhile, `RuoHan-Chen/vggt-research` already holds John's other VGGT research tracks (`ruohan/geometry_motion/`, `ruohan/lighting_and_shading/`, `lit_review/`) and the reusable VGGT, VGGT-Omega, and COLMAP adapters (`experiments/framework/adapters/`).
   **Impact:** This PR places the track under `ruohan/geometry_tests/` in `RuoHan-Chen/vggt-research`. Please confirm if you want all phases here (recommended) or in `GrandTheftVanderiblt`.

5. **The existing COLMAP adapter is sparse-only (`vggt-research`).**
   `experiments/framework/adapters/colmap.py` runs sparse SfM (`points3D.txt`, no depth maps, no dense MVS), and `docs/RESEARCH_GUIDE.md` explicitly warns not to compare sparse COLMAP point density as equivalent to dense VGGT / VGGT-Omega depth maps.
   **Impact on Phase 4:** Sparse COLMAP can provide camera poses and rough planar wall hulls, but cannot reliably detect individual windows/doors on low-texture walls. In Phase 4, either (a) add a COLMAP dense MVS step (CPU-heavy / GPU-preferred) or (b) evaluate sparse COLMAP only on global dimensions/scale and note dense opening extraction as N/A.

6. **VGGT vs VGGT-Omega resolution and `PredictionBundle` contract (`vggt-research`).**
   Vanilla VGGT requires image dimensions divisible by 14 (the repo pads bottom/right and crops back when comparing against VGGT-Omega's 416 px resize). Both adapters emit normalized arbitrary-scale `PredictionBundle` objects (`experiments/framework/schema.py`), so Phase 4's single-measurement metric scale calibration plugs cleanly into the existing framework.

7. **VM runtime packages (`Phase 1-3` tooling).**
   This Devin VM has Node v24.22.3 and Python 3, but `blender`, `colmap`, `numpy`, `scipy`, and `trimesh` are not pre-installed in the default environment. Keeping the Phase 1 grader in Python with an isolated `.venv` (`numpy`, `scipy`, `trimesh`) keeps Phases 1-5 in one language matching `vggt-research`.

---

## 2. Neutral Model Format (`model.glb` + `parts.json`)

Every builder (three.js `GLTFExporter`, Blender `bpy.ops.export_scene.gltf`, or hand-built Phase 1 reference) outputs two files in a build directory:

1. **`model.glb`** (binary glTF 2.0)
   - **Coordinate convention:** Standard glTF 2.0 right-handed Y-up: `+Y` up, `+Z` front (outward normal of the front face), `+X` right when viewing the front face from `+Z` toward the origin.
   - **Units and grounding:** `1 unit = 1 meter`, object resting on `y = 0` (`min_y = 0`), centered in XZ near `(0, 0)`.
   - **Node naming:** Every logical part is a named glTF node matching `parts[].node` in `parts.json`.
   - **Anti-gaming rule:** The grader computes all bounding boxes, centroids, face normals, areas, volumes, and roof profiles directly from `model.glb` world-space triangle vertices. `parts.json` carries no coordinates and is never trusted for geometry.

2. **`parts.json`** (schema: [`schemas/parts.schema.json`](schemas/parts.schema.json))
   - Declares `schema_version: 1`, `units: "meters"`, `up_axis: "+Y"`, `front_axis: "+Z"`, optional `generator`, and `parts[]`.
   - Each entry in `parts[]` has `{ id, node, role, subtype?, parent?, face? }`.

---

## 3. Part Vocabulary for Both Scopes (Open Question 3)

**Question:** *What is a "part" on a generic object (a table has legs and a top; is that enough vocabulary for part-level tests)?*

**Answer:** Yes, if we separate **domain-neutral structural roles** from **domain-specific subtypes**. We define **7 core structural roles** that cover both buildings and generic rigid 3D objects:

| Core role | Meaning | Generic object examples (`subtype`) | Building examples (`subtype`) |
|---|---|---|---|
| `body` | Primary structural mass / enclosure | tabletop (`top`), chair seat, cabinet box | main volume / wing (`wing`, `mass`) |
| `support` | Load-bearing vertical/angled member | table leg (`leg`), stair stringer (`stringer`) | portico column (`column`), pier, plinth |
| `surface` | Horizontal or stepped functional plane | stair tread (`tread`), landing, shelf | porch deck, terrace, patio |
| `opening` | Aperture mounted on/cut into a host face | cabinet drawer/door, cutout | window (`window`), door (`door`), arch |
| `roof` | Top capping surface with profile | canopy, lid | flat/gable/hip/shed roof (`flat`, `gable`, `hip`) |
| `enclosure` | Secondary bounding/guard element | stair riser (`riser`), railing (`railing`) | parapet, balustrade, retaining wall |
| `attachment` | Protruding secondary feature | handle, armrest, backrest | portico (`portico`), chimney, dormer, stair flight |

**Why this is sufficient for both scopes:** Every check in Section 5 operates on geometric relations over role groups (count, extent, face plane, parent contact, grounding, containment, non-overlap, symmetry, series step delta, silhouette/profile), not hardcoded architectural names. Worked examples for both scopes are committed in [`examples/pilot_box_building.spec.json`](examples/pilot_box_building.spec.json) and [`examples/table.spec.json`](examples/table.spec.json).

---

## 4. Spec File Format (`spec.json` + `hidden.json`)

Schema: [`schemas/spec.schema.json`](schemas/spec.schema.json).

- **`spec.json` (visible spec):** Contains `object` metadata (`id`, `scope`, `scale_class`, `coordinate_frame`), `provenance` (`hand_authored` / `tape_measured` / `vggt` / `vggt_omega` / `colmap`, plus optional `osm_id` and `scale_anchor`), `envelope` (`size_xyz` and optional 2D `footprint_xz` polygon for L-shaped buildings), `parts[]` (expected groups by `role`/`subtype`/`face` with `count`, `grounded`, `roof_type`, `eave_y`, `ridge_y`, `ridge_axis`, `symmetry`, `series`, and optional enumerated `items[]`), `tolerances`, and `visible_checks`.
- **`hidden.json` (held-out anti-gaming checks):** Stored **outside the builder agent's workspace** so a shell-capable agent can never inspect it. Holds `C12` checks (reference GT `.glb` for unlabeled-mesh Chamfer/Hausdorff, non-degenerate part geometry thresholds, chirality/orientation sign assertions, and held-out pairwise distances). Example: [`examples/pilot_box_building.hidden.json`](examples/pilot_box_building.hidden.json).

---

## 5. Checks and Tolerances (Open Question 4)

**Question:** *0.5 m is too loose for small objects; Phase 0 proposes values.*

**Answer:** Tolerances scale with object size via three explicit scale classes (`small`: `L <= 2 m`, `medium`: `2 m < L <= 6 m`, `large`: `L > 6 m`), with per-spec overrides allowed in `spec.json`:

| Check ID | What it checks (from `model.glb`) | Small (`L <= 2 m`, e.g. table) | Medium (`2-6 m`, e.g. staircase, shed) | Large (`L > 6 m`, e.g. buildings) |
|---|---|---|---|---|
| **C1. Structural validity** | Valid GLB, finite vertices, non-empty meshes, every `parts.json` node exists in GLB | Exact (0 errors) | Exact (0 errors) | Exact (0 errors) |
| **C2. Overall envelope** | Total `[dx, dy, dz]` of full model vs spec | `+/- 0.03 m` | `+/- 0.08 m` | `+/- 0.25 m` |
| **C3. Footprint / plan IoU** | 2D XZ projection IoU against `footprint_xz` (catches L-shape -> box, wrong aspect) | `>= 0.90` | `>= 0.90` | `>= 0.90` |
| **C4. Part count** | Exact count per `(role, subtype, face)` group | Exact (`+/- 0`) | Exact (`+/- 0`) | Exact (`+/- 0`) |
| **C5. Face assignment** | Part sits on declared host face plane and outward normal aligns with `face` | Plane `<= 0.02 m`, normal `<= 10 deg` | Plane `<= 0.04 m`, normal `<= 10 deg` | Plane `<= 0.10 m`, normal `<= 10 deg` |
| **C6. Part position** | Optimal bipartite match (Hungarian) of part centers / wall-local `(u, y)` to spec items | `<= 0.03 m` | `<= 0.06 m` | `<= 0.20 m` (openings), `<= 0.25 m` (wings) |
| **C7. Part dimensions** | Matched part `[dx, dy, dz]` vs spec | `<= 0.02 m` | `<= 0.05 m` | `<= 0.15 m` (openings), `<= 0.25 m` (volumes) |
| **C8. Grounding & contact** | Grounded parts `|y_min - ground_y|`; attached parts gap/penetration to parent | `<= 0.01 m` | `<= 0.02 m` | `<= 0.05 m` |
| **C9. Containment & non-overlap** | Openings inside host wall bounds (with margin); sibling parts non-overlapping | Margin `0.01 m`, IoU `<= 0.02` | Margin `0.02 m`, IoU `<= 0.02` | Margin `0.05 m`, IoU `<= 0.02` |
| **C10. Roof geometry** | Eave height, ridge height, ridge axis, and roof type (`flat`/`gable`/`hip`) classified from top-surface vertex profile | N/A | Height `+/- 0.08 m`, exact type | Height `+/- 0.20 m`, exact type |
| **C11. Series & symmetry** | Repeated items (e.g. stair treads) constant `step_delta_xyz`; symmetric groups (`mirror_x`, `mirror_z`) | `<= 0.015 m` | `<= 0.02 m` | `<= 0.05 m` |
| **C12. Hidden anti-gaming** *(never shown to agent)* | (a) Unlabeled full-mesh bidirectional Chamfer & P95 Hausdorff vs GT `.glb`; (b) min triangle count/area/opening depth; (c) chirality sign check; (d) held-out pairwise part distances | Chamfer `<= 0.02 m`, P95 `<= 0.05 m` | Chamfer `<= 0.05 m`, P95 `<= 0.12 m` | Chamfer `<= 0.15 m`, P95 `<= 0.35 m` |

**Coverage of Phase 1 injected errors:** Move window (C6, C12d), delete window (C4), add window (C4, C12a), wrong wall (C4, C5), raise eave (C10, C2), swap roof (C10), mirror (C5, C6, C12c), rescale (C2, C7).

**Three comparison arms (Premise 3) & Gate (Premise 2):**
- **Arm 1 (No feedback):** Task prompt + neutral format only; no grader output.
- **Arm 2 (Distance report baseline):** Top-5 worst parts by 3D centroid distance + `(dx, dy, dz)` vector + overall Chamfer; advice only, no gate.
- **Arm 3 (Part-level pass/fail tests):** Full C1-C11 pass/fail report with expected vs measured values + **keep-only-if-better gate** (keep revision only if `passed_checks > best_passed`, tie-break by lower normalized error; accept only when all visible checks pass). C12 runs post-hoc on all arms.

---

## 6. Launching and Capping SWE-2.1 Runs (Open Question 5)

**Question:** *How SWE-2.1 runs are launched and capped in practice (attempt limits inside a session).*

We inspected the Devin session orchestration API (`devin_session_create`, `devin_session_interact`, `devin_session_insights`) available to the harness:

1. **Launching SWE-2.1:** `devin_session_create` accepts a batch-level `devin_mode` parameter with 10 SWE-2.1 modes:
   - Standard preview: `SWE-2.1 Low (Preview)` (`swe21-low`), `Medium` (`swe21-medium`), `High` (`swe21-high`), `Extra High` (`swe21-xhigh`), `Max` (`swe21-max`).
   - Ultrafast: `SWE-2.1 Low (Ultrafast)` (`swe21-lightning-low`) through `Max` (`swe21-lightning-max`).
2. **Hard 8-attempt cap (no server-side attempt limit exists):** `devin_session_create` has no built-in max-attempts or max-tool-calls cap. Putting a grader script inside the builder's VM also risks the agent exceeding 8 loops or reading hidden checks.
   **Confirmed mechanism (harness-driven multi-turn loop):**
   - Each builder run is one SWE-2.1 child session (`notify_on_response=True`) whose workspace contains **only** the task prompt, neutral format schema, and its own build directory (never the grader or `hidden.json`).
   - On turn `k` (`1 <= k <= 8`), the child builds `model.glb` + `parts.json` and stops.
   - The parent harness (running on default mode) pulls the artifact, runs the grader locally, applies the keep-only-if-better gate (Arm 3), logs attempt `k/8`, and if not all-green and `k < 8`, sends only that arm's feedback via `devin_session_interact(action="message", notify_on_response=True)`.
   - At all-green or `k = 8`, the harness immediately calls `devin_session_interact(action="terminate")` on the child.
3. **Exact spend tracking:** `devin_session_interact(action="get")` and `devin_session_insights(action="get")` return exact `acus_consumed` (and `on_demand_usage_usd` on Teams plans) per child session, satisfying the plan's real-spend reporting rule.

---

## 7. Decisions Needed from John Before Phase 1 / Phase 2

1. **Repo placement:** Keep this track in `RuoHan-Chen/vggt-research` under `ruohan/geometry_tests/` (recommended, alongside `geometry_motion` and `lighting_and_shading`), or move it to `GrandTheftVanderiblt`?
2. **SWE-2.1 tier (needed for Phase 2):** Which SWE-2.1 mode should represent the "cheap/weak agent" (e.g. `SWE-2.1 Low (Preview)` or `SWE-2.1 Medium (Preview)`, standard vs Ultrafast)?
3. **COLMAP in Phase 4 (can wait until Phase 4, flagging early):** Should Phase 4 add COLMAP dense MVS, or evaluate sparse COLMAP only on global dimensions/scale?
4. **Go for Phase 1?** Confirm if the formats, tolerances, and check list look good so we can build the grader and run the Phase 1 error-injection validation (0 builder runs, 0 GPU).
