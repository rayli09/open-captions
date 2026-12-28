// A paper calendar whose pages really turn. A page is a strip bent in space: `bend` gives its angle at every height, from hanging down in front (0) to hanging down behind (a whole turn).
const PW = 820, PH = 700, FINE = 1.5, FAR = 2300, SLICES = 44, MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const kept = new Map();
function pageOf(day, ink) {
  const key = day + ink; if (kept.has(key)) return kept.get(key);
  const c = new OffscreenCanvas(PW * FINE, PH * FINE), q = c.getContext("2d"), d = new Date(TODAY + day * 864e5); q.scale(FINE, FINE); q.fillStyle = "#fffdf5"; q.fillRect(0, 0, PW, PH); q.fillStyle = ink; q.fillRect(0, 0, PW, 128);
  q.textBaseline = "alphabetic"; q.fillStyle = "#fff"; q.textAlign = "left"; q.font = "800 expanded 62px Arc"; q.fillText(MONTHS[d.getUTCMonth()], 44, 92); q.textAlign = "right"; q.font = "600 62px Arc"; q.fillText(String(d.getUTCFullYear()), PW - 44, 92);
  q.fillStyle = "#191a2b"; q.textAlign = "center"; q.font = "900 expanded 430px Arc"; q.letterSpacing = "-2px"; q.fillText(String(d.getUTCDate()), PW / 2 - 1, 510); q.letterSpacing = "0px"; q.font = "700 46px Arc"; q.textAlign = "left"; q.fillText(WEEK[d.getUTCDay()], 44, PH - 48); q.textAlign = "right"; q.fillStyle = "rgba(25,26,43,.55)"; q.font = "500 46px Arc"; q.fillText(DAYS(day), PW - 44, PH - 48);
  if (kept.size > 90) kept.delete(kept.keys().next().value); kept.set(key, c); return c;
}
let board = null;
function backBoard() { // what is left when there are no pages
  if (board) return board; const c = new OffscreenCanvas(PW * FINE, PH * FINE), q = c.getContext("2d"); q.scale(FINE, FINE); q.fillStyle = "#c99b62"; q.fillRect(0, 0, PW, PH); let s = 7; const any = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 1500; i++) { q.fillStyle = any() > .5 ? "rgba(255,235,200,.16)" : "rgba(90,50,15,.14)"; q.fillRect(any() * PW, any() * PH, 4 + 26 * any(), 1.5); } q.fillStyle = "#3b2a1a"; q.textAlign = "center"; q.save(); q.translate(PW / 2, 360); q.rotate(-.05); q.font = "128px Pencil"; NO_PAGE.forEach((w, i) => q.fillText(w, 0, i * 122 - 20)); q.restore(); return (board = c);
}
const bend = (p, u) => { const x = clamp(p * 1.75 - .75 * (1 - u)); return Math.PI * 2 * x * x * (3 - 2 * x); };
// One page at p, 0 lying in front, 1 gone behind. `behind` draws only what is behind the calendar, or only what is in front.
function sheet(g, image, p, x, y, behind) {
  const cx = x + PW / 2, cy = y + PH * .42, parts = []; let py = 0, pz = 0; const see = (yy, z) => { const k = FAR / (FAR - z); return [cx - PW / 2 * k, cy + (y + yy - cy) * k, PW * k]; };
  for (let i = 0; i < SLICES; i++) { const u = (i + .5) / SLICES, a = bend(p, u), ny = py + PH / SLICES * Math.cos(a), nz = pz + PH / SLICES * Math.sin(a); parts.push([i, a, see(py, pz), see(ny, nz), (pz + nz) / 2]); py = ny; pz = nz; }
  parts.filter((s) => (s[4] < -1) === behind).sort((s, r) => s[4] - r[4]).forEach(([i, a, s, e]) => {
    const front = e[1] > s[1], top = Math.min(s[1], e[1]) - .7, high = Math.abs(e[1] - s[1]) + 1.4, left = (s[0] + e[0]) / 2, wide = (s[2] + e[2]) / 2;
    if (front && image) { g.drawImage(image, 0, i * PH * FINE / SLICES, PW * FINE, PH * FINE / SLICES, left, top, wide, high); const dark = .42 * (1 - Math.cos(a)); if (dark > .004) { g.fillStyle = `rgba(60,45,30,${dark})`; g.fillRect(left, top, wide, high); } }
    else { const l = 232 - 46 * Math.abs(Math.sin(a)) + 16 * -Math.cos(a); g.fillStyle = `rgb(${l},${l - 5},${l - 18})`; g.fillRect(left, top, wide, high); }
  });
}
function rings(g, x, y) { for (let i = 0; i < 12; i++) { const X = x + 50 + i * (PW - 100) / 11; g.fillStyle = "rgba(30,20,10,.75)"; g.beginPath(); g.arc(X, y + 24, 9, 0, TAU); g.fill(); g.strokeStyle = "#7d8494"; g.lineWidth = 11; g.lineCap = "round"; g.beginPath(); g.moveTo(X, y + 22); g.lineTo(X, y - 16); g.stroke(); g.strokeStyle = "#e9edf5"; g.lineWidth = 4; g.beginPath(); g.moveTo(X - 2, y + 20); g.lineTo(X - 2, y - 14); g.stroke(); } }
