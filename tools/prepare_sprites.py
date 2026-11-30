#!/usr/bin/env python3
"""Prépare les sprites générés sans ajouter de dépendance au jeu."""

from collections import deque
from pathlib import Path
import argparse
import json
import math
import statistics
from PIL import Image, ImageStat

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "assets" / "raw"
OUT = ROOT / "assets" / "sprites"


def background_median(image, frame=8):
    rgb = image.convert("RGB")
    w, h = rgb.size
    pixels = rgb.load()
    samples = []
    for y in range(h):
        for x in range(w):
            if x < frame or x >= w - frame or y < frame or y >= h - frame:
                samples.append(pixels[x, y])
    return tuple(int(statistics.median(p[i] for p in samples)) for i in range(3))


def color_distance_sq(a, b):
    return sum((int(a[i]) - int(b[i])) ** 2 for i in range(3))


def flood_remove(image, tolerance):
    rgba = image.convert("RGBA")
    w, h = rgba.size
    pix = rgba.load()
    bg = background_median(rgba)
    limit = tolerance * tolerance
    seen = bytearray(w * h)
    queue = deque()
    for x in range(w):
        queue.append((x, 0)); queue.append((x, h - 1))
    for y in range(h):
        queue.append((0, y)); queue.append((w - 1, y))
    while queue:
        x, y = queue.popleft()
        index = y * w + x
        if seen[index]:
            continue
        seen[index] = 1
        if color_distance_sq(pix[x, y], bg) > limit:
            continue
        pix[x, y] = (pix[x, y][0], pix[x, y][1], pix[x, y][2], 0)
        if x: queue.append((x - 1, y))
        if x + 1 < w: queue.append((x + 1, y))
        if y: queue.append((x, y - 1))
        if y + 1 < h: queue.append((x, y + 1))

    # Les pixels semi-transparents empruntent la couleur d'un voisin objet opaque.
    source = rgba.copy()
    src = source.load()
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            if pix[x, y][3] != 0:
                continue
            neighbors = []
            for nx, ny in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
                if src[nx, ny][3] and color_distance_sq(src[nx, ny], bg) > limit:
                    neighbors.append(src[nx, ny][:3])
            if not neighbors:
                continue
            distance = math.sqrt(color_distance_sq(src[x, y], bg))
            alpha = int(max(0, min(255, (distance - tolerance * 0.55) / 25 * 255)))
            if alpha <= 0:
                continue
            color = tuple(sum(p[i] for p in neighbors) // len(neighbors) for i in range(3))
            pix[x, y] = (*color, alpha)
    return rgba, bg


def crop_content(image, margin=4):
    bbox = image.getchannel("A").getbbox()
    if not bbox:
        raise ValueError("aucun contenu opaque après détourage")
    x0, y0, x1, y1 = bbox
    x0 = max(0, x0 - margin); y0 = max(0, y0 - margin)
    x1 = min(image.width, x1 + margin); y1 = min(image.height, y1 + margin)
    return image.crop((x0, y0, x1, y1))


def resize_limit(image, max_height=512, max_width=None):
    scale = min(1, max_height / image.height)
    if max_width:
        scale = min(scale, max_width / image.width)
    if scale >= 1:
        return image
    return image.resize((round(image.width * scale), round(image.height * scale)), Image.Resampling.LANCZOS)


def automatic_base_width(image):
    alpha = image.getchannel("A")
    y0 = int(image.height * 0.82)
    bbox = alpha.crop((0, y0, image.width, image.height)).getbbox()
    return bbox[2] - bbox[0] if bbox else image.width


def fringe_ratio(image, bg, tolerance):
    if bg is None:
        return 0.0
    pix = image.load(); w, h = image.size
    edge = []
    limit = tolerance * tolerance
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            if pix[x, y][3] == 0:
                continue
            if any(pix[nx, ny][3] == 0 for nx, ny in ((x-1,y),(x+1,y),(x,y-1),(x,y+1))):
                edge.append(color_distance_sq(pix[x, y], bg) <= limit)
    return (sum(edge) / len(edge) * 100) if edge else 0.0


def correct_fringe(image, bg, tolerance):
    """Remplace la couleur du fond sur le contour par une couleur objet voisine."""
    if bg is None:
        return image
    source = image.copy()
    src = source.load(); pix = image.load(); w, h = image.size
    limit = tolerance * tolerance
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            if src[x, y][3] == 0 or color_distance_sq(src[x, y], bg) > limit:
                continue
            if not any(src[nx, ny][3] == 0 for nx, ny in ((x-1,y),(x+1,y),(x,y-1),(x,y+1))):
                continue
            replacement = None
            for radius in range(1, 9):
                candidates = []
                for nx in range(max(0, x-radius), min(w, x+radius+1)):
                    for ny in (max(0, y-radius), min(h-1, y+radius)):
                        if src[nx, ny][3] > 160 and color_distance_sq(src[nx, ny], bg) > limit:
                            candidates.append(src[nx, ny][:3])
                for ny in range(max(0, y-radius+1), min(h, y+radius)):
                    for nx in (max(0, x-radius), min(w-1, x+radius)):
                        if src[nx, ny][3] > 160 and color_distance_sq(src[nx, ny], bg) > limit:
                            candidates.append(src[nx, ny][:3])
                if candidates:
                    replacement = tuple(sum(p[i] for p in candidates) // len(candidates) for i in range(3))
                    break
            if replacement:
                pix[x, y] = (*replacement, src[x, y][3])
    return image


def prepare_floor(source, report):
    tile_dir = OUT / "floor_tiles"
    tile_dir.mkdir(parents=True, exist_ok=True)
    origins = [0, 313, 627, 940]
    names = []
    for row, y in enumerate(origins):
        for column, x in enumerate(origins):
            tile = source.crop((x + 3, y + 3, x + 310, y + 310)).convert("RGB")
            name = f"tile_{row * 4 + column:02d}.png"
            tile.save(tile_dir / name, optimize=True)
            names.append(f"floor_tiles/{name}")
    report.append("floor_marble: 16 dalles de 307 px")
    return names


def prepare_wall(source, report):
    rgb = source.convert("RGB")
    row_lum = []
    for y in range(rgb.height):
        mean = ImageStat.Stat(rgb.crop((0, y, rgb.width, y + 1))).mean
        row_lum.append(sum(mean) / (3 * 255))
    top = 0
    while top < rgb.height and row_lum[top] < 0.12: top += 1
    bottom = rgb.height
    while bottom > top and row_lum[bottom - 1] < 0.12: bottom -= 1
    wall = rgb.crop((0, top, rgb.width, bottom))
    wall = resize_limit(wall.convert("RGBA"), 512)
    left = ImageStat.Stat(wall.crop((0, 0, 1, wall.height)).convert("RGB")).mean
    right = ImageStat.Stat(wall.crop((wall.width - 1, 0, wall.width, wall.height)).convert("RGB")).mean
    seam = sum(abs(left[i] - right[i]) for i in range(3)) / (3 * 255)
    wall.save(OUT / "wall_strip.png", optimize=True)
    report.append(f"wall_strip: lignes {top}..{bottom - 1}, raccord {seam * 100:.2f}%")
    return wall, seam, top, source.height - bottom


def align_displays(processed, metadata, report):
    first = processed["display_full"]
    second = processed["display_empty"]
    target_width = max(first.width, second.width)
    aligned = {}
    offsets = {}
    for name, image in (("display_full", first), ("display_empty", second)):
        if image.width != target_width:
            ratio = target_width / image.width
            image = image.resize((target_width, round(image.height * ratio)), Image.Resampling.LANCZOS)
        aligned[name] = image
    target_height = max(image.height for image in aligned.values())
    for name, image in aligned.items():
        canvas = Image.new("RGBA", (target_width, target_height))
        dy = target_height - image.height
        canvas.alpha_composite(image, (0, dy))
        processed[name] = canvas
        offsets[name] = {"x": 0, "y": dy}
        metadata[name]["baseW"] = target_width
    report.append(f"alignement vitrines: {offsets}")
    return offsets


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--manifest", default=str(ROOT / "tools" / "sprites.json"))
    args = parser.parse_args()
    specs = json.loads(Path(args.manifest).read_text())
    OUT.mkdir(parents=True, exist_ok=True)
    processed = {}; metadata = {}; reports = []; failures = []
    floor_tiles = []; wall_info = None
    for spec in specs:
        name = spec["name"]
        source_path = RAW / f"{name}.png"
        try:
            source = Image.open(source_path)
            if spec["kind"] == "floor":
                floor_tiles = prepare_floor(source, reports)
                continue
            if spec["kind"] == "wall":
                wall, seam, top, bottom = prepare_wall(source, reports)
                wall_info = {"w": wall.width, "h": wall.height, "seamDifference": seam,
                             "mirrorAlternate": seam > 0.15, "cropTop": top, "cropBottom": bottom}
                continue
            bg = None
            if spec["background"] == "auto":
                image, bg = flood_remove(source, spec.get("tolerance", 60))
                image = crop_content(image)
            else:
                image = crop_content(source.convert("RGBA"))
            image = resize_limit(image, spec.get("maxHeight", 512), spec.get("maxWidth"))
            if bg is not None:
                image = correct_fringe(image, bg, spec.get("tolerance", 60))
            processed[name] = image
            ratio = spec.get("baseWRatio")
            metadata[name] = {"baseW": round(image.width * ratio) if ratio else automatic_base_width(image),
                              "background": bg, "tolerance": spec.get("tolerance", 60)}
        except Exception as error:
            failures.append({"name": name, "reason": str(error)})
            reports.append(f"ÉCHEC {name}: {error}")
    offsets = align_displays(processed, metadata, reports) if {"display_full", "display_empty"} <= processed.keys() else {}
    manifest = {"sprites": {}, "floorTiles": floor_tiles, "wall": wall_info,
                "displayAlignment": offsets, "failures": failures}
    for name, image in processed.items():
        path = OUT / f"{name}.png"
        image.save(path, optimize=True)
        info = metadata[name]
        fringe = fringe_ratio(image, info["background"], info["tolerance"])
        if fringe >= 1:
            failures.append({"name": name, "reason": f"frange {fringe:.2f}% >= 1%"})
        manifest["sprites"][name] = {"w": image.width, "h": image.height,
            "baseW": info["baseW"], "anchorX": image.width / 2, "anchorY": image.height,
            "fringePercent": round(fringe, 4)}
        reports.append(f"{name}: {image.width}x{image.height}, baseW={info['baseW']}, frange={fringe:.3f}%")
    manifest["failures"] = failures
    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False))
    total = sum(p.stat().st_size for p in OUT.rglob("*.png"))
    reports.append(f"poids total: {total / 1024 / 1024:.2f} Mo")
    print("\n".join(reports))
    if failures:
        print("Échecs:", json.dumps(failures, ensure_ascii=False))


if __name__ == "__main__":
    main()
