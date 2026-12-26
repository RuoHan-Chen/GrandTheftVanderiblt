"""glTF/GLB loading and pure geometric measurements from world-space triangles."""
from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import numpy as np
import trimesh
from scipy.spatial import cKDTree
from shapely.geometry import Polygon
from shapely.ops import unary_union


FACE_NORMALS: dict[str, np.ndarray] = {
    "+Z": np.array([0.0, 0.0, 1.0], dtype=float),
    "-Z": np.array([0.0, 0.0, -1.0], dtype=float),
    "+X": np.array([1.0, 0.0, 0.0], dtype=float),
    "-X": np.array([-1.0, 0.0, 0.0], dtype=float),
    "+Y": np.array([0.0, 1.0, 0.0], dtype=float),
    "-Y": np.array([0.0, -1.0, 0.0], dtype=float),
}


@dataclass(frozen=True)
class PartMesh:
    node: str
    mesh: trimesh.Trimesh
    min_xyz: np.ndarray
    max_xyz: np.ndarray
    center_xyz: np.ndarray
    size_xyz: np.ndarray
    triangle_count: int
    surface_area: float


def load_glb_parts(glb_path: Path) -> tuple[dict[str, PartMesh], trimesh.Trimesh]:
    """Load a GLB and extract each named node's world-space mesh plus the merged scene mesh."""
    loaded = trimesh.load(str(glb_path), force="scene", process=False)
    if isinstance(loaded, trimesh.Trimesh):
        scene = trimesh.Scene(loaded)
    elif isinstance(loaded, trimesh.Scene):
        scene = loaded
    else:
        raise ValueError(f"Unsupported glTF asset type: {type(loaded).__name__}")

    parts: dict[str, PartMesh] = {}
    all_meshes: list[trimesh.Trimesh] = []

    for node_name in scene.graph.nodes_geometry:
        transform, geom_name = scene.graph[node_name]
        geom = scene.geometry[geom_name]
        if not isinstance(geom, trimesh.Trimesh):
            continue
        mesh = geom.copy()
        mesh.apply_transform(transform)
        verts = np.asarray(mesh.vertices, dtype=float)
        faces = np.asarray(mesh.faces, dtype=int)
        if len(verts) == 0 or len(faces) == 0:
            min_xyz = np.zeros(3)
            max_xyz = np.zeros(3)
            area = 0.0
        else:
            min_xyz = verts.min(axis=0)
            max_xyz = verts.max(axis=0)
            area = float(mesh.area)
        center_xyz = 0.5 * (min_xyz + max_xyz)
        size_xyz = max_xyz - min_xyz
        pm = PartMesh(
            node=node_name,
            mesh=mesh,
            min_xyz=min_xyz,
            max_xyz=max_xyz,
            center_xyz=center_xyz,
            size_xyz=size_xyz,
            triangle_count=len(faces),
            surface_area=area,
        )
        # Register under both node_name and geometry name if distinct
        parts[node_name] = pm
        if geom_name not in parts:
            parts[geom_name] = pm
        all_meshes.append(mesh)

    if not all_meshes:
        raise ValueError(f"GLB contains no triangle meshes: {glb_path}")
    merged = trimesh.util.concatenate(all_meshes)
    return parts, merged


def footprint_polygon_xz(mesh: trimesh.Trimesh) -> Polygon:
    """Compute the 2D XZ footprint union of a 3D mesh from its projected triangles."""
    verts = np.asarray(mesh.vertices, dtype=float)
    faces = np.asarray(mesh.faces, dtype=int)
    tris: list[Polygon] = []
    for f in faces:
        pts = [(float(verts[i, 0]), float(verts[i, 2])) for i in f]
        poly = Polygon(pts)
        if poly.is_valid and poly.area > 1e-8:
            tris.append(poly)
    if not tris:
        return Polygon()
    return unary_union(tris).buffer(0)


def polygon_iou(poly_a: Polygon, poly_b: Polygon) -> float:
    if poly_a.is_empty or poly_b.is_empty:
        return 0.0
    inter = poly_a.intersection(poly_b).area
    union = poly_a.union(poly_b).area
    return float(inter / union) if union > 1e-12 else 0.0


def box_iou_3d(min_a: np.ndarray, max_a: np.ndarray, min_b: np.ndarray, max_b: np.ndarray) -> float:
    inter_min = np.maximum(min_a, min_b)
    inter_max = np.minimum(max_a, max_b)
    inter_dims = np.maximum(0.0, inter_max - inter_min)
    inter_vol = float(np.prod(inter_dims))
    vol_a = float(np.prod(np.maximum(0.0, max_a - min_a)))
    vol_b = float(np.prod(np.maximum(0.0, max_b - min_b)))
    union_vol = vol_a + vol_b - inter_vol
    return float(inter_vol / union_vol) if union_vol > 1e-12 else 0.0


def aabb_gap_3d(min_a: np.ndarray, max_a: np.ndarray, min_b: np.ndarray, max_b: np.ndarray) -> float:
    """Euclidean gap between two AABBs (0.0 if touching or overlapping)."""
    sep = np.maximum(0.0, np.maximum(min_a - max_b, min_b - max_a))
    return float(np.linalg.norm(sep))


def dominant_face_normal_deg(mesh: trimesh.Trimesh, expected_face: str) -> float:
    """Angle (deg) between expected outward face normal and the best-aligned significant mesh face."""
    expected = FACE_NORMALS[expected_face]
    normals = np.asarray(mesh.face_normals, dtype=float)
    areas = np.asarray(mesh.area_faces, dtype=float)
    if len(normals) == 0:
        return 180.0
    max_area = float(areas.max())
    # Consider faces with at least 10% of the largest face area (so thin sides do not dominate)
    keep = areas >= 0.1 * max_area
    dots = np.clip(normals[keep] @ expected, -1.0, 1.0)
    best_dot = float(dots.max())
    return float(np.degrees(np.arccos(best_dot)))


def classify_roof(mesh: trimesh.Trimesh) -> tuple[str, float, float, str | None]:
    """Classify roof mesh into (roof_type, eave_y, ridge_y, ridge_axis)."""
    verts = np.asarray(mesh.vertices, dtype=float)
    y_min = float(verts[:, 1].min())
    y_max = float(verts[:, 1].max())
    dx = float(verts[:, 0].max() - verts[:, 0].min())
    dz = float(verts[:, 2].max() - verts[:, 2].min())
    rise = y_max - y_min
    horiz = max(dx, dz, 1e-6)
    if rise <= 0.35 or (rise / horiz) < 0.05:
        return "flat", y_min, y_max, None

    top_mask = verts[:, 1] >= (y_max - 0.15 * rise)
    top_verts = verts[top_mask]
    rx = float(top_verts[:, 0].max() - top_verts[:, 0].min())
    rz = float(top_verts[:, 2].max() - top_verts[:, 2].min())
    if rx >= rz:
        ridge_axis = "X"
        ridge_ratio = rx / max(dx, 1e-6)
    else:
        ridge_axis = "Z"
        ridge_ratio = rz / max(dz, 1e-6)

    roof_type = "gable" if ridge_ratio >= 0.85 else "hip"
    return roof_type, y_min, y_max, ridge_axis


def surface_chamfer_and_p95(
    mesh_a: trimesh.Trimesh,
    mesh_b: trimesh.Trimesh,
    sample_points: int = 10000,
    seed: int = 0,
) -> tuple[float, float]:
    """Bidirectional mean surface distance (Chamfer) and 95th percentile Hausdorff distance."""
    rng = np.random.default_rng(seed)
    pts_a = _sample_surface(mesh_a, sample_points, rng)
    pts_b = _sample_surface(mesh_b, sample_points, rng)
    d_ab, _ = cKDTree(pts_b).query(pts_a)
    d_ba, _ = cKDTree(pts_a).query(pts_b)
    chamfer = 0.5 * (float(d_ab.mean()) + float(d_ba.mean()))
    p95 = max(float(np.percentile(d_ab, 95)), float(np.percentile(d_ba, 95)))
    return chamfer, p95


def _sample_surface(mesh: trimesh.Trimesh, n: int, rng: np.random.Generator) -> np.ndarray:
    areas = np.asarray(mesh.area_faces, dtype=float)
    total = float(areas.sum())
    if total <= 1e-12:
        return np.zeros((n, 3), dtype=float)
    probs = areas / total
    face_idx = rng.choice(len(areas), size=n, p=probs)
    tris = mesh.triangles[face_idx]
    r1 = np.sqrt(rng.random(n))[:, None]
    r2 = rng.random(n)[:, None]
    return (1.0 - r1) * tris[:, 0] + (r1 * (1.0 - r2)) * tris[:, 1] + (r1 * r2) * tris[:, 2]
