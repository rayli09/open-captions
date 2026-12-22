#!/usr/bin/env python3
"""1:1 style verification harness (see docs/research/verification.md).

Usage:
    uv run --with pillow python scripts/verify_styles.py cases.json /tmp/verify-out

cases.json:
{
  "kinetic_stack": {
    "ref": "docs/research/style-samples/refs/motion/...jpg",
    "ours": "/tmp/renders/kinetic_mid.jpg",
    "crop": [0.15, 0.42, 0.85, 0.58],
    "midpop": "/tmp/renders/kinetic_midpop.jpg",
    "settled": "/tmp/renders/kinetic_settled.jpg"
  },
  ...
}

For each case: builds a labelled ref|ours contact sheet, samples the
keyword-region accent colour on both sides (mean of saturated pixels),
and if midpop/settled frames are given, reports their gradient-energy
ratio (mid-pop must look softer than settled: ratio < 1).
"""

import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw


def accent_mean(img: Image.Image, crop: list[float]) -> tuple[int, int, int] | None:
    w, h = img.size
    box = (int(crop[0] * w), int(crop[1] * h), int(crop[2] * w), int(crop[3] * h))
    region = img.crop(box).convert("RGB")
    px = list(region.getdata())
    sat = []
    for r, g, b in px:
        mx, mn = max(r, g, b), min(r, g, b)
        if mx > 60 and mx - mn > 45:  # saturated accent pixels only
            sat.append((r, g, b))
    if not sat:
        return None
    n = len(sat)
    return tuple(sum(c[i] for c in sat) // n for i in range(3))


def gradient_energy(img: Image.Image, crop: list[float]) -> float:
    w, h = img.size
    box = (int(crop[0] * w), int(crop[1] * h), int(crop[2] * w), int(crop[3] * h))
    region = img.crop(box).convert("L")
    px = region.load()
    rw, rh = region.size
    total = 0
    count = 0
    for y in range(rh):
        for x in range(rw - 1):
            total += abs(px[x, y] - px[x + 1, y])
            count += 1
    return total / max(count, 1)


def hexcol(rgb: tuple[int, int, int] | None) -> str:
    return "#000000" if rgb is None else "#{:02X}{:02X}{:02X}".format(*rgb)


def main(cases_path: str, out_dir: str) -> None:
    cases = json.loads(Path(cases_path).read_text())
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    for name, case in cases.items():
        ref = Image.open(case["ref"]).convert("RGB")
        ours = Image.open(case["ours"]).convert("RGB")
        crop = case.get("crop", [0.1, 0.35, 0.9, 0.65])
        r_col = accent_mean(ref, crop)
        o_col = accent_mean(ours, crop)
        if r_col and o_col:
            delta = tuple(abs(r_col[i] - o_col[i]) for i in range(3))
            print(
                f"{name}: accent ref {hexcol(r_col)} ours {hexcol(o_col)} channel-delta {delta}"
            )
        else:
            print(
                f"{name}: accent ref {hexcol(r_col)} ours {hexcol(o_col)} (no saturated pixels on one side)"
            )
        if case.get("midpop") and case.get("settled"):
            mid = gradient_energy(Image.open(case["midpop"]).convert("RGB"), crop)
            settled = gradient_energy(Image.open(case["settled"]).convert("RGB"), crop)
            ratio = mid / settled if settled else 0.0
            verdict = "PASS" if ratio < 1.0 else "FAIL"
            print(
                f"{name}: blur-settle ratio {ratio:.2f} (midpop softer than settled: {verdict})"
            )

        # side-by-side sheet, width 540 each
        def fit(im: Image.Image) -> Image.Image:
            return im.resize((540, int(im.height * 540 / im.width)))

        a, b = fit(ref), fit(ours)
        sheet = Image.new(
            "RGB", (a.width + b.width + 16, max(a.height, b.height) + 40), (24, 24, 24)
        )
        sheet.paste(a, (0, 40))
        sheet.paste(b, (a.width + 16, 40))
        d = ImageDraw.Draw(sheet)
        d.text((8, 12), f"REF {name}", fill=(255, 220, 150))
        d.text((a.width + 24, 12), "OURS", fill=(255, 220, 150))
        path = out / f"{name}.jpg"
        sheet.save(path, quality=85)
        print(f"{name}: sheet {path}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
