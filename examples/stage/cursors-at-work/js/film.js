// Two words were misheard: "workflow", and a question.
const words = stage.words;
words.splice(13, 2, { text: "workflow.", start: words[13].start, end: words[14].end }); words.at(-1).text = "editing?"; for (const word of words) word.text = word.text.replace("'", "’");
const at = (n) => words[n].start, $ = (id) => document.getElementById(id);
const clamp = (x) => Math.min(1, Math.max(0, x)), out = (x) => 1 - (1 - clamp(x)) ** 3, both = (x) => (x = clamp(x), x < .5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2);
const pop = (x) => { x = clamp(x); return 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2; }; // goes a little past, and back
const make = (parent, name, html = "") => { const el = Object.assign(document.createElement("div"), { className: name, innerHTML: html }); parent.append(el); return el; };
const text = (from, to) => words.slice(from, to + 1).map((word) => word.text).join(" ");
const WHO = { agent: "Agent", engineer: "Engineer", editor: "Editor", viewer: "Viewer" };

// Where the camera looks and how close; it leaves at the first time and is there at the second.
const PLAN = 2080, CAMERA = [
  [0, 0, { x: 960, y: 540, zoom: 1 }],
  [at(14) - .24, at(14) + .3, { x: 1580, y: 398, zoom: 1.7 }],                     // to the card
  [at(20) - .08, at(21) + .2, { x: PLAN + 752, y: 489, zoom: 1.56 }],               // to a corner of the plan
  [at(22) + .1, at(23) + .12, { x: PLAN + 960, y: 540, zoom: 1 }],                  // and back, until all of it is there
];
$("plan").style.left = `${PLAN}px`;

// Letter by letter, as it is heard. Each one knows when it is struck.
function spell(el, from, to) {
  const list = [];
  for (let n = from; n <= to; n++) {
    const word = document.createElement("span"), all = words[n].text, long = Math.min(words[n].end - words[n].start, .034 * all.length); word.setAttribute("aria-label", all); el.append(word, n < to ? " " : "");
    [...all].forEach((letter, i) => { const span = Object.assign(document.createElement("i"), { textContent: letter }); word.append(span); list.push({ span, at: at(n) - .03 + long * i / all.length }); });
  }
  return list;
}
function strike(letters, t, by, gone = 1e9) { // gone: from when they are deleted, from the end
  let last = -1; const left = letters.length - Math.ceil(Math.max(0, t - gone) / .007);
  letters.forEach(({ span, at }, i) => { const here = t >= at && i < left; if (here) last = i; span.style.display = here ? "" : "none"; span.style.color = `color-mix(in oklab, var(--${by}) ${100 * (1 - both((t - at - .05) / .26))}%, var(--ink))`; });
  return letters[last]?.span;
}

// First place. A pill, a typed line; then two lines are carried in and stay.
const typed = spell($("typed"), 2, 3), wide = $("typed").offsetWidth; $("typed").style.left = `${960 - wide / 2}px`;
const caret = make($("world"), "caret", "<b>Agent</b>"); caret.style.setProperty("--by", "var(--agent)");
const CLEAR = at(4) + .06;
const drags = [
  { by: "engineer", from: 4, to: 7, y: 500, bold: false, go: at(4) + .1, far: [-1500, 330, 24] },
  { by: "editor", from: 8, to: 13, y: 594, bold: true, go: at(8) - .3, far: [1700, 330, -15] },
];
for (const drag of drags) {
  drag.el = make($("world"), "line drag"); drag.el.innerHTML = drag.bold ? `<b>${text(drag.from, drag.to)}</b>` : text(drag.from, drag.to); drag.el.style.setProperty("--by", `var(--${drag.by})`);
  drag.drop = drag.go + .8;
}
const cards = spell($("card").querySelector("p"), 14, 19); $("card").querySelector("p").insertAdjacentHTML("afterbegin", "<em>@Agent</em> "); const thin = document.createElement("u");
const LINES = [...Array(67)].map((_, i) => ["v", -330 + 66 * i]).concat([...Array(26)].map((_, i) => ["h", -363 + 66 * i])), GRID = at(12) - .1;
$("grid").innerHTML = LINES.map(() => `<path stroke="#e9e8e5" stroke-width="1.600"/>`).join("");

// What is drawn: dark thin lines, flat colours, a few strokes of shade. Around 0 0, some 100 wide.
const line = (d, w = 2.2) => `<path d="${d}" fill="none" stroke="#2b2723" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, form = (d, fill) => `<path d="${d}" fill="${fill}" stroke="#2b2723" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"/>`;
const ring = (x, y, r, fill = "none") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="#2b2723" stroke-width="2.200"/>`, box = (x, y, w, h, fill, r = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="#2b2723" stroke-width="2.200"/>`, flat = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const turned = (deg, x, y, html) => `<g transform="rotate(${deg} ${x} ${y})">${html}</g>`, floor = (w, y) => `<ellipse cy="${y}" rx="${w}" ry="4" fill="rgb(80 60 20 / .16)"/>`, many = (n, f) => [...Array(n)].map((_, i) => f(i)).join("");
const ART = {
  clapper: floor(44, 41) + box(-40, -12, 80, 52, "#9cc6e6", 4) + flat("M-38 24 H38 V36 Q38 38 36 38 H-36 Q-38 38 -38 36 Z", "#7fb0d8") + line("M-40 4 H40 M-12 4 V24 M14 4 V24 M-40 24 H40", 1.7) + box(-30, 28, 26, 7, "#f8e3a0", 1.5)
    + turned(-13, -40, -14, box(-40, -29, 80, 14, "#fbf7ec", 3) + many(4, (i) => flat(`M${-34 + 20 * i} -16 l8 -12 h9 l-8 12 Z`, "#2b2723"))) + ring(-34, -17, 3, "#e59a63"),
  scissors: floor(40, 40) + turned(-7, 0, 0, box(-50, 2, 44, 30, "#c9b3e3", 2) + box(9, 6, 44, 30, "#c9b3e3", 2) + many(6, (i) => box(-46 + 7 * i, 5, 3.4, 4, "#fffaf0", 1)) + many(6, (i) => box(13 + 7 * i, 9, 3.4, 4, "#fffaf0", 1)) + box(-44, 13, 32, 14, "#9d83c4", 1) + box(15, 17, 32, 14, "#9d83c4", 1))
    + form("M-2 14 L-13 -44 Q-5 -45 -2 -37 L6 6 Z", "#dfe5ea") + form("M4 14 L17 -43 Q9 -45 5 -37 L-3 6 Z", "#c4ced6") + ring(-11, 25, 10, "#e98f5d") + ring(-11, 25, 4.500, "#fae19a") + ring(14, 25, 10, "#e98f5d") + ring(14, 25, 4.500, "#fae19a") + ring(1, 4, 2.500, "#2b2723"),
  mic: floor(26, 43) + "<g class=\"loud\"></g>" + line("M0 24 V36") + form("M-17 42 Q-17 34 0 34 Q17 34 17 42 Z", "#8d8a86") + line("M-21 -8 V3 Q-21 24 0 24 Q21 24 21 3 V-8") + form("M-14 -28 Q-14 -43 0 -43 Q14 -43 14 -28 V2 Q14 16 0 16 Q-14 16 -14 2 Z", "#9fc7e4") + flat("M4 -41 Q13 -39 13 -28 V2 Q13 13 3 15 Z", "#7aaed3") + line("M-14 -14 H14 M-14 -4 H14 M-9 -34 L9 -20 M-13 -26 L3 -14 M0 -42 L13 -31", 1.6),
  words: floor(44, 39) + form("M-46 -34 Q-46 -40 -40 -40 H40 Q46 -40 46 -34 V20 Q46 26 40 26 H-8 L-24 39 L-22 26 H-40 Q-46 26 -46 20 Z", "#fffaf0") + flat("M30 -39 H40 Q45 -39 45 -34 V20 Q45 25 40 25 H30 Z", "#f1e6cf") + `<text x="-34" y="6" font="Charter" style="font: 700 42px Charter">Aa</text>` + box(22, -24, 4, 32, "#cc7c5e", 1) + line("M-34 16 H32", 3.4) + line("M34 -30 L40 -30", 1.6),
  camera: floor(62, 47) + box(-46, -18, 78, 46, "#8fbde2", 6) + flat("M-44 12 H30 V22 Q30 26 26 26 H-40 Q-44 26 -44 22 Z", "#6fa5d3") + form("M32 -4 L58 -16 V26 L32 14 Z", "#e98f5d") + ring(-26, -36, 18, "#f5cf74") + ring(14, -38, 20, "#f5cf74") + ring(-26, -36, 5, "#2b2723") + ring(14, -38, 5, "#2b2723") + many(5, (i) => { const a = i * 1.257; return ring(-26 + 11 * Math.cos(a), -36 + 11 * Math.sin(a), 2.6, "#fffaf0") + ring(14 + 12.5 * Math.cos(a + .5), -38 + 12.5 * Math.sin(a + .5), 3, "#fffaf0"); }) + box(-34, -8, 24, 12, "#fae19a", 2) + line("M-2 -7 H20 M-2 0 H14", 1.7) + box(-50, 28, 86, 8, "#55504a", 3) + many(3, (i) => ring(-36 + 29 * i, 40, 8, "#3c3833") + ring(-36 + 29 * i, 40, 2.6, "#e8e2d4")),
  colours: floor(38, 41) + ring(-4, -2, 40, "#fffaf0") + many(6, (i) => { const a = i * 1.0472, b = a + 1.0472, p = (r, x) => `${(-4 + r * Math.cos(x)).toFixed(1)} ${(-2 + r * Math.sin(x)).toFixed(1)}`; return form(`M${p(14, a)} L${p(34, a)} A34 34 0 0 1 ${p(34, b)} L${p(14, b)} A14 14 0 0 0 ${p(14, a)} Z`, ["#e2725b", "#ef9f57", "#f6d36b", "#9fcf93", "#83b5de", "#ad93d6"][i]); }) + turned(38, 30, -14, form("M26 -46 H36 V-32 H26 Z", "#3c3833") + box(23, -33, 16, 6, "#8d8a86", 2) + form("M27 -27 H35 V2 L31 10 L27 2 Z", "#d5e6f2")),
  popcorn: floor(52, 62) + form("M-40 -18 H40 L30 60 H-30 Z", "#fffaf0") + many(3, (i) => flat(`M${-28 + 23 * i} -17 h12 l${3 - 3 * i - 1.5} 76 h${-9} Z`, "#dd6a55")) + line("M-40 -18 H40 L30 60 H-30 Z") + [[-32, -24, 13], [32, -24, 13], [-14, -30, 15], [12, -32, 16], [-24, -42, 12], [24, -44, 13], [0, -50, 15], [-6, -22, 11], [18, -20, 10]].map(([x, y, r]) => form(`M${x - r} ${y + r * .4} Q${x - r * 1.2} ${y - r * .6} ${x - r * .3} ${y - r * .7} Q${x} ${y - r * 1.4} ${x + r * .6} ${y - r * .7} Q${x + r * 1.3} ${y - r * .3} ${x + r * .9} ${y + r * .5} Q${x + r * .2} ${y + r * 1.1} ${x - r} ${y + r * .4} Z`, r > 13 ? "#fbe7a8" : "#f7d67c") + line(`M${x - r * .3} ${y} q${r * .3} ${r * .4} ${r * .6} 0`, 1.6)).join("") + turned(-24, 50, -70, form("M44 -82 q-4 -8 5 -9 q6 -9 12 0 q9 1 6 10 q-1 8 -11 7 q-10 2 -12 -8 Z", "#fbe7a8")),
  reel: floor(36, 67) + line("M-14 34 L-18 58 M12 34 L18 58", 4) + form("M-18 58 q-15 -2 -16 8 h20 q2 -7 -4 -8 Z", "#dd6a55") + form("M18 58 q15 -2 16 8 h-20 q-2 -7 4 -8 Z", "#dd6a55") + line("M-38 4 Q-56 2 -52 -16 M38 4 Q50 18 38 28", 4) + ring(-52, -20, 5.500, "#fffaf0") + ring(37, 30, 5.500, "#fffaf0") + ring(0, 0, 40, "#8fbde2") + ring(0, 0, 32, "#b9d8ef") + many(5, (i) => ring(22 * Math.cos(i * 1.257 - 1.57), 22 * Math.sin(i * 1.257 - 1.57) - 1, 6, "#faf9f5")) + form("M-17 2 Q0 -9 17 2 Q14 20 0 20 Q-14 20 -17 2 Z", "#fae19a") + ring(-6, 4, 1.600, "#2b2723") + ring(6, 4, 1.600, "#2b2723") + line("M-6 11 Q0 17 6 11", 2),
  watch: floor(34, 42) + box(-6, -50, 12, 12, "#55504a", 2) + turned(40, 0, 2, box(-5, -46, 10, 9, "#55504a", 2)) + ring(0, 2, 38, "#e98f5d") + ring(0, 2, 30, "#fffaf0") + flat("M0 2 L0 -26 A28 28 0 0 1 26 12 Z", "#f6d36b") + many(12, (i) => turned(30 * i, 0, 2, line("M0 -24 V-20", 1.8))) + line("M0 2 V-20 M0 2 L16 8", 3) + ring(0, 2, 3.500, "#2b2723"),
  sign: form("M0 -13 L15 13 H-15 Z", "#f6d36b") + line("M0 -4 V4 M0 8.500 V8.600", 2.6),
  heart: `<path d="M0 26 C-34 4 -30 -24 -13 -25 Q-3 -25 0 -13 Q4 -26 15 -24 C32 -20 32 6 0 26 Z" fill="#c9503f" stroke="#2b2723" stroke-width="3"/><path d="M-19 -8 Q-19 -17 -11 -18" fill="none" stroke="#f2b3a3" stroke-width="4" stroke-linecap="round"/>`,
  more: `<path d="M-38 -5 H-28 V-15 H-18 V-5 H-8 V5 H-18 V15 H-28 V5 H-38 Z M2 -14 L18 -27 H28 V18 H36 V28 H4 V18 H14 V-10 L6 -4 Z" fill="#6c93cf" stroke="#2b2723" stroke-width="3" stroke-linejoin="round"/>`,
  star: form("M-12 14 L-20 42 L-6 36 L0 46 L7 36 L20 42 L12 14 Z", "#e98f5d") + ring(0, -4, 25, "#f5c95c") + form("M0 -20 L5 -9 L17 -8 L8 1 L11 13 L0 6 L-11 13 L-8 1 L-17 -8 L-5 -9 Z", "#fff3cd"),
  popper: form("M-30 30 L-14 -14 Q8 -6 14 14 Z", "#b95c98") + line("M-25 16 L-16 25 M-20 3 L-3 20", 3) + form("M-14 -14 Q-2 -22 9 -9 Q22 2 14 14 Q4 14 -5 4 Q-15 -5 -14 -14 Z", "#e7b6d3") + line("M10 -24 q-6 -10 4 -16 M22 -10 q8 -12 18 -6 M24 8 q10 -4 14 6", 3) + ring(26, -28, 4, "#f5c95c") + ring(0, -34, 3.500, "#6c93cf") + ring(36, 0, 3.500, "#dd6a55"),
};
const art = (name, x, y, size = 1) => `<svg width="1" height="1"><g class="art" transform="translate(${x} ${y}) scale(${size})">${ART[name]}</g></svg>`;
function draw(el, p) { // one part after another: its line runs, then its colour comes
  if (el.done === p) return; el.done = p; const parts = el.parts ??= [...el.querySelectorAll("path, circle, rect, ellipse, text")].map((part) => { part.setAttribute("pathLength", 1); return part; });
  el.style.visibility = p > 0 ? "visible" : "hidden";
  parts.forEach((part, i) => { const from = .66 * i / parts.length, run = clamp((p - from) / .2); part.style.visibility = run > 0 ? "" : "hidden"; part.style.strokeDasharray = run < 1 ? `${run} 2` : "none"; part.style.fillOpacity = clamp((p - from - .12) / .2); });
}

// The plan. A stop on the road, the note that hangs there, and what it says, read off the talk.
const all = stage.duration.toFixed(1);
const BOARD = [
  { stop: .045, x: 212, y: 478, w: 196, h: 190, art: "clapper", at: [98, 48, 1.12], title: "Pick the take", says: "This one", hue: "#fae19a" },
  { stop: .19, x: 424, y: 428, w: 196, h: 190, art: "scissors", at: [98, 50, 1.1], title: "Cut on the word", says: "“cursor”, twice", hue: "#fae19a" },
  { stop: .135, x: 286, y: 786, w: 196, h: 190, art: "mic", at: [98, 52, 1.1], title: "Level the sound", says: "Two voices", hue: "#fae19a" },
  { stop: .27, x: 498, y: 768, w: 196, h: 190, art: "words", at: [98, 44, 1.08], title: "Write the words", says: `All ${words.length} of them`, hue: "#fae19a" },
  { stop: .58, x: 884, y: 404, w: 196, h: 196, art: "colours", at: [98, 48, 1.1], title: "Warm the light", says: "Kitchen, evening", hue: "#f6c285" },
  { stop: .655, x: 1010, y: 734, w: 196, h: 190, art: "watch", at: [98, 54, 1.08], title: "Trim the end", says: `${all} seconds`, hue: "#f6c285" },
  { stop: .855, x: 1270, y: 626, w: 460, h: 332, title: "First cut", says: "Playing now", hue: "#c8e7b0", film: true },
].sort((a, b) => a.stop - b.stop);
const ROAD = "M214 716 C400 756 470 660 690 660 S930 706 1090 654 S1400 520 1500 512 S1640 520 1650 520", LAY = [at(20) + .24, at(23) + .22];
$("road").innerHTML = `<path d="${ROAD}" fill="none" stroke="#efbf87" stroke-width="27" stroke-linecap="round"/>`; const road = $("road").firstChild, long = road.getTotalLength(), spot = (u) => road.getPointAtLength(long * u);
const laid = (t) => both((t - LAY[0]) / (LAY[1] - LAY[0])) * .55 + .45 * clamp((t - LAY[0]) / (LAY[1] - LAY[0])); // how much of the road is there
const pass = (u) => { let a = LAY[0], b = LAY[1]; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (laid(m) < u) a = m; else b = m; } return b; }; // when it gets there
for (const [n, note] of BOARD.entries()) {
  const { x: sx, y: sy } = spot(note.stop); note.on = pass(note.stop) + .02;
  note.up = note.y < sy; const px = Math.min(note.x + note.w - 30, Math.max(note.x + 30, sx)), py = note.up ? note.y + note.h : note.y;
  $("road").insertAdjacentHTML("beforeend", `<path d="M${sx} ${sy} L${px} ${py}" stroke="#bd674a" stroke-width="3"/>`); note.string = $("road").lastChild; note.string.setAttribute("pathLength", 1);
  note.el = make($("plan"), "note", `${note.art ? art(note.art, note.at[0] - note.w / 2, note.at[1], note.at[2]) : ""}<b>${note.title}</b><span>${note.says}</span><s></s>`); note.fold = note.el.querySelector("s"); note.fold.style.setProperty("--hue", note.hue); Object.assign(note.el.style, { left: `${note.x}px`, top: `${note.y}px`, width: `${note.w}px`, height: `${note.h}px`, background: note.hue, transformOrigin: `${px - note.x}px ${note.up ? "100%" : "0"}` });
  if (note.film) { note.el.style.justifyContent = "flex-start"; note.el.style.alignItems = "flex-start"; note.el.style.padding = "17px 20px"; note.el.insertAdjacentHTML("beforeend", `<canvas id="film" data-layer="plate"></canvas>`); }
  note.day = make($("plan"), "day", `${n + 1}`); Object.assign(note.day.style, { left: `${sx}px`, top: `${sy}px` });
}
const free = [["camera", 780, 606, 1.12, .455], ["popcorn", 1662, 430, 1, .97], ["reel", 1560, 262, 1.02, .3], ["sign", 760, 822, 1, .5]].map(([name, x, y, size, stop]) => { const el = make($("plan"), "", art(name, 0, 0, size)); Object.assign(el.style, { left: `${x}px`, top: `${y}px` }); return { el, on: pass(stop) }; });
const ride = make($("plan"), "", `<b style="font-weight: 700">${all} s of talk</b>`); Object.assign(ride.style, { left: "716px", top: "690px", whiteSpace: "pre" });
const aside = make($("plan"), "", "Leave room for<br>the captions"); Object.assign(aside.style, { left: "786px", top: "800px", fontSize: "18px", lineHeight: "22px", whiteSpace: "pre" });
// Tools, each a few strokes in a box of 24.
make($("plan"), "", ["M6 3 L18 11 L12.500 12.500 L10 18 Z", "M8 21 Q3 15 4 12 Q6 11 8 14 V5 Q9.500 3.500 11 5 V10 V4 Q12.500 2.500 14 4 V10 V5.500 Q15.500 4 17 5.500 V12 Q18.500 9.500 20 11 Q20 18 16 21 Z", "M5 6 V4 H19 V6 M12 4 V20 M9 20 H15", "M8 3 V21 M16 3 V21 M3 8 H21 M3 16 H21", "M4 4 H20 V14 L14 20 H4 Z M14 20 V14 H20", "M4 20 L5 15 L16 4 L20 8 L9 19 Z M13.500 6.500 L17.500 10.500", "M4 4 H20 V20 H4 Z", "M12 3 A9 9 0 1 0 12 21 A9 9 0 1 0 12 3 M8.500 14 Q12 18 15.500 14 M9 9.500 V10 M15 9.500 V10", "M4 20 L5 15 A8.500 8.500 0 1 1 9 19 Z"].map((d) => `<svg viewBox="0 0 24 24"><path class="icon" d="${d}"/></svg>`).join("") + "<b>Ask Agent</b>").id = "tools";
$("window").querySelector(".faces").innerHTML = Object.entries(WHO).map(([id, name]) => `<b style="--by: var(--${id})">${name[0] + (id === "editor" ? "d" : id === "engineer" ? "n" : "")}</b>`).join("");

// The last line: typed on the plan. What stood there first, and what it turns into.
const OLD = "coding", SWAP = at(23) + .02, title = $("title"), head = spell(title, 20, 22); title.append(" "); const slot = document.createElement("b"); title.append(slot); slot.innerHTML = "<s></s>"; const glow = slot.firstChild, old = Object.assign(document.createElement("i"), { textContent: OLD }); slot.append(old); const fresh = spell(slot, 23, 24);
const SUB = `One take from the kitchen table, ${all} seconds, seven steps`;
const pen = make($("plan"), "caret", "<b>Editor</b>"); pen.style.setProperty("--by", "var(--editor)");

// At the end everyone leaves what they think: it rises from their cursor.
const PARTY = at(24) + .1, stickers = [["heart", 350, 182, .8, 0, -14], ["heart", 402, 206, .6, .07, 12], ["heart", 304, 206, .5, .13, -6], ["more", 716, 184, .95, .04, 6], ["star", 1168, 184, .85, .24, -8], ["popper", 1500, 190, .95, .42, 0]].map(([name, x, y, size, late, turn]) => { const el = make($("plan"), "", art(name, 0, 0, size)); Object.assign(el.style, { left: `${x}px`, top: `${y}px` }); return { el, late, turn }; });
// Hands: [when they are there, x, y, how big]. They hold still, then go, fast and then slow.
const P = PLAN, HANDS = {
  engineer: [[drags[0].drop + .55, 180, 520, 1], [at(13) + .5, 200, 640, 1], [PARTY + .1, P + 676, 350, 1.45]],
  editor: [[drags[1].drop + .5, 1010, 700, 1], [at(14) - .26, 1344, 262, 1], [at(20) - .72, 1760, 740, 1], [at(20) - .12, 1912, 398, 1], [at(24) + .62, P + 1386, 322, 1.45]],
  viewer: [[at(9) - .3, 2100, 960, 1], [at(11), 1500, 760, 1], [at(13) + .3, 1140, 388, 1], [at(22), P + 1240, 1150, 1.25], [PARTY + .05, P + 296, 352, 1.45]],
  agent: [[CLEAR + .22, 400, 470, 1], [CLEAR + .55, -260, 260, 1], [at(8), -260, 1400, 1], [at(14), 1900, 1400, 1], [LAY[0], P + 232, 722, 1.45]],
};
const hands = Object.entries(WHO).map(([id, name]) => { const el = make($("hands"), "cursor", `<svg viewBox="0 0 24 24"><path d="M2 2 L22 9 L12.500 12.500 L8.500 22 Z" fill="var(--${id})" stroke="#faf9f5" stroke-width="1.500" stroke-linejoin="round"/></svg><b>${name}</b>`); el.style.position = "absolute"; el.style.setProperty("--by", `var(--${id})`); return { id, name, el, tag: el.lastChild }; });
function hand(keys, t) {
  const n = keys.findLastIndex(([when]) => when <= t), a = keys[Math.max(0, n)], b = keys[Math.min(keys.length - 1, n + 1)], room = Math.min(b[0] - a[0], .6), u = a === b ? 1 : both((t - b[0] + room) / room), bow = Math.sin(u * Math.PI) * .07;
  return [a[1] + (b[1] - a[1]) * u - (b[2] - a[2]) * bow, a[2] + (b[2] - a[2]) * u + (b[1] - a[1]) * bow, a[3] + (b[3] - a[3]) * u];
}

stage.draw((t) => {
  t += 1e-6;
  let view = CAMERA[0][2]; for (const [from, to, next] of CAMERA.slice(1)) { const u = both((t - from) / (to - from)); view = { x: view.x + (next.x - view.x) * u, y: view.y + (next.y - view.y) * u, zoom: view.zoom * (next.zoom / view.zoom) ** u }; }
  $("world").style.transform = `translate(960px, 540px) scale(${view.zoom}) translate(${-view.x}px, ${-view.y}px)`;

  // First place.
  const pill = $("pill"), said = text(0, t >= at(1) - .03 ? 1 : 0), gone = both((t - CLEAR) / .2); pill.textContent = said; pill.style.transform = `translate(-50%, ${14 * (1 - out(t / .3))}px) scale(${(.86 + .14 * out(t / .3)) * (1 - .3 * gone)})`; pill.style.opacity = clamp((t + .04) / .1) * (1 - gone);
  const tip = strike(typed, t, "agent", CLEAR), edge = $("typed").offsetLeft + (tip ? tip.offsetLeft + tip.offsetWidth : 0) + 6, writes = t > .3 && t < CLEAR + .22;
  Object.assign(caret.style, { display: writes ? "" : "none", left: `${edge}px`, transform: `scale(${pop((t - .3) / .22) * (1 - both((t - CLEAR - .13) / .08))})` });
  const holds = {};
  for (const drag of drags) {
    const q = clamp((t - drag.go) / .8), rest = (1 - q) ** 4, x = 960 + drag.far[0] * rest, y = drag.y + drag.far[1] * rest, turn = drag.far[2] * (1 - q / .72) * (1 - q) ** .4, held = t < drag.drop;      // slower and slower, past level at .72, straight when let go
    drag.el.style.visibility = t >= drag.go ? "visible" : "hidden"; Object.assign(drag.el.style, { left: `${x}px`, top: `${y}px`, transform: `translate(-50%, -50%) rotate(${turn}deg)` }); drag.el.style.setProperty("--held", held ? 1 : 0);
    if (t >= drag.go) holds[drag.by] = { x: x + 14, y: y + 4, held, drop: drag.drop };
  }
  // The sign over the headline: one shape that parts in two, a frame and a cursor.
  const sign = clamp((t - drags[0].drop + .05) / .55), apart = both(sign * 1.4 - .35), s = 46 * out(sign * 3), tall = 1 + .35 * Math.sin(Math.PI * clamp(sign * 1.6));
  $("mark").style.visibility = sign > 0 ? "visible" : "hidden"; $("mark").innerHTML = `<rect x="${-s / 2 - 12 * apart}" y="${-s * tall / 2 - 10 * apart}" width="${s}" height="${s * tall}" rx="9"/><g transform="translate(${17 * apart} ${15 * apart}) scale(${out(sign * 3)}) rotate(${90 * (1 - apart)})"><path d="M-17 -17 L23 -2 L4 4 L-3 23 Z" fill="#faf9f5"/></g>`;
  LINES.forEach(([way, place], i) => { const el = $("grid").children[i], p = out((t - GRID - (place + 360) / 2600 * .55) / .6), far = way === "v" ? -400 + 1750 * p : -400 + 4480 * p; if (el.done === p) return; el.done = p; el.style.visibility = p > 0 ? "visible" : "hidden"; el.setAttribute("d", way === "v" ? `M${place} -400 V${far}` : `M-400 ${place} H${far}`); });

  // Second place: the comment.
  const card = at(14) - .28; $("pin").style.transform = `scale(${pop((t - card) / .24)})`; $("pin").style.visibility = t > card ? "visible" : "hidden";
  $("card").style.visibility = t > card + .16 ? "visible" : "hidden"; $("card").style.transform = `scale(${out((t - card - .16) / .26)})`; (strike(cards, t, "ink") ?? $("card").querySelector("em")).after(thin); thin.style.opacity = t < cards.at(-1).at + .3 || t % 1 < .55 ? 1 : 0;
  const send = $("card").querySelector("circle"), press = clamp((t - at(20) + .14) / .12); send.style.opacity = press; send.setAttribute("r", 11 + 6 * pop(press));

  // Third place: the road, and what opens along it.
  const u = laid(t), end = spot(u); road.style.visibility = t >= LAY[0] ? "visible" : "hidden"; road.style.strokeDasharray = `${Math.max(1, long * u)} ${2 * long}`;
  for (const note of BOARD) {
    const p = (t - note.on) / .26; note.string.style.strokeDasharray = `${out(p * 1.6)} 2`; note.string.style.visibility = note.day.style.visibility = p > 0 ? "visible" : "hidden"; note.day.style.transform = `scale(${pop(p)})`;
    const open = clamp((p - .35) / 1.1), curl = 74 * (1 - out((p - .7) / 1.1)); note.el.style.visibility = open > 0 ? "visible" : "hidden"; note.el.style.transform = `scale(${pop(open)}) rotate(${(note.up ? -7 : 7) * (1 - out(open))}deg)`; Object.assign(note.fold.style, { width: `${curl}px`, height: `${curl}px` });
    const ink = both((p - 1.1) / 1.4); note.el.style.color = `color-mix(in oklab, var(--clay) ${100 * (1 - ink)}%, var(--ink))`; if (note.art) draw(note.el.querySelector(".art"), clamp((p - .7) / 2.1));
  }
  const bars = document.querySelector(".loud"); if (bars) bars.innerHTML = t < BOARD.find(({ art }) => art === "mic").on + .55 ? "" : [-1, 1].map((side) => many(4, (i) => { const high = 5 + 30 * stage.loud(Math.max(0, t - .035 * i)) ** 2 * (1 - .15 * i); return `<path d="M${side * (32 + 9 * i)} ${-6 - high / 2} V${-6 + high / 2}" stroke="#bd674a" stroke-width="4.500" stroke-linecap="round"/>`; })).join("");
  for (const { el, on } of free) draw(el.querySelector(".art"), clamp((t - on) / .5));
  aside.style.opacity = ride.style.opacity = clamp((t - pass(.5)) / .15); $("sub").textContent = SUB.slice(0, Math.max(0, Math.round((t - at(23) - .1) * 95)));

  let last = strike(head, t, "editor"); const swapped = t >= SWAP; old.style.display = t >= at(22) + .07 && !swapped ? "" : "none";
  if (t >= at(22) + .07 && !swapped) last = old; if (swapped) last = strike(fresh, t, "editor") ?? last; else strike(fresh, -1, "editor");
  glow.style.display = t >= at(22) + .11 && t < at(24) + .02 ? "" : "none";
  const box = last && last.getBoundingClientRect(), base = title.getBoundingClientRect(), penned = t > at(20) - .1 && t < at(24) + .5; if (box) glow.style.width = `${(box.right - slot.getBoundingClientRect().left) / view.zoom + 10}px`;
  Object.assign(pen.style, { display: penned ? "" : "none", left: `${206 + (last ? (box.right - base.left) / view.zoom : 0) + 4}px` });

  for (const { el, late, turn } of stickers) { const p = (t - PARTY - late) / .3; el.style.visibility = p > 0 ? "visible" : "hidden"; el.style.transform = `translateY(${120 * (1 - out(p)) - 26 * Math.max(0, t - PARTY - late)}px) scale(${pop(p)}) rotate(${turn + 5 * Math.sin(7 * t + turn)}deg)`; }
  for (const { id, name, el, tag } of hands) {
    const hold = holds[id]; let [x, y, big] = hand(HANDS[id], t);
    if (hold?.held) [x, y, big] = [hold.x, hold.y, 1]; else if (hold && t < HANDS[id][0][0]) { const u = both((t - hold.drop - .12) / (HANDS[id][0][0] - hold.drop - .12)); x = hold.x + (HANDS[id][0][1] - hold.x) * u; y = hold.y + (HANDS[id][0][2] - hold.y) * u; }
    if (id === "agent" && t >= LAY[0]) { const go = both((t - LAY[1] - .1) / .36), [hx, hy] = [P + end.x + 18, end.y + 6]; x = hx + (P + 1136 - hx) * go; y = hy + (338 - hy) * go; big = 1.45; }
    const typing = id === "agent" ? t < CLEAR + .22 : id === "editor" && (t > at(20) + .06 && t < at(24) + .5 || t < drags[1].go || t > at(14) - .1 && t < at(20) - .7) || id === "engineer" && t < drags[0].go; el.style.display = typing ? "none" : "";
    const chat = id === "viewer" && t > at(11) && t < at(14) + .1; el.classList.toggle("says", chat); tag.textContent = chat ? "Same here!".slice(0, Math.max(1, Math.round((t - at(11)) * 14))) : name;
    el.style.transform = `translate(${x + 3 * Math.sin(1.9 * t + x * .01)}px, ${y + 3 * Math.cos(1.6 * t + y * .01)}px) scale(${big})`;
  }
});
