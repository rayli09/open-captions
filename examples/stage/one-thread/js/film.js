// ---- The song. Change this table, and sound and picture both follow. ----
// One syllable is `word=note*beats`. "-" at its end: the word goes on. "+": more notes on the same syllable.
// "&": a second string sounds with it, in the second colour. ".": a rest. "|": a new row on the board.
// `chords`: one for every bar. `view`: "follow" shows one row at a time, "frame" two.
const BEAT = .3, BAR = 3, INTRO = 6;
const SONG = [
  { board: "morning", view: "follow", size: 1, chords: "D D D D  Bm Bm A A  G D G G  D A D A", sing: `
      Tie=D4*2 one=E4*1 end=F#4*2 to=E4*1 morn-=A4*3 ing=F#4*2 .=1 |
      tie=D4*2 one=E4*1 end=F#4*2 to=A4*1 me=E4*5 .=1 |
      Pull=B4*2 un-=A4*1 til=F#4*2 it's=A4*1 sing-=D5*3 ing=B4*2 .=1 |
      let=A4*2 the=F#4*1 mid-=E4*2 dle=F#4*1 be=D4*5 .=1` },
  { board: "noon", view: "frame", size: 1.45, chords: "D D Bm G G A  G D Bm A A A", sing: `
      Hold=D5*5 and=E5*1 | let=F#5*3 go=B4*7 |
      that=A4*1 is=B4*1 how=D5*2 a=B4*1 | line=A4*2+B4*1+A4*3 sings=E4*7 .=2` },
  { board: "afternoon", view: "follow", size: 1, chords: "D D D D  G A A A", sing: `
      All=D4*2 the=E4*1 knots=F#4*2 be-=E4*1 tween=A4*3 us=F#4*2 .=1 |
      hold=F#4*2 the=G4*1 mu-=A4*2 sic=B4*1 too=C#5*5 .=1` },
  { board: "noon", view: "frame", size: 1.45, turn: 1, sun: [[-.35, 1.05], [-.8, .95]], chords: "D D Bm G G A  G D Bm D D D", sing: `
      Hold=D5&F#5*5 and=E5&G5*1 | let=F#5&A5*3 go=B4&D5*7 |
      that=A4*1 is=B4*1 how=F#5&D5*2 a=E5&B4*1 | line=D5&A4*2+E5&B4*1+D5&F#4*3 sings=D5&F#5*7 .=2` },
  { board: "evening", view: "frame", size: 1.9, slip: 1, chords: "G G A D D D D", sing: `
      Hold=D5&B4*6 | let=C#5&A4*3 go=D5&F#5*12` },
];
const BOARDS = {
  morning:   { paint: "#e8b7a1", thread: "#1d3a78", second: "#c2402c", string: "#b9684e", sun: [[2.3, .75], [1.35, .8]], light: [1.12, 1, .86] },
  noon:      { paint: "#183fae", thread: "#fff1da", second: "#ffb21c", string: "#86a6ff", sun: [[.85, .95], [.55, 1.05]], light: [1.06, 1.02, .96] },
  afternoon: { paint: "#efb02c", thread: "#7d1233", second: "#1d3a78", string: "#b8701a", sun: [[-.9, .95], [-1.4, .85]], light: [1.1, 1, .84] },
  evening:   { paint: "#74265c", thread: "#ff8a63", second: "#ffd9a8", string: "#9c5a86", sun: [[-2.4, .7], [-3.3, .6]], light: [1.35, .92, .66] },
};

// ---- Reading the table ----
const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const tone = (name) => NAMES[name[0]] + (name[1] === "#" ? 1 : name[1] === "b" ? -1 : 0), midi = (name) => 12 * (Number(name.at(-1)) + 1) + tone(name);
const chord = (name) => { const root = tone(name); return [0, name.endsWith("m") ? 3 : 4, 7].map((i) => root + i); };
let beat = INTRO;
for (const [n, part] of SONG.entries()) {
  part.n = n; part.from = beat; part.look = { ...BOARDS[part.board], ...part.sun && { sun: part.sun } }; part.rows = []; part.bars = part.chords.split(/\s+/).map(chord);
  for (const text of part.sing.split("|")) {
    const row = []; part.rows.push(row);
    for (const item of text.trim().split(/\s+/)) {
      const [word, tune] = item.split("="); if (word === ".") { beat += Number(tune); continue; }
      const from = beat, notes = tune.split("+").map((one) => { const [names, beats] = one.split("*"), note = { at: beat * BEAT, long: beats * BEAT, high: names.split("&").map(midi) }; beat += Number(beats); return note; });
      row.push({ text: word.replace("-", ""), joins: word.endsWith("-"), notes, at: from * BEAT, long: (beat - from) * BEAT, beats: beat - from });
    }
  }
  part.to = beat = Math.max(beat, part.from + part.bars.length * BAR);
}
const partAt = (t) => SONG.findLast((part) => t >= part.from * BEAT - 1e-4) || SONG[0];

// How strongly a plucked string still moves. The bow in the sound and the swing in the picture both ask this.
const ring = (since, long, low = 0) => since < 0 ? 0 : Math.exp(-since / (.42 + low)) * .62 + (since < long ? .38 : .38 * Math.exp((long - since) / .16)) * Math.min(1, long / .9) * (1 + .12 * Math.sin(since * 14) * Math.min(1, since / .5));

// ---- Letters: where the pins stand, and the way the thread goes round them ----
const A = { A: [1, "0,1 .5,0 1,1;.2,.6 .8,.6"], B: [.9, "0,1 0,0 .72,0 .95,.14 .95,.34 .72,.47 0,.47;.72,.47 1,.62 1,.85 .75,1 0,1"], C: [.95, "1,.2 .76,0 .24,0 0,.2 0,.8 .24,1 .76,1 1,.8"], D: [.95, "0,1 0,0 .66,0 1,.24 1,.76 .66,1 0,1"], E: [.85, "1,0 0,0 0,1 1,1;0,.48 .8,.48"], F: [.82, "1,0 0,0 0,1;0,.48 .8,.48"], G: [1, "1,.2 .76,0 .24,0 0,.2 0,.8 .24,1 .76,1 1,.8 1,.54 .58,.54"], H: [.95, "0,0 0,1;0,.48 1,.48;1,0 1,1"], I: [.12, ".5,0 .5,1"], J: [.75, "1,0 1,.8 .74,1 .26,1 0,.8"], K: [.95, "0,0 0,1;1,0 0,.58;.32,.4 1,1"], L: [.78, "0,0 0,1 1,1"], M: [1.15, "0,1 0,0 .5,.62 1,0 1,1"], N: [.98, "0,1 0,0 1,1 1,0"], O: [1, ".26,0 .74,0 1,.22 1,.78 .74,1 .26,1 0,.78 0,.22 .26,0"], P: [.88, "0,1 0,0 .74,0 1,.16 1,.38 .74,.54 0,.54"], Q: [1, ".26,0 .74,0 1,.22 1,.78 .74,1 .26,1 0,.78 0,.22 .26,0;.62,.7 1,1.06"], R: [.92, "0,1 0,0 .74,0 1,.16 1,.38 .74,.54 0,.54;.5,.54 1,1"], S: [.9, "1,.17 .76,0 .24,0 0,.16 0,.33 .22,.46 .78,.54 1,.67 1,.84 .76,1 .24,1 0,.83"], T: [.92, "0,0 1,0;.5,0 .5,1"], U: [.95, "0,0 0,.78 .26,1 .74,1 1,.78 1,0"], V: [1, "0,0 .5,1 1,0"], W: [1.35, "0,0 .25,1 .5,.3 .75,1 1,0"], X: [.95, "0,0 1,1;1,0 0,1"], Y: [.95, "0,0 .5,.5 1,0;.5,.5 .5,1"], Z: [.9, "0,0 1,0 0,1 1,1"], "'": [.08, ".5,0 .5,.2"] };
const LETTER = Object.fromEntries(Object.entries(A).map(([k, [wide, way]]) => [k, { wide, ways: way.split(";").map((w) => w.split(" ").map((p) => p.split(",").map(Number))) }]));

// The board: a row is a stretch of time. A syllable gets room for its letters, and then more for every beat it is held.
const HIGH = 230, ROW = 470, OVER = [21, -19];   // OVER: where the second string has its own pins
for (const part of SONG) {
  const k = part.size; part.pins = []; part.wide = 0;
  part.rows.forEach((row, r) => {
    let x = 0; row.y = r * ROW * k;
    row.forEach((s, i) => {
      const letters = [...s.text.toUpperCase()].map((c) => { if (!LETTER[c]) throw new Error(`No way round the pins for "${c}" yet: add it to A`); return LETTER[c]; }), sum = letters.reduce((a, l) => a + l.wide, 0), gap = 30 * k;
      const room = (sum * 60 + s.beats * 48) * k, y = row.y - (Math.max(...s.notes.map((n) => n.high[0])) - 69) * 5 * k;
      s.x = x; s.ways = [];
      for (const l of letters) { const w = room * l.wide / sum; for (const way of l.ways) s.ways.push(way.map(([a, b]) => [x + a * w, y + b * HIGH * k])); x += w + gap; }
      s.x2 = x - gap; s.y = y + HIGH * k / 2; x += s.joins ? 4 * k : 62 * k;
      s.pins = []; for (const [a, b] of s.ways.flat()) if (!s.pins.some(([c, d]) => Math.hypot(a - c, b - d) < 6 * k)) s.pins.push([a, b]);
      const foot = (pins, side) => pins.filter(([, y]) => y > Math.max(...pins.map((p) => p[1])) - 40 * k).sort((a, b) => (a[0] - b[0]) * side)[0];
      s.link = i && !row[i - 1].joins ? [foot(row[i - 1].pins, -1), foot(s.pins, 1)] : null;   // one thread goes on from word to word
      part.pins.push(...s.pins); if (s.notes.some((n) => n.high.length > 1)) part.pins.push(...s.pins.map(([a, b]) => [a + OVER[0] * k, b + OVER[1] * k]));
    });
    row.wide = x - 62 * k; part.wide = Math.max(part.wide, row.wide);
  });
}

// ---- The camera: where it looks, how much it sees, how far it is turned (roll, yaw, pitch, in degrees) ----
const ease = (p) => (p = Math.min(1, Math.max(0, p)), p * p * (3 - 2 * p)), mix = (a, b, p) => a + (b - a) * p;
const TURNS = [[-2.5, 13, 25], [.5, -3, 27], [-2, 11, 28], [.5, -5, 26]];
function aim(t) {
  const part = partAt(t), k = part.size;
  if (part.view === "follow") {
    // A row at a time, leaning along with the voice, and down to the next while the last word rings. Letters that run
    // across the picture faster than this flicker: more than three times a second in one place is a flash (`oc check`).
    const now = part.rows.findLastIndex((row) => t >= row[0].at), row = part.rows[Math.max(0, now)], next = part.rows[now + 1], last = row.at(-1), wide = part.wide * 1.18;
    const spot = (row, r, p) => ({ x: part.wide / 2 + mix(-.03, .02, p) * wide, y: row.y + HIGH * .52, wide: wide * (1 - .05 * p), turn: TURNS[(r + part.n) % 4].map((v, i) => i ? v * (1 - .25 * p) : v) });
    if (now < 0) { const p = part === SONG[0] ? ease(t / row[0].at) : 1, to = spot(row, 0, 0); return { ...to, x: mix(to.x - wide * .16, to.x, p), y: mix(HIGH, to.y, p), wide: mix(wide * .62, wide, p) }; }
    const here = spot(row, now, ease((t - row[0].at) / (last.at - .3 - row[0].at))); if (!next) return here;
    const p = ease((t - last.at + .3) / (next[0].at - last.at + .3)), there = spot(next, now + 1, 0);
    return { x: mix(here.x, there.x, p), y: mix(here.y, there.y, p), wide: mix(here.wide, there.wide, p) , turn: here.turn.map((v, i) => mix(v, there.turn[i], p)) };
  }
  // Two rows at a time, then all of it.
  const pair = Math.floor(part.rows.findLastIndex((row) => t >= row[0].at - .6) / 2), two = part.rows.slice(Math.max(0, pair) * 2, Math.max(0, pair) * 2 + 2), from = Math.max(0, pair) ? two[0][0].at - .6 : part.from * BEAT, p = t - from, side = (part.turn ? -1 : 1) * (pair > 0 ? -1 : 1);
const broad = Math.max(...two.map((r) => r.wide)), tall = two.at(-1).y - two[0].y + HIGH * k, whole = { x: broad / 2, y: (two[0].y + two.at(-1).y + HIGH * k) / 2, wide: Math.max(broad * 1.2, tall * 2.25) * (part.turn ? 1.13 : 1.05), turn: [side * (part.turn ? 9 : 2.5) - side * p * .5, side * (17 - p * 1.6), 20 + p * .4] };
  // A long note at the end of the two draws the camera in, all the way through it.
  const held = two.flat().at(-1), near = t >= held.at && held.beats >= 5 && !part.slip ? ease((t - held.at - .15) / (held.long * 1.3)) : 0; if (!near) return whole;
  return { x: mix(whole.x, (held.x + held.x2) / 2, near), y: mix(whole.y, held.y, near), wide: mix(whole.wide, Math.max(held.x2 - held.x, 620) * 1.65, near), turn: whole.turn.map((v, i) => v * (i ? 1 + near * .35 : 1 - near * .5)) };
}
function camera(t) {
  // The operator has weight: what we see is where the camera was asked to be over the last moments, and none of it crosses a cut.
  const part = partAt(t), out = { x: 0, y: 0, wide: 0, turn: [0, 0, 0] }, N = 24, slow = part.view === "frame" ? .8 : .5;
  for (let i = 0; i < N; i++) { const a = aim(Math.min(part.to * BEAT - .001, Math.max(part === SONG[0] ? 0 : part.from * BEAT, t + slow - 2 * slow * i / (N - 1)))); out.x += a.x / N; out.y += a.y / N; out.wide += a.wide / N; a.turn.forEach((v, j) => out.turn[j] += v / N); }
  const breath = (f, n) => Math.sin(t * f + n); out.x += breath(.7, 1) * 5; out.y += breath(.9, 4) * 4; out.turn[0] += breath(.6, 2) * .25;
  return out;
}
const mul = (a, b) => a.map((_, i) => [0, 1, 2].reduce((v, k) => v + a[Math.floor(i / 3) * 3 + k] * b[k * 3 + i % 3], 0));
function lens({ x, y, wide, turn }) {
  const [r, h, p] = turn.map((d) => d * Math.PI / 180), F = 1 / Math.tan(15 * Math.PI / 180), dist = wide / 2 * F, c = Math.cos, s = Math.sin;
  const R = mul([1, 0, 0, 0, c(p), -s(p), 0, s(p), c(p)], mul([c(h), 0, s(h), 0, 1, 0, -s(h), 0, c(h)], [c(r), -s(r), 0, s(r), c(r), 0, 0, 0, 1]));
  // Rows for clip x, y and w, as functions of a point on the board.
  const row = (v, m, d) => [...v.map((q) => q * m), -(v[0] * x + v[1] * y) * m + d];
  return { X: row(R.slice(0, 3), F, 0), Y: row(R.slice(3, 6), -F * 16 / 9, 0), Z: row(R.slice(6, 9), -1, dist), dist, wide };
}

// ---- Drawing: every thread is one strip, and its blur is worked out, not sampled ----
const gl = document.querySelector("#film").getContext("webgl2", { preserveDrawingBuffer: true, antialias: false }); gl.getExtension("EXT_color_buffer_float"); gl.getExtension("OES_texture_float_linear");
function program(vertex, fragment) {
  const p = gl.createProgram();
  for (const [kind, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(kind); gl.shaderSource(s, "#version 300 es\nprecision highp float; precision highp int;\n" + code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  ["a", "b", "form", "ink", "bend"].forEach((name, i) => gl.bindAttribLocation(p, i, name)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const at = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const u = gl.getActiveUniform(p, i); at[u.name] = [gl.getUniformLocation(p, u.name), u.type]; }
  return (values) => { gl.useProgram(p); let unit = 0; for (const [name, v] of Object.entries(values)) { if (!at[name]) continue; const [where, type] = at[name]; if (type === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(where, unit++); } else [v].flat().length === 1 ? gl.uniform1f(where, v) : gl[`uniform${v.length}fv`](where, v); } };
}
// Thing: 0 thread, 1 pin, 2 head of a pin, 3 coil round a pin.
const strip = (shadow) => program(`
    in vec4 a, b, form, ink; in vec2 bend; uniform vec4 X, Y, Z; uniform vec2 sun; uniform float soft;
    out vec2 on; flat out vec4 f; flat out vec4 tint; flat out vec2 across_; flat out float len, sag, up;
    void main() {
      vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); vec3 p = a.xyz, q = b.xyz; f = form; tint = ink; float pad = ${shadow ? "soft + p.z * .12" : "2."};
      ${shadow ? "p = vec3(p.xy + sun * p.z, 0.); q = vec3(q.xy + sun * q.z, 0.);" : ""}
      vec2 d = q.xy - p.xy; float thing = form.w; vec3 w;
      if (thing > 1.5) { on = (c * 2. - 1.) * (form.x + pad); w = p + vec3(on, 0); across_ = vec2(0, 1); len = 1.; sag = 0.; }
      else {
        if (length(d) < .01) { vec2 tilt = vec2(Z.x, Z.y); d = -tilt * 60. + vec2(.001, 0); }
        len = max(length(q.xy - p.xy), .01); vec2 dir = normalize(d); across_ = vec2(-dir.y, dir.x); sag = dot(bend, across_);
        float half_ = form.x + form.y + abs(sag) + pad; on = vec2(mix(-form.x * .4, len + form.x * .4, c.x), (c.y * 2. - 1.) * half_);
        w = thing > .5 ? mix(p, q, c.x) + vec3(across_ * on.y, 0) : p + (q - p) * on.x / len + vec3(across_ * on.y, 0); if (thing > .5) on.x = c.x;
      }
      up = a.z; vec4 h = vec4(w, 1); float z = dot(Z, h); gl_Position = vec4(dot(X, h), dot(Y, h), 0, z);
    }`, `
    in vec2 on; flat in vec4 f; flat in vec4 tint; flat in vec2 across_; flat in float len, sag, up; uniform vec2 sun; uniform vec3 light; uniform float soft, glint; out vec4 colour;
    ${NOISE}
    float pile(float x, float A) { return asin(clamp(x / A, -1., 1.)) / 3.14159265; }
    void main() {
      float r = f.x, thing = f.w, px = fwidth(on.y) * .75 ${shadow ? "+ soft + up * .10" : ""}; vec3 L = normalize(vec3(-sun, 1.15));
      if (thing > 1.5) {
        float d = length(on), a = smoothstep(r + px, r - px, d); if (a <= 0.) discard;
        ${shadow ? "colour = vec4(a * tint.a);" : `
        vec2 n = on / r; vec3 N = normalize(vec3(n * (thing > 2.5 ? cos(d * 1.35) * .9 : pow(length(n), 2.5) * 1.1), 1.)); float lit = max(dot(N, L), 0.);
        vec3 c = thing > 2.5 ? tint.rgb * (.30 + .85 * lit) * (.72 + .28 * smoothstep(-1., .3, cos(d * 1.35))) : tint.rgb * (.10 + .95 * lit * lit) * (1. - .45 * smoothstep(.5, 1., length(n))) + light * (2.6 * pow(max(dot(N, normalize(L + vec3(0, 0, 1))), 0.), 46.) + .22 * smoothstep(.55, .95, dot(N.xy, normalize(vec2(.7, .9)))) + glint * .5) * vec3(1, .86, .55);
        colour = vec4(c * light, 1) * a * tint.a;`}
        return;
      }
      float s = clamp(on.x / len, 0., 1.), d = on.y, blur = 0., cover;
      if (thing > .5) cover = smoothstep(r + px, r - px, abs(d));
      else {
        if (s > f.z) discard;
        // A string that swings A to each side spends most of its time at the ends: this is exactly how long it covers each point.
        float A = f.y * sin(3.14159 * s); d -= sag * 4. * s * (1. - s); A = max(A, px); blur = smoothstep(r * .15, r * 1.3, A); cover = pile(d + r, A) - pile(d - r, A);
      }
      if (cover <= .002) discard;
      ${shadow ? "colour = vec4(cover * tint.a);" : `
      float x = clamp(d / r, -1., 1.), along = on.x, ply = cos((along * 1.15 + x * r * 1.9) / r * 1.5), hair = noise(vec2(along * .9, d * 3.));
      vec3 N = normalize(vec3(across_ * x * 1.25, sqrt(max(.05, 1. - x * x)))); N = normalize(N + vec3(vec2(across_.y, -across_.x) * ply * .42, 0) * (1. - blur));
      float lit = mix(max(dot(N, L), 0.), .62, blur * .8); vec3 c = tint.rgb * (.26 + .92 * lit) * mix(.80 + .20 * ply, .96, blur) * (.92 + .16 * hair);
      if (thing > .5) c = tint.rgb * (.14 + .8 * lit) + light * .5 * pow(max(0., 1. - abs(x + .35) * 3.), 3.); else c += light * .10 * pow(max(dot(N, normalize(L + vec3(0, 0, 1))), 0.), 14.) * (1. - blur);
      colour = vec4(c * light, 1) * cover * tint.a;`}
    }`);
const inked = strip(false), shaded = strip(true);
const FULL = `out vec2 at; void main() { vec2 p = vec2(gl_VertexID == 1 ? 2 : 0, gl_VertexID == 2 ? 2 : 0); at = p; gl_Position = vec4(p * 2. - 1., 0, 1); }`;
const ground = program(FULL, `
    in vec2 at; out vec4 colour; uniform sampler2D dark; uniform vec4 X, Y, Z; uniform vec3 paint, light; uniform vec2 sun; uniform float leaf;
    ${NOISE}
    vec2 spot(vec2 n) { // the point of the board behind this point of the picture
      vec3 A = vec3(X.x - n.x * Z.x, X.y - n.x * Z.y, X.w - n.x * Z.w), B = vec3(Y.x - n.y * Z.x, Y.y - n.y * Z.y, Y.w - n.y * Z.w); float d = A.x * B.y - A.y * B.x; return vec2(A.y * B.z - A.z * B.y, A.z * B.x - A.x * B.z) / d; }
    float coat(vec2 p) { return fbm(p * vec2(.045, .012)) * 1.3 + fbm(p * vec2(.3, .055)) * .8 + noise(p * vec2(.9, .22)) * .22 + noise(p * .8) * .12 + fbm(p * .004) * 2.; }
    void main() {
      vec2 p = spot(at * 2. - 1.); float e = 1.2, h = coat(p); vec2 g = vec2(coat(p + vec2(e, 0)) - h, coat(p + vec2(0, e)) - h) / e;
      vec3 N = normalize(vec3(-g * 1.5, 1.)), L = normalize(vec3(-sun, 1.15)); float lit = max(dot(N, L), 0.) / max(L.z, .3);
      float wear = fbm(p * .0021 + 5.), chip = smoothstep(.80, .84, noise(p * .021 + 3.) * .6 + fbm(p * .11) * .55);
      vec3 c = paint * (.86 + .28 * wear); c = mix(c, c * .72 + .05, chip * .5);
      // Sun through a window we never see, with leaves in front of it.
      vec2 q = p * .00105 + sun * .2 + leaf; float leaves = smoothstep(.40, .60, fbm(q * vec2(1.6, 2.1) + vec2(0, leaf)) + .10);
      float sunny = mix(.62, 1., leaves) * (1. - .93 * texture(dark, at).r);
      colour = vec4(c * (vec3(.30, .34, .44) * (.8 + .2 * lit) + light * .92 * lit * sunny), 1);
    }`);
const finish = program(FULL, `
    in vec2 at; out vec4 colour; uniform sampler2D film; uniform vec4 Z; uniform float dist, frame, wide;
    ${NOISE}
    void main() {
      vec2 n = at * 2. - 1.; vec2 px = at * vec2(1920, 1080);
      // How deep the board lies here, against where the lens is focused.
      float deep = DEPTH(n), blur = clamp(abs(1. - dist / deep) * 62. - 2.2, 0., 17.), turn = hash(px) * 6.283; vec3 c = vec3(0); float all = 0.;
      for (int i = 0; i < 40; i++) { float k = float(i) + .5, a = k * 2.39996 + turn * step(1., blur); vec2 o = vec2(cos(a), sin(a)) * sqrt(k / 40.) * blur; vec3 s = textureLod(film, (px + o) / vec2(1920, 1080), min(3., blur * .16)).rgb; float w = 1. + 1.5 * dot(s, vec3(.3)); c += s * w; all += w; if (blur < .25) break; }
      c /= all; c += (textureLod(film, at, 5.).rgb - .5) * step(.5, textureLod(film, at, 5.).rgb) * vec3(.14, .08, .05);
      c *= 1. - .30 * dot(n * vec2(.9, .8), n * vec2(.9, .8)); c = c * 1.10; c = c * (1. + c * .10) / (1. + c * .30); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2));
      float m = dot(c, vec3(.3, .6, .1)); c += (vec3(noise(px * .7 + frame * 31.), noise(px * .7 + frame * 57. + 9.), noise(px * .7 + frame * 83. + 4.)) - .5) * mix(.030, .012, m); colour = vec4(c, 1);
    }`.replace("DEPTH(n)", "1. / max(1e-6, inv(n))").replace("void main()", "uniform vec3 slope; float inv(vec2 n) { return dot(slope, vec3(n, 1)); }\n    void main()"));
function sheet(w, h, inside, format, kind, mips) { const tex = gl.createTexture(), buffer = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, mips ? 7 : 1, inside, w, h); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.bindFramebuffer(gl.FRAMEBUFFER, buffer); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); return { tex, buffer }; }
const dark = sheet(1920, 1080, gl.R8), film = sheet(1920, 1080, gl.RGBA16F, 0, 0, true), store = gl.createBuffer(), strips = gl.createVertexArray(), none = gl.createVertexArray(), SIZE = 18;
gl.bindVertexArray(strips); gl.bindBuffer(gl.ARRAY_BUFFER, store); [[0, 4, 0], [1, 4, 4], [2, 4, 8], [3, 4, 12], [4, 2, 16]].forEach(([i, n, from]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, SIZE * 4, from * 4); gl.vertexAttribDivisor(i, 1); });
const lin = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

// ---- One frame ----
const LEAD = .24, HEAD = 56, WIND = 36;     // how long before its note a syllable is wound, and how high pins and thread stand
stage.draw((t) => {
  const frame = Math.floor(t * stage.fps + .01), part = partAt(t), look = part.look, k = part.size, out = [], late = Math.max(0, (t - part.from * BEAT) / ((part.to - part.from) * BEAT));
  const sun = look.sun[0].map((v, i) => mix(v, look.sun[1][i], Math.min(1, late))), thread = lin(look.thread), second = lin(look.second), cord = lin(look.string), brass = [.62, .38, .13];
  const put = (a, b, r, amp, shown, thing, ink, bend = [0, 0], alpha = 1) => out.push(...a, 0, ...b, 0, r, amp, shown, thing, ...ink, alpha, ...bend);
  const seen = new Set(); let word = [];
  part.rows.flat().forEach((s) => { word.push(s); if (s.joins) return; const all = word; word = []; if (t >= all[0].at - LEAD) stage.says(all.map((q) => q.text).join(""), () => all.forEach((q) => seen.add(q))); });
  // The last note lets the thread go: it slides off its pins, one stretch after another.
  const slip = part.slip ? part.rows.flat().at(-1).at + 1.6 : Infinity;

  // The band: under every row a low cord and three thin strings. The row that is being sung is the one that is played.
  const playing = part.rows.findLastIndex((row) => t >= row[0].at - .3 || row === part.rows[0]), now = t / BEAT, bar = Math.floor((now - part.from) / BAR);
  part.rows.forEach((row, r) => {
    const y = row.y + (HIGH + 78) * k, on = r === playing || part.view === "frame" ? 1 : 0;
    for (let i = 0; i < 4; i++) { let amp = 0; if (on) for (const hit of BAND) if (hit.string === i && t >= hit.at && t - hit.at < 2.5) amp = Math.max(amp, hit.loud * Math.exp((hit.at - t) / (i ? .34 : .5))); put([-1500, y + [44, 0, 14, 28][i] * k, 14], [part.wide + 1500, y + [44, 0, 14, 28][i] * k, 14], (i ? 2 : 5) * k, amp * (i ? 5 : 9) * k, 1, 0, cord); }
  });
  for (const [x, y] of part.pins) put([x, y, 0], [x, y, HEAD * k ** .5], 4.4 * k ** .5, 0, 1, 1, brass);
  const pins = [];
  for (const row of part.rows) row.forEach((s, i) => {
    if (!seen.has(s)) return;
    const since = t - s.at, note = s.notes.findLast((n) => t >= n.at) || s.notes[0], hum = ring(t - note.at, s.at + s.long - note.at), wound = Math.min(1, (since + LEAD) / LEAD) ** 1.6, total = s.ways.reduce((a, w) => a + w.length - 1, 0);
    const voices = note.high.length > 1 ? [[0, 0, thread], [OVER[0] * k, OVER[1] * k, second]] : [[0, 0, thread]], drawn = Math.min(1, Math.max(0, since / Math.max(s.long, .3))), pull = s.beats >= 5 && since > 0 && since < s.long ? drawn ** 1.5 * 15 * k : 0;
    for (const [v, [dx, dy, ink]] of voices.entries()) {
      const z = (WIND + v * 9) * k ** .5; let n = 0;
      const run = (p, q, r, amp, shown) => {
        const seed = Math.sin(p[0] * 12.9 + p[1] * 7.7 + v * 3) * 43758.5 % 1, off = Math.max(0, t - slip - Math.abs(seed) * .55 - (p[0] / part.wide) * .8), fall = 900 * off * off, swing = Math.min(1, off * 3) * 60 * k;
        put([p[0] + dx + seed * off * 160, p[1] + dy + fall, z + off * 60], [q[0] + dx - seed * off * 120, q[1] + dy + fall * (1 + seed * .35), z + off * 30], r, amp * (1 - Math.min(1, off * 5)), shown, 0, ink, [seed * swing, pull * (n % 2 ? .4 : 1) + swing]);
      };
      if (s.link && !v) run(...s.link, 2.6 * k ** .5, hum * 7 * k, Math.min(1, wound * 5));
      for (const way of s.ways) for (let j = 0; j + 1 < way.length; j++, n++) {
        const p = way[j], q = way[j + 1], long = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / long, ny = (q[0] - p[0]) / long, shown = Math.min(1, Math.max(0, wound * total - n)), many = v ? 2 : 4;
        if (shown > 0) for (let m = 0; m < many; m++) { const o = (m - (many - 1) / 2) * 5.6 * k ** .7; run([p[0] + nx * o, p[1] + ny * o], [q[0] + nx * o, q[1] + ny * o], 2.9 * k ** .6, hum * Math.min(1, long / 130) * (11 + m % 2 * 3) * k * (v ? .8 : 1), shown); }
      }
      if (t < slip) for (const [x, y] of s.pins) if (wound > .5) put([x + dx, y + dy, z], [0, 0, 0], 12.5 * k ** .6, 0, 1, 3, ink);
    }
  });
  const clap = Math.max(0, ...BAND.filter((h) => h.string === 9 && t >= h.at).map((h) => Math.exp((h.at - t) / .09)));
  for (const [x, y] of part.pins) put([x, y, HEAD * k ** .5], [0, 0, 0], 10.5 * k ** .5, 0, 1, 2, brass);

  const { X, Y, Z, dist, wide } = lens(camera(t)), count = out.length / SIZE, view = { X, Y, Z, sun, light: look.light, paint: lin(look.paint), dark: dark.tex, film: film.tex, soft: 2.4, glint: clap, leaf: t * .012 + part.n * 3.7, frame: frame % 97, dist, wide };
  // Depth behind each point of the picture: one over it is a slope, found from three points.
  const deep = (nx, ny) => { const a = [X[0] - nx * Z[0], X[1] - nx * Z[1], X[3] - nx * Z[3]], b = [Y[0] - ny * Z[0], Y[1] - ny * Z[1], Y[3] - ny * Z[3]], d = a[0] * b[1] - a[1] * b[0], x = (a[1] * b[2] - a[2] * b[1]) / d, y = (a[2] * b[0] - a[0] * b[2]) / d; return 1 / (Z[0] * x + Z[1] * y + Z[3]); }, mid = deep(0, 0);
  view.slope = [deep(1, 0) - mid, deep(0, 1) - mid, mid];
  gl.viewport(0, 0, 1920, 1080); gl.bindVertexArray(strips); gl.bindBuffer(gl.ARRAY_BUFFER, store); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.DYNAMIC_DRAW); gl.enable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER, dark.buffer); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.blendEquation(gl.MAX); shaded(view); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
  gl.bindFramebuffer(gl.FRAMEBUFFER, film.buffer); gl.disable(gl.BLEND); gl.bindVertexArray(none); ground(view); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(strips); inked(view); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count); gl.disable(gl.BLEND);
  gl.bindTexture(gl.TEXTURE_2D, film.tex); gl.generateMipmap(gl.TEXTURE_2D);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindVertexArray(none); finish(view); gl.drawArrays(gl.TRIANGLES, 0, 3);
});

// ---- The band: what plays under the tune, worked out from the chords. String 0 is the low cord, 9 the clap. ----
const BAND = [];
for (const part of [{ from: 0, bars: Array(INTRO / BAR).fill(SONG[0].bars[0]), n: -1, view: "follow" }, ...SONG]) part.bars.forEach((notes, i) => {
  const at = (part.from + i * BAR) * BEAT, full = part.view === "frame" && !part.slip, end = part.slip ? part.rows.flat().at(-1).at : Infinity, last = at >= end - .01;
  if (at > end + .01) return;
  BAND.push({ string: 0, at, loud: 1, high: 36 + (notes[0] % 12 > 7 ? notes[0] - 12 : notes[0]) % 24 });
  for (let j = 0; j < BAR * 2; j++) { const which = (full ? [0, 1, 2, 1, 2, 1] : [null, 1, null, 2, null, 0])[j % 6]; if (which !== null && !last) BAND.push({ string: which + 1, at: at + j * BEAT / 2 + .001 * j, loud: full ? .75 - (j % 2) * .25 : .62, high: 60 + notes[which] % 12 }); }
  if (full) BAND.push({ string: i % 2 ? 9 : 8, at, loud: 1 }); else if (part.n >= 0 && !last && i >= part.bars.length / 2) BAND.push({ string: 8, at, loud: .55 });
});
