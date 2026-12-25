// ---- The show: change this first ----
const SAYS = [
  [1.0, 4.0, "Good evening. This is north."],
  [4.8, 8.0, "One star stays where it is."],
  [8.6, 11.8, "The others go round it, once a day."],
  [13.0, 16.4, "These five, at six in the evening."],
  [17.0, 20.2, "M, for me."],
  [42.4, 45.8, "The same five, at six in the morning."],
  [46.6, 50.4, "W, for we."],
  [52.0, 56.6, "Thank you. The way out is behind you."],
];
// The hours are said while the sky turns.
const HOURS = [[20, "Eight."], [22, "Ten."], [24, "Midnight."], [26, "Two."], [28, "Four."]];
const NIGHT = [26.2, 40.8], FIRST = 18, LAST = 30, END = 57.5;
// From where: latitude, and the star time at six in the evening on 1 February.
const LATITUDE = 41, STAR_TIME = 2.6;
// The five, by name, in the order of the line.
const FIVE = ["Caph", "Schedar", "Gamma", "Ruchbah", "Segin"], HITS = [13.3, 13.75, 14.2, 14.65, 15.1], LINES = [15.5, 16.8];
// Right ascension in hours, declination in degrees, brightness, and a colour for some.
const STARS = `Schedar .675 56.54 2.24 o|Caph .153 59.15 2.28|Gamma .945 60.72 2.3 b|Ruchbah 1.430 60.24 2.66|Segin 1.907 63.67 3.35 b|. .818 57.82 3.44
    Polaris 2.530 89.26 1.98|. 14.845 74.16 2.07 o|. 15.345 71.83 3.0|. 17.537 86.59 4.35|. 16.766 82.04 4.21|. 15.734 77.79 4.29|. 16.292 75.76 4.95
    . 11.062 61.75 1.81 o|. 11.031 56.38 2.34|. 11.897 53.69 2.41|. 12.257 57.03 3.32|. 12.900 55.96 1.76|. 13.399 54.93 2.23|. 13.792 49.31 1.85 b
    . 10.285 42.91 3.45|. 10.372 41.50 3.06 o|. 8.987 48.04 3.12|. 9.060 47.16 3.57|. 8.505 60.72 3.35|. 9.548 51.68 3.17|. 11.161 44.50 3.0 o|. 11.768 47.78 3.69|. 9.525 63.06 3.65
    . 21.310 62.59 2.45|. 21.478 70.56 3.23 b|. 23.656 77.63 3.21 o|. 22.181 58.20 3.39 o|. 22.828 66.20 3.50|. 20.755 61.84 3.41|. 22.486 58.42 4.07
    . 17.943 51.49 2.24 o|. 17.507 52.30 2.79|. 16.400 61.51 2.73|. 17.146 65.71 3.17|. 19.209 67.66 3.07|. 14.073 64.38 3.67|. 15.415 58.97 3.29|. 18.351 72.73 3.55|. 16.031 58.57 4.01|. 12.558 69.79 3.85|. 11.523 69.33 3.82|. 19.803 70.27 3.84|. 17.892 56.87 3.73|. 17.537 55.18 4.1
    . 3.405 49.86 1.79|. 3.136 40.96 2.1 b|. 3.080 53.51 2.91|. 3.715 47.79 3.01 b|. 3.964 40.01 2.90|. 3.902 31.88 2.84|. 2.845 55.90 3.77 o|. 1.162 35.62 2.07 o|. 2.065 42.33 2.10 o|. .140 29.09 2.07 b|. .655 30.86 3.27
    . 23.063 28.08 2.44 o|. 23.079 15.21 2.49|. .220 15.18 2.83|. 20.690 45.28 1.25|. 20.370 40.26 2.23|. 19.750 45.13 2.87|. 20.770 33.97 2.48 o|. 19.512 27.96 3.05 o|. 18.616 38.78 .03 b|. 18.835 33.36 3.5|. 18.982 32.69 3.25
    . 5.278 46.00 .08 o|. 5.992 44.95 1.90|. 5.995 37.21 2.65|. 4.950 33.17 2.69 o|. 5.033 43.82 3.0|. 5.438 28.61 1.65 b|. 7.577 31.89 1.58|. 7.755 28.03 1.14 o
    . 14.261 19.18 -.05 o|. 14.750 27.07 2.35 o|. 15.032 40.39 3.5|. 14.535 38.31 3.0|. 15.578 26.71 2.22|. 16.715 38.92 3.5|. 16.688 31.60 2.81|. 17.251 36.81 3.16 o|. 12.934 38.32 2.89`
  .split(/[|\n]/).map((s) => { const [name, ra, dec, mag, ink] = s.trim().split(/\s+/); return { name, ra: +ra, dec: +dec, mag: +mag, ink }; });

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); }, slow = (p) => { p = clamp(p); return p * p * p * (p * (p * 6 - 15) + 10); };
const RAD = Math.PI / 180, hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

// ---- The sky, as a flat disc with the pole in the middle, in degrees: a star's way is a circle ----
// The night starts slowly, keeps an even pace and stops slowly.
const pace = (p) => { p = clamp(p); const e = .16; return p < e ? p * p / (2 * e * (1 - e)) : p > 1 - e ? 1 - (1 - p) ** 2 / (2 * e * (1 - e)) : (p - e / 2) / (1 - e); };
const clock = (t) => mix(FIRST, LAST, pace((t - NIGHT[0]) / (NIGHT[1] - NIGHT[0])));
// Hour angle in radians: 0 above the pole, growing to the left.
const turn = (ra, hour) => (STAR_TIME + (hour - FIRST) * 1.00274 - ra) * 15 * RAD;
const point = (dec, H) => [-(90 - dec) * Math.sin(H), -(90 - dec) * Math.cos(H)];
// A direction over the ground, from north to the right and up, to the same disc.
const ground = (az, up) => { const s = Math.sin(LATITUDE * RAD), c = Math.cos(LATITUDE * RAD), a = az * RAD, h = up * RAD, sd = Math.sin(h) * s + Math.cos(h) * c * Math.cos(a), dec = Math.asin(sd), cd = Math.cos(dec); return point(dec / RAD, Math.atan2(-Math.cos(h) * Math.sin(a) / cd, (Math.sin(h) - sd * s) / (cd * c))); };

// Dim stars, scattered, more of them towards the Milky Way. Invented; the ones above are real.
const galactic = (ra, dec) => Math.asin(Math.sin(dec * RAD) * Math.sin(27.13 * RAD) + Math.cos(dec * RAD) * Math.cos(27.13 * RAD) * Math.cos((ra - 12.857) * 15 * RAD)) / RAD;
const DIM = []; for (let i = 0; DIM.length < 3400; i++) { const ra = hash(i, 1) * 24, dec = Math.asin(mix(.05, 1, hash(i, 2))) / RAD, b = galactic(ra, dec); if (hash(i, 3) < .22 + .78 * Math.exp(-((b / 13) ** 2))) DIM.push({ ra, dec, mag: 4.1 + 2.3 * hash(i, 4) ** .55 }); }

// ---- The camera: what is in the middle, in degrees from the pole, and how many pixels a degree is ----
const five = FIVE.map((n) => STARS.find((s) => s.name === n)), middle = (hour) => { const p = five.map((s) => point(s.dec, turn(s.ra, hour))); return [0, 1].map((c) => p.reduce((a, q) => a + q[c], 0) / 5); };
const WIDE = [0, 4.6, 12.3], M = [...middle(FIRST), 74], W = [middle(LAST)[0], 32.2, 42], ROOFS = [W[0], 34.2, 50];
const SHOTS = [[0, WIDE], [10.4, WIDE], [13.0, M], [19.8, M], [22.8, ROOFS], [24.6, ROOFS], [27.6, WIDE], [38.6, WIDE], [42.4, W], [50.6, W], [54.6, WIDE], [99, WIDE]];
function camera(t) { const n = SHOTS.findIndex(([a]) => a > t), [a, from] = SHOTS[n - 1], [b, to] = SHOTS[n], p = slow((t - a) / (b - a)), s = Math.exp(mix(Math.log(from[2]), Math.log(to[2]), p)), far = from[2] === to[2] ? p : (s - from[2]) / (to[2] - from[2]) * (from[2] / to[2]) ** 0, q = from[2] === to[2] ? p : (1 / from[2] - 1 / s) / (1 / from[2] - 1 / to[2]); return [mix(from[0], to[0], q), mix(from[1], to[1], q), s]; }

// ---- The pictures: a street, the rest of the city, the projector in pieces, the ceiling, the hall under it, the Milky Way ----
const load = (name) => { const p = new Image(); p.src = `assets/pictures/${name}`; return p; }, pictures = { street: load("street.webp"), side: load("side.webp"), streetWindows: load("street-windows.png"), sideWindows: load("side-windows.png"), panels: load("panels.jpg"), hall: load("hall.jpg"), milkyway: load("milkyway.jpg") }, parts = load("projector.webp"), ready = Promise.all([...Object.values(pictures), parts].map((p) => p.decode()));
// The window of the one who is at home at six in the evening, in degrees round from north and up. In the morning everybody gets up.
const HOME = { az: 15.32, up: 4.96, size: .56 };

// ---- The machine that makes the stars: two balls full of lenses on a slanting axle ----
// One photograph, taken apart: the stand, which never moves, two balls and the cage between them. Where the balls are is worked out in space,
// x to the right, y up, z away from us; the cage is turned and shortened to fit, and whichever ball is nearer covers its end. It turns once while the sky does.
const near = document.createElement("canvas").getContext("2d"); near.canvas.width = 1920; near.canvas.height = 1080;
function machine(hour, away) {
  const g = near, U = .458, ARM = 150; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1920, 1080); if (away > 2.6) return;
  g.setTransform(away * 1.35, 0, 0, away * 1.35, 1530 + (away - 1) * 1500, 655 + (away - 1) * 900);
  const tilt = LATITUDE * RAD, spin = (hour - FIRST) * 15 * RAD - 1.0, a = 23.4 * RAD, along = [Math.cos(spin) * Math.sin(a), Math.sin(tilt) * Math.cos(a) + Math.cos(tilt) * Math.sin(spin) * Math.sin(a), Math.cos(tilt) * Math.cos(a) - Math.sin(tilt) * Math.sin(spin) * Math.sin(a)], lean = Math.atan2(along[0], along[1]);
  // A piece of the sheet, its middle at (mx, my) of that piece.
  const piece = (sx, sy, w, h, mx, my) => g.drawImage(parts, sx, sy, w, h, -mx * U, -my * U, w * U, h * U);
  const ball = (s) => { const k = 1 / (1 + s * along[2] * ARM / 1500); g.save(); g.translate(s * along[0] * ARM * k, -s * along[1] * ARM * k); g.rotate(lean + s * .3 * (spin + 1)); g.scale(k, k); piece(739, s > 0 ? 0 : 426, 426, 426, 213, 213); g.restore(); };
  const far = along[2] > 0 ? 1 : -1;
  piece(0, 0, 739, 767, 367, 56); ball(far); g.save(); g.rotate(lean); g.scale(1, Math.hypot(along[0], along[1])); piece(1165, 0, 213, 360, 106, 186); g.restore(); ball(-far);
}

// ---- Light on the dome: stars, their ways, the lines, the lecturer's arrow ----
const layer = () => { const g = document.createElement("canvas").getContext("2d"); g.canvas.width = 1920; g.canvas.height = 1080; return g; }, light = layer(), front = layer();
const TINT = { o: [255, 214, 170], b: [205, 224, 255] }, WHITE = [255, 246, 230];
const glows = {}; for (const k of ["o", "b", "w"]) { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), [r, gr, b] = TINT[k] ?? WHITE, f = g.createRadialGradient(64, 64, 0, 64, 64, 64); f.addColorStop(0, `rgba(${r},${gr},${b},.55)`); f.addColorStop(.18, `rgba(${r},${gr},${b},.17)`); f.addColorStop(.5, `rgba(${r},${gr},${b},.035)`); f.addColorStop(1, `rgba(${r},${gr},${b},0)`); g.fillStyle = f; g.fillRect(0, 0, 128, 128); glows[k] = c; }
const ARROW = [[4.6, "Polaris"], [8.6, "Polaris"], [12.6, "Caph"], [15.4, "Segin"], [16.8, "Segin"]];
function sky(t, hour, [cx, cy, s], out) {
  const g = light, X = (x) => 960 + (x - cx) * s, Y = (y) => 540 + (y - cy) * s; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.fillStyle = "#000"; g.fillRect(0, 0, 1920, 1080); g.globalCompositeOperation = "lighter";
  const zoom = (s / WIDE[2]) ** .42, dusk = (mag) => soft((t - 1.4 - Math.max(0, mag) * .62) / 1.6) * out;
  // The way each star has come: a piece of a circle that is drawn on and then runs out behind it.
  const since = soft((t - NIGHT[1] - .2) / 2.2), start = mix(FIRST, LAST, since);
  if (hour > FIRST && since < 1) for (const list of [STARS, DIM]) for (const st of list) {
    if (st.mag > 5.35) continue; const r = (90 - st.dec) * s, a = -turn(st.ra, start) - Math.PI / 2, b = -turn(st.ra, hour) - Math.PI / 2; const [cr, cg, cb] = TINT[st.ink] ?? WHITE;
    g.strokeStyle = `rgba(${cr},${cg},${cb},${clamp(.62 - (st.mag - 1) * .115, .07, .62)})`; g.lineWidth = clamp(2.5 - st.mag * .36, .8, 2.4); g.beginPath(); g.arc(X(0), Y(0), r, a, b, true); g.stroke();
  }
  for (const list of [DIM, STARS]) list.forEach((st, i) => {
    const [px, py] = point(st.dec, turn(st.ra, hour)), x = X(px), y = Y(py); if (x < -40 || y < -40 || x > 1960 || y > 1120) return;
    const n = FIVE.indexOf(st.name), hit = n >= 0 ? Math.exp(-Math.max(0, t - HITS[n]) / .5) * (t >= HITS[n] ? 1 : 0) : 0, flick = .92 + .08 * Math.sin(t * (2 + hash(i, 7) * 3) + i), v = dusk(st.mag) * flick; if (v < .01) return;
    const r = Math.max(.75, 3.7 * 10 ** (-.105 * st.mag)) * zoom * (1 + hit * .8), [cr, cg, cb] = TINT[st.ink] ?? WHITE;
    if (st.mag < 4.2) { const R = r * (7 + hit * 7); g.globalAlpha = v * .8; g.drawImage(glows[st.ink ?? "w"], x - R, y - R, 2 * R, 2 * R); }
    g.globalAlpha = v * (st.mag > 4.1 ? clamp(1.1 - (st.mag - 4.1) * .36, .22, 1) : 1); g.fillStyle = `rgb(${cr},${cg},${cb})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1;
  });
  // The letter: a line from star to star that stops short of each.
  const p = five.map((st) => point(st.dec, turn(st.ra, hour))).map(([x, y]) => [X(x), Y(y)]), gap = clamp(s * .55, 7, 26);
  g.strokeStyle = `rgba(255,232,190,${.92 * out})`; g.lineCap = "round"; g.lineWidth = clamp(s * .07, 1.5, 5);
  for (let i = 0; i < 4; i++) { const v = soft((t - mix(LINES[0], LINES[1], i / 4)) / .32); if (v <= 0) continue; const [a, b] = [p[i], p[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e = gap + (l - 2 * gap) * v; g.beginPath(); g.moveTo(a[0] + u[0] * gap, a[1] + u[1] * gap); g.lineTo(a[0] + u[0] * e, a[1] + u[1] * e); g.stroke(); }
  // The arrow is a little lamp in somebody's hand.
  const seen = soft((t - 4.4) / .3) * soft((17.0 - t) / .3); if (seen > 0) {
    const named = (n) => { const st = STARS.find((q) => q.name === n), [x, y] = point(st.dec, turn(st.ra, hour)); return [X(x), Y(y)]; }, pole = named("Polaris"); let at;
    if (t < 8.6) { const f = soft((t - 4.4) / .7); at = [pole[0] + 260 * (1 - f), pole[1] + 170 * (1 - f)]; } else if (t < 11.6) { const w = slow((t - 8.5) / 2.9) * Math.PI * 2, r = 205 * soft((t - 8.5) / .5) * soft((11.7 - t) / .7); at = [pole[0] - Math.sin(w) * r, pole[1] - Math.cos(w) * r + 0]; }
    else { const w = clamp((t - 13.2) / .45, 0, 4), i = Math.min(3, Math.floor(w)), f = soft((w - i) * 1.5), q = [mix(p[i][0], p[i + 1][0], f), mix(p[i][1], p[i + 1][1], f)], f0 = soft((t - 11.6) / 1.5); at = [mix(pole[0], q[0], f0), mix(pole[1], q[1], f0)]; }
    const x = at[0] + 16 + Math.sin(t * 5.1) * 2.6 + Math.sin(t * 8.7) * 1.2, y = at[1] + 18 + Math.cos(t * 4.3) * 2.4; g.save(); g.translate(x, y); g.rotate(-.72); g.scale(1.15, 1.15); g.globalAlpha = seen; g.filter = "blur(1.1px)"; g.fillStyle = "rgb(255,196,104)"; g.beginPath(); [[0, 0], [15, 24], [5, 21], [5, 58], [-5, 58], [-5, 21], [-15, 24]].forEach(([a, b], i) => g[i ? "lineTo" : "moveTo"](a, b)); g.closePath(); g.fill(); g.filter = "none"; g.restore();
  }
}
// Whoever is at home stands in front of the lamp, and in the morning somebody comes to stand beside them.
function people(t, [cx, cy, s]) {
  const g = front, [x0, y0] = ground(HOME.az, HOME.up); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1920, 1080); g.setTransform(s, 0, 0, s, 960 - cx * s, 540 - cy * s);
  const body = (across, tall) => { const x = x0 + across; g.fillStyle = "#1a0f09"; g.beginPath(); g.ellipse(x, y0 - tall, .062, .075, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - .125, y0); g.quadraticCurveTo(x - .12, y0 - tall + .09, x, y0 - tall + .07); g.quadraticCurveTo(x + .12, y0 - tall + .09, x + .125, y0); g.closePath(); g.fill(); };
  const came = soft((t - 47.2) / .8); g.save(); g.beginPath(); g.rect(x0 + .03, y0 - HOME.size, HOME.size - .06, HOME.size - .04); g.clip(); body(mix(.29, .18, came), .37); if (came > 0) body(mix(.80, .38, came), .33); g.restore();
}

const picture = stage.shader(document.getElementById("dome"), `
    uniform sampler2D light, front, machine, street, side, streetWindows, sideWindows, panels, hall, milkyway;
    uniform vec3 cam; uniform float t, seed, dusk, house, blurred, fade, star, home;
    const float R = .01745329; const vec2 HOME = vec2(${HOME.az + HOME.size / 2}, ${HOME.up + HOME.size / 2});
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
    // There and back again, so that a picture that goes round the dome has no seam.
    vec2 fold(vec2 x) { return 1. - abs(fract(x * .5) * 2. - 1.); }
    float wake(float far, float seed_) { return smoothstep(0., .12, t - 43.2 - far * .115 - seed_ * .8); }

    // One row of houses from from degrees on: 50 pixels a degree, its foot so many pixels from the top. The picture has a lamp behind nearly every window;
    // a second one holds a number for each window, and by that and the way from home it is known when the lamp goes on. Until then there is dark glass.
    void row(sampler2D houses, sampler2D windows, vec2 size, float foot, float from, float flip, vec2 dir, float soft_, inout vec3 c, inout vec3 glow) {
      vec2 px = vec2((dir.x - from) * 50., foot - dir.y * 50.); if (px.x < 0. || px.x > size.x || px.y < -60.) return; if (flip > 0.) px.x = size.x - px.x; vec2 uv = px / size;
      float lod = max(0., log2(50. / cam.z)), far = length((dir - HOME) * vec2(1., 1.4)); vec4 h = textureLod(houses, vec2(uv.x, min(uv.y, .995)), lod); float at_ = texelFetch(windows, ivec2(px * vec2(1, step(px.y, size.y))), 0).r, pane = step(.05, at_) * step(uv.y, 1.), on = wake(far, at_);
      vec2 mine = abs(dir - HOME); if (from == -9.8 && max(mine.x, mine.y) < .34) on = home; on *= 1. - .93 * house;
      vec3 p = lin(h.rgb), wall = p * mix(vec3(.13, .15, .20) * (.7 + dusk), vec3(1.55, 1.5, 1.42), house); p = mix(wall, vec3(.0022, .0026, .0034) + vec3(.0035, .0072, .0125) * smoothstep(.06, .30, p.r) * (1. + dusk) + p * .10 * house, pane) + p * pane * on * 1.35;
      float ends = min(px.x, size.x - px.x), a = uv.y < 0. ? 0. : h.a * smoothstep(0., soft_, ends) * (1. - smoothstep(size.y - 24., size.y - 4., px.y)); c = mix(c, p, a);
      vec3 near_ = textureLod(houses, uv, 5.).rgb, wide = textureLod(houses, uv, 6.5).rgb; glow += vec3(1., .55, .2) * (max(near_.r - near_.b, 0.) * .10 + max(wide.r - wide.b, 0.) * .10) * wake(far, .5) * smoothstep(-60., 0., px.y) * (1. - smoothstep(foot - 60., foot + 20., px.y)) * smoothstep(0., 80., ends);
    }

    void main() {
      vec2 px = at * vec2(1920, 1080), p = cam.xy + (px - vec2(960, 540)) / cam.z;
      // From the flat disc back to a direction: how far round from the pole, then how high over the ground.
      float r = length(p) * R, H = atan(-p.x, -p.y), dec = 1.5707963 - r, lat = ${LATITUDE}. * R;
      float sh = sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(H), up = asin(clamp(sh, -1., 1.)) / R, az = atan(-cos(dec) * sin(H), (sin(dec) - sh * sin(lat)) / cos(lat)) / R;
      // The sky: black, a glow over the roofs, and the Milky Way, a photograph laid along its own circle, going round with the stars.
      float low = exp(-max(up, 0.) / 10.), mid = exp(-max(up, 0.) / 24.);
      vec3 c = vec3(.0026, .0042, .0105) + vec3(.012, .019, .046) * mid * (.30 + dusk) + vec3(.30, .125, .038) * low * (.07 + dusk * 1.3) + vec3(.10, .035, .02) * mid * dusk;
      float ga = (star - H / 0.2617994 - 12.857) * .2617994, sb = sin(dec) * sin(27.13 * R) + cos(dec) * cos(27.13 * R) * cos(ga), b = asin(clamp(sb, -1., 1.)) / R, l = 122.93 - atan(cos(dec) * sin(ga), sin(dec) * cos(27.13 * R) - cos(dec) * sin(27.13 * R) * cos(ga)) / R;
      if (abs(b) < 21.) c += lin(textureLod(milkyway, vec2(fold(vec2(l / 90. + .35)).x, .5 - b / 42.), 0.).rgb) * vec3(.055, .060, .078) * (1. - dusk) * smoothstep(-2., 16., up);
      c += pow(texture(light, at).rgb, vec3(1.7)) * 1.5 * mix(.25, 1., smoothstep(1., 9., up));
      // The dome is a white ceiling after all: sheets of painted metal, 15 degrees by 11, fewer of them near the top.
      vec3 sheet = lin(textureLod(panels, fold(vec2(az * (up > 56.25 ? .5 : 1.) / 30. + .75, up / 22.5 + .25)), max(0., log2(27. / cam.z))).rgb / .745);
      vec3 plain = vec3(.64, .60, .52) * (.62 + .30 * exp(-up / 30.) + .10 * sin(az * R + 1.)) * mix(vec3(1), sheet, .85); c = mix(c * mix(vec3(1), sheet, .2), plain, house);
      // Its shadow falls on the ceiling when the lights go up.
      float shadow = 0.; for (int i = 0; i < 10; i++) { float a = float(i) * 2.4; shadow += textureLod(machine, (at - vec2(.565, .30)) / 1.75 + vec2(.5) + vec2(.255, .12) + vec2(cos(a), sin(a)) * sqrt(float(i) / 10.) * vec2(.012, .021), 2.).a * .1; } c *= 1. - shadow * house * .34 * smoothstep(3., 1., blurred / 1.2);
      // Under the horizon there is a hall, and nobody sees it until then: panelling and seats.
      if (up < .4) { vec2 q = fold(vec2(az / 70. + .5, 0)); c = mix(c, lin(textureLod(hall, vec2(q.x, clamp(-up / 26., 0., .995)), max(0., log2(24. / cam.z))).rgb) * vec3(1.5, 1.4, 1.25) * house * smoothstep(.4, -1.6, up), smoothstep(.4, .0, up)); }
      vec3 glow = vec3(0); vec2 dir = vec2(az, up), S = vec2(2091, 471), B = vec2(2091, 563);
      row(side, sideWindows, S, 431., 104.5, 0., dir, 1., c, glow); row(side, sideWindows, S, 431., -124.6, 0., dir, 1., c, glow); row(street, streetWindows, B, 523., 66.6, 1., dir, 60., c, glow); row(street, streetWindows, B, 523., -86.2, 1., dir, 60., c, glow);
      row(side, sideWindows, S, 431., 28.4, 0., dir, 1., c, glow); row(side, sideWindows, S, 431., -46.9, 0., dir, 1., c, glow); row(street, streetWindows, B, 523., -9.8, 0., dir, 60., c, glow);
      c += (glow + vec3(1., .55, .2) * home * .035 * exp(-dot(dir - HOME, dir - HOME) * 1.1)) * (1. - house);
      vec4 f = texture(front, at); c = mix(c, lin(f.rgb / max(f.a, .001)), f.a);
      // The machine stands in the middle of the hall, close to us: black, but for the glow behind the roofs along its edges.
      vec4 m = vec4(0); if (blurred < 40.) { for (int i = 0; i < 12; i++) { float a = float(i) * 2.4 + hash(px) * 6.; m += texture(machine, at + vec2(cos(a), sin(a)) * sqrt((float(i) + .5) / 12.) * blurred / vec2(1920, 1080)); } m /= 12.;
        float edge = m.a * pow(1. - textureLod(machine, at, 3.2).a, 1.6); vec3 iron = lin(m.rgb / max(m.a, .001)); c = mix(c, iron * mix(vec3(.10, .085, .08), vec3(.95, .91, .85), house) + vec3(.55, .24, .10) * edge * mix(.03 + .13 * dusk, .02, house), m.a); }
      c *= 1. - .42 * pow(length((at - .5) * vec2(1.1, 1.)), 2.) * 1.5; c *= fade;
      float grain = hash(px + seed * 1.3) + hash(px * .7 + seed * 2.1) - 1. + 1.5 * (noise(px * .52 + seed * 7.) - .5); c = pow(max(c, 0.), vec3(1. / 2.2)); c += grain * (.010 + .026 * c * (1. - c)); colour = vec4(c, 1);
    }`);

const says = document.getElementById("says");
stage.draw(async (time) => {
  await ready;
  const f = Math.round(time * 24), t = f / 24 + 1e-4, hour = clock(t), cam = camera(t), house = soft((t - 50.9) / 2.4), dusk = 1.0 * (1 - soft((t - .8) / 6.5));
  sky(t, hour, cam, 1 - soft((t - 50.7) / 1.4)); people(t, cam); const away = (cam[2] / WIDE[2]) ** 1.15; machine(hour, away);
  picture({ ...pictures, light: light.canvas, front: front.canvas, machine: near.canvas, cam, t, seed: f % 991, dusk, house, home: soft((t - 1.2) / .4), blurred: mix(2.6, 1.2, house) * away, star: STAR_TIME + (hour - FIRST) * 1.00274, fade: soft(t / 1.2) * soft((END - t) / .9) });
  const line = SAYS.find(([a, b]) => t >= a && t < b), over = HOURS.find(([h]) => hour >= h && hour < h + 1.1);
  says.textContent = line?.[2] ?? (t > NIGHT[0] && t < NIGHT[1] && over ? over[1] : "");
});
