// Everybody has letters that behave the way they talk: chewed, dragged, popping out of a hole, whispered, bellowed.
const line = Object.fromEntries(LINES.map((l) => [l.id, l]));
const clamp = (x) => Math.min(1, Math.max(0, x)), out = (x) => 1 - (1 - clamp(x)) ** 3, mix = (a, b, p) => a + (b - a) * p;
const $ = (s) => document.querySelector(s), box = $("#words");
// The seal really said this. How loud, thirty times a second.
const ROAR = [.58, .4, .8, .45, .26, .49, .28, .28, 1, .7, .81, .65, .79, .43, .29, .36, .29, .26, .25, .25, .22, .21, .22, .21, .21, .2, .22, .23, .36, .58, .59, .88, .47, .41, .24, .23, .24, .5, .58, .44, .21, .25, .22, .19, .2, .19, .2, .2, .18, .19, .22, .25, .2, .21, .21, .31, .48, .35, .22, .64, .73, .4, .25, .2, .18, .17, .16, .21, .2, .24, .19, .5, .35, .28, .33, .33, .22, .29];
const roar = line.q4.end + .15, MOUTH = [595, 1400];
const W = []; // every word: element, when it comes, when it goes, and how it moves
const word = (cls, text, size, x, y, from, to, move, o = {}) => { const e = document.createElement("div"); e.className = "w " + cls; e.textContent = text; e.style.fontSize = size + "px"; box.append(e); W.push({ e, x, y, from, to, move, ...o }); };
const next = (id) => LINES[LINES.findIndex((l) => l.id === id) + 1].start - .1;
// The elk: out of the mouth, up on the pile, squashed by the jaw while the others arrive.
line.a1.w.forEach(([w, s], i) => word("elk", "Skip.", 205, [280, 780, 310, 790, 540][i], [270, 290, 500, 520, 750][i], s, next("a1"), "chew", { tilt: [-7, 5, 4, -6, 3][i] }));
const chewed = (id, size, spots, to) => line[id].w.forEach(([w, s], i) => word("elk", w, size, ...spots[i], s, to ?? next(id), "chew", { tilt: [-4, 3, -2, 5][i % 4] }));
chewed("a6", 158, [[300, 280], [760, 290], [210, 460], [700, 470]]); chewed("a7", 170, [[420, 380], [640, 380]]);
chewed("a8", 260, [[340, 290], [280, 540], [700, 540], [560, 800]], 99);
// The tortoise: every letter is dragged in, and none of them ever quite gets there.
[["I’m still on one.", 88, 280, 0], ["From 2019.", 112, 430, 5]].forEach(([text, size, y, w]) => { let x = 0; [...text].forEach((c, i) => word("tort", c, size, i, y, line.a2.w[w][1] + i * .07, next("a2"), "drag", { row: text, i })); });
// The prairie dog: up, look, down.
[["Is", 0], ["it", 1], ["over?", 2], ["Is it", 3], ["over", 5], ["now?", 6]].forEach(([w, k], i) => word("dog", w, i < 3 ? 170 : 132, [250, 450, 760, 215, 520, 850][i], i < 3 ? 470 : 690, line.a3.w[k][1], next("a3"), "hop", { hole: [430, 1300] }));
// The wife doesn't want to wake anybody.
[["He went at", 0, 96, 1080 / 2, 180], ["“we’re excited", 3, 128, 540, 320], ["to announce”", 5, 128, 540, 450]].forEach(([w, k, z, x, y]) => word("wife", w, z, x, y, line.a4.w[k][1], next("a4"), "hush"));
["z", "z", "z"].forEach((c, i) => word("wife", c, 190 + 60 * i, 640 - i * 150, 1240 - i * 150, line.a4.start + .9 + i * .25, next("a4"), "snore", { i }));
[..."MARKETING"].forEach((c, i) => word("seal", c, 188, i, 420, roar + i * .03, line.a6.start - .1, "roar", { i }));
const STRAP = [["a1", "Denise, 6", "skips everything", 0, line.a1.start - .1, next("a1")], ["a2", "Keith, 94", "press play in 2019", 0, line.a2.start, next("a2")], ["a3", "Pam", "went back in", 0, line.a3.start, next("a3")], ["a4", "Jean and Roy", "Roy is the one on the right", 0, line.a4.start, next("a4")], ["m", "Gary", "", 0, roar, line.a6.start - .1], ["a6", "Denise again", "", 0, line.a6.start, line.q5.start - .1]];
const wide = new Map(); let ready = false;
async function prepare() {
  await Promise.all(["10px Bagel", "900 10px Flex", "italic 10px Serif"].map((f) => document.fonts.load(f)));
  for (const w of W) wide.set(w, [w.e.offsetWidth, w.e.offsetHeight]);
  for (const w of W) if (w.row) { const all = W.filter((v) => v.row === w.row), gap = 30; let x = (1080 - all.reduce((s, v) => s + (wide.get(v)[0] || 40) + gap, 0)) / 2; for (const v of all) { const ww = wide.get(v)[0] || 40; if (v === w) w.at = x + ww / 2; x += ww + gap; } }
  ready = true;
}
stage.draw(async (t) => {
  if (!ready) await prepare();
  for (const w of W) {
    const on = t >= w.from - .04 && t < w.to; w.e.style.display = on ? "" : "none"; if (!on) continue;
    const s = t - w.from + .04, [ww, hh] = wide.get(w); let x = w.x, y = w.y, tf = "";
    if (w.move === "chew") { const p = out(s / .2), later = W.filter((v) => v.move === "chew" && v.from > w.from && v.from <= t && v.to === w.to).map((v) => t - v.from), sq = later.reduce((a, d) => a + Math.exp(-d * 9) * Math.sin(d * 24), 0) + Math.exp(-Math.max(0, s - .2) * 8) * (s > .2 ? Math.sin((s - .2) * 26) : 0);
      x = mix(MOUTH[0], x, p); y = mix(MOUTH[1], y, p) - 120 * Math.sin(Math.PI * p); tf = `rotate(${w.tilt * p + (1 - p) * 40}deg) scale(${mix(.2, 1, p) * (1 + .16 * sq)}, ${mix(.2, 1, p) * (1 - .2 * sq)})`; }
    if (w.move === "drag") { const p = 1 - Math.exp(-s * 1.5); x = w.at + 110 * (1 - p) ; tf = `skewX(${-26 * (1 - p)}deg) scaleX(${1 + .5 * (1 - p)})`; w.e.style.opacity = clamp(s / .15); y += 5 * Math.sin(s * 3 + w.i); }
    if (w.move === "hop") { const p = clamp(s / .24), left = w.to - t, d = clamp((.16 - left) / .16); x = mix(w.hole[0], x, out(p)); y = mix(w.hole[1], y, out(p)) - 90 * Math.sin(Math.PI * p); x = mix(x, w.hole[0], d * d); y = mix(y, w.hole[1], d * d); tf = `scale(${mix(.2, 1, out(p)) * (1 - .8 * d)}) rotate(${6 * Math.sin(s * 14) * Math.exp(-s * 3)}deg)`; }
    if (w.move === "hush") { w.e.style.opacity = clamp(s / .25); y += 12 * (1 - out(s / .4)); }
    if (w.move === "snore") { const f = (s * .55) % 1; y -= 130 * f; x += 26 * Math.sin(f * 6); w.e.style.opacity = Math.sin(Math.PI * f); }
    if (w.move === "roar") { const f = Math.max(0, (t - roar) * 30), v = mix(ROAR[Math.min(77, Math.floor(f))], ROAR[Math.min(77, Math.floor(f) + 1)], f % 1), a = w.i / 8 - .5;
      w.e.style.fontStretch = 25 + 20 * v + "%"; x = 540 + a * (800 + 50 * v); y = 330 - 90 * v * Math.cos(a * 3) + 14 * v * Math.sin(t * 60 + w.i * 2); tf = `translate(0,0) rotate(${a * 24 * v}deg) scale(1, ${.95 + .55 * v})`; const n = w.e.offsetWidth; w.e.style.left = x - n / 2 + "px"; w.e.style.top = y - hh / 2 + "px"; w.e.style.transform = tf; continue; }
    w.e.style.left = x - ww / 2 + "px"; w.e.style.top = y - hh / 2 + "px"; w.e.style.transform = tf;
  }
  // the one with the microphone
  const q = LINES.findLast((l) => t >= l.start - .05) ?? line.q1, ask = q?.id[0] === "q" && t < q.end + (q.id === "q4" ? .12 : .28), s = q ? t - q.start : 0;
  $("#ask").style.display = ask ? "" : "none"; if (ask) $("#ask span").textContent = q.w.filter(([, a]) => t >= a - .08 || (q.id === "q1" && a < .7)).map(([w]) => w).join(" ");
  const st = STRAP.find((x) => t >= x[4] && t < x[5]); $("#strap").style.display = st && !ask ? "" : "none"; if (st) { $("#strap").innerHTML = `${st[1]}<small>${st[2]}</small>`; $("#strap").style.transform = `translateX(${60 * (1 - out((t - st[4]) / .25))}px)`; }
  const near = ask ? 0 : 1; const since = q ? t - (ask ? q.start : q.start) : 9, m = ask ? 1 - out(since / .22) : out(since / .22);
  $("#mic").style.transform = `rotate(${mix(-9, 13, m) + 1.3 * Math.sin(t * 2.3)}deg) translateY(${mix(70, 0, m) + 6 * Math.sin(t * 3.1)}px)`;
  // the button, and what happens to it
  const bite = line.a8.w[1][1] - .05, b = $("#skip"), left = Math.ceil(5 - t), p = clamp((t - bite) / .42); b.textContent = left > 0 ? `Skip ad in ${left}` : "Skip ad  ▸❘";
  const press = line.a1.w.reduce((a, [, x]) => t > x + .2 ? a + Math.exp(-(t - x - .2) * 16) : a, 0);
  const bw = 330, e = p * p; b.style.display = p < 1 ? "" : "none"; b.style.transform = `translate(${mix(0, MOUTH[0] - 915, e)}px, ${mix(0, 60, e) - 180 * Math.sin(Math.PI * p)}px) rotate(${-300 * e}deg) scale(${(1 - .85 * e) * (1 - .08 * press)})`;
  const z = t - bite - .42; if (z > 0 && z < 1) { const c = Math.exp(-z * 5) * Math.sin(z * 30) * 14; $("#plate").style.transform = `translateY(${c}px)`; } else $("#plate").style.transform = "";
  const g = out((t - line.a8.end - .35) / .3); $("#end").style.display = g > 0 ? "" : "none"; $("#end").style.transform = `translateY(${(1 - g) * 560}px)`; if (g > 0) { $("#strap").style.display = "none"; }
  $("#mic").style.display = g > 0 ? "none" : "";
});
