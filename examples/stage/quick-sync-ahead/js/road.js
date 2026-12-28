// ---------------------------------------------------------------- the road: it bends and climbs, and the camera drives along it. Metres.

const F = 930;
const bend = (s) => 26 * Math.sin(s / 95) + 9 * Math.sin(s / 41 + 1), climb = (s) => 3.4 * Math.sin(s / 70) + 1.1 * Math.sin(s / 27 + 2);
const slopeOf = (f, s) => (f(s + .5) - f(s - .5));
// eye: s along the road, x beside its middle, up above it, hor where the horizon is, k how near
function look(eye) { const bx = bend(eye.s), bs = slopeOf(bend, eye.s), cy = climb(eye.s), cs = slopeOf(climb, eye.s), k = F * (eye.k || 1), flat = eye.flat || 0; return (z, x = 0, y = 0) => { const X = (bend(eye.s + z) - bx - bs * z) * (1 - flat) + x - eye.x, Y = (climb(eye.s + z) - cy - cs * z) * (1 - flat) + y - eye.up; return [CX + (eye.cx || 0) + X * k / z, eye.hor + CY - 540 - Y * k / z, k / z]; }; }

// ---------------------------------------------------------------- the countries it goes through

const LANDS = {
  grey: { sky: ["#b9c0cb", "#e6e4e1"], far: "#a3abb7", mid: "#8b958f", land: "#8f9a8c", dark: "#87927f", road: "#595d69", edge: "#d9d9d4", tree: "#66705f", trunk: "#5a5650", kind: "bare", cloud: "#cfd3da" },
  wheat: { sky: ["#46b3e0", "#ffe9b8"], far: "#7fb0c2", mid: "#d99a3a", land: "#f0b941", dark: "#e4a92f", road: "#5f5b70", edge: "#fff6df", tree: "#2f7a4d", trunk: "#5b3a24", kind: "poplar", cloud: "#ffffff", sun: [1430, 250, 92, "#fff3b0"] },
  wood: { sky: ["#9fe0c6", "#f4f7c9"], far: "#5fae8e", mid: "#2f8a63", land: "#4da866", dark: "#439c5c", road: "#4e5a68", edge: "#fdfbe9", tree: "#176247", trunk: "#4a2f22", kind: "pine", cloud: "#f8fff2", sun: [470, 220, 80, "#fffbd0"] },
  lake: { sky: ["#3f8fe0", "#c9ecff"], far: "#8b9fd0", mid: "#6b86c4", land: "#22b3c4", dark: "#1ca6bb", road: "#e9d9c0", edge: "#ffffff", tree: "#ffffff", trunk: "#d9483b", kind: "boat", cloud: "#ffffff", sun: [1500, 210, 84, "#fff7c4"] },
  town: { sky: ["#ff9d7a", "#ffe3b0"], far: "#e07f73", mid: "#c96470", land: "#f0c48b", dark: "#e8b87d", road: "#6b5570", edge: "#fff4df", tree: "#fff1d6", trunk: "#c9564b", kind: "house", cloud: "#ffd7bd", sun: [560, 300, 110, "#fff0b8"] },
  shore: { sky: ["#ff8c69", "#ffe6a6"], far: "#f0a27c", mid: "#3e9fae", land: "#f6cf8e", dark: "#efc581", road: "#5e5670", edge: "#fff6e0", tree: "#1f7a68", trunk: "#8a5a3c", kind: "palm", cloud: "#ffc7a6", sun: [960, 455, 150, "#fff2ad"] },
};
const PLANTS = {
  bare(c, l, n) { stroke([[0, 0], [0, -420]], l.trunk, 20); for (let i = 0; i < 7; i++) { const y = -150 - i * 40, d = i % 2 ? 1 : -1, q = 150 - i * 14; stroke([[0, y], [d * q * .6, y - 70], [d * q, y - 130]], l.trunk, 10 - i * .7); stroke([[d * q * .6, y - 70], [d * q * .5, y - 130]], l.trunk, 6); } },
  poplar(c, l, n) { block(-14, -80, 28, 80, l.trunk); oval(0, -380, 86, 320, c); oval(26, -400, 44, 260, "rgba(255,255,255,.12)"); },
  pine(c, l, n) { block(-16, -80, 32, 80, l.trunk); for (let i = 0; i < 4; i++) path([[0, -760 + i * 130], [90 + i * 42, -430 + i * 120], [-90 - i * 42, -430 + i * 120]], i % 2 ? c : blend(c, "#ffffff", .07)); },
  boat(c, l, n) { path([[-150, -50], [150, -50], [110, 10], [-110, 10]], l.trunk); block(-6, -420, 12, 380, "#5b4a3c"); path([[12, -410], [140, -90], [12, -90]], c); path([[-12, -370], [-100, -90], [-12, -90]], blend(c, "#ffc814", .5 * (n % 2))); },
  house(c, l, n) { const w = 170, h = 300 + 120 * rand(n); block(-w, -h, w * 2, h, c); path([[-w - 26, -h], [w + 26, -h], [w - 40, -h - 130], [-w + 40, -h - 130]], l.trunk); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) block(-128 + i * 98, -h + 50 + j * 120, 58, 74, n % 3 === i ? "#ffd05a" : "#5b7fa8", 4); },
  palm(c, l, n) { stroke([[0, 0], [16, -200], [54, -470]], l.trunk, 28); for (let i = 0; i < 7; i++) { const a = -2.9 + i * .47; g.beginPath(); g.moveTo(54, -470); g.quadraticCurveTo(54 + Math.cos(a) * 150, -500 + Math.sin(a) * 170, 54 + Math.cos(a) * 270, -430 + Math.sin(a) * 90); g.lineCap = "round"; line(c, 34); } },
};

const rows = []; for (let z = 420; z > 1.7; z *= .955) rows.push(z); rows.push(1.6);
const WORDS = {}; function painted(text) { return WORDS[text] ??= (() => { const c = document.createElement("canvas"), x = c.getContext("2d"); c.width = 900; c.height = 700; x.font = "800 620px Overpass"; x.fillStyle = "#f4f2ea"; x.textAlign = "center"; const w = x.measureText(text).width; x.scale(Math.min(1, 880 / w), 1); x.fillText(text, 450 / Math.min(1, 880 / w), 590); return c; })(); }

// everything but the car. things: [s, x, draw(b), size]; letters: [s, text, length]
function land(l, eye, b, things = [], letters = []) {
  const at = look(eye); eye = { ...eye, hor: eye.hor + CY - 540 }; const sky = Math.max(eye.hor, 60); g.fillStyle = slope(0, 0, 0, sky, ...l.sky); g.fillRect(0, 0, W, H);
  if (l.sun) { const [x, y, r, c] = l.sun; g.globalAlpha = .25; dot(x, y + eye.hor - 470, r * 1.7, c); g.globalAlpha = .3; dot(x, y + eye.hor - 470, r * 1.32, c); g.globalAlpha = 1; dot(x, y + eye.hor - 470, r, c); }
  const drift = -bend(eye.s) * 0 - slopeOf(bend, eye.s) * 900; for (let i = 0; i < 6; i++) { const x = ((i * 430 + drift * .4 + b * 5 + 4000) % 2500) - 280, y = eye.hor - 390 + 210 * rand(i + 3), k = .7 + rand(i) * .8; moved(x, y, k, () => { block(-150, -26, 300, 52, l.cloud, 26); dot(-50, -30, 52, l.cloud); dot(34, -44, 66, l.cloud); }); }
  for (const [c, h, q, m] of [[l.far, 120, .8, 230], [l.mid, 62, 1.1, 150]]) { g.beginPath(); g.moveTo(-10, H); for (let x = -10; x <= W + 20; x += 24) { const u = (x - drift * q) / m; g.lineTo(x, eye.hor + 18 - h * (.5 + .32 * Math.sin(u) + .18 * Math.sin(u * 2.3 + 1))); } g.lineTo(W + 20, H); g.lineTo(-10, H); g.closePath(); fill(c); }
  // the ground and the road, from far to near
  g.fillStyle = blend(l.land, l.mid, .7); { const y = Math.min(...rows.map((z) => at(z)[1])); g.fillRect(0, y - 1, W, H - y + 1); }
  const HALF = 4.3, strip = (z0, z1, x0, x1, c) => { const a = at(z0, x0), d = at(z0, x1), e = at(z1, x1), f = at(z1, x0); g.fillStyle = c; g.beginPath(); g.moveTo(a[0], a[1] - 1.6); g.lineTo(d[0], d[1] - 1.6); g.lineTo(e[0], e[1] + .8); g.lineTo(f[0], f[1] + .8); g.fill(); };
  let todo = things.map((t) => ({ z: t[0] - eye.s, t })).filter((q) => q.z > 1.8 && q.z < 330).sort((p, q) => q.z - p.z);
  for (let n = Math.floor(eye.s / 13); n < eye.s / 13 + 24; n++) for (const side of [-1, 1]) { const s = n * 13 + 6 * rand(n * 2 + side), z = s - eye.s; if (z > 1.8 && z < 300 && rand(n * 7 + side) > .25) todo.push({ z, t: [s, side * (11 + 16 * rand(n * 3 + side)), () => PLANTS[l.kind](l.tree, l, n), .8 + .5 * rand(n + side * 5)] }); }
  todo.sort((p, q) => q.z - p.z); let i = 0;
  const put = (z, all) => { while (i < todo.length && todo[i].z >= z && (all || todo[i].z > 70)) { const { z: q, t } = todo[i++], [x, y, k] = at(q, t[1]); if (x < -900 || x > W + 900 || t[3] === 0) continue; g.globalAlpha = q > 220 ? clamp((330 - q) / 110) : 1; oval(x, y, k * 1.5, k * .16, "rgba(20,24,34,.22)"); moved(x, y, k / 100 * (t[3] || 1), () => t[2](b)); g.globalAlpha = 1; } };
  for (let r = 0; r + 1 < rows.length; r++) {
    const z0 = rows[r], z1 = rows[r + 1], y = at(z0)[1], y1 = at(z1)[1]; if (y1 > y - 1 && y < H + 40) {
      const far = clamp((z0 - 70) / 260); g.fillStyle = blend(l.land, l.mid, far * .7); g.fillRect(0, y, W, y1 - y + 1.2);
      strip(z0, z1, -HALF - .5, HALF + .5, blend(l.edge, l.land, far)); strip(z0, z1, -HALF, HALF, blend(l.road, l.land, far * .6));
      strip(z0, z1, -HALF + .35, -HALF + .52, l.edge); strip(z0, z1, HALF - .52, HALF - .35, l.edge);
    }
    put(z1);
  }
  // what is near, once more and in one piece, so that its edges are straight
  const ribbon = (x0, x1, c) => { const n = rows.filter((z) => z < 70), a = n.map((z) => at(z, x0)), d = n.map((z) => at(z, x1)).reverse(); path([...a, ...d], c); };
  g.save(); g.globalAlpha = 1; { const y = at(rows.find((z) => z < 70))[1], hill = rows.filter((z) => z < 70).some((z, i, a) => i && at(z)[1] < at(a[i - 1])[1] - 1); if (!hill) { g.fillStyle = l.land; g.fillRect(0, y - 1, W, H - y + 1); ribbon(-HALF - .5, HALF + .5, l.edge); ribbon(-HALF, HALF, l.road); ribbon(-HALF + .35, -HALF + .52, l.edge); ribbon(HALF - .52, HALF - .35, l.edge); } } g.restore();
  for (let n = Math.floor(eye.s / 9); n < eye.s / 9 + 22; n++) { const a = n * 9 - eye.s, e = a + 3.4; if (e < 1.8 || letters.some(([s, , len]) => n * 9 > s - 5 && n * 9 < s + len + 2)) continue; strip(Math.min(e, 300), Math.max(a, 1.7), -.1, .1, l.edge); }
  for (const [s, text, len] of letters) { const c = painted(text), N = 90; for (let q = 0; q < N; q++) { const z0 = s + len * (1 - q / N) - eye.s, z1 = s + len * (1 - (q + 1) / N) - eye.s; if (z1 < 1.7 || z0 > 260) continue; const [x0, y0] = at(z0, -3.1), [x1, y1, k] = at(z1, -3.1); g.globalAlpha = .93; g.drawImage(c, 0, 90 + q * 510 / N, 900, 510 / N, (x0 + x1) / 2, y0, 6.2 * k, y1 - y0 + .7); g.globalAlpha = 1; } }
  put(0, true);   // what stands near stands in front of the road
  return at;
}

// ---------------------------------------------------------------- the car, from behind: 100 units are a metre, the ground is at 0, 0

function car(b, { lean = 0, brake = 0, hop = 0, bags = 1 } = {}) {
  oval(0, 4, 128, 15, "rgba(12,14,24,.4)"); block(-104, -44, 34, 48, "#1c1e26", 9); block(70, -44, 34, 48, "#1c1e26", 9);
  within(() => {
    g.translate(0, -hop); g.rotate(lean);
    if (bags) { stroke([[-62, -172], [62, -172]], "#40444f", 6); block(-58, -216, 70, 44, "#f0a63a", 7); block(-30, -224, 16, 9, "#8a5a1c", 3); block(16, -204, 44, 32, "#2f8f88", 6); }
    g.beginPath(); g.moveTo(-88, -92); g.bezierCurveTo(-84, -150, -62, -170, -44, -170); g.lineTo(44, -170); g.bezierCurveTo(62, -170, 84, -150, 88, -92); g.closePath(); fill("#c92a1d"); g.beginPath(); g.moveTo(-68, -98); g.bezierCurveTo(-64, -140, -52, -156, -40, -156); g.lineTo(40, -156); g.bezierCurveTo(52, -156, 64, -140, 68, -98); g.closePath(); fill("#27405c"); path([[-30, -156], [-4, -156], [-36, -98], [-62, -98]], "rgba(255,255,255,.2)"); dot(-22, -116, 17, "#14202e"); block(-36, -108, 28, 12, "#14202e", 4);
    box(-112, -102, 224, 72, 30); fill(slope(0, -102, 0, -30, "#f0503c", "#c9291c")); block(-112, -52, 224, 24, "#eceff1", 11); block(-34, -84, 68, 26, WHITE, 4); say("TUE", 0, -64, 23, { w: 800, align: "center", tight: .06 });
    for (const x of [-84, 84]) { if (brake) { g.globalAlpha = .4 * brake; dot(x, -76, 40, "#ff5030"); g.globalAlpha = 1; } dot(x, -76, 15, "#7d130c"); dot(x, -76, 11, brake > .3 ? "#ffdfc8" : "#e8442e"); }
  });
}
