// Letters as buildings, seen from above in low sunlight. Everything is flat drawing: a letter is its shape many times, a little larger the higher.
const film = document.getElementById("film"), ALL = innerWidth / 1920; film.width = innerWidth; film.height = innerHeight; const g = film.getContext("2d");
const clamp = (x, a = 0, z = 1) => Math.max(a, Math.min(z, x)), mix = (a, z, k) => a + (z - a) * k, swing = (k) => { k = clamp(k); return k * k * k * (k * (k * 6 - 15) + 10); }, out = (k) => 1 - (1 - clamp(k)) ** 3, back = (k) => { k = clamp(k) - 1; return 1 + 2.7 * k ** 3 + 1.7 * k * k; }, chance = (i, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), blend = (a, z, k) => { const p = rgb(a), q = rgb(z); return "#" + p.map((v, i) => Math.round(clamp(mix(v, q[i], k), 0, 255)).toString(16).padStart(2, "0")).join(""); }, along = (keys, k) => { const i = Math.min(keys.length - 2, Math.floor(k * (keys.length - 1))); return blend(keys[i], keys[i + 1], k * (keys.length - 1) - i); };
const SIZE = 300, TALL = 130, ROW = 640, FAR = 2000, LEAN = .42; // a letter, its height, the distance of two lines, how high the camera hangs, how much it looks from below
let cam = { x: 0, y: 0, z: 1, r: 0 }, sun = { x: 1, y: .3 }; // sun: how far a shadow reaches for each step of height
/** Everything drawn after this lies in the plane at the height h, in the places of the page. */
function plane(h = 0, ctx = g, dx = 0, dy = 0) { const k = ALL / (1 - h * cam.z / FAR), a = cam.z * k * Math.cos(cam.r), c = cam.z * k * Math.sin(cam.r); ctx.setTransform(a, c, -c, a, 960 * ALL - a * (cam.x - dx) + c * (cam.y - dy), 540 * ALL - c * (cam.x - dx) - a * (cam.y - dy) - LEAN * h * cam.z * ALL); }
/** Where on the screen (1920 x 1080) a place is. */
function onScreen(x, y, h = 0) { const k = cam.z / (1 - h * cam.z / FAR), u = (x - cam.x) * k, v = (y - cam.y) * k; return [960 + u * Math.cos(cam.r) - v * Math.sin(cam.r), 540 + u * Math.sin(cam.r) + v * Math.cos(cam.r) - LEAN * h * cam.z]; }
const dark = document.createElement("canvas"); dark.width = Math.ceil(film.width / 2); dark.height = Math.ceil(film.height / 2); const d = dark.getContext("2d");
/** The places of the letters of a line, from its left end. */
const places = (() => { const kept = {}; return (text, size = SIZE) => kept[text + size] ??= (() => { g.font = `${size}px Big`; return [...text].map((c, i) => ({ c, x: g.measureText(text.slice(0, i)).width, w: g.measureText(c).width })).concat({ x: g.measureText(text).width, w: 0 }); })(); })();
/** Draws solids: { x, y, tall, base, top, draw(ctx), tilt, size }. First all shadows, then all walls from the ground up, then the roofs. */
function build(solids, shade, walls) {
  const near = solids.filter((s) => { if (s.tall < .5) return false; const [u, v] = onScreen(s.x + (s.w ?? 200) / 2, s.y - 100); return Math.abs(u - 960) < 1500 && Math.abs(v - 540) < 1200; });
  d.setTransform(1, 0, 0, 1, 0, 0); d.clearRect(0, 0, dark.width, dark.height); d.fillStyle = d.strokeStyle = "#000";
  const at = (ctx, s) => { ctx.translate(s.x, s.y); if (s.tilt) ctx.rotate(s.tilt); }, flat = (dx, dy) => { const a = cam.z * ALL / 2 * Math.cos(cam.r), c = cam.z * ALL / 2 * Math.sin(cam.r); d.setTransform(a, c, -c, a, 480 * ALL - a * (cam.x - dx) + c * (cam.y - dy), 270 * ALL - c * (cam.x - dx) - a * (cam.y - dy)); };
  for (const s of near) { if (s.shadow) { flat(0, 0); at(d, s); s.shadow(d); continue; } const n = Math.max(2, Math.ceil(s.tall * Math.hypot(sun.x, sun.y) * cam.z / 2.5)); for (let i = 0; i <= n; i++) { const h = (s.base ?? 0) + s.tall * i / n; flat(h * sun.x, h * sun.y); at(d, s); s.draw(d); } }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "multiply"; g.globalAlpha = 1; tint.globalCompositeOperation = "source-over"; tint.setTransform(1, 0, 0, 1, 0, 0); tint.clearRect(0, 0, dark.width, dark.height); tint.drawImage(dark, 0, 0); tint.globalCompositeOperation = "source-in"; tint.fillStyle = shade; tint.fillRect(0, 0, dark.width, dark.height); g.drawImage(tint.canvas, 0, 0, film.width, film.height); g.globalCompositeOperation = "source-over";
  const steps = Math.max(8, Math.ceil(70 * cam.z)); for (let i = 0; i <= steps; i++) { const k = i / steps; for (const s of near) { if (s.shadow && !s.walls) continue; plane((s.base ?? 0) + s.tall * k); at(g, s); g.fillStyle = g.strokeStyle = i === steps ? s.top ?? "#fff" : along(s.walls ?? walls, k); s.draw(g); } }
  for (const s of near) if (s.shadow && !s.walls) s.draw(g);
}
const tint = (() => { const c = document.createElement("canvas"); c.width = dark.width; c.height = dark.height; return c.getContext("2d"); })();
/** A letter as a solid. */
const letter = (c, x, y, more = {}) => { const size = more.size ?? SIZE; return { x, y, w: size * .7, tall: TALL, draw: (ctx) => { ctx.font = `${size}px Big`; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.fillText(c, 0, 0); }, ...more }; };
