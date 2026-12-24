# /// script
# dependencies = ["numpy", "pillow"]
# ///
"""The one command that says whether the renderer can be trusted. Leaves with 1 if anything is wrong.

    ~/Movies/caption-references/to-100/slot uv run tests/proof.py            everything
    ... tests/proof.py values random --seed 9000 --count 300 --shrink        some of it, other drawings, failures cut down

Parts: features  the drawings made by hand in tests/features.html
       shaders   what pages do with WebGL, tests/shaders.html
       paints    gradients, patterns, pictures and pixels, tests/paints.html
       veils     shadows and filters, tests/veils.html
       lines     dashes, outlined words, Path2D, settings of texts, tests/lines.html
       sheets    whole pages of HTML, CSS and SVG, tests/sheets, each for things that once were wrong
       values    one picture for every value of every range in src/proven.json
       video     a video with one unproven thing in it must not be written
       kept      drawings that once failed, tests/kept.json
       random    drawings by chance out of all that is proven
       teeth     old faults put back must be caught (tests/teeth.py)
       pages     three whole pages, every frame
The rule in all of them: what kinora does not refuse must pass tools/compare.py, and what should be refused is.
Chrome's own pictures are kept in work/keys under a name made of the page, stage.js and Chrome's version: a new one makes a new key."""
import argparse, contextlib, hashlib, io, json, os, re, shutil, subprocess, sys, time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
os.chdir(ROOT); sys.path.insert(0, str(ROOT / "tools"))
from compare import judge, load

STAGE_JS = ROOT.parent / "stage/src/stage.js"
KEY_MAKER = ROOT / "tools/answer-key/target/release/answer-key"
WORK = ROOT / "work/proof"
PARTS = 3   # pictures for one random drawing
MANY = "faint: more than one in a hundred"

def chrome():
    """The Chrome that `oc render` would pick (chrome.rs), and its version."""
    builds = [p for p in (Path.home() / "Library/Caches/ms-playwright").glob("chromium_headless_shell-*/*/chrome-headless-shell")]
    best = max(builds, key=lambda p: int(p.parent.parent.name.rsplit("-", 1)[1]), default=Path("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"))
    return best, subprocess.run([best, "--version"], capture_output=True, text=True).stdout.strip()

def run(*command, **more):
    return subprocess.run([str(c) for c in command], capture_output=True, text=True, **more)

def stage(name, html, frames):
    folder = WORK / name; folder.mkdir(parents=True, exist_ok=True)
    (folder / "index.html").write_text(html)
    white = WORK / "white.mp4"
    if not white.exists(): run("ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "color=white:s=480x270:r=10", "-frames:v", 9000, "-pix_fmt", "yuv420p", white)
    (folder / "stage.json").write_text(json.dumps(dict(source=str(white), rate="10/1", width=480, height=270, footage=[480, 270], frames=frames, words=[]) | {"from": 0.0}))
    return folder

def ours(folder, kinora):
    """Draws a stage; gives the folder of pictures, what each one is, and why any was refused."""
    out = WORK / "ours" / folder.name; shutil.rmtree(out, ignore_errors=True)
    done = run(kinora, folder, out); names, no, said = {}, {}, done.stderr
    for n, name, expect, count in re.findall(r"^drawing (\d+) (\S+) (\w+) (\d+)$", said, re.M): names[n] = (name, expect, int(count))
    for n, why in re.findall(r"^refused (\d+) (.*)$", said, re.M): no.setdefault(n, []).append(why)
    if done.returncode: names["99999"] = (f"kinora stopped after {len(names)} pictures: {(re.search(r'panicked at .*|.*rror.*', said) or [said[-300:]])[0][:200]}", "any", 0)
    return out, names, no, said

def key(folder, frames, run_of=1):
    path, version = chrome()
    mark = hashlib.sha1(((folder / "index.html").read_text() + STAGE_JS.read_text() + version + f"{frames} {run_of}").encode()).hexdigest()[:12]
    out = ROOT / "work/keys" / f"{folder.name}-{mark}"
    if not (out / "chrome.txt").exists():
        shutil.rmtree(out, ignore_errors=True)
        said = run(KEY_MAKER, folder, out, 0, frames - 1, 1, run_of, env=os.environ | {"OPEN_CAPTIONS_CHROME": str(path)})
        if said.returncode: raise SystemExit(f"Chrome's pictures of {folder.name} failed: {said.stderr[-1500:]}")
        (out / "chrome.txt").write_text(version + "\n")
    return out

def one(pair):
    mine, theirs = pair
    return judge(load(mine), load(theirs)) if mine.exists() and theirs.exists() else ("FAIL", None)

def faint(mark):
    """In drawings by chance, and in those kept from them, a FAIL of a few pixels at an edge is told apart: the user accepts those there, and
    nowhere else. far is in percent. Not to be widened: what is beyond is fixed or refused."""
    kind, m = mark
    return ("faint", m) if kind == "FAIL" and m and m["far"] <= .03 and (m["flat"] <= 3 or m["far"] <= .006) and m["mean"] <= 16 else mark

def look(names, mine, theirs, no):
    """Every picture's mark, by its number."""
    order = sorted(names)
    with ProcessPoolExecutor(6) as pool: return dict(zip(order, pool.map(one, [(mine / f"{n}.png", theirs / f"{n}.png") for n in order], chunksize=16)))

def told(title, names, marks, no, wrong, tell=12):
    """Prints a part's sum and what is wrong in it."""
    count = {m: sum(marks[n][0] == m and n not in no for n in names) for m in ("same", "edges", "faint", "FAIL")}
    print(f"{title}: {len(names)} pictures: {count['same']} same, {count['edges']} edges, {count['FAIL']} FAIL, {len(no)} refused; {len(wrong)} wrong", flush=True)
    if title in ("kept", "random"):
        few = [n for n in sorted(names) if marks[n][0] == "faint" and n not in no]
        print(f"  faint: {len(few)} of {len(names)}" + "".join(f"\n    {n} {names[n][0]}: {numbers(marks[n][1])}" for n in few), flush=True)
    for line in wrong[:tell]: print("  " + line)
    if len(wrong) > tell: print(f"  and {len(wrong) - tell} more, in work/proof/{title}.txt")
    (WORK / f"{title}.txt").write_text("".join(f"{n} {names[n][0]} {names[n][1]} {marks[n][0]} {'refused' if n in no else 'drawn'} {json.dumps(marks[n][1])} {'; '.join(no.get(n, []))}\n" for n in sorted(names)))

def numbers(m): return f"far {m['far']:.3f} % most {m['most']} flat {m['flat']} stray {m['stray']} mean {m['mean']:.1f}" if m else "no picture"

def judged(title, names, marks, no):
    wrong = []
    for n, (name, expect, _) in sorted(names.items()):
        mark, m = marks[n]
        if expect == "nothing": wrong.append(f"{n} {name}: a range without a drawing")
        elif expect == "refused" and n not in no: wrong.append(f"{n} {name}: should be refused, and was drawn: {mark}")
        elif expect == "proven" and n in no: wrong.append(f"{n} {name}: refused: {no[n][0]}")
        elif n not in no and mark == "FAIL": wrong.append(f"{n} {name}: FAIL {numbers(m)}")
    told(title, names, marks, no, wrong)
    return wrong

def features(kinora, page="features", expect="any"):
    html = (ROOT / f"tests/{page}.html").read_text(); all = re.findall(r'(?:^   |,) "([a-z-]+)": (?:\(\) =>|[a-z]+\([\d.]+\)(?=,))', html, re.M)
    folder = stage(page, html, len(all)); mine, _, no, _ = ours(folder, kinora)
    names = {f"{i:05}": (name, expect, 0) for i, name in enumerate(all)}
    return judged(page, names, look(names, mine, key(folder, len(all)), no), no)

def shaders(kinora): return features(kinora, "shaders", "proven")
def veils(kinora): return features(kinora, "veils", "proven")
def lines(kinora): return features(kinora, "lines", "proven")
def paints(kinora): return features(kinora, "paints", "proven")

def sheets(kinora):
    """Whole pages, one after the other. How many pictures one has stands at its end, if more than one."""
    wrong, sums = [], dict.fromkeys(("same", "edges"), 0)
    for page in sorted((ROOT / "tests/sheets").glob("*.html")):
        html = page.read_text(); frames = int((re.search(r"<!-- pictures: (\d+) -->", html) or [0, 1])[1])
        folder = stage(f"sheet-{page.stem}", html, frames); about = json.loads((folder / "stage.json").read_text())
        (folder / "stage.json").write_text(json.dumps(about | dict(source=None, rate="30/1", width=1920, height=1080, footage=[1920, 1080])))
        mine, _, no, said = ours(folder, kinora); theirs = key(folder, frames)
        for i in range(frames):
            mark, m = one((mine / f"{i:05}.png", theirs / f"{i:05}.png"))
            if mark in sums and not no: sums[mark] += 1
            else: wrong.append(f"{page.stem} {i}: {'; '.join(sum(no.values(), [])) or f'{mark} {numbers(m)}' if mine.exists() and list(mine.iterdir()) else said[-200:]}")
    print(f"sheets: {sums['same']} same, {sums['edges']} edges; {len(wrong)} wrong"); [print("  " + w) for w in wrong]
    return wrong

def filled(page, **what):
    html = (ROOT / "tests" / page).read_text().replace("{/*PROVEN*/}", (ROOT / "src/proven.json").read_text())
    for k, v in what.items(): html = re.sub(rf"\w+/\*{k}\*/", lambda _: v, html)
    return html

def values(kinora):
    html = filled("values.html"); folder = stage("values", html, 1)
    _, names, _, said = ours(folder, kinora)
    if not names: print(said[-1500:]); return ["values: the page does not start"]
    frames = names["00000"][2]; folder = stage("values", html, frames); mine, names, no, _ = ours(folder, kinora)
    return judged("values", names, look(names, mine, key(folder, frames), no), no)

def drawings(title, kinora, html, count, PARTS=PARTS):
    folder = stage(title, html.replace("PARTS = 3", f"PARTS = {PARTS}"), count * PARTS); mine, names, no, said = ours(folder, kinora)
    parts = {int(k): json.loads(v) for k, v in re.findall(r"^parts (\d+) (.*)$", said, re.M)}
    # What was refused in one picture is still seen in the next ones of the same drawing.
    for n in list(no):
        for i in range(int(n), (int(n) // PARTS + 1) * PARTS): no.setdefault(f"{i:05}", no[n])
    return names, {n: faint(m) for n, m in look(names, mine, key(folder, count * PARTS, PARTS), no).items()}, no, parts

def twice(kinora, names, marks, no, parts):
    """Chrome does not always draw the same picture for the same drawing. What fails is asked of it again, alone: if ours is the same as
    before, to the last bit, and passes against that picture, the two of Chrome's differ and ours is one of them. Those are listed."""
    bad = sorted({int(n) // PARTS for n in names if n not in no and marks[n][0] == "FAIL"})[:24]
    before = {n: load(WORK / "ours/random" / f"{n}.png") for k in bad for n in (f"{k * PARTS + i:05}" for i in range(PARTS))}
    for k in bad:
        _, alone, *_ = drawings("again", kinora, filled("random.html", GIVEN=json.dumps([dict(name="again", parts=parts[k])])), 1)
        for i in range(PARTS):
            n, m = f"{k * PARTS + i:05}", alone[f"{i:05}"]
            if marks[n][0] == "FAIL" and m[0] in ("same", "edges") and (load(WORK / "ours/again" / f"{i:05}.png") == before[n]).all():
                print(f"  Chrome drew {names[n][0]} in two ways, ours is one of them: {numbers(marks[n][1])}, asked again: {numbers(m[1])}", flush=True); marks[n] = m

def random(kinora, seed, count):
    names, marks, no, parts = drawings("random", kinora, filled("random.html", SEED=str(seed), TELL="true"), count)
    twice(kinora, names, marks, no, parts)
    wrong = judged("random", {n: (a, "any", c) for n, (a, _, c) in names.items()}, marks, no)
    if len(no) > .1 * len(names): wrong.append(f"{len(no)} of {len(names)} refused: the drawings no longer try what is proven"); print("  " + wrong[-1])
    if (few := sum(marks[n][0] == "faint" and n not in no for n in names)) > .01 * len(names): wrong.append(f"{few} of {len(names)} {MANY}"); print("  " + wrong[-1])
    bad = sorted({int(n) // PARTS for n in names if n not in no and marks[n][0] in ("FAIL", "faint")})
    return wrong, [dict(name=f"seed-{seed + k}", parts=parts[k]) for k in bad]

def kept(kinora):
    all = json.loads((ROOT / "tests/kept.json").read_text())
    names, marks, no, _ = drawings("kept", kinora, filled("random.html", GIVEN=json.dumps(all)), len(all), 1)
    return judged("kept", {n: (a, "any", c) for n, (a, _, c) in names.items()}, marks, no)

def video(kinora):
    """A video is written if all in it is proven, and neither written nor left half done if one frame of it is not; the call and the value are told."""
    wrong = []
    for name, step, told in [("good", "g.fillRect(20, 20, 90, 60)", None), ("call", "g.lang = 'tr'; g.font = '40px Helvetica'; g.fillText('a', 0, 90)", "lang"),
                             ("value", "g.font = '400 9500px Helvetica'; g.fillText('a', 0, 200)", "size 9500, proven"),
                             ("last", "g.lang = 'tr'; g.font = '40px Helvetica'; g.fillText('a', 0, 90)", "lang")]:
        page = f"""<!doctype html><meta charset="utf-8"><style>body {{ margin: 0; background: #fff; }}</style><canvas id="c" width="480" height="270"></canvas><script>
        const g = document.getElementById("c").getContext("2d"); stage.draw(() => {{ g.reset(); if (stage.frame === {9 if name == "last" else 7}) {{ {step}; }} else g.fillRect(5, 5, 50, 50); }});</script>"""
        out = WORK / f"video-{name}.mp4"; out.unlink(missing_ok=True); done = run(kinora, stage(f"video-{name}", page, 10), out); left = [p.name for p in WORK.glob(f"video-{name}*.mp4")]
        if told is None and (done.returncode or left != [out.name]): wrong.append(f"video {name}: not written: {done.stderr[-200:]}")
        if told and (not done.returncode or left or told not in done.stderr): wrong.append(f"video {name}: code {done.returncode}, left {left}, said: {done.stderr[-200:]}")
    # Shared among several, a video is the same to the last bit: 150 pictures, in order, no trace of the pieces.
    page = """<!doctype html><meta charset="utf-8"><style>body { margin: 0; background: #fff; }</style><canvas id="c" width="480" height="270"></canvas><script>
    const g = document.getElementById("c").getContext("2d"); stage.draw((t) => { g.reset(); g.fillStyle = `hsl(${t * 90} 80% 40%)`; g.fillRect(t * 60, 20, 90, 60); g.font = "80px Helvetica"; g.fillText(String(stage.frame), 100, 200); });</script>"""
    folder, seen = stage("video-shared", page, 150), {}
    for hands in (1, 3):
        out = WORK / f"video-shared-{hands}.mp4"; out.unlink(missing_ok=True); done = run(kinora, folder, out, "--hands", hands)
        seen[hands] = run("ffmpeg", "-v", "error", "-i", out, "-map", "0:v", "-f", "framemd5", "-").stdout; many = len([l for l in seen[hands].splitlines() if l[:1] != "#"])
        if done.returncode or many != 150 or out.with_suffix(".part").exists(): wrong.append(f"video by {hands}: code {done.returncode}, {many} pictures, {done.stderr[-200:]}")
    if seen[1] != seen[3]: wrong.append("video: shared among three it comes out otherwise than by one")
    print(f"video: 6 tried; {len(wrong)} wrong"); [print("  " + w) for w in wrong]
    return wrong

# ---- Do the tests bite? ----
# What once was wrong, put back into a copy of the source: what is there now, and what stands in its place.
FAULTS = {
    "Skia's shaders with 16-bit numbers": ("skia/src/sksl/codegen/SkSLMetalCodeGenerator.cpp", 'type.name() == "half" ? "float" : ', ""),
    "a hair further in from a picture's edge, as Skia's newest has it": ("build.rs", '("gpu/graphite/KeyHelpers", "-DSK_LEGACY_LINEAR_INSET")', '("gpu/graphite/KeyHelpers", "-DNOTHING")'),
    "larger pictures without the finest quality": ("src/skia.rs", "if kx <= 1. || ky <= 1. { fine = fine.min(2.); }", "fine = fine.min(2.);"),
    "one thing alone on a layer all the same": ("src/paint.js", "if (sheet.lone > 0 && ", "if (false && "),
    "large letters thickened by their colour": ("build.rs", '        ("gpu/graphite/render/SDFTextRenderStep", "-USK_GAMMA_APPLY_TO_A8"),\n', ""),
    "edges among shapes with four samples as Skia's newest has them": ("build.rs", 'AnalyticRRectRenderStep", "-DSK_DISABLE_GRAPHITE_NONINTEGRAL_VARYINGS_FLAT_INTERPOLATION"', 'AnalyticRRectRenderStep", "-DNOTHING"'),
    "soft shadows as Skia's newest has them": ("build.rs", "-DSK_SUPPORT_LEGACY_GRAPHITE_RRECT_BLUR", "-DNOTHING"),
    "letters filled with a picture as thick as gray ones": ("build.rs", '        ("core/SkPaintPriv", "-DSK_GRAPHITE"),\n', ""),
    "clearRect with soft edges": ("src/skia.rs", "p.set_blend_mode(BlendMode::Clear);", "p.set_blend_mode(BlendMode::Clear).set_anti_alias(true);"),
    "a circle alone drawn as any other path": ("src/canvas.js", "if (this.empty && r >= 1) this.arc_ =", "if (false) this.arc_ ="),
    "rules of clips mixed up": ("src/canvas.js", 'way.write(frame, rule === "evenodd" ? 1 : 0); put(CLIP)', "way.write(frame, 0); put(CLIP)"),
    "a font's size not cut as Blink does": ("src/canvas.js", "Math.floor(Math.fround(Math.fround(v) * 100)) / 100", "v"),
    "a scale's number in double precision": ("src/paint.js", "num = (t) => Math.fround(len(t, 1));", "num = (t) => len(t, 1);"),
    "layers without the bounds of what is in them": ("src/skia.rs", "if known { rec.bounds(&room) } else { rec }", "rec"),
    "nothing is ever refused": ("src/checks.js", "refused.add(`${row}: ${why}`);", ""),
}
def teeth(kinora):
    """Every fault must be caught by the drawings, without the three pages."""
    said = run("uv", "run", "-q", "tests/teeth.py", key(stage("features", (ROOT / "tests/features.html").read_text(), 56), 56)); wrong = [] if said.returncode == 0 else ["tests/teeth.py: " + said.stdout.strip()[-300:]]
    print("  " + said.stdout.strip().splitlines()[-1]); copy = ROOT / "work/teeth"; copy.mkdir(parents=True, exist_ok=True)
    if (copy / "skia").is_symlink(): (copy / "skia").unlink()
    if not (copy / "target").exists(): run("cp", "-Rc", ROOT / "target", copy / "target")   # Skia's library is not fetched again
    if not (ROOT / "work/stage").exists(): (ROOT / "work/stage").symlink_to(STAGE_JS.parent.parent)   # where the copy looks for stage.js
    parts = {part: globals()[part] for part in ("features", "paints", "veils", "kept", "sheets", "values")} | {"random": lambda k: [w for w in random(k, 1, 300)[0] if MANY not in w]}
    def failing(part, kinora):   # one that is only faint is not caught
        with contextlib.redirect_stdout(io.StringIO()): return len(parts[part](kinora))
    before = {}   # what fails without any fault catches none
    for name, (file, now, then) in [("no fault", ("src/main.rs", "fn main() {", "fn main() {")), *FAULTS.items()]:
        for f in ("src", "skia"): shutil.rmtree(copy / f, ignore_errors=True); shutil.copytree(ROOT / f, copy / f)
        for f in ("Cargo.toml", "Cargo.lock", "build.rs"): (ROOT / f).exists() and shutil.copy(ROOT / f, copy)
        text = (copy / file).read_text()
        if text.count(now) != 1: wrong.append(f"teeth: {name}: its place in {file} is gone"); continue
        (copy / file).write_text(text.replace(now, then)); made = run("cargo", "build", "--release", "--offline", cwd=copy)
        if made.returncode: wrong.append(f"teeth: {name}: {made.stderr[-300:]}"); continue
        if not before: before = {part: failing(part, copy / "target/release/kinora") for part in parts}; wrong += [f"teeth: {n} wrong in {part} without a fault" for part, n in before.items() if n]; continue
        caught = next((f"{n} in {part}" for part in parts if (n := failing(part, copy / "target/release/kinora") - before[part]) > 0), None)
        print(f"  {name}: {caught}", flush=True)
        if not caught: wrong.append(f"teeth: not caught: {name}")
    for line in wrong: print("  " + line)
    return wrong

def pages(kinora):
    """The three pages, every frame, against Chrome's in work/key-all."""
    wrong = []
    for name in ("two-inks", "one-dot", "second-draft"):
        theirs = ROOT / "work/key-all" / name; keys = {p.stem: (p.stem, "proven", 0) for p in theirs.glob("*.png")}
        out = WORK / "ours" / name; shutil.rmtree(out, ignore_errors=True); said = run(kinora, ROOT / "work" / name, out).stderr; no = {}
        for n, why in re.findall(r"^refused (\d+) (.*)$", said, re.M): no.setdefault(n, []).append(why)
        frames = json.loads((ROOT / "work" / name / "stage.json").read_text())["frames"]
        if len(keys) != frames: wrong.append(f"{name}: {len(keys)} pictures of Chrome's for {frames} frames")
        if (version := (theirs / "chrome.txt").read_text().strip()) != chrome()[1]: wrong.append(f"{name}: Chrome's pictures are from {version}: make them anew")
        wrong += [f"{name} {line}" for line in judged(name, keys, look(keys, out, theirs, no), no)]
    return wrong

# ---- Cutting a failing drawing down ----
def smaller(steps):
    """Every list of steps with one thing less in it."""
    for size in {len(steps) // 2, len(steps) // 4, 1} - {0}:
        for i in range(0, len(steps), size): yield steps[:i] + steps[i + size:]
    for i, s in enumerate(steps):
        if "s" in s and isinstance(s["s"], list):
            yield steps[:i] + s["s"] + steps[i + 1:]
            for t in smaller(s["s"]): yield steps[:i] + [s | {"s": t}] + steps[i + 1:]
        if "p" in s and len(s["p"]) > 1:
            for j in range(len(s["p"])): yield steps[:i] + [s | {"p": s["p"][:j] + s["p"][j + 1:]}] + steps[i + 1:]

def shrink(kinora, bad, rounds=20, tries=500):
    """Rounds of all drawings that are one thing smaller; from each failing one the smallest that still fails goes on."""
    now = [dict(name=b["name"], parts=[sum(b["parts"], [])]) for b in bad]; still = set(range(len(now))); missed = dict.fromkeys(still, 0); last = {}
    for turn in range(rounds):
        given = []
        for k in still:
            parts, room = now[k]["parts"], tries // len(still); mine = []
            for i, p in enumerate(parts): mine += [parts[:i] + [t] + parts[i + 1:] for t in smaller(p)]
            # The boldest cuts first; the finer ones only after those have failed.
            mine.sort(key=lambda m: len(json.dumps(m))); given += [dict(name=str(k), parts=m) for m in mine[missed[k] * room:(missed[k] + 1) * room]]
            last[k] = (missed[k] + 1) * room >= len(mine)
        if not given: break
        names, marks, no, _ = drawings("shrink", kinora, filled("random.html", GIVEN=json.dumps(given)), len(given), 1)
        found = {}
        for n in names:
            if n not in no and marks[n][0] in ("FAIL", "faint"):
                g = given[int(n)]; k = int(g["name"]); long = len(json.dumps(g["parts"]))
                if k not in found or long < found[k][0]: found[k] = (long, g["parts"])
        for k in list(still):
            if k in found: now[k]["parts"] = found[k][1]; missed[k] = 0
            elif last[k]: still.discard(k)
            else: missed[k] += 1
        print(f"  round {turn + 1}: {len(given)} tried, {len(still)} still shrinking", flush=True)
        if not still: break
    return now

if __name__ == "__main__":
    ask = argparse.ArgumentParser(); ask.add_argument("parts", nargs="*"); ask.add_argument("--seed", type=int, default=1); ask.add_argument("--count", type=int, default=300)
    ask.add_argument("--shrink", action="store_true"); ask.add_argument("--kinora", default="target/release/kinora")
    a = ask.parse_args(); do = a.parts or ["features", "shaders", "paints", "veils", "lines", "sheets", "values", "video", "kept", "random", "teeth", "pages"]; begun, wrong = time.time(), []
    print(chrome()[1])
    if (made := run("cargo", "build", "--release", "--offline", cwd=ROOT / "tools/answer-key")).returncode: raise SystemExit(made.stderr)   # it holds a copy of stage.js
    if a.kinora == "target/release/kinora" and (made := run("cargo", "build", "--release", "--offline")).returncode: raise SystemExit(made.stderr)
    for part in do:
        t = time.time()
        if part == "random":
            found, bad = random(a.kinora, a.seed, a.count); wrong += found
            if a.shrink and bad: (WORK / "small.json").write_text("[\n" + ",\n".join(json.dumps(b) for b in shrink(a.kinora, bad[:24])) + "\n]\n"); print("  cut down: work/proof/small.json")
        else: wrong += globals()[part](a.kinora)
        print(f"  {time.time() - t:.0f} s")
    print(f"{f'WRONG: {len(wrong)}' if wrong else 'all is well'}, {time.time() - begun:.0f} s"); sys.exit(bool(wrong))
