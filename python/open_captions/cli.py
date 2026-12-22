"""Command line: convert timed words to a subtitle file, list styles, burn in."""

import argparse
import json
import sys
from pathlib import Path

from open_captions.burn import burn
from open_captions.open_captions import Word, ass, preset, preset_names, srt, vtt


def read_words(path: Path) -> list[Word]:
    return [
        Word(text=d["text"], start=float(d["start"]), end=float(d["end"]))
        for d in json.loads(path.read_text(encoding="utf-8"))
    ]


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(
        prog="oc", description="Timed-word captions for video."
    )
    commands = parser.add_subparsers(dest="command", required=True)

    make = commands.add_parser("make", help="words JSON -> .ass/.srt/.vtt file")
    make.add_argument(
        "words", type=Path, help='JSON: [{"text": "...", "start": 0.0, "end": 1.0}]'
    )
    make.add_argument("out", type=Path)
    make.add_argument("--style", choices=preset_names(), default="default")
    make.add_argument("--width", type=int, default=1080)
    make.add_argument("--height", type=int, default=1920)

    commands.add_parser("styles", help="list the style presets")

    b = commands.add_parser(
        "burn", help="burn a words JSON or an .ass file into a video"
    )
    b.add_argument("video", type=Path)
    b.add_argument("out", type=Path)
    b.add_argument(
        "captions",
        type=Path,
        help="a words JSON, laid out for the video's size, or an .ass file",
    )
    b.add_argument("--style", choices=preset_names(), help="for a words JSON")
    b.add_argument("--fontsdir", type=Path, default=None)
    b.add_argument("--fps", default=None)

    args = parser.parse_args(argv)
    if args.command == "styles":
        for name in preset_names():
            s = preset(name, 1080, 1920)
            print(
                f"{name:18} {s.font} {s.size} active={s.active} border={s.border_style} bottom={s.bottom}"
            )
        return
    if args.command == "burn":
        given = args.captions
        if given.suffix == ".json":
            given = read_words(given)
        elif args.style:
            parser.error("--style is for a words JSON; an .ass file has its own")
        burn(
            args.video,
            args.out,
            given,
            style=args.style,
            fps=args.fps,
            fontsdir=args.fontsdir,
        )
        return
    words = read_words(args.words)
    style = preset(args.style, args.width, args.height)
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
