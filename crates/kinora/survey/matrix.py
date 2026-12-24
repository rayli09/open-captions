"""Every canvas call and setting: how many example pages use it, what of it is proven, and how the tests of its values stand.

    uv run python survey/survey.py ../../examples/stage --json | uv run python survey/matrix.py > survey/matrix.md
What is proven comes from src/proven.json, which `kinora` itself goes by; the marks from the last run of tests/proof.py (work/proof/values.txt)."""
import collections, json, sys
pages, proven = json.load(sys.stdin), json.load(open("src/proven.json"))
need = collections.Counter(x for p in pages for x in set(p["canvas"]) | set(p["props"]))
marks = collections.defaultdict(collections.Counter)
for line in open("work/proof/values.txt"):
    _, name, expect, mark, drawn, *_ = line.split()
    marks[name.split("/")[0]]["refused, as it should be" if drawn == "refused" and expect == "refused" else mark if drawn == "drawn" and expect == "proven" else "WRONG"] += 1
def told(v):
    if isinstance(v, str): return v if len(v) < 40 else f"{len(v)} letters and signs"
    if all(isinstance(x, (int, float)) for x in v): return f"{v[0]:,} to {v[1]:,}"
    return ", ".join(v) if len(v) < 7 else f"{len(v)} of them: " + ", ".join(v)
rows = sorted(set(need) | set(proven), key=lambda n: (-need[n], n)); count = collections.Counter(); out = []
for name in rows:
    p = proven.get(name, "no row: refused"); state = "refused" if isinstance(p, str) else "failing" if marks[name]["FAIL"] or marks[name]["WRONG"] else "proven"
    count[state] += 1
    what = p if isinstance(p, str) else "; ".join(f"{k}: {told(v)}" for k, v in p.items()) or "any value"
    out.append(f"| {name} | {need[name]} | {state} | {what.replace('|', chr(92) + '|')} | {', '.join(f'{n} {m}' for m, n in marks[name].items())} |")
ready = sorted(p["name"] if "name" in p else p.get("page", "?") for p in pages if all(isinstance(proven.get(x), dict) for x in set(p["canvas"]) | set(p["props"])))
print(f"{len(rows)} calls and settings, {len(need)} of them used by {len(pages)} pages: " + ", ".join(f"{v} {k}" for k, v in count.items()) + f". {len(ready)} pages use none that is refused outright; their values, and what they do besides drawing on a canvas, are not looked at here.\n\n| canvas call or setting | pages | state | what of it | tests of its values |\n|---|---|---|---|---|")
print("\n".join(out))
