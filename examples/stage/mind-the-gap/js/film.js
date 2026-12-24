// ---- The story. Everything one would change stands here. ----
// The board is 6400 by 3600. A line is a list of corners, [x, y, how round], and lines run in steps of 45 degrees.
// Two lines that travel together are GAP apart. `goes` says when the end of a line gets where: a time and the name of
// a station (its x or y on the line), or a time and a corner by number.
const GAP = 56;
const LINES = {
  mum: { colour: "#d8281e", name: "Mum", way: [[330, 1010], [760, 1010], [1540, 230], [1760, 230], [2122, 592], [3360, 592, 40], [3388, 564, 40], [5696, 564, 176], [5696, 2300, 150], [900, 2300, 150], [900, 2994, 176], [1560, 2994], [1794, 2760], [3960, 2760], [4166, 2966], [4760, 2966], [4940, 2786], [6190, 2786]],
    goes: [[0, 0], [2, "First Bike"], [2.6, "First Bike"], [6, "Art School"], [6.4, "Art School"], [8, "Somebody Else’s Birthday"], [8.5, "Somebody Else’s Birthday"], [9.5, "One Umbrella"], [9.7, "One Umbrella"], [10.5, "Two Toothbrushes"], [11.6, "Two Toothbrushes"], [13.4, "Me"], [15.4, "Me"], [16.6, "First Word: Duck"], [17.2, "First Word: Duck"], [18.5, "The Sea"], [18.9, "The Sea"], [20.4, "No Stabilisers"], [20.6, "No Stabilisers"], [22.1, "Fine"], [22.6, "Fine"], [23.6, "Fine."], [24.2, "Fine."], [25.2, "I Said Fine."], [26.2, "I Said Fine."], [30.4, [4980, 2300]], [31.8, [4860, 2300]], [34.5, "PE Kit"], [37.6, [1500, 2300]], [41.5, [1300, 2300]], [46, "Moving Day"], [48.6, "Moving Day"], [54, [3700, 2760]], [57, "Row One"], [59.4, "Row One"], [63, [5300, 2786]], [71, 17]] },
  dad: { colour: "#1f4fc4", name: "Dad", way: [[330, 230], [760, 230], [1540, 1010], [1760, 1010], [2122, 648], [3360, 648, 40], [3388, 676, 40], [5584, 676, 64], [5584, 1620, 150], [420, 1620, 150], [420, 3106, 176], [1560, 3106], [1794, 3340], [3960, 3340], [4166, 3134], [4760, 3134], [4940, 3314], [6190, 3314]],
    goes: [[.9, 0], [2.5, "Drum Kit"], [3, "Drum Kit"], [6.5, "No More Drum Kit"], [6.8, "No More Drum Kit"], [8, "Somebody Else’s Birthday"], [8.5, "Somebody Else’s Birthday"], [9.5, "One Umbrella"], [9.7, "One Umbrella"], [10.5, "Two Toothbrushes"], [11.6, "Two Toothbrushes"], [13.5, "Me"], [15.4, "Me"], [16.6, "First Word: Duck"], [17.2, "First Word: Duck"], [18.5, "The Sea"], [18.9, "The Sea"], [20.5, "No Stabilisers"], [20.6, "No Stabilisers"], [22, "Fine"], [22.6, "Fine"], [23.5, "Fine."], [24.2, "Fine."], [25, "I Said Fine."], [26, "I Said Fine."], [29.6, [4980, 1620]], [31.6, [4860, 1620]], [33, "Sofa Bed"], [35.75, [3100, 1620]], [37.4, [1300, 1620]], [41.5, [1100, 1620]], [46.5, "Moving Day"], [48.7, "Moving Day"], [54, [3700, 3340]], [57.2, "Row One"], [59.4, "Row One"], [63, [5300, 3314]], [71, 17]] },
  me: { colour: "#ffc60a", name: "Me", way: [[3700, 620], [5640, 620], [5640, 1960], [5200, 1960], [4916, 1676], [4736, 1676], [4168, 2244], [3988, 2244], [3420, 1676], [3240, 1676], [2672, 2244], [2492, 2244], [1924, 1676], [1744, 1676], [1460, 1960], [660, 1960], [660, 3050], [2700, 3050, 40], [2728, 3022, 40], [5060, 3022, 40], [5088, 2994, 40], [6190, 2994]],
    goes: [[14, "Me"], [15.6, "Me"], [17.5, "First Word: Duck"], [17.7, "First Word: Duck"], [18.8, "The Sea"], [18.9, "The Sea"], [20, "No Stabilisers"], [20.5, "No Stabilisers"], [22.2, "Fine"], [22.7, "Fine"], [23.8, "Fine."], [24.3, "Fine."], [25.4, "I Said Fine."], [26.6, "I Said Fine."], [29.2, "The Stairs"], [31.8, "The Stairs"], [33, "Sofa Bed"], [33.4, "Sofa Bed"], [34.6, "PE Kit"], [34.85, "PE Kit"], [35.85, "Also PE Kit"], [36, "Also PE Kit"], [36.85, "Christmas"], [36.95, "Christmas"], [37.7, "Christmas Again"], [37.8, "Christmas Again"], [38.6, 14], [41.6, 14], [43, "Own Front Door Key"], [43.5, "Own Front Door Key"], [47, "Moving Day"], [48.9, "Moving Day"], [50, "First Rent"], [50.3, "First Rent"], [51.3, "Burnt Rice"], [51.6, "Burnt Rice"], [53, "Somebody Else’s Birthday"], [53.8, "Somebody Else’s Birthday"], [54.8, "One Umbrella"], [55, "One Umbrella"], [57.1, "Row One"], [59.8, "Row One"], [62.6, [5400, 2994]], [71, 21]] },
  sam: { colour: "#1f9a55", name: "Sam", way: [[2180, 3500], [2560, 3500], [2982, 3078], [5060, 3078, 40], [5088, 3106, 40], [6190, 3106]],
    goes: [[49.4, 0], [50.6, "Broken Arm"], [51, "Broken Arm"], [53.1, "Somebody Else’s Birthday"], [53.8, "Somebody Else’s Birthday"], [54.8, "One Umbrella"], [55, "One Umbrella"], [57.2, "Row One"], [59.8, "Row One"], [62.6, [5400, 3106]], [71, 5]] },
};
// Name, second line, which lines stop there and where, and where the name stands: at [x, y], left, middle or right.
const STOPS = [
  ["First Bike", "", { mum: [520, 1010] }, [520, 940], "center"], ["Drum Kit", "", { dad: [520, 230] }, [520, 350], "center"],
  ["Art School", "", { mum: [1650, 230] }, [1650, 150], "center"], ["No More Drum Kit", "", { dad: [1650, 1010] }, [1650, 1130], "center"],
  ["Somebody Else’s Birthday", "", { mum: [2260, 592], dad: [2260, 648] }, [2230, 770], "left"],
  ["One Umbrella", "", { mum: [2660, 592], dad: [2660, 648] }, [2620, 510], "center"], ["Two Toothbrushes", "", { mum: [3110, 592], dad: [3110, 648] }, [3130, 510], "center"],
  ["Me", "3.4 kg", { mum: [3700, 564], dad: [3700, 676], me: [3700, 620] }, [3700, 420], "center"],
  ["First Word: Duck", "", { mum: [4200, 564], dad: [4200, 676], me: [4200, 620] }, [4200, 800], "center"],
  ["The Sea", "", { mum: [4660, 564], dad: [4660, 676], me: [4660, 620] }, [4660, 480], "center"],
  ["No Stabilisers", "", { mum: [5130, 564], dad: [5130, 676], me: [5130, 620] }, [5130, 800], "center"],
  ["Fine", "", { mum: [5696, 960], dad: [5584, 960], me: [5640, 960] }, [5760, 980], "left"], ["Fine.", "", { mum: [5696, 1140], dad: [5584, 1140], me: [5640, 1140] }, [5760, 1160], "left"],
  ["I Said Fine.", "", { mum: [5696, 1320], dad: [5584, 1320], me: [5640, 1320] }, [5760, 1340], "left"],
  ["The Stairs", "listening", { me: [5260, 1960] }, [5260, 2070], "center"],
  ["Sofa Bed", "Friday", { dad: [4826, 1620], me: [4826, 1676] }, [4826, 1500], "center"], ["PE Kit", "Sunday", { mum: [4078, 2300], me: [4078, 2244] }, [4078, 2420], "center"],
  ["Also PE Kit", "Friday", { dad: [3330, 1620], me: [3330, 1676] }, [3330, 1500], "center"], ["Christmas", "Sunday", { mum: [2582, 2300], me: [2582, 2244] }, [2582, 2420], "center"],
  ["Christmas Again", "Friday", { dad: [1834, 1620], me: [1834, 1676] }, [1834, 1500], "center"],
  ["Own Front Door Key", "", { me: [1060, 1960] }, [1060, 2080], "center"],
  ["Moving Day", "both cars", { mum: [1300, 2994], dad: [1300, 3106], me: [1300, 3050] }, [1300, 2860], "center"],
  ["First Rent", "", { me: [1960, 3050] }, [1960, 2970], "center"], ["Burnt Rice", "", { me: [2330, 3050] }, [2330, 3170], "center"],
  ["Broken Arm", "", { sam: [2360, 3500] }, [2360, 3430], "center"],
  ["Somebody Else’s Birthday", "", { me: [3200, 3022], sam: [3200, 3078] }, [3200, 2940], "center"],
  ["One Umbrella", "", { me: [3660, 3022], sam: [3660, 3078] }, [3660, 3200], "center"],
  ["Row One", "", { mum: [4460, 2966], me: [4460, 3022], sam: [4460, 3078], dad: [4460, 3134] }, [4460, 2880], "center"],
];
// What the station says, from when to when. A name in braces is that line's disc.
const SAYS = [[0, 4.1, "The {me} line is not open yet. Please use {mum} or {dad}."], [4.3, 7.2, "This is not an interchange."], [7.9, 11.2, "Change here for each other."], [11.7, 14, "Please move over and make room."], [14.3, 18, "The {me} line is now open."], [22.6, 26.6, "There is a delay. Nobody says why."], [27.4, 31.6, "Please mind the gap between {mum} and {dad}."], [32.2, 35, "Change at Friday. Change at Sunday."], [35.2, 38.2, "Please take all your belongings with you."], [38.8, 43.2, "This is the only connection between {mum} and {dad}."], [46.2, 49, "Both lines are stopping here today."], [53, 55.8, "Change here for each other."], [57, 59.4, "All change, please."], [59.9, 63.6, "Please move over and make room."], [66.2, 73, "There is a good service on all lines."]];
// The camera: when, what it looks at (the ends of lines, or a place), how much of the board it sees, and how it is turned (roll, yaw, pitch).
const CAMERA = [[0, [430, 985], 520, [-4, 26, 34]], [1.6, ["mum"], 760, [-3, 22, 34]], [3.4, ["mum", "dad"], 2000, [-1, 8, 24]], [4.6, [1200, 620], 1650, [0, -4, 22]], [6.6, [1560, 650], 2350, [1, -10, 22]], [8, [2330, 640], 1300, [2, -18, 30]], [11, [3060, 640], 1350, [-1, 10, 30]], [13.4, [3660, 610], 1050, [-3, 20, 34]], [15.4, [3760, 610], 980, [-3, 16, 34]], [17.5, ["me"], 1500, [-1, 8, 28]], [20, ["me"], 1650, [1, -10, 28]], [22.2, ["me"], 1500, [4, -14, 22]], [25.4, ["me"], 1300, [3, -8, 26]], [28.6, [5330, 1930], 1950, [0, 6, 20]], [31.4, ["me"], 1500, [-1, 14, 26]], [33, ["me"], 1750, [1, 10, 26]], [34.7, ["me"], 2300, [0, -6, 22]], [36.6, [2950, 1960], 3900, [0, -4, 14]], [38.6, [3080, 1960], 5000, [0, 2, 8]], [42, [3000, 1960], 4650, [0, 4, 8]], [44.2, [900, 2500], 2700, [2, 14, 18]], [47, [1320, 3010], 1450, [-2, 20, 30]], [48.8, [1360, 3010], 1350, [-2, 16, 32]], [51, ["me"], 1500, [-1, 6, 28]], [53.2, [3240, 3060], 1350, [1, -12, 30]], [55, ["me"], 2300, [1, -6, 22]], [57.4, [4440, 3030], 1500, [2, -14, 28]], [59.6, [4540, 3040], 1080, [2, -14, 32]], [62.6, ["me", "sam"], 1000, [-2, 14, 34]], [64.5, [5560, 3050], 1050, [-3, 18, 34]], [68.4, [3200, 1790], 7760, [0, 0, 0]], [73, [3200, 1790], 7680, [0, 0, 0]]];
const SPRING = 62.6;                       // from here on the next line is marked out
const CHIPS = [[118, 760, 26], [2900, 92, 20], [6322, 1480, 34], [1010, 3532, 22], [66, 2700, 30], [5010, 2500, 9], [3480, 930, 7], [612, 1034, 5], [2478, 672, 6], [3866, 542, 6], [4386, 640, 4], [5706, 1066, 6], [5562, 1236, 7], [4520, 1878, 6], [1222, 2972, 6], [4300, 3148, 5], [4646, 2946, 6], [3452, 3090, 4]];   // where the enamel is gone, down to the iron: x, y, how large
const SEAMS = [[1480, 3880, 5436], [1222, 2494]];   // the plates it is made of: where one ends and the next begins, across and down. Each corner has its screw.
// Pale ground under the lines: x, y, width, height, colour. And large quiet words.
const GROUND = [[1700, 1800, 3260, 320, "#e6dcc0"], [4380, 60, 900, 330, "#e6dcc0"], [2480, 860, 1500, 360, "#d9dad8"], [420, 420, 260, 400, "#d9dad8"], [5880, 1700, 420, 700, "#d9dad8"], [3380, 3420, 1300, 120, "#e6dcc0"]];
const PLACES = [["Dad’s", [2950, 1370], 190, "#77787a", 22], ["Mum’s", [3330, 2640], 190, "#77787a", 22], ["Forty minutes by car", [3330, 1982], 62, "#6f6440", 22], ["The Park", [3230, 1056], 60, "#8f9092", 3], ["nearly", [1336, 636], 46, "#4c4d50", 4.7]];

// ---- Lines as straight pieces and round corners ----
const WIDE = 52, HIGH = 3600, LONG = 6400;
function pieces(way) {
  const out = []; let s = 0, from = way[0];
  for (let i = 1; i < way.length; i++) {
    const [x, y, round = 130] = way[i], next = way[i + 1], a = [x - from[0], y - from[1]], al = Math.hypot(...a), u = a.map((v) => v / al);
    if (!next) { out.push({ a: from, b: [x, y], s, to: s += al }); break; }
    const b = [next[0] - x, next[1] - y], bl = Math.hypot(...b), v = b.map((q) => q / bl), cross = u[0] * v[1] - u[1] * v[0], turn = Math.atan2(cross, u[0] * v[0] + u[1] * v[1]), cut = round * Math.tan(Math.abs(turn) / 2), p = [x - u[0] * cut, y - u[1] * cut], side = Math.sign(turn);
    out.push({ a: from, b: p, s, to: s += Math.hypot(p[0] - from[0], p[1] - from[1]) });
    const c = [p[0] - u[1] * round * side, p[1] + u[0] * round * side], start = Math.atan2(p[1] - c[1], p[0] - c[0]);
    out.push({ c, round, start, turn, s, to: s += Math.abs(turn) * round, corner: i }); from = [x + v[0] * cut, y + v[1] * cut];
  }
  return out;
}
const at = (line, s) => { const q = line.pieces.find((q) => s <= q.to) || line.pieces.at(-1), p = Math.min(1, Math.max(0, (s - q.s) / (q.to - q.s || 1))); if (q.c) { const g = q.start + q.turn * p; return [q.c[0] + Math.cos(g) * q.round, q.c[1] + Math.sin(g) * q.round]; } return [0, 1].map((i) => q.a[i] + (q.b[i] - q.a[i]) * p); };
const along = (line, [x, y]) => { let best = 1e9, where = 0; for (const q of line.pieces) if (!q.c) { const d = [q.b[0] - q.a[0], q.b[1] - q.a[1]], l = Math.hypot(...d), p = Math.min(1, Math.max(0, ((x - q.a[0]) * d[0] + (y - q.a[1]) * d[1]) / l / l)), far = Math.hypot(q.a[0] + d[0] * p - x, q.a[1] + d[1] * p - y); if (far < best - .01) { best = far; where = q.s + p * l; } } return where; };
const ids = Object.keys(LINES), ease = (p) => (p = Math.min(1, Math.max(0, p)), p * p * (3 - 2 * p)), mix = (a, b, p) => a + (b - a) * p;
const stops = STOPS.map(([name, small, dots, place, side]) => ({ name, small, dots, place, side, at: 1e9 }));
for (const id of ids) {
  const line = LINES[id]; line.pieces = pieces(line.way);
  let last = 0; line.keys = line.goes.map(([t, where]) => {
    let s; if (typeof where === "number") s = where === 0 ? 0 : where === line.way.length - 1 ? line.pieces.at(-1).to : line.pieces.find((q) => q.corner === where).s;
    else if (Array.isArray(where)) s = along(line, where);
    else { const all = stops.filter((s) => s.name === where && s.dots[id]).map((stop) => [along(line, stop.dots[id]), stop]), [far, stop] = all.find(([far]) => far >= last - 1); s = far; stop.calls ??= {}; stop.calls[id] ??= t; stop.at = Math.min(stop.at, t); }
    last = s; return [t, s];
  });
}
// How far a line has come, starting and braking as a train does.
const grown = (line, t) => { const k = line.keys; if (t < k[0][0]) return -1; const i = k.findLastIndex((q) => t >= q[0]); if (i === k.length - 1) return k[i][1]; const p = (t - k[i][0]) / (k[i + 1][0] - k[i][0]); return mix(k[i][1], k[i + 1][1], ease(p)); };
// A line that runs through a stop without waiting gets its dot as it passes.
for (const stop of stops) for (const id of Object.keys(stop.dots)) if (stop.calls?.[id] === undefined) { const s = along(LINES[id], stop.dots[id]); let t = 0; while (t < 80 && grown(LINES[id], t) < s) t += 1 / 30; (stop.calls ??= {})[id] = t; }

// ---- The camera ----
function look(t) {
  const out = { x: 0, y: 0, wide: 0, turn: [0, 0, 0] }, N = 20, place = (what, t) => typeof what[0] === "number" ? what : what.map((id) => at(LINES[id], Math.max(0, grown(LINES[id], t)))).reduce((a, p) => [a[0] + p[0] / what.length, a[1] + p[1] / what.length], [0, 0]);
  for (let n = 0; n < N; n++) {
    const now = Math.max(0, t + .4 - .8 * n / (N - 1)), i = Math.min(CAMERA.length - 2, CAMERA.findLastIndex((c) => now >= c[0])), a = CAMERA[i], b = CAMERA[i + 1], p = ease((now - a[0]) / (b[0] - a[0])), from = place(a[1], now), to = place(b[1], now);
    out.x += mix(from[0], to[0], p) / N; out.y += mix(from[1], to[1], p) / N; out.wide += Math.exp(mix(Math.log(a[2]), Math.log(b[2]), p)) / N; out.turn.forEach((_, j) => out.turn[j] += mix(a[3][j], b[3][j], p) / N);
  }
  const calm = Math.min(1, 1500 / out.wide); out.x += Math.sin(t * .7) * 5 * calm; out.y += Math.sin(t * .9 + 2) * 4 * calm + out.wide * .045; return out;   // a little lower: the sign covers the foot of the picture
}
const mul = (a, b) => a.map((_, i) => [0, 1, 2].reduce((v, k) => v + a[Math.floor(i / 3) * 3 + k] * b[k * 3 + i % 3], 0));
function lens({ x, y, wide, turn }) {
  const [r, h, p] = turn.map((d) => d * Math.PI / 180), F = 1 / Math.tan(15 * Math.PI / 180), dist = wide / 2 * F, c = Math.cos, s = Math.sin;
  const R = mul([1, 0, 0, 0, c(p), -s(p), 0, s(p), c(p)], mul([c(h), 0, s(h), 0, 1, 0, -s(h), 0, c(h)], [c(r), -s(r), 0, s(r), c(r), 0, 0, 0, 1])), row = (v, m, d) => [...v.map((q) => q * m), -(v[0] * x + v[1] * y) * m + d];
  return { X: row(R.slice(0, 3), F, 0), Y: row(R.slice(3, 6), -F * 16 / 9, 0), Z: row(R.slice(6, 9), -1, dist), dist, eye: [x + R[6] * dist, y + R[7] * dist, R[8] * dist] };
}

// ---- Drawing ----
const gl = document.querySelector("#film").getContext("webgl2", { preserveDrawingBuffer: true, antialias: false }); gl.getExtension("EXT_color_buffer_float"); gl.getExtension("OES_texture_float_linear"); const fine = gl.getExtension("EXT_texture_filter_anisotropic");
function program(vertex, fragment) {
  const p = gl.createProgram(); for (const [kind, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(kind); gl.shaderSource(s, "#version 300 es\nprecision highp float; precision highp int;\n" + code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const at = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const u = gl.getActiveUniform(p, i); at[u.name.replace("[0]", "")] = [gl.getUniformLocation(p, u.name), u.type]; }
  const size = { [gl.FLOAT_VEC2]: 2, [gl.FLOAT_VEC3]: 3, [gl.FLOAT_VEC4]: 4 };
  return (values) => { gl.useProgram(p); let unit = 0; for (const [name, v] of Object.entries(values)) { if (!at[name]) continue; const [where, type] = at[name]; if (type === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(where, unit++); } else if (type === gl.INT) gl.uniform1i(where, v); else if (type === gl.FLOAT) gl.uniform1f(where, v); else gl[`uniform${size[type]}fv`](where, v); } };
}
const FULL = `out vec2 at; void main() { vec2 p = vec2(gl_VertexID == 1 ? 2 : 0, gl_VertexID == 2 ? 2 : 0); at = p; gl_Position = vec4(p * 2. - 1., 0, 1); }`;
const printed = program(`uniform vec4 X, Y, Z, box; out vec2 on; void main() { on = vec2(gl_VertexID & 1, gl_VertexID >> 1); vec4 h = vec4(box.xy + on * box.zw, 0, 1); gl_Position = vec4(dot(X, h), dot(Y, h), 0, dot(Z, h)); }`, `in vec2 on; out vec4 colour; uniform sampler2D word; uniform float shown; void main() { colour = texture(word, on) * shown; }`);
const enamel = program(FULL, `
    in vec2 at; out vec4 colour; uniform sampler2D ink, ways, glass, marks, worn; uniform vec4 X, Y, Z, ground[6], dots[80]; uniform vec3 eye, paints[4], under[6], across; uniform vec2 down; uniform vec4 far, first, last; uniform float unit, time, train; uniform int spots;
    ${NOISE}
    vec2 spot(vec2 n) { vec3 A = vec3(X.x - n.x * Z.x, X.y - n.x * Z.y, X.w - n.x * Z.w), B = vec3(Y.x - n.y * Z.x, Y.y - n.y * Z.y, Y.w - n.y * Z.w); float d = A.x * B.y - A.y * B.x; return vec2(A.y * B.z - A.z * B.y, A.z * B.x - A.x * B.z) / d; }
    float box(vec2 p, vec2 a, vec2 s, float r) { vec2 q = abs(p - a - s * .5) - s * .5 + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
    // What the enamel mirrors: rows of tubes under the ceiling, not all of them as bright, posters on the far side
    // between dark columns, and now and then the windows of a train. The spread is how blurred it comes back.
    vec3 hall(vec3 p, vec3 r, float spread) {
      float up = max(r.z, .05); vec2 q = (p.xy + r.xy * (2600. * unit - p.z) / up - eye.xy) / unit, w = p.xy / unit + r.xy * 2600. / up;
      float soft = 70. + spread, id = floor(w.x / 2300.), cell = abs(fract(w.x / 2300.) - .5) * 2300.; vec3 c = vec3(.030, .033, .036) + vec3(.05, .052, .05) * smoothstep(400., -2600., q.y);
      float tube = 0.; for (int i = 0; i < 5; i++) { float y = 1330. + 1020. * float(i), high = abs(q.y + y), own = .5 + .4 * hash(vec2(id, y)); own *= hash(vec2(id + 5., y)) < .2 ? .22 : 1.; tube += own * exp(-.42 * float(i)) * (smoothstep(90. + soft, 90. - min(soft, 80.), high) * smoothstep(1040. + soft * .3, 1000. - soft * .3, cell) + .10 * smoothstep(420. + soft, 120., high) * smoothstep(1130. + soft, 900., cell)); }
      c += vec3(1., 1.02, .98) * 3.1 * tube * (260. / (260. + spread));
      float n = floor(w.x / 1250.), a = abs(fract(w.x / 1250.) - .5) * 1250.; c += (vec3(1.25, 1.12, .92) + 1.1 * (vec3(hash(vec2(n, 1)), hash(vec2(n, 2)), hash(vec2(n, 3))) - .5)) * smoothstep(400. + soft, 400. - soft, a) * smoothstep(620. + soft, 620. - soft, abs(q.y - 700.)); c *= 1. - .6 * smoothstep(120. + soft, 60., abs(fract(w.x / 3750. + .5) - .5) * 3750.) * step(-1100., q.y);
      float window = smoothstep(290. + soft * .5, 290. - soft * .5, abs(fract((w.x - train * 2600.) / 900.) - .5) * 900.) * smoothstep(420., 330., abs(q.y - 900.)); float here = smoothstep(0., .5, train) * smoothstep(3.2, 2.4, train); c += vec3(1.1, .95, .70) * .9 * window * here;
      return c;
    }
    void main() {
      vec2 p = spot(at * 2. - 1.); float px = max(length(dFdx(p)), length(dFdy(p))) * .7; vec3 dir = normalize(vec3(p, 0) - eye);
      float board = box(p, vec2(0), vec2(6400, 3600), 70.);
      const vec3 WHITE = vec3(.80, .795, .755); const mat2 TURN = mat2(.8, .6, -.6, .8);
      vec3 base = WHITE; vec2 slope = vec2(0); float gloss = 1., bend = 0., rough = 0., laid = 0.;
      if (board < 60.) {
        // The glass itself: skin holds the orange peel (rg), the grains it was sifted on with (b) and how far these nibble at an edge (a).
        vec4 skin = (texture(glass, p / 512.) + texture(glass, TURN * p / 733. + .37)) * .7; vec2 seat = p / vec2(6400, 3600); vec3 time_ = texture(worn, seat).rgb; vec2 mark = texture(marks, seat).rg;
        base *= 1.0 + .07 * noise(p * .0012) + skin.b * .022; base *= mix(vec3(1), vec3(.985, .955, .87), .75 * smoothstep(.40, .85, noise(p * .0019 + 7.)));
        for (int i = 0; i < 6; i++) base = mix(base, under[i] * (1. + skin.b * .06), smoothstep(px, -px, box(p, ground[i].xy, ground[i].zw, 56.) + skin.a * 1.6));
        vec4 word = texture(ink, at + skin.ra * vec2(1, -1) * min(.7, .4 / px) / vec2(1920, 1080)); base = base * (1. - word.a) + word.rgb * (1. + .05 * skin.b); float dull = 1. - .93 * word.a;
        // The lines, one over the other. Colour is glass over white: the thicker it lies, the deeper it gets, and it pools along the edge.
        for (int l = 0; l < 4; l++) {
          if (far[l] < 0.) continue; float best = 1e6, s = 0.; vec2 off = vec2(0);
          for (int i = int(first[l]); i < int(last[l]); i++) {
            vec4 b = texelFetch(ways, ivec2(1, i), 0); if (b.y > far[l]) break; vec4 a = texelFetch(ways, ivec2(0, i), 0); vec2 near; float here;
            if (b.x < .5) { vec2 d = a.zw - a.xy; float len = b.z - b.y; vec2 u = d / max(len, .001); here = clamp(dot(p - a.xy, u), 0., min(len, far[l] - b.y)); near = a.xy + u * here; }
            else { vec4 c = texelFetch(ways, ivec2(2, i), 0); float len = min(b.z, far[l]) - b.y, sgn = sign(c.y), g = atan(p.y - a.y, p.x - a.x) - c.x; g = mod(g * sgn + 1.5708, 6.28318) - 1.5708; here = clamp(g * a.z, 0., len); float w = c.x + sgn * here / a.z; near = a.xy + vec2(cos(w), sin(w)) * a.z; }
            float d = distance(p, near); if (d < best) { best = d; s = b.y + here; off = (p - near) / max(d, .001); }
          }
          float R = 26., back = far[l] - s, wet = exp(-back / 90.) * smoothstep(0., 60., far[l] + 1.), k = float(l) * 9.; R += 3. * wet * smoothstep(0., 20., far[l]); if (best > R + 40.) continue;
          R += (noise(p * .021 + k) - .5) * 1.3 + skin.a * .55;
          float shade = exp(-max(best - R, 0.) / 5.) * (.35 + .65 * max(0., dot(off, normalize(vec2(.30, .9))))); base *= 1. - .46 * shade * step(R, best);
          base = mix(base, WHITE * .90 * (1. + skin.b * .05), smoothstep(R + 3.4 + px, R + 3.4 - px, best) * (1. - smoothstep(R + px, R - px, best)));
          float inside = smoothstep(R + px, R - px, best); if (inside <= 0.) continue;
          float x = clamp(best / R, 0., 1.), lip = pow(x, 5.), side = dot(off, vec2(.7, .7)) * best;
          float thick = 1.04 + .34 * (noise(vec2(s * .0045 + k, 3.)) - .5) + .22 * (noise(vec2(s * .021 + k, side * .05)) - .5) + .07 * (noise(p * .16 + k) - .5) + skin.b * .07 + .50 * smoothstep(.76, 1., x) - .12 * smoothstep(.50, .76, x) + .25 * wet;
          vec3 paint = exp(log(clamp(paints[l], .004, .97)) * thick) * (1. - .10 * thick + .10);
          base = mix(base, paint, inside); slope = mix(slope, off * (lip * .86 + wet * x * .24), inside); bend = mix(bend, .86 * 5. * pow(x, 4.) / R + wet * .01 + (back < .01 ? (lip * .86 + wet * x * .24) / max(best, 5.) : 0.), inside); gloss = mix(gloss, 1.7, inside); dull = mix(dull, 1., inside); laid = max(laid, inside);
        }
        // The stops: black, fired into the same skin, so they mirror what the line mirrors.
        for (int i = 0; i < spots; i++) { vec4 d = dots[i]; float r = distance(p, d.xy) + (skin.a * .5 + (noise(p * .09 + d.xy) - .5) * 1.1) * min(1., d.z / 15.); if (r > d.z + 12.) continue; float in_ = smoothstep(d.z + px, d.z - px, r); base *= 1. - .42 * exp(-max(r - d.z, 0.) / 1.8) * step(.5, d.z); base = mix(base, vec3(.015, .014, .017) * (1. + .5 * skin.b) + .012 * noise(p * .16), in_); slope += (p - d.xy) / max(r, 1.) * .06 * smoothstep(3.5, 0., abs(r - d.z)); }
        gloss *= dull; float pale = smoothstep(.02, .45, dot(base, vec3(.33)));
        // What the oven left: pinholes, some with a rusty ring. They come in flocks.
        for (int i = 0; i < 2; i++) { float size = i == 0 ? 46. : 17.; vec2 cell = floor(p / size + float(i) * 7.3), at_ = (cell - float(i) * 7.3 + .25 + .5 * vec2(hash(cell), hash(cell + 71.))) * size; float flock = smoothstep(.42, .80, noise(at_ * .004 + 3.)), big = step(i == 0 ? .94 : 1. - .09 * flock, hash(cell + 9.)) * (i == 0 ? .5 + 1.7 * pow(hash(cell + 31.), 3.) : .35 + .5 * hash(cell + 31.)); if (big < .1) continue;
          vec2 q = p - at_; float r = length(q * (1. + .25 * skin.ra)), seen = min(1., 1.5 * big / px); base *= mix(vec3(1), vec3(.74, .56, .38), .55 * smoothstep(big * 3.6, big, r) * step(.6, hash(cell + 4.)) * pale * seen); base = mix(base, mix(vec3(.10, .09, .085), vec3(.025, .017, .013), pale), smoothstep(big + px, big - px * .3, r) * .85 * seen); slope += q / max(r, .1) * .35 * smoothstep(big * 1.2, 0., abs(r - big * 1.3)) * seen; }
        // What people did: wiped it in wide arcs, dragged keys and fingernails along the routes, knocked it until it cracked.
        vec2 arm = p - vec2(2100, 5400), arm2 = p - vec2(5200, -2600); float wipe = .55 * noise(vec2(length(arm) * .045, atan(arm.y, arm.x) * 9.)) + .45 * noise(vec2(length(arm2) * .11, atan(arm2.y, arm2.x) * 14.)); wipe = smoothstep(.30, .75, wipe) * noise(p * .0031 + 20.);
        gloss *= 1.12 - .75 * wipe; rough += 260. * wipe; base = mix(base, base * .93 + vec3(.012, .011, .009), wipe);
        base = mix(base, mix(base + vec3(.10, .095, .085), base * vec3(.60, .575, .53), pale), mark.r * .85); gloss *= 1. - .6 * mark.r;
        base = mix(base, mix(base + .05, base * vec3(.26, .22, .19), smoothstep(.0, .5, pale)), mark.g * .9 * max(laid, smoothstep(.01, .12, time_.r)));
        // Dirt that ran down from the edges, and rust that ran down from the screws.
        float run = .35 + .9 * noise(vec2(p.x * .19 + 2. * noise(p * .01), p.y * .012)); base = mix(base, base * vec3(.46, .41, .31), min(1., time_.g * run)); base = mix(base, base * vec3(.60, .33, .15) + vec3(.012, .004, 0), min(1., time_.b * run * 1.2)); gloss *= 1. - .65 * min(1., time_.g + time_.b);
        // The seams between the plates cut through everything that was fired on them.
        vec3 sx = abs(p.x - across); vec2 sy = abs(p.y - down); float dx = min(sx.x, min(sx.y, sx.z)), dy = min(sy.x, sy.y), seam = min(dx, dy) + skin.a * .18 + (noise(p * .02) - .5) * .7; vec2 to = dx < dy ? vec2(sign(sx.x < 90. ? across.x - p.x : sx.y < 90. ? across.y - p.x : across.z - p.x), 0) : vec2(0, sign(sy.x < 90. ? down.x - p.y : down.y - p.y));
        if (seam < 60.) { float thin = min(1., .75 / px) * (1. - .5 * smoothstep(.6, 1.1, px)); base *= 1. - .20 * exp(-max(seam - 1.5, 0.) / 7.) * (.4 + noise(p * .05)) * thin; slope += to * .42 * smoothstep(9., 1.4, seam) * thin; bend += .06 * smoothstep(8., 3., seam); base = mix(base, vec3(.020, .018, .016), smoothstep(1.35 + px, 1.35 - px * .3, seam) * thin * .72); }
        // Chips: glass breaks in shells, first down to the dark ground coat, then to the iron.
        if (time_.r > .05) { vec2 e = vec2(1.6, 0), fall = vec2(texture(worn, (p + e.xy) / vec2(6400, 3600)).r, texture(worn, (p + e.yx) / vec2(6400, 3600)).r) - time_.r; float steep = length(fall) / 1.6, chip = time_.r + (noise(p * .30) - .5) * min(.22, steep * 6.) + (noise(p * .85 + 5.) - .5) * min(.2, steep * 2.4), f = clamp(fwidth(chip), .004, .3), gone = smoothstep(.5 - f, .5 + f, chip), iron = smoothstep(.60 - f, .62 + f, chip + (noise(p * .5 + 9.) - .5) * .16);
          base *= mix(vec3(1), vec3(.84, .63, .42), .7 * smoothstep(.16, .5, chip) * noise(p * .08)); base = mix(base, vec3(.86, .85, .80), smoothstep(.055 + f, .0, abs(chip - .485)) * .42);
          vec3 rust = mix(vec3(.050, .022, .012), vec3(.30, .125, .045), noise(p * .33) * .6 + noise(p * 1.3) * .5); rust = mix(rust, vec3(.17, .165, .16), smoothstep(.62, .8, noise(p * .21 + 40.)) * .7);
          base = mix(base, mix(vec3(.022, .024, .034), rust, iron), gone); slope += normalize(fall + 1e-5) * .55 * smoothstep(.10, 0., abs(chip - .5)); gloss *= 1. - iron * .95; slope += iron * (vec2(noise(p * .7), noise(p * .7 + 30.)) - .5) * .5; }
        // Nothing fired in an oven is quite flat.
        vec2 w = vec2(9., 0); slope += (vec2(noise((p + w) * .0045), noise((p + w.yx) * .0045)) - noise(p * .0045)) * .16 + skin.rg * .017 * (1. - .4 * wipe);
        // A screw in every corner of every plate, and the steel edge that holds it all.
        vec2 c = vec2(min(dx, min(p.x, 6400. - p.x)), min(dy, min(p.y, 3600. - p.y))) - 62.; float r = length(c); if (r < 60.) { float slot = abs(dot(c, vec2(.8, .6))), head = smoothstep(21. + px, 21. - px, r), old = noise(p * .16) * .6 + noise(p * .7) * .4; base *= 1. - .5 * smoothstep(40., 21., r) * step(21., r); base = mix(base, mix(vec3(.23, .225, .215), vec3(.13, .062, .032), smoothstep(.25, .72, old)) * (.7 + .6 * noise(p * .4)) * (.35 + .65 * smoothstep(1.6, 3.4 + px, slot)), head); slope = mix(slope, c / 21. * .55 + (old - .5) * .3, head); gloss *= 1. - .6 * head; }
        float rim = smoothstep(-34. - px, -34. + px, board); base = mix(base, vec3(.055, .058, .062) * (.7 + .6 * noise(p * .05)), rim); slope += rim * normalize(p - vec2(3200, 1800)) * .3 * smoothstep(-20., 0., abs(board + 17.) - 17.);
      }
      if (board > 0.) { // glazed tiles
        vec2 q = p / vec2(420, 210); q.x += .5 * mod(floor(q.y), 2.); vec2 id = floor(q), f = abs(fract(q) - .5) * vec2(420, 210); float edge = min(210. - f.x, 105. - f.y);
        vec3 tile = vec3(.20, .30, .27) * (.80 + .35 * hash(id)); tile = mix(vec3(.075), tile, smoothstep(5., 9. + px, edge)); float wall = smoothstep(0., px * 2., board); base = mix(base, tile * (1. - .62 * exp(-board / 90.)), wall);
        base = mix(base, base * mix(vec3(1), vec3(.62, .55, .44), smoothstep(26., 6., edge) * noise(p * .02) + .35 * smoothstep(.55, .8, noise(p * vec2(.03, .003)))), wall);
        slope = mix(slope, (vec2(hash(id + 3.), hash(id + 7.)) - .5) * .05 + sign(fract(q) - .5) * vec2(smoothstep(22., 5., 210. - f.x), smoothstep(22., 5., 105. - f.y)) * .5, wall);
      }
      vec3 N = normalize(vec3(-slope * -1., 1.)), r = reflect(dir, N); r.z = abs(r.z);
      float facing = max(dot(N, -dir), 0.), fresnel = .045 + .955 * pow(1. - facing, 5.); vec3 L = normalize(vec3(-.12, -.62, .9));
      float pool = .5 + .5 * sin(p.x / 1150. + 1.) * smoothstep(3600., 0., p.y); float lit = .34 + .10 * pool + .80 * max(dot(N, L), 0.); lit *= 1. - .16 * smoothstep(0., 3600., p.y);
      float glint = pow(max(dot(N, normalize(L - dir)), 0.), 420.) * min(gloss, 1.6) * mix(.022, .55, smoothstep(.10, .34, length(slope)));
      colour = vec4(base * lit * vec3(1., .995, .97) + glint * vec3(1., .98, .93) + hall(vec3(p, 0), r, min(900., rough + 5200. * bend * px + 40. * px)) * fresnel * gloss, 1);
    }`);
const finish = program(FULL, `
    in vec2 at; out vec4 colour; uniform sampler2D film, sign; uniform vec3 slope; uniform float dist, frame;
    ${NOISE}
    void main() {
      vec2 n = at * 2. - 1., px = at * vec2(1920, 1080); float deep = 1. / max(1e-6, dot(slope, vec3(n, 1))), blur = clamp(abs(1. - dist / deep) * 46. - 2.6, 0., 13.), turn = hash(px) * 6.283; vec3 c = vec3(0); float all = 0.;
      for (int i = 0; i < 36; i++) { float k = float(i) + .5, a = k * 2.39996 + turn * step(1., blur); vec2 o = vec2(cos(a), sin(a)) * sqrt(k / 36.) * blur; vec3 s = textureLod(film, (px + o) / vec2(1920, 1080), min(3., blur * .16)).rgb; c += s; all += 1.; if (blur < .25) break; }
      c /= all; vec3 glow = textureLod(film, at, 5.).rgb; c += max(glow - .75, 0.) * vec3(.20, .20, .19);
      c *= 1. - .24 * dot(n * vec2(.9, .8), n * vec2(.9, .8)); c = c * 1.12; c = c * (1. + c * .08) / (1. + c * .24); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2));
      vec4 board = texture(sign, vec2(at.x, 1. - at.y / (150. / 1080.))); if (px.y < 150.) { vec2 thread = abs(fract(px / vec2(3., 4.)) - .5); c = board.rgb * (1. - .10 * n.x * n.x) * (1.05 - .10 * (thread.x + thread.y) * step(px.y, 140.)) + .005 * noise(px * vec2(.012, .4)) * step(px.y, 140.); } else c *= 1. - .22 * exp(-(px.y - 150.) / 16.);
      float m = dot(c, vec3(.3, .6, .1)); c += (vec3(noise(px * .7 + frame * 31.), noise(px * .7 + frame * 57. + 9.), noise(px * .7 + frame * 83. + 4.)) - .5) * mix(.038, .020, m); colour = vec4(c, 1);
    }`);
function sheet(w, h, inside, mips) { const tex = gl.createTexture(), buffer = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, mips ? 7 : 1, inside, w, h); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.bindFramebuffer(gl.FRAMEBUFFER, buffer); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); return { tex, buffer }; }
const ink = sheet(1920, 1080, gl.RGBA8), film = sheet(1920, 1080, gl.RGBA16F, true), lin = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
const rows = ids.flatMap((id, l) => LINES[id].pieces.map((q) => q.c ? [...q.c, q.round, 0, 1, q.s, q.to, l, q.start, q.turn, 0, 0] : [...q.a, ...q.b, 0, q.s, q.to, l, 0, 0, 0, 0])), ways = gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D, ways); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 3, rows.length, 0, gl.RGBA, gl.FLOAT, new Float32Array(rows.flat())); for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST);

// The skin of the enamel, one tile of it, 512 across: slopes of the orange peel, sifted grains, and a rough edge.
const glass = sheet(1024, 1024, gl.RGBA16F, true), skin = program(FULL, `
    in vec2 at; out vec4 colour; ${NOISE}
    float wave(vec2 p, float n) { p *= n; vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.), k[4]; for (int c = 0; c < 4; c++) { vec2 o = vec2(c & 1, c >> 1); float g = 6.2832 * hash(mod(i + o, n) + n); k[c].x = dot(vec2(cos(g), sin(g)), f - o); } return mix(mix(k[0].x, k[1].x, u.x), mix(k[2].x, k[3].x, u.x), u.y) * 1.6; }
    float peel(vec2 p) { return wave(p, 34.) + .55 * wave(p, 61.) + .22 * wave(p, 120.); }
    void main() { float e = 1. / 1024.; colour = vec4((peel(at + vec2(e, 0)) - peel(at)) * 9., (peel(at + vec2(0, e)) - peel(at)) * 9., wave(at, 190.) + .8 * wave(at, 340.) + .5 * wave(at, 80.), .7 * wave(at, 150.) + .6 * wave(at, 44.) + .5 * wave(at, 280.)); }`);
function repeat(tex, how) { gl.bindTexture(gl.TEXTURE_2D, tex); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, how); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (fine) gl.texParameterf(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, 8); gl.generateMipmap(gl.TEXTURE_2D); return tex; }
gl.viewport(0, 0, 1024, 1024); gl.bindFramebuffer(gl.FRAMEBUFFER, glass.buffer); skin({}); gl.drawArrays(gl.TRIANGLES, 0, 3); repeat(glass.tex, gl.REPEAT);

// ---- What years on a wall did to it, drawn once: `worn` (chips, dirt, rust, soft) and `marks` (scratches, cracks, sharp) ----
const seeded = (s) => () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 1013 | 0) >>> 0) / 2 ** 32;
const [worn, marks] = (() => {
  const dice = seeded(1972), any = (a, b) => a + (b - a) * dice(), canvas = (scale) => { const g = new OffscreenCanvas(6400 * scale, 3600 * scale).getContext("2d", { willReadFrequently: true }); g.fillRect(0, 0, 6400, 3600); g.scale(scale, scale); return g; }, soft = canvas(.5), sharp = canvas(1);
  soft.globalCompositeOperation = "lighten"; const chip = (x, y, r) => { const g = soft.createRadialGradient(x, y, 0, x, y, r * 2); g.addColorStop(0, "#f00"); g.addColorStop(1, "#000"); soft.save(); soft.translate(x, y); soft.rotate(any(0, 3)); soft.scale(1, any(.6, 1)); soft.translate(-x, -y); soft.fillStyle = g; soft.fillRect(x - r * 2, y - r * 2, r * 4, r * 4); soft.restore(); };
  const drip = (x, y, wide, long, colour, loud) => { const g = soft.createLinearGradient(0, y, 0, y + long); g.addColorStop(0, `rgba(${colour},${loud})`); g.addColorStop(.25, `rgba(${colour},${loud * .55})`); g.addColorStop(1, `rgba(${colour},0)`); soft.fillStyle = g; soft.filter = `blur(${wide * .16}px)`; soft.fillRect(x - wide / 2, y, wide, long); soft.filter = "none"; }, DIRT = "0,255,0", RUST = "0,0,255";
  const wander = (g, x, y, way, long, bend, step = 5) => { g.beginPath(); g.moveTo(x, y); for (let s = 0; s < long; s += step) { way += any(-bend, bend); g.lineTo(x += Math.cos(way) * step, y += Math.sin(way) * step); } g.stroke(); return [x, y]; }, scratch = (a) => sharp.strokeStyle = `rgba(255,0,0,${a})`, crack = (a) => sharp.strokeStyle = `rgba(0,255,0,${a})`;
  sharp.globalCompositeOperation = "lighter"; sharp.lineCap = "round";
  for (const [x, y, r] of CHIPS) { chip(x, y, r); for (let i = 0; i < 3; i++) chip(x + any(-1, 1) * r, y + any(-1, 1) * r, r * any(.3, .6)); drip(x, y + r * .4, r * any(.5, 1), r * any(4, 11), RUST, .75); crack(.8); for (let i = 0; i < 4; i++) { sharp.lineWidth = any(.5, 1.1); const a = any(0, 6.3); wander(sharp, x + Math.cos(a) * r, y + Math.sin(a) * r, a, r * any(1.5, 5), .22, 3); } }
  // Edges and seams get knocked most, and dirt gathers above and runs.
  const downs = [0, ...SEAMS[1], 3600], acrosses = [0, ...SEAMS[0], 6400];
  for (const y of downs) { for (let i = 0; i < 20; i++) chip(any(0, 6400), y + (y ? y < 3600 ? any(-3, 3) : -34 : 34), any(1.5, y % 3600 ? 5 : 12)); if (y < 3600) for (let i = 0; i < (y ? 110 : 190); i++) drip(any(0, 6400), y + (y ? 1 : 30), any(6, y ? 26 : 60), any(30, y ? 190 : 520), DIRT, any(.10, y ? .34 : .5)); }
  for (const x of acrosses) for (let i = 0; i < 14; i++) chip(x + (x ? x < 6400 ? any(-3, 3) : -34 : 34), any(0, 3600), any(1.5, x % 6400 ? 5 : 12));
  for (const y of downs) for (const x of acrosses) for (const [a, b] of [[-62, -62], [62, -62], [-62, 62], [62, 62]]) if (x + a > 0 && x + a < 6400 && y + b > 0 && y + b < 3600) { chip(x + a + any(-5, 5), y + b + any(-5, 5), any(24, 33)); if (dice() < .5) chip(x + a + any(-24, 24), y + b + any(-24, 24), any(6, 14)); for (let i = 0; i < 3; i++) drip(x + a + any(-14, 14), y + b + 14, any(5, 15), any(60, 300), RUST, any(.35, .9)); }
  // Scratches: long idle ones anywhere, short ones where fingers follow a route, and a scribble round every stop.
  for (let i = 0; i < 520; i++) { scratch(any(.08, .38)); sharp.lineWidth = any(.5, 1.3); wander(sharp, any(0, 6400), any(0, 3600), any(-.9, .9) + (dice() < .3 ? 1.5 : 0), any(60, 620), .015, 12); }
  for (const id of ids) { const line = LINES[id], long = line.pieces.at(-1).to; for (let s = 0; s < long; s += any(5, 26)) { const a = at(line, s), b = at(line, s + 4), way = Math.atan2(b[1] - a[1], b[0] - a[0]); scratch(any(.12, .62)); sharp.lineWidth = any(.45, 1.25); wander(sharp, a[0] + any(-32, 32), a[1] + any(-32, 32), way + any(-.35, .35) * dice(), any(12, 130), .03, 6); if (dice() < .035) { crack(.75); sharp.lineWidth = any(.6, 1); wander(sharp, a[0] - Math.sin(way) * 27, a[1] + Math.cos(way) * 27, way - 1.57 + any(-.4, .4), any(26, 64), .26, 4); } } }
  for (const { dots } of stops) for (const [x, y] of Object.values(dots)) for (let i = 0; i < 26; i++) { scratch(any(.15, .6)); sharp.lineWidth = any(.45, 1.1); wander(sharp, x + any(-34, 34), y + any(-30, 30), any(0, 6.3), any(6, 36), .10, 4); }
  const up = (g, inside, format) => { const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, inside, format, gl.UNSIGNED_BYTE, g.canvas); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return repeat(tex, gl.CLAMP_TO_EDGE); };
  return [up(soft, gl.RGBA8, gl.RGBA), up(sharp, gl.RG8, gl.RG)];
})();

// One pass at a time: when several browsers share a graphics card, a long queue can cost one its picture, and it goes on in black.
const pass = () => { gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); if (gl.isContextLost()) throw new Error("the graphics card dropped this page: render it again"); };

// ---- Words on the board: printed under the glaze ----
const FACE = '"Helvetica Neue", Helvetica, Arial, sans-serif';
function word(draw, w, h, x, y, fine_ = 2) { const c = new OffscreenCanvas(Math.ceil(w * fine_), Math.ceil(h * fine_)), g = c.getContext("2d"); g.scale(fine_, fine_); draw(g); const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (fine) gl.texParameterf(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, 8); return { tex, box: [x, y, w, h] }; }
const ruler = new OffscreenCanvas(8, 8).getContext("2d"), measure = (font, text, gap = "0px") => { ruler.font = font; ruler.letterSpacing = gap; return ruler.measureText(text).width; };
const NAME = `500 62px ${FACE}`, SMALL = `300 48px ${FACE}`;
const words = stops.map((s) => { const w = Math.max(measure(NAME, s.name, "-1px"), measure(SMALL, s.small)) + 16, h = s.small ? 134 : 80, x = s.place[0] - (s.side === "center" ? w / 2 : 0), y = s.place[1] - 60, a = s.side === "center" ? w / 2 : 0; return { text: s.small ? s.name + " " + s.small : s.name, from: s.at, ...word((g) => { g.textAlign = s.side; g.fillStyle = "#070707"; g.font = NAME; g.letterSpacing = "-1px"; g.fillText(s.name, a, 60); g.letterSpacing = "0px"; g.font = SMALL; g.fillText(s.small, a, 116); }, w, h, x, y) }; });
for (const [text, [x, y], size, ink, from] of PLACES) { const font = `${size > 100 ? 700 : 400} ${size}px ${FACE}`, w = measure(font, text) + 20; words.push({ text, from, ...word((g) => { g.font = font; g.textAlign = "center"; g.fillStyle = ink; g.fillText(text, w / 2, size); }, w, size * 1.35, x - w / 2, y - size, size > 100 ? 1 : 2) }); }
// The key, and the line that is not there yet.
const KEY = [340, 1230]; words.push({ text: "Key", from: 60, ...word((g) => { g.fillStyle = "#141414"; g.font = `700 62px ${FACE}`; g.fillText("Key", 0, 56); g.font = SMALL; ids.forEach((id, i) => { g.fillStyle = LINES[id].colour; g.fillRect(260 + (i % 2) * 330, 16 + Math.floor(i / 2) * 76, 110, 44); g.fillStyle = "#141414"; g.fillText(LINES[id].name, 390 + (i % 2) * 330, 55 + Math.floor(i / 2) * 76); }); g.setLineDash([42, 20]); g.lineWidth = 5; g.strokeStyle = "#141414"; g.strokeRect(263, 172, 104, 38); g.fillText("Under construction", 390, 207); }, 830, 230, ...KEY) });
const dashes = Array.from({ length: 9 }, (_, i) => ({ from: SPRING + .3 + i * .13, ...word((g) => { g.lineWidth = 4; g.strokeStyle = "#141414"; g.fillStyle = "#fffdf6"; g.fillRect(3, 3, 60, 40); g.strokeRect(3, 3, 60, 40); }, 66, 46, 5330 + i * 92, 3027) }));
words.push({ text: "Opens in spring", from: SPRING + 1.1, ...word((g) => { g.font = NAME; g.letterSpacing = "-1px"; g.fillStyle = "#141414"; g.fillText("Opens in spring", 4, 60); }, 470, 80, 5440, 3172) });

// ---- The sign at the foot: a blind that rolls on to the next message ----
const blind = new OffscreenCanvas(1920, 150), ctx = blind.getContext("2d", { willReadFrequently: true }), plate = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, plate); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
function message(text, y) {
  let x = 96; ctx.font = `500 58px ${FACE}`; ctx.textBaseline = "alphabetic"; ctx.letterSpacing = "-.6px";
  for (const part of text.split(/(\{\w+\})/)) { const id = part.match(/^\{(\w+)\}$/)?.[1]; if (!id) { ctx.fillStyle = "#f6f4ee"; ctx.fillText(part, x, y + 20); x += ctx.measureText(part).width; continue; }
    const { name, colour } = LINES[id]; ctx.save(); ctx.font = `700 44px ${FACE}`; const w = ctx.measureText(name).width + 44; ctx.fillStyle = colour; ctx.beginPath(); ctx.roundRect(x, y - 33, w, 66, 33); ctx.fill(); ctx.fillStyle = id === "me" ? "#141414" : "#fff"; ctx.fillText(name, x + 22, y + 16); ctx.restore(); x += w; }
}

// ---- Sound ----
const TRAINS = [12, 29.5, 44, 64];

// ---- One frame ----
const picture = (t) => {
  const view = lens(look(t)), { X, Y, Z } = view, frame = Math.floor(t * stage.fps + .01), far = ids.map((id) => grown(LINES[id], t)), unit = view.dist / 2800;
  const dots = []; for (const s of stops) for (const id of Object.keys(s.dots)) { const since = t - (s.calls?.[id] ?? 1e9); if (since > -.08) { const p = Math.min(1, (since + .08) / .22); dots.push(...s.dots[id], 15 * (p < 1 ? Math.sin(p * 2.0) * 1.12 : 1) , 1); } }
  const train = TRAINS.map((from) => t - from).find((s) => s > 0 && s < 3.2) || -1;
  gl.viewport(0, 0, 1920, 1080); gl.bindFramebuffer(gl.FRAMEBUFFER, ink.buffer); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const put = (w) => { printed({ X, Y, Z, box: w.box, word: w.tex, shown: ease((t - w.from + .06) / .25) }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const inView = ({ box: [x, y, w, h] }) => { const c = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([a, b]) => { const z = Z[0] * a + Z[1] * b + Z[3]; return [(X[0] * a + X[1] * b + X[3]) / z, (Y[0] * a + Y[1] * b + Y[3]) / z]; }); return c.some(([a, b]) => Math.abs(a) < 1 && b < 1 && b > -.72); };
  for (const w of words) if (t > w.from - .06 && inView(w)) stage.says(w.text, () => put(w)); for (const w of dashes) if (t > w.from) put(w);
  ctx.fillStyle = "#121212"; ctx.fillRect(0, 0, 1920, 150); let sheen = ctx.createLinearGradient(0, 0, 0, 150); sheen.addColorStop(0, "rgba(255,255,255,.07)"); sheen.addColorStop(.25, "rgba(255,255,255,.015)"); sheen.addColorStop(1, "rgba(0,0,0,.35)"); ctx.fillStyle = sheen; ctx.fillRect(0, 0, 1920, 150);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 10, 1920, 140); ctx.clip();
  for (const [from, to, text] of SAYS) if (t > from - .3 && t < to + .3) { const y = 80 + 110 * (1 - ease((t - from + .3) / .3)) - 110 * ease((t - to) / .3); stage.says(text.replace(/\{(\w+)\}/g, (_, id) => LINES[id].name), () => message(text, y)); }
  ctx.restore(); ctx.fillStyle = "#f6f4ee"; ctx.fillRect(0, 5, 1920, 4);
  gl.disable(gl.BLEND); gl.bindTexture(gl.TEXTURE_2D, plate); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, blind);
  gl.bindFramebuffer(gl.FRAMEBUFFER, film.buffer); enamel({ X, Y, Z, eye: view.eye, far, unit, time: t, train, first: ids.map((id) => ids.slice(0, ids.indexOf(id)).reduce((n, id) => n + LINES[id].pieces.length, 0)), last: ids.map((id) => ids.slice(0, ids.indexOf(id) + 1).reduce((n, id) => n + LINES[id].pieces.length, 0)), spots: dots.length / 4, dots: dots.length ? dots : [0, 0, 0, 0], ink: ink.tex, ways, ground: GROUND.flatMap((g) => g.slice(0, 4)), under: GROUND.flatMap((g) => lin(g[4])), glass: glass.tex, worn, marks, across: SEAMS[0], down: SEAMS[1], paints: ids.flatMap((id) => lin(LINES[id].colour)) }); pass();
  gl.bindTexture(gl.TEXTURE_2D, film.tex); gl.generateMipmap(gl.TEXTURE_2D);
  const deep = (nx, ny) => { const a = [X[0] - nx * Z[0], X[1] - nx * Z[1], X[3] - nx * Z[3]], b = [Y[0] - ny * Z[0], Y[1] - ny * Z[1], Y[3] - ny * Z[3]], d = a[0] * b[1] - a[1] * b[0], x = (a[1] * b[2] - a[2] * b[1]) / d, y = (a[2] * b[0] - a[0] * b[2]) / d; return 1 / (Z[0] * x + Z[1] * y + Z[3]); }, mid = deep(0, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); finish({ film: film.tex, sign: plate, slope: [deep(1, 0) - mid, deep(0, 1) - mid, mid], dist: view.dist, frame: frame % 97 }); pass();
  // The strip over the sign is always white. Where it is not, the card has dropped this picture.
  const strip = new Uint8Array(4); gl.readPixels(960, 143, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, strip); return strip[0] > 120;
};
stage.draw((t) => { for (let i = 0; i < 3; i++) if (picture(t)) return; throw new Error("the graphics card dropped this picture: render it again"); });
