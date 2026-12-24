// ---------------------------------------------------------------- the play

const END = 59, NAME = "ANNA";
// A page is a list of blocks. `do` is a direction, `say` is spoken (with `how`, if it matters), and each has the time
// at which the light finds it. What is said is lit word by word.
const PAGES = {
  A: [{ title: "A Few Words", at: .7 }, { sub: "a talk, in one act", at: .7 }, { gap: 3 }, { head: "Persons in the talk", at: 2.9 }, { cast: "ANNA", as: "who would rather be at home", at: 2.9 }, { cast: "A MICROPHONE", as: "", at: 2.9 }, { cast: "FORTY PEOPLE", as: "", at: 2.9 }],
  B: [{ do: "An evening. A lectern. The lights come up.", at: 5.6 }, { do: "Enter ANNA, with cards.", at: 7.6 }, { say: "Good evening.", at: 9.2 }, { do: "The microphone objects.", at: 10.7 }, { say: "Good evening.", how: "from further away", at: 12.7 }, { say: "I was told to keep this short.", at: 14.5, more: true }, { do: "She holds up the cards. There are many.", at: 16.7 }],
  C: [{ say: "When I started here, I was sure that everybody else knew what they were doing.", at: 20.1 }, { do: "Pause.", at: 24.6 }, { do: "A laugh, in row four.", at: 26.9 }, { say: "You know.", how: "to row four", at: 28.5 }],
  D: [{ do: "She turns two pages at once.", at: 30.2 }],
  G: [{ say: "And that is how we lost the boat.", at: 33.3 }, { do: "Silence.", at: 35.4 }, { do: "She turns one back.", at: 37.2 }],
  H: [{ gap: 9 }, { do: "The boat is not mentioned again.", at: 99 }],
  E: [{ say: "It took me eleven years to find out that nobody did.", at: 39.9 }, { do: "A long pause.", at: 43.1 }, { do: "She puts down the cards.", at: 45.3 }],
  F: [{ do: "What follows is not in the script.", at: 46.6, till: 47.9 }],
};
const BEYOND = [{ words: ["So", "ask."], from: 48.2, till: 50.2 }, { words: ["Ask", "early."], from: 50.2, till: 53.3 }];   // said without the script: light on the floor
const TURNS = [{ at: 18.5, sheets: [0] }, { at: 31.3, sheets: [1, 2], long: 1.15 }, { at: 38.3, sheets: [2], back: true }];
const CLAP = [52.6, 56.2];              // forty people, and every page that is left
const CURTAIN = 56.3, DARK = 58.1;
const FACE = "'Hoefler Text', 'Baskerville', serif";
const AMBER = [1, .62, .27], OPEN = [1, .80, .55];      // the lamp on what is said, and on what is done

// ---------------------------------------------------------------- small helpers

const W = 1920, H = 1080, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x, soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, ramp = (t, a, b) => clamp((t - a) / (b - a));
const dice = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return ((seed ^ (seed >>> 15)) >>> 0) / 4294967296; };
const wander = (t, k) => Math.sin(t * .73 + k * 2.1) * .5 + Math.sin(t * 1.31 + k * 5.3) * .3 + Math.sin(t * 2.17 + k * 1.7) * .2;

// ---------------------------------------------------------------- the printer: every page is set once, and every word knows where it stands (in millimetres)

const PW = 128, PH = 196, DOT = 15, SIZE = 5.0, LEAD = 7.1, IN = 17, OUT = 15, MEASURE = PW - IN - OUT;
const blank = () => { const c = document.createElement("canvas"); c.width = PW * DOT; c.height = PH * DOT; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.scale(DOT, DOT); g.fillStyle = "#000"; g.textBaseline = "alphabetic"; return g; };
const face = (g, size, italic, caps) => { g.font = `${italic ? "italic " : ""}${size}px ${FACE}`; g.fontVariantCaps = caps ? "all-small-caps" : "normal"; g.letterSpacing = caps ? `${size * .07}px` : "0px"; };
const printed = {}, left = (name) => "ACEGY".includes(name);
let folio = 2;
function compose(name, blocks) {
  const g = blank(), x0 = left(name) ? OUT : IN; let y = 30; const out = [];
  for (const b of blocks) {
    if (b.gap) { y += b.gap * LEAD; continue; }
    const lines = [], put = (text, x, size, italic, caps) => { face(g, size, italic, caps); g.fillText(text, x, y); return g.measureText(text).width; };
    if (b.title) { face(g, 14.5); g.textAlign = "center"; g.fillText(b.title, PW / 2, y + 16); const w = g.measureText(b.title).width; g.textAlign = "left"; lines.push({ x0: PW / 2 - w / 2, x1: PW / 2 + w / 2, y: y + 16, up: 13 }); y += 27; }
    else if (b.sub) { face(g, 5.6, true); const w = g.measureText(b.sub).width; g.fillText(b.sub, PW / 2 - w / 2, y); lines.push({ x0: PW / 2 - w / 2, x1: PW / 2 + w / 2, y }); y += LEAD; }
    else if (b.head) { const w = put(b.head, x0, SIZE, true); lines.push({ x0, x1: x0 + w, y }); y += LEAD * 1.35; }
    else if (b.cast) { let w = put(b.cast, x0, SIZE * 1.12, false, true); if (b.as) w += put(`, ${b.as}`, x0 + w - .2, SIZE, true); lines.push({ x0, x1: x0 + w, y }); y += LEAD * 1.08; }
    else if (b.do) { // a direction stands in brackets, further in, with names in small capitals
      const parts = `(${b.do})`.split(/\s+/), ind = 13; let x = x0 + ind, line = { x0: x, x1: x, y, words: [] }; for (const p of parts) { const caps = /^[(]?[A-Z]{3,}/.test(p); const size = caps ? SIZE * 1.12 : SIZE; face(g, size, !caps, caps); const w = g.measureText(p).width; if (x + w > PW - (left(name) ? IN : OUT)) { lines.push(line); y += LEAD; x = x0 + ind; line = { x0: x, x1: x, y, words: [] }; } g.fillText(p, x, y); line.x1 = x + w; face(g, SIZE, true); x += w + g.measureText(" ").width; } lines.push(line); y += LEAD * 1.62; }
    else { // speech: the name in small capitals, the lines under it hang in
      let x = x0; const line0 = { x0, x1: x0, y, words: [] }; let line = line0; if (!b.more) { x += put(b.how ? NAME : `${NAME}.`, x, SIZE * 1.14, false, true) + 1.6; line.x1 = x; } else x += 6; if (b.more) { y -= LEAD * .62; line.y = y; line.x0 = x; }
      if (b.how) { const w = put(`(${b.how}).`, x, SIZE, true); x += w + 1.6; line.x1 = x; }
      for (const word of b.say.split(" ")) { face(g, SIZE); const w = g.measureText(word).width; if (x + w > PW - (left(name) ? IN : OUT)) { lines.push(line); y += LEAD; x = x0 + 6; line = { x0: x, x1: x, y, words: [] }; } g.fillText(word, x, y); line.words.push({ word, x0: x, x1: x + w }); line.x1 = x + w; x += w + g.measureText(" ").width; } lines.push(line); y += LEAD * 1.62; }
    out.push({ ...b, lines, page: name });
  }
  printed[name] = { g, blocks: out };
}
// The pages nobody reaches are full of what they will do.
const FILL = { do: "Applause.", at: 999 }; for (const n of ["R", "S"]) PAGES[n] = Array.from({ length: 14 }, () => FILL);
PAGES.Y = [FILL, FILL, FILL]; PAGES.Z = [{ gap: 7.6 }, { curtain: "CURTAIN", at: CURTAIN }];
for (const [name, blocks] of Object.entries(PAGES)) { const c = blocks.filter((b) => !b.curtain); compose(name, c); if (blocks !== c && c.length !== blocks.length) { const g = printed[name].g; face(g, 7.5, false, true); g.letterSpacing = "1.4px"; const w = g.measureText("CURTAIN").width; g.fillText("CURTAIN", PW / 2 - w / 2, 92); printed[name].blocks.push({ do: "CURTAIN", at: CURTAIN, page: name, lines: [{ x0: PW / 2 - w / 2, x1: PW / 2 + w / 2 - 1.4, y: 92 }] }); } }
{ let n = 4; for (const name of ["B", "C", "D", "E", "F", "G", "H"]) { const { g } = printed[name]; face(g, 4); const s = String(++n), w = g.measureText(s).width; g.fillText(s, PW / 2 - w / 2, PH - 12); } }

// ---------------------------------------------------------------- the book: which page is on top, and which are in the air

const SHEETS = [["B", "C"], ["D", "E"], ["F", "G"]]; for (let i = 0; i < 26; i++) SHEETS.push([i ? "R" : "H", i === 25 ? "Y" : "S"]);
// The first page goes alone, then two, then three: handfuls, as an audience joins in. Never more than three in a second, because
// every handful goes dark and light again, and faster than that is a danger to some people. `oc check` counts.
const CLAPS = [1, 2, 3, 4, 5, 6, 6].flatMap((many, h) => Array.from({ length: many }, (_, i) => CLAP[0] + h * .42 + i * .035));
const LONG = .92, sheetAt = (t) => SHEETS.map((_, i) => { // 0 lies on the right, 1 on the left
  let p = 0; for (const turn of TURNS) if (turn.sheets.includes(i)) { const k = ramp(t, turn.at + turn.sheets.indexOf(i) * .035, turn.at + turn.sheets.indexOf(i) * .035 + (turn.long ?? LONG)); if (k > 0) p = turn.back ? 1 - k : k; }
  if (i >= 2) { const n = i - 2, all = SHEETS.length - 2, start = CLAPS[n]; if (t > start) p = ramp(t, start, start + .74); }
  return p; });
const TL = 3.2, TR = 8.4, SKY = (x) => 1 - Math.exp(-Math.abs(x) / 6.5), tops = (t) => { const over = sheetAt(t).reduce((a, p) => a + soft(p), 0) / SHEETS.length; return [mix(TL, 8, over), mix(TR, 3, over)]; };
const rest = (x, tall) => .5 + (tall - .5) * SKY(x) + 2.2 * Math.sin(Math.PI * Math.min(1, Math.abs(x) / PW)) ** 1.3;

// A page in the air bends: the edge that is held goes first, and the rest follows.
const NX = 40, NZ = 12;
function sheet(p, [tl, tr], lift) { // [x, y, z, normal, u, v] for every knot
  const v = new Float32Array((NX + 1) * (NZ + 1) * 8), q = []; for (let j = 0; j <= NZ; j++) { const z = j / NZ, pull = clamp(p + .055 * (z - .5) * Math.sin(Math.PI * p) * 2); let x = 0, y = 0; const col = [];
    for (let i = 0; i <= NX; i++) { const s = i / NX, lag = .34 * (1 - s) ** 1.4 * Math.sin(Math.PI * Math.min(1, pull * 1.02)), a = Math.PI * soft(clamp(pull - lag * .55 + .10 * Math.sin(Math.PI * pull) * s)), w = 1 - Math.sin(Math.PI * clamp(pull)) ** .5; if (i) { x += Math.cos(a) * PW / NX; y += Math.sin(a) * PW / NX; }
      const base = mix(rest(x, tr), rest(x, tl), soft(clamp(.5 - x / 60))); col.push([x, Math.max(y * 1 + base * mix(.55, 1, w), base) + lift, (z - .5) * PH]); }
    q.push(col); }
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const a = q[j][Math.max(0, i - 1)], b = q[j][Math.min(NX, i + 1)], c = q[Math.max(0, j - 1)][i], d = q[Math.min(NZ, j + 1)][i], e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], n = [f[1] * e[2] - f[2] * e[1], f[2] * e[0] - f[0] * e[2], f[0] * e[1] - f[1] * e[0]], l = Math.hypot(...n) || 1, o = (j * (NX + 1) + i) * 8; v.set([...q[j][i], n[0] / l, n[1] / l, n[2] / l, i / NX, j / NZ], o); }
  return v;
}
const GRID = (() => { const a = []; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * (NX + 1) + i; a.push(k, k + 1, k + NX + 1, k + 1, k + NX + 2, k + NX + 1); } return new Uint16Array(a); })();
// Things that lie still, as [corner, corner, corner, corner, normal]
const quad = (a, b, c, d, n) => [a, b, c, a, c, d].flatMap((p, i) => [...p, ...n, [0, 1, 1, 0, 1, 0][i], [0, 0, 1, 0, 1, 1][i]]);

// ---------------------------------------------------------------- the lamp and its shutters

const CUES = Object.values(printed).flatMap((p) => p.blocks).filter((b) => b.at < 90).sort((a, b) => a.at - b.at);
CUES.forEach((c, i) => { c.till = c.till ?? CUES.find((d) => d.at > c.at)?.at ?? DARK; if (c.say) { let at = c.at - .1; for (const l of c.lines) for (const w of l.words) { w.at = stage.cue(w.word.replace(/[.,]/g, ""), at); at = w.at + .02; } } });
for (const c of CUES) if (c.cast || c.head) c.till = 5.5;
const place = (name, x, y) => [(left(name) ? -PW : 0) + x, y - PH / 2];
function frames(t) { // up to five lit frames: [x0, z0, x1, z1, strength, how amber]
  const out = [];
  for (const c of CUES) { if (t < c.at - .02 || t >= c.till + .16) continue; const gone = 1 - soft(ramp(t, c.till, c.till + .14)), come = soft(ramp(t, c.at - .02, c.at + .10)); if (t > DARK) continue;
    const up = (c.lines[0].up ?? 4.6) + 3.2, down = 5;
    if (c.say) { let any = false; c.lines.forEach((l, i) => { const said = l.words.filter((w) => w.at <= t); if (i && !said.length) return; const last = said.at(-1), end = last ? mix(i === 0 && said.length === 1 ? l.words[0].x0 - 1 : (said.at(-2)?.x1 ?? l.x0), last.x1, soft((t - last.at) / .11)) : l.words[0].x0 - 1.4; const [x0, z0] = place(c.page, l.x0 - 4.5, l.y - up), [x1, z1] = place(c.page, end + (last === l.words.at(-1) ? 2 + 2.5 * soft((t - last.at) / .2) : 1.6), l.y + down); out.push([x0, z0, x1, z1, come * gone, 1]); }); }
    else for (const l of c.lines) { const [x0, z0] = place(c.page, l.x0 - 4.5, l.y - (l.up ?? 4.6) - 3), [x1, z1] = place(c.page, l.x1 + 4.5, l.y + 4.8); out.push([x0, z0, x1, z1, come * gone * .92, 0]); } }
  return out.slice(0, 6);
}
const jolt = (t) => t > 10.7 && t < 11.9 ? Math.exp(-(t - 10.7) * 3.2) : 0;      // the microphone objects
// The shutters stand open for the applause, and a little while a leaf is in the air.
const wide = (t) => Math.max(soft(ramp(t, CLAP[0] - .3, CLAP[0] + .5)) * (1 - soft(ramp(t, CURTAIN - .5, CURTAIN - .1))), ...TURNS.map(({ at, long = LONG }) => .5 * soft(ramp(t, at - .35, at + .2)) * (1 - soft(ramp(t, at + long * .8, at + long + .5)))));

// ---------------------------------------------------------------- the camera goes where the light goes, a moment later

const SHOTS = []; for (const c of CUES) { if (c.cast) continue; const l0 = c.lines[0], l1 = c.lines.at(-1), [x] = place(c.page, PW / 2, 0), [, z] = place(c.page, 0, (l0.y + l1.y) / 2); SHOTS.push({ at: c.at - .35, to: [x * .94 + (left(c.page) ? 2 : -2), 6, z + 1, c.head ? 140 : c.sub ? 150 : 142] }); }
SHOTS[0].at = -2; if (SHOTS[0].to) SHOTS[0].to = [-62, 6, -46, 150];
SHOTS.push({ at: 18.2, to: [-10, 10, -20, 210], slow: 1.1 }, { at: 31.0, to: [0, 10, -20, 230], slow: 1 }, { at: 38.0, to: [0, 10, -30, 230], slow: 1 }, { at: 47.3, to: [150, 0, 14, 350], slow: 2.4 }, { at: CLAP[0] - .5, to: [34, 6, 4, 440], slow: 2.2 }, { at: CURTAIN - .5, to: [62, 6, -6, 150], slow: 1.2 });
SHOTS.sort((a, b) => a.at - b.at);
function look(t) {
  let v = SHOTS[0].to; for (const s of SHOTS.slice(1)) { if (t <= s.at) break; const p = ramp(t, s.at, s.at + (s.slow ?? .95)), e = p * p * p * (p * (6 * p - 15) + 10); v = v.map((a, i) => mix(a, s.to[i], e)); }
  const j = jolt(t), far = v[3] * 1.0; return { at: [v[0] + wander(t, 1) * .7 + j * 1.6 * Math.sin(t * 71), v[1], v[2] + wander(t, 2) * .7 + j * 1.2 * Math.sin(t * 83 + 1)], wide: v[3], tilt: mix(.50, .62, ramp(v[3], 130, 340)), turn: -.05 + .035 * wander(t * .6, 4) };
}

// ---------------------------------------------------------------- what is on the floor: boards, tape, and the words that are only light

const words = document.createElement("canvas"); words.width = 2048; words.height = 1024; const wg = words.getContext("2d"), AREA = [150, -74, 196, 98];      // x, z, wide, deep (mm)
function beyond(t) { wg.fillStyle = "#000"; wg.fillRect(0, 0, 2048, 1024); wg.font = `380px ${FACE}`; wg.textBaseline = "alphabetic"; let any = 0; for (const b of BEYOND) { if (t < b.from || t > b.till + .1) continue; let at = b.from - .1, x = 60; for (const w of b.words) { at = stage.cue(w.replace(".", ""), at); const v = soft((t - at + .02) / .1) * (1 - soft(ramp(t, b.till, b.till + .1))); if (v > 0) { const s = Math.round(255 * v); wg.fillStyle = `rgb(${s},${s},${s})`; stage.says(w, () => wg.fillText(w, x, 640)); any = 1; } x += wg.measureText(w + " ").width; at += .02; } } return any; }

// ---------------------------------------------------------------- drawing

const gl = document.querySelector("#film").getContext("webgl2", { antialias: false, preserveDrawingBuffer: true }); gl.getExtension("EXT_color_buffer_float"); const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
const build = (vs, fs) => { const p = gl.createProgram(); for (const [type, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, `#version 300 es\nprecision highp float; precision highp int; precision highp sampler2DShadow;\n${text}`); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.bindAttribLocation(p, 0, "pos"); gl.bindAttribLocation(p, 1, "nor"); gl.bindAttribLocation(p, 2, "tex"); gl.linkProgram(p); const known = {}; return { p, at: (n) => known[n] ??= gl.getUniformLocation(p, n) }; };
const solid = build(`in vec3 pos, nor; in vec2 tex; uniform mat4 eye, lamp; out vec3 P, N; out vec2 uv; out vec4 S; void main() { P = pos; N = nor; uv = tex; S = lamp * vec4(pos, 1); gl_Position = eye * vec4(pos, 1); }`, `
    in vec3 P, N; in vec2 uv; in vec4 S; out vec4 ink; uniform int kind; uniform sampler2D front, back, says; uniform sampler2DShadow shade; uniform vec3 camera, lampAt; uniform vec4 frame[6], power[6], area; uniform float open, pool, floorOn, top, house, flip;
    float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
    float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * n2(p); p = p * 2.07 + 13.1; a *= .5; } return v; }
    // What the lamp throws on a point: the shutters are set for the open page, so the frame bends with a page that lifts.
    vec3 thrown(vec3 p) {
      vec3 d = p - lampAt; vec2 q = lampAt.xz + d.xz * ((top - lampAt.y) / d.y); vec3 sum = vec3(0);
      for (int i = 0; i < 6; i++) { if (power[i].x <= 0.) continue; vec2 c = (frame[i].xy + frame[i].zw) * .5, h = (frame[i].zw - frame[i].xy) * .5, e = q - c; e.y += e.x * .010; e.x += e.y * .03; // (a shutter is out of focus, blue on the far side of its edge and red on the near one; the lamp is hotter in the middle)
        vec3 rx = smoothstep(vec3(h.x) + vec3(1.35, 1.2, 1.0), vec3(h.x) - vec3(1.0, 1.2, 1.4), vec3(abs(e.x))), ry = smoothstep(vec3(h.y) + vec3(1.35, 1.2, 1.0), vec3(h.y) - vec3(1.0, 1.2, 1.4), vec3(abs(e.y))); float hot = .74 + .42 * exp(-dot(e * vec2(.9, 1.3), e * vec2(.9, 1.3)) / 900.) + .06 * n2(q * .11);
        sum = max(sum, rx * ry * hot * power[i].x * mix(vec3(${OPEN}), vec3(${AMBER}), power[i].y)); }
      float far = length((q - vec2(40. * (1. - pool), -30. * pool)) * vec2(1., 1.25)); sum += open * mix(vec3(${OPEN}) * smoothstep(330., 210., far), vec3(${AMBER}) * exp(-far * far / 11000.), pool);
      vec2 f = lampAt.xz + d.xz * ((0. - lampAt.y) / d.y); vec2 s = (f - area.xy) / area.zw; if (floorOn > 0. && s.x > 0. && s.y > 0. && s.x < 1. && s.y < 1.) sum += texture(says, s).r * vec3(1., .74, .42) * 7.;
      return sum; }
    void main() {
      vec3 V = normalize(camera - P), n = normalize(N), L = normalize(lampAt - P); vec3 s = S.xyz / S.w * .5 + .5; float seen = texture(shade, vec3(s.xy, s.z - .0009)); vec3 T = thrown(P); vec3 base; float through = 0., gloss = 0., ruff = 30.;
      if (kind == 0) { bool under = dot(n, V) < 0.; vec3 geo = n; if (under) n = -n; vec2 w = uv; float ink0; bool right = flip > .5; // front is the recto: u from the spine outwards
        vec2 a = right ? vec2(1. - uv.x, uv.y) : uv, b = vec2(1. - a.x, a.y); float f = texture(front, a).r, k = texture(back, b).r; float mine = under ? k : f, other = under ? f : k;
        float tooth = fbm(P.xz * 1.9 + uv * 30.); n = normalize(n + vec3(n2(uv * 900.) - .5, 0, n2(uv * 900. + 77.) - .5) * .10); base = mix(vec3(.035, .030, .028), vec3(.80, .735, .60) * (.93 + .10 * tooth) * mix(.955, 1., other), smoothstep(.12, .88, mine));
        base *= 1. - .10 * smoothstep(.10, .0, min(min(uv.y, 1. - uv.y), 1. - uv.x)) * tooth; float lit = dot(geo, L) * (under ? -1. : 1.); through = lit < 0. ? .20 * -lit * mix(.25, 1., other) * mix(.3, 1., mine) : 0.; }
      else if (kind == 1) { base = vec3(.70, .64, .52) * (.55 + .45 * n2(vec2(P.y * 9., P.x * .02 + P.z * .02))) ; }
      else if (kind == 2) { float board = floor(P.z / 92. + 60.5); float x = P.x + 311. * h1(vec2(board, 4.)); float grain = fbm(vec2(x * .012, P.z * .55 + board * 9.)); float gap = smoothstep(.9, .3, abs(fract(P.z / 92. + 60.5) - .0) * 92.) + smoothstep(.9, .3, (1. - fract(P.z / 92. + 60.5)) * 92.); float worn = smoothstep(.55, .78, fbm(P.xz * .018 + board) * .7 + grain * .42);
        base = mix(vec3(.040, .037, .036), vec3(.19, .125, .075), worn * .8) * (.7 + .6 * grain); base *= 1. - .85 * clamp(gap, 0., 1.); n = normalize(vec3((n2(vec2(x * .03, P.z * 1.4)) - .5) * .16, 1., (grain - .5) * .22)); gloss = .10 * (1. - worn * .6); ruff = 22.;
        base += vec3(.035, .032, .028) * smoothstep(.45, .8, fbm(P.xz * .03 + 7.)); }     // dust
      else if (kind == 3) { base = vec3(.42, .06, .045); gloss = .05; }
      else { float weave = .8 + .2 * n2(P.xz * vec2(3., 3.)); base = vec3(.80, .63, .12) * weave * (.75 + .4 * fbm(P.xz * .2)); }
      vec3 c = base * T * seen * (max(dot(n, L), 0.) + through) * 1.75;
      vec3 hv = normalize(L + V); c += gloss * T * seen * pow(max(dot(n, hv), 0.), ruff) * 2.;
      // Light thrown back by the paper that is lit.
      for (int i = 0; i < 6; i++) { if (power[i].x <= 0.) continue; vec2 h = frame[i].zw - frame[i].xy; vec3 c0 = vec3((frame[i].x + frame[i].z) * .5, top, (frame[i].y + frame[i].w) * .5), d = c0 - P; d.xz -= clamp(d.xz, -h * .5, h * .5) * .8; float r2 = dot(d, d) + 60.; vec3 u = d / sqrt(r2); c += base * mix(vec3(${OPEN}), vec3(${AMBER}), power[i].y) * power[i].x * h.x * h.y * .55 * (max(dot(n, u), 0.) * max(-u.y * -1., 0.) + .035) * .36 / r2; }
      c += base * open * .05 + base * vec3(.38, .55, 1.) * house * (.6 + .4 * n.y);
      ink = vec4(c, 1); }`);
const dark = build(`in vec3 pos; uniform mat4 lamp; void main() { gl_Position = lamp * vec4(pos, 1); }`, `out vec4 ink; void main() { ink = vec4(1); }`);
const over = `void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1); }`;
const finish = build(over, `out vec4 ink; uniform sampler2D sum; uniform float many, frame, haze; uniform vec2 beam;
    float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() { vec2 px = gl_FragCoord.xy, s = px / vec2(${W}, ${H}); vec3 c = texture(sum, s).rgb / many, g = vec3(0); for (int i = 0; i < 40; i++) { float a = float(i) * 2.39996, r = sqrt(float(i) + .5) * 11.; g += min(texture(sum, s + vec2(cos(a), sin(a)) * r / vec2(${W}, ${H})).rgb / many, vec3(3.)) * exp(-r * r / 2600.); } c += g * .0040;
      vec2 q = s - .5; c *= 1. - .75 * dot(q, q); c = c * (1. + c * .10) / (1. + c * .62); c = mix(c, c * c * (3. - 2. * c), .25); c = pow(max(c, 0.), vec3(1. / 2.2)); float n = h1(px + fract(frame * .618) * 911.) + h1(px * 1.31 + fract(frame * .377) * 577.) - 1.; float l = dot(c, vec3(.3, .6, .1)); c += n * .026 * (.4 + 2. * l * (1. - l)); ink = vec4(c * vec3(.985, .985, .975) + vec3(.006, .006, .010), 1); }`);

// Pages as pictures.
const inked = {}; for (const [name, { g }] of Object.entries(printed)) { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, g.canvas); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8); g.canvas.width = 1; inked[name] = x; }
const light = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, light); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 2048, 1024, 0, gl.RED, gl.UNSIGNED_BYTE, null); for (const k of ["MIN", "MAG"]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}_FILTER`], gl.LINEAR);
const SHADE = 1536, depth = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, depth); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADE, SHADE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); for (const k of ["MIN", "MAG"]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}_FILTER`], gl.LINEAR); const shadeBuffer = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shadeBuffer); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
const plane = () => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, W, H); for (const k of ["MIN", "MAG"]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}_FILTER`], gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); return { x, f }; };
const one = plane(), sum = plane(); { const z = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, one.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z); }
const add = build(over, `out vec4 ink; uniform sampler2D one; void main() { ink = vec4(min(texelFetch(one, ivec2(gl_FragCoord.xy), 0).rgb, vec3(12.)), 1); }`);
const none = gl.createVertexArray(), shape = () => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (const [i, n, o] of [[0, 3, 0], [1, 3, 12], [2, 2, 24]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o); } return { v, b }; };
const knots = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, knots); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, GRID, gl.STATIC_DRAW);
const pool = Array.from({ length: SHEETS.length + 2 }, () => { const s = shape(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, knots); return s; }), still = shape();

const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const norm = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// A camera at `from` that keeps the plane through `to` still when it moves sideways: (sx, sy) is that shift, for a lens with depth.
function lens(from, to, up, half, aspect, near, far, shift = [0, 0], jog = [0, 0]) {
  const f = norm(to.map((x, i) => x - from[i])), r = norm(cross(f, up)), u = cross(r, f), d = Math.hypot(...to.map((x, i) => x - from[i])), e = from.map((x, i) => x + r[i] * shift[0] + u[i] * shift[1]), h = half * near / d, w = h * aspect, cx = -shift[0] * near / d + jog[0] * w, cy = -shift[1] * near / d + jog[1] * h;
  const P = [near / w, 0, 0, 0, 0, near / h, 0, 0, cx / w, cy / h, -(far + near) / (far - near), -1, 0, 0, -2 * far * near / (far - near), 0], V = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, e), -dot(u, e), dot(f, e), 1]; return { m: mul(P, V), e };
}

const LAMP = [-150, 1150, 760], MANY = 40;
const CORNERS = (tl, tr) => { const z = PH / 2, a = [], y0 = .02; // the block of pages, the cover, the floor, the tape
  const parts = []; const push = (kind, v) => { parts.push([kind, a.length / 8, v.length / 8]); a.push(...v); };
  const sides = []; for (const s of [-1, 1]) { const tall = s < 0 ? tl : tr, X = s * PW; sides.push(...quad([X, 0, -z], [X, 0, z], [X, rest(X, tall), z], [X, rest(X, tall), -z], [s, 0, 0])); for (const zz of [-z, z]) for (let i = 0; i < 16; i++) { const p = X * i / 16, q = X * (i + 1) / 16; sides.push(...quad([p, 0, zz], [q, 0, zz], [q, rest(q, tall), zz], [p, rest(p, tall), zz], [0, 0, Math.sign(zz)])); } } push(1, sides);
  push(3, quad([-PW - 1.5, .5, -z - 1.5], [PW + 1.5, .5, -z - 1.5], [PW + 1.5, .5, z + 1.5], [-PW - 1.5, .5, z + 1.5], [0, 1, 0])); push(2, quad([-1400, 0, -1400], [1400, 0, -1400], [1400, 0, 1400], [-1400, 0, 1400], [0, 1, 0]));
  push(4, [...quad([152, .12, 62], [222, .12, 58], [223, .12, 76], [153, .12, 80], [0, 1, 0]), ...quad([178, .2, 78], [196, .2, 77], [199, .2, 124], [181, .2, 125], [0, 1, 0])]); return { a: new Float32Array(a), parts }; };

stage.draw((t) => {
  if (beyond(t)) { gl.bindTexture(gl.TEXTURE_2D, light); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RED, gl.UNSIGNED_BYTE, words); } const floorOn = BEYOND.some((b) => t >= b.from && t < b.till + .1) ? 1 : 0;
  for (const c of CUES) if (t >= c.at && t < c.till && t < DARK) { if (c.say) c.lines.forEach((l) => l.words.forEach((w) => { if (w.at <= t) stage.says(w.word); })); else stage.says(c.do ?? c.title ?? c.sub ?? c.head ?? (c.as ? `${c.cast}, ${c.as}` : c.cast)); }
  const ps = sheetAt(t), tall = tops(t), air = ps.map((p, i) => [p, i]).filter(([p]) => p > 0 && p < 1), leftTop = Math.max(-1, ...ps.map((p, i) => p >= 1 ? i : -1)), rightTop = ps.findIndex((p) => p <= 0);
  const meshes = [{ v: sheet(0, tall, 0), front: rightTop < 0 ? "Z" : SHEETS[rightTop][0], back: rightTop < 0 ? "Z" : SHEETS[rightTop][1] }, { v: sheet(1, tall, 0), front: leftTop < 0 ? "A" : SHEETS[leftTop][0], back: leftTop < 0 ? "A" : SHEETS[leftTop][1] }, ...air.map(([p, i], k) => ({ v: sheet(p, tall, .10 + .03 * (p < .5 ? air.length - k : k)), front: SHEETS[i][0], back: SHEETS[i][1] }))];
  meshes.forEach((m, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, pool[i].b); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.DYNAMIC_DRAW); }); const box = CORNERS(...tall); gl.bindBuffer(gl.ARRAY_BUFFER, still.b); gl.bufferData(gl.ARRAY_BUFFER, box.a, gl.DYNAMIC_DRAW);
  const F = frames(t), frame = new Float32Array(24), power = new Float32Array(24), j = jolt(t); F.forEach((f, i) => { frame.set([f[0] + j * 1.2 * Math.sin(t * 90), f[1], f[2] + j * 1.2 * Math.sin(t * 90), f[3]], i * 4); power.set([f[4] * (1 - .0 * j), f[5], 0, 0], i * 4); });
  const cam = look(t), open = wide(t) * .9, r = dice(Math.round(t * stage.fps) * 7 + 3), spin = r() * 6.28, top = 8.2;
  gl.bindFramebuffer(gl.FRAMEBUFFER, sum.f); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  for (let k = 0; k < MANY; k++) { // forty looks through different points of the lens, by different points of the lamp
    const a = k * 2.39996 + spin, rad = Math.sqrt((k + .5) / MANY), b = k * 2.39996 * 1.618 + spin * 2, lampAt = [LAMP[0] + Math.cos(b) * rad * 17, LAMP[1], LAMP[2] + Math.sin(b) * rad * 17], L = lens(lampAt, [50, 0, 0], [0, 0, -1], 250, 1.3, 700, 2200);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, shadeBuffer); gl.viewport(0, 0, SHADE, SHADE); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(dark.p); gl.uniformMatrix4fv(dark.at("lamp"), false, L.m); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
    meshes.forEach((_, i) => { gl.bindVertexArray(pool[i].v); gl.drawElements(gl.TRIANGLES, GRID.length, gl.UNSIGNED_SHORT, 0); }); gl.bindVertexArray(still.v); gl.drawArrays(gl.TRIANGLES, 0, box.a.length / 8); gl.disable(gl.POLYGON_OFFSET_FILL);
    const dist = cam.wide * 2.35, dir = [Math.sin(cam.turn) * Math.sin(cam.tilt), Math.cos(cam.tilt), Math.cos(cam.turn) * Math.sin(cam.tilt)], from = cam.at.map((x, i) => x + dir[i] * dist), hole = cam.wide * .022, E = lens(from, cam.at, [0, 0, -1], cam.wide * .5 * 9 / 16, 16 / 9, 60, 4000, [Math.cos(a) * rad * hole, Math.sin(a) * rad * hole], [((k * .754877) % 1 - .5) * 2 / W, ((k * .569840) % 1 - .5) * 2 / H]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, one.f); gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(solid.p); gl.uniformMatrix4fv(solid.at("eye"), false, E.m); gl.uniformMatrix4fv(solid.at("lamp"), false, L.m); gl.uniform3fv(solid.at("camera"), E.e); gl.uniform3fv(solid.at("lampAt"), LAMP); gl.uniform4fv(solid.at("frame"), frame); gl.uniform4fv(solid.at("power"), power); gl.uniform4fv(solid.at("area"), AREA); gl.uniform1f(solid.at("open"), open); gl.uniform1f(solid.at("pool"), t < CLAP[0] - 1 ? 1 : 0); gl.uniform1f(solid.at("floorOn"), floorOn); gl.uniform1f(solid.at("top"), top); gl.uniform1f(solid.at("house"), t < .5 ? 0 : t > DARK ? 0 : .019);
    [["front", 0], ["back", 1], ["says", 2], ["shade", 3]].forEach(([n, u]) => gl.uniform1i(solid.at(n), u)); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, light); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, depth);
    gl.uniform1i(solid.at("kind"), 0); meshes.forEach((m, i) => { gl.uniform1f(solid.at("flip"), 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, inked[m.front]); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, inked[m.back]); gl.bindVertexArray(pool[i].v); gl.drawElements(gl.TRIANGLES, GRID.length, gl.UNSIGNED_SHORT, 0); });
    gl.bindVertexArray(still.v); for (const [kind, first, n] of box.parts) { gl.uniform1i(solid.at("kind"), kind); gl.drawArrays(gl.TRIANGLES, first, n); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, sum.f); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(add.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, one.x); gl.uniform1i(add.at("one"), 0); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.useProgram(finish.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sum.x); gl.uniform1i(finish.at("sum"), 0); gl.uniform1f(finish.at("many"), MANY); gl.uniform1f(finish.at("frame"), Math.round(t * stage.fps)); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
});
