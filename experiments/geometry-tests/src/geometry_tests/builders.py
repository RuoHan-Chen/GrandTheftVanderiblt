"""Hand-built correct pilot models (.glb + parts.json) and controlled error injectors."""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import numpy as np
import trimesh


def _make_box(center_xyz: list[float], size_xyz: list[float], color_rgba: list[int]) -> trimesh.Trimesh:
    mesh = trimesh.creation.box(extents=size_xyz)
    mesh.apply_translation(center_xyz)
    mesh.visual.face_colors = np.tile(np.array(color_rgba, dtype=np.uint8), (len(mesh.faces), 1))
    return mesh


def _make_gable_roof(
    width_x: float,
    depth_z: float,
    eave_y: float,
    ridge_y: float,
    color_rgba: list[int],
) -> trimesh.Trimesh:
    """Triangular prism gable roof with ridge along X."""
    hx = width_x / 2.0
    hz = depth_z / 2.0
    vertices = np.array(
        [
            [-hx, eave_y, -hz],
            [hx, eave_y, -hz],
            [hx, eave_y, hz],
            [-hx, eave_y, hz],
            [-hx, ridge_y, 0.0],
            [hx, ridge_y, 0.0],
        ],
        dtype=float,
    )
    faces = np.array(
        [
            [0, 1, 2], [0, 2, 3],  # bottom
            [3, 2, 5], [3, 5, 4],  # +Z slope
            [1, 0, 4], [1, 4, 5],  # -Z slope
            [0, 3, 4],             # -X gable end
            [2, 1, 5],             # +X gable end
        ],
        dtype=int,
    )
    mesh = trimesh.Trimesh(vertices=vertices, faces=faces, process=False)
    mesh.fix_normals()
    mesh.visual.face_colors = np.tile(np.array(color_rgba, dtype=np.uint8), (len(mesh.faces), 1))
    return mesh


def _make_hip_roof(
    width_x: float,
    depth_z: float,
    eave_y: float,
    ridge_y: float,
    hip_inset: float,
    color_rgba: list[int],
) -> trimesh.Trimesh:
    """Hip roof with all four sides sloping to a shorter central ridge along X."""
    hx = width_x / 2.0
    hz = depth_z / 2.0
    rhx = max(0.05, hx - hip_inset)
    vertices = np.array(
        [
            [-hx, eave_y, -hz],
            [hx, eave_y, -hz],
            [hx, eave_y, hz],
            [-hx, eave_y, hz],
            [-rhx, ridge_y, 0.0],
            [rhx, ridge_y, 0.0],
        ],
        dtype=float,
    )
    faces = np.array(
        [
            [0, 1, 2], [0, 2, 3],  # bottom
            [3, 2, 5], [3, 5, 4],  # +Z slope
            [1, 0, 4], [1, 4, 5],  # -Z slope
            [0, 3, 4],             # -X hip slope
            [2, 1, 5],             # +X hip slope
        ],
        dtype=int,
    )
    mesh = trimesh.Trimesh(vertices=vertices, faces=faces, process=False)
    mesh.fix_normals()
    mesh.visual.face_colors = np.tile(np.array(color_rgba, dtype=np.uint8), (len(mesh.faces), 1))
    return mesh


def export_model(
    out_dir: Path,
    stem: str,
    named_meshes: dict[str, trimesh.Trimesh],
    parts_entries: list[dict[str, Any]],
) -> tuple[Path, Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    scene = trimesh.Scene()
    for node_name, mesh in named_meshes.items():
        scene.add_geometry(mesh, node_name=node_name, geom_name=node_name)
    glb_path = out_dir / f"{stem}.glb"
    parts_path = out_dir / f"{stem}.parts.json"
    glb_bytes = scene.export(file_type="glb")
    glb_path.write_bytes(glb_bytes)
    parts_doc = {
        "schema_version": 1,
        "units": "meters",
        "up_axis": "+Y",
        "front_axis": "+Z",
        "generator": {"tool": "hand", "script": "geometry_tests.builders"},
        "parts": parts_entries,
    }
    parts_path.write_text(json.dumps(parts_doc, indent=2) + "\n", encoding="utf-8")
    return glb_path, parts_path


def _building_parts(
    roof_kind: str,
    eave_y: float = 6.0,
    ridge_y: float | None = None,
    mutation: str | None = None,
    param: float | None = None,
) -> tuple[dict[str, trimesh.Trimesh], list[dict[str, Any]]]:
    """Build either pilot_box_building (flat) or pilot_gable_house (gable), with optional injected error."""
    wall_color = [188, 128, 102, 255]
    roof_color = [88, 96, 108, 255]
    win_color = [96, 152, 198, 255]
    door_color = [110, 72, 48, 255]

    actual_eave = eave_y + (float(param) if mutation == "raise_eave" and param is not None else (0.8 if mutation == "raise_eave" else 0.0))
    actual_roof = roof_kind
    if mutation == "swap_roof":
        actual_roof = "gable" if roof_kind == "flat" else ("hip" if param is None or param == 0 else "flat")

    if ridge_y is None:
        actual_ridge = actual_eave + (0.2 if actual_roof == "flat" else 2.5)
    else:
        actual_ridge = ridge_y + (actual_eave - eave_y)
        if actual_roof == "flat":
            actual_ridge = actual_eave + 0.2
        elif actual_roof in {"gable", "hip"} and actual_ridge <= actual_eave + 0.5:
            actual_ridge = actual_eave + 2.5

    meshes: dict[str, trimesh.Trimesh] = {
        "body_main": _make_box([0.0, actual_eave / 2.0, 0.0], [10.0, actual_eave, 8.0], wall_color),
    }
    if actual_roof == "flat":
        meshes["roof_main"] = _make_box([0.0, actual_eave + 0.1, 0.0], [10.0, 0.2, 8.0], roof_color)
    elif actual_roof == "gable":
        meshes["roof_main"] = _make_gable_roof(10.0, 8.0, actual_eave, actual_ridge, roof_color)
    elif actual_roof == "hip":
        meshes["roof_main"] = _make_hip_roof(10.0, 8.0, actual_eave, actual_ridge, hip_inset=2.5, color_rgba=roof_color)

    parts: list[dict[str, Any]] = [
        {"id": "body_main", "node": "body_main", "role": "body", "subtype": "wing"},
        {
            "id": "roof_main",
            "node": "roof_main",
            "role": "roof",
            "subtype": roof_kind,  # Builder claims expected subtype even when roof geometry is wrong
            "parent": "body_main",
        },
        {
            "id": "door_front_1",
            "node": "door_front_1",
            "role": "opening",
            "subtype": "door",
            "parent": "body_main",
            "face": "+Z",
        },
    ]
    meshes["door_front_1"] = _make_box([-1.5, 1.15, 4.0], [1.2, 2.3, 0.15], door_color)

    front_windows = [
        ("win_front_1", [2.2, 1.75, 4.0]),
        ("win_front_2", [-2.2, 4.35, 4.0]),
        ("win_front_3", [2.2, 4.35, 4.0]),
    ]
    if mutation == "move_window":
        dx = float(param) if param is not None else 0.6
        front_windows[0] = ("win_front_1", [2.2 + dx, 1.75, 4.0])
    elif mutation == "delete_window":
        front_windows = front_windows[1:]
    elif mutation == "add_window":
        front_windows.append(("win_front_4", [0.0, 4.35, 4.0]))

    for wid, pos in front_windows:
        face = "+Z"
        if mutation == "wrong_wall" and wid == "win_front_1":
            pos = [pos[0], pos[1], -4.0]
            face = "-Z"
        meshes[wid] = _make_box(pos, [1.4, 1.5, 0.15], win_color)
        parts.append(
            {"id": wid, "node": wid, "role": "opening", "subtype": "window", "parent": "body_main", "face": face}
        )

    right_windows = [
        ("win_right_1", [5.0, 1.75, 0.0]),
        ("win_right_2", [5.0, 4.35, 0.0]),
    ]
    for wid, pos in right_windows:
        meshes[wid] = _make_box(pos, [0.15, 1.5, 1.4], win_color)
        parts.append(
            {"id": wid, "node": wid, "role": "opening", "subtype": "window", "parent": "body_main", "face": "+X"}
        )

    if mutation == "mirror":
        # Flip X across x = 0 and invert face winding so normals stay outward
        flip_x = np.diag([-1.0, 1.0, 1.0, 1.0])
        for m in meshes.values():
            m.apply_transform(flip_x)
            m.invert()
        for p in parts:
            if p.get("face") == "+X":
                p["face"] = "-X"
            elif p.get("face") == "-X":
                p["face"] = "+X"

    if mutation == "rescale":
        scale = float(param) if param is not None else 1.12
        mat = np.diag([scale, scale, scale, 1.0])
        for m in meshes.values():
            m.apply_transform(mat)

    return meshes, parts


def build_pilot_box_building(
    out_dir: Path,
    stem: str = "pilot_box_building",
    mutation: str | None = None,
    param: float | None = None,
) -> tuple[Path, Path]:
    meshes, parts = _building_parts("flat", eave_y=6.0, ridge_y=6.2, mutation=mutation, param=param)
    return export_model(out_dir, stem, meshes, parts)


def build_pilot_gable_house(
    out_dir: Path,
    stem: str = "pilot_gable_house",
    mutation: str | None = None,
    param: float | None = None,
) -> tuple[Path, Path]:
    meshes, parts = _building_parts("gable", eave_y=6.0, ridge_y=8.5, mutation=mutation, param=param)
    return export_model(out_dir, stem, meshes, parts)


def build_generic_table(
    out_dir: Path,
    stem: str = "generic_table",
    mutation: str | None = None,
    param: float | None = None,
) -> tuple[Path, Path]:
    top_color = [170, 126, 84, 255]
    leg_color = [120, 86, 56, 255]

    top_y = 0.725 + (float(param) if mutation == "raise_top" and param is not None else (0.10 if mutation == "raise_top" else 0.0))
    meshes: dict[str, trimesh.Trimesh] = {
        "tabletop": _make_box([0.0, top_y, 0.0], [1.2, 0.05, 0.7], top_color),
    }
    parts: list[dict[str, Any]] = [
        {"id": "tabletop", "node": "tabletop", "role": "body", "subtype": "top"},
    ]

    legs = [
        ("leg_fl", [-0.52, 0.35, 0.27], [0.06, 0.7, 0.06]),
        ("leg_fr", [0.52, 0.35, 0.27], [0.06, 0.7, 0.06]),
        ("leg_bl", [-0.52, 0.35, -0.27], [0.06, 0.7, 0.06]),
        ("leg_br", [0.52, 0.35, -0.27], [0.06, 0.7, 0.06]),
    ]
    if mutation == "move_leg":
        dx = float(param) if param is not None else 0.08
        legs[0] = ("leg_fl", [-0.52 + dx, 0.35, 0.27], [0.06, 0.7, 0.06])
    elif mutation == "delete_leg":
        legs = legs[1:]
    elif mutation == "add_leg":
        legs.append(("leg_center", [0.0, 0.35, 0.0], [0.06, 0.7, 0.06]))
    elif mutation == "detach_leg":
        gap = float(param) if param is not None else 0.05
        legs[0] = ("leg_fl", [-0.52, (0.7 - gap) / 2.0, 0.27], [0.06, 0.7 - gap, 0.06])

    for lid, pos, sz in legs:
        meshes[lid] = _make_box(pos, sz, leg_color)
        parts.append({"id": lid, "node": lid, "role": "support", "subtype": "leg", "parent": "tabletop"})

    if mutation == "rescale":
        scale = float(param) if param is not None else 1.15
        mat = np.diag([scale, scale, scale, 1.0])
        for m in meshes.values():
            m.apply_transform(mat)

    return export_model(out_dir, stem, meshes, parts)
