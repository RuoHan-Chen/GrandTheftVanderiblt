"""Exact z-buffered multi-view 3D renderer and deterministic picture-judging baseline."""
from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from .geometry import load_glb_parts


# (name, yaw_deg around +Y from +Z toward +X, pitch_deg elevation above XZ)
VIEWS: list[tuple[str, float, float]] = [
    ("front_+Z", 0.0, 6.0),
    ("right_+X", 90.0, 6.0),
    ("oblique_fr", 38.0, 24.0),
    ("oblique_bl", -142.0, 24.0),
]


@dataclass(frozen=True)
class PictureJudgeResult:
    mean_abs_diff: float
    max_view_diff: float
    per_view_diff: dict[str, float]
    caught: bool
    threshold: float
    mode: str


def _camera_basis(yaw_deg: float, pitch_deg: float) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Return orthonormal (right, up, forward_to_camera) vectors in glTF +Y up, +Z front space."""
    yaw = np.radians(yaw_deg)
    pitch = np.radians(pitch_deg)
    # Vector pointing from origin toward camera
    cam_dir = np.array(
        [np.cos(pitch) * np.sin(yaw), np.sin(pitch), np.cos(pitch) * np.cos(yaw)],
        dtype=float,
    )
    cam_dir /= np.linalg.norm(cam_dir)
    world_up = np.array([0.0, 1.0, 0.0], dtype=float)
    right = np.cross(world_up, cam_dir)
    n_r = np.linalg.norm(right)
    right = right / n_r if n_r > 1e-8 else np.array([1.0, 0.0, 0.0], dtype=float)
    up = np.cross(cam_dir, right)
    up /= np.linalg.norm(up)
    return right, up, cam_dir


def _rasterize_view(
    verts: np.ndarray,
    faces: np.ndarray,
    face_colors: np.ndarray,
    face_normals: np.ndarray,
    center: np.ndarray,
    radius: float,
    yaw_deg: float,
    pitch_deg: float,
    size: int = 256,
) -> np.ndarray:
    """Exact z-buffered orthographic rasterizer with Lambertian shading."""
    right, up, cam_dir = _camera_basis(yaw_deg, pitch_deg)
    light_dir = cam_dir * 0.75 + up * 0.55 + right * 0.35
    light_dir /= np.linalg.norm(light_dir)

    rel = verts - center[None, :]
    x_cam = rel @ right
    y_cam = rel @ up
    z_cam = rel @ cam_dir  # larger = closer to camera

    px = (x_cam / (2.0 * radius) + 0.5) * (size - 1)
    py = (0.5 - y_cam / (2.0 * radius)) * (size - 1)

    img = np.full((size, size, 3), 245, dtype=np.uint8)
    zbuf = np.full((size, size), -np.inf, dtype=float)

    for fi, tri in enumerate(faces):
        x0, x1, x2 = px[tri[0]], px[tri[1]], px[tri[2]]
        y0, y1, y2 = py[tri[0]], py[tri[1]], py[tri[2]]
        z0, z1, z2 = z_cam[tri[0]], z_cam[tri[1]], z_cam[tri[2]]

        min_x = max(0, int(np.floor(min(x0, x1, x2))))
        max_x = min(size - 1, int(np.ceil(max(x0, x1, x2))))
        min_y = max(0, int(np.floor(min(y0, y1, y2))))
        max_y = min(size - 1, int(np.ceil(max(y0, y1, y2))))
        if min_x > max_x or min_y > max_y:
            continue

        denom = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
        if abs(denom) < 1e-8:
            continue

        xs = np.arange(min_x, max_x + 1, dtype=float)[None, :]
        ys = np.arange(min_y, max_y + 1, dtype=float)[:, None]
        w0 = ((y1 - y2) * (xs - x2) + (x2 - x1) * (ys - y2)) / denom
        w1 = ((y2 - y0) * (xs - x2) + (x0 - x2) * (ys - y2)) / denom
        w2 = 1.0 - w0 - w1
        mask = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
        if not mask.any():
            continue

        z_interp = w0 * z0 + w1 * z1 + w2 * z2
        sub_z = zbuf[min_y : max_y + 1, min_x : max_x + 1]
        update = mask & (z_interp > sub_z)
        if not update.any():
            continue

        shade = 0.45 + 0.55 * abs(float(face_normals[fi] @ light_dir))
        rgb = np.clip(face_colors[fi, :3] * shade, 0, 255).astype(np.uint8)
        sub_z[update] = z_interp[update]
        sub_img = img[min_y : max_y + 1, min_x : max_x + 1]
        sub_img[update] = rgb

    return img


def render_four_views(glb_path: Path, out_png: Path, auto_frame: bool = True, fixed_radius: float | None = None) -> Path:
    """Render a crisp 2x2 z-buffered multi-view PNG (512x512) of a GLB mesh."""
    _, merged = load_glb_parts(glb_path)
    verts = np.asarray(merged.vertices, dtype=float)
    faces = np.asarray(merged.faces, dtype=int)
    normals = np.asarray(merged.face_normals, dtype=float)
    if hasattr(merged.visual, "face_colors") and len(merged.visual.face_colors) == len(faces):
        fcolors = np.asarray(merged.visual.face_colors, dtype=float)
    else:
        fcolors = np.tile(np.array([180.0, 180.0, 180.0, 255.0]), (len(faces), 1))

    center = 0.5 * (verts.min(axis=0) + verts.max(axis=0))
    span = float(np.linalg.norm(verts.max(axis=0) - verts.min(axis=0)))
    radius = (0.62 * span) if (auto_frame or fixed_radius is None) else fixed_radius

    tile = 256
    canvas = Image.new("RGB", (tile * 2, tile * 2), (245, 245, 245))
    draw = ImageDraw.Draw(canvas)
    positions = [(0, 0), (tile, 0), (0, tile), (tile, tile)]

    for (label, yaw, pitch), (ox, oy) in zip(VIEWS, positions):
        arr = _rasterize_view(verts, faces, fcolors, normals, center, radius, yaw, pitch, size=tile)
        canvas.paste(Image.fromarray(arr), (ox, oy))
        draw.text((ox + 8, oy + 6), label, fill=(30, 30, 30))

    out_png.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_png)
    return out_png


def judge_pictures(
    candidate_png: Path,
    reference_png: Path,
    threshold: float = 0.015,
) -> PictureJudgeResult:
    """Compare 2x2 auto-framed rendered views of candidate vs reference.

    Normalized mean absolute RGB difference per view (0.0 = identical, 1.0 = max).
    Auto-framed rendering mirrors standard VLM picture judges: global scale errors
    produce 0.0 difference and small opening shifts change <1% of pixels.
    """
    cand = np.asarray(Image.open(candidate_png).convert("RGB"), dtype=float) / 255.0
    ref = np.asarray(Image.open(reference_png).convert("RGB"), dtype=float) / 255.0
    h, w, _ = cand.shape
    hh, hw = h // 2, w // 2
    quads = [
        ("front_+Z", cand[:hh, :hw], ref[:hh, :hw]),
        ("right_+X", cand[:hh, hw:], ref[:hh, hw:]),
        ("oblique_fr", cand[hh:, :hw], ref[hh:, :hw]),
        ("oblique_bl", cand[hh:, hw:], ref[hh:, hw:]),
    ]
    per_view = {name: float(np.abs(a - b).mean()) for name, a, b in quads}
    mean_diff = float(np.mean(list(per_view.values())))
    max_diff = float(np.max(list(per_view.values())))
    return PictureJudgeResult(
        mean_abs_diff=round(mean_diff, 5),
        max_view_diff=round(max_diff, 5),
        per_view_diff={k: round(v, 5) for k, v in per_view.items()},
        caught=max_diff > threshold,
        threshold=threshold,
        mode="deterministic_4view_zbuffered_autoframed_rgb_diff",
    )
