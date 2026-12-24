const W = 1920, H = 1080, TAU = Math.PI * 2;
const film = document.getElementById("film").getContext("2d");
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, x) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * x) : a + (b - a) * x;
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const soft = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
const late = (x, n = 3) => 1 - (1 - clamp(x)) ** n;

// ---------------------------------------------------------------- what happens on the desk

const GO = 22.4;                       // the key goes down
const CUES = [[9, "House to half", 5], [10, "House out", 3], [11, "Night, kitchen", 4], [12, "Door, moonlight", 1.5], [13, "Bulb on", 2], [14, "Sunrise", 6], [15, "Window, full", 12], [16, "Toast", .5], [17, "Clouds pass", 9], [18, "Noon", 20], [19, "Blackout", 0], [20, "Curtain call", 1]];
// A lamp: channel, name, its colour in kelvin, its level before and after the cue, and whether it has a filament.
const LAMPS = [[21, "Sky, low", 2000, 0, 100, true], [22, "Sky, high", 6500, 0, 60, false], [31, "Sun, window", 3200, 0, 100, true], [40, "Fill, front", 2700, 0, 35, true], [52, "Bulb, table", 2400, 45, 20, true]];

// The curve is a cubic from 0 to 1 in both directions, as the browser's own easings are.
const cubic = (a, b, s) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
function level(curve, x) {
  if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (cubic(curve[0], curve[2], mid) < x) lo = mid; else hi = mid; }
  return cubic(curve[1], curve[3], lo);
}
const DRAG = [[10, 11.4], [12.1, 13.6], [14.1, 15.5]];
function desk(t) {
  const pull = DRAG.map(([a, b]) => soft(ramp(t, a, b)));
  const length = Math.round(mix(4, 6, pull[0]) * 10) / 10;
  const curve = [...mix([1 / 3, 1 / 3], [.56, .03], pull[1]), ...mix([2 / 3, 2 / 3], [.68, .99], pull[2])];
  const scrub = t > 16.5 && t < 19.2 ? mix(0, length, soft(ramp(t, 16.8, 18.9))) : null;
  const running = t >= GO, time = running ? Math.min(length, t - GO) : scrub, on = time === null ? 0 : level(curve, time / length);
  const done = t < 2.5 ? 12 : t < GO + 6 ? 13 : 14, bulb = soft(ramp(t, .5, 2.5));
  return { t, length, curve, time, on, running: running && t < GO + 6, blind: scrub !== null, done, bulb, lit: running ? on : 0, next: mix(13, 14, soft(ramp(t, 2.7, 3.1))) + soft(ramp(t, GO + 6.1, GO + 6.5)), seconds: 19 * 3600 + 42 * 60 + 6 + Math.floor(t) };
}
// Kelvin to a colour, and the kelvin of a filament that is dimmed.
function warm(k) { k /= 100; const r = k <= 66 ? 255 : 329.7 * (k - 60) ** -.1332, g = k <= 66 ? 99.47 * Math.log(k) - 161.1 : 288.1 * (k - 60) ** -.0755, b = k >= 66 ? 255 : k <= 19 ? 0 : 138.5 * Math.log(k - 10) - 305; return [r, g, b].map((v) => Math.round(clamp(v, 0, 255))); }
const dimmed = (k, percent) => k * Math.max(percent / 100, .02) ** .248;

// ---------------------------------------------------------------- the board, in its own units

const BW = 1760, BH = 1040, SANS = "Inter", BIG = '"Inter Display"', AMBER = "#ffb45e", TEXT = "#f2f1ed", QUIET = "#b0b2b8", LINE = "rgb(255 255 255 / .085)";
const PLOT = { x: 516, y: 170, w: 640, h: 360, span: 8 };
const KEY = { x: 1284, y: 792, w: 428, h: 200 };
const at = (d, x, y) => [PLOT.x + PLOT.w * x * d.length / PLOT.span, PLOT.y + PLOT.h * (1 - y)];
let g;
function say(text, x, y, size, colour = TEXT, { weight = 500, family = SANS, align = "left", space = -.008 } = {}) {
  g.save(); g.font = `${weight} ${size}px ${family}`; g.letterSpacing = `${size * space}px`; g.fillStyle = colour; g.textBaseline = "alphabetic";
  // Digits all as wide as a nought, so that a number that runs does not shiver.
  const nought = g.measureText("0").width, parts = [...text].map((c) => ({ c, w: /\d/.test(c) ? nought : g.measureText(c).width })), digits = /\d/.test(text);
  const w = digits ? parts.reduce((sum, p) => sum + p.w, 0) : g.measureText(text).width; let left = align === "right" ? x - w : align === "center" ? x - w / 2 : x;
  stage.says(text, () => { if (!digits) return g.fillText(text, left, y); for (const p of parts) { g.fillText(p.c, left + (/\d/.test(p.c) ? (nought - g.measureText(p.c).width) / 2 : 0), y); left += p.w; } });
  g.restore(); return w;
}
const round = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const rule = (x, y, w, h, colour = LINE) => { g.fillStyle = colour; g.fillRect(x, y, w, h); };
function tick(x, y, size, colour) { g.save(); g.strokeStyle = colour; g.lineWidth = size * .16; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(x - size * .42, y + size * .02); g.lineTo(x - size * .1, y + size * .34); g.lineTo(x + size * .46, y - size * .34); g.stroke(); g.restore(); }

function board(d) {
  g.fillStyle = "#0c0d10"; round(0, 0, BW, BH, 22); g.fill(); g.save(); g.clip();
  // Along the top.
  rule(0, 63, BW, 1); say("Act 1", 28, 40, 18, TEXT, { weight: 600 }); say("The Long Breakfast", 92, 40, 18, QUIET);
  const s = d.seconds, two = (n) => String(n).padStart(2, "0"); say(`${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`, BW - 28, 40, 18, TEXT, { align: "right" });
  rule(440, 64, 1, BH); rule(1240, 64, 1, BH);

  // The cues.
  const row = (n) => 84 + (n - 9) * 74; g.fillStyle = "#1a1c21"; round(14, row(d.next), 412, 74, 12); g.fill(); g.strokeStyle = "rgb(255 255 255 / .09)"; g.lineWidth = 1; g.stroke(); g.fillStyle = AMBER; round(14, row(d.next) + 22, 3, 30, 1.5); g.fill();
  CUES.forEach(([n, name, length]) => {
    const y = row(n), past = n <= d.done, near = clamp(1 - Math.abs(d.next - n)), runs = (n === 13 && d.t >= .5 && d.t < 2.5) || (n === 14 && d.running), ink = past ? "#92949b" : near > .5 || runs ? TEXT : "#c9cacd";
    say(String(n), 72, y + 45, 22, runs ? AMBER : past ? "#92949b" : QUIET, { align: "right", weight: 500 }); say(name, 94, y + 45, 22, ink, { weight: near > .5 ? 600 : 500 });
    say(`${(n === 14 ? d.length : length).toFixed(1)}`, 378, y + 45, 20, past ? "#92949b" : QUIET, { align: "right" }); say("s", 384, y + 45, 20, past ? "#92949b" : QUIET);
    if (past) tick(31, y + 38, 13, "#92949b"); if (n < 20) rule(94, y + 74, 318, 1, "rgb(255 255 255 / .05)");
    if (runs) { const p = n === 13 ? ramp(d.t, .5, 2.5) : d.time / d.length; rule(94, y + 60, 304, 2, "rgb(255 180 94 / .2)"); rule(94, y + 60, 304 * p, 2, AMBER); }
  });

  // The fade.
  say("14", 480, 122, 26, QUIET, { weight: 500, family: BIG }); say("Sunrise", 521, 122, 26, TEXT, { weight: 600, family: BIG }); say(`${d.length.toFixed(1)} s`, 1200, 122, 26, TEXT, { align: "right", family: BIG, weight: 600 });
  for (let i = 0; i <= 8; i++) { const x = PLOT.x + PLOT.w * i / 8; rule(x - .5, PLOT.y, 1, PLOT.h, i ? "rgb(255 255 255 / .055)" : "rgb(255 255 255 / .16)"); say(String(i), x, PLOT.y + PLOT.h + 28, 15, i <= d.length ? QUIET : "#85878e", { align: "center" }); for (let k = 1; k < 5 && i < 8; k++) rule(x + PLOT.w * k / 40 - .5, PLOT.y + PLOT.h, 1, 5, "rgb(255 255 255 / .16)"); }
  for (let i = 0; i <= 4; i++) { const y = PLOT.y + PLOT.h * i / 4; rule(PLOT.x, y - .5, PLOT.w, 1, i < 4 ? "rgb(255 255 255 / .055)" : "rgb(255 255 255 / .16)"); say(String(100 - i * 25), PLOT.x - 12, y + 5, 15, QUIET, { align: "right" }); }
  const [x0, y0] = at(d, 0, 0), [x1, y1] = at(d, 1, 1), h1 = at(d, d.curve[0], d.curve[1]), h2 = at(d, d.curve[2], d.curve[3]), path = new Path2D(`M${x0} ${y0}C${h1} ${h2} ${x1} ${y1}`);
  const fill = g.createLinearGradient(0, PLOT.y, 0, PLOT.y + PLOT.h); fill.addColorStop(0, "rgb(255 180 94 / .2)"); fill.addColorStop(1, "rgb(255 120 60 / .015)"); const under = new Path2D(path); under.lineTo(x1, y0); under.closePath(); g.fillStyle = fill; g.fill(under);
  rule(x1 - .5, PLOT.y, 1, PLOT.h, "rgb(255 180 94 / .4)"); g.setLineDash([4, 5]); g.strokeStyle = "rgb(255 180 94 / .45)"; g.beginPath(); g.moveTo(x1, y1); g.lineTo(PLOT.x + PLOT.w, y1); g.stroke(); g.setLineDash([]);
  g.strokeStyle = "rgb(255 255 255 / .5)"; g.lineWidth = 1.25; g.beginPath(); g.moveTo(x0, y0); g.lineTo(...h1); g.moveTo(x1, y1); g.lineTo(...h2); g.stroke();
  g.strokeStyle = AMBER; g.lineWidth = 3; g.lineCap = "butt"; g.stroke(path);
  const held = DRAG.findIndex(([a, b]) => d.t > a - .25 && d.t < b + .3);
  [[x1, y1], h1, h2].forEach(([x, y], i) => { const on = held === i ? 1 : 0; g.fillStyle = on ? AMBER : "#0c0d10"; g.strokeStyle = i ? "#fff" : AMBER; g.lineWidth = 2; g.beginPath(); i ? g.arc(x, y, 6.5, 0, TAU) : g.roundRect(x - 6.5, y - 6.5, 13, 13, 2.5); g.fill(); g.stroke(); });
  g.fillStyle = AMBER; g.beginPath(); g.arc(x0, y0, 4, 0, TAU); g.fill();
  if (d.time !== null) { const x = PLOT.x + PLOT.w * d.time / PLOT.span, y = PLOT.y + PLOT.h * (1 - d.on); rule(x - .75, PLOT.y, 1.5, PLOT.h, "#fff"); g.fillStyle = "#fff"; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); }

  drag(d);

  // The lamps.
  rule(441, 592, 799, 1); say("Lamps", 480, 632, 18, TEXT, { weight: 600 }); if (d.blind) say("Preview", 1200, 632, 18, AMBER, { align: "right" });
  LAMPS.forEach(([channel, name, kelvin, from, to, filament], i) => {
    const y = 664 + i * 72, shown = d.time !== null || d.t > GO, value = mix(name === "Bulb, table" ? 45 * d.bulb : from, to, d.t > GO + 6 ? 1 : shown ? d.on : 0), k = filament ? dimmed(kelvin, value) : kelvin, [r, gg, b] = warm(Math.max(k, 1000)), bar = 330;
    say(String(channel), 504, y + 32, 18, QUIET, { align: "right" }); g.fillStyle = `rgb(${r} ${gg} ${b} / ${value > .5 ? .25 + .75 * (value / 100) ** .6 : .12})`; g.beginPath(); g.arc(532, y + 26, 8, 0, TAU); g.fill(); say(name, 556, y + 33, 20, TEXT);
    round(716, y + 22, bar, 8, 4); g.fillStyle = "rgb(255 255 255 / .09)"; g.fill(); if (value > .5) { round(716, y + 22, Math.max(8, bar * value / 100), 8, 4); g.fillStyle = `rgb(${r} ${gg} ${b})`; g.fill(); } rule(716 + bar * to / 100 - 1, y + 15, 2, 22, "rgb(255 255 255 / .55)");
    say(String(Math.round(value)), 1104, y + 33, 20, TEXT, { align: "right" }); say(value > .5 ? `${Math.round(k / 10) * 10} K` : "off", 1200, y + 33, 18, QUIET, { align: "right" }); if (i < 4) rule(480, y + 62, 720, 1, "rgb(255 255 255 / .05)");
  });

  // The set, and what comes next.
  say("Stage", 1284, 108, 18, TEXT, { weight: 600 }); round(1284, 128, 428, 240.75, 10); g.save(); g.clip(); g.drawImage(small, 1284, 128, 428, 240.75); g.restore(); g.strokeStyle = "rgb(255 255 255 / .12)"; g.lineWidth = 1; g.stroke();
  const now = d.running ? CUES[5] : CUES[clamp(Math.round(d.next) - 9, 0, 11)]; say(d.running ? "Running" : "Standing by", 1284, 440, 18, d.running ? AMBER : QUIET); say(now[1], 1284, 492, 42, TEXT, { weight: 600, family: BIG, space: -.018 });
  const left = d.running ? d.length - d.time : now[0] === 14 ? d.length : now[2]; [["Cue", String(now[0])], ["Fade", `${(now[0] === 14 ? d.length : now[2]).toFixed(1)} s`], ["Left", `${left.toFixed(1)} s`]].forEach(([name, value], i) => { const y = 548 + i * 50; rule(1284, y - 14, 428, 1, "rgb(255 255 255 / .06)"); say(name, 1284, y + 18, 18, QUIET); say(value, 1712, y + 18, 18, TEXT, { align: "right" }); });
  g.restore(); g.strokeStyle = "rgb(255 255 255 / .14)"; g.lineWidth = 1.2; round(.6, .6, BW - 1.2, BH - 1.2, 21.5); g.stroke();
  // The well the key stands in.
  g.fillStyle = "#050507"; round(KEY.x - 6, KEY.y - 6, KEY.w + 12, KEY.h + 12, 28); g.fill(); g.strokeStyle = "rgb(255 255 255 / .07)"; g.stroke();
}

// What stands up from the board: the key, the finger and the label beside it.
function raised(d) {
  const down = soft(ramp(d.t, GO - .1, GO)) * (1 - soft(ramp(d.t, GO + .28, GO + .5))), lit = d.running ? 1 : 0;
  const face = g.createLinearGradient(0, KEY.y, 0, KEY.y + KEY.h); if (lit) { face.addColorStop(0, "#ffc67f"); face.addColorStop(1, "#f79b3f"); } else { face.addColorStop(0, "#2b2d33"); face.addColorStop(1, "#1c1d22"); }
  round(KEY.x, KEY.y, KEY.w, KEY.h, 22); g.fillStyle = face; g.fill(); g.strokeStyle = lit ? "rgb(255 236 206 / .9)" : "rgb(255 255 255 / .2)"; g.lineWidth = 1.5; round(KEY.x + .75, KEY.y + .75, KEY.w - 1.5, KEY.h - 1.5, 21.5); g.stroke();
  say("Go", KEY.x + 32, KEY.y + 126, 84, lit ? "#1d1003" : TEXT, { weight: 600, family: BIG, space: -.03 }); const n = d.running ? 14 : Math.round(d.next); say(`Cue ${n}`, KEY.x + KEY.w - 32, KEY.y + 126, 24, lit ? "#4a2a08" : QUIET, { align: "right" });
  drag(d, true);
  touch(KEY.x + 214, KEY.y + 104, ramp(d.t, GO - .6, GO - .3) * (1 - ramp(d.t, GO + .45, GO + .65)), down);
}
// A finger on glass is a ring that closes as it presses.
function touch(x, y, near, press) { if (near <= 0) return; g.save(); g.globalAlpha = near; const r = mix(23, 17, press); g.fillStyle = `rgb(255 255 255 / ${.12 + .16 * press})`; g.strokeStyle = "rgb(255 255 255 / .92)"; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke(); g.restore(); }
function drag(d, label) {
  const press = DRAG.reduce((sum, [a, b]) => sum + soft(ramp(d.t, a - .2, a - .05)) * (1 - soft(ramp(d.t, b + .1, b + .25))), 0);
  if (d.t > 9 && d.t < 16.2) {
    const grips = [at(d, 1, 1), at(d, d.curve[0], d.curve[1]), at(d, d.curve[2], d.curve[3])], start = [900, 420]; let p = mix(start, grips[0], soft(ramp(d.t, 9.1, 9.75))); p = mix(p, grips[1], soft(ramp(d.t, 11.6, 11.95))); p = mix(p, grips[2], soft(ramp(d.t, 13.8, 14.0)));
    if (!label) return touch(...p, ramp(d.t, 9.1, 9.3) * (1 - ramp(d.t, 15.7, 15.9)), press);
    const which = d.t < 11.8 ? 0 : d.t < 13.9 ? 1 : 2, show = soft(ramp(d.t, DRAG[which][0] - .15, DRAG[which][0])) * (1 - soft(ramp(d.t, DRAG[which][1] + .1, DRAG[which][1] + .25)));
    if (show > 0) { const [x, y] = grips[which], text = which ? [`${(d.curve[which * 2 - 2] * d.length).toFixed(1)} s`, `${Math.round(d.curve[which * 2 - 1] * 100)}%`] : [`${d.length.toFixed(1)} s`]; g.save(); g.globalAlpha = show; const w = which ? 156 : 88, bx = which === 1 ? x + 34 : which ? x - w - 34 : x + 34, by = which === 1 ? y - 58 : y + 14; round(bx, by, w, 44, 10); g.fillStyle = "#f4f3ef"; g.fill(); say(text[0], bx + 16, by + 30, 22, "#111216", { weight: 600 }); if (which) say(text[1], bx + w - 16, by + 30, 22, "#3f4046", { weight: 600, align: "right" }); g.restore(); }
  }
}

// ---------------------------------------------------------------- the lens

const glass = new OffscreenCanvas(W, H), low = new OffscreenCanvas(3840, 2160), high = new OffscreenCanvas(3840, 2160), lowG = low.getContext("2d"), highG = high.getContext("2d");
const lens = stage.shader(glass, `
    uniform sampler2D low, high; uniform vec3 eye, right, up, ahead, view; uniform vec2 size, lamp; uniform float focus, open, raise, k, turn, dusk, t, seed;
    vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    // Where a ray meets a plane parallel to the board. The board's y runs down.
    vec2 meet(vec3 o, vec3 d, float h) { vec3 p = o + d * ((h - o.z) / d.z); return vec2(p.x, -p.y); }
    void main() {
      vec2 px = vec2(2. * k / 1920.), s = (at - .5) * vec2(1920., -1080.) * px; vec3 mid = ahead + right * s.x + up * s.y, sum = vec3(0.);
      vec2 a = meet(eye, mid, 0.), bx = meet(eye, mid + right * px.x, 0.) - a, by = meet(eye, mid + up * px.y, 0.) - a; vec3 sharp = eye + mid * focus;
      float fine = min(length(bx), length(by)), wide = max(length(bx), length(by));
      float blur = length(meet(eye + right * open, sharp - eye - right * open, 0.) - a), lod = log2(max(max(fine, wide * .3), blur * .24) * view.z), lodUp = log2(max(max(fine, wide * .3), length(meet(eye + right * open, sharp - eye - right * open, raise) - meet(eye, mid, raise)) * .24) * view.z);
      for (int i = 0; i < 40; i++) {
        float f = (float(i) + .5) / 40., r = sqrt(f) * open, w = float(i) * 2.39996 + turn; vec2 j = (vec2(fract(float(i) * .7549 + turn * .37), fract(float(i) * .5698 + turn * .21)) - .5) * px;
        vec3 o = eye + (right * cos(w) + up * sin(w)) * r, d = eye + (mid + right * j.x + up * j.y) * focus - o; vec3 c = vec3(0.);
        if (d.z < -.0001) {
          vec2 p = meet(o, d, 0.), q = meet(o, d, raise), e = step(vec2(0.), p) * step(p, size); vec4 b = textureLod(low, (p - view.xy) * view.z / vec2(3840., 2160.), max(0., lod));
          // One lamp hangs over the board; far from it the light of the board itself is lost too.
          float d2 = length((p - lamp) / vec2(1., .82)), fall = exp(-d2 * d2 / (dusk * dusk)); c = lin(b.rgb) * mix(.2, 1., fall) * 1.12; c += vec3(.011, .0115, .013) * fall * b.a;
          float shade = textureLod(high, (p - vec2(raise * .5, -raise * .1 + raise * .6) - view.xy) * view.z / vec2(3840., 2160.), max(3.2, log2(raise * view.z * .5 + 1.))).a; c *= 1. - .6 * shade * step(.5, raise);
          vec4 h = textureLod(high, (q - view.xy) * view.z / vec2(3840., 2160.), max(0., lodUp)); c = mix(c, lin(h.rgb / max(h.a, .001)) * mix(.25, 1.08, fall), h.a);
        }
        // Bright things stay bright out of focus, so that they open into discs.
        sum += c * (1. + 1.3 * smoothstep(.45, 1., max(c.r, max(c.g, c.b))) * smoothstep(1.5, 9., blur / fine));
      }
      vec3 c = sum / 40.;
      vec2 ghost = (a - view.xy) * view.z / vec2(3840., 2160.); if (mid.z < -.0001) c += .05 * lin(textureLod(low, ghost, 6.5).rgb) + .035 * lin(textureLod(low, ghost, 5.).rgb);
      // Dust in the air between the lens and the board.
      for (int i = 0; i < 16; i++) { float n = float(i); vec3 q = vec3(hash(vec2(n, 1.)) - .5, hash(vec2(n, 2.)) - .5, .25 + .7 * hash(vec2(n, 3.))); q.xy += .02 * vec2(sin(t * .3 + n), cos(t * .23 + n * 2.)); float z = q.z * focus, x = q.x * 2. * k * z, y = q.y * 1.2 * k * z, rad = open * abs(z - focus) / focus / z / px.x + 1.2; float dist = length((s - vec2(x, y) / z) / px); c += vec3(1., .95, .88) * .3 * smoothstep(rad * 1.25 + .8, rad * .55, dist) / (rad * rad); }
      c *= 1. - .3 * dot(at - .5, at - .5); float m = max(c.r, max(c.g, c.b)); if (m > .7) c *= (.7 + .3 * (1. - exp(-(m - .7) / .45))) / m; colour = vec4(pow(max(c, 0.), vec3(1. / 2.2)) + (hash(at * 1931. + seed) - .5) * .014, 1);
    }`);

function shoot(d, t, { at: [x, y], away, yaw = 0, pitch = 0, roll = 0, focus, open = 0, k = .3, lamp, dusk = 760 }) {
  const rad = Math.PI / 180, cy = Math.cos(yaw * rad), sy = Math.sin(yaw * rad), cp = Math.cos(pitch * rad), sp = Math.sin(pitch * rad), n = [sy * cp, sp, cy * cp], eye = [x + n[0] * away, -y + n[1] * away, n[2] * away], ahead = n.map((v) => -v);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); }, r0 = unit(cross(ahead, [0, 1, 0])), u0 = cross(r0, ahead), c = Math.cos(roll * rad), s = Math.sin(roll * rad), right = r0.map((v, i) => v * c + u0[i] * s), up = u0.map((v, i) => v * c - r0[i] * s);
  const far = (focus[0] - eye[0]) * ahead[0] + (-focus[1] - eye[1]) * ahead[1] + (0 - eye[2]) * ahead[2];
  // How much of the board can be seen, and so how large to draw it.
  let left = BW, top = BH, end = 0, foot = 0; for (const [sx, sy2] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const dir = ahead.map((v, i) => v + right[i] * sx * k * 1.03 + up[i] * sy2 * k * 1.03 * H / W); if (dir[2] > -.02) { left = 0; top = 0; end = BW; foot = BH; break; } const l = -eye[2] / dir[2], px = eye[0] + dir[0] * l, py = -(eye[1] + dir[1] * l); left = Math.min(left, px); end = Math.max(end, px); top = Math.min(top, py); foot = Math.max(foot, py); }
  const room = 30 + open * 1.2; left = Math.max(-4, left - room); top = Math.max(-4, top - room); end = Math.min(BW + 4, end + room); foot = Math.min(BH + 4, foot + room); const scale = Math.min(3840 / (end - left), 2160 / (foot - top), 7);
  const press = soft(ramp(d.t, GO - .1, GO)) * (1 - .55 * soft(ramp(d.t, GO + .28, GO + .5)));
  for (const [ctx, draw] of [[lowG, board], [highG, raised]]) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, 3840, 2160); ctx.setTransform(scale, 0, 0, scale, -left * scale, -top * scale); g = ctx; draw(d); }
  lens({ low, high, eye, right, up, ahead, view: [left, top, scale], size: [BW, BH], lamp: lamp ?? focus, focus: far, open, raise: mix(16, 3, press), k, turn: (t * stage.fps % 1) * 5.1, dusk, t, seed: seed(t) });
}
const small = new OffscreenCanvas(960, 540), large = new OffscreenCanvas(W, H), little = stage.shader(small, SET), kitchen = stage.shader(large, SET);

// ---------------------------------------------------------------- the shots

const SHOTS = [
  { from: 0, to: 4.2, look: (p, t) => { const f = [250, mix(416, 491, soft(ramp(t, 2.5, 3.3)))]; return { at: [mix(250, 246, p), mix(425, 476, soft(p))], away: mix(1150, 1040, p), yaw: mix(-34, -27, p), pitch: -24, roll: mix(-7, -5, p), k: .22, focus: f, open: 30, dusk: 420 }; } },
  { from: 4.2, to: 7.2, look: (p, t) => ({ at: [mix(870, 890, p), mix(545, 520, p)], away: mix(3100, 2860, late(p, 2)), yaw: mix(15, 9, p), pitch: mix(-31, -25, p), roll: mix(3, 2, p), k: .33, focus: [mix(700, 830, p), 470], open: 22, lamp: [mix(-300, 830, soft(p * 1.6)), 430], dusk: 1150 }) },
  { from: 7.2, to: 9, words: "Draw the fade." },
  { from: 9, to: 11.75, look: (p, t) => { const x = mix(840, 985, soft(ramp(t, 9.7, 11.5))); return { at: [x + 10, mix(238, 230, p)], away: mix(1000, 900, p), yaw: mix(24, 17, p), pitch: -27, roll: 4, k: .22, focus: [at(desk(t), 1, 1)[0], 176], open: 24, dusk: 430 }; } },
  { from: 11.75, to: 16.2, look: (p, t) => { const s = soft(ramp(t, 13.5, 14.4)), d = desk(t); return { at: mix([735, 425], [830, 300], s), away: mix(1290, 1210, p), yaw: mix(-27, -13, soft(p)), pitch: mix(-28, -21, p), roll: mix(-5, -2, p), k: .24, focus: mix(at(d, d.curve[0], d.curve[1]), at(d, d.curve[2], d.curve[3]), s), open: mix(26, 18, p), dusk: 560 }; } },
  { from: 16.2, to: 19.2, look: (p, t) => ({ at: [mix(826, 850, p), mix(806, 822, p)], away: mix(1640, 1540, p), yaw: mix(25, 17, p), pitch: -29, roll: 4, k: .24, focus: [mix(800, 960, soft(p)), 810], open: 22, dusk: 600 }) },
  { from: 19.2, to: 20.8, words: "Press go." },
  { from: 20.8, to: 23.3, look: (p, t) => ({ at: [mix(1500, 1490, p), mix(872, 880, p)], away: mix(1010, 830, late(p, 2)), yaw: mix(-30, -22, p), pitch: -34, roll: mix(-6, -4, p), k: .24, focus: [mix(1400, 1420, p), 890], open: 26, dusk: 480 }) },
  { from: 23.3, to: 29.2, set: true },
  { from: 29.2, to: 31.4, look: (p, t) => ({ at: [mix(420, 560, soft(p)), mix(560, 540, p)], away: mix(1750, 2350, soft(p)), yaw: mix(-24, -14, p), pitch: -26, roll: mix(-4, -2, p), k: .3, focus: [mix(260, 420, p), 500], open: 24, dusk: mix(700, 1000, p) }) },
  { from: 31.4, to: 34, words: "Fades, drawn by hand.", last: true },
];

// A line of words comes up like a lamp, from its first letter to its last, on the very curve of the film.
function line(text, s, last) {
  film.fillStyle = "#000"; film.fillRect(0, 0, W, H); film.font = `600 104px ${BIG}`; film.letterSpacing = "-2.9px"; film.textBaseline = "alphabetic"; const w = film.measureText(text).width - 2.9, x = W / 2 - w / 2; let k = 0; const curve = desk(20).curve;
  stage.says(text, () => { [...text].forEach((c, i) => { const v = level(curve, ramp(s, .05 + i * .022, .75 + i * .022)); k = film.measureText(text.slice(0, i + 1)).width - film.measureText(c).width; if (v <= 0) return; const [r, gg, b] = warm(mix(1500, 6000, v ** .5)); film.fillStyle = `rgb(${r} ${gg} ${b} / ${v})`; film.fillText(c, x + k, H / 2 + 36); }); });
}

// One grain for all the pictures that make a frame: it keeps the dark from breaking into blocks.
const seed = (t) => Math.floor(t * stage.fps + .01) % 251 * .173;
// Each of the pictures that make one frame looks past the pixels by another fraction, which smooths every edge.
const nudge = (t, w, h) => { const n = Math.round((t * stage.fps % 1) * 97); return [((n * .7549) % 1 - .5) / w, ((n * .5698) % 1 - .5) / h]; };

stage.draw(async (t) => {
  await Promise.all([document.fonts.load(`500 20px ${SANS}`), document.fonts.load(`600 20px ${SANS}`), document.fonts.load(`600 40px ${BIG}`)]);
  const now = Math.floor(t * stage.fps + .01) / stage.fps, shot = SHOTS.find((s) => now >= s.from && now < s.to) ?? SHOTS.at(-1), d = desk(now), p = (t - shot.from) / (shot.to - shot.from);
  film.setTransform(1, 0, 0, 1, 0, 0);
  if (shot.words) return line(shot.words, t - shot.from, shot.last);
  if (shot.set) {
    const e = desk(t); kitchen({ on: e.lit, bulb: 1, t, nudge: nudge(t, W, H), seed: seed(t) }); const grow = 1 + .035 * p; film.drawImage(large, W / 2 - W / 2 * grow, H / 2 - H / 2 * grow, W * grow, H * grow);
    // The same curve, and how far along it we are.
    const x = 96, y = 832, w = 460, h = 132, X = (s) => x + w * s, Y = (v) => y + h * (1 - v), c = e.curve; const veil = film.createLinearGradient(0, 700, 0, H); veil.addColorStop(0, "rgb(4 4 6 / 0)"); veil.addColorStop(1, "rgb(4 4 6 / .72)"); film.fillStyle = veil; film.fillRect(0, 700, W, H - 700);
    film.lineWidth = 2.5; const path = new Path2D(`M${X(0)} ${Y(0)}C${X(c[0])} ${Y(c[1])} ${X(c[2])} ${Y(c[3])} ${X(1)} ${Y(1)}`); film.strokeStyle = "rgb(255 255 255 / .35)"; film.stroke(path); const u = e.time / e.length; film.save(); film.beginPath(); film.rect(0, 0, X(u), H); film.clip(); film.strokeStyle = "#fff"; film.lineWidth = 3.5; film.stroke(path); film.restore(); film.fillStyle = "#fff"; film.beginPath(); film.arc(X(u), Y(e.on), 8, 0, TAU); film.fill();
    g = film; const k = desk(now); say(`${k.time.toFixed(1)} s`, W - 250, 964, 44, "#fff", { weight: 600, family: BIG, align: "right" }); say(`${Math.round(k.on * 100)}%`, W - 96, 964, 44, "#fff", { weight: 600, family: BIG, align: "right" }); return;
  }
  // The set in the corner of the board, only where the board is seen.
  little({ on: d.lit, bulb: d.bulb, t: now, nudge: nudge(t, 960, 540), seed: seed(t) }); shoot(d, t, shot.look(clamp(p), t)); film.drawImage(glass, 0, 0);
});
