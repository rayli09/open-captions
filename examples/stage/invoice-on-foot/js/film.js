// A slow thing, taken as seriously as a cup final. INK is what the commentator draws on the picture, TAG what the picture says about it.
const L = Object.fromEntries(LINES.map((l) => [l.id, l])), clamp = (x) => Math.min(1, Math.max(0, x)), out = (x) => 1 - (1 - clamp(x)) ** 3, mix = (a, b, p) => a + (b - a) * p, $ = (s) => document.querySelector(s);
const word = (id, n) => L[id].w[n][1];
const PICKED = word("g6", 6), PAID = L.g7.w.at(-2)[1], REPLAY = L.c6.start - .1, NEXT = L.g8.start - .1;
// from, to, [[time, x, y]…], radius x, radius y
const INK = [
  [L.c1.start + .5, 6.35, [[3.9, 725, 535], [5.33, 797, 550], [6.67, 885, 480]], 165, 130],
  [L.g4.start + .5, L.c3.end + .15, [[12, 478, 775], [14.2, 470, 750], [15.7, 330, 722]], 150, 135],
  [L.g6.start + .75, L.g6.end - .1, [[20, 880, 330], [21.33, 740, 560]], 230, 270],
];
const TAG = [[L.g1.start + .5, L.g1.end, "0.2 km/h", 90, 960], [L.c1.start + 1.9, L.g2.start, "with Accounts since March", 90, 960], [L.g2.start + .6, L.g3.start - .75, "needs: 1 signature", 90, 960], [L.c2.start + .75, L.c2.end + .45, "Rent 12, Invoice 0", 90, 960], [REPLAY, NEXT - .05, "Tuppence: 1 day", 90, 960], [NEXT + .3, 99, "INVOICE 115", 90, 960]];
const bits = Array.from({ length: 150 }, (_, i) => { const r = (n) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); }; return { a: r(1) * 6.28, v: 500 + 1500 * r(2), s: 14 + 24 * r(3), c: ["#d4ff3a", "#ff3d77", "#fff", "#5b7cff"][i % 4], w: r(4) * 12 - 6 }; });
const drawn = (path, p) => { path.style.strokeDasharray = 1; path.setAttribute("pathLength", 1); path.style.strokeDashoffset = 1 - p; path.style.visibility = p > .01 ? "" : "hidden"; };
stage.draw((t) => {
  // the board
  const paid = t >= PAID, next = t >= NEXT;
  $("#name span").textContent = next ? "INVOICE 115" : "INVOICE 114"; const flip = next ? Math.sin(Math.PI * clamp((t - NEXT) / .3)) : 0; $("#name").style.transform = `scaleY(${1 - .9 * flip})`;
  $("#day span").textContent = next ? "DAY 1" : "DAY 41";
  const at = next ? .02 : paid ? mix(.41, 1, out((t - PAID) / .35)) : .385 + .025 * clamp(t / 20); $("#track u").style.width = at * 100 + "%"; $("#track em").style.left = at * 100 + "%";
  document.querySelectorAll("#track b").forEach((b, i) => b.className = at >= [0, .34, .67, .99][i] ? "on" : "");
  // the picture: it is hit when the rent goes past, and when the money lands
  const hit = [[L.g3.start + .15, 1], [PAID, 1.6]].reduce((s, [h, k]) => t > h ? s + k * Math.exp(-(t - h) * 6) * Math.sin((t - h) * 55) : s, 0), rep = t >= REPLAY && t < NEXT;
  $("#plate").style.transform = `translate(${9 * hit}px, ${6 * hit}px) scale(${1.02 + .012 * Math.abs(hit)})`; $("#plate").style.filter = "";
  const ink = INK.find(([a, b]) => t >= a && t < b), path = $("#ink path");
  if (ink) { const [a, , k, rx, ry] = ink; let i = k.findIndex((q) => q[0] > t); if (i < 0) i = k.length - 1; i = Math.max(1, i); const p = clamp((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])), x = mix(k[i - 1][1], k[i][1], p), y = mix(k[i - 1][2], k[i][2], p);
    let d = ""; for (let n = 0; n <= 50; n++) { const f = -1.9 + n / 50 * 7.4, g = 1 + .05 * Math.sin(f * 2.3) + .012 * n / 10; d += (n ? "L" : "M") + (x + rx * g * Math.cos(f)).toFixed(1) + " " + (y + ry * g * Math.sin(f)).toFixed(1); }
    path.setAttribute("d", d); drawn(path, out((t - a) / .45)); } else path.style.visibility = "hidden";
  const tag = TAG.find(([a, b]) => t >= a && t < b), T = $("#tag"); T.style.display = tag ? "" : "none"; if (tag) { T.textContent = tag[2]; T.style.left = tag[3] - 46 + "px"; T.style.top = tag[4] + "px"; const p = out((t - tag[0]) / .22); T.style.transform = `translateX(${-700 * (1 - p)}px)`; }
  const r = t - L.g3.start - .1, R = $("#rent"); R.style.display = r > 0 && r < 1.9 ? "" : "none"; R.style.transform = `translateX(${-1150 * (1 - out(r / .18)) + 1250 * clamp((r - 1.55) / .3) ** 2}px)`;
  const c = t - L.c3.start - .1, cEnd = L.g6.start - .1, C = $("#check"); C.style.display = c > 0 && t < cEnd ? "" : "none"; C.style.transform = `scaleY(${out(c / .15)})`;
  const blue = t >= word("c4", 4), num = t >= word("c3", 3); $("#check b").textContent = blue ? "IN BLUE?" : num ? "PURCHASE ORDER NO." : "…"; $("#check b").style.color = blue ? "#7f9bff" : "";
  const s = t - L.g7.start - .35, S = $("#sub"); S.style.display = s > 0 && t < PAID ? "" : "none"; S.style.transform = `translateY(${-420 * (1 - out(s / .2))}px) rotate(${3 - 3 * out(s / .3)}deg)`;
  const p = t - PAID, P = $("#paid"); P.style.display = p > 0 && t < REPLAY - .05 ? "" : "none"; P.style.transform = `translate(-50%, -50%) rotate(-8deg) scale(${1 + 1.3 * (1 - out(p / .14)) + .04 * Math.sin(p * 9)})`;
  const g = $("#conf").getContext("2d"); g.clearRect(0, 0, 1080, 1920); if (p > 0 && p < 3) for (const b of bits) { const x = 540 + Math.cos(b.a) * b.v * (1 - Math.exp(-p * 2.2)) * .62, y = 890 + Math.sin(b.a) * b.v * (1 - Math.exp(-p * 2.2)) * .62 + 420 * p * p; g.save(); g.translate(x, y); g.rotate(b.w * p + b.a); g.fillStyle = b.c; g.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2 * Math.abs(Math.cos(p * 5 + b.a)) + 2); g.restore(); }
  // the two of them
  const l = SAID.findLast((x) => t >= x.w[0][1] - .03) ?? SAID[0], m = l.id[0] === "g"; $("#who").textContent = m ? "Martin" : "Clive"; $("#who").style.background = m ? "var(--lime)" : "#fff"; $("#line").style.color = m ? "var(--lime)" : "#fff";
  $("#line").innerHTML = l.w.map(([w, a], i) => { const q = t < .1 && l === SAID[0] && i < 5 ? 1 : clamp((t - a + .06) / .12); return `<span style="opacity:${q > 0 ? 1 : 0};transform:translateX(${(1 - out(q)) * 90}px) scaleX(${1 + .3 * (1 - out(q))})">${w}</span>`; }).join(" ");
  const e = out((t - L.g8.end - .25) / .28); $("#end").style.display = e > 0 ? "" : "none"; $("#end").style.transform = `translateY(${(1 - e) * 470}px)`;
});
// Long lines are cut at a full stop, so that no more than two rows stand there.
const SAID = LINES.flatMap((l) => { const cut = l.id === "g1" ? 8 : l.id === "c1" ? 5 : l.id === "g6" ? 5 : l.id === "g7" ? 5 : 0; return cut ? [{ ...l, w: l.w.slice(0, cut) }, { ...l, w: l.w.slice(cut) }] : l; });
