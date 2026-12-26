# Automated Geometry Tests for 3D Agent Builds

Self-contained research track inside `experiments/geometry-tests/` (no game code modified).

## Status

- **Phase 0 (Read and define):** Complete. Carried over in [`PHASE0_REPORT.md`](PHASE0_REPORT.md).
- **Phase 1 (Grader + error-injection validation):** Complete. See [`PHASE1_REPORT.md`](PHASE1_REPORT.md) and [`results/phase1_summary.json`](results/phase1_summary.json). Stop-rule gate passed (`16/16` vs `12/16` for distance report; `0/3` false failures).
- **Phase 2 (Probe 1 pilot, 9 SWE-2.1 Medium runs on `pilot_box_building`):** Complete. See [`PHASE2_REPORT.md`](PHASE2_REPORT.md) and [`results/phase2_summary.json`](results/phase2_summary.json). All 9/9 runs reached all-green (`10/10` visible, `4/4` hidden) on attempt 1 (ceiling effect on Arm 1; stop rule not triggered). Waiting on John's go before Phase 3.
- **Phases 3-6:** Not started.

## Setup and commands

```bash
cd experiments/geometry-tests
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt

# Run schema validation, gate, CLI, and Phase 1 unit tests
PYTHONPATH=src .venv/bin/pytest

# Reproduce the full Phase 1 error-injection and sensitivity suite
PYTHONPATH=src .venv/bin/python -m geometry_tests.run_phase1

# Grade a single model from the CLI
PYTHONPATH=src .venv/bin/python -m geometry_tests.cli \
  --model artifacts/phase1/references/pilot_box_building_gt.glb \
  --parts artifacts/phase1/references/pilot_box_building_gt.parts.json \
  --spec examples/pilot_box_building.spec.json \
  --hidden examples/pilot_box_building.hidden.json \
  --reference-root artifacts/phase1 \
  --arm part_tests
```

## Layout

- `schemas/`: Draft-7 JSON Schemas (`parts.schema.json`, `spec.schema.json`, `hidden.schema.json`).
- `examples/`: Specs and held-out hidden specs for `pilot_box_building`, `pilot_gable_house`, and `generic_table`.
- `src/geometry_tests/`: Pure-geometry loader (`geometry.py`), C1-C12 grader and 3 feedback arms (`grader.py`), keep-only-if-better gate (`gate.py`), hand-built pilot models and error injectors (`builders.py`), z-buffered 4-view renderer and picture judge (`image_judge.py`), CLI (`cli.py`), and Phase 1 runner (`run_phase1.py`).
- `tests/`: Schema-validation and unit tests (`test_geometry_tests.py`).
- `results/phase1_summary.json`: Measured Phase 1 numbers.
