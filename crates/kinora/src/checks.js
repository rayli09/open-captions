// Loaded first: what is proven, what is refused, and the few things of a browser's window that everything else needs.
(() => {
  const window = globalThis; window.window = window.self = window; window.__kinora = true;   // for stage.js

  // ---- What is proven: src/proven.json, the one source for this check, the tests and survey/matrix.md ----
  // Every call that draws tells what it is about to do, in canvas pixels, and anything outside a proven range is refused.
  const proven = window.__proven, refused = new Set();
  const refuse = (row, why) => { refused.add(`${row}: ${why}`); };
  const missing = (row, why = "not built") => { refuse(row, typeof proven[row] === "string" ? proven[row] : why); throw new Error(`not in this renderer yet: ${row}, ${why}`); };
  const check = (row, facts) => {
    const p = proven[row];
    if (typeof p !== "object") return refuse(row, p ?? "not in proven.json");
    for (const k in facts) {
      const v = facts[k], r = p[k];
      if (!r) refuse(row, `${k} has no proven range`);
      else if (typeof v === "number" ? !(v >= r[0] && v <= r[1]) : !r.includes(v)) refuse(row, `${k} ${typeof v === "number" ? +v.toPrecision(6) : v}, proven ${typeof v === "number" ? `${r[0]} to ${r[1]}` : r.join(", ")}`);
    }
  };
  window.__refused = () => { const all = [...refused].join("\n"); refused.clear(); return all; };

  const said = [], show = (v) => typeof v === "string" ? v : v instanceof Error ? `${v.name}: ${v.message}` : JSON.stringify(v) ?? String(v);
  window.console = { ...Object.fromEntries(["log", "info", "debug", "warn", "table", "dir", "trace"].map((k) => [k, (...a) => { said.push(a.map(show).join(" ")); }])), error: (...a) => { said.push(`error: ${a.map(show).join(" ")}`); }, assert: (ok, ...a) => { if (!ok) said.push(`error: Assertion failed: ${a.map(show).join(" ")}`); }, ...Object.fromEntries(["time", "timeEnd", "timeLog", "group", "groupCollapsed", "groupEnd", "count", "clear"].map((k) => [k, () => {}])) };
  window.__console = () => said.splice(0).join("\n");
  window.location = { protocol: "http:", host: "stage.localhost", hostname: "stage.localhost", port: "", pathname: "/index.html", href: "http://stage.localhost/index.html", origin: "http://stage.localhost", search: "", hash: "", toString() { return this.href; } };
  // The true clock, for a page that asks how long its work took; stage.js puts the video's own time over it.
  const clock = Date.now, begun = clock(); window.Performance = class Performance { now() { return clock() - begun; } get timeOrigin() { return begun; } mark() {} measure() {} }; window.performance = new Performance();
  // The page's native frames: nobody waits for a screen here.
  window.requestAnimationFrame = (fn) => { Promise.resolve().then(fn); return 0; }; window.cancelAnimationFrame = () => {};
  window.__inside = { refuse, missing, check, moment: 0 };   // moment: counts the frames
})();
