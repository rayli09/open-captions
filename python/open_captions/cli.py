"""Command line: convert timed words to a subtitle file, list styles, burn in."""

import argparse
import json
import sys
from pathlib import Path

from open_captions.burn import burn
from open_captions.open_captions import (
    Style,
    Word,
    ass,
    blender_style,
    default_style,
    dialogue_style,
    netflix_style,
    paper_style,
    plain_style,
    retrieval_style,
    srt,
    uppercase_style,
    vtt,
)

PRESETS: dict[str, Style] = {
    "default": default_style(),
    "netflix": netflix_style(),
    "plain": plain_style("Courier New", "#FFFFFF", "#000000", 2.0),
    "dialogue": dialogue_style(),
    "blender": blender_style(1080, 1920),
    "retrieval": retrieval_style(),
    "upper": uppercase_style(),
    "paper": paper_style(),
}


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(
        prog="open-captions", description="Timed-word captions for video."
    )
    commands = parser.add_subparsers(dest="command", required=True)

    make = commands.add_parser("make", help="words JSON -> .ass/.srt/.vtt file")
    make.add_argument(
        "words", type=Path, help='JSON: [{"text": "...", "start": 0.0, "end": 1.0}]'
    )
    make.add_argument("out", type=Path)
    make.add_argument("--style", choices=sorted(PRESETS), default="default")
    make.add_argument("--width", type=int, default=1080)
    make.add_argument("--height", type=int, default=1920)

    commands.add_parser("styles", help="list the style presets")

    b = commands.add_parser("burn", help="burn an .ass file into a video with ffmpeg")
    b.add_argument("video", type=Path)
    b.add_argument("out", type=Path)
    b.add_argument("captions", type=Path, help="the .ass file")
    b.add_argument("--fontsdir", type=Path, default=None)
    b.add_argument("--fps", default=None)

    args = parser.parse_args(argv)
    if args.command == "styles":
        for name, s in PRESETS.items():
            print(
                f"{name:10} {s.font} {s.size} active={s.active} border={s.border_style} bottom={s.bottom}"
            )
        return
    if args.command == "burn":
        burn(args.video, args.out, args.captions, fps=args.fps, fontsdir=args.fontsdir)
        return
    words = [
        Word(text=d["text"], start=float(d["start"]), end=float(d["end"]))
        for d in json.loads(args.words.read_text(encoding="utf-8"))
    ]
    style = PRESETS[args.style]
    if args.out.suffix == ".ass":
        text = ass(words, args.width, args.height, style)
    elif args.out.suffix == ".srt":
        text = srt(words, style)
    elif args.out.suffix == ".vtt":
        text = vtt(words, style)
    else:
        print(
            f"unknown output suffix {args.out.suffix}: use .ass, .srt or .vtt",
            file=sys.stderr,
        )
        raise SystemExit(2)
    args.out.write_text(text, encoding="utf-8")
    print(args.out)
