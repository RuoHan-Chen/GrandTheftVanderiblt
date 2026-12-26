"""Geometry grader implementing visible checks (C1-C11), hidden checks (C12), and 3 feedback arms."""
from __future__ import annotations

import json
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Any

import numpy as np
from scipy.optimize import linear_sum_assignment
from shapely.geometry import Polygon

from .geometry import (
    PartMesh,
    aabb_gap_3d,
    box_iou_3d,
    classify_roof,
    dominant_face_normal_deg,
    footprint_polygon_xz,
    load_glb_parts,
    polygon_iou,
    surface_chamfer_and_p95,
)
from .schema_validation import validate_payload


@dataclass
class CheckResult:
    check_id: str
    passed: bool
    normalized_error: float
    details: list[str] = field(default_factory=list)
    hidden: bool = False
    requires_gt_mesh: bool = False


@dataclass
class DistanceItem:
    group_id: str
    label: str
    distance_m: float
    delta_xyz: list[float]


@dataclass
class GradeReport:
    object_id: str
    visible_results: list[CheckResult]
    hidden_results: list[CheckResult]
    distance_top5: list[DistanceItem]
    max_part_centroid_err_m: float
    overall_chamfer_m: float | None
    overall_p95_m: float | None

    @property
    def visible_passed(self) -> int:
        return sum(1 for r in self.visible_results if r.passed)

    @property
    def visible_total(self) -> int:
        return len(self.visible_results)

    @property
    def all_visible_passed(self) -> bool:
        return self.visible_total > 0 and self.visible_passed == self.visible_total

    @property
    def hidden_passed(self) -> int:
        return sum(1 for r in self.hidden_results if r.passed)

    @property
    def hidden_total(self) -> int:
        return len(self.hidden_results)

    @property
    def all_hidden_passed(self) -> bool:
        return self.hidden_total == 0 or self.hidden_passed == self.hidden_total

    @property
    def total_normalized_error(self) -> float:
        return float(sum(r.normalized_error for r in self.visible_results))

    def to_dict(self) -> dict[str, Any]:
        return {
            "object_id": self.object_id,
            "visible_passed": self.visible_passed,
            "visible_total": self.visible_total,
            "all_visible_passed": self.all_visible_passed,
            "hidden_passed": self.hidden_passed,
            "hidden_total": self.hidden_total,
            "all_hidden_passed": self.all_hidden_passed,
            "total_normalized_error": round(self.total_normalized_error, 4),
            "max_part_centroid_err_m": round(self.max_part_centroid_err_m, 4),
            "overall_chamfer_m": None if self.overall_chamfer_m is None else round(self.overall_chamfer_m, 4),
            "overall_p95_m": None if self.overall_p95_m is None else round(self.overall_p95_m, 4),
            "visible_results": [asdict(r) for r in self.visible_results],
            "hidden_results": [asdict(r) for r in self.hidden_results],
            "distance_top5": [asdict(d) for d in self.distance_top5],
        }


def _match_group_parts(parts_list: list[dict[str, Any]], group: dict[str, Any]) -> list[dict[str, Any]]:
    matched: list[dict[str, Any]] = []
    for p in parts_list:
        if p.get("role") != group["role"]:
            continue
        if "subtype" in group and p.get("subtype") != group["subtype"]:
            continue
        if "face" in group and p.get("face") != group["face"]:
            continue
        matched.append(p)
    return matched


def _assign_items(
    actual_meshes: list[PartMesh],
    expected_items: list[dict[str, Any]],
) -> list[tuple[int, int, float]]:
    """Optimal 1-to-1 assignment minimizing 3D centroid distance."""
    if not actual_meshes or not expected_items:
        return []
    cost = np.zeros((len(expected_items), len(actual_meshes)), dtype=float)
    for i, item in enumerate(expected_items):
        exp_c = np.asarray(item["center_xyz"], dtype=float)
        for j, pm in enumerate(actual_meshes):
            cost[i, j] = float(np.linalg.norm(pm.center_xyz - exp_c))
    row_ind, col_ind = linear_sum_assignment(cost)
    return [(int(r), int(c), float(cost[r, c])) for r, c in zip(row_ind, col_ind)]


def _face_plane_value(parent: PartMesh, face: str) -> tuple[int, float]:
    axis_map = {"+X": (0, parent.max_xyz[0]), "-X": (0, parent.min_xyz[0]),
                "+Y": (1, parent.max_xyz[1]), "-Y": (1, parent.min_xyz[1]),
                "+Z": (2, parent.max_xyz[2]), "-Z": (2, parent.min_xyz[2])}
    axis, val = axis_map[face]
    return axis, float(val)


def grade_model(
    model_glb: Path,
    parts_json: Path,
    spec_json: Path,
    hidden_json: Path | None = None,
    reference_root: Path | None = None,
) -> GradeReport:
    spec = json.loads(spec_json.read_text(encoding="utf-8"))
    parts_doc = json.loads(parts_json.read_text(encoding="utf-8"))
    hidden_doc = json.loads(hidden_json.read_text(encoding="utf-8")) if hidden_json else None

    tol = spec["tolerances"]
    ground_y = float(spec["object"]["coordinate_frame"]["ground_y"])
    visible_ids = set(spec["visible_checks"])

    # C1: Structural validity
    c1_errors: list[str] = []
    c1_errors.extend(validate_payload(parts_doc, "parts"))
    parts_by_node: dict[str, PartMesh] = {}
    merged = None
    try:
        parts_by_node, merged = load_glb_parts(model_glb)
    except Exception as exc:
        c1_errors.append(f"GLB load failed: {exc}")

    parts_list: list[dict[str, Any]] = parts_doc.get("parts", []) if isinstance(parts_doc, dict) else []
    seen_ids: set[str] = set()
    for p in parts_list:
        pid = p.get("id", "")
        if pid in seen_ids:
            c1_errors.append(f"Duplicate part id: {pid}")
        seen_ids.add(pid)
        node = p.get("node", "")
        if node not in parts_by_node:
            c1_errors.append(f"Part '{pid}' references missing GLB node '{node}'")
        else:
            pm = parts_by_node[node]
            if not np.isfinite(pm.mesh.vertices).all():
                c1_errors.append(f"Part '{pid}' has non-finite vertices")
            if pm.triangle_count < 1 or pm.surface_area <= 1e-9:
                c1_errors.append(f"Part '{pid}' has empty or zero-area mesh")

    visible_results: list[CheckResult] = []
    if "C1_structural_validity" in visible_ids:
        visible_results.append(
            CheckResult(
                check_id="C1_structural_validity",
                passed=len(c1_errors) == 0,
                normalized_error=float(len(c1_errors)),
                details=c1_errors,
            )
        )

    if merged is None:
        return GradeReport(
            object_id=spec["object"]["id"],
            visible_results=visible_results,
            hidden_results=[],
            distance_top5=[],
            max_part_centroid_err_m=float("inf"),
            overall_chamfer_m=None,
            overall_p95_m=None,
        )

    # Pre-match spec groups to PartMesh lists
    group_meshes: dict[str, list[PartMesh]] = {}
    group_entries: dict[str, list[dict[str, Any]]] = {}
    matched_part_ids: set[str] = set()
    for group in spec["parts"]:
        entries = _match_group_parts(parts_list, group)
        group_entries[group["group_id"]] = entries
        group_meshes[group["group_id"]] = [
            parts_by_node[e["node"]] for e in entries if e["node"] in parts_by_node
        ]
        for e in entries:
            matched_part_ids.add(e["id"])

    # C2: Overall envelope
    if "C2_envelope" in visible_ids:
        verts = np.asarray(merged.vertices, dtype=float)
        actual_size = verts.max(axis=0) - verts.min(axis=0)
        exp_size = np.asarray(spec["envelope"]["size_xyz"], dtype=float)
        diff = np.abs(actual_size - exp_size)
        max_diff = float(diff.max())
        details = []
        if max_diff > tol["envelope_m"]:
            details.append(
                f"Envelope size {np.round(actual_size, 3).tolist()} vs expected "
                f"{np.round(exp_size, 3).tolist()} (max diff {max_diff:.3f} m > {tol['envelope_m']} m)"
            )
        visible_results.append(
            CheckResult("C2_envelope", len(details) == 0, max_diff / tol["envelope_m"], details)
        )

    # C3: Footprint XZ IoU
    if "C3_footprint_iou" in visible_ids and "footprint_xz" in spec["envelope"]:
        exp_poly = Polygon(spec["envelope"]["footprint_xz"]).buffer(0)
        act_poly = footprint_polygon_xz(merged)
        iou = polygon_iou(act_poly, exp_poly)
        passed = iou >= tol["footprint_iou_min"]
        details = [] if passed else [f"Footprint XZ IoU {iou:.3f} < min {tol['footprint_iou_min']:.3f}"]
        norm_err = max(0.0, (tol["footprint_iou_min"] - iou) / max(1e-6, 1.0 - tol["footprint_iou_min"]))
        visible_results.append(CheckResult("C3_footprint_iou", passed, norm_err, details))

    # C4: Part count (exact per group + no unmatched extra parts)
    if "C4_part_count" in visible_ids:
        details = []
        count_err = 0
        for group in spec["parts"]:
            gid = group["group_id"]
            actual_n = len(group_meshes[gid])
            exp_n = int(group["count"])
            if actual_n != exp_n:
                count_err += abs(actual_n - exp_n)
                details.append(f"Group '{gid}': count {actual_n} != expected {exp_n}")
        unmatched = [p["id"] for p in parts_list if p.get("id") not in matched_part_ids]
        if unmatched:
            count_err += len(unmatched)
            details.append(f"Unexpected unmatched parts: {unmatched}")
        visible_results.append(CheckResult("C4_part_count", len(details) == 0, float(count_err), details))

    # C5: Face assignment & outward normal
    if "C5_face_assignment" in visible_ids:
        details = []
        max_norm = 0.0
        for group in spec["parts"]:
            face = group.get("face")
            parent_gid = group.get("parent_group")
            if not face or not parent_gid or not group_meshes.get(parent_gid):
                continue
            parent_pm = group_meshes[parent_gid][0]
            axis, plane_val = _face_plane_value(parent_pm, face)
            for pm in group_meshes[group["group_id"]]:
                plane_err = abs(float(pm.center_xyz[axis]) - plane_val)
                normal_err = dominant_face_normal_deg(pm.mesh, face)
                max_norm = max(
                    max_norm,
                    plane_err / tol["face_plane_m"],
                    normal_err / tol["face_normal_deg"],
                )
                if plane_err > tol["face_plane_m"]:
                    details.append(
                        f"{pm.node} on {face}: plane offset {plane_err:.3f} m > {tol['face_plane_m']} m"
                    )
                if normal_err > tol["face_normal_deg"]:
                    details.append(
                        f"{pm.node} on {face}: normal angle {normal_err:.1f} deg > {tol['face_normal_deg']} deg"
                    )
        visible_results.append(CheckResult("C5_face_assignment", len(details) == 0, max_norm, details))

    # C6 & C7: Part position & part dimensions (via Hungarian assignment)
    assignments: dict[str, list[tuple[int, int, float]]] = {}
    pos_details: list[str] = []
    size_details: list[str] = []
    max_pos_norm = 0.0
    max_size_norm = 0.0

    for group in spec["parts"]:
        gid = group["group_id"]
        items = group.get("items") or []
        if not items:
            continue
        meshes = group_meshes[gid]
        pairs = _assign_items(meshes, items)
        assignments[gid] = pairs
        if len(meshes) != len(items):
            pos_details.append(f"Group '{gid}': {len(meshes)} parts vs {len(items)} expected items")
            max_pos_norm = max(max_pos_norm, float(abs(len(meshes) - len(items))))
        for exp_i, act_j, dist in pairs:
            label = items[exp_i].get("label", f"{gid}[{exp_i}]")
            max_pos_norm = max(max_pos_norm, dist / tol["position_m"])
            if dist > tol["position_m"]:
                pos_details.append(
                    f"{label} ({meshes[act_j].node}): center error {dist:.3f} m > {tol['position_m']} m"
                )
            exp_sz = np.asarray(items[exp_i]["size_xyz"], dtype=float)
            sz_diff = float(np.abs(meshes[act_j].size_xyz - exp_sz).max())
            max_size_norm = max(max_size_norm, sz_diff / tol["size_m"])
            if sz_diff > tol["size_m"]:
                size_details.append(
                    f"{label} ({meshes[act_j].node}): size {np.round(meshes[act_j].size_xyz, 3).tolist()} "
                    f"vs {np.round(exp_sz, 3).tolist()} (max diff {sz_diff:.3f} m > {tol['size_m']} m)"
                )

    if "C6_part_position" in visible_ids:
        visible_results.append(CheckResult("C6_part_position", len(pos_details) == 0, max_pos_norm, pos_details))
    if "C7_part_dimensions" in visible_ids:
        visible_results.append(CheckResult("C7_part_dimensions", len(size_details) == 0, max_size_norm, size_details))

    # C8: Grounding and parent contact
    if "C8_grounding_and_contact" in visible_ids:
        details = []
        max_norm = 0.0
        for group in spec["parts"]:
            gid = group["group_id"]
            if group.get("grounded"):
                for pm in group_meshes[gid]:
                    err = abs(float(pm.min_xyz[1]) - ground_y)
                    max_norm = max(max_norm, err / tol["contact_m"])
                    if err > tol["contact_m"]:
                        details.append(f"{pm.node}: min_y {pm.min_xyz[1]:.3f} m vs ground {ground_y:.3f} m")
            parent_gid = group.get("parent_group")
            if parent_gid and group_meshes.get(parent_gid):
                parent_pm = group_meshes[parent_gid][0]
                for pm in group_meshes[gid]:
                    gap = aabb_gap_3d(pm.min_xyz, pm.max_xyz, parent_pm.min_xyz, parent_pm.max_xyz)
                    max_norm = max(max_norm, gap / tol["contact_m"])
                    if gap > tol["contact_m"]:
                        details.append(
                            f"{pm.node} detached from {parent_pm.node}: gap {gap:.3f} m > {tol['contact_m']} m"
                        )
        visible_results.append(CheckResult("C8_grounding_and_contact", len(details) == 0, max_norm, details))

    # C9: Containment and sibling non-overlap
    if "C9_containment_and_non_overlap" in visible_ids:
        details = []
        max_norm = 0.0
        margin = float(tol["containment_margin_m"])
        for group in spec["parts"]:
            gid = group["group_id"]
            meshes = group_meshes[gid]
            # Sibling non-overlap
            for i in range(len(meshes)):
                for j in range(i + 1, len(meshes)):
                    iou = box_iou_3d(meshes[i].min_xyz, meshes[i].max_xyz, meshes[j].min_xyz, meshes[j].max_xyz)
                    max_norm = max(max_norm, iou / max(1e-6, tol["overlap_iou_max"]))
                    if iou > tol["overlap_iou_max"]:
                        details.append(
                            f"Overlap between {meshes[i].node} and {meshes[j].node}: IoU {iou:.3f} > {tol['overlap_iou_max']}"
                        )
            # Opening containment inside host wall
            parent_gid = group.get("parent_group")
            face = group.get("face")
            if group["role"] == "opening" and parent_gid and face and group_meshes.get(parent_gid):
                parent_pm = group_meshes[parent_gid][0]
                normal_axis, _ = _face_plane_value(parent_pm, face)
                in_plane = [a for a in (0, 1, 2) if a != normal_axis]
                for pm in meshes:
                    for a in in_plane:
                        lo_margin = -tol["contact_m"] if (a == 1 and group.get("grounded")) else margin
                        lo_viol = (parent_pm.min_xyz[a] + lo_margin) - pm.min_xyz[a]
                        hi_viol = pm.max_xyz[a] - (parent_pm.max_xyz[a] - margin)
                        viol = max(0.0, float(lo_viol), float(hi_viol))
                        if viol > 1e-6:
                            max_norm = max(max_norm, viol / max(1e-6, margin))
                            details.append(
                                f"Opening {pm.node} exceeds host {parent_pm.node} on axis {a} by {viol:.3f} m"
                            )
        visible_results.append(CheckResult("C9_containment_and_non_overlap", len(details) == 0, max_norm, details))

    # C10: Roof geometry
    if "C10_roof_geometry" in visible_ids:
        details = []
        max_norm = 0.0
        for group in spec["parts"]:
            if group["role"] != "roof":
                continue
            for pm in group_meshes[group["group_id"]]:
                actual_type, actual_eave, actual_ridge, actual_axis = classify_roof(pm.mesh)
                exp_type = group.get("roof_type")
                if exp_type and actual_type != exp_type:
                    max_norm = max(max_norm, 2.0)
                    details.append(f"{pm.node}: roof type '{actual_type}' != expected '{exp_type}'")
                if "eave_y" in group:
                    err = abs(actual_eave - float(group["eave_y"]))
                    max_norm = max(max_norm, err / tol["roof_height_m"])
                    if err > tol["roof_height_m"]:
                        details.append(
                            f"{pm.node}: eave {actual_eave:.3f} m vs expected {group['eave_y']:.3f} m"
                        )
                if "ridge_y" in group:
                    err = abs(actual_ridge - float(group["ridge_y"]))
                    max_norm = max(max_norm, err / tol["roof_height_m"])
                    if err > tol["roof_height_m"]:
                        details.append(
                            f"{pm.node}: ridge {actual_ridge:.3f} m vs expected {group['ridge_y']:.3f} m"
                        )
                if group.get("ridge_axis") and actual_axis != group["ridge_axis"]:
                    max_norm = max(max_norm, 2.0)
                    details.append(
                        f"{pm.node}: ridge axis '{actual_axis}' != expected '{group['ridge_axis']}'"
                    )
        visible_results.append(CheckResult("C10_roof_geometry", len(details) == 0, max_norm, details))

    # C11: Series & symmetry
    if "C11_series_and_symmetry" in visible_ids:
        details = []
        max_norm = 0.0
        for group in spec["parts"]:
            gid = group["group_id"]
            meshes = group_meshes[gid]
            centers = [pm.center_xyz for pm in meshes]
            for sym in group.get("symmetry", []):
                axis = 0 if sym == "mirror_x" else 2
                for pm in meshes:
                    mirrored = pm.center_xyz.copy()
                    mirrored[axis] = -mirrored[axis]
                    best = min(float(np.linalg.norm(c - mirrored)) for c in centers) if centers else float("inf")
                    max_norm = max(max_norm, best / tol["series_m"])
                    if best > tol["series_m"]:
                        details.append(
                            f"{pm.node} fails {sym}: nearest mirror {best:.3f} m > {tol['series_m']} m"
                        )
            if "series" in group and len(meshes) >= 2:
                step = np.asarray(group["series"]["step_delta_xyz"], dtype=float)
                dom_axis = int(np.argmax(np.abs(step)))
                ordered = sorted(meshes, key=lambda m: float(m.center_xyz[dom_axis]))
                for k in range(len(ordered) - 1):
                    delta = ordered[k + 1].center_xyz - ordered[k].center_xyz
                    err = float(np.linalg.norm(delta - step))
                    max_norm = max(max_norm, err / tol["series_m"])
                    if err > tol["series_m"]:
                        details.append(
                            f"Series '{gid}' step {k}->{k+1}: delta {np.round(delta, 3).tolist()} vs {step.tolist()}"
                        )
        visible_results.append(CheckResult("C11_series_and_symmetry", len(details) == 0, max_norm, details))

    # Distance report arm (Arm 2 baseline: Looking Right / ARCH3D style)
    # Match each expected spec item to the nearest candidate part of the same role (no face/count/roof checks).
    distance_items: list[DistanceItem] = []
    for group in spec["parts"]:
        role = group["role"]
        same_role_meshes = [
            parts_by_node[p["node"]]
            for p in parts_list
            if p.get("role") == role and p.get("node") in parts_by_node
        ]
        for idx, item in enumerate(group.get("items") or []):
            exp_c = np.asarray(item["center_xyz"], dtype=float)
            label = item.get("label", f"{group['group_id']}[{idx}]")
            if not same_role_meshes:
                distance_items.append(DistanceItem(group["group_id"], label, float("inf"), [0.0, 0.0, 0.0]))
                continue
            dists = [float(np.linalg.norm(m.center_xyz - exp_c)) for m in same_role_meshes]
            best_i = int(np.argmin(dists))
            delta = (same_role_meshes[best_i].center_xyz - exp_c).tolist()
            distance_items.append(DistanceItem(group["group_id"], label, dists[best_i], [round(v, 3) for v in delta]))

    distance_items.sort(key=lambda d: d.distance_m, reverse=True)
    distance_top5 = distance_items[:5]
    max_part_centroid_err = distance_items[0].distance_m if distance_items else 0.0

    # Hidden checks (C12)
    hidden_results: list[CheckResult] = []
    overall_chamfer: float | None = None
    overall_p95: float | None = None

    if hidden_doc:
        hc = hidden_doc.get("hidden_checks", {})

        # C12a: Unlabeled mesh fidelity (REQUIRES GT MESH)
        if "C12a_unlabeled_mesh_fidelity" in hc:
            cfg = hc["C12a_unlabeled_mesh_fidelity"]
            base = reference_root if reference_root is not None else hidden_json.parent  # type: ignore[union-attr]
            ref_path = (base / cfg["reference_glb"]).resolve()
            if ref_path.is_file():
                _, ref_merged = load_glb_parts(ref_path)
                overall_chamfer, overall_p95 = surface_chamfer_and_p95(
                    merged, ref_merged, sample_points=int(cfg["sample_points"])
                )
                details = []
                if overall_chamfer > cfg["chamfer_max_m"]:
                    details.append(f"Chamfer {overall_chamfer:.4f} m > {cfg['chamfer_max_m']} m")
                if overall_p95 > cfg["hausdorff_p95_max_m"]:
                    details.append(f"Hausdorff P95 {overall_p95:.4f} m > {cfg['hausdorff_p95_max_m']} m")
                norm_err = max(
                    overall_chamfer / cfg["chamfer_max_m"],
                    overall_p95 / cfg["hausdorff_p95_max_m"],
                )
                hidden_results.append(
                    CheckResult(
                        "C12a_unlabeled_mesh_fidelity",
                        len(details) == 0,
                        norm_err,
                        details,
                        hidden=True,
                        requires_gt_mesh=True,
                    )
                )

        # C12b: Non-degenerate parts (SURVIVES WITHOUT GT MESH)
        if "C12b_non_degenerate_parts" in hc:
            cfg = hc["C12b_non_degenerate_parts"]
            details = []
            for p in parts_list:
                pm = parts_by_node.get(p["node"])
                if pm is None:
                    continue
                if pm.triangle_count < cfg["min_triangles_per_part"]:
                    details.append(f"{pm.node}: triangles {pm.triangle_count} < {cfg['min_triangles_per_part']}")
                if pm.surface_area < cfg["min_surface_area_m2"]:
                    details.append(f"{pm.node}: area {pm.surface_area:.4f} m2 < {cfg['min_surface_area_m2']} m2")
                if p.get("role") == "opening" and p.get("face"):
                    axis = {"+X": 0, "-X": 0, "+Y": 1, "-Y": 1, "+Z": 2, "-Z": 2}[p["face"]]
                    if pm.size_xyz[axis] < cfg["min_opening_depth_m"]:
                        details.append(
                            f"{pm.node}: opening depth {pm.size_xyz[axis]:.4f} m < {cfg['min_opening_depth_m']} m"
                        )
            hidden_results.append(
                CheckResult(
                    "C12b_non_degenerate_parts",
                    len(details) == 0,
                    float(len(details)),
                    details,
                    hidden=True,
                    requires_gt_mesh=False,
                )
            )

        # C12c: Chirality (SURVIVES WITHOUT GT MESH)
        if "C12c_chirality" in hc:
            details = []
            axis_idx = {"X": 0, "Y": 1, "Z": 2}
            for assertion in hc["C12c_chirality"]["assertions"]:
                gid = assertion["group_id"]
                meshes = group_meshes.get(gid, [])
                if not meshes:
                    details.append(f"Group '{gid}' missing for chirality check")
                    continue
                mean_val = float(np.mean([m.center_xyz[axis_idx[assertion["axis"]]] for m in meshes]))
                ok = (mean_val > 0) if assertion["sign"] == "positive" else (mean_val < 0)
                if not ok:
                    details.append(
                        f"Chirality fail on '{gid}' axis {assertion['axis']}: mean {mean_val:.3f} (expected {assertion['sign']})"
                    )
            hidden_results.append(
                CheckResult(
                    "C12c_chirality",
                    len(details) == 0,
                    float(len(details)),
                    details,
                    hidden=True,
                    requires_gt_mesh=False,
                )
            )

        # C12d: Held-out pairwise distances (SURVIVES WITHOUT GT MESH)
        if "C12d_held_out_distances" in hc:
            details = []
            max_norm = 0.0
            for rule in hc["C12d_held_out_distances"]:
                fg, fi = rule["from_group"], int(rule["from_index"])
                tg, ti = rule["to_group"], int(rule["to_index"])
                f_pairs = {e: a for e, a, _ in assignments.get(fg, [])}
                t_pairs = {e: a for e, a, _ in assignments.get(tg, [])}
                if fi not in f_pairs or ti not in t_pairs:
                    details.append(f"Missing matched item for {fg}[{fi}] <-> {tg}[{ti}]")
                    max_norm = max(max_norm, 2.0)
                    continue
                c_a = group_meshes[fg][f_pairs[fi]].center_xyz
                c_b = group_meshes[tg][t_pairs[ti]].center_xyz
                dist = float(np.linalg.norm(c_a - c_b))
                err = abs(dist - float(rule["expected_m"]))
                max_norm = max(max_norm, err / float(rule["tol_m"]))
                if err > float(rule["tol_m"]):
                    details.append(
                        f"Distance {fg}[{fi}]<->{tg}[{ti}] = {dist:.3f} m vs {rule['expected_m']:.3f} m (tol {rule['tol_m']} m)"
                    )
            hidden_results.append(
                CheckResult(
                    "C12d_held_out_distances",
                    len(details) == 0,
                    max_norm,
                    details,
                    hidden=True,
                    requires_gt_mesh=False,
                )
            )

    return GradeReport(
        object_id=spec["object"]["id"],
        visible_results=visible_results,
        hidden_results=hidden_results,
        distance_top5=distance_top5,
        max_part_centroid_err_m=max_part_centroid_err,
        overall_chamfer_m=overall_chamfer,
        overall_p95_m=overall_p95,
    )


def format_feedback(report: GradeReport, arm: str) -> str:
    """Format grader output according to the comparison arm (never leaks hidden checks)."""
    if arm == "none":
        return ""
    if arm == "distance_report":
        lines = [f"Distance report for {report.object_id} (top 5 worst parts):"]
        for item in report.distance_top5:
            lines.append(
                f"- {item.label}: distance {item.distance_m:.3f} m, delta_xyz={item.delta_xyz}"
            )
        if report.overall_chamfer_m is not None:
            lines.append(f"Overall surface Chamfer distance: {report.overall_chamfer_m:.3f} m")
        return "\n".join(lines)
    if arm == "part_tests":
        lines = [
            f"Part-level test results for {report.object_id}: "
            f"{report.visible_passed}/{report.visible_total} passed"
        ]
        for r in report.visible_results:
            status = "PASS" if r.passed else "FAIL"
            lines.append(f"[{status}] {r.check_id}")
            for d in r.details:
                lines.append(f"  - {d}")
        return "\n".join(lines)
    raise ValueError(f"Unknown feedback arm: {arm}")
