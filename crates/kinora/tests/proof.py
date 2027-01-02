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
       again     a page drawn a second time after a change, tests/again.html: only what changed is drawn, and it is what drawing all of it gives
       kept      drawings that once failed, tests/kept.json
       random    drawings by chance out of all that is proven
       teeth     old faults put back must be caught (tests/teeth.py)
       left      whatever goes into a picture, left out of what it is known by, must be caught by `again`
       pages     three whole pages, every frame
The rule in all of them: what kinora does not refuse must pass tools/compare.py, and what should be refused is.
Chrome's own pictures are kept in work/keys under a name made of the page, stage.js and Chrome's version: a new one makes a new key."""
import argparse, contextlib, functools, hashlib, io, json, os, re, shutil, struct, subprocess, sys, time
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

@functools.cache
def chrome():
    """The Chrome that `oc render` draws with, chrome-headless-shell, and its version. The Chrome with windows draws some letters otherwise, so it is only taken if OPEN_CAPTIONS_CHROME names it."""
    if own := os.environ.get("OPEN_CAPTIONS_CHROME"): best = Path(own)
    else:
        builds = [p for d in ("Library/Caches", ".cache") for p in (Path.home() / d / "ms-playwright").glob("chromium_headless_shell-*/*/chrome-headless-shell")]
        if not builds: raise SystemExit("no chrome-headless-shell in Playwright's folder: `npx playwright install chromium-headless-shell`, or name a Chrome in OPEN_CAPTIONS_CHROME")
        best = max(builds, key=lambda p: int(p.parent.parent.name.rsplit("-", 1)[1]))
    version = subprocess.run([best, "--version"], capture_output=True, text=True).stdout.strip()
    print(f"compared with {version}, {best}", file=sys.stderr, flush=True)
    return best, version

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
        mine, _, no, said = ours(folder, kinora); theirs = key(folder, frames, frames) # all by one page, as a film's are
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
    # What a page makes with stage.once is made by one of them, though the others need it too: whoever makes it says so.
    folder = stage("video-once", """<!doctype html><meta charset="utf-8"><style>body { margin: 0; background: #fff; }</style><canvas id="c" width="480" height="270"></canvas><script>
    const g = document.getElementById("c").getContext("2d"); let made;
    stage.draw(async () => { made ??= await stage.once("a thing", () => { console.log("made here"); let x = 0; for (let i = 0; i < 3e7; i++) x += Math.sin(i); return { x, more: new Float32Array([1, 2, 3]) }; });
      g.reset(); g.fillRect(stage.frame, 200, made.more[2] * 20 + made.x, 20); });</script>""", 150)
    out = WORK / "video-once.mp4"; out.unlink(missing_ok=True); done = run(kinora, folder, out, "--kept", "")
    if done.returncode or (made := done.stderr.count("made here")) != 1 or len(set(pictures(out))) != 150 or out.with_suffix(".part").exists(): wrong.append(f"video: stage.once was made {made} times: {done.stderr[-200:]}")
    # Seen again it makes nothing at all but that, and where making it fails the video fails, with nobody waiting for ever.
    store = WORK / "video-once-kept"; shutil.rmtree(store, ignore_errors=True); first, second = [run(kinora, folder, out, "--kept", store) for _ in range(2)]
    if second.returncode or "0 of them drawn here, 150 not" not in second.stderr or second.stderr.count("made here") != 1: wrong.append(f"video: stage.once a second time: {second.stderr[-300:]}")
    index = folder / "index.html"; index.write_text(index.read_text().replace('console.log("made here");', 'throw new Error("cannot be made");')); done = run(kinora, folder, out, "--kept", "")
    if not done.returncode or "cannot be made" not in done.stderr or out.with_suffix(".part").exists(): wrong.append(f"video: a stage.once that fails: code {done.returncode}, {done.stderr[-300:]}")
    print(f"video: 9 tried; {len(wrong)} wrong"); [print("  " + w) for w in wrong]
    return wrong

def pictures(film): return [l.split(",")[-1].strip() for l in run("ffmpeg", "-v", "error", "-i", film, "-map", "0:v", "-f", "framemd5", "-").stdout.splitlines() if l[:1] != "#"]
def noise(film): return subprocess.run(["ffmpeg", "-v", "error", "-i", str(film), "-map", "0:a", "-f", "f32le", "-ac", "1", "-"], capture_output=True).stdout

# A page that is nothing but the footage, a still one, and one whose WebGL goes on with its last picture.
FOOTAGE = """<!doctype html><meta charset="utf-8"><style>body { margin: 0; background: #fff; }</style><canvas data-layer="plate" width="480" height="270"></canvas><script>stage.draw(() => {});</script>"""
STILL = """<!doctype html><meta charset="utf-8"><style>body { margin: 0; background: #fff; }</style><canvas id="c" width="480" height="270"></canvas><script>
    const g = document.getElementById("c").getContext("2d"); stage.draw(() => { g.reset(); g.fillRect(20, 20, 90, 60); }); stage.score((audio) => { const o = new OscillatorNode(audio); o.connect(audio.destination); o.start(0); o.stop(1); });</script>"""
TRAIL = """<!doctype html><meta charset="utf-8"><style>body { margin: 0; background: #fff; }</style><canvas id="c" width="480" height="270"></canvas><script>
    const gl = document.getElementById("c").getContext("webgl", { alpha: false, preserveDrawingBuffer: true }), program = gl.createProgram(), COLOUR = "1., .5, 0.";
    for (const [kind, text] of [[gl.VERTEX_SHADER, "attribute vec2 at; void main() { gl_Position = vec4(at, 0., 1.); }"], [gl.FRAGMENT_SHADER, "precision highp float; uniform vec3 c; void main() { gl_FragColor = vec4(c, 1.); }"]]) {
      const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(program, s); }
    gl.linkProgram(program); gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    stage.draw((t) => { if (stage.frame === 0) { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
      const x = t / 5; gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-x, -x, x, -x, 0, x]), gl.DYNAMIC_DRAW); gl.uniform3f(gl.getUniformLocation(program, "c"), ...(t < 1 ? [1, .5, 0] : [0, .5, 1])); gl.drawArrays(gl.TRIANGLES, 0, 3); });
    stage.score((audio) => { const o = new OscillatorNode(audio); o.connect(audio.destination); o.start(0); o.stop(1); });</script>"""
def again(kinora, only=None):
    """After every change the pieces of a video that it does not touch come from the store, and all pictures and the sound are what drawing all of it gives. only: these changes alone."""
    wrong, page = [], (ROOT / "tests/again.html").read_text(); folder = WORK / "again"; store = folder / "store"; shutil.rmtree(folder, ignore_errors=True); (folder / "stage").mkdir(parents=True); st = folder / "stage"
    # The same font with another "O", as wide as before: nothing but the file says so.
    courier = Path("/System/Library/Fonts/Supplemental/Courier New.ttf").read_bytes(); tables = {courier[12 + i * 16:16 + i * 16]: struct.unpack(">I", courier[20 + i * 16:24 + i * 16])[0] for i in range(struct.unpack(">H", courier[4:6])[0])}
    where = lambda letter: [tables[b"glyf"] + o for o in struct.unpack(">2I", courier[tables[b"loca"] + (ord(letter) - 29) * 4:][:8])]
    (o, end), (l, stop) = where("O"), where("L"); other_o = courier[:o] + (courier[l:stop] + bytes(end - o))[:end - o] + courier[end:]
    tried = []; anew = ("--kept", store, "--hands", 1)
    def footage(name, look): run("ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"{look}=s=480x270:r=30", "-frames:v", 240, "-pix_fmt", "yuv420p", folder / name)
    footage("one.mp4", "testsrc"); footage("two.mp4", "testsrc2")
    from PIL import Image
    def put(html=page, clip="one.mp4", font=courier, colour="#30a060", rate=30, begins=0., high=270):
        (st / "index.html").write_text(html); shutil.copy(folder / clip, folder / "clip.mp4"); (st / "own.ttf").write_bytes(font); Image.new("RGB", (50, 50), colour).save(st / "picture.png")
        (st / "stage.json").write_text(json.dumps(dict(source=str(folder / "clip.mp4"), rate=f"{rate}/1", width=480, height=high, footage=[480, high], frames=150, words=[]) | {"from": begins}))
    def drawn(name, *more, by=kinora, **system):
        out = folder / f"{name}.mp4"; out.unlink(missing_ok=True); done = run(by, st, out, *more, env=os.environ | system); said = re.search(r"(\d+) not drawn at all", done.stderr)
        if done.returncode or out.with_suffix(".part").exists(): wrong.append(f"again {name}: code {done.returncode}: {done.stderr[-300:]}")
        return out, int(said[1]) if said else -1, done.stderr
    def change(name, spared, *more, old=None, stay=False, says=None, before=(), by=kinora, system={}, **what):
        """Drawn as it was, then changed: how many pictures must come from the store. old: how it was; stay: the store is as somebody left it; says: why everything is drawn after all."""
        if only and name not in only: return
        tried.append(name); old = old or {}
        if not stay: put(**old); drawn("before", "--kept", store, *before)
        put(**old | what); (mine, many, said), (whole, _, _) = drawn(name, "--kept", store, *more, by=by, **system), drawn("whole", "--kept", "", *more)
        a, b = pictures(mine), pictures(whole)
        if a != b or not a: wrong.append(f"again {name}: {sum(x != y for x, y in zip(a, b))} of {len(b)} pictures are not what drawing all of it gives, {len(a)} there")
        if noise(mine) != noise(whole) or what.get("html") != FOOTAGE and (old.get("html") != FOOTAGE) and len(noise(mine)) // 4 != round(len(a) / what.get("rate", 30) * 48000): wrong.append(f"again {name}: the sound is another, or not as long as the pictures: {len(noise(mine)) / 4 / 48000} s")
        if many != spared or ("anew" in said) != (says is not None) or (says or "") not in said: wrong.append(f"again {name}: {many} pictures from the store, not {spared}: {said[-200:] if many < 0 else ''}{' '.join(l for l in said.splitlines() if 'anew' in l)}")
        for f in (store / "stages").iterdir(): f.unlink()   # that looking was for nothing once says nothing here
    new = lambda a, b, page=page: dict(html=page.replace(a, b, 1))
    change("nothing", 150)
    for name, spared, what in [("a word", 90, new('"word"', '"other"')), ("a colour", 90, new("#c04020", "#4020c0")), ("a read colour", 90, new('READS = "#3070a0"', 'READS = "#a07030"')), ("a canvas", 90, new("#806020", "#208060")), ("a picture", 90, dict(colour="#a03060")), ("the footage", 90, dict(clip="two.mp4")), ("where the footage begins", 90, dict(begins=.5)),
                               ("the font", 120, dict(font=other_o)), ("a number in a shader", 120, new("* .5 + .5", "* .6 + .4")), ("a colour in WebGL", 120, new("60% 50%)", "40% 50%)")), ("a uniform", 120, new("SHIFT = 0", "SHIFT = .3")), ("how a texture is read", 120, new("gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl", "gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl")),
                               ("all later", 0, new("LATER = 0", "LATER = .5")), ("the sound", 150, new("LOUD = .2", "LOUD = .1"))]: change(name, spared, **what)
    small = page.replace("3, -1, -1, 3", "1, -1, -1, 1"); change("a shape", 120, old=dict(html=small), **new("1, -1, -1, 1", "1, -1, 1, 1", small))
    change("frames each second", 0, old=dict(html=STILL), rate=25)
    change("the size", 0, old=dict(html=STILL), high=240)
    change("a shutter", 0, "--shutter", 180, "--samples", 2)
    change("more samples", 0, "--shutter", 180, "--samples", 3, before=("--shutter", 180, "--samples", 2))
    change("another part of the footage", 0, "--from", 2, "--for", 2, before=("--for", 2), old=dict(html=FOOTAGE))
    change("another system", 0, system=dict(KINORA_SYSTEM="another"))
    other = folder / "kinora"; shutil.copy(kinora, other); other.open("ab").write(b"\0"); change("another build", 0, by=other)
    # A page that goes on with its own last picture: all that comes after a change is another, and what is drawn alone, without what was there before, must not be taken.
    grows = page.replace("g.reset(); g.fillStyle", "g.globalAlpha = 1; g.fillStyle = 'rgba(255, 255, 255, .1)'; g.fillRect(0, 0, 480, 270); g.fillStyle"); one = ("--hands", 1)
    change("one that grows, early", 0, *one, old=dict(html=grows), before=one, **new('"word"', '"other"', grows))
    change("one that grows, late", 0, *one, old=dict(html=grows), before=one, says="depends on what was drawn before it", **new("* .5 + .5", "* .6 + .4", grows))
    change("one that grows in WebGL", 0, *one, old=dict(html=TRAIL), before=one, **new("[1, .5, 0]", "[0, .5, 0]", TRAIL))
    # Among several hands each piece begins in the middle anyway, so what they drew is taken again, but one hand never takes it.
    if not only or "one that grows, shared" in only:
        tried.append("one that grows, shared"); shutil.rmtree(store, ignore_errors=True); put(html=grows); drawn("before", "--kept", store); (second, _, a), (third, many, b) = drawn("second", "--kept", store), drawn("third", "--kept", store)
        if many != 150 or "anew" in a + b or pictures(second) != pictures(third): wrong.append(f"again one that grows, shared: {many} pictures from the store, not 150")
        (mine, _, _), (whole, _, _) = drawn("alone", "--kept", store, *one), drawn("whole", "--kept", "", *one)
        if pictures(mine) != pictures(whole): wrong.append("again one that grows, shared: one hand takes what several drew")
        for f in (store / "stages").iterdir(): f.unlink()   # one hand said that looking was for nothing
    # A page that stumbles over a picture that is not drawn, and says so.
    change("one that fails while looking", 0, says="nobody knows what the page reads there", system=dict(KINORA_ROOM="100"), html=page.replace("await picture.decode();", "await picture.decode(); own.fillStyle = '#123456'; own.fillRect(0, 0, 9, 9); if (own.getImageData(1, 1, 1, 1).data[0] !== 18) throw new Error('black');"))
    # Something broken in the store, and one with too little room.
    if not only or "broken pieces" in only:
        put(); drawn("before", "--kept", store)
        for f in (store / "pieces").iterdir(): f.write_bytes(f.read_bytes()[:-1000])
        change("broken pieces", 0, stay=True)
        (store / "pieces" / "left.half-1").write_bytes(b"0" * 1000)
    if not only or "no answers" in only:
        put(); drawn("before", "--kept", store); [f.unlink() for f in (store / "answers").iterdir()]; change("no answers", 90, stay=True)
    if not only or "little room" in only:
        tried.append("little room"); size = sum(f.stat().st_size for f in (store / "pieces").iterdir()); put(); drawn("before", "--kept", store, KINORA_ROOM=str(size // 2)); left = sum(f.stat().st_size for f in (store / "pieces").iterdir())
        if not 0 < left <= size // 2: wrong.append(f"again: {left} bytes kept where there is room for {size // 2}")
    if not only or "stopped" in only:
        # Stopped at any time, it leaves neither a video nor a piece that is not whole.
        tried.append("stopped"); shutil.rmtree(store); put()
        for after in (.15, .3, .45, .6, .8):
            out = folder / "stopped.mp4"; child = subprocess.Popen([str(c) for c in (kinora, st, out, "--kept", store)], stderr=subprocess.DEVNULL); time.sleep(after); child.kill(); child.wait(); out.unlink(missing_ok=True)
        time.sleep(1); change("after that", 150, **{}) if not only else None
    if not only: print(f"again: {len(tried)} tried; {len(wrong)} wrong"); [print("  " + w) for w in wrong]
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
# What a picture is known by, src/made.rs and src/kept.rs, with one thing left out: which change must show it, then what is there now and what stands in its place.
LEFT_OUT = {
    "what is drawn on a canvas": ("a word", [("src/made.rs", "s.so_far.feed(bytes_of(what));", "")]),
    "canvases that are drawn": ("a canvas", [("src/skia.rs", "self.print(What::Picture, id) } else { made(|m| m.of(id)) } }", "self.print(What::Picture, id) } else { 0 } }")]),
    "pictures": ("a picture", [("src/skia.rs", 'std::fs::read(p).map_or(0, |b| Hasher::new("file").add(&b).done())', "{ let _ = p; 0 }")]),
    "fonts": ("the font", [("src/skia.rs", "What::Face => mac::about_face(id as i32)", "What::Face => 0")]),
    "the footage": ("the footage", [("src/made.rs", ".file(path)", "")]),
    "where the footage begins": ("where the footage begins", [("src/made.rs", ".numbers(&[from.to_bits() as i64])", "")]),
    "which frame of the footage, which is told twice": ("another part of the footage", [("src/made.rs", 'Hasher::new("frame").print(clip).numbers(&[frame.into()])', 'Hasher::new("frame").print(clip)'), ("src/skia.rs", "let print = self.source(id as u32, how as u32 & 15);\n                    self.names.push((r.at - 4, print));", "let print = self.source(id as u32, how as u32 & 15); self.names.push((r.at - 4, print)); self.names.push((r.at - 3, 0));")]),
    "shaders": ("a number in a shader", [("src/made.rs", 'texts.iter().fold(Hasher::new("linked"), |h, t| h.print(*t))', 'Hasher::new("linked")')]),
    "uniforms": ("a uniform", [("src/made.rs", " all.extend_from_slice(bytes_of(v));", " let _ = v;")]),
    "WebGL's buffers": ("a shape", [("src/made.rs", "Some((from, to)) => gl.of_part(one.buffer, from, to), None => gl.of_buffer(one.buffer) }),", "_ => 0 }),")]),
    "WebGL's textures": ("a colour in WebGL", [("src/made.rs", "if let Some(c) = t.canvas { h = h.print(canvases(c)); }", "let _ = canvases;"), ("src/made.rs", "h = h.numbers(&[k.0, k.1, l.size.0, l.size.1, l.form]).print(l.print()); }\n", "h = h.numbers(&[k.0, k.1, l.size.0, l.size.1, l.form]); }\n")]),
    "how WebGL reads a texture": ("how a texture is read", [("src/made.rs", "for (k, v) in &t.set { h = h.numbers(&[*k, *v]); }", "")]),
    "what the page reads back": ("a read colour", [("src/made.rs", 'Hasher::new("pixels").print(m.of(id))', 'Hasher::new("pixels")')]),
    "frames each second": ("frames each second", [("src/main.rs", "about.fps.to_bits() as i64, ask.shutter", "ask.shutter")]),
    "the shutter": ("a shutter", [("src/main.rs", "ask.shutter.to_bits() as i64, ask.samples.into()", ""), ("src/main.rs", "print = print.print(seen);", "if at == 0 { print = print.print(seen); }")]),
    "all samples but the first": ("more samples", [("src/main.rs", "ask.shutter.to_bits() as i64, ask.samples.into()", ""), ("src/main.rs", "print = print.print(seen);", "if at == 0 { print = print.print(seen); }")]),
    "this program": ("another build", [("src/main.rs", '.add(&own).add(system', '.add(&own[..9]).add(system')]),
    "the system and the chip": ("another system", [("src/main.rs", ".add(system.as_bytes())", "")]),
    "the sound's numbers": ("the sound", [("src/main.rs", 'Hasher::new("sound").add(made::bytes_of(&list))', 'Hasher::new("sound")')]),
    "that a page goes on with its last picture": ("one that grows, late", [("src/main.rs", "filter(|n| made_of(&folder, *n) != Some(prints[*n as usize]))", "filter(|_| false)")]),
    "that something seen through leaves what is under it": ("one that grows, late", [("src/skia.rs", "pen.paint.shader().is_none() && pen.paint.alpha_f() >= 1. { self.covers(", "pen.paint.shader().is_none() { self.covers(")]),
    "that a small shape leaves the rest": ("one that grows in WebGL", [("src/made.rs", "self.reaches.get(&key).copied().ok_or(key)", "Ok(key != 0)")]),
    "which sound was packed": ("the sound", [("src/main.rs", 'Hasher::new("packed").print(print)', 'Hasher::new("packed")')]),
    "whether a piece is whole": ("broken pieces", [("src/kept.rs", "fs::read(&at).is_ok_and(|b| at == self.piece(key, &b))", "at.exists()")]),
    "what nobody knows": ("one that fails while looking", [("src/main.rs", "Ok(true) => true, made => looks() &&", "Ok(true) => true, made => false &&")]),
}
def faulty(name, edits):
    """This program with something changed in a copy of its source. Gives it, or what went wrong."""
    copy = ROOT / "work/teeth"; copy.mkdir(parents=True, exist_ok=True)
    if (copy / "skia").is_symlink(): (copy / "skia").unlink()
    if not (copy / "target").exists(): run("cp", "-Rc", ROOT / "target", copy / "target")   # Skia's library is not fetched again
    if not (ROOT / "work/stage").exists(): (ROOT / "work/stage").symlink_to(STAGE_JS.parent.parent)   # where the copy looks for stage.js
    for f in ("src", "skia"): shutil.rmtree(copy / f, ignore_errors=True); shutil.copytree(ROOT / f, copy / f)
    for f in ("Cargo.toml", "Cargo.lock", "build.rs"): (ROOT / f).exists() and shutil.copy(ROOT / f, copy)
    for file, now, then in edits:
        text = (copy / file).read_text()
        if text.count(now) != 1: return None, f"{name}: its place in {file} is gone"
        (copy / file).write_text(text.replace(now, then))
    made = run("cargo", "build", "--release", "--offline", cwd=copy)
    return (None, f"{name}: {made.stderr[-300:]}") if made.returncode else (copy / "target/release/kinora", None)

def left(kinora):
    """LEFT: some of them, with ; between."""
    wrong, some = [], os.environ.get("LEFT")
    for name, (change, edits) in LEFT_OUT.items():
        if some and name not in some.split(";"): continue
        bad, why = faulty(name, edits)
        if why: wrong.append(f"left out: {why}"); continue
        caught = again(bad, [change])
        print(f"  {name}: {caught[0][:150] if caught else None}", flush=True)
        if not caught: wrong.append(f"left out and not caught: {name}")
    for line in wrong: print("  " + line)
    return wrong

def teeth(kinora):
    """Every fault must be caught by the drawings, without the three pages."""
    said = run("uv", "run", "-q", "tests/teeth.py", key(stage("features", (ROOT / "tests/features.html").read_text(), 56), 56)); wrong = [] if said.returncode == 0 else ["tests/teeth.py: " + said.stdout.strip()[-300:]]
    print("  " + said.stdout.strip().splitlines()[-1])
    parts = {part: globals()[part] for part in ("features", "paints", "veils", "kept", "sheets", "values")} | {"random": lambda k: [w for w in random(k, 1, 300)[0] if MANY not in w]}
    def failing(part, kinora):   # one that is only faint is not caught
        with contextlib.redirect_stdout(io.StringIO()): return len(parts[part](kinora))
    before = {}   # what fails without any fault catches none
    for name, edit in [("no fault", None), *FAULTS.items()]:
        bad, why = faulty(name, [edit] if edit else [])
        if why: wrong.append(f"teeth: {why}"); continue
        if not before: before = {part: failing(part, bad) for part in parts}; wrong += [f"teeth: {n} wrong in {part} without a fault" for part, n in before.items() if n]; continue
        caught = next((f"{n} in {part}" for part in parts if (n := failing(part, bad) - before[part]) > 0), None)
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
    a = ask.parse_args(); do = a.parts or ["features", "shaders", "paints", "veils", "lines", "sheets", "values", "video", "again", "kept", "random", "teeth", "left", "pages"]; begun, wrong = time.time(), []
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
