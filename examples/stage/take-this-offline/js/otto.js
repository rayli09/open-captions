// Otto (and Greg): a photographed ball. Eyes, mouth, tie and glasses are drawn on the sphere itself, so they turn, foreshorten and disappear with it.
const film = document.getElementById("film"), W = 1920, H = 1080, S = innerWidth / W; film.width = innerWidth; film.height = innerHeight;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, out = (x) => 1 - (1 - clamp(x)) ** 4, into = (x) => clamp(x) ** 2.6, soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, back = (x) => { x = clamp(x) - 1; return 1 + 2.7 * x ** 3 + 1.7 * x ** 2; };
const INK = "#161824", BLUE = "#2b62f3", SUN = "#ffc22e", PAPER = "#f5f5f8", TIE = "#2446c8";
const pics = {}, loaded = (async () => { const places = await (await fetch("assets/props/places.json")).json(); await Promise.all(Object.entries(places).map(async ([k, [x, y, m]]) => { const i = new Image(); i.src = `assets/props/${k}.webp`; await i.decode(); pics[k] = { i, x, y, m }; })); })();
/** One photograph; (x, y) in metres is the point of the floor it stands on. */
function photo(g, name, x, y, size = 1, turn = 0) { const p = pics[name], s = size / p.m; g.save(); g.translate(x, y); g.rotate(turn); g.scale(s, s); g.drawImage(p.i, -p.x, -p.y); g.restore(); }
function shadow(g, x, y, r, dark = .34) { g.save(); g.translate(x + r * .16, y); g.scale(r, r * .2); const c = g.createRadialGradient(0, 0, 0, 0, 0, 1.25); c.addColorStop(0, `rgba(30,34,52,${dark})`); c.addColorStop(.5, `rgba(30,34,52,${dark * .5})`); c.addColorStop(1, "rgba(30,34,52,0)"); g.fillStyle = c; g.beginPath(); g.arc(0, 0, 1.25, 0, 7); g.fill(); g.restore(); }

const REST = { h: 0, sx: 1, sy: 1, yaw: 0, pitch: 0, roll: 0, look: [0, 0], lid: 0, low: 0, mouth: .5, open: 0, size: 1, legs: 0, step: 0, flag: 0, swing: 0, eye: 1, dizzy: 0, dark: 0, greg: false };
/** x, y: where Otto touches the floor. `pose` changes any of REST: h height above the floor, sx and sy squash, yaw/pitch/roll turn the ball, look moves the pupils, lid and low close the eyes, mouth -1..1, open 0..1. */
let carry = [0, 0];
function otto(g, x, y, pose = {}) {
  x += carry[0]; y += carry[1];
  const p = { ...REST, ...pose }, cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), cp = Math.cos(p.pitch), sp = Math.sin(p.pitch), cr = Math.cos(p.roll), sr = Math.sin(p.roll);
  const at = (lon, lat) => { let a = Math.sin(lon) * Math.cos(lat), b = Math.sin(lat), c = Math.cos(lon) * Math.cos(lat); [b, c] = [b * cp + c * sp, c * cp - b * sp]; [a, c] = [a * cy + c * sy, c * cy - a * sy]; [a, b] = [a * cr + b * sr, b * cr - a * sr]; if (c < 0) { const l = Math.hypot(a, b) || 1; a /= l; b /= l; } return [a * .985, -b * .985, c]; };
  const shape = (list, close = true) => { const q = list.map(([a, b]) => at(a, b)); if (!q.some((v) => v[2] > .04)) return false; g.beginPath(); q.forEach((v, i) => i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1])); if (close) g.closePath(); return true; };
  if (!p.dark && p.h < 6) shadow(g, x, y, p.size * p.sx * (1.02 - .06 * p.h), .42 / (1 + p.h * .9));
  g.save(); g.translate(x, y - p.h); g.scale(p.size, p.size);
  if (p.legs) for (const d of [0, 1]) { const a = p.step + d * Math.PI, fx = Math.cos(a) * .62, fy = -.12 - Math.max(0, Math.sin(a)) * .55; g.strokeStyle = INK; g.lineWidth = .13; g.lineCap = "round"; g.beginPath(); g.moveTo((d - .5) * .3, -.75); g.quadraticCurveTo(fx * .5 + .28, fy - .45, fx, fy); g.stroke(); g.save(); g.translate(fx, fy); g.rotate(-Math.max(0, Math.sin(a)) * .8); g.fillStyle = "#7a3f22"; g.beginPath(); g.ellipse(.14, .02, .3, .13, 0, 0, 7); g.fill(); g.restore(); }
  if (p.legs) g.translate(0, -.62 * p.legs);
  g.scale(p.sx, p.sy); if (!p.dark) photo(g, p.greg ? "greg" : "ball", 0, 0); g.translate(0, -1);
  if (!p.dark && !p.greg) { // the tie
    if (p.flag) { const k = p.flag; g.fillStyle = TIE; g.beginPath(); const N = 18, L = 2.5 * k, f = (i, s) => { const u = i / N; return [.12 + u * L, .5 + Math.sin(u * 7 - p.step) * .16 * u - u * .5 * k + s * (.1 + .13 * u) * (i === N ? 0 : 1)]; }; for (let i = 0; i <= N; i++) g.lineTo(...f(i, -1)); for (let i = N; i >= 0; i--) g.lineTo(...f(i, 1)); g.fill(); }
    else { const w = p.swing; g.fillStyle = TIE; if (shape([[-.09, -.5], [.09, -.5], [.17 + w * .6, -.88], [w, -1.1], [-.17 + w * .6, -.88]])) g.fill(); }
    g.fillStyle = "#1b369f"; if (shape([[-.15, -.36], [.15, -.36], [.09, -.53], [-.09, -.53]])) g.fill();
  }
  for (const d of [-1, 1]) { // eyes
    const e = [], q = [], R = .235 * p.eye, X = d * .275, Y = .24, top = mix(R, -R, p.lid), low = mix(-R, R, p.low); for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; e.push([X + Math.cos(a) * R, Y + clamp(Math.sin(a) * R * 1.12, Math.min(low, top), top)]); }
    if (!shape(e)) continue; g.fillStyle = "#fff"; g.fill(); g.save(); g.clip(); const spin = p.dizzy ? p.step + d : 0, lx = X + (p.dizzy ? Math.cos(spin) * .09 : p.look[0] * .1), ly = Y + (p.dizzy ? Math.sin(spin) * .09 : p.look[1] * .1); for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; q.push([lx + Math.cos(a) * .125, ly + Math.sin(a) * .135]); }
    if (shape(q)) { g.fillStyle = INK; g.fill(); const s = at(lx - .045, ly + .055); g.fillStyle = "#fff"; g.beginPath(); g.arc(s[0], s[1], .035, 0, 7); g.fill(); } g.restore();
    if (p.greg) { const r = []; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; r.push([X + Math.cos(a) * .27, Y + Math.sin(a) * .29]); } if (shape(r)) { g.strokeStyle = INK; g.lineWidth = .06; g.stroke(); } }
  }
  if (!p.dark) { g.strokeStyle = INK; g.fillStyle = "#5b1420"; g.lineCap = g.lineJoin = "round"; g.lineWidth = .055; const m = [], wide = .19, Y = -.12; for (let i = 0; i <= 10; i++) { const u = i / 5 - 1; m.push([u * wide, Y + p.mouth * .09 * (u * u - .5)]); } if (p.open > .03) { const o = []; for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; o.push([Math.cos(a) * mix(.1, .15, p.open), Y - .03 + Math.sin(a) * .17 * p.open]); } if (shape(o)) g.fill(); } else if (shape(m, false)) g.stroke(); }
  g.restore();
}
