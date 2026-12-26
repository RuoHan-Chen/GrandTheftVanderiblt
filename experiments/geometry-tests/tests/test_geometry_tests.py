"""Unit, schema-validation, gate, and Phase 1 regression tests for geometry-tests."""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

import pytest

from geometry_tests.builders import build_generic_table, build_pilot_box_building, build_pilot_gable_house
from geometry_tests.gate import KeepIfBetterGate
from geometry_tests.grader import format_feedback, grade_model
from geometry_tests.schema_validation import validate_file


ROOT = Path(__file__).resolve().parents[1]
EXAMPLES = ROOT / "examples"


def test_all_example_specs_validate_against_schema() -> None:
    spec_files = sorted(EXAMPLES.glob("*.spec.json"))
    assert len(spec_files) == 3
    for path in spec_files:
        errors = validate_file(path, "spec")
        assert errors == [], f"{path.name} failed spec schema: {errors}"


def test_all_example_hidden_specs_validate_against_schema() -> None:
    hidden_files = sorted(EXAMPLES.glob("*.hidden.json"))
    assert len(hidden_files) == 3
    for path in hidden_files:
        errors = validate_file(path, "hidden")
        assert errors == [], f"{path.name} failed hidden schema: {errors}"


def test_generated_parts_validate_against_schema(tmp_path: Path) -> None:
    for builder, stem in [
        (build_pilot_box_building, "box"),
        (build_pilot_gable_house, "gable"),
        (build_generic_table, "table"),
    ]:
        _, parts_path = builder(tmp_path, stem=stem)
        errors = validate_file(parts_path, "parts")
        assert errors == [], f"{parts_path.name} failed parts schema: {errors}"


@pytest.mark.parametrize(
    ("builder", "stem", "spec_name", "hidden_name"),
    [
        (build_pilot_box_building, "pilot_box_building_gt", "pilot_box_building.spec.json", "pilot_box_building.hidden.json"),
        (build_pilot_gable_house, "pilot_gable_house_gt", "pilot_gable_house.spec.json", "pilot_gable_house.hidden.json"),
        (build_generic_table, "generic_table_gt", "table.spec.json", "table.hidden.json"),
    ],
)
def test_correct_pilot_models_have_zero_false_failures(
    tmp_path: Path,
    builder,
    stem: str,
    spec_name: str,
    hidden_name: str,
) -> None:
    ref_dir = tmp_path / "references"
    glb_path, parts_path = builder(ref_dir, stem=stem)
    report = grade_model(
        model_glb=glb_path,
        parts_json=parts_path,
        spec_json=EXAMPLES / spec_name,
        hidden_json=EXAMPLES / hidden_name,
        reference_root=tmp_path,
    )
    assert report.all_visible_passed, f"False visible failure: {report.to_dict()}"
    assert report.all_hidden_passed, f"False hidden failure: {report.to_dict()}"


def test_all_eight_core_building_errors_caught(tmp_path: Path) -> None:
    ref_dir = tmp_path / "references"
    build_pilot_box_building(ref_dir, stem="pilot_box_building_gt")
    mutations = [
        ("move_window", 0.6, "C6_part_position"),
        ("delete_window", None, "C4_part_count"),
        ("add_window", None, "C4_part_count"),
        ("wrong_wall", None, "C4_part_count"),
        ("raise_eave", 0.8, "C10_roof_geometry"),
        ("swap_roof", None, "C10_roof_geometry"),
        ("mirror", None, "C4_part_count"),
        ("rescale", 1.12, "C2_envelope"),
    ]
    for mut, param, expected_check in mutations:
        glb_path, parts_path = build_pilot_box_building(tmp_path / "mut", stem=mut, mutation=mut, param=param)
        report = grade_model(
            glb_path,
            parts_path,
            EXAMPLES / "pilot_box_building.spec.json",
            EXAMPLES / "pilot_box_building.hidden.json",
            reference_root=tmp_path,
        )
        failed = {r.check_id for r in report.visible_results if not r.passed}
        assert not report.all_visible_passed, f"{mut} was not caught"
        assert expected_check in failed, f"{mut} expected {expected_check}, got {failed}"


def test_gable_to_hip_caught_only_by_part_tests(tmp_path: Path) -> None:
    ref_dir = tmp_path / "references"
    build_pilot_gable_house(ref_dir, stem="pilot_gable_house_gt")
    glb_path, parts_path = build_pilot_gable_house(tmp_path / "mut", stem="hip", mutation="swap_roof", param=0.0)
    report = grade_model(
        glb_path,
        parts_path,
        EXAMPLES / "pilot_gable_house.spec.json",
        EXAMPLES / "pilot_gable_house.hidden.json",
        reference_root=tmp_path,
    )
    failed = [r.check_id for r in report.visible_results if not r.passed]
    assert failed == ["C10_roof_geometry"]
    assert report.max_part_centroid_err_m < 1e-4


def test_keep_only_if_better_gate() -> None:
    gate = KeepIfBetterGate(max_attempts=3)
    d1 = gate.submit("rev1", passed_checks=5, total_checks=10, normalized_error=8.0)
    assert d1.kept and not d1.accepted
    d2 = gate.submit("rev2", passed_checks=4, total_checks=10, normalized_error=6.0)
    assert not d2.kept and gate.best_revision_id == "rev1"
    d3 = gate.submit("rev3", passed_checks=10, total_checks=10, normalized_error=0.2)
    assert d3.kept and d3.accepted and gate.best_revision_id == "rev3"
    with pytest.raises(RuntimeError):
        gate.submit("rev4", passed_checks=10, total_checks=10, normalized_error=0.1)


def test_feedback_arms_never_leak_hidden_checks(tmp_path: Path) -> None:
    ref_dir = tmp_path / "references"
    build_pilot_box_building(ref_dir, stem="pilot_box_building_gt")
    glb_path, parts_path = build_pilot_box_building(tmp_path / "mut", stem="mirror", mutation="mirror")
    report = grade_model(
        glb_path,
        parts_path,
        EXAMPLES / "pilot_box_building.spec.json",
        EXAMPLES / "pilot_box_building.hidden.json",
        reference_root=tmp_path,
    )
    assert format_feedback(report, "none") == ""
    for arm in ("distance_report", "part_tests"):
        text = format_feedback(report, arm)
        assert text
        assert "C12" not in text
        assert "chirality" not in text.lower()


def test_cli_exit_codes(tmp_path: Path) -> None:
    ref_dir = tmp_path / "references"
    ok_glb, ok_parts = build_pilot_box_building(ref_dir, stem="pilot_box_building_gt")
    bad_glb, bad_parts = build_pilot_box_building(tmp_path / "mut", stem="bad", mutation="delete_window")
    env = {"PYTHONPATH": str(ROOT / "src")}

    res_ok = subprocess.run(
        [sys.executable, "-m", "geometry_tests.cli", "--model", str(ok_glb), "--parts", str(ok_parts),
         "--spec", str(EXAMPLES / "pilot_box_building.spec.json"), "--arm", "part_tests", "--json"],
        capture_output=True, text=True, env=env, check=False,
    )
    assert res_ok.returncode == 0
    assert json.loads(res_ok.stdout)["all_visible_passed"] is True

    res_bad = subprocess.run(
        [sys.executable, "-m", "geometry_tests.cli", "--model", str(bad_glb), "--parts", str(bad_parts),
         "--spec", str(EXAMPLES / "pilot_box_building.spec.json"), "--arm", "part_tests"],
        capture_output=True, text=True, env=env, check=False,
    )
    assert res_bad.returncode == 1
    assert "[FAIL] C4_part_count" in res_bad.stdout
