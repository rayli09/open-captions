"""Render the preset contact sheet: uv run --with pillow python examples/gallery.py out.png"""

import subprocess
import sys
from pathlib import Path

from open_captions import (
    Style,
    Word,
    blender_style,
    default_style,
    dialogue_style,
    netflix_style,
    paper_style,
    plain_style,
    retrieval_style,
    uppercase_style,
)
from PIL import Image, ImageDraw, ImageFont

WORDS = [
    Word(text="the", start=0.0, end=0.3),
    Word(text="model", start=0.3, end=0.7),
    Word(text="writes", start=0.7, end=1.1),
    Word(text="a", start=1.1, end=1.3),
    Word(text="click.", start=1.3, end=1.8),
]


def find_font(name: str) -> str:
    found = subprocess.run(
        ["fc-match", "-f", "%{file}", name], capture_output=True, text=True, check=False
    ).stdout.strip()
    return found or name


def load(name: str, size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    try:
        return ImageFont.truetype(find_font(name), size)
    except (OSError, ValueError):
        return ImageFont.load_default(size)


def hx(hex_rgb: str) -> tuple[int, int, int]:
    value = hex_rgb.lstrip("#")
    return tuple(int(value[i : i + 2], 16) for i in (0, 2, 4))


def main(out: Path) -> None:
    presets: list[tuple[str, Style]] = [
        ("default", default_style()),
        ("netflix", netflix_style()),
        ("plain", plain_style("Courier New", "#F6F1E7", "#0C0A08", 2.0)),
        ("dialogue", dialogue_style()),
        ("blender", blender_style(1080, 1920)),
        ("retrieval", retrieval_style()),
        ("upper", uppercase_style()),
        ("paper", paper_style()),
    ]
    width, row_h = 1080, 210
    img = Image.new("RGB", (width, row_h * len(presets) + 90), (18, 18, 20))
    draw = ImageDraw.Draw(img, "RGBA")
    title = load("Inter SemiBold", 40)
    label = load("Inter Regular", 26)
    draw.text((40, 24), "open-captions styles", font=title, fill=(245, 245, 245))
    y = 90
    for name, style in presets:
        draw.rounded_rectangle(
            [30, y, width - 30, y + row_h - 16], radius=18, fill=(28, 28, 31)
        )
        draw.text((58, y + 16), name, font=label, fill=(235, 197, 109))
        fnt = load(style.font, style.size)
        words = [w.text.rstrip(",.;:") for w in WORDS]
        if style.upper:
            words = [t.upper() for t in words]
        text = " ".join(words)
        tw = draw.textlength(text, font=fnt)
        if tw > width - 140:
            fnt = load(style.font, int(style.size * (width - 140) / tw))
            tw = draw.textlength(text, font=fnt)
        sx = (width - tw) / 2
        sy = y + 78
        if style.border_style == 3:
            draw.rounded_rectangle(
                [sx - 30, sy - 14, sx + tw + 30, sy + style.size * 1.25 + 14],
                radius=16,
                fill=(0, 0, 0, 191),
            )
        stroke = int(style.outline_width) if style.border_style == 1 else 0
        draw.text(
            (sx, sy),
            text,
            font=fnt,
            fill=hx(style.color),
            stroke_width=stroke,
            stroke_fill=hx(style.outline),
        )
        y += row_h
    out.parent.mkdir(parents=True, exist_ok=True)
    img.save(out)
    print(out)


if __name__ == "__main__":
    main(Path(sys.argv[1] if len(sys.argv) > 1 else "gallery.png"))
