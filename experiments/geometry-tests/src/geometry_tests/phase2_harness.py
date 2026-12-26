"""Stateful harness for Phase 2 (9 builder runs: 3 arms x 3 runs, max 8 attempts)."""
from __future__ import annotations

import argparse
import json
import shutil
from pathlib import Path
from typing import Any

from .builders import build_pilot_box_building
from .gate import KeepIfBetterGate
from .grader import format_feedback, grade_model
from .image_judge import judge_pictures, render_four_views
from .schema_validation import validate_file


ROOT = Path(__file__).resolve().parents[2]
EXAMPLES_DIR = ROOT / "examples"
ARTIFACTS_DIR = ROOT / "artifacts" / "phase2"
STATE_PATH = ARTIFACTS_DIR / "phase2_state.json"
SUMMARY_PATH = ROOT / "results" / "phase2_summary.json"

SPEC_PATH = EXAMPLES_DIR / "pilot_box_building.spec.json"
HIDDEN_PATH = EXAMPLES_DIR / "pilot_box_building.hidden.json"

MAX_ATTEMPTS = 8


def _ensure_reference() -> tuple[Path, Path]:
    ref_dir = ARTIFACTS_DIR / "references"
    ref_glb = ref_dir / "pilot_box_building_gt.glb"
    if not ref_glb.exists():
        build_pilot_box_building(ref_dir, stem="pilot_box_building_gt")
    ref_png = ARTIFACTS_DIR / "renders" / "pilot_box_building_gt.png"
    if not ref_png.exists():
        render_four_views(ref_glb, ref_png, auto_frame=True)
    return ref_glb, ref_png


def _load_state() -> dict[str, Any]:
    if STATE_PATH.exists():
        return json.loads(STATE_PATH.read_text(encoding="utf-8"))
    return {"runs": {}}


def _save_state(state: dict[str, Any]) -> None:
    STATE_PATH.parent.mkdir(parents=True, exist_ok=True)
    STATE_PATH.write_text(json.dumps(state, indent=2) + "\n", encoding="utf-8")


def register_run(run_id: str, arm: str, session_id: str, devin_mode: str = "swe21-medium") -> None:
    state = _load_state()
    state["runs"][run_id] = {
        "run_id": run_id,
        "arm": arm,
        "session_id": session_id,
        "devin_mode": devin_mode,
        "attempts": [],
        "gate": {
            "best_attempt": None,
            "best_passed": -1,
            "best_error": float("inf"),
            "accepted": False,
        },
        "status": "running",
        "terminated_reason": None,
        "acus_consumed": None,
        "on_demand_usage_usd": None,
        "protocol_notes": [],
    }
    _save_state(state)


def _normalize_parts_manifest(raw_path: Path, normalized_path: Path) -> None:
    """Normalize prompt-template field names (node_name/parent_id/object_id) to parts.schema.json."""
    data = json.loads(raw_path.read_text(encoding="utf-8"))
    if isinstance(data, dict):
        data.pop("object_id", None)
        parts = data.get("parts")
        if isinstance(parts, list):
            for p in parts:
                if isinstance(p, dict):
                    if "node_name" in p and "node" not in p:
                        p["node"] = p.pop("node_name")
                    if "parent_id" in p and "parent" not in p:
                        p["parent"] = p.pop("parent_id")
    normalized_path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


def record_attempt(
    run_id: str,
    model_glb_src: Path,
    parts_json_src: Path,
    protocol_note: str | None = None,
) -> dict[str, Any]:
    """Copy candidate files, grade visible+hidden+proxy, update gate, return next action."""
    _, ref_png = _ensure_reference()
    state = _load_state()
    run = state["runs"][run_id]
    arm = run["arm"]
    attempt_num = len(run["attempts"]) + 1
    if attempt_num > MAX_ATTEMPTS:
        raise RuntimeError(f"{run_id} already reached {MAX_ATTEMPTS} attempts")

    out_dir = ARTIFACTS_DIR / run_id / f"attempt_{attempt_num}"
    out_dir.mkdir(parents=True, exist_ok=True)
    model_glb = out_dir / "model.glb"
    parts_raw = out_dir / "parts_raw.json"
    parts_json = out_dir / "parts.json"
    shutil.copy2(model_glb_src, model_glb)
    shutil.copy2(parts_json_src, parts_raw)
    try:
        _normalize_parts_manifest(parts_raw, parts_json)
    except Exception:
        shutil.copy2(parts_raw, parts_json)

    parts_schema_errors: list[str] = []
    try:
        parts_schema_errors = validate_file(parts_json, "parts")
    except Exception as exc:
        parts_schema_errors = [f"Invalid JSON: {exc}"]

    report = None
    grade_error: str | None = None
    try:
        report = grade_model(
            model_glb=model_glb,
            parts_json=parts_json,
            spec_json=SPEC_PATH,
            hidden_json=HIDDEN_PATH,
            reference_root=ARTIFACTS_DIR,
        )
    except Exception as exc:
        grade_error = f"{type(exc).__name__}: {exc}"

    pic_result = None
    try:
        cand_png = render_four_views(model_glb, out_dir / "render_4view.png", auto_frame=True)
        pic = judge_pictures(cand_png, ref_png, threshold=0.015)
        pic_result = {
            "mean_abs_diff": pic.mean_abs_diff,
            "max_view_diff": pic.max_view_diff,
            "caught": pic.caught,
            "mode": pic.mode,
        }
    except Exception as exc:
        pic_result = {"error": f"{type(exc).__name__}: {exc}"}

    if report is not None:
        vis_passed = report.visible_passed
        vis_total = report.visible_total
        hid_passed = report.hidden_passed
        hid_total = report.hidden_total
        norm_err = report.total_normalized_error
        all_vis = report.all_visible_passed
        all_hid = report.all_hidden_passed
        failed_vis = [r.check_id for r in report.visible_results if not r.passed]
        failed_hid = [r.check_id for r in report.hidden_results if not r.passed]
        max_centroid = round(report.max_part_centroid_err_m, 4)
        chamfer = round(report.overall_chamfer_m, 4) if report.overall_chamfer_m is not None else None
        raw_feedback = format_feedback(report, arm)
    else:
        vis_passed = 0
        vis_total = 10
        hid_passed = 0
        hid_total = 4
        norm_err = 999.0
        all_vis = False
        all_hid = False
        failed_vis = ["C1_structural_validity"]
        failed_hid = ["C12_ungradable"]
        max_centroid = None
        chamfer = None
        raw_feedback = f"Grader could not load your model: {grade_error}. Fix the GLB/parts.json export and re-attach both files."

    # Update keep-only-if-better gate (authoritative for Arm 3; tracked for all arms)
    gate = KeepIfBetterGate(max_attempts=MAX_ATTEMPTS)
    for prev in run["attempts"]:
        gate.submit(
            f"attempt_{prev['attempt']}",
            prev["visible_passed"],
            prev["visible_total"],
            prev["normalized_error"],
        )
    decision = gate.submit(f"attempt_{attempt_num}", vis_passed, vis_total, norm_err)

    run["gate"] = {
        "best_attempt": gate.best_revision_id,
        "best_passed": gate.best_passed,
        "best_error": round(gate.best_error, 4),
        "accepted": gate.accepted,
    }

    if protocol_note:
        run["protocol_notes"].append(f"attempt_{attempt_num}: {protocol_note}")

    attempt_rec = {
        "attempt": attempt_num,
        "parts_schema_errors": parts_schema_errors,
        "grade_error": grade_error,
        "visible_passed": vis_passed,
        "visible_total": vis_total,
        "all_visible_passed": all_vis,
        "failed_visible": failed_vis,
        "hidden_passed": hid_passed,
        "hidden_total": hid_total,
        "all_hidden_passed": all_hid,
        "failed_hidden": failed_hid,
        "normalized_error": round(norm_err, 4),
        "max_part_centroid_err_m": max_centroid,
        "overall_chamfer_m": chamfer,
        "picture_judge_proxy": pic_result,
        "gate_kept": decision.kept,
        "gate_reason": decision.reason,
    }
    run["attempts"].append(attempt_rec)

    # Decide next action
    should_terminate = False
    reason = None
    feedback_to_send = ""

    if arm == "none":
        should_terminate = True
        reason = "arm1_single_attempt_complete"
    elif all_vis:
        should_terminate = True
        reason = "all_green"
    elif attempt_num >= MAX_ATTEMPTS:
        should_terminate = True
        reason = "max_attempts_reached"
    else:
        if arm == "distance_report":
            feedback_to_send = (
                f"Attempt {attempt_num}/{MAX_ATTEMPTS} evaluation (distance feedback only):\n"
                f"{raw_feedback}\n\n"
                "Please revise your three.js script to reduce these geometric errors, "
                "re-export `model.glb` and `parts.json`, attach BOTH updated files, and wait."
            )
        elif arm == "part_tests":
            gate_line = (
                f"Keep-only-if-better gate: KEPT attempt {attempt_num} as the new best revision "
                f"({vis_passed}/{vis_total} checks passed)."
                if decision.kept
                else f"Keep-only-if-better gate: REJECTED attempt {attempt_num} ({decision.reason}). "
                f"Revert to your best revision ({gate.best_revision_id}, {gate.best_passed}/{vis_total} passed) "
                "and edit from there."
            )
            feedback_to_send = (
                f"Attempt {attempt_num}/{MAX_ATTEMPTS} part-level test results:\n"
                f"{raw_feedback}\n\n"
                f"{gate_line}\n\n"
                "Fix the failing checks, re-export `model.glb` and `parts.json`, "
                "attach BOTH updated files, and wait."
            )

    if should_terminate:
        run["status"] = "finished"
        run["terminated_reason"] = reason

    _save_state(state)
    return {
        "run_id": run_id,
        "arm": arm,
        "attempt": attempt_num,
        "visible": f"{vis_passed}/{vis_total}",
        "hidden": f"{hid_passed}/{hid_total}",
        "all_visible_passed": all_vis,
        "all_hidden_passed": all_hid,
        "failed_visible": failed_vis,
        "failed_hidden": failed_hid,
        "gate_kept": decision.kept,
        "should_terminate": should_terminate,
        "terminated_reason": reason,
        "feedback_to_send": feedback_to_send,
    }


def record_spend(
    run_id: str,
    acus_consumed: float | None,
    on_demand_usage_usd: float | None = None,
    protocol_note: str | None = None,
) -> None:
    state = _load_state()
    run = state["runs"][run_id]
    run["acus_consumed"] = acus_consumed
    run["on_demand_usage_usd"] = on_demand_usage_usd
    if protocol_note:
        run["protocol_notes"].append(protocol_note)
    _save_state(state)


def build_summary() -> dict[str, Any]:
    state = _load_state()
    runs = list(state["runs"].values())
    by_arm: dict[str, list[dict[str, Any]]] = {"none": [], "distance_report": [], "part_tests": []}
    for r in runs:
        by_arm.setdefault(r["arm"], []).append(r)

    arm_stats: dict[str, Any] = {}
    for arm, arm_runs in by_arm.items():
        all_green_vis = 0
        all_green_both = 0
        attempts_list = []
        acus_list = []
        for r in arm_runs:
            if not r["attempts"]:
                continue
            # For Arm 3, final model is the gate-kept best attempt; for Arm 1/2, it is the last attempt.
            if arm == "part_tests" and r["gate"]["best_attempt"]:
                best_idx = int(r["gate"]["best_attempt"].split("_")[1]) - 1
                final = r["attempts"][best_idx]
            else:
                final = r["attempts"][-1]
            if final["all_visible_passed"]:
                all_green_vis += 1
            if final["all_visible_passed"] and final["all_hidden_passed"]:
                all_green_both += 1
            attempts_list.append(len(r["attempts"]))
            if r["acus_consumed"] is not None:
                acus_list.append(float(r["acus_consumed"]))
        arm_stats[arm] = {
            "runs": len(arm_runs),
            "all_green_visible": all_green_vis,
            "all_green_visible_and_hidden": all_green_both,
            "attempts_used": attempts_list,
            "total_acus_consumed": round(sum(acus_list), 4) if acus_list else None,
        }

    total_acus = sum(float(r["acus_consumed"]) for r in runs if r["acus_consumed"] is not None)
    summary = {
        "phase": 2,
        "object_id": "pilot_box_building",
        "builder_mode": "swe21-medium",
        "max_attempts": MAX_ATTEMPTS,
        "arm_summary": arm_stats,
        "total_acus_consumed": round(total_acus, 4),
        "runs": runs,
    }
    SUMMARY_PATH.parent.mkdir(parents=True, exist_ok=True)
    SUMMARY_PATH.write_text(json.dumps(summary, indent=2) + "\n", encoding="utf-8")
    return summary


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Phase 2 harness CLI")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_reg = sub.add_parser("register")
    p_reg.add_argument("--run-id", required=True)
    p_reg.add_argument("--arm", required=True, choices=["none", "distance_report", "part_tests"])
    p_reg.add_argument("--session-id", required=True)
    p_reg.add_argument("--devin-mode", default="swe21-medium")

    p_att = sub.add_parser("attempt")
    p_att.add_argument("--run-id", required=True)
    p_att.add_argument("--model", required=True)
    p_att.add_argument("--parts", required=True)
    p_att.add_argument("--note", default=None)

    p_sp = sub.add_parser("spend")
    p_sp.add_argument("--run-id", required=True)
    p_sp.add_argument("--acus", type=float, default=None)
    p_sp.add_argument("--usd", type=float, default=None)
    p_sp.add_argument("--note", default=None)

    sub.add_parser("summary")

    args = parser.parse_args(argv)
    if args.cmd == "register":
        register_run(args.run_id, args.arm, args.session_id, args.devin_mode)
        print(json.dumps({"registered": args.run_id}))
    elif args.cmd == "attempt":
        res = record_attempt(args.run_id, Path(args.model), Path(args.parts), args.note)
        print(json.dumps(res, indent=2))
    elif args.cmd == "spend":
        record_spend(args.run_id, args.acus, args.usd, args.note)
        print(json.dumps({"updated_spend": args.run_id}))
    elif args.cmd == "summary":
        print(json.dumps(build_summary(), indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
