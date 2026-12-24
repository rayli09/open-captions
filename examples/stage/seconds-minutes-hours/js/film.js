// ---- The numbers, in minutes: when, who, half the time, its lowest and highest, eight in ten. ----
const DATA = [
  ["2019-02-14", "GPT-2", .053778, .009994, .141825, .0128],
  ["2020-05-28", "GPT-3", .144057, .093319, .221209, .056238],
  ["2022-03-15", "GPT-3.5", .599247, .255148, 1.115905, .25538],
  ["2023-03-14", "GPT-4", 3.987428, 1.93292, 7.995283, .889561],
  ["2023-11-06", "GPT-4 (Nov)", 4.044959, 1.866859, 8.443226, .783032],
  ["2024-05-13", "GPT-4o", 6.991195, 4.001482, 12.905741, 1.267009],
  ["2024-06-20", "Claude 3.5 Sonnet", 11.395377, 5.489734, 22.384214, 1.671757],
  ["2024-09-12", "o1-preview", 20.326586, 11.716193, 33.379877, 4.420545],
  ["2024-10-22", "Claude 3.5 Sonnet (Oct)", 20.522872, 10.144026, 40.82028, 2.595677],
  ["2024-12-05", "o1", 38.831588, 21.164512, 64.95249, 7.090121],
  ["2025-02-24", "Claude 3.7 Sonnet", 60.388937, 33.006168, 104.226017, 12.09179],
  ["2025-04-16", "o3", 119.732634, 74.615398, 190.943818, 29.981603],
  ["2025-08-07", "GPT-5", 203.012577, 112.641357, 405.551565, 38.312431],
  ["2025-11-18", "Gemini 3 Pro", 224.325884, 139.565157, 379.235434, 54.142849],
  ["2025-11-24", "Claude Opus 4.5", 292.994594, 161.717714, 623.704698, 49.430584],
  ["2025-12-11", "GPT-5.2", 352.249302, 198.067494, 815.177445, 66.002649],
  ["2026-02-05", "Claude Opus 4.6", 718.80683, 316.685725, 3633.786163, 69.874587],
  ["2026-04-07", "Claude Mythos Preview", 1044.780145, 508.876789, 3304.261235, 185.911829],
].map(([day, name, value, low, high, sure]) => ({ day, name, value, low, high, sure }));
const TRUST = 960;                                                       // above this the source does not trust itself
const SOURCE = "METR, Time Horizon 1.1, CC BY 4.0. Always the best model of its day. Software jobs with a clear goal.";
const UNITS = [["seconds", 0, 1, "#ffd23f"], ["minutes", 1, 60, "#ff9a76"], ["hours", 60, 1440, "#8fc1e8"], ["days", 1440, 14400, "#c9b6ee"]];
const STEPS = [5760, 960, 240, 60, 15, 5, 1, 1 / 4, 1 / 12, 1 / 60];     // a line may stand at any multiple of these, the coarse ones first
const units = (v) => v < .9999 ? [Math.round(v * 60), "second"] : v < 59.99 ? [Math.round(v), "minute"] : [Math.round(v / 60), "hour"];
const short = (v) => v < .9999 ? `${Math.round(v * 60)} s` : v < 59.99 ? `${Math.round(v)} min` : `${Math.round(v / 60)} h`;
const long = (v) => { if (v < 59.99) { const [n, unit] = units(v); return `${n} ${unit}${n === 1 ? "" : "s"}`; } const m = Math.round(v), h = Math.floor(m / 60); return m % 60 ? `${h} h ${m % 60} min` : `${h} hour${h === 1 ? "" : "s"}`; };

// ---- When each dot lands, what is said, and how the chart is seen. ----
const LANDS = [5.4, 8.2, 11, 14, 15.4, 17.4, 17.9, 18.4, 18.8, 19.4, 22, 22.7, 23.4, 23.9, 24.3, 24.8, 27.6, 29.1];
const AT = { question: .5, short: 31.6, bend: 35.8, bent: 40.2, stairs: 40.6, line: 45, doubt: 50.2, unsure: 53.6, half: 56, fall: 57.4, late: 60.2, end: 64 };
const STORY = [
  [AT.question, 5, "How long a job can an AI be given\nbefore it fails half the time?", "Software jobs, measured by how long they take a person."],
  [5.4, 7.9, "In 2019: three seconds."],
  [8.2, 10.7, "2020: nine seconds."],
  [11, 13.7, "2022: thirty-six seconds."],
  [14, 17.1, "2023: four minutes."],
  [17.2, 19.4, "2024:"], [19.4, 21.7, "2024: thirty-nine minutes."],
  [21.8, 24.8, "2025:"], [24.8, 27.2, "2025: almost six hours."],
  [27.3, 29.1, "2026:"], [29.1, 31.4, "2026: seventeen hours."],
  [AT.short, 35.2, "And six years of work\nare a flat line on the floor.", "", "floor"],
  [35.5, AT.stairs - .2, "So bend the ruler."],
  [AT.stairs, 44.8, "Now one step up\nalways means:\ntwice as long.", "", "under"],
  [AT.line, 50, "Twice as long,\nevery six months,\nfor seven years.", "", "under"],
  [AT.doubt, 55.8, "How sure is that?\nThe last dot could be\n8 hours. Or 55.", "METR, who measured this,\ntrusts nothing above 16 hours.", "under high"],
  [AT.half, AT.late - .2, "Half the time is a\ncoin toss. For 8 in 10,\n17 hours become 3.", "", "under"],
  [AT.late, 99, "The same climb,\nabout nine months\nbehind.", "", "under"],
];
const ease = "cubic-bezier(.6, 0, .15, 1)", grow = (list) => list.map(([t, v, e]) => [t, Math.log(v), e]);
const TOP = grow([[0, 1.02], [.9, 1.02], [2.6, .2, ease], [11.35, .2], [12.3, .95, ease], [14.35, .95], [15.3, 5.4, ease], [17.5, 5.4], [20.2, 52, ease], [22.2, 52], [25.6, 470, ease], [27.75, 470], [29.2, 1450, ease], [AT.bend, 1450], [AT.bent, 5200, "ease-in-out"]]);
const FLOOR = [[0, 0], [AT.bend - .4, 0], [AT.bend, .0085]];
const UNTIL = [[0, 2020.9], [11.35, 2020.9], [12.3, 2022.9, ease], [14.35, 2022.9], [15.3, 2024.35, ease], [17.5, 2024.35], [20.2, 2025.3, ease], [22.2, 2025.3], [25.6, 2026.35, ease], [AT.bend, 2026.35], [AT.bent, 2026.9, "ease-in-out"]];
const BEND = [[0, 1], [AT.bend, 1], [AT.bent, 0, (p) => 1 - (1 - (p < .5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2)) ** 2.4]];

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x;
const part = (t, a, b) => { const p = clamp((t - a) / (b - a)); return p * p * (3 - 2 * p); }, out = (x) => 1 - (1 - clamp(x)) ** 4;
const c = document.getElementById("chart").getContext("2d"), INK = "#1b1512", PAPER = "#fff6e6";
const LEFT = 330, RIGHT = 1800, BASE = 948, HIGH = 0;
const year = (day) => { const d = new Date(day + "T00:00Z"), y = d.getUTCFullYear(); return y + (d - Date.UTC(y, 0)) / (Date.UTC(y + 1, 0) - Date.UTC(y, 0)); };
DATA.forEach((d) => { d.year = year(d.day); });

// The straight line: least squares through the logarithms, without what the source does not trust.
const FIT = (() => { const all = DATA.filter((d) => d.value <= TRUST), n = all.length, x = all.map((d) => Date.parse(d.day) / 864e5), y = all.map((d) => Math.log2(d.value)), mx = x.reduce((a, b) => a + b) / n, my = y.reduce((a, b) => a + b) / n;
  const slope = x.reduce((s, a, i) => s + (a - mx) * (y[i] - my), 0) / x.reduce((s, a) => s + (a - mx) ** 2, 0); const first = Date.UTC(2019, 0) / 864e5;
  return { days: 1 / slope, at: (yr) => 2 ** (my + slope * (first + (yr - 2019) * 365.25 - mx)) }; })();
console.log(`one doubling in ${FIT.days.toFixed(1)} days`);

// ---- The chart at a moment: where a year and a value are. ----
function chart(t) {
  const top = Math.exp(stage.keys(t, TOP)), floor = stage.keys(t, FLOOR), bend = stage.keys(t, BEND), until = stage.keys(t, UNTIL);
  const f = (v) => bend < 1e-4 ? Math.log(Math.max(v, 1e-6)) : (Math.max(v, 0) ** bend - 1) / bend, low = f(floor), span = f(top) - low;
  return { top, floor, bend, until, x: (yr) => mix(LEFT, RIGHT, (yr - 2019) / (until - 2019)), y: (v) => BASE - (BASE - HIGH) * (f(v) - low) / span };
}

// The unit's name, as wide as the frame and as high as its band.
function band([name, from, to, colour], at) {
  const a = Math.min(at.y(from), BASE), b = at.y(to); if (a < 0 || b >= BASE) return;
  c.fillStyle = colour; c.fillRect(0, Math.max(0, b), 1920, a - Math.max(0, b) + .5);
  const high = a - b; if (high < 5) return;
  c.save(); c.beginPath(); c.rect(0, 0, 1920, BASE); c.clip();
  c.font = '400 200px "Gill Sans UltraBold", "Gill Sans"'; const word = name.toUpperCase(), m = c.measureText(word), ink = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, wide = m.actualBoundingBoxRight + m.actualBoundingBoxLeft, gap = Math.min(18, high * .06);
  c.translate(LEFT, a - gap); c.scale((1890 - LEFT) / wide, (high - 2 * gap) / ink); c.translate(m.actualBoundingBoxLeft, -m.actualBoundingBoxDescent);
  c.fillStyle = "rgba(255, 255, 255, .24)"; c.fillText(word, 0, 0); c.restore();
}
function lines(at) {
  const need = mix(42, 112, at.bend), done = new Set();
  STEPS.forEach((step, k) => { for (let n = 1; n <= (STEPS[k - 1] ?? step * 3) / step + 60; n++) { const v = n * step, key = Math.round(v * 60); if (done.has(key) || (step < 1 && v > 1) || (step < 60 && v > 60)) continue; const y = at.y(v); if (y < -40) break; if (y > BASE - 6) continue; done.add(key);
    const room = Math.min(y - at.y(v + step), n > 1 ? at.y(v - step) - y : BASE - y + 20), seen = clamp((room - need) / (need * .12)); if (!seen) continue;
    c.globalAlpha = seen * .3; c.fillStyle = INK; c.fillRect(60, y - 1, 1860, 2); c.globalAlpha = seen; c.font = '600 34px "Gill Sans"'; c.textAlign = "left"; const text = v >= 1440 && v % 1440 === 0 ? `${v / 1440} day${v > 1440 ? "s" : ""}` : short(v); stage.says(text, () => c.fillText(text, 60, y - 10)); } });
  c.globalAlpha = 1;
}
function years(at) {
  c.fillStyle = INK; c.fillRect(0, BASE, 1920, 1080 - BASE); c.fillStyle = PAPER; c.font = '600 38px "Gill Sans"'; c.textAlign = "left";
  for (let y = 2019; y < 2027; y++) { const x = at.x(y); if (x > 1920) break; c.fillRect(x - 1, BASE, 2, 22); stage.says(String(y), () => c.fillText(String(y), x + 12, BASE + 44)); }
  c.globalAlpha = .75; c.font = '500 28px "Gill Sans"'; stage.says(SOURCE, () => c.fillText(SOURCE, LEFT, BASE + 104)); c.globalAlpha = 1;
}

// ---- What is drawn on it. `drop` takes every dot from half the time to eight in ten. ----
const LAST = DATA.length - 1, R = 15;
function head(t) { let i = LANDS.findLastIndex((at) => t >= at); if (i === LAST) return { i, p: 0 }; const next = LANDS[i + 1], way = Math.min(.42, (next - (LANDS[i] ?? 0)) * .8); return { i, p: i < 0 ? 0 : clamp((t - next + way) / way) ** 2 }; }
const value = (d, drop) => d.value ** (1 - drop) * d.sure ** drop;
function curve(at, t, drop, colour, wide, dash) {
  const { i, p } = head(t); if (i < 1 && !p) return; c.beginPath(); DATA.slice(0, i + 1).forEach((d) => c.lineTo(at.x(d.year), at.y(value(d, drop))));
  if (p) { const a = DATA[i], b = DATA[i + 1]; c.lineTo(mix(at.x(a.year), at.x(b.year), p), mix(at.y(value(a, drop)), at.y(value(b, drop)), p)); }
  c.lineWidth = wide; c.lineJoin = "round"; c.lineCap = "butt"; c.strokeStyle = colour; c.setLineDash(dash ?? []); c.stroke(); c.setLineDash([]);
}
function dot(x, y, r, hollow) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = hollow ? PAPER : INK; c.fill(); if (hollow) { c.lineWidth = 8; c.strokeStyle = INK; c.stroke(); } }
// A name in bold and a number, up and to the left of its dot, down and to the right, or straight over it.
function tag(x, y, name, number, seen = 1, right, over) {
  if (over) { x -= 12; y -= over; }
  if (seen <= 0) return; c.globalAlpha = seen; c.fillStyle = INK; c.textAlign = right ? "left" : "right"; const s = over ? 0 : right ? 1 : -1; if (over) c.textAlign = "left";
  stage.says(name, () => { c.font = '700 40px "Gill Sans"'; c.fillText(name, x + s * 26, right ? y + 26 : y - 50); }); stage.says(number, () => { c.font = '600 36px "Gill Sans"'; c.fillText(number, x + s * 26, right ? y + 64 : y - 12); }); c.globalAlpha = 1;
}
// When half the time was as long as eight in ten is at the last dot.
const SAME = (() => { const v = DATA[LAST].sure, k = DATA.findIndex((d) => d.value >= v), a = DATA[k - 1], b = DATA[k]; return mix(a.year, b.year, Math.log(v / a.value) / Math.log(b.value / a.value)); })();
console.log(`eight in ten comes ${((DATA[LAST].year - SAME) * 12).toFixed(1)} months later`);
const NAMED = { 0: 1, 2: 1, 3: 1, 9: 1, 12: 1, 17: 1 };

function draw(t) {
  const at = chart(t), drop = part(t, AT.fall, AT.fall + 1.3), { i } = head(t);
  c.fillStyle = UNITS[0][3]; c.fillRect(0, 0, 1920, 1080); for (const u of UNITS) band(u, at);
  // What the source does not trust.
  const wary = part(t, AT.unsure - 1.4, AT.unsure - .8) * (1 - part(t, AT.half, AT.half + .5));
  if (wary) { const y = at.y(TRUST); c.save(); c.beginPath(); c.rect(0, 0, 1920 * wary, y); c.clip(); c.lineWidth = 3; c.strokeStyle = INK; c.globalAlpha = .28; c.beginPath(); for (let x = -1100; x < 1920; x += 26) { c.moveTo(x, y); c.lineTo(x + y, 0); } c.stroke(); c.restore(); }
  lines(at);

  // Stairs: as far along as one doubling takes, and one doubling up.
  const stairs = clamp((t - AT.stairs) / 3), gone = part(t, AT.doubt - .4, AT.doubt + .2), fit = part(t, AT.line, AT.line + .1) * (1 - gone);
  if (stairs && gone < 1) { const width = FIT.days / 365.25, first = 2019.12, n = 14, all = stairs * n * 2; c.globalAlpha = 1 - gone; c.beginPath(); c.moveTo(at.x(first), at.y(FIT.at(first)));
    for (let k = 0; k < all; k++) { const p = Math.min(1, all - k), s = k >> 1, x = first + s * width, v = FIT.at(x); if (k % 2) c.lineTo(at.x(x + width), at.y(v * 2 ** p)); else c.lineTo(at.x(x + width * p), at.y(v)); }
    c.lineWidth = 8; c.strokeStyle = "#fff"; c.lineJoin = "miter"; c.stroke(); c.globalAlpha = 1; }

  // How wide the answer is.
  const wide = out((t - AT.doubt - .9) / 1.2) * (1 - part(t, AT.half, AT.half + .5));
  if (wide > 0) DATA.forEach((d, k) => { const x = at.x(d.year), a = at.y(d.value * (d.high / d.value) ** wide), b = Math.min(BASE, at.y(d.value * (d.low / d.value) ** wide)); c.fillStyle = INK; c.globalAlpha = k === LAST ? 1 : .55; c.fillRect(x - 3, a, 6, b - a); c.fillRect(x - 13, a - 3, 26, 6); if (b < BASE) c.fillRect(x - 13, b - 3, 26, 6); c.globalAlpha = 1; });

  if (drop > 0) curve(at, t, 0, "rgba(27, 21, 18, .38)", 6, [4, 12]);
  curve(at, t, drop, INK, 9);
  DATA.forEach((d, k) => { if (k > i) return; const pop = out((t - LANDS[k]) / .35), x = at.x(d.year), y = at.y(value(d, drop)); if (y < -60) return; dot(x, y, R * (1 + .9 * (1 - pop)) * (k === i || t > AT.bend ? 1 : .8), d.value > TRUST && t > 31); });

  // The dot that sounds as the line is played.
  const play = LINE_PLAYED(t); if (play !== null) { const v = FIT.at(play); c.beginPath(); c.arc(at.x(play), at.y(v), 26, 0, 7); c.fillStyle = "#fff"; c.fill(); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); }

  // Names: the newest dot on the way, the chosen ones at the end.
  const now = 1 - part(t, AT.short - .3, AT.short + .1), later = part(t, AT.bend + 3.6, AT.bend + 4.4) * (1 - part(t, AT.doubt, AT.doubt + .5)), last = part(t, AT.doubt, AT.doubt + .5) * (1 - part(t, AT.fall - .2, AT.fall + .1)), fell = part(t, AT.fall + 1.2, AT.fall + 1.6);
  if (now && i >= 0) { const d = DATA[i], y = at.y(d.value); if (y > 60) tag(at.x(d.year), y, d.name, long(d.value), Math.min(now, clamp((t - LANDS[i]) / .12)), false, i === 0 && 14); }
  if (later) DATA.forEach((d, k) => NAMED[k] && tag(at.x(d.year), at.y(d.value), d.name, long(d.value), later, false, k === 0 && 50));
  const d = DATA[LAST], x = at.x(d.year);
  const bars = Math.min(last, clamp((t - AT.doubt - 1.3) / .4), 1 - part(t, AT.half, AT.half + .5)); if (bars > 0) { tag(x, at.y(d.high) - 52, "", long(Math.round(d.high / 60) * 60), bars, true); tag(x, at.y(d.low) - 52, "", long(d.low), bars, true); }
  if (fell) { tag(x, at.y(d.value), "Half the time", long(d.value), fell); tag(x, at.y(d.sure), "", "", fell); }

  // The gap between them, along the time.
  const behind = out((t - AT.late - .5) / .9); if (behind > 0) { const y = at.y(d.sure), from = x - 24, to = at.x(SAME) + 2, end = mix(from, to, behind); c.strokeStyle = PAPER; c.fillStyle = PAPER; c.lineWidth = 7; c.beginPath(); c.moveTo(from, y); c.lineTo(end + 16, y); c.stroke(); c.beginPath(); c.moveTo(end, y); c.lineTo(end + 26, y - 15); c.lineTo(end + 26, y + 15); c.fill(); }
  if (fell) tag(x, at.y(d.sure), "8 in 10", long(d.sure), fell, true);
  years(at);
}
function LINE_PLAYED(t) { const p = (t - AT.line - .6) / 3.6; return p < 0 || p > 1 ? null : mix(DATA[0].year, DATA[LAST].year, p); }

const box = document.getElementById("says"); STORY.forEach(([from, to, text, small, place]) => { const p = document.createElement("p"); if (place) p.className = place; p.textContent = text; if (small) { const s = document.createElement("small"); s.textContent = small; p.append(s); } box.append(p); });
stage.draw((t) => { draw(t); [...box.children].forEach((p, i) => { p.style.visibility = t >= STORY[i][0] && t < STORY[i][1] ? "visible" : "hidden"; }); });
