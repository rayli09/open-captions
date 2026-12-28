// ---------------------------------------------------------------- behind everything: a field from blue to nearly white, as bright as film.json.gz says for each picture
async function field(canvas) {
  const W = canvas.width, H = canvas.height, g = canvas.getContext("2d"), film = await new Response((await fetch("assets/film.json.gz")).body.pipeThrough(new DecompressionStream("gzip"))).json();
  const light = (h) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }), code = (c) => Math.round(255 * (c <= .0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - .055));
  const stops = FIELD.map(([at, color]) => [at, light(color)]), turn = .75, a = Math.cos(turn), b = -Math.sin(turn), start = .36;
  const neutral = (c) => { const x = Math.min(...c), k = x < .08 ? x - 6.25 * x * x : .04; c = c.map((v) => v - k); const top = Math.max(...c); if (top < .76) return c; const to = 1 - .24 * .24 / (top + .24 - .76), m = 1 - 1 / (.15 * (top - to) + 1); return c.map((v) => v * to / top * (1 - m) + to * m); };
  const color = (x, k) => { let i = stops.findIndex((s) => s[0] > x); if (i < 0) i = stops.length; const p = stops[Math.max(0, i - 1)], q = stops[Math.min(stops.length - 1, i)], m = p === q ? 0 : (x - p[0]) / (q[0] - p[0]); return `rgb(${neutral(p[1].map((v, c) => (v + (q[1][c] - v) * m) * k)).map(code)})`; };
  return (t) => {
    const k = film.field[Math.min(film.field.length - 1, Math.floor(t * film.fps + 1e-3))] ?? 0, dx = a / W, dy = -b / H, l = dx * dx + dy * dy, from = start + b, x0 = 0, y0 = 0; // from: its value in the upper left corner
    const line = g.createLinearGradient(x0 - dx / l * from, y0 - dy / l * from, x0 + dx / l * (1 - from), y0 + dy / l * (1 - from)); for (let i = 0; i <= 24; i++) line.addColorStop(i / 24, color(i / 24, k)); g.fillStyle = line; g.fillRect(0, 0, W, H);
  };
}
const FIELD = [[.12, "#2a5cff"], [.45, "#9dbaff"], [.85, "#f3f6ff"]];
