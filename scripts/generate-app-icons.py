#!/usr/bin/env python3
"""Build the iOS icon set from the Troop 789 unit mark.

The source is the square unit logo (compass and 789). Its canvas is white
outside a rounded green tile. iOS masks icons itself, so the white margin is
flood-filled with the troop green and every size is written without alpha.
The 180px home-screen slot is the cleaned source, not an upscale.
"""

from __future__ import annotations

import json
from collections import Counter, deque
from pathlib import Path

from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets" / "brand" / "unit-logo-source.png"
ICON_DIR = ROOT / "assets" / "AppIcon.appiconset"
ICON_1024 = ROOT / "assets" / "icon.png"
SPLASH = ROOT / "assets" / "splash-icon.png"
FAVICON = ROOT / "assets" / "favicon.png"

# Flat background green sampled from the mark. Overwritten by the mode of the
# source's own background pixels when that mode is available.
FALLBACK_GREEN = (12, 46, 29)


def exterior_color(rgb: tuple[int, int, int]) -> bool:
    red, green, blue = rgb
    if min(red, green, blue) < 206:
        return False
    if max(red, green, blue) - min(red, green, blue) > 16:
        return False
    return True


def pale_fringe(rgb: tuple[int, int, int]) -> bool:
    red, green, blue = rgb
    if min(red, green, blue) < 170:
        return False
    if max(red, green, blue) - min(red, green, blue) > 28:
        return False
    return True


def background_green(image: Image.Image) -> tuple[int, int, int]:
    counts: Counter[tuple[int, int, int]] = Counter()
    pixels = image.load()
    width, height = image.size
    for y in range(height):
        for x in range(width):
            red, green, blue = pixels[x, y][:3]
            if green > red + 12 and green > blue + 8 and red < 40 and green < 80 and blue < 55:
                counts[(red, green, blue)] += 1
    return counts.most_common(1)[0][0] if counts else FALLBACK_GREEN


def flood_exterior(image: Image.Image, fill: tuple[int, int, int]) -> Image.Image:
    """Replace the white margin around the rounded mark. Compass whites stay."""
    canvas = image.convert("RGB")
    pixels = canvas.load()
    width, height = canvas.size
    seen = bytearray(width * height)
    mask = bytearray(width * height)
    queue: deque[tuple[int, int]] = deque()
    for start in ((0, 0), (width - 1, 0), (0, height - 1), (width - 1, height - 1)):
        queue.append(start)

    while queue:
        x, y = queue.popleft()
        index = y * width + x
        if seen[index]:
            continue
        seen[index] = 1
        if not exterior_color(pixels[x, y]):
            continue
        mask[index] = 1
        if x + 1 < width:
            queue.append((x + 1, y))
        if x > 0:
            queue.append((x - 1, y))
        if y + 1 < height:
            queue.append((x, y + 1))
        if y > 0:
            queue.append((x, y - 1))

    fringe: list[tuple[int, int]] = []
    for y in range(height):
        for x in range(width):
            index = y * width + x
            if mask[index] or not pale_fringe(pixels[x, y]):
                continue
            neighbors = (
                (x + 1, y),
                (x - 1, y),
                (x, y + 1),
                (x, y - 1),
            )
            if any(
                0 <= nx < width and 0 <= ny < height and mask[ny * width + nx]
                for nx, ny in neighbors
            ):
                fringe.append((x, y))
    for x, y in fringe:
        mask[y * width + x] = 1

    for y in range(height):
        for x in range(width):
            if mask[y * width + x]:
                pixels[x, y] = fill
    return canvas


def downscale(master: Image.Image, size: int) -> Image.Image:
    if master.size == (size, size):
        return master.copy()
    return master.resize((size, size), Image.Resampling.LANCZOS)


def upscale(master: Image.Image, size: int) -> Image.Image:
    enlarged = master.resize((size, size), Image.Resampling.LANCZOS)
    return enlarged.filter(ImageFilter.UnsharpMask(radius=1.4, percent=80, threshold=2))


def write_rgb(image: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    image.convert("RGB").save(path, format="PNG", optimize=True)


def main() -> None:
    source = Image.open(SOURCE)
    fill = background_green(source)
    master = flood_exterior(source, fill)
    if master.size != (180, 180):
        master = master.resize((180, 180), Image.Resampling.LANCZOS)

    marketing = upscale(master, 1024)
    slots = {
        "icon-40.png": 40,
        "icon-60.png": 60,
        "icon-58.png": 58,
        "icon-87.png": 87,
        "icon-80.png": 80,
        "icon-120.png": 120,
        "icon-180.png": 180,
        "icon-1024.png": 1024,
    }
    ICON_DIR.mkdir(parents=True, exist_ok=True)
    for name, size in slots.items():
        image = marketing if size == 1024 else downscale(master, size)
        write_rgb(image, ICON_DIR / name)

    contents = {
        "images": [
            {"size": "20x20", "idiom": "iphone", "scale": "2x", "filename": "icon-40.png"},
            {"size": "20x20", "idiom": "iphone", "scale": "3x", "filename": "icon-60.png"},
            {"size": "29x29", "idiom": "iphone", "scale": "2x", "filename": "icon-58.png"},
            {"size": "29x29", "idiom": "iphone", "scale": "3x", "filename": "icon-87.png"},
            {"size": "40x40", "idiom": "iphone", "scale": "2x", "filename": "icon-80.png"},
            {"size": "40x40", "idiom": "iphone", "scale": "3x", "filename": "icon-120.png"},
            {"size": "60x60", "idiom": "iphone", "scale": "2x", "filename": "icon-120.png"},
            {"size": "60x60", "idiom": "iphone", "scale": "3x", "filename": "icon-180.png"},
            {
                "size": "1024x1024",
                "idiom": "ios-marketing",
                "scale": "1x",
                "filename": "icon-1024.png",
            },
        ],
        "info": {"author": "xcode", "version": 1},
    }
    (ICON_DIR / "Contents.json").write_text(json.dumps(contents, indent=2) + "\n")
    write_rgb(marketing, ICON_1024)
    write_rgb(marketing, SPLASH)
    write_rgb(downscale(master, 48), FAVICON)
    print(f"fill #{fill[0]:02X}{fill[1]:02X}{fill[2]:02X}")
    print(f"wrote {ICON_DIR}")


if __name__ == "__main__":
    main()
