const W = 1080, H = 1920, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const ease = (x) => (x = clamp(x), x * x * x * (x * (6 * x - 15) + 10)), run = (t, a, b) => ease((t - a) / (b - a));
const dice = (n) => () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; };

// THE PAGE is 1000 wide and 1480 high; every place below is in these units.
const PW = 1000, PH = 1480, CUT = { x: 690, y: 936, w: 250, h: 484, r: 25 };

// WHEN, in seconds.
const LOOK = 3.5, BURST = 7.5, WINDOW = 9.9, MOVED = 11.7, COPY = 14.2, RIGHT = 16.4, WHOLE = 19.2, SNIP = 20.7, FREE = 23, PHONE = 24.15, SOON = 25.4, GRAN = 26.6, LUNCH = 27.7;

// SHOTS: where the eye rests, from `a` to `b` while it does; between two rests it jumps.
// x, y: the point of the page in the middle of the frame; near: pixels to a unit; turns in degrees; soft: how fast focus is lost up and down.
const SHOTS = [
  { from: 0, to: LOOK - .1, a: { x: 372, y: 560, near: 1.56, up: 9, side: -4, turn: -1.2, soft: .05 }, b: { x: 372, y: 580, near: 1.6, up: 6, side: -2, turn: -.8, soft: .05 } },
  { from: LOOK + .16, to: BURST - .1, a: { x: 294, y: 828, near: 2.06, up: 5, side: 5, turn: .8, soft: .3 }, b: { x: 294, y: 838, near: 2.14, up: 3, side: 3, turn: .5, soft: .3 } },
  { from: BURST + .16, to: WINDOW - .1, art: "burst", a: { x: 842, y: 204, near: 4.25, up: 14, side: 10, turn: -4, soft: 1.2 }, b: { x: 842, y: 201, near: 4.4, up: 12, side: 7, turn: -3, soft: 1.2 } },
  { from: WINDOW + .16, to: COPY - .1, art: "window", a: { x: 258, y: 712, near: 4.9, up: 5, side: -7, turn: .8, soft: 1 }, b: { x: 262, y: 714, near: 5.2, up: 3, side: -3, turn: .4, soft: 1 } },
  { from: COPY + .16, to: WHOLE - .1, art: "copy", a: { x: 361.5, y: 1150, near: 4.75, up: 14, side: 3, turn: -.6, soft: 1.3 }, b: { x: 361.5, y: 1146, near: 4.95, up: 11, side: 1, turn: -.3, soft: 1.3 } },
  { from: WHOLE + .3, to: SNIP - .04, a: { x: 482, y: 738, near: .955, up: 0, side: 0, turn: 1.4, soft: 0 }, b: { x: 482, y: 738, near: .97, up: 0, side: 0, turn: 1.2, soft: 0 } },
  { from: SNIP, to: SNIP + .92, cut: 1, a: { x: 742, y: 1262, near: 2, turn: 3 }, b: { x: 742, y: 1200, near: 2.06, turn: 2.4 } },
  { from: SNIP + .96, to: SNIP + 1.28, cut: 1, a: { x: 790, y: 1176, near: 2.08, turn: -4 }, b: { x: 797, y: 1172, near: 2.12, turn: -4.3 } },
  { from: SNIP + 1.32, to: SNIP + 1.94, cut: 1, a: { x: 812, y: 1140, near: 2.05, turn: 3 }, b: { x: 812, y: 1200, near: 2.1, turn: 2.4 } },
  { from: SNIP + 2, to: 32, cut: 1, a: { x: 812, y: 1216, near: 2.2, turn: -1.5 }, b: { x: 806, y: 1190, near: 2.4, turn: .5 } },
];
for (const s of SHOTS) for (const q of [s.a, s.b]) q.up ??= 0, q.side ??= 0, q.soft ??= 0;
const mixed = (a, b, k) => Object.fromEntries(Object.keys(a).map((n) => [n, n === "near" ? a.near * (b.near / a.near) ** k : mix(a[n], b[n], k)]));
function camera(t) {
  const i = SHOTS.findLastIndex((s) => t >= s.from - 1e-6), s = SHOTS[i], next = SHOTS[i + 1], rest = (s, t) => mixed(s.a, s.b, (t - s.from) / (s.to - s.from));
  if (t <= s.to || !next || next.cut) return { ...rest(s, t), art: s.art ?? "page" };
  const k = ease((t - s.to) / (next.from - s.to));
  return { ...mixed(rest(s, s.to), next.a, k), art: (k < .12 ? s.art : k > .88 ? next.art : null) ?? "page" };
}

// A flat sheet somewhere in front of the lens, as a 3 x 3 that takes a point of the page to the screen, and back.
function pose({ x, y, near, up = 0, side = 0, turn = 0, sx = W / 2, sy = H / 2 }) {
  const D = 2900, [a, b, c] = [up, side, turn].map((d) => d * Math.PI / 180), R = (vx, vy) => {
    const x1 = vx * Math.cos(c) - vy * Math.sin(c), y1 = vx * Math.sin(c) + vy * Math.cos(c), y2 = y1 * Math.cos(a), z2 = y1 * Math.sin(a);
    return [x1 * Math.cos(b) + z2 * Math.sin(b), y2, -x1 * Math.sin(b) + z2 * Math.cos(b)];
  };
  const u = R(near, 0), v = R(0, near), o = [-x * u[0] - y * v[0], -x * u[1] - y * v[1], -x * u[2] - y * v[2]], w = (q, k) => k - q[2] / D;
  // Up is away from the eye: the far edge is smaller.
  return [[u, v, o]].map(([u, v, o]) => { const wu = w(u, 0), wv = w(v, 0), wo = w(o, 1); return [u[0] + sx * wu, u[1] + sy * wu, wu, v[0] + sx * wv, v[1] + sy * wv, wv, o[0] + sx * wo, o[1] + sy * wo, wo]; })[0];
}
function inverse([a, d, g, b, e, h, c, f, i]) {
  const A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, n = 1 / (a * A + b * B + c * C);
  return [A * n, B * n, C * n, (c * h - b * i) * n, (a * i - c * g) * n, (b * g - a * h) * n, (b * f - c * e) * n, (c * d - a * f) * n, (a * e - b * d) * n];
}

// TYPE. HEAD is of 1974 itself; set as tight as film allowed.
const HEAD = "'American Typewriter'", TEXT = "'Iowan Old Style'";
const say = (g, s, x, y, size, { face = HEAD, weight = 700, tight = -.055, style = "", align = "left" } = {}) => {
  g.font = `${style} ${weight} ${size}px ${face}`; g.letterSpacing = tight * size + "px"; g.textAlign = align; g.fillText(s, x, y); g.letterSpacing = "0px"; g.textAlign = "left";
};

// THE COPY. "# " is a small heading; "|" is a place where a word may be broken.
const COLUMNS = (right) => [
  ["# What it is.",
    "It is a calendar. There is only one of it, and all of you have it. Write in it upstairs, and it is written down|stairs. Write in it at the office, and it is written at home before you have put down your pen|cil. You will not need the pencil.",
    "How is this done? We asked the young man who made it. He spoke for an hour and drew us a cloud. We have had it framed.",
    "# Where to put it.",
    "Nowhere. It weighs nothing, needs no dusting and goes with any cur|tains. You can have it on every tele|phone in the house, provided that you carry the telephone about with you all day, as people will."],
  ["# It puts itself right.",
    `Take the Hallorans, of 14 Alma Road. Dad sees the dentist on ${right ? "Thursday. Mum has been told. So" : "Wednesday. Mum has not been told. Nor"} has June, who is nine. She had not asked.`,
    "But we have a calen|dar on the kitchen door, you say. It is a very good one, for people who are in the kitchen.",
    "# Why brown and orange?",
    "Brown is for what has to be done. Orange is for what somebody has promised to enjoy. We tried other colours. People began to have feelings about them, and wished to talk.", "# If you change your mind.", "So does the calendar."],
  ["# What it will not do.",
    "It will not go to the dentist for you, or find the other shoe. It will not tell you what strangers had for lunch. We looked into that, and thought better of it.",
    "# A word about Gran.",
    "She may join by cutting out the cou|pon. She will then see what all of you have planned for Sunday. We say so now, so that nobody writes to us afterwards.",
    "# Satisfaction.",
    "If you are not content, you may go back to telling one another things. Many families did so for years, and some of them got as far as Wales."],
];
// Justified as a compositor would: of all ways to break a paragraph, the one whose word spaces are nearest to right.
const ruler = new OffscreenCanvas(8, 8).getContext("2d");
function justify(text, x, y, wide, size, lead, indent) {
  ruler.font = `${size}px ${TEXT}`; ruler.letterSpacing = -.012 * size + "px";
  const parts = []; // {s, w, glue}: glue is a space before, "" a break inside a word
  for (const word of text.split(" ")) word.split("|").forEach((s, i) => parts.push({ s, w: ruler.measureText(s).width, glue: !i }));
  const hy = ruler.measureText("-").width, space = size * .25, n = parts.length, best = [{ cost: 0 }];
  for (let j = 1; j <= n; j++) {
    best[j] = { cost: Infinity };
    let w = 0, gaps = 0;
    for (let i = j - 1; i >= 0; i--) {
      w += parts[i].w; if (i < j - 1 && parts[i + 1].glue) gaps++;
      const cut = j < n && !parts[j].glue, room = wide - (i ? 0 : indent) - w - (cut ? hy : 0), last = j === n, gap = gaps ? room / gaps : 99;
      if (gap < space * .72 && !last || last && room < gaps * space * .72) { if (w > wide) break; continue; }
      const off = last ? 0 : (gap - space) / space, cost = best[i].cost + off * off * (off > 0 ? 1 : 5) + (cut ? .35 : 0) + (last && w < wide * .25 ? .5 : 0);
      if (cost < best[j].cost) best[j] = { cost, i, gap: last ? Math.min(gap, space) : gap, cut };
    }
  }
  const ends = []; for (let j = n; j > 0; j = best[j].i) ends.unshift(j);
  const out = [];
  for (const j of ends) {
    const { i, gap, cut } = best[j]; let at = x + (i ? 0 : indent), run = "";
    for (let k = i; k < j; k++) {
      if (k > i && parts[k].glue) at += gap;
      let s = parts[k].s, w = parts[k].w;
      while (k + 1 < j && !parts[k + 1].glue) { k++; s += parts[k].s; w += parts[k].w; }
      out.push([s + (cut && k === j - 1 ? "-" : ""), at, y]); at += w;
    }
    y += lead;
  }
  return { out, y };
}
function column(g, paras, x, y, wide) {
  paras.forEach((p, i) => {
    if (p.startsWith("# ")) { if (i) y += 8; say(g, p.slice(2), x, y, 14, { tight: -.055 }); y += 16; return; }
    const { out, y: end } = justify(p, x, y, wide, 13.2, 16, paras[i - 1]?.startsWith("# ") ? 0 : 11);
    g.font = `13.2px ${TEXT}`; g.letterSpacing = "-.158px"; g.lineWidth = .62; for (const [s, a, b] of out) { g.fillText(s, a, b); g.strokeText(s, a, b); } g.letterSpacing = "0px"; y = end;
  });
}

// THE CALENDAR in the window: October 1974 began on a Tuesday. o: orange, b: brown.
const CAL = { x: 98, y: 574, w: 364, h: 292, head: 44, days: 14, row: 46.4 };
const DATES = { 1: "b June:/flute", 2: "b Bins", 4: "o Mum:/out", 5: "o Gran’s", 8: "b June:/flute", 9: "b Bins", 10: "o Theo:/swim", 12: "b Wed-/ding", 14: "b Mum:/late", 15: "b June:/flute", 16: "o Dad:/dentist", 18: "o Mum:/out", 19: "o Shed", 22: "b June:/no flute", 23: "b Bins", 24: "o Theo:/swim", 25: "b Mum:/in", 27: "o Clocks/back", 29: "b June:/drums", 30: "b Bins", 31: "o Witch" };
const INK = { orange: "#f2671c", brown: "#6d3016", cream: "#fff3d2", dark: "#2a0f08" };
function calendar(g, moved, line) {
  const { x, y, w, h, head, days, row } = CAL, cw = w / 7;
  g.save(); g.beginPath(); g.roundRect(x, y, w, h, 15); g.clip();
  const ink = line ? "#f00" : "rgba(0,0,0,0)", bare = line ? "#0f0" : "rgba(0,0,0,0)";
  if (!line) { g.fillStyle = INK.cream; g.fillRect(x, y, w, h); g.fillStyle = INK.orange; g.fillRect(x, y, w, head); }
  g.fillStyle = ink; say(g, "October", x + 12, y + 31, 27); say(g, "The Hallorans", x + w - 12, y + 30, 15, { align: "right" });
  if (!line) { g.fillStyle = INK.brown; g.fillRect(x, y + head, w, days); }
  g.fillStyle = bare; "Mon Tue Wed Thu Fri Sat Sun".split(" ").forEach((d, i) => say(g, d, x + (i + .5) * cw, y + head + 10.6, 9.4, { align: "center", tight: -.02 }));
  g.strokeStyle = ink; g.lineWidth = .5;
  for (let i = 1; i < 7; i++) { g.beginPath(); g.moveTo(x + i * cw, y + head + days); g.lineTo(x + i * cw, y + h); g.stroke(); }
  for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(x, y + head + days + i * row); g.lineTo(x + w, y + head + days + i * row); g.stroke(); }
  const dates = moved ? { ...DATES, 16: null, 17: "o Dad:/dentist/(moved)" } : DATES;
  for (let d = 1; d <= 31; d++) {
    const i = d % 7, r = Math.floor(d / 7), cx = x + i * cw, cy = y + head + days + r * row, it = dates[d];
    g.fillStyle = ink; say(g, d, cx + 3.6, cy + 10.4, 9.6, { tight: -.04 });
    if (!it) continue;
    const lines = it.slice(2).split("/"), orange = it[0] === "o";
    if (!line) { g.fillStyle = orange ? INK.orange : INK.brown; g.beginPath(); g.roundRect(cx + 2.4, cy + 13, cw - 4.8, row - 15.4, 3); g.fill(); }
    g.fillStyle = orange ? ink : bare; lines.forEach((s, k) => say(g, s, cx + 5, cy + 22.6 + k * (lines.length > 2 ? 9.6 : 10.6), k > 1 ? 8 : 10.6, { tight: -.045 }));
  }
  g.restore();
}

// THE PHOTOGRAPH: a cabinet, a telephone, flowers and an avocado on a pink ground that has no corner.
function photograph(g) {
  const any = dice(74), grad = (x0, y0, x1, y1, ...c) => { const q = g.createLinearGradient(x0, y0, x1, y1); c.forEach((s, i) => q.addColorStop(i / (c.length - 1), s)); return q; };
  const soft = (x, y, rx, ry, c, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(.55, `rgba(${c},${a * .55})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
  const box = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const wood = (x, y, w, h, r, lit = 1) => {
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip();
    g.fillStyle = grad(x, y, x + w, y + h, "#a85a26", "#8b4519", "#6b3012"); g.fillRect(x, y, w, h);
    for (let i = 0; i < h * 1.5; i++) {
      const y0 = y + any() * h, a = any() * 2.4, f = .006 + any() * .008, p = any() * 7; g.beginPath();
      for (let q = 0; q <= w; q += 12) g.lineTo(x + q, y0 + Math.sin(q * f + p) * a + Math.sin(q * .021 + p * 2) * .7);
      g.strokeStyle = any() < .62 ? `rgba(48,16,4,${.1 + any() * .32})` : `rgba(236,150,82,${.08 + any() * .22})`; g.lineWidth = .4 + any() * 1.3; g.stroke();
    }
    g.restore();
  };
  soft(330, 640, 560, 420, "255,238,232", .5); soft(860, 640, 300, 420, "255,226,222", .3);
  // Shadows on the ground: the light stands high on the left.
  soft(420, 912, 420, 34, "110,20,30", .62); soft(700, 900, 190, 26, "110,20,30", .4); soft(860, 908, 130, 18, "110,20,30", .7);
  // Legs, back ones darker.
  const leg = (x, lean, c0, c1) => { g.beginPath(); g.moveTo(x - 11, 876); g.lineTo(x + 11, 876); g.lineTo(x + lean + 4, 918); g.lineTo(x + lean - 4, 918); g.closePath(); g.fillStyle = grad(x - 10, 0, x + 12, 0, c0, c1); g.fill(); box(x + lean - 4.6, 909, 9.2, 10, 1.5, grad(x + lean - 5, 0, x + lean + 5, 0, "#fbe08a", "#b57a1e")); };
  leg(150, -6, "#4b1f0a", "#35130a"); leg(610, 6, "#4b1f0a", "#35130a"); leg(108, -16, "#a65a28", "#5b260e"); leg(652, 16, "#94491d", "#4d1f0b");
  // Body, its top, the lacquered front.
  wood(70, 556, 620, 326, 9); g.fillStyle = grad(70, 0, 690, 0, "#e7a263", "#b96a32"); g.beginPath(); g.moveTo(84, 549); g.lineTo(676, 549); g.lineTo(690, 558); g.lineTo(70, 558); g.closePath(); g.fill();
  box(70, 876, 620, 6, 2, "rgba(40,12,4,.55)"); box(682, 560, 8, 318, 3, "rgba(40,12,4,.4)"); box(70, 560, 2.5, 318, 1, "rgba(255,190,130,.5)");
  box(83, 566, 394, 304, 26, "rgba(40,10,2,.6)"); box(85, 566, 390, 301, 25, grad(85, 566, 475, 867, "#ff8a3c", "#f2671c", "#d94c0e")); box(94, 570, 372, 300, 19, "#4a1c0a");
  // Loudspeaker cloth.
  box(492, 570, 182, 168, 10, "rgba(40,10,2,.6)"); g.save(); g.beginPath(); g.roundRect(494, 572, 179, 165, 9); g.clip(); g.fillStyle = grad(494, 572, 673, 737, "#e9b54a", "#c98d28"); g.fillRect(494, 572, 180, 166);
  for (let i = 0; i < 46; i++) { g.fillStyle = i % 2 ? "rgba(90,40,6,.36)" : "rgba(255,235,170,.3)"; g.fillRect(494 + i * 4, 572, 2, 166); } for (let i = 0; i < 42; i++) { g.fillStyle = i % 2 ? "rgba(90,40,6,.3)" : "rgba(255,235,170,.2)"; g.fillRect(494, 572 + i * 4, 180, 1.8); }
  g.fillStyle = grad(494, 572, 494, 600, "rgba(50,16,0,.6)", "rgba(50,16,0,0)"); g.fillRect(494, 572, 180, 30); g.restore();
  // Who and when.
  [[537, "Who"], [630, "When"]].forEach(([x, s], k) => {
    soft(x + 7, 795, 42, 40, "30,8,0", .8); g.save(); g.translate(x, 786);
    for (let i = 0; i < 24; i++) { g.save(); g.rotate(i * Math.PI / 12); g.fillStyle = "#f7d9a4"; g.fillRect(-.6, -38, 1.2, i % 6 ? 4 : 7); g.restore(); }
    g.beginPath(); g.arc(0, 0, 29, 0, 7); g.fillStyle = "#3a1608"; g.fill();
    const c = g.createConicGradient(.6 + k, 0, 0); ["#fff6e0", "#b89f7e", "#f6e7c9", "#9d8262", "#fff6e0", "#c7ae8b", "#fff6e0"].forEach((q, i) => c.addColorStop(i / 6, q)); g.beginPath(); g.arc(0, 0, 26, 0, 7); g.fillStyle = c; g.fill();
    g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fillStyle = "rgba(90,50,20,.22)"; g.fill(); g.rotate(k ? .9 : -.7); box(-2, -25, 4, 20, 2, "#e4551a"); g.restore();
  });
  // The telephone.
  soft(196, 552, 84, 9, "40,10,4", .75); g.save(); g.translate(188, 548);
  g.beginPath(); g.moveTo(-54, 0); g.bezierCurveTo(-54, -14, -38, -40, -30, -44); g.lineTo(30, -44); g.bezierCurveTo(38, -40, 54, -14, 54, 0); g.closePath(); g.fillStyle = grad(-50, -44, 50, 0, "#b4bb48", "#878f28", "#565d14"); g.fill();
  g.beginPath(); g.ellipse(0, -19, 23, 17, 0, 0, 7); g.fillStyle = "#f4ecd2"; g.fill(); for (let i = 0; i < 10; i++) { const a = -1.2 - i * .53; g.beginPath(); g.ellipse(Math.cos(a) * 16.4, -19 + Math.sin(a) * 12, 3.2, 2.6, 0, 0, 7); g.fillStyle = "#4b3a1c"; g.fill(); } g.beginPath(); g.ellipse(0, -19, 8, 6, 0, 0, 7); g.fillStyle = "#e4551a"; g.fill();
  g.beginPath(); g.moveTo(-62, -44); g.bezierCurveTo(-64, -62, -46, -66, -36, -60); g.bezierCurveTo(-14, -66, 14, -66, 36, -60); g.bezierCurveTo(46, -66, 64, -62, 62, -44); g.lineTo(34, -43); g.bezierCurveTo(32, -52, 18, -54, 0, -54); g.bezierCurveTo(-18, -54, -32, -52, -34, -43); g.closePath(); g.fillStyle = grad(-60, -66, 60, -40, "#d3da66", "#949c30", "#5e6518"); g.fill(); g.restore();
  // Three round flowers in a jar.
  soft(606, 552, 40, 7, "40,10,4", .7); g.strokeStyle = "#5c6418"; g.lineWidth = 2.2; const buds = [[574, 487, 15], [604, 470, 17], [632, 492, 14]]; buds.forEach(([x, y]) => { g.beginPath(); g.moveTo(600, 530); g.quadraticCurveTo(600, 505, x, y); g.stroke(); });
  buds.forEach(([x, y, r]) => { const q = g.createRadialGradient(x - r * .4, y - r * .5, 1, x, y, r); q.addColorStop(0, "#ffe27a"); q.addColorStop(.6, "#f0ad1c"); q.addColorStop(1, "#b8690e"); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); for (let i = 0; i < 50; i++) { const a = any() * 7, d = Math.sqrt(any()) * r; box(x + Math.cos(a) * d, y + Math.sin(a) * d, 1.3, 1.3, .6, any() < .5 ? "rgba(255,240,170,.7)" : "rgba(130,66,6,.6)"); } });
  g.beginPath(); g.moveTo(584, 512); g.lineTo(616, 512); g.bezierCurveTo(616, 520, 626, 524, 624, 536); g.quadraticCurveTo(622, 550, 612, 550); g.lineTo(588, 550); g.quadraticCurveTo(578, 550, 576, 536); g.bezierCurveTo(574, 524, 584, 520, 584, 512); g.fillStyle = grad(576, 0, 626, 0, "#fffaf0", "#f0d9c4", "#b98a76"); g.fill(); box(576, 531, 48.6, 7, 0, "rgba(228,85,26,.85)");
  // The avocado, on the floor.
  const leaf = (x, y, a, l, w, lit) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .25, -w, l * .7, -w, l, 0); g.bezierCurveTo(l * .7, w, l * .25, w, 0, 0); g.fillStyle = grad(0, -w, 0, w, ...(lit ? ["#a9b83c", "#66781c", "#3d4a10"] : ["#5d6c1a", "#3a470f", "#262f0a"])); g.fill(); g.strokeStyle = lit ? "rgba(226,232,140,.75)" : "rgba(150,164,70,.5)"; g.lineWidth = 1.3; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * .96, 0); g.stroke(); g.lineWidth = .6; for (let i = 1; i < 7; i++) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(l * i * .125, 0); g.quadraticCurveTo(l * (i * .125 + .08), s * w * .35, l * (i * .125 + .14), s * w * .62); g.stroke(); } g.restore(); };
  g.strokeStyle = "#6b4a20"; g.lineWidth = 5; g.beginPath(); g.moveTo(842, 800); g.quadraticCurveTo(834, 660, 846, 500); g.stroke();
  const LEAVES = [[838, 700, 2.6, 92, 21, 0], [840, 690, .45, 96, 22, 0], [840, 640, -2.75, 104, 24, 0], [842, 620, -.25, 100, 23, 0], [838, 730, 3.4, 84, 19, 1], [842, 735, -.1, 92, 20, 1], [842, 600, 2.75, 96, 22, 1], [842, 580, .3, 94, 21, 1], [843, 560, -2.5, 98, 22, 1], [844, 548, -.62, 104, 22, 1], [845, 520, -1.95, 92, 19, 1], [846, 510, -1.2, 90, 18, 1]]; LEAVES.forEach((l) => leaf(...l));
  g.beginPath(); g.moveTo(792, 796); g.lineTo(894, 796); g.lineTo(882, 896); g.quadraticCurveTo(843, 904, 804, 896); g.closePath(); g.fillStyle = grad(792, 0, 894, 0, "#ffa04e", "#f2671c", "#a83a0a"); g.fill(); g.beginPath(); g.ellipse(843, 797, 51, 8, 0, 0, 7); g.fillStyle = "#4a2410"; g.fill(); g.strokeStyle = "#ffb676"; g.lineWidth = 2.4; g.beginPath(); g.ellipse(843, 796, 51, 8, 0, .1, 3); g.stroke();
}

// THE COUPON, in its own states: printed; a telephone; 2 seconds; Gran ticked; Gran's lunch.
function coupon(g, n, line) {
  const { x, y, w, h, r } = CUT, X = x + 22;
  if (!line) {
    g.fillStyle = "#fffaec"; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
    g.fillStyle = INK.orange; g.beginPath(); g.roundRect(X, y + 389, w - 44, 60, 11); g.fill();
    return;
  }
  g.lineWidth = n ? 7 : 1.3; g.setLineDash(n ? [] : [7.6, 4.6]); g.beginPath(); n ? g.roundRect(x + 3.5, y + 3.5, w - 7, h - 7, r - 3) : g.roundRect(x, y, w, h, r); g.stroke(); g.setLineDash([]);
  if (n) { g.beginPath(); g.arc(x + w / 2, y + 22, 5.6, 0, 7); g.fill(); g.beginPath(); g.roundRect(x + w / 2 - 38, y + h - 17, 76, 3.4, 2); g.fill(); say(g, "3.04", X + 2, y + 27, 12.5, { tight: -.03 }); g.lineWidth = 1.2; g.beginPath(); g.roundRect(x + w - 43, y + 17.4, 18, 9.4, 2.6); g.stroke(); g.fillRect(x + w - 41, y + 19.4, 11, 5.4); g.fillRect(x + w - 24, y + 20.4, 1.8, 3.6); }
  say(g, "Fixture", X - 1, y + 63, 31); say(g, "The family calendar", X, y + 79, 12, { face: TEXT, weight: 400, style: "italic", tight: -.01 });
  ["Yes. I should", "like to join the", "Hallorans’", "calendar."].forEach((s, i) => say(g, s, X - 1, y + 119 + i * 26.4, 28.4));
  [["Mum", 1], ["Dad", 1], ["June", 1], ["Theo", 1], ["Gran", n > 2]].forEach(([s, on], i) => {
    const cx = X + [0, 72, 137][i % 3], cy = y + 236 + Math.floor(i / 3) * 30; g.lineWidth = 1.4; g.strokeRect(cx + .7, cy, 15, 15); say(g, s, cx + 21, cy + 13, 16);
    if (on) { g.lineWidth = 3; g.lineJoin = "round"; g.beginPath(); g.moveTo(cx + 2.5, cy + 6); g.lineTo(cx + 7, cy + 12); g.lineTo(cx + 18, cy - 5); g.stroke(); }
  });
  const small = { face: TEXT, weight: 400, tight: -.01 };
  n < 2 ? say(g, "Please allow 28 days", X, y + 330, 18, small) : n < 3 ? say(g, "Please allow 2 seconds", X, y + 330, 18, small) : say(g, "Delivered.", X, y + 330, 18, small);
  if (n < 3) say(g, "for delivery.", X, y + 351, 18, small);
  if (n < 4) say(g, n ? "Join" : "Post today", x + w / 2, y + 427, 25, { align: "center" }); else if (told.has("lunch")) { say(g, "Gran: Sunday lunch.", X + 11, y + 414, 17.6); say(g, "All of you.", X + 11, y + 435, 17.6); }
}

// PLATES: one part of the page, printed in the state it is in. `tone` goes through the screens, `line` does not:
// red is black ink, blue the brown of the headline.
const told = new Set();
function page(g, line, { moved = 0, right = 0, coupon: n = 0 }) {
  if (!line) {
    g.fillStyle = "#ff9bbd"; g.fillRect(0, 0, PW, PH); photograph(g); calendar(g, moved, 0);
    g.fillStyle = "#f3b01f"; g.beginPath(); g.arc(840, 200, 103, 0, 7); g.fill(); coupon(g, n, 0);
    g.fillStyle = "#f7f1e2"; g.fillRect(-200, 0, 200, PH); g.fillStyle = "#d9b98a"; g.fillRect(-200, 60, 160, 420);
    return;
  }
  g.fillStyle = g.strokeStyle = "#00f";
  if (told.has("head")) ["The calendar the", "whole family can", "write in at the", "same time, from", "different rooms."].forEach((s, i) => say(g, s, 58, 122 + i * 77, 85, { tight: -.066 }));
  if (told.has("burst")) { g.save(); g.translate(840, 200); g.rotate(-.1); ["Now in", "colour.", "Both of", "them."].forEach((s, i) => say(g, s, 0, -44 + i * 37, 40, { align: "center" })); g.restore(); }
  g.fillStyle = g.strokeStyle = "#f00";
  if (told.has("shown")) ["Shown here as furniture. It is really software,", "which does not photograph."].forEach((s, i) => say(g, s, 70, 955 + i * 25, 23.5, { face: TEXT, weight: 700, style: "italic", tight: -.03 }));
  calendar(g, moved, 1); g.fillStyle = g.strokeStyle = "#0f0"; [[537, "Who"], [630, "When"]].forEach(([x, s]) => say(g, s, x, 842, 14, { align: "center" })); say(g, "Fixture", 583.5, 867, 18, { align: "center" }); g.fillStyle = g.strokeStyle = "#f00";
  COLUMNS(right).forEach((c, i) => { if (i !== 1 || told.has("copy")) column(g, c, 64 + i * 205, 1022, 186); });
  const fine = { face: TEXT, weight: 400, tight: 0 }; say(g, "Fixture Ltd, of no fixed address. Walnut, telephone and avocado not included. Correct at the time of going to press. We are still going to press.", 64, 1436, 8.6, fine);
  say(g, "63", 64, 1460, 12, { weight: 700, tight: 0 }); say(g, "Good Evening, October 1974", 82, 1460, 9.4, fine);
  if (told.has("coupon") || !n) coupon(g, n, 1);
  const any = dice(5); for (let y = 60; y < 1410; y += 14.6) for (let x = -190; x < -40;) { const w = 8 + any() * 34; if (y > 490) { g.globalAlpha = .8; g.fillRect(x, y, Math.min(w, -40 - x), 5.4); } x += w + 4; } g.globalAlpha = 1;
}
const PARTS = { page: [-120, 0, 1130, 1480, 1.7], burst: [660, -40, 350, 520, 4.4], window: [60, 480, 420, 470, 5.4], copy: [225, 905, 275, 490, 5.2], coupon: [690, 936, 250, 484, 4.1] };

// THE PRESS and the light, in one pass.
const film = document.getElementById("film"), out = film.getContext("2d"), glass = Object.assign(document.createElement("canvas"), { width: W, height: H });
const gl = glass.getContext("webgl2", { antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
const PRESS = `#version 300 es
  precision highp float; precision highp sampler2D;
  uniform mat3 from, till; uniform vec4 part, wave; uniform sampler2D toneA, toneB, lineA, lineB, behind, under, rough;
  uniform float grow, soft, focus, seed, gloss, lifted, bend; uniform int sheet, count; out vec4 colour;
  float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
  // The same, from a picture made once: what is asked for every ink and every ray has to be cheap.
  float speck(vec2 p) { return texture(rough, p / 256.).r; } float cloud(vec2 p) { return texture(rough, p / 64.).g; }
  vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
  // Four inks, each with its own angle and its own small mistake in place.
  const vec3 INK[4] = vec3[4](vec3(.035, .33, .56), vec3(.80, .045, .24), vec3(.98, .74, .03), vec3(.034, .018, .013));
  const float LEAN[4] = float[4](.2618, 1.309, 0., .7854);
  const vec2 SLIP[4] = vec2[4](vec2(.5, -.35), vec2(-.62, .3), vec2(.3, .6), vec2(0));
  const float PITCH = 2.05;
  // What of a picture each ink has to print.
  vec4 plates(vec3 c) { vec3 q = 1. - c; float k = min(q.r, min(q.g, q.b)), black = smoothstep(.34, 1., k); q = clamp((q - black * .55) / (1. - black * .55), 0., 1.); q = mix(q, q * q * (3. - 2. * q), .35); return vec4(q.r * .92, q.g, q.b, black * .95); }
  // A dot of the size asked for: round while small, a chequerboard at the half, round holes after that.
  float dot_(vec2 q, float c, float px) {
    float s = .5 + .25 * (cos(6.2832 * q.x) + cos(6.2832 * q.y)), a = c < .5 ? .5 * (1. - pow(1. - 2. * c, 1.57)) : 1. - .5 * (1. - pow(2. * c - 1., 1.57));
    float w = px * 1.5 + .05; return mix(smoothstep(-w, w, s - 1. + a) * step(.004, c), c, smoothstep(.36, .62, px));
  }
  // THE LIVING DOTS: each has its own moment. What must go shrinks first, what is to come grows, a little too big.
  vec2 alive(vec2 cell, vec2 p) {
    float at = clamp((dot(p - wave.xy, wave.zw)), 0., 1.) * .5 + h1(cell) * .26, g = grow * 1.76 - at;
    float gone = smoothstep(0., .34, g), come = smoothstep(.27, .68, g); return vec2(1. - gone, come * (1. + .5 * sin(3.1416 * come) * (1. - come)));
  }
  vec3 printed(vec2 p, float px, vec3 paper) {
    vec3 c = paper; vec2 at = (p - part.xy) / part.zw;
    for (int i = 0; i < 4; i++) {
      vec2 q = p + SLIP[i]; float sn = sin(LEAN[i]), cs = cos(LEAN[i]); mat2 R = mat2(cs, sn, -sn, cs);
      vec2 g = R * q / PITCH, cell = floor(g + .5); vec2 mid = (cell * PITCH) * R, look = mix(mid, q, .62);
      vec2 u = (look - part.xy) / part.zw, v = (q - part.xy) / part.zw; float a = plates(texture(toneA, u).rgb)[i];
      if (grow > 0.) { float b = plates(texture(toneB, u).rgb)[i], low = min(a, b); vec2 w = alive(cell, mid); a = low + (a - low) * w.x + (b - low) * w.y; }
      float d = dot_(g, clamp(a, 0., 1.), px / PITCH);
      // Line work: black, and the headline's brown, which is three inks on top of each other.
      vec3 l = texture(lineA, v).rgb; float brown = l.b, k = l.r;
      if (grow > 0. && i == 3) { float b = texture(lineB, v).r, low = min(k, b), f = 1.05; vec2 fg = q * mat2(.866, .5, -.5, .866) / f, fc = floor(fg + .5), w = alive(fc, q); k = low + (k - low) * dot_(fg, clamp(w.x, 0., 1.), px / f) + (b - low) * dot_(fg, clamp(w.y, 0., 1.), px / f); }
      if (i == 1) d = max(d, brown); if (i == 2) d = max(d, brown * .85); if (i == 3) d = max(d, max(k, brown * .9)); d *= 1. - texture(lineA, (p + SLIP[i] * .4 - part.xy) / part.zw).g;
      // Ink does not take everywhere.
      float take = 1. - .10 * smoothstep(.45, .8, cloud(p * .9 + float(i) * 9.)) - .14 * step(.93, speck(p * 2.6 + float(i) * 31.)) * step(px, .7);
      c *= mix(vec3(1), INK[i], d * mix(take, 1., i == 3 ? k * .7 : 0.));
    }
    return c;
  }
  float crease(vec2 p) { vec2 n = normalize(vec2(240, -210)); float s = dot(p - vec2(812, 0), n); return s + (speck(p * .06) - .5) * 5.; }
  vec4 leaf(vec2 p, float px) {
    // Coated paper, thin and no longer white, with the next page showing through from behind.
    float fib = cloud(p * vec2(.8, .55)), tooth = speck(p * 3.1); vec3 paper = vec3(.93, .885, .765) * (.975 + .04 * fib) * (.985 + .03 * tooth);
    vec2 b = p / vec2(1000., 1480.); if (p.x > 0.) paper *= 1. - .085 * textureLod(behind, vec2(1. - b.x, b.y), 1.).r;
    vec3 c = printed(p, px, paper);
    if (sheet == 0 && p.x > 0.) { float s = abs(crease(p)); c = mix(c, vec3(.80, .74, .62), smoothstep(1.5, .3, s) * smoothstep(.38, .62, speck(p * .9))); c *= 1. + .16 * smoothstep(15., 0., s) * sign(crease(p)); }
    return vec4(c, 1);
  }
  // The sheet is never flat: the light rakes over its waves, and the gloss breaks on them.
  float swell(vec2 p) { return noise(p * vec2(.0021, .0034) + 3.) * 44. + noise(p * vec2(.0062, .0047) + 9.) * 7. + noise(p * .017) * .5; }
  vec2 LIGHT;
  void light(vec2 p) {
    float e = 6., h = swell(p); vec2 n = vec2(swell(p + vec2(e, 0)) - h, swell(p + vec2(0, e)) - h) / e;
    if (sheet == 0) n.x += (p.x > 0. ? .9 : -.9) * exp(-abs(p.x) / 42.); else n.x += bend * (p.x - 815.) / 125.;
    if (sheet == 0) n += vec2(.3, -.26) * smoothstep(-14., 0., crease(p)) * smoothstep(60., 0., crease(p));
    float s = (p.x * .62 + p.y * .38 - gloss) / 210. + n.x * 2.6 + n.y * 1.4, shine = exp(-s * s) * .8 + exp(-(s - 1.7) * (s - 1.7) * 6.) * .25;
    LIGHT = vec2(clamp(1.02 - 1.15 * n.x - .8 * n.y, .25, 1.5), shine);
  }
  vec3 lit(vec3 c) {
    c *= LIGHT.x; return c + vec3(1., .95, .86) * LIGHT.y * (sheet == 1 ? .55 : 1.) * (.035 + .045 * (1. - clamp(dot(c, vec3(.33)) * 1.6, 0., 1.)));
  }
  float card(vec2 p, vec2 a, vec2 s, float r) { vec2 q = abs(p - a - s * .5) - s * .5 + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
  vec3 table(vec2 p) {
    float n = cloud(p * .03), f = cloud(p * vec2(.4, .5)); vec3 c = mix(vec3(.105, .15, .022), vec3(.17, .21, .04), n) * (.86 + .3 * f);
    float day = smoothstep(-60., 60., p.x * .5 + p.y + 40. + 30. * speck(p * .01)) ; return c * (.75 + .35 * day);
  }
  vec4 seen(vec2 p, float px) {
    if (sheet == 1) { float d = card(p, part.xy, part.zw, 25.); if (d > px) return vec4(0); vec4 c = leaf(p, px); c.rgb = lit(c.rgb); c.rgb = mix(c.rgb, vec3(.95, .9, .8), smoothstep(-1.3, -.2, d) * .7); return c * smoothstep(px * .5, -px * .5, d); }
    // The corner that has lifted: the sheet goes up round a cylinder.
    vec2 q = p, n = normalize(vec2(.72, -.69)); float d = dot(p - vec2(905., 78.), n), R = 118., up = 0.; if (d > 0.) { up = min(d / R, .99); q = p + n * (R * asin(up) - d); }
    float in_ = max(max(-q.y, q.y - 1480.), max(q.x - 1000., -420. - q.x)); if (d > R * .97) in_ = 50.;
    if (in_ > 0.) {
      vec3 c = table(p); vec2 s = p - vec2(16., 20.); float far = max(max(-s.y, s.y - 1480.), s.x - 1000.);
      c *= mix(.32, 1., smoothstep(-6., 34., far)); // shadow on the table
      vec2 e = p - vec2(9., 8.); float more = max(max(-e.y, e.y - 1480.), e.x - 1000.); if (more < 0.) { float k = max(p.x - 1000., p.y - 1480.); c = vec3(.62, .56, .43) * (.55 + .45 * step(.35, fract(k * .42))) * (d > 0. ? .42 : .8); }
      return vec4(c, 1);
    }
    float hole = card(q, vec2(${CUT.x}, ${CUT.y}), vec2(${CUT.w}, ${CUT.h}), 25.);
    if (lifted > 0. && hole < 0.) { vec3 c = lin(texture(under, (q - vec2(${CUT.x}, ${CUT.y})) / vec2(${CUT.w}, ${CUT.h})).rgb) * vec3(.9, .86, .76); float s = card(q - vec2(7., 9.), vec2(${CUT.x}, ${CUT.y}), vec2(${CUT.w}, ${CUT.h}), 25.); c *= mix(1., .45, smoothstep(-12., 6., s)); return vec4(mix(c, vec3(.9, .85, .74), smoothstep(-1.2, -.3, hole) * .8), 1); }
    vec4 c = leaf(q, px); c.rgb = lit(c.rgb); if (d > 0.) c.rgb *= mix(1., .62, up * up) + .5 * exp(-pow((up - .45) * 7., 2.)); return c;
  }
  void main() {
    vec2 s = vec2(gl_FragCoord.x, ${H}. - gl_FragCoord.y); vec3 a = from * vec3(s, 1), b = from * vec3(s + vec2(1, 0), 1); float px = length(b.xy / b.z - a.xy / a.z);
    light(a.xy / a.z);
    float blur = soft * pow(abs(s.y - focus) / 960., 1.6) * 9., spin = h1(gl_FragCoord.xy + 3.) * 6.2832; vec4 sum = vec4(0);
    for (int i = 0; i < count; i++) {
      float k = (float(i) + .5) / float(count), an = float(i) * 2.39996 + spin; vec2 o = vec2(cos(an), sin(an)) * sqrt(k) * (blur + .62);
      float m = fract(k * 5.618 + spin * .16); vec3 q = (from * (1. - m) + till * m) * vec3(s + o, 1); sum += seen(q.xy / q.z, px);
    }
    vec4 c = sum / float(count); if (c.a < .002) { colour = vec4(0); return; } c.rgb /= c.a;
    // The camera: a little less colour, black not quite black, corners a little darker, grain.
    float l = dot(c.rgb, vec3(.25, .65, .1)); c.rgb = mix(vec3(l), c.rgb, 1.08) * 1.07 + .005; vec2 v = s / vec2(${W}., ${H}.) - .5; c.rgb *= 1. - .34 * dot(v, v);
    vec3 e = pow(clamp(c.rgb, 0., 1.), vec3(1. / 2.2)); float g = h1(floor(gl_FragCoord.xy / 1.5) + seed) + h1(gl_FragCoord.xy + seed * 1.7) - 1.; e += g * .022 * (1. - abs(e.g - .45));
    colour = vec4(clamp(e, 0., 1.) * c.a, c.a);
  }`;
function program(src) {
  const p = gl.createProgram(), add = (kind, s) => { const x = gl.createShader(kind); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); };
  add(gl.VERTEX_SHADER, `#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1); }`); add(gl.FRAGMENT_SHADER, src); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p;
}
const press = program(PRESS), at = (n) => gl.getUniformLocation(press, n);
gl.useProgram(press); gl.bindVertexArray(gl.createVertexArray()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
function texture(canvas) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas); gl.generateMipmap(gl.TEXTURE_2D);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return t;
}
const paint = (w, h, k, draw, x = 0, y = 0) => { const c = new OffscreenCanvas(Math.round(w * k), Math.round(h * k)), g = c.getContext("2d", { alpha: false, willReadFrequently: true }); g.textRendering = "geometricPrecision"; g.scale(k, k); g.translate(-x, -y); draw(g); return c; };
// A plate is made once for each part and state, and the oldest are thrown away.
const kept = new Map();
function plate(part, line, state) {
  const [x, y, w, h, k] = PARTS[part], key = [part, line, Object.values(state), line ? [...told].sort() : ""].join();
  if (!kept.has(key)) { kept.set(key, texture(paint(w, h, k, (g) => page(g, line, state), x, y))); if (kept.size > 14) { const [old, t] = kept.entries().next().value; gl.deleteTexture(t); kept.delete(old); } }
  else { const t = kept.get(key); kept.delete(key); kept.set(key, t); }
  return kept.get(key);
}
const ROUGH = (() => {
  const N = 1024, d = new Uint8Array(N * N * 4), any = dice(31), grid = Float32Array.from({ length: 65536 }, any), smooth = (f) => f * f * (3 - 2 * f);
  const value = (x, y, n, o) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j), q = (a, b) => grid[((b % n + o) & 255) * 256 + ((a % n + o * 3) & 255)]; return mix(mix(q(i, j), q(i + 1, j), u), mix(q(i, j + 1), q(i + 1, j + 1), u), v); };
  for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k += 4) { d[k] = 255 * value(x / 4, y / 4, 256, 0); const a = x / 16, b = y / 16; d[k + 1] = 255 * (value(a, b, 64, 5) * .5 + value(a * 2, b * 2, 128, 17) * .28 + value(a * 4, b * 4, 256, 40) * .15 + value(a * 8, b * 8, 512, 0) * .07); d[k + 3] = 255; }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return t;
})();
// The other side of the leaf, and what lies under it.
const BEHIND = texture(paint(500, 740, 1, (g) => { g.filter = "blur(1.6px)"; g.fillStyle = "#fff"; say(g, "Aspic:", 36, 130, 120); say(g, "why not?", 36, 226, 104); g.fillStyle = "#999"; g.beginPath(); g.ellipse(250, 400, 190, 120, 0, 0, 7); g.fill(); g.fillStyle = "#bbb"; for (let c = 0; c < 3; c++) for (let i = 0; i < 17; i++) g.fillRect(36 + c * 146, 560 + i * 9, i % 6 === 5 ? 70 : 134, 4); }));
const UNDER = texture(paint(CUT.w, CUT.h, 2.2, (g) => {
  g.fillStyle = "#f4ead2"; g.fillRect(0, 0, 250, 484); g.fillStyle = "#c8d08a"; g.fillRect(0, 210, 250, 280); g.fillStyle = "#2a1208"; say(g, "ow to talk", -14, 62, 46); say(g, "o a fern", -8, 106, 46);
  g.font = `13px ${TEXT}`; ["Begin with the weather. It has", "views on it. Do not mention", "the other fern.", "", "In winter, read to it."].forEach((s, i) => g.fillText(s, 20, 140 + i * 15.5));
  const any = dice(8); for (let i = 0; i < 9; i++) { g.save(); g.translate(120 + (i - 4) * 5, 500); g.rotate((i - 4) * .3); for (let k = 0; k < 26; k++) for (const s of [-1, 1]) { g.fillStyle = any() < .5 ? "#4d6a1c" : "#6f8a2a"; g.beginPath(); g.ellipse(s * (14 - k * .4), -30 - k * 8.4, 14 - k * .45, 3.4, -s * .5, 0, 7); g.fill(); } g.restore(); }
}));

function print(cam0, cam1, part, sheet, { tone, line, grow = 0, wave = [0, 0, 0, 0], soft = 0, focus = H / 2, gloss = 0, lifted = 0, bend = 0, seed = 0, count = 8 }) {
  gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniformMatrix3fv(at("from"), false, inverse(pose(cam0))); gl.uniformMatrix3fv(at("till"), false, inverse(pose(cam1)));
  gl.uniform4f(at("part"), ...PARTS[part].slice(0, 4)); gl.uniform4f(at("wave"), ...wave); [["grow", grow], ["soft", soft], ["focus", focus], ["seed", seed], ["gloss", gloss], ["lifted", lifted], ["bend", bend]].forEach(([n, v]) => gl.uniform1f(at(n), v));
  gl.uniform1i(at("sheet"), sheet); gl.uniform1i(at("count"), count);
  [["toneA", tone[0]], ["toneB", tone[1] || tone[0]], ["lineA", line[0]], ["lineB", line[1] || line[0]], ["behind", BEHIND], ["under", UNDER], ["rough", ROUGH]].forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(at(n), i); });
  for (let i = 0; i < 6; i++) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, i * H / 6, W, H / 6); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.flush(); } gl.disable(gl.SCISSOR_TEST); gl.finish();
}

// THINGS that lie on the page or the table, drawn in the page's units through the same camera.
function lay(g, cam, x, y) {
  const m = pose(cam), to = (x, y) => { const w = m[2] * x + m[5] * y + m[8]; return [(m[0] * x + m[3] * y + m[6]) / w, (m[1] * x + m[4] * y + m[7]) / w]; }, o = to(x, y), u = to(x + 1, y), v = to(x, y + 1);
  g.setTransform(u[0] - o[0], u[1] - o[1], v[0] - o[0], v[1] - o[1], o[0], o[1]);
}
const shine = (g, x0, y0, x1, y1, ...c) => { const q = g.createLinearGradient(x0, y0, x1, y1); c.forEach((s, i) => q.addColorStop(i / (c.length - 1), s)); return q; };
function tea(g) {
  const disc = (x, y, r, c) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); }, ball = (x, y, r, ...c) => { const q = g.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r); c.forEach((s, i) => q.addColorStop(i / (c.length - 1), s)); return q; };
  g.shadowColor = "rgba(8,14,0,.7)"; g.shadowBlur = 40; g.shadowOffsetX = 22; g.shadowOffsetY = 28; disc(0, 0, 178, "#e2601c"); g.shadowColor = "transparent";
  disc(0, 0, 178, ball(0, 0, 178, "#ff9a52", "#f0702a", "#c94a10")); g.strokeStyle = "rgba(255,206,160,.8)"; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 175, 2.6, 5.2); g.stroke(); g.strokeStyle = "#7a2c10"; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 152, 0, 7); g.stroke();
  disc(0, 0, 122, ball(0, 0, 122, "#d9560f", "#e8682a", "#f88e4a"));
  g.save(); g.shadowColor = "rgba(70,16,0,.65)"; g.shadowBlur = 34; g.shadowOffsetX = 26; g.shadowOffsetY = 32; g.strokeStyle = "#ea6a26"; g.lineWidth = 19; g.beginPath(); g.ellipse(122, 34, 40, 25, .27, -1.9, 1.9); g.stroke(); disc(0, 0, 108, "#e8652a"); g.restore();
  g.strokeStyle = "rgba(255,196,150,.7)"; g.lineWidth = 4; g.beginPath(); g.ellipse(122, 31, 40, 25, .27, -1.7, .6); g.stroke();
  disc(0, 0, 108, shine(g, -80, -80, 80, 80, "#ffb27a", "#ef6f2c", "#c64a12")); disc(0, 0, 100, shine(g, -80, -80, 80, 80, "#8c4a2a", "#e8c9a6", "#fff0da")); disc(4, 5, 92, ball(4, 5, 92, "#c57434", "#a4531f", "#6d2f10"));
  g.save(); g.beginPath(); g.arc(4, 5, 92, 0, 7); g.clip(); g.fillStyle = "rgba(255,240,214,.55)"; g.transform(1, -.2, .3, 1, -34, -30); for (const [x, y] of [[-24, -20], [6, -20], [-24, 14], [6, 14]]) g.fillRect(x, y, 26, 30); g.restore(); g.strokeStyle = "rgba(255,214,160,.5)"; g.lineWidth = 2; g.beginPath(); g.arc(4, 5, 90, .3, 2); g.stroke();
}
function pencil(g) {
  g.shadowColor = "rgba(8,14,0,.7)"; g.shadowBlur = 14; g.shadowOffsetX = 9; g.shadowOffsetY = 12; g.fillStyle = "#a02a4a"; g.beginPath(); g.moveTo(0, -13); g.lineTo(330, -13); g.lineTo(385, 0); g.lineTo(330, 13); g.lineTo(0, 13); g.fill(); g.shadowColor = "transparent";
  g.fillStyle = shine(g, 0, -13, 0, 13, "#d8557a", "#f08aa6", "#c23a62", "#c23a62", "#8e1e40"); g.fillRect(0, -13, 330, 26); g.fillStyle = "#e9c48c"; g.beginPath(); g.moveTo(326, -13); g.quadraticCurveTo(338, -9, 326, -5); g.quadraticCurveTo(340, 0, 326, 5); g.quadraticCurveTo(336, 9, 326, 13); g.lineTo(385, 0); g.fill(); g.fillStyle = "#3a2a26"; g.beginPath(); g.moveTo(368, -4); g.lineTo(386, 0); g.lineTo(368, 4); g.fill();
  g.fillStyle = shine(g, 0, -13, 0, 13, "#c9a24a", "#fff0b0", "#a8801f", "#6d4e10"); g.fillRect(-22, -13.5, 26, 27); g.fillStyle = shine(g, 0, -13, 0, 13, "#f0a0a0", "#d87878", "#a04848"); g.beginPath(); g.roundRect(-46, -12.5, 25, 25, 7); g.fill();
}

// The sun comes in low through a window with one bar across it; all outside the two panes is in shade.
function afternoon(cam, t) {
  out.save(); out.globalCompositeOperation = "multiply"; out.filter = `blur(${(15 * cam.near).toFixed(1)}px)`; lay(out, cam, 0, 0); out.fillStyle = "rgb(178,154,162)"; out.beginPath(); out.rect(-900, -900, 3000, 3600);
  const go = (t - WHOLE) * 5, pane = (y0, y1) => { const x = (y) => 150 - y * .3 + go; out.moveTo(x(y0), y0); out.lineTo(x(y1), y1); out.lineTo(x(y1) + 1290, y1 - 190); out.lineTo(x(y0) + 1290, y0 - 190); out.closePath(); };
  pane(-560, 566); pane(622, 1690); out.fill("evenodd"); out.restore();
}

// THE SCISSORS cut from the pivot to the tip: while they shut, the pivot stands and the point where the
// blades cross runs forward; while they open, the pivot is pushed on and the cut waits.
const REACH = [84, 262], EDGE = 11;
function snips(t, list) { // list: [from, to] of each snip; returns how far the cut has come and how far the blades reach
  let cut = 0, reach = REACH[0], n = REACH[1] - REACH[0];
  for (const [a, b] of list) { const f = (t - a) / (b - a); if (f <= 0) break; const shut = ease(f / .62), open = f > .62 ? ease((f - .62) / .38) : 0; cut += n * shut; reach = REACH[0] + n * (shut - open); }
  return { cut, reach };
}
function scissors(g, reach) { // the cut is at 0, 0 and goes to the right
  const half = Math.atan(EDGE / reach);
  g.translate(-reach, 0);
  const blade = (up) => {
    g.save(); g.scale(1, up); g.rotate(-half);
    g.beginPath(); g.moveTo(-34, -17); g.bezierCurveTo(60, -30, 210, -20, 326, 7); g.quadraticCurveTo(331, 10, 325, 11); g.lineTo(-8, EDGE); g.closePath(); g.fillStyle = up > 0 ? shine(g, 0, -26, 30, 12, "#7d7b76", "#f4f1e8", "#a9a69e", "#d9d6cc") : shine(g, 0, -26, 0, 12, "#b8b4aa", "#8e8b84"); g.fill();
    g.beginPath(); g.moveTo(-8, EDGE); g.lineTo(325, 11); g.lineTo(300, 4.6); g.lineTo(-4, 2.4); g.closePath(); g.fillStyle = shine(g, 0, 0, 330, 0, "#fffdf6", "#c9c6bd", "#fffdf6", "#b5b2a9", "#f6f3ea"); g.fill();
    g.strokeStyle = "rgba(60,54,48,.35)"; g.lineWidth = .5; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(0, -15 + i * 1.9); g.lineTo(250 - i * 4, -12 + i * 1.8); g.stroke(); }
    g.restore();
  }, grip = (up) => {
    g.save(); g.scale(1, up); g.rotate(-half); const shank = () => { g.beginPath(); g.moveTo(-18, -4); g.bezierCurveTo(-70, 4, -112, 22, -166, 54); }, loop = () => { g.beginPath(); g.ellipse(-246, 82, 94, 40, -.16, 0, 7); };
    g.lineCap = "round"; for (const [c, w] of [["#120c0a", 29], ["#2c211d", 23], ["#40322c", 13]]) { g.strokeStyle = c; g.lineWidth = w; shank(); g.stroke(); loop(); g.stroke(); }
    g.strokeStyle = "rgba(255,238,218,.62)"; g.lineWidth = 3; g.beginPath(); g.ellipse(-246, 82, 99, 45, -.16, .5, 2.3); g.stroke(); g.lineWidth = 2; g.beginPath(); g.ellipse(-246, 82, 88, 34, -.16, 3.6, 4.6); g.stroke(); g.beginPath(); g.moveTo(-40, -5); g.bezierCurveTo(-78, 2, -112, 16, -146, 27); g.stroke(); g.restore();
  };
  return { blade, grip, screw() { g.beginPath(); g.arc(-4, 0, 11, 0, 7); g.fillStyle = shine(g, -12, -10, 8, 10, "#fffbe8", "#b99c5c", "#6d5426"); g.fill(); g.strokeStyle = "rgba(40,24,6,.8)"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-10, -4); g.lineTo(2, 4); g.stroke(); } };
}
// The way round the coupon, from the foot of the page, and where on it one is after `d`.
const WAY = (() => {
  const { x, y, w, h, r } = CUT, p = [], arc = (cx, cy, a) => { for (let i = 0; i <= 12; i++) { const q = a + i / 12 * Math.PI / 2; p.push([cx + Math.cos(q) * r, cy + Math.sin(q) * r]); } };
  p.push([x, PH + 4]); arc(x + r, y + r, Math.PI); arc(x + w - r, y + r, -Math.PI / 2); arc(x + w - r, y + h - r, 0); arc(x + r, y + h - r, Math.PI / 2);
  let d = 0; return p.map((q, i) => (d += i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, [...q, d]));
})();
const spot = (d) => { let i = WAY.findIndex((q) => q[2] >= d); i = i < 1 ? (i < 0 ? WAY.length - 1 : 1) : i; const a = WAY[i - 1], b = WAY[i], k = (d - a[2]) / (b[2] - a[2]); return [mix(a[0], b[0], k), mix(a[1], b[1], k), Math.atan2(b[1] - a[1], b[0] - a[0])]; };
// CUTS: [from, start on the way, the snips]
const CUTS = [[0, -195, [[SNIP - .5, SNIP - .02], [SNIP + .04, SNIP + .34], [SNIP + .36, SNIP + .66], [SNIP + .68, SNIP + .96]]], [SNIP + .96, 575, [[SNIP + 1, SNIP + 1.36]]], [SNIP + 1.32, 860, [[SNIP + 1.34, SNIP + 1.66], [SNIP + 1.68, SNIP + 2.02]]], [SNIP + 2, 1290, [[SNIP + 2.02, SNIP + 2.4]]]];
const layer = new OffscreenCanvas(W, H), over = layer.getContext("2d", { willReadFrequently: true });
function cutting(t, cam) {
  if (t < SNIP - .95 || t >= FREE + .5) return;
  const [, start, list] = CUTS.findLast((c) => t >= c[0] - 1e-6), now = snips(t, list), d = start + now.cut;
  // The cut itself: a dark gap with one bright edge.
  if (d > 0) for (const [w, c, o] of [[5, "rgba(60,10,20,.28)", 1.6], [2.2, "rgba(40,8,10,.85)", 0], [.9, "rgba(255,250,235,.9)", -1.3]]) { lay(out, cam, 0, 0); out.beginPath(); for (let q = 0; q <= Math.min(d, WAY.at(-1)[2]); q += 6) { const [x, y] = spot(q); out.lineTo(x + o, y + o); } out.strokeStyle = c; out.lineWidth = w; out.stroke(); }
  over.setTransform(1, 0, 0, 1, 0, 0); over.clearRect(0, 0, W, H); const N = 11;
  const come = 420 * (1 - ease((t - SNIP + .95) / .42)), gone = 900 * ease((t - FREE - .02) / .45);
  for (let i = 0; i < N; i++) {
    const q = snips(t + i / N / 95, list), [x, y, a] = q.cut + start < 0 ? [CUT.x, PH + 4 - q.cut - start, -Math.PI / 2] : spot(q.cut + start);
    over.save(); lay(over, cam, x, y); over.rotate(a); over.translate(-come - gone, 0); over.globalCompositeOperation = "lighter"; over.globalAlpha = 1 / N;
    const one = one_ ??= new OffscreenCanvas(W, H), g = one.getContext("2d", { willReadFrequently: true }); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(over.getTransform()); const s = scissors(g, q.reach); s.grip(-1); g.save(); g.beginPath(); if (q.cut + start < 0) g.rect(-60, -200, 500, 400); else for (const c of [[-60, -90], [q.reach - 4, 0], [30, 34], [-60, 90]]) g.lineTo(...c); g.clip(); s.blade(-1); g.restore(); s.grip(1); s.blade(1); s.screw();
    over.setTransform(1, 0, 0, 1, 0, 0); over.drawImage(one, 0, 0); over.restore();
  }
  out.save(); out.setTransform(1, 0, 0, 1, 0, 0); out.shadowColor = "rgba(50,6,16,.55)"; out.shadowBlur = 11 * cam.near; out.shadowOffsetX = 7 * cam.near; out.shadowOffsetY = 9 * cam.near; out.drawImage(layer, 0, 0); out.restore();
}
let one_;

// What the page says at t: the state before, the state after, and how far the dots have got.
const TURNS = 1.5;
function state(t) {
  const moved = t >= MOVED + TURNS ? 1 : 0, right = t >= RIGHT + TURNS ? 1 : 0, now = { moved, right, coupon: 0 };
  if (t > MOVED && !moved) return { now, then: { ...now, moved: 1 }, grow: (t - MOVED) / TURNS, wave: [205, 690, .0078, .002] };
  if (t > RIGHT && !right) return { now, then: { ...now, right: 1 }, grow: (t - RIGHT) / TURNS, wave: [269, 1035, .003, .009] };
  return { now, grow: 0 };
}

stage.draw((t) => {
  const frame = Math.round(t * stage.fps), a = camera(t), b = camera(t + .5 / stage.fps), s = state(t); told.clear();
  const tell = (name, words, from, to) => { if (t >= from && t < to) stage.says(words, () => told.add(name)); else told.add(name); };
  tell("head", "The calendar the whole family can write in at the same time, from different rooms.", 0, LOOK); tell("shown", "Shown here as furniture. It is really software, which does not photograph.", LOOK, BURST); tell("burst", "Now in colour. Both of them.", BURST, WINDOW); tell("copy", "Dad sees the dentist on Thursday. Mum has been told.", COPY, WHOLE); tell("coupon", "Yes. I should like to join the Hallorans’ calendar.", FREE + 1, 99); tell("lunch", "Gran: Sunday lunch. All of you.", LUNCH + .8, 99);
  const fast = Math.hypot(a.x - b.x, a.y - b.y) * a.near > 4, art = a.art, free = t >= FREE;
  const both = (line) => [plate(art, line, s.now), s.then && plate(art, line, s.then)];
  print(a, b, art, 0, { tone: both(0), line: both(1), grow: s.grow, wave: s.wave, soft: free ? .16 * run(t, FREE, FREE + 1) : a.soft, focus: free ? -1600 : art === "copy" ? 640 : H / 2, gloss: mix(-700, 1700, ((t + 1.875) % 9) / 9), lifted: +free, seed: frame % 977, count: fast ? 22 : free || a.soft > .8 ? 15 : 9 });
  const dot = new Uint8Array(4); gl.readPixels(540, 960, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); if (gl.isContextLost() || !dot[3]) throw new Error("the graphics card gave an empty frame");
  out.setTransform(1, 0, 0, 1, 0, 0); out.drawImage(glass, 0, 0);
  if (t < LOOK || t >= WHOLE) { out.save(); lay(out, a, 262, -236); tea(out); out.restore(); }
  if (t >= WHOLE) for (const y of [452, 1040]) { out.save(); lay(out, a, 0, y); out.shadowColor = "rgba(40,20,20,.7)"; out.shadowBlur = 5; out.shadowOffsetX = 3; out.shadowOffsetY = 3; out.fillStyle = shine(out, -2.4, 0, 2.4, 0, "#8d8a84", "#f7f4ec", "#7c786f"); out.beginPath(); out.roundRect(-2.4, 0, 4.8, 52, 2.4); out.fill(); out.restore(); }
  if (t >= WHOLE) { out.save(); lay(out, a, 96, 1628); out.rotate(-.13); pencil(out); out.restore(); }
  cutting(t, a); if (t >= WHOLE) afternoon(a, t);
  if (free) held(t, a, frame);
});
// THE COUPON comes up to the eye, and there it is as large as the telephone it is seen on.
const FACTS = [[PHONE, [815, 1420, 0, -.0021]], [SOON, [712, 1240, .006, 0]], [GRAN, [712, 1160, .003, .004]], [LUNCH, [712, 1330, .0045, 0]]], TAKES = .95;
function held(t, cam, frame) {
  const k = ease((t - FREE - .08) / 1.15), low = 1 - (1 - k) ** 2, x = CUT.x + CUT.w / 2, y = CUT.y + CUT.h / 2, m = pose(cam), w = m[2] * x + m[5] * y + m[8], from = [(m[0] * x + m[3] * y + m[6]) / w, (m[1] * x + m[4] * y + m[7]) / w];
  const sway = Math.sin((t - FREE) * 1.1), me = (k) => ({ x, y, near: cam.near * (3.74 / cam.near) ** k, sx: mix(from[0], W / 2, low), sy: mix(from[1], H / 2, k), up: 26 * Math.sin(Math.PI * k) + 1.2 * sway * k, side: -20 * Math.sin(Math.PI * k) + (3 - 2 * sway) * k, turn: mix(cam.turn, -1, k) - 5 * Math.sin(Math.PI * k) });
  const i = FACTS.findLastIndex(([at]) => t >= at), grow = i < 0 ? 0 : (t - FACTS[i][0]) / TAKES, on = grow > 0 && grow < 1, n = i < 0 ? 0 : on ? i : i + 1, set = (line) => [plate("coupon", line, { moved: 1, right: 1, coupon: n }), on && plate("coupon", line, { moved: 1, right: 1, coupon: n + 1 })];
  const later = ease((t + .5 / stage.fps - FREE - .08) / 1.15);
  print(me(k), me(later), "coupon", 1, { tone: set(0), line: set(1), grow: on ? grow : 0, wave: on ? FACTS[i][1] : [0, 0, 0, 0], gloss: mix(300, 1500, (t - FREE) / 6.8), bend: .2 * Math.sin(Math.PI * k) + .05 * k, seed: frame % 977, count: 9 });
  out.save(); out.setTransform(1, 0, 0, 1, 0, 0); out.shadowColor = `rgba(40,4,12,${mix(.5, .42, k)})`; out.shadowBlur = 6 + 90 * k; out.shadowOffsetX = 4 + 46 * k; out.shadowOffsetY = 5 + 66 * k; out.drawImage(glass, 0, 0); out.restore();
}
