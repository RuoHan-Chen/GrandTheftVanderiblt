"""CLI entry point for grading a single model or validating schemas."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from .grader import format_feedback, grade_model


def main() -> int:
    parser = argparse.ArgumentParser(description="Grade a neutral 3D model (.glb + parts.json) against a spec.")
    parser.add_argument("--model", type=Path, required=True, help="Path to model.glb")
    parser.add_argument("--parts", type=Path, required=True, help="Path to parts.json")
    parser.add_argument("--spec", type=Path, required=True, help="Path to spec.json")
    parser.add_argument("--hidden", type=Path, default=None, help="Optional path to hidden.json")
    parser.add_argument("--reference-root", type=Path, default=None, help="Root dir for hidden GT .glb paths")
    parser.add_argument(
        "--arm",
        choices=["none", "distance_report", "part_tests"],
        default="part_tests",
        help="Feedback arm to print",
    )
    parser.add_argument("--json", action="store_true", help="Emit full JSON report")
    args = parser.parse_args()

    report = grade_model(
        model_glb=args.model,
        parts_json=args.parts,
        spec_json=args.spec,
        hidden_json=args.hidden,
        reference_root=args.reference_root,
    )
    if args.json:
        print(json.dumps(report.to_dict(), indent=2))
    else:
        print(format_feedback(report, args.arm))
    return 0 if report.all_visible_passed else 1


if __name__ == "__main__":
    raise SystemExit(main())
