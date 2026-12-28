// The crew: people in helmets, seen from above. What one mostly sees of them is the shadow, so that one walks properly.
const VESTS = ["#ffd21f", "#2de0c0", "#ff5fa8", "#ffd21f", "#38b6ff", "#ff5fa8", "#2de0c0", "#ffd21f"];
/** x, y: the feet. face: the direction in radians. step: a phase, null while standing. up: arms up, 0 to 1. base: on what height. */
function person(x, y, { face = 0, step = null, up = 0, base = 0, i = 0, size = 2.3, hop = 0 } = {}) {
  const s = size, l = Math.hypot(sun.x, sun.y), way = Math.atan2(sun.y, sun.x), stride = step === null ? .18 : Math.sin(step), lift = base + hop;
  return { x, y, w: 60, tall: 60 * s,
    shadow: (c) => { // a flat figure that lies down along the light
      c.translate(lift * sun.x, lift * sun.y); c.rotate(way); c.scale(l * s, s); c.lineCap = "round"; const line = (w, ...p) => { c.lineWidth = w; c.beginPath(); p.forEach((q, n) => n ? c.lineTo(...q) : c.moveTo(...q)); c.stroke(); };
      line(8, [0, 9 * stride], [24, 0], [0, -9 * stride]); line(15, [26, 0], [40, 0]); for (const e of [-1, 1]) line(5, [42, e * 6], [mix(32, 52, up), e * 13 + 4 * stride * (1 - up)], [mix(24, 64, up), e * mix(12, 10, up) + 8 * stride * (1 - up)]); c.beginPath(); c.ellipse(53, 0, 7, 8, 0, 0, 7); c.fill(); c.fillRect(54, -10, 3, 20); },
    draw: (c) => { const put = (h) => { plane(lift + h * s, c); c.translate(x, y); c.rotate(face); c.scale(s, s); }; c.lineCap = "round";
      put(3); c.fillStyle = "#241a52"; for (const e of [-1, 1]) { c.beginPath(); c.ellipse(7 * stride * e + 2, 5 * e, 7, 4, 0, 0, 7); c.fill(); } put(26); c.fillStyle = "#3a2b80"; c.beginPath(); c.ellipse(0, 0, 9, 14, 0, 0, 7); c.fill(); put(38); c.strokeStyle = VESTS[i % 8]; c.lineWidth = 7; for (const e of [-1, 1]) { c.beginPath(); c.moveTo(0, 13 * e); c.lineTo(mix(-9 * stride * e, 17, up), mix(17, 9, up) * e); c.stroke(); } put(42); c.fillStyle = VESTS[i % 8]; c.beginPath(); c.ellipse(0, 0, 10, 16, 0, 0, 7); c.fill();
      put(54); c.fillStyle = "#e8e2ff"; c.beginPath(); c.ellipse(3, 0, 14, 12, 0, 0, 7); c.fill(); put(60); c.fillStyle = "#ffffff"; c.beginPath(); c.arc(0, 0, 10.5, 0, 7); c.fill(); c.fillStyle = "#c9bfff"; c.fillRect(-9, -1.6, 18, 3.2); } };
}
/** Somebody who goes from place to place: keys are [beat, x, y]. Runs between them and stands where two are the same. */
function goes(b, keys, i, more = {}) {
  if (b < keys[0][0] || b > keys.at(-1)[0]) return null; let n = 0; while (n < keys.length - 2 && b > keys[n + 1][0]) n++; const [a, x, y] = keys[n], [z, u, v] = keys[n + 1], k = clamp((b - a) / Math.max(.001, z - a)), far = Math.hypot(u - x, v - y), moves = far > 4, face = moves ? Math.atan2(v - y, u - x) : more.face ?? -1.57;
  return person(mix(x, u, k), mix(y, v, k), { i, ...more, face, step: moves ? (b * 2 + i * .37) * Math.PI : null });
}
