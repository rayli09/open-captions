const $ = (s) => document.getElementById(s), CX = SW / 2, DOWN = pick(0, 400), [LEFT, TOP] = pick([320, 262], [60, 420]), logo = new Image(); if (LOGO) logo.src = `assets/${LOGO}`;
document.body.className = TALL ? "tall" : ""; if (innerWidth !== SW) Object.assign(document.body.style, { width: `${SW}px`, height: `${SH}px`, transformOrigin: "0 0", transform: `scale(${innerWidth / SW})` });
for (const s of ["ground", "lines"]) Object.assign($(s), { width: SW, height: SH });
const G = $("ground").getContext("2d"), C = $("lines").getContext("2d"), TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, out = (x) => 1 - (1 - clamp(x)) ** 4, both = (x) => { x = clamp(x); return x < .5 ? 8 * x ** 4 : 1 - (2 - 2 * x) ** 4 / 2; };
const back = (x) => { x = clamp(x) - 1; return 1 + 2.7 * x * x * x + 1.7 * x * x; }, put = (e, o) => Object.assign(e.style, o);
const div = (parent, html = "", cls = "") => { const e = document.createElement("div"); e.className = cls; e.innerHTML = html; parent.append(e); return e; };
const ready = Promise.all([LOGO && logo.decode(), ...[[400, 50], [700, 100], [900, 150]].map(([w, s]) => document.fonts.load(`${w} ${s === 100 ? "" : s + "% "}60px Anybody`).catch(() => 0))]);

// ---------------------------------------------------------------- the pages
const html = (p) => `<div class="chat" style="background:${p.soft}"><div class="who" style="color:${p.dark}">${NAME}</div><b class="q" style="background:${p.dark}">${ASK}</b><b class="a">${p.says}</b></div><div class="page">${p.page}</div>`;
const cards = PAGES.map((p) => { const e = div($("cards"), html(p), "card"); return { e, parts: [...e.querySelectorAll(".p")].map((n) => ({ n, at: +n.dataset.at, count: +n.dataset.count || 0, from: +n.dataset.from || 0, then: +n.dataset.then || 0, grow: n.classList.contains("grow") })), says: e.querySelector(".a") }; });
// The thing of each page, drawn by js/rooms.js from the models that things/make.py writes: SECONDS for each, in the order of its THINGS.
const things = PAGES.map(() => { const c = document.createElement("canvas"); c.width = c.height = 1000; c.className = "thing"; $("cards").append(c); return c; });
const SECONDS = 3, THINGS = ["sales", "support", "finance", "engineering", "newhire", "dog"], stand = document.createElement("canvas"); stand.width = stand.height = 1000; const drawing = rooms(stand, { clear: true });
function arrive(card, b) { // the pieces of a page land one after another
  for (const { n, at, count, grow, from, then } of card.parts) { const k = (b - at) / .5, late = then ? back((b - then) / .5) : 1; n.style.opacity = k > 0 ? 1 : 0; n.style.transform = grow ? `scaleY(${Math.max(0, back(k)) * mix(.5, 1, b < then ? 0 : late)})` : `translateY(${(1 - out(k)) * 46}px) scale(${mix(.9, 1, back(k))})`; if (count) n.textContent = n.dataset.before + Math.round(mix(from, count, out((b - (then || at)) / (then ? .9 : 1.5)))).toLocaleString("en-US"); }
  const k = (b - .45) / .4; put(card.says, { opacity: k > 0 ? 1 : 0, transform: `scale(${mix(.6, 1, back(k))})`, transformOrigin: "0 100%" });
}
// ---------------------------------------------------------------- the wall: every page twice, once as lines and once filled in
const wall = []; for (let y = -1; y < 3; y++) for (let x = -2; x < 4; x++) { const i = (x + 2 + (y + 1) * 2 + (y > 0 ? 3 : 0) + 4) % 6, home = !x && !y, p = PAGES[home ? 0 : i], w = div($("wall")); put(w, { position: "absolute", left: x * pick(1340, 1020) + (y & 1 ? pick(420, 320) : 0) + "px", top: y * pick(760, 1350) + "px" }); const wire = div(w, html(p), "card wire"), full = div(w, html(p), "card"); wall.push({ x, y, wire, full, far: Math.hypot(x + (y & 1) * .3, y * .7) }); }

arrive({ parts: [...wall.find((w) => !w.x && !w.y).full.querySelectorAll(".p")].map((n) => ({ n, at: +n.dataset.at, count: +n.dataset.count || 0, from: +n.dataset.from || 0, then: +n.dataset.then || 0, grow: n.classList.contains("grow") })), says: document.createElement("b") }, 1.1); // the one we fly into still waits for its big order

// ---------------------------------------------------------------- words
const ruler = div(document.body, "", "words"); ruler.style.cssText = "visibility:hidden; width:auto !important; height:auto !important; left:0; top:0"; const known = {};
const fit = (text, size, weight, stretch, most) => known[[text, size, stretch]] ??= (put(ruler, { fontSize: size + "px", fontWeight: weight, fontStretch: stretch + "%" }), ruler.textContent = text, Math.min(size, Math.floor(size * most / ruler.offsetWidth)));
const row = PAGES.map((p) => { const e = div($("words"), p.who, "words"); put(e, { fontWeight: p.weight, fontStretch: p.wide + "%", top: pick("92px", "210px") }); return e; }); let mid = null;
const letters = [...NAME].map((c) => { const e = div($("title"), c, "words"); put(e, { fontSize: "210px", fontWeight: 850 }); return e; });
const says = WALL.map((s) => { const e = div($("line"), s, "words"); put(e, { fontWeight: 900, fontStretch: "120%", color: "#fff", top: pick("70px", "110px"), width: SW + "px", textAlign: "center" }); return e; });
const last = LINE.map((s, i) => { const e = div($("line"), s, "words"); put(e, { fontWeight: i ? 700 : 900, fontStretch: i ? "100%" : "112%", color: "#fff", top: i ? pick("570px", "1010px") : pick("385px", "650px"), width: SW + "px", textAlign: "center" }); return e; });
const next = div($("line"), "", "words"); put(next, { color: "#ffe9df", top: pick("92px", "210px"), width: SW + "px", textAlign: "center", fontSize: "128px" });
const asked = [ASK, ANSWER].map((s, i) => { const e = document.createElement("b"); $("talk").append(e); put(e, i ? { left: pick("300px", "60px"), top: pick("560px", "950px"), background: "#fff", color: INK, borderBottomLeftRadius: "12px" } : { right: pick("300px", "60px"), top: pick("390px", "770px"), background: INK, color: "#fff", borderBottomRightRadius: "12px", transformOrigin: "100% 100%" }); e.textContent = s; return e; });
// Every line as large as it fits; on a tall page the last ones stand on two rows.
const halves = (s) => { const w = s.split(" "); let k = 1; for (let i = 1; i < w.length; i++) if (Math.abs(w.slice(0, i).join(" ").length * 2 - s.length) < Math.abs(w.slice(0, k).join(" ").length * 2 - s.length)) k = i; return w.length > 1 ? [w.slice(0, k).join(" "), w.slice(k).join(" ")] : [s]; };
let NAMED = 230;
function measure() {
  const inside = (what, text, size, weight, most) => document.querySelectorAll(what).forEach((e) => (e.style.fontSize = fit(text, size, weight, 100, most) + "px")); inside(".chat .q", ASK, pick(28, 42), 600, pick(286, 820)); inside(".chat .who", NAME, pick(25, 34), 800, pick(330, 870));
  PAGES.forEach((p, i) => (row[i].style.fontSize = fit(p.who, 128, p.weight, p.wide, pick(1700, 940)) + "px")); says.forEach((e, i) => (e.style.fontSize = fit(WALL[i], 150, 900, 120, pick(1760, 960)) + "px")); asked.forEach((e, i) => (e.style.fontSize = fit([ASK, ANSWER][i], 76, 750, 100, pick(1200, 850)) + "px"));
  last.forEach((e, i) => { const w = TALL ? halves(LINE[i]) : [LINE[i]], how = i ? [100, 700, 100] : [170, 900, 112]; e.innerHTML = ""; w.forEach((s) => (div(e).textContent = s)); e.style.fontSize = Math.min(...w.map((s) => fit(s, ...how, pick(1760, 960)))) + "px"; }); NAMED = fit(NAME, 230, 850, 128, pick(1700, 940));
}
// The name never keeps one shape: each letter has a width of its own, and they trade places.
function name(b, x, y, size, show) { let at = 0; const wide = letters.map((e, i) => { put(e, { fontSize: size + "px", fontStretch: 100 + 50 * Math.sin(b * 1.57 + i * 2.1) + "%", color: "#fff" }); return e.offsetWidth; }), all = wide.reduce((a, w) => a + w, 0); letters.forEach((e, i) => { const k = (show - i * .07) / .4; put(e, { opacity: k > 0 ? 1 : 0, transform: `translate(${x - all / 2 + at}px,${y + (1 - out(k)) * 120}px)` }); at += wide[i]; }); return all; }

// ---------------------------------------------------------------- the sign: one centre, and every line round it has another shape
const SIDES = [3, 4, 5, 6, 4, 3, 8, 5, 4, 6, 3, 7];
function shape(r, sides, turn, soft) { C.beginPath(); for (let i = 0; i <= 120; i++) { const a = i / 120 * TAU, c = Math.cos(Math.PI / sides) / Math.cos(((a * sides / TAU) % 1) * TAU / sides - Math.PI / sides), q = r * mix(c * 1.12, 1, soft); C.lineTo(q * Math.cos(a + turn), q * Math.sin(a + turn)); } C.closePath(); }
function sign(x, y, size, b, n, tile, drawn = 1) {
  C.save(); C.translate(x, y); C.lineJoin = "round"; if (tile > 0) { C.fillStyle = "#fff"; C.beginPath(); C.roundRect(-size * tile, -size * tile, size * 2 * tile, size * 2 * tile, size * .5 * tile); C.fill(); }
  C.strokeStyle = tile > .5 ? HOME : "#fff"; for (let i = 0; i < n; i++) { const r = size * .19 * (i + 1), k = clamp(drawn * 1.6 - i * .05); if (k <= 0) continue; C.lineWidth = Math.max(3, size * .062); shape(r, SIDES[i % 12], b * .35 * (i & 1 ? 1 : -1) - Math.PI / 2, .3 + .3 * Math.sin(b * 1.1 + i)); const l = r * 6.4; C.setLineDash(k < 1 ? [l * k, l] : []); C.stroke(); } C.restore();
}
// ---------------------------------------------------------------- one frame
const pageAt = (b) => { let u = 0; for (let i = 1; i < PAGES.length; i++) u += both((b - FROM - i * EACH + .35) / .7); return u; };
const show = (id, on) => ($(id).style.display = on ? "" : "none");
const NEW = [[0, 0, 780, 90], [0, 120, 370, 330], [400, 120, 380, 150], [400, 300, 380, 150], [0, 480, 780, 100]];
stage.draw(async (t) => {
  await ready; const thing = await drawing, b = t / BEAT; G.fillStyle = HOME; G.fillRect(0, 0, SW, SH); C.clearRect(0, 0, SW, SH);
  if (!mid) { measure(); let x = 0; mid = row.map((e) => { const w = e.offsetWidth, m = x + w / 2; e._x = x; x += w + 90; return m; }); }
  // the sign and the name
  if (b < 4.3) { const z = both((b - .5) / 1.4), gone = both((b - 3.75) / .5); sign(CX, mix(SH / 2, 400 + DOWN, z) - gone * pick(700, 1200), mix(900, 130, z), b, Math.round(mix(12, 4, clamp(z * 1.3))), out((b - 1.6) / .4), clamp(.3 + b / .6)); }
  show("title", (b > 1.6 && b < 4.4) || b >= 44); if (b < 5) name(b, CX, 600 + DOWN - both((b - 3.75) / .5) * pick(900, 1400), NAMED, (b - 1.8) / 1);
  // the question
  show("talk", b >= 3.9 && b < 9.2); { const z = both((b - 7.6) / 1.2), k0 = (b - 4) / .45, k1 = (b - 5.9) / .45; put($("talk"), { transform: `translate(${z * pick(-560, 60)}px,${z * pick(-250, -330)}px) scale(${mix(1, pick(.34, .56), z)})`, opacity: 1 - clamp((b - 8.5) / .4) });
    put(asked[0], { opacity: k0 > 0 ? 1 : 0, transform: `scale(${mix(.4, 1, back(k0))})` }); asked[0].textContent = ASK; put(asked[1], { opacity: k1 > 0 ? 1 : 0, transform: `scale(${mix(.4, 1, back(k1))})` }); const n = b < 6.5 ? 0 : 1; asked[1].textContent = n ? ANSWER : "•".repeat(1 + Math.floor(((b - 5.9) * 6) % 3 + 3) % 3); }
  // the wall
  const wide = b >= 7.8 && b < FROM + .3; show("wall", wide); if (wide) { const z = both((b - 7.8) / 2.6), s = mix(pick(1.15, 1), pick(.40, .34), z), leave = both((b - FROM + .35) / .6), k = mix(s, .97, leave); put($("wall"), { transformOrigin: "0 0", transform: `translate(${mix(mix(pick(260, 60), pick(700, 400), z) - (b - 8) * 22 * (1 - leave), LEFT, leave)}px,${mix(mix(pick(190, 330), pick(590, 800), z), TOP, leave)}px) scale(${k})` });
    for (const w of wall) { const a = b - 7.9 - w.far * .34, home = !w.x && !w.y; w.wire.style.clipPath = `inset(0 ${100 - 100 * both(a / 1.1)}% 0 0 round 34px)`; w.wire.style.opacity = 1 - clamp((a - 1.5) / .3); put(w.full, { opacity: (home ? 1 : 1 - leave) * clamp((a - 1.1) / .4) }); } }
  says.forEach((e, i) => { const k = (b - 9.5 - i) / .4, off = i ? both((b - 11.65) / .4) : both((b - 10.4) / .3); put(e, { opacity: k > 0 && off < 1 ? 1 : 0, transform: `translateY(${(1 - out(k)) * 90 - off * 240}px)` }); });
  // the pages, one bar each
  const u = pageAt(b), on = b >= FROM - .1 && b < REST + .1; show("cards", on); show("words", b >= FROM - .4 && b < REST + .2);
  if (b >= FROM - .4 && b < REST + .7) { for (let i = 0; i < PAGES.length; i++) { const k = both((b - FROM - i * EACH + .4) / .9); if (k > 0) { G.fillStyle = PAGES[i].ground; G.beginPath(); G.arc(pick(1500, 780), pick(760, 1500), 1750 * k, 0, TAU); G.fill(); } } const back0 = both((b - REST + .3) / .8); if (back0 > 0) { G.fillStyle = HOME; G.beginPath(); G.arc(CX, pick(600, 1000), 1300 * back0, 0, TAU); G.fill(); } }
  if (b >= FROM - .4 && b < REST + .2) { const a = Math.min(PAGES.length - 1, Math.floor(u)), f = u - a, cx = mix(mid[a], mid[Math.min(a + 1, PAGES.length - 1)], f), ink = PAGES[Math.round(u)].ink, gone = both((b - REST + .25) / .5); row.forEach((e, i) => put(e, { color: ink, opacity: mix(1, .28, clamp(Math.abs(i - u))) * (1 - gone) * out((b - FROM + .4) / .5), transform: `translate(${CX - cx + e._x}px,${(1 - out((b - FROM + .4) / .5)) * 80 - gone * 120}px)` })); }
  if (on) PAGES.forEach((p, i) => { const d = i - u, near = Math.abs(d) < 1, l = b - FROM - i * EACH, gone = i === PAGES.length - 1 ? both((b - REST + .25) / .5) : 0, card = cards[i], im = things[i]; card.e.style.display = im.style.display = near ? "" : "none"; if (!near) return;
    arrive(card, i ? l + .3 : l < 1.1 ? 1.1 : l); put(card.e, { left: LEFT + d * pick(1700, 1150) + "px", top: TOP + "px", opacity: 1 - gone, transform: `rotate(${d * 5}deg) scale(${1 - .06 * Math.sin(Math.PI * clamp(l < .3 ? 0 : 0))})` });
    const k = back((l + .12) / .55) * (1 - gone); im.style.display = l > -.12 ? "" : "none"; if (l > -.12 && k > .01) { thing((THINGS.indexOf(p.id) + Math.min(.98, (l + .12) * BEAT / SECONDS)) * SECONDS); const pen = im.getContext("2d"); pen.clearRect(0, 0, 1000, 1000); pen.drawImage(stand, 0, 0); }
    put(im, { left: pick(1050, 260) + d * pick(2300, 1600) + "px", top: pick(215, 960) + (1 - k) * 260 + "px", transform: `scale(${Math.max(0, k)})` }); });
  // and whoever asks next: the lines rearrange themselves for each of them
  if (b >= REST + .1 && b < 40.4) { const n = clamp(Math.floor((b - REST) * 1.25), 0, 4), l = (b - REST) * 1.25 - n, off = both((b - 39.75) / .5), box = (j, k) => { const r = (m) => { const x = Math.sin((j * 7.3 + k * 3.1 + m) * 91.7) * 4375.5; return x - Math.floor(x); }, base = NEW[(j + k * 2) % 5]; return [base[0] + pick(446, 80), base[1] + pick(60, 420), base[2] * (.7 + .3 * r(1)), base[3], r(2)]; };
    C.save(); C.translate(LEFT, TOP + off * pick(1000, 1600)); C.strokeStyle = "#fff"; C.lineWidth = 3; C.beginPath(); if (TALL) { C.roundRect(0, 0, 960, 1290, 34); C.moveTo(0, 336); C.lineTo(960, 336); } else { C.roundRect(0, 0, 1280, 700, 34); C.moveTo(390, 0); C.lineTo(390, 700); } C.stroke(); C.beginPath(); if (TALL) { C.roundRect(490, 88, 430, 92, 26); C.roundRect(40, 196, 520 + 80 * Math.sin(n * 3), 92, 26); } else { C.roundRect(56, 92, 308, 72, 26); C.roundRect(26, 186, 260 + 40 * Math.sin(n * 3), 100, 26); } C.stroke();
    for (let j = 0; j < 5; j++) { const a = box(j, Math.max(0, n - 1)), z = box(j, n), q = n ? back(l / .7) : 1, v = a.map((x, i) => mix(x, z[i], q)); C.beginPath(); C.roundRect(v[0], v[1], v[2], v[3], mix(14, Math.min(v[3], v[2]) / 2, z[4] > .55 ? q : 0)); if (j === 3) { C.fillStyle = "#ffffff22"; C.fill(); } C.stroke(); } C.restore();
    next.textContent = NEXT[n]; const how = [[900, 150], [500, 60], [800, 90], [900, 150], [900, 140]][n]; put(next, { opacity: 1, fontSize: fit(NEXT[n], 128, ...how, pick(1700, 960)) + "px", fontStretch: how[1] + "%", fontWeight: how[0], transform: `translateY(${(1 - out(l / .5)) * 14 - off * 300}px)` }); } else next.style.opacity = 0;
  last.forEach((e, i) => { const k = (b - 40.1 - i * 1) / .45, off = both((b - 43.6) / .45); put(e, { opacity: k > 0 && off < 1 ? 1 : 0, transform: `translateY(${(1 - out(k)) * 110 - off * 700}px)` }); });
  if (b >= 43.7 && LOGO) { const k = back((b - 43.7) / .5), z = Math.min(pick(1100, 860) / logo.width, pick(280, 320) / logo.height) * mix(.7, 1, k); show("title", false); C.drawImage(logo, CX - logo.width * z / 2, SH / 2 - logo.height * z / 2 + (1 - k) * 500, logo.width * z, logo.height * z); } else if (b >= 43.7) { sign(CX, 400 + DOWN + (1 - back((b - 43.7) / .5)) * 500, 130 * mix(.5, 1, back((b - 43.7) / .5)), b, 4, 1); name(b, CX, 600 + DOWN, NAMED, (b - 43.95) / 1); }
});
