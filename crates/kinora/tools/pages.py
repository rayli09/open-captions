# /// script
# dependencies = ["numpy", "pillow"]
# ///
"""pages.py [PAGE...] [--frames 12]: draws the example pages with kinora and holds them against Chrome's frames.

Every page is tried on that many frames, spread over its whole length. What each one did last is kept in work/pages.json; the count
at the end is over all of it. The stages lie in work/stages: the example's files beside its stage.json, layers and other files."""
import argparse, hashlib, os, json, re, shutil, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tests"))
import proof
from proof import KEY_MAKER, ROOT, STAGE_JS, chrome, look, numbers, run
EXAMPLES, STAGES = ROOT.parent.parent / "examples/stage", ROOT / os.environ.get("STAGES", "work/stages")

# All in one Chrome, in order: what a page leaves behind in one frame reaches the next, as it does in kinora.
def theirs(name, every, frames):
    path, version = chrome(); folder = STAGES / name
    mark = hashlib.sha1(("".join(p.read_text() for p in [folder / "index.html", *sorted(folder.glob("js/*.js"))]) + STAGE_JS.read_text() + version + f"{every} one by one").encode()).hexdigest()[:12]
    out = ROOT / "work/keys/pages" / f"{name}-{mark}"
    if not (out / "chrome.txt").exists():
        for old in out.parent.glob(f"{name}-????????????"): shutil.rmtree(old)
        said = run(KEY_MAKER, folder, out, 0, frames - 1, every, frames, env=os.environ | {"OPEN_CAPTIONS_CHROME": str(path)})
        if said.returncode: return None, said.stderr[-400:]
        (out / "chrome.txt").write_text(version + "\n")
    return out, ""

def page(name, count, kinora):
    folder = STAGES / name; shutil.copytree(EXAMPLES / name, folder, dirs_exist_ok=True)
    frames = json.loads((folder / "stage.json").read_text())["frames"]; every = max(1, frames // count)
    out = ROOT / "work/ours" / name; shutil.rmtree(out, ignore_errors=True)
    done = run(kinora, folder, out, "--every", every); said = done.stderr
    no = [w for _, w in re.findall(r"^refused (\d+) (.*)$", said, re.M)]; wrong = re.findall(r"^at [\d.]+ s: (.*)$", said, re.M)
    if done.returncode: return dict(mark="stopped", why=(no + wrong + [l for l in said.splitlines() if "rror" in l or "not in this" in l] + ["?"])[0][:200])
    if wrong: return dict(mark="refused", why="; ".join(sorted(set(no + wrong), key=(no + wrong).index)[:4])[:300])
    key, why = theirs(name, every, frames)
    if not key: return dict(mark="no key", why=why)
    marks = look([p.stem for p in key.glob("*.png")], out, key, {}); bad = {n: m for n, (k, m) in marks.items() if k == "FAIL"}
    worst = max(bad, key=lambda n: bad[n]["far"] if bad[n] else 100, default=None)
    # What lies outside the proven ranges is drawn and compared all the same, to see whether a range can grow; the page does not count.
    return dict(mark="FAIL" if bad else "refused" if no else "good", why=("; ".join(sorted(set(no), key=no.index)[:4])[:200] + " | " if no else "") + f"{len(marks)} frames, {sum(k == 'edges' for k, _ in marks.values())} edges" + (f", {len(bad)} FAIL, worst {worst}: {numbers(bad[worst])}" if bad else ""))

if __name__ == "__main__":
    ask = argparse.ArgumentParser(); ask.add_argument("pages", nargs="*"); ask.add_argument("--frames", type=int, default=12); ask.add_argument("--kinora", default=ROOT / "target/release/kinora"); a = ask.parse_args()
    all = sorted(p.parent.name for p in EXAMPLES.glob("*/index.html")); kept = ROOT / os.environ.get("PAGES", "work/pages.json"); known = json.loads(kept.read_text()) if kept.exists() else {}
    for name in a.pages or all:
        if not (STAGES / name / "stage.json").exists(): known[name] = dict(mark="no stage", why=""); continue
        known[name] = page(name, a.frames, a.kinora); print(f"{known[name]['mark']:8} {name:24} {known[name]['why']}", flush=True); kept.write_text(json.dumps(known, indent=1))
    count = {}
    for n in all: count.setdefault(known.get(n, dict(mark="not tried"))["mark"], []).append(n)
    print(f"{len(all)} pages: " + ", ".join(f"{len(v)} {k}" for k, v in count.items()))
