const el = (id) => document.getElementById(id), sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d");
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x, TAU = Math.PI * 2;
const soft = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); }, out = (x) => 1 - (1 - clamp(x)) ** 4;
const part = (t, a, b, ease = soft) => ease((t - a) / (b - a));
const INK = "#1d2421", RED = "#d8301f";

// ---- The object. One unit is 8 mm, and every gap on its face is one unit. ----
const U = 8, W = 12, H = 16, D = 3, R = 2.25;
const HOLES = { x: -2.75, y: 4.75 }, DIAL = { x: 2.75, y: 4.75 }, SCREEN = { x: 0, y: .25, w: 10, h: 2.5 }, KEY = { x: 0, y: -4.5, w: 10, h: 5 };
const SLIP = { w: 10, h: 3.25 }, FIRST = H / 2 + 1 + SLIP.h / 2, PITCH = SLIP.h + 1;
// What is inside, from the front to the back: [name, how many, where it starts and ends in depth].
const PARTS = [["key", 1, 2.1, .9], ["dial", 1, 2.5, 1.1], ["front", 1, 1.5, 1], ["screen", 1, .9, .55], ["brain", 1, .5, -.05], ["voice", 1, -.1, -.9], ["battery", 1, -.3, -1.2], ["doubt", 0, 0, -.9], ["the rest", 1, 1, -1.5]];
const BETWEEN = 2, LONG = PARTS.reduce((sum, [, , a, b]) => sum + a - b, 0) + BETWEEN * (PARTS.length - 1);
let edge = LONG / 2; const PULLED = PARTS.map(([, , a, b]) => { const by = edge - a, middle = by + (a + b) / 2; edge -= a - b + BETWEEN; return { by, middle }; });

// ---- Six kinds of no. A curve is how high the voice is, in semitones; it is drawn on the screen and it is what one hears. ----
const plain = (p) => 3 - 9 * p * p;
const NOES = [
  { name: "plain", says: [[0, .34, plain]] },
  { name: "kind", says: [[0, .62, (p) => 1 + 6 * Math.sin(Math.PI * Math.min(1, p * 1.15)) - 3 * p]] },
  { name: "long", says: [[0, .95, (p) => 5 - 13 * p + 1.2 * Math.sin(p * 9)]] },
  { name: "late", says: [[.42, .34, plain]] },
  { name: "twice", says: [[0, .24, plain], [.34, .3, (p) => plain(p) - 2]] },
  { name: "yes", says: [[0, .34, plain]] },
];

// ---- When. 120 beats a minute: a beat is .5 s, and every cut and every stop is on one. ----
const AT = { card: 5, front: 6.5, side: 8, back: 9.5, again: 12, open: 13, not: 15.5, shut: 17, gaps: 19, dial: 22.5, monday: 31.5, cards: 37.5, off: 39, night: 41.5 };
const NEXT = (k) => AT.dial + k * 1.5;                                    // when the dial goes to its next kind
const ASKED = ["do you have\na minute?", "quick call?", "did you get\nmy email?", "free on\nsaturday?", "can it pop\nmore?", "one tiny\nchange?", "bigger\nlogo?", "are you\nangry?", "are you\na robot?", "switch off?"];
const KINDS = [0, 1, 4, 2, 0, 0, 0, 0];                                  // for the eight of monday
const SLIPS = [0, 1, 2, 3, 4, 4.5, 5, 5.5].map((at) => AT.monday + at), LASTS = (i) => (SLIPS[i + 1] ?? AT.cards) - SLIPS[i];   // the last four come twice as fast
const SAID = [{ at: 2.5, kind: 0 }, ...[0, 1, 2, 3, 4].map((kind) => ({ at: NEXT(kind) + .25, kind, named: true })), { at: AT.dial + 8, kind: 5, named: true },
  ...KINDS.map((kind, i) => ({ at: SLIPS[i] + LASTS(i) / 4, kind })), { at: AT.off + 1.25, kind: 0 }, { at: AT.night + 1.5, kind: 0 }];
const TURNS = [[0, 0], ...[1, 2, 3, 4, 5].map((k) => [NEXT(k), k]), [AT.monday, 0], ...KINDS.map((k, i) => [SLIPS[i], k]), [AT.cards, 0]];
const dial = (t) => { const i = TURNS.findLastIndex(([at]) => t >= at); return mix(TURNS[Math.max(0, i - 1)][1], TURNS[i][1], t < AT.monday || t > AT.monday + .5 ? part(t, TURNS[i][0], TURNS[i][0] + .13) : 1); };
const angle = (k) => (125 - 50 * k + 0) * Math.PI / 180;                // from straight up, to the left
const FRESH = [0, AT.dial, AT.monday, AT.off, AT.night + .5];             // here the screen is wiped
const press = (t) => SAID.reduce((most, { at, kind }) => { const long = NOES[kind].says.at(-1), up = at + Math.max(.16, long[0] + long[1] * .6); return Math.max(most, Math.min(part(t, at - .07, at), 1 - part(t, up, up + .16))); }, 0);

// ---- The camera: always square on. It slides, comes nearer, or the object turns a quarter. ----
function shot(t) {
  if (t < AT.card) return { y: stage.keys(t, [[.5, 16.2], [2, -1, soft], [3, -1], [4, -FIRST - 5.5, soft]]), zoom: 75, slips: [[0, stage.keys(t, [[.5, 16.2], [2, 0, soft], [3, 0], [4, -FIRST - 5.5, soft]])]] };
  if (t < AT.front) return null;
  if (t < AT.dial) return { y: 0, zoom: mix(42, 58, part(t, AT.gaps, AT.gaps + 1)) * mix(1, 40 / 42, part(t, AT.again, AT.open) * (1 - part(t, AT.shut, AT.shut + 1))), lit: part(t, AT.front, AT.front + 1, (x) => clamp(x)),
    turn: .25 * (part(t, AT.side, AT.side + 1) + part(t, AT.back, AT.back + 1) - part(t, AT.again, AT.again + 1) - part(t, AT.shut + 1, AT.gaps)), apart: part(t, AT.open, AT.open + 1) * (1 - part(t, AT.shut, AT.shut + 1)) };
  if (t < AT.monday) return { y: 2.4, zoom: 96 };
  if (t < AT.cards) {
    const n = SLIPS.findLastIndex((at) => t >= at), k = n + part(t, SLIPS[n], SLIPS[n] + LASTS(n) / 2);
    const place = (j) => j >= 0 ? FIRST + j * PITCH : j <= -1 ? -FIRST + (j + 1) * PITCH : mix(FIRST, -FIRST, -j);
    return { y: 0, zoom: 32, slips: KINDS.map((_, i) => [i + 1, place(i - k)]).filter(([, y]) => Math.abs(y) < 20) };
  }
  if (t < AT.off) return null;
  return { y: 0, zoom: 32 * 1.2, slips: [[9, stage.keys(t, [[AT.off + 1, FIRST], [AT.off + 1.5, -FIRST, soft]])]], day: 1 - part(t, AT.night, AT.night + .12) };
}

// ---- What is printed: on the face, on the side and the back, on the slips. ----
const type = (g, size, weight = 500) => { g.font = `${weight} ${size}px "Avenir Next"`; g.textBaseline = "alphabetic"; };
const PX = 120, face = sheet(W * PX, H * PX), rear = sheet(W * PX, H * PX), slips = sheet(SLIP.w * 2 * 80, SLIP.h * 10 * 80), glass = sheet(1200, 300), ground = sheet(960, 540), marks = el("marks").getContext("2d");
function print() {
  let g = face; const X = (x) => (x + W / 2) * PX, Y = (y) => (H / 2 - y) * PX;
  g.strokeStyle = g.fillStyle = "#000"; g.lineWidth = 5; g.beginPath(); g.arc(X(DIAL.x), Y(DIAL.y), R * PX - 2.5, 0, TAU); g.stroke();
  type(g, 40); g.textAlign = "center"; for (let k = 0; k < 6; k++) g.fillText(k + 1, X(DIAL.x - Math.sin(angle(k)) * 1.86), Y(DIAL.y + Math.cos(angle(k)) * 1.86) + 14);
  type(g, 66); g.textAlign = "left"; g.fillText("no.", X(-4.5), Y(-6.55));
  // The back and the side share a sheet: the side is the strip on its left.
  g = rear; g.fillStyle = "#000"; type(g, 36); g.textAlign = "center"; ["loud", "louder"].forEach((word, i) => g.fillText(word, 1.75 * PX, (i ? 5.35 : 1.75) * PX));
  type(g, 44); g.textAlign = "left"; ["nay", "model 1", "", "says no.", "made on a tuesday.", "do not open.", "no, really."].forEach((line, i) => g.fillText(line, 4.25 * PX, (8.4 + i * .6) * PX));
  // Every slip twice: as it goes in, and with its answer.
  ASKED.forEach((asked, i) => [0, 1].forEach((done) => { const g = slips, x = done * SLIP.w * 80, y = i * SLIP.h * 80; g.fillStyle = "#fbfaf5"; g.fillRect(x, y, SLIP.w * 80, SLIP.h * 80);
    g.fillStyle = INK; type(g, 72); const lines = asked.split("\n"); lines.forEach((line, k) => g.fillText(line, x + 60, y + 94 + k * 86));
    if (done) { g.fillStyle = RED; type(g, 156, 700); g.textAlign = "right"; g.fillText("no.", x + SLIP.w * 80 - 56, y + SLIP.h * 80 - 58); g.textAlign = "left"; } }));
}
function screen(t) {
  const g = glass, since = FRESH.findLast((at) => t >= at), i = SAID.findLastIndex(({ at }) => t >= at - .01 && at >= since), k = Math.round(dial(t)), last = SAID[i], fresh = last && last.kind === k && !(last.named && TURNS.some(([at]) => at > last.at && at <= t)), kind = NOES[k];
  const named = t >= AT.dial && t < AT.monday, x0 = 520, X = (s) => x0 + s * 600, Y = (semis) => 165 - semis * 12;
  g.fillStyle = "#07100e"; g.fillRect(0, 0, 1200, 300); g.fillStyle = "#ffe9a8";
  type(g, 84); g.fillText(named ? `${k + 1}  ${kind.name}` : fresh ? "no." : "", 64, 178);
  g.globalAlpha = .4; for (let s = 0; s <= 1.0001; s += .1) g.fillRect(X(s) - 2, 236, 4, 14); g.globalAlpha = 1;
  if (!fresh) return;
  g.strokeStyle = "#ffe9a8"; g.lineWidth = 9; g.lineCap = "round"; const now = t - last.at;
  for (const [from, long, curve] of kind.says) { if (now <= from) continue; const p = clamp((now - from) / long); g.beginPath(); for (let q = 0; q <= 60; q++) g.lineTo(X(from + long * p * q / 60), Y(curve(p * q / 60))); g.stroke(); }
}
// The shadows on the wall behind, soft and to the lower right.
function wall(view) {
  const g = ground; g.shadowColor = "transparent"; g.fillStyle = "#eceeea"; g.fillRect(0, 0, 960, 540); if (!view) return;
  const z = view.zoom / 2, cast = (x, y, w, h, near = 1) => { for (const [dx, dy, blur, dark] of [[.25, .4, .7, .22], [1, 1.7, 3.2, .2]]) { g.shadowColor = `rgb(40 52 48 / ${dark * near})`; g.shadowBlur = blur * z; g.shadowOffsetX = 3000 + dx * z; g.shadowOffsetY = dy * z; g.fillStyle = "#000";
    g.beginPath(); g.roundRect(480 + (x - w / 2) * z - 3000, 270 - (y - view.y + h / 2) * z, w * z, h * z, .6 * z); g.fill(); } };
  for (const [, y] of view.slips ?? []) cast(0, y, SLIP.w, SLIP.h, .7);
  const a = (view.turn ?? 0) * TAU, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), e = view.apart ?? 0;
  if (!e) return cast(0, 0, W * c + D * s, H);
  PARTS.forEach(([name, many, z0, z1], i) => { if (!many) return; const by = PULLED[i].by * e, tall = { key: [KEY.y, 5], dial: [DIAL.y, 2.9], screen: [.25, 2.5], brain: [0, 6], voice: [4.75, 4.4], battery: [-3, 7] }[name] ?? [0, H]; cast(-(by + (z0 + z1) / 2), tall[0], z0 - z1, tall[1], i > 2 && i < 8 ? e : 1); });
}

// ---- The film: the object as solids, looked at along parallel lines, so nothing is ever askew. ----
const film = stage.shader(el("film"), `
    uniform vec4 cam, pull, pulled, slipA, slipB, rowA, rowB; uniform vec2 turn; uniform float press, knob, apart, day, lit, spill; uniform sampler2D face, rear, paper, glass, ground;
    float flat2(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
    float raise(float d, float z, float z0, float z1, float r) { vec2 w = vec2(d, abs(z - (z0 + z1) * .5) - (z1 - z0) * .5) + r; return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - r; }
    float slipY(float y) { vec4 a = abs(y - slipA), b = abs(y - slipB), m = min(a, b); return min(min(m.x, m.y), min(m.z, m.w)); }
    void put(inout vec2 best, float d, float id) { if (d < best.x) best = vec2(d, id); }
    vec2 map(vec3 p) {
      vec2 best = vec2(1e3, 0.);
      float whole = flat2(p.xy, vec2(6, 8), .9);
      // The shell, with a switch on its side and four screws at the back.
      float z = p.z - pulled.w, shell = raise(whole, z, -1.5, 1., .13);
      if (shell < .6) {
        float dent = max(flat2(vec2(z + .25, p.y - 4.75), vec2(.36, 1.1), .36), 5.75 - p.x); shell = max(shell, -dent);
        vec2 c = abs(p.xy) - vec2(5, 7); float screw = length(c) - .34; shell = max(shell, -max(screw, z + 1.4)); shell = max(shell, -max(flat2(c, vec2(.24, .045), .01), z + 1.3));
        put(best, raise(length(vec2(z + .25, p.y - 4.35)) - .3, p.x, 5.5, 5.95, .06), 3.);
      }
      put(best, shell, 1.);
      // The front: holes, a hole for the dial, one for the key, and a bed for the screen.
      z = p.z - pull.z; float front = raise(whole, z, 1., 1.5, .13);
      if (front < .8) {
        vec2 h = p.xy - vec2(${HOLES.x}, ${HOLES.y}); float every = ${((4.5 - .34) / 7).toFixed(5)}; h -= (clamp(floor(h / every + 4.), 0., 7.) - 3.5) * every;
        front = max(front, -max(length(h) - .17, 1.12 - z));
        front = max(front, -(length(p.xy - vec2(${DIAL.x}, ${DIAL.y})) - 1.5));
        front = max(front, -flat2(p.xy - vec2(0, ${KEY.y}), vec2(5, 2.5), .45));
        front = max(front, -max(flat2(p.xy - vec2(0, ${SCREEN.y}), vec2(5, 1.25), .3), 1.4 - z));
      }
      put(best, front, 2.);
      // The key gives way under a finger that is not there.
      z = p.z - pull.x + press * .5; vec2 k = p.xy - vec2(0, ${KEY.y}); float bowl = 1. - clamp(dot(k / vec2(5, 2.5), k / vec2(5, 2.5)), 0., 1.); if (z > 1.4) z += .2 * bowl * bowl;
      put(best, raise(flat2(k, vec2(4.9, 2.4), .4), z, .9, 2.1, .17) * .9, 3.);
      z = p.z - pull.y; vec2 d = p.xy - vec2(${DIAL.x}, ${DIAL.y}); float r = length(d);
      put(best, raise(r - 1.42 + (z < 2.3 ? .024 + .018 * cos(atan(d.y, d.x) * 48.) : 0.), z, 1.1, 2.5, .1) * .85, 4.);
      if (slipY(p.y) < 50.) put(best, raise(max(abs(p.x) - 5., slipY(p.y) - ${SLIP.h / 2}), p.z, -.03, .03, .01), 9.);
      if (apart > 0.) {
        put(best, raise(flat2(p.xy - vec2(0, .25), vec2(5, 1.25), .1), p.z - pull.w, .55, .9, .05), 5.);
        z = p.z - pulled.x; put(best, raise(flat2(p.xy, vec2(4, 3), .1), z, -.05, .15, .02), 6.);
        put(best, raise(flat2(vec2(p.x, abs(p.y - .2) - 1.3), vec2(1, .7), .05), z, .1, .5, .03), 7.); put(best, raise(flat2(p.xy - vec2(0, -2.4), vec2(1, .25), .05), z, .1, .36, .03), 7.);
        z = p.z - pulled.y; r = length(p.xy - vec2(${HOLES.x}, ${HOLES.y})); put(best, raise(r - 2.2, z, -.3, -.1, .04), 7.); put(best, raise(r - 1.75 + (-.3 - z) * 1.6, z, -.66, -.28, .02) * .6, 7.); put(best, raise(r - 1.05, z, -.9, -.6, .05), 7.);
        z = p.z - pulled.z + .75; r = length(vec2(p.x, z)); put(best, raise(r - .45, p.y, -6.3, .2, .08), 8.); put(best, raise(r - .17, p.y, 0., .5, .04), 7.);
      }
      return best;
    }
    vec3 toWorld(vec3 v) { return vec3(v.x * turn.x - v.z * turn.y, v.y, v.x * turn.y + v.z * turn.x); }
    vec3 toThing(vec3 v) { return vec3(v.x * turn.x + v.z * turn.y, v.y, -v.x * turn.y + v.z * turn.x); }
    float grain(vec2 p) { p = fract(p * vec2(.1031, .1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
    vec4 look(vec2 px) {
      vec2 w = vec2(px.x - 960., 540. - px.y) / cam.z + cam.xy; const float near = 7.;
      vec3 from = toThing(vec3(w, near)), way = toThing(vec3(0, 0, -1)), p; float s = 0.; vec2 hit = vec2(1e3, 0);
      for (int i = 0; i < 220; i++) { p = from + way * s; hit = map(p); if (hit.x < .0015 || s > 15.) break; s += hit.x * .95; }
      if (hit.x > .02) return vec4(0);
      const vec2 e = vec2(.004, -.004); vec3 n = normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x), nw = toWorld(n);
      float id = hit.y, ink = 0., gloss = .25; vec3 c = vec3(.46, .60, .50), glow = vec3(0);
      if (id == 2. || id == 1.) {
        if (id == 2. && n.z > .9) ink = texture(face, vec2((p.x + 6.) / 12., (8. - p.y) / 16.)).a * step(1.4 + pull.z, p.z);
        if (id == 1. && n.z < -.9) { if (abs(p.x) < 2.75) ink = texture(rear, vec2((-p.x + 6.) / 12., (8. - p.y) / 16.)).a; }
        if (id == 1. && n.x > .9) ink = texture(rear, vec2((1.5 - (p.z - pulled.w)) / 12. + .0, (8. - p.y) / 16.)).a;
        if (id == 1. && n.z < -.8 && length(abs(p.xy) - vec2(5, 7)) < .34) { c = vec3(.45); gloss = .8; }
        if (id == 2. && flat2(p.xy - vec2(0, ${SCREEN.y}), vec2(5, 1.25), .3) < 0. && n.z > .9) { c = vec3(.012); gloss = 1.; glow = pow(texture(glass, vec2((p.x + 5.) / 10., (1.25 - p.y + ${SCREEN.y}) / 2.5)).rgb, vec3(2.2)); }
        if (id == 2. && p.z - pull.z < 1.35 && n.z > .5) c *= .15;
      } else if (id == 3.) { c = vec3(.66, .045, .022); gloss = .5; if (n.z > .7) ink = -texture(face, vec2((p.x + 6.) / 12., (8. - p.y) / 16.)).a; }
      else if (id == 4.) { c = vec3(.022, .026, .025); gloss = .7; vec2 d = p.xy - vec2(${DIAL.x}, ${DIAL.y}); vec2 u = vec2(-sin(knob), cos(knob)); float a = dot(d, u), b = dot(d, vec2(u.y, -u.x)); if (n.z > .7) ink = -smoothstep(.065, .05, abs(b)) * step(.55, a) * step(a, 1.28); }
      else if (id == 5.) { c = vec3(.015); gloss = 1.; } else if (id == 6.) { c = vec3(.03, .10, .20); gloss = .5; } else if (id == 7.) { c = vec3(.20); gloss = .8; }
      else if (id == 8.) { c = p.y > -1.6 ? vec3(.03) : vec3(.80, .52, .05); gloss = .8; }
      else if (id == 9.) { vec4 a = abs(p.y - slipA), b = abs(p.y - slipB); float far = 1e3, row = 0., mid = 0.;
        for (int i = 0; i < 4; i++) { if (a[i] < far) { far = a[i]; row = rowA[i]; mid = slipA[i]; } if (b[i] < far) { far = b[i]; row = rowB[i]; mid = slipB[i]; } }
        c = pow(texture(paper, vec2(((p.x + 5.) / 10. + (mid < -.01 ? 1. : 0.)) * .5, (row + (mid - p.y) / ${SLIP.h} + .5) / 10.)).rgb, vec3(2.2)); gloss = 0.; }
      c = ink > 0. ? mix(c, vec3(.018, .025, .022), ink) : mix(c, vec3(.92, .9, .84), -ink);
      // One big lamp at the upper left, and a white room around.
      vec3 lampW = normalize(vec3(-.62, .85, 1.05)), lamp = toThing(lampW); float shade = 1., q = .05;
      for (int i = 0; i < 26; i++) { float h = map(p + n * .012 + lamp * q).x; shade = min(shade, .5 + .5 * h / (.16 * q + .01)); if (shade < 0.) break; q += clamp(h, .03, .5); if (q > 5.) break; }
      shade = clamp(shade, 0., 1.); shade = shade * shade * (3. - 2. * shade);
      float open = 0.; for (int i = 1; i < 5; i++) { float h = .09 * float(i * i); open += (h - map(p + n * h).x) / h * .25; } open = clamp(1. - open * .8, 0., 1.);
      float d = max(dot(nw, lampW), 0.), sky = .5 + .5 * nw.y; vec3 r = reflect(vec3(0, 0, -1), nw);
      float box = smoothstep(.62, .92, dot(r, normalize(vec3(-.55, .8, .35)))) + .35 * smoothstep(.75, .95, dot(r, normalize(vec3(.9, .1, .2))));
      float dark = mix(.05, 1., smoothstep(-1.5, 1.5, lit * 22. - 9. - (w.x * .7 - w.y * .35) - 2.)), fall = 1. + .012 * dot(w, vec2(-.6, .8));
      vec3 light = c * (.30 * open * (.7 + .5 * sky) + 1.02 * d * shade * fall) + vec3(1) * box * gloss * .30 * open * (.3 + .7 * shade);
      if (id != 9.) light += vec3(1., .82, .42) * (c + .02) * spill * exp(-.8 * max(0., flat2(p.xy - vec2(0, ${SCREEN.y}), vec2(5, 1.25), .3)));
      if (id == 2. && c.r < .013 && ink == 0.) light += .012 * smoothstep(-.1, .1, w.x * .5 - w.y + 1.2) * day;
      return vec4(light * dark * mix(.022, 1., day) + glow * 1.15 * (.35 + .65 * dark), 1);
    }
    void main() {
      vec2 px = at * vec2(1920, 1080); vec4 seen = vec4(0);
      if (cam.w > 0.) { vec2 lo = vec2(960.) , w = vec2(px.x - 960., 540. - px.y) / cam.z + cam.xy;
        if (abs(w.x) < cam.w && (abs(w.y) < 8.1 || slipY(w.y) < 1.8)) for (int i = 0; i < 4; i++) seen += look(px + (vec2(i & 1, i >> 1) - .5) * .5 + vec2(.0)) * .25; }
      vec3 back = pow(texture(ground, at).rgb, vec3(2.2)) * mix(.006, 1., day); back *= 1. - .10 * smoothstep(.35, 1.1, length((at - .5) * vec2(1.5, 1.2)));
      vec3 c = pow(back * (1. - seen.a) + seen.rgb, vec3(1. / 2.2)); colour = vec4(c + (grain(px + 3.) + grain(px + 71.) - 1.) * 1.6 / 255., 1);
    }`);

// ---- Type: small, always in the same three places. ----
const say = (where, words, from, to, more = {}) => { const p = document.createElement("p"); p.className = where; el("type").append(p); const spans = words.map(([text, at]) => { const s = document.createElement("span"); s.textContent = text; p.append(s); return { s, at }; }); return Object.assign({ p, spans, from, to }, more); };
const one = (where, text, from, to, more) => say(where, [[text, from]], from, to, more);
const LINES = [
  say("card", [["nay.", AT.card], ["  a machine for saying no.", AT.card + .5]], AT.card, AT.front),
  one("aside", "the front.", AT.front + .25, AT.side + .25), one("size", `${W * U} × ${H * U} mm`, AT.front + .5, AT.side + .25),
  one("aside", "the side.", AT.side + .5, AT.back + .25), one("size", `${D * U} mm`, AT.side + .75, AT.back + .25),
  say("aside", [["the back.", AT.back + .5], ["\nnobody looks here.", AT.back + 1.25]], AT.back + .5, AT.again + .5),
  one("aside", "what is inside.", AT.open + 1, AT.not), one("aside", "what is not.", AT.not, AT.shut),
  say("aside", [[`every gap\nis ${U} mm.`, AT.gaps + 1], ["\nwe checked.", AT.gaps + 2.25]], AT.gaps + 1, AT.dial),
  one("aside", "six kinds\nof no.", AT.dial, AT.monday), ...["for every day.", "for family.", "for logos.", "for meetings.", "for sales calls."].map((use, k) => one("size", use, NEXT(k) + .25, NEXT(k + 1))), one("size", "also no.", AT.dial + 8.25, AT.monday),
  say("aside", [["an average\nmonday.", AT.monday], ["\nbefore lunch.", AT.monday + 4]], AT.monday, AT.cards),
  say("card", [["batteries: yes.", AT.cards], ["  manual: no.", AT.cards + .75]], AT.cards, AT.off),
  one("aside", "good night.", AT.night + .5, 99, { light: true }),
];
const NAMES = PARTS.map(([name, many], i) => one("part", `${name}\n${many}`, name === "doubt" ? AT.not : AT.open + 1 + (i > 7 ? 7 : i) * .125, AT.shut));
// The gaps on the face: where the middle of each is, and which way it is measured.
const GAPS = [[HOLES.x, 7.5, 0], [DIAL.x, 7.5, 0], [-5.5, 4.75, 1], [0, 4.75, 1], [5.5, 4.75, 1], [HOLES.x, 2, 0], [DIAL.x, 2, 0], [-5.5, .25, 1], [5.5, .25, 1], [-2.5, -1.5, 0], [2.5, -1.5, 0], [-5.5, -4.5, 1], [5.5, -4.5, 1], [-2.5, -7.5, 0], [2.5, -7.5, 0]];
const EIGHTS = GAPS.map((_, i) => one("eight", U, AT.gaps + 1 + i * .125, AT.dial));
function write(t, view) {
  for (const { p, spans, from, to, light } of [...LINES, ...NAMES, ...EIGHTS]) { const seen = t >= from && t < to; p.style.visibility = seen ? "visible" : "hidden"; if (seen) { spans.forEach(({ s, at }) => { s.style.opacity = t >= at ? 1 : 0; }); if (light) p.style.color = "#8d9691"; } }
  const g = marks; g.clearRect(0, 0, 1920, 1080); if (!view) return; g.strokeStyle = INK; g.lineWidth = 2; const z = view.zoom, line = (a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
  if (view.apart === 1) NAMES.forEach(({ p, from }, i) => { const x = Math.round(960 - PULLED[i].middle * z); p.style.left = `${x}px`; p.style.top = `${540 + 9.5 * z}px`; if (t >= from) line(x, 540 + 8.5 * z, x, 540 + 9.25 * z); });
  if (t >= AT.gaps + 1 && t < AT.dial) GAPS.forEach(([x, y, across], i) => { if (t < EIGHTS[i].from) return; const X = 960 + x * z, Y = 540 - y * z, h = z / 2, k = 9, { p } = EIGHTS[i];
    if (across) { line(X - h, Y, X + h, Y); line(X - h, Y - k, X - h, Y + k); line(X + h, Y - k, X + h, Y + k); p.style.left = `${X}px`; p.style.top = `${Y - 18}px`; }
    else { line(X, Y - h, X, Y + h); line(X - k, Y - h, X + k, Y - h); line(X - k, Y + h, X + k, Y + h); p.style.left = `${X + 20}px`; p.style.top = `${Y}px`; } });
}

print();
stage.draw((t) => {
  const view = shot(t); screen(t); wall(view); write(t, view);
  const a = (view?.turn ?? 0) * TAU, e = view?.apart ?? 0, by = PULLED.map((p) => p.by * e), s = [...(view?.slips ?? [])]; while (s.length < 8) s.push([0, 999]);
  film({ cam: [0, view?.y ?? 0, view?.zoom ?? 40, view ? (e ? LONG / 2 + 1 : 6.6) : 0], turn: [Math.cos(a), Math.sin(a)], press: press(t), knob: angle(dial(t)), apart: e, day: view?.day ?? 1, lit: view?.lit ?? 1, spill: t >= AT.night ? mix(.12, 1, part(t, AT.night + 1.48, AT.night + 1.55)) : 0,
    pull: [by[0], by[1], by[2], by[3]], pulled: [by[4], by[5], by[6], by[8]], slipA: s.slice(0, 4).map((x) => x[1]), slipB: s.slice(4).map((x) => x[1]), rowA: s.slice(0, 4).map((x) => x[0]), rowB: s.slice(4).map((x) => x[0]),
    face: face.canvas, rear: rear.canvas, paper: slips.canvas, glass: glass.canvas, ground: ground.canvas });
});
