const { width: W, height: H } = stage;
const clamp = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, k) => a + (b - a) * k, ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x)), land = (x, p = 3) => 1 - (1 - clamp(x)) ** p;
const sheet = () => new OffscreenCanvas(W, H).getContext("2d"), back = sheet(), mid = sheet(), front = sheet();
scene.width = W; scene.height = H; const paint = stage.shader(scene, POSTER);
const CREAM = "#f6e6c4", RED = "#d9412b", WOOD = "#a8521f", DARK = "#13283b", SEA = ["#8fc4b5", "#4f9d9a", "#26757f", "#17536a", "#103a52"];
const picture = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const pop = (x) => x <= 0 ? 0 : 1 - Math.exp(-8 * x) * Math.cos(14 * x);

// Waves with pointed crests, like the ones on old prints.
const swell = (x, t, i, high) => { const p = x / (330 + 70 * i) + t * (1.5 + .25 * i) * (i % 2 ? -1 : 1) + i * 2.1, q = Math.abs(Math.sin(p / 1.3)); return -high * (1 - q) ** 1.35 - high * .35 * Math.sin(x / 700 + t * 1.7 + i); };
function water(ink, y, fill, foam = 7) { ink.beginPath(); ink.moveTo(-20, H + 20); for (let x = -20; x <= W + 20; x += 10) ink.lineTo(x, y(x)); ink.lineTo(W + 20, H + 20); ink.closePath(); ink.fillStyle = fill; ink.fill(); if (!foam) return; ink.beginPath(); for (let x = -20; x <= W + 20; x += 10) ink.lineTo(x, y(x) + foam / 2); ink.strokeStyle = CREAM; ink.lineWidth = foam; ink.lineJoin = "round"; ink.stroke(); }
// Letters that float: each stands on the water where it is, and leans with it.
function float(ink, words, x, y, size, t, { colour = DARK, edge = CREAM, sick = 0, end = 99, sit = 6 } = {}) {
  ink.font = `${size}px Bowlby`; ink.textAlign = "center"; ink.textBaseline = "alphabetic"; const out = clamp((t - end) / .22); if (out >= 1) return;
  const all = words.map((w) => w[0]).join(" "); let at = x - ink.measureText(all).width / 2;
  words.forEach(([w, s]) => { const show = () => [...w].forEach((c, i) => { const cw = ink.measureText(c).width, cx = at + cw / 2; at += cw; const k = pop((t - s + .07 - i * .014) / 1); if (t < s - .07 + i * .014) return;
      const by = y(cx) - sit, lean = Math.atan2(y(cx + size * .45) - y(cx - size * .45), size * .9) + sick * .22 * Math.sin(t * 4.2 + cx / 120);
      ink.save(); ink.translate(cx, by + (1 - k) * 190 + out * out * 420); ink.rotate(lean); ink.scale(1 + sick * .13 * Math.sin(t * 3.3 + cx / 90), 1 + sick * .22 * Math.sin(t * 5 + cx / 150)); ink.lineJoin = "round"; ink.lineWidth = size * .13; ink.strokeStyle = edge; ink.strokeText(c, 0, 0); ink.fillStyle = colour; ink.fillText(c, 0, 0); ink.restore(); });
    if (t >= s - .07) stage.says(w, show); else [...w].forEach((c) => { at += ink.measureText(c).width; }); at += ink.measureText(" ").width; });
}
function sky(ink, t, storm) {
  ink.fillStyle = storm > .5 ? "#cfc79a" : "#f3d9ae"; ink.fillRect(0, 0, W, H);
  ink.fillStyle = storm > .5 ? "#b9b98c" : "#f0c78f"; for (let i = 0; i < 5; i++) { ink.beginPath(); ink.ellipse((i * 517 + t * 26 * (1 + i % 2)) % 2500 - 280, 90 + (i * 137) % 260, 300 + i * 30, 26 + i % 3 * 12, 0, 0, 7); ink.fill(); }
  ink.fillStyle = storm > .5 ? "#e9e2b4" : RED; ink.beginPath(); ink.arc(1560, 210, 120, 0, 7); ink.fill();
}
function wheel(ink, x, y, rx, ry, turn, k = 1) {
  ink.save(); ink.translate(x, y); ink.scale(k, k * ry / rx); ink.rotate(turn); ink.lineCap = "round";
  const ring = (r, w, c) => { ink.strokeStyle = c; ink.lineWidth = w; ink.beginPath(); ink.arc(0, 0, r, 0, 7); ink.stroke(); };
  for (let i = 0; i < 8; i++) { ink.save(); ink.rotate(i / 8 * 6.2832); ink.strokeStyle = DARK; ink.lineWidth = 50; ink.beginPath(); ink.moveTo(60, 0); ink.lineTo(rx + 118, 0); ink.stroke(); ink.strokeStyle = WOOD; ink.lineWidth = 34; ink.stroke(); ink.strokeStyle = "#d78a45"; ink.lineWidth = 8; ink.beginPath(); ink.moveTo(80, -8); ink.lineTo(rx + 112, -8); ink.stroke(); ink.restore(); }
  ring(rx, 96, DARK); ring(rx, 78, WOOD); ring(rx + 20, 10, "#d78a45"); ring(rx - 26, 6, "#6f3212"); ink.fillStyle = DARK; ink.beginPath(); ink.arc(0, 0, 112, 0, 7); ink.fill(); ink.fillStyle = WOOD; ink.beginPath(); ink.arc(0, 0, 98, 0, 7); ink.fill(); ink.fillStyle = "#f0b64a"; ink.beginPath(); ink.arc(0, 0, 46, 0, 7); ink.fill(); ink.restore();
}
let skipper;
function boat(ink, x, y, lean) {
  ink.save(); ink.translate(x, y); ink.rotate(lean); ink.lineJoin = "round";
  ink.strokeStyle = DARK; ink.lineWidth = 12; ink.beginPath(); ink.moveTo(-120, -70); ink.lineTo(-120, -430); ink.stroke(); ink.fillStyle = CREAM; ink.beginPath(); ink.moveTo(-132, -420); ink.lineTo(-132, -110); ink.lineTo(-330, -110); ink.closePath(); ink.fill(); ink.stroke();
  ink.fillStyle = RED; ink.beginPath(); ink.moveTo(-120, -430); ink.lineTo(-30, -402); ink.lineTo(-120, -374); ink.fill();
  ink.drawImage(skipper, -72, -292, 890 * .27, 990 * .27);
  ink.fillStyle = RED; ink.strokeStyle = DARK; ink.lineWidth = 11; ink.beginPath(); ink.moveTo(-350, -92); ink.lineTo(330, -92); ink.quadraticCurveTo(400, -120, 460, -170); ink.quadraticCurveTo(400, 40, 240, 92); ink.lineTo(-270, 92); ink.quadraticCurveTo(-340, 20, -350, -92); ink.closePath(); ink.fill(); ink.stroke();
  ink.strokeStyle = CREAM; ink.lineWidth = 16; ink.beginPath(); ink.moveTo(-336, -46); ink.lineTo(330, -46); ink.quadraticCurveTo(390, -64, 428, -100); ink.stroke();
  wheel(ink, 184, -128, 612, 612, lean * 3, .1); ink.restore();
}
// ---- One hill of water, and the camera stays where it is: the boat goes up, and over, and down. The words are painted on the wave.
const hill = (x) => { const u = (x - 970) / 345; return 540 * Math.exp(-u * u / 2) + 10 * Math.sin(x / 150); };
const text = [["THE", 5.86, 54], ["BOW", 6.28, 54], ["WOULD", 6.64, 54], ["GO", 6.9, 54], ["UP", 7.18, 160, 566], ["AND", 7.48, 48, 742], ["OVER", 7.94, 116, 830], ["AND", 8.36, 44, 1222], ["DOWN.", 8.76, 118, 1294]];
const stops = [[5.2, -260], [6.3, 210], [7.1, 520], [7.95, 975], [8.8, 1370], [9.4, 1660], [10.2, 2060]];
function along(t) { let i = 0; while (i < stops.length - 2 && t > stops[i + 1][0]) i++; const s = (k) => { const a = stops[Math.max(0, k - 1)], b = stops[Math.min(stops.length - 1, k + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }, [t0, x0] = stops[i], [t1, x1] = stops[i + 1], h = t1 - t0, u = (t - t0) / h; return x0 * (1 + 2 * u) * (1 - u) ** 2 + h * s(i) * u * (1 - u) ** 2 + x1 * u * u * (3 - 2 * u) + h * s(i + 1) * u * u * (u - 1); }
function voyage(t) {
  const BASE = 850, bx = along(t), lean = -Math.atan((hill(bx + 120) - hill(bx - 120)) / 240);
  sky(back, t, 0); water(back, (x) => 660 + swell(x, t * .7, 0, 60), SEA[0], 6); water(back, (x) => 770 + swell(x, t * .7, 1, 70), SEA[1], 6);
  back.save(); back.translate(bx, BASE - hill(bx) + 6); back.scale(.62, .62); boat(back, 0, -30, lean); back.restore();
  water(back, (x) => BASE - hill(x) + 5 * Math.sin(x / 30 + t * 5), SEA[3], 10);
  // Every letter is set below the surface, as far from the last one as its width asks.
  const under = (m, dn, size) => { const a = -Math.atan((hill(m + size / 2) - hill(m - size / 2)) / size); return [m - Math.sin(a) * dn, BASE - hill(m) + Math.cos(a) * dn, a]; };
  let x = 20; for (const [w, s, size, from] of text) { back.font = `${size}px Bowlby`; if (from) x = from; const k = pop(t - s + .06), dn = 34 + size * .84;
    const go = (len) => { const mid = dn - size * .36; let p = under(x, mid, size); while (len > 0) { x += 2; const q = under(x, mid, size); len -= Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; } };
    const draw = (seen) => { for (const c of w) { const cw = back.measureText(c).width; go(cw / 2); const [lx, ly, a] = under(x, dn, size); go(cw / 2); if (!seen) continue; back.save(); back.translate(lx, ly); back.rotate(a); back.scale(k, k); back.textAlign = "center"; back.fillStyle = size > 100 ? "#efdcae" : "#a9d6c8"; back.fillText(c, 0, 0); back.restore(); } };
    if (t >= s - .06) stage.says(w, () => draw(1)); else draw(0); go(size * .3); }
  // Spray when the bow comes down.
  if (t > 9.0) { const u = t - 9.0; for (let i = 0; i < 40; i++) { const r = (n) => { const q = Math.sin(i * 91.7 + n * 47.3) * 4375.5; return q - Math.floor(q); }, px = 1640 + (r(1) - .3) * 700 * u, py = BASE - 30 - (300 + r(2) * 620) * u + 1100 * u * u; front.fillStyle = CREAM; front.beginPath(); front.arc(px, py, 4 + r(3) * 13, 0, 7); front.fill(); } }
}
const CUT1 = 5.36, CUT2 = 9.86;
stage.draw(async (t) => {
  await document.fonts.load("100px Bowlby"); skipper ??= await picture("assets/pictures/skipper.png");
  for (const ink of [back, mid, front]) { ink.resetTransform(); ink.globalAlpha = 1; ink.clearRect(0, 0, W, H); }
  const wide = t >= CUT1 && t < CUT2, late = t >= CUT2; let roll = 0, green = 0, size = .94, off = [0, 0];
  if (wide) voyage(t);
  else {
    const rough = late ? 1.5 : 1, tip = (late ? .10 : .055) * Math.sin(t * 2.3); roll = -tip * .55; off = [Math.sin(t * 2.3 + .6) * 16 * rough, Math.sin(t * 2.9) * 14 * rough + 20];
    back.save(); back.translate(960, 540); back.rotate(tip); back.scale(1.16, 1.16); back.translate(-960, -540); sky(back, t, late ? 1 : 0);
    water(back, (x) => 470 + swell(x, t, 0, 70 * rough), SEA[0], 6);
    const line = (x) => 560 + swell(x, t * .8, 1, 90 * rough) * .9; 
    const say = (l, r, end, o = {}) => { float(back, l, 440, line, o.a ?? 128, t, { end, ...o }); float(back, r, 1484, line, o.b ?? o.a ?? 128, t, { end, ...o }); };
    if (!late) { say([["I", .62], ["CLUTCHED", 1.2]], [["A", 1.66], ["LARGE", 1.84]], 1.96, { a: 72, b: 100 }); say([["WOODEN", 2.16]], [["WHEEL", 2.38]], 2.78, { a: 98, colour: RED }); say([["IN", 2.99], ["MY", 3.06]], [["HAND", 3.14]], 3.6, { a: 118 }); say([["AND", 3.79], ["GAZED", 3.84]], [["OUT", 4.0], ["OVER", 4.26]], 4.72, { a: 78, b: 84 }); say([["THE", 4.8]], [["BOW", 4.86]], 9, { a: 150 }); }
    else { const s = clamp((t - 10.4) / 1.6); say([["SOON", 10.12], ["MY", 10.32]], [["STOMACH", 10.58]], 11.0, { a: 82, sick: s, colour: "#2c5a2e" }); say([["LIKEWISE", 11.2]], [["WAS", 11.48], ["GOING", 11.84]], 12.0, { a: 78, b: 70, sick: s, colour: "#2c5a2e" }); }
    water(back, (x) => line(x), SEA[1], 9); water(back, (x) => 720 + swell(x, t, 2, 80 * rough), SEA[2], 8); back.restore();
    if (!late) { const up = 1 - land((t - 1.7) / .5, 3); if (t > 1.7) wheel(mid, 960 + off[0], 950 + off[1] - 14 + up * 900, 612, 316, Math.sin(t * 1.9) * .12 + up * 1.4); water(front, (x) => 1030 + swell(x, t, 3, 60), SEA[3], 9); }
    else {
      green = ease((t - 10.5) / 1.7);
      // UP: the word comes up, and he feels it.
      if (t > 12.1 && t < 14) stage.says("UP", () => { const u = land((t - 12.12) / .5, 2); back.save(); back.font = "560px Bowlby"; back.textAlign = "center"; back.fillStyle = "#6f9a3c"; back.strokeStyle = CREAM; back.lineWidth = 40; back.lineJoin = "round"; for (const [c, x] of [["U", 420], ["P", 1520]]) { back.save(); back.translate(x, 1500 - u * 780 + ease((t - 13.0) / .8) * 900 + Math.sin(t * 5 + x) * 14); back.rotate(Math.sin(t * 3 + x) * .07); back.strokeText(c, 0, 0); back.fillText(c, 0, 0); back.restore(); } back.restore(); });
      // Then the sea is simply higher than he is.
      const rise = ease((t - 12.72) / 1.5), lv = lerp(1050, 452, rise), calm = lerp(1, .34, ease((t - 13.4) / 1)), top = (x) => lv + swell(x, t * .8, 3, 70 * calm);
      if (rise > 0) { float(front, [["IT", 12.76], ["WAS", 12.86], ["A", 13.0]], 378, top, 128, t, { colour: DARK, sit: -14 }); float(front, [["BAD", 13.06], ["DAY.", 13.32]], 1510, top, 128, t, { colour: DARK, sit: -14 }); }
      water(front, top, SEA[3], 12); water(front, (x) => top(x) + 190 + swell(x + 300, t, 2, 40), SEA[4], 6);
      if (t > 13.5) for (let i = 0; i < 16; i++) { const u = (t * .55 + i * .37) % 1, bx = 960 + Math.sin(i * 5.1) * 120 + Math.sin(t * 3 + i) * 12; front.strokeStyle = "#8fc4b5"; front.lineWidth = 5; front.globalAlpha = .9 * (1 - u) * clamp((t - 13.5) * 2); front.beginPath(); front.arc(bx, 1060 - u * 500, 6 + (i % 4) * 7, 0, 7); front.stroke(); } front.globalAlpha = 1;
    }
  }
  paint({ plate: stage.image("plate"), subject: stage.image("subject"), back: back.canvas, mid: mid.canvas, front: front.canvas, seed: Math.floor(t * 8) % 5, size, roll, green, here: wide ? 0 : 1, fists: !late && t > 1.7 ? 1 : 0, off });
});
