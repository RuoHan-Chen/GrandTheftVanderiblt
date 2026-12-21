"""Run Phase 1 validation: correct pilot models, 8 injected errors, sensitivity sweep, and 3-way comparison."""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from .builders import build_generic_table, build_pilot_box_building, build_pilot_gable_house
from .grader import grade_model
from .image_judge import judge_pictures, render_four_views


ROOT = Path(__file__).resolve().parents[2]
EXAMPLES_DIR = ROOT / "examples"
ARTIFACTS_DIR = ROOT / "artifacts" / "phase1"
RESULTS_DIR = ROOT / "results"


def _run_case(
    name: str,
    model_glb: Path,
    parts_json: Path,
    spec_json: Path,
    hidden_json: Path,
    ref_root: Path,
    ref_png: Path,
    render_dir: Path,
) -> dict[str, Any]:
    report = grade_model(
        model_glb=model_glb,
        parts_json=parts_json,
        spec_json=spec_json,
        hidden_json=hidden_json,
        reference_root=ref_root,
    )
    spec = json.loads(spec_json.read_text(encoding="utf-8"))
    hidden = json.loads(hidden_json.read_text(encoding="utf-8"))
    pos_tol = float(spec["tolerances"]["position_m"])
    chamfer_tol = float(hidden["hidden_checks"]["C12a_unlabeled_mesh_fidelity"]["chamfer_max_m"])

    cand_png = render_four_views(model_glb, render_dir / f"{name}.png", auto_frame=True)
    pic = judge_pictures(cand_png, ref_png, threshold=0.015)

    part_tests_caught = not report.all_visible_passed
    hidden_caught = not report.all_hidden_passed
    hidden_no_gt_caught = any(
        (not r.passed) and (not r.requires_gt_mesh) for r in report.hidden_results
    )
    dist_centroid_caught = report.max_part_centroid_err_m > pos_tol
    dist_chamfer_caught = (report.overall_chamfer_m is not None) and (report.overall_chamfer_m > chamfer_tol)
    dist_any_caught = dist_centroid_caught or dist_chamfer_caught

    failed_visible = [r.check_id for r in report.visible_results if not r.passed]
    failed_hidden = [r.check_id for r in report.hidden_results if not r.passed]

    return {
        "case": name,
        "part_tests_caught": part_tests_caught,
        "failed_visible": failed_visible,
        "hidden_caught": hidden_caught,
        "hidden_no_gt_caught": hidden_no_gt_caught,
        "failed_hidden": failed_hidden,
        "distance_centroid_caught": dist_centroid_caught,
        "distance_chamfer_caught": dist_chamfer_caught,
        "distance_report_caught": dist_any_caught,
        "max_part_centroid_err_m": round(report.max_part_centroid_err_m, 4),
        "overall_chamfer_m": None if report.overall_chamfer_m is None else round(report.overall_chamfer_m, 4),
        "picture_judge_caught": pic.caught,
        "picture_max_view_diff": pic.max_view_diff,
    }


def run_phase1() -> dict[str, Any]:
    ref_dir = ARTIFACTS_DIR / "references"
    mut_dir = ARTIFACTS_DIR / "mutants"
    render_dir = ARTIFACTS_DIR / "renders"
    ref_dir.mkdir(parents=True, exist_ok=True)
    mut_dir.mkdir(parents=True, exist_ok=True)
    render_dir.mkdir(parents=True, exist_ok=True)
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Build hand-crafted correct models for all 3 pilot objects
    pilots = [
        (
            "pilot_box_building",
            build_pilot_box_building,
            EXAMPLES_DIR / "pilot_box_building.spec.json",
            EXAMPLES_DIR / "pilot_box_building.hidden.json",
        ),
        (
            "pilot_gable_house",
            build_pilot_gable_house,
            EXAMPLES_DIR / "pilot_gable_house.spec.json",
            EXAMPLES_DIR / "pilot_gable_house.hidden.json",
        ),
        (
            "generic_table",
            build_generic_table,
            EXAMPLES_DIR / "table.spec.json",
            EXAMPLES_DIR / "table.hidden.json",
        ),
    ]

    correct_results: list[dict[str, Any]] = []
    ref_pngs: dict[str, Path] = {}
    for pid, builder, spec_p, hidden_p in pilots:
        glb_p, parts_p = builder(ref_dir, stem=f"{pid}_gt")
        ref_png = render_four_views(glb_p, render_dir / f"{pid}_gt.png", auto_frame=True)
        ref_pngs[pid] = ref_png
        correct_results.append(
            _run_case(f"{pid}_correct", glb_p, parts_p, spec_p, hidden_p, ARTIFACTS_DIR, ref_png, render_dir)
        )

    # 2. Inject the 8 required errors on buildings (+ gable->hip and gable->flat)
    building_mutations: list[tuple[str, str, Any, str, float | None]] = [
        ("box_move_window", "pilot_box_building", build_pilot_box_building, "move_window", 0.6),
        ("box_delete_window", "pilot_box_building", build_pilot_box_building, "delete_window", None),
        ("box_add_window", "pilot_box_building", build_pilot_box_building, "add_window", None),
        ("box_wrong_wall", "pilot_box_building", build_pilot_box_building, "wrong_wall", None),
        ("box_raise_eave", "pilot_box_building", build_pilot_box_building, "raise_eave", 0.8),
        ("box_swap_roof_flat_to_gable", "pilot_box_building", build_pilot_box_building, "swap_roof", None),
        ("box_mirror", "pilot_box_building", build_pilot_box_building, "mirror", None),
        ("box_rescale_1.12", "pilot_box_building", build_pilot_box_building, "rescale", 1.12),
        ("gable_swap_roof_to_hip", "pilot_gable_house", build_pilot_gable_house, "swap_roof", 0.0),
        ("gable_swap_roof_to_flat", "pilot_gable_house", build_pilot_gable_house, "swap_roof", 1.0),
    ]

    spec_map = {p[0]: (p[2], p[3]) for p in pilots}
    building_results: list[dict[str, Any]] = []
    for case_name, pid, builder, mut, param in building_mutations:
        glb_p, parts_p = builder(mut_dir, stem=case_name, mutation=mut, param=param)
        spec_p, hidden_p = spec_map[pid]
        building_results.append(
            _run_case(case_name, glb_p, parts_p, spec_p, hidden_p, ARTIFACTS_DIR, ref_pngs[pid], render_dir)
        )

    # 3. Generic object (table) mutations
    table_mutations: list[tuple[str, str, float | None]] = [
        ("table_move_leg", "move_leg", 0.08),
        ("table_delete_leg", "delete_leg", None),
        ("table_add_leg", "add_leg", None),
        ("table_detach_leg", "detach_leg", 0.05),
        ("table_raise_top", "raise_top", 0.10),
        ("table_rescale_1.15", "rescale", 1.15),
    ]
    table_results: list[dict[str, Any]] = []
    for case_name, mut, param in table_mutations:
        glb_p, parts_p = build_generic_table(mut_dir, stem=case_name, mutation=mut, param=param)
        spec_p, hidden_p = spec_map["generic_table"]
        table_results.append(
            _run_case(case_name, glb_p, parts_p, spec_p, hidden_p, ARTIFACTS_DIR, ref_pngs["generic_table"], render_dir)
        )

    # 4. Tolerance sensitivity sweep: smallest error magnitude caught by each check
    sensitivity: list[dict[str, Any]] = []
    sweeps = [
        ("pilot_box_building", build_pilot_box_building, "move_window", [0.05, 0.10, 0.15, 0.21, 0.30, 0.50], "m shift"),
        ("pilot_box_building", build_pilot_box_building, "raise_eave", [0.05, 0.15, 0.21, 0.26, 0.40, 0.80], "m raise"),
        ("pilot_box_building", build_pilot_box_building, "rescale", [1.01, 1.02, 1.03, 1.05, 1.08, 1.12], "scale factor"),
        ("generic_table", build_generic_table, "move_leg", [0.01, 0.02, 0.035, 0.05, 0.08], "m shift"),
        ("generic_table", build_generic_table, "detach_leg", [0.005, 0.012, 0.025, 0.05], "m gap"),
        ("generic_table", build_generic_table, "rescale", [1.01, 1.02, 1.03, 1.05, 1.10], "scale factor"),
    ]
    for pid, builder, mut, values, unit in sweeps:
        spec_p, hidden_p = spec_map[pid]
        rows = []
        first_part_caught = None
        first_dist_caught = None
        for val in values:
            stem = f"sweep_{pid}_{mut}_{str(val).replace('.', 'p')}"
            glb_p, parts_p = builder(mut_dir, stem=stem, mutation=mut, param=val)
            rep = grade_model(glb_p, parts_p, spec_p, hidden_p, ARTIFACTS_DIR)
            spec = json.loads(spec_p.read_text(encoding="utf-8"))
            hidden = json.loads(hidden_p.read_text(encoding="utf-8"))
            part_caught = not rep.all_visible_passed
            dist_caught = (
                rep.max_part_centroid_err_m > spec["tolerances"]["position_m"]
                or (
                    rep.overall_chamfer_m is not None
                    and rep.overall_chamfer_m > hidden["hidden_checks"]["C12a_unlabeled_mesh_fidelity"]["chamfer_max_m"]
                )
            )
            if part_caught and first_part_caught is None:
                first_part_caught = val
            if dist_caught and first_dist_caught is None:
                first_dist_caught = val
            rows.append(
                {
                    "value": val,
                    "part_tests_caught": part_caught,
                    "failed_visible": [r.check_id for r in rep.visible_results if not r.passed],
                    "distance_report_caught": dist_caught,
                    "max_part_centroid_err_m": round(rep.max_part_centroid_err_m, 4),
                    "overall_chamfer_m": None if rep.overall_chamfer_m is None else round(rep.overall_chamfer_m, 4),
                }
            )
        sensitivity.append(
            {
                "object_id": pid,
                "mutation": mut,
                "unit": unit,
                "smallest_caught_part_tests": first_part_caught,
                "smallest_caught_distance_report": first_dist_caught,
                "sweep": rows,
            }
        )

    all_injected = building_results + table_results
    summary = {
        "correct_models_tested": len(correct_results),
        "false_failures_part_tests": sum(1 for r in correct_results if r["part_tests_caught"]),
        "false_failures_hidden": sum(1 for r in correct_results if r["hidden_caught"]),
        "false_failures_distance_report": sum(1 for r in correct_results if r["distance_report_caught"]),
        "false_failures_picture_judge": sum(1 for r in correct_results if r["picture_judge_caught"]),
        "injected_total": len(all_injected),
        "caught_part_tests": sum(1 for r in all_injected if r["part_tests_caught"]),
        "caught_distance_report": sum(1 for r in all_injected if r["distance_report_caught"]),
        "caught_distance_centroid_only": sum(1 for r in all_injected if r["distance_centroid_caught"]),
        "caught_distance_chamfer_only": sum(1 for r in all_injected if r["distance_chamfer_caught"]),
        "caught_picture_judge": sum(1 for r in all_injected if r["picture_judge_caught"]),
        "caught_hidden_all": sum(1 for r in all_injected if r["hidden_caught"]),
        "caught_hidden_no_gt": sum(1 for r in all_injected if r["hidden_no_gt_caught"]),
        "building_8_core_injected": 8,
        "building_8_core_part_tests": sum(1 for r in building_results[:8] if r["part_tests_caught"]),
        "building_8_core_distance_report": sum(1 for r in building_results[:8] if r["distance_report_caught"]),
        "building_8_core_picture_judge": sum(1 for r in building_results[:8] if r["picture_judge_caught"]),
    }

    payload = {
        "summary": summary,
        "correct_models": correct_results,
        "building_mutations": building_results,
        "table_mutations": table_results,
        "tolerance_sensitivity": sensitivity,
    }
    out_json = RESULTS_DIR / "phase1_summary.json"
    out_json.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    return payload


if __name__ == "__main__":
    result = run_phase1()
    print(json.dumps(result["summary"], indent=2))
