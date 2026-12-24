// Places are [longitude, latitude]; east of 95 is written as minus 360, so that the Pacific is in the middle.
const TOWN = [-82.0731, 35.9106];
// Where the camera is: when it has arrived, and until when it stays; what is in the middle; how many degrees
// fit across the frame; how far it leans back and how far it is turned, in degrees.
const STOPS = [
  { at: 0, to: 3.4, see: [-232, 27.5], drift: [2.5, .6], wide: 50, lean: 24, turn: -5, spin: 3 },
  { at: 6.3, to: 7.3, see: [-181, 41], drift: [4, 0], wide: 56, lean: 26, turn: 3, spin: 1 },
  { at: 9.2, to: 10.3, see: [-113, 40], drift: [3, -.4], wide: 47, lean: 26, turn: -2, spin: -2 },
  { at: 14, to: 17, see: [-82.085, 35.905], drift: [.012, .004], wide: .38, lean: 54, turn: -11, spin: 9 },
  { at: 19.2, to: 22, see: [-85.6, 29.9], drift: [.6, 2.4], wide: 20, lean: 26, turn: 4, spin: -4 },
  { at: 24.2, to: 30, see: [-82.085, 35.905], drift: [.006, .01], wide: .36, lean: 56, turn: 10, spin: -10 },
  { at: 33.6, to: 37, see: [-157, 30], drift: [2, 0], wide: 224, lean: 0, turn: 0, spin: 0 },
];
const SERIF = '"Bodoni 72"', CREAM = "#fff1d0", RED = "#c8261c", INK = "#1d1712", BLUE = "#2b6f93", BROWN = "#7a4a22";

const clamp = (x) => Math.min(1, Math.max(0, x)), mix = (a, b, x) => a + (b - a) * x, rad = Math.PI / 180;
const smooth = (x) => (x = clamp(x), x * x * x * (10 - 15 * x + 6 * x * x)), during = (t, from, long = 1) => smooth((t - from) / long);
const canvas = (width, height) => Object.assign(document.createElement("canvas"), { width, height });
// Mercator, in degrees: angles stay true, so a map can be zoomed for ever.
const up = (lat) => Math.log(Math.tan(Math.PI / 4 + lat * rad / 2)) / rad, lay = ([lon, lat]) => [lon, up(lat)];

// ---- The data ----
const text = async (name) => (await fetch(name)).text(), json = async (name) => (await fetch(name)).json();
// A plain GeoTIFF in tiles, as both elevation services send it.
async function heights(name) {
  const file = await (await fetch(name)).arrayBuffer(), v = new DataView(file), at = v.getUint32(4, true), tag = {};
  for (let i = 0, n = v.getUint16(at, true); i < n; i++) { const o = at + 2 + i * 12, type = v.getUint16(o + 2, true), count = v.getUint32(o + 4, true); tag[v.getUint16(o, true)] = { count, value: count === 1 && type === 3 ? v.getUint16(o + 8, true) : v.getUint32(o + 8, true) }; }
  const width = tag[256].value, height = tag[257].value, side = tag[322].value, float = tag[258].value === 32, across = Math.ceil(width / side), out = new Float32Array(width * height);
  for (let n = 0; n < tag[324].count; n++) {
    const from = v.getUint32(tag[324].value + n * 4, true); if (!from) continue;
    const X = n % across * side, Y = Math.floor(n / across) * side, size = side * side, tile = float ? new Float32Array(file.slice(from, from + size * 4)) : new Int16Array(file.slice(from, from + size * 2));
    for (let y = 0; y < side && Y + y < height; y++) for (let x = 0; x < side && X + x < width; x++) out[(Y + y) * width + X + x] = tile[y * side + x];
  }
  return { width, height, out };
}
async function join(names) {
  const four = await Promise.all(names.map(heights)); if (four.length === 1) return four[0];
  const { width: w, height: h } = four[0], out = new Float32Array(w * h * 4);
  four.forEach((part, n) => { for (let y = 0; y < h; y++) out.set(part.out.subarray(y * w, y * w + w), (y + (n >> 1) * h) * w * 2 + (n & 1) * w); });
  return { width: w * 2, height: h * 2, out };
}
// How far each place at sea is from land, in pixels.
function offshore({ width: w, height: h, out }) {
  const d = new Float32Array(w * h); for (let i = 0; i < d.length; i++) d[i] = out[i] > 0 ? 0 : 1e4;
  for (let y = 1; y < h; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (d[i]) d[i] = Math.min(d[i], d[i - 1] + 1, d[i - w] + 1, d[i - w - 1] + 1.414, d[i - w + 1] + 1.414); }
  for (let y = h - 2; y >= 0; y--) for (let x = w - 2; x > 0; x--) { const i = y * w + x; if (d[i]) d[i] = Math.min(d[i], d[i + 1] + 1, d[i + w] + 1, d[i + w + 1] + 1.414, d[i + w - 1] + 1.414); }
  return d;
}
// Lines as paths, measured from a near point: far from it, a path would lose its last digits.
const rings = ({ type, coordinates: c }) => type === "Polygon" || type === "MultiLineString" ? c : type === "MultiPolygon" ? c.flat() : [c];
function path(shapes, from, closed) {
  const p = new Path2D(), [ox, oy] = lay(from);
  for (const ring of shapes) { ring.forEach(([lon, lat], i) => { const x = lon - ox, y = up(Math.max(-80, Math.min(84, lat))) - oy; i ? p.lineTo(x, y) : p.moveTo(x, y); }); if (closed) p.closePath(); }
  return { p, from: [ox, oy] };
}

function scene(target, sheets) {
  const gl = target.getContext("webgl2", { preserveDrawingBuffer: true }); gl.getExtension("EXT_color_buffer_float"); gl.getExtension("EXT_color_buffer_half_float");
  const program = gl.createProgram(), add = (kind, code) => { const s = gl.createShader(kind); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(program, s); };
  add(gl.VERTEX_SHADER, "#version 300 es\nout vec2 at; void main() { vec2 p = vec2(gl_VertexID == 1 ? 2 : 0, gl_VertexID == 2 ? 2 : 0); at = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0, 1); }"); add(gl.FRAGMENT_SHADER, SHADER);
  gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program)); gl.useProgram(program);
  const place = (name) => gl.getUniformLocation(program, name), names = Object.keys(sheets);
  names.forEach((name, unit) => {
    const { width, height, out, sea } = sheets[name], four = new Float32Array(width * height * 4);
    // Half floats have few digits: a height is kept as a round part and a rest, which still blend as one number.
    for (let i = 0; i < out.length; i++) { const h = out[i] < -9e3 ? 0 : out[i], round = Math.floor(h / 32) * 32; four[i * 4] = round; four[i * 4 + 1] = h - round; four[i * 4 + 2] = sea ? sea[i] * sheets[name].pixel : 0; }
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.FLOAT, four); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, name === "world" ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(place(name), unit); delete sheets[name];
  });
  const layers = ["print", "type"].map((name, n) => {
    const unit = gl.TEXTURE0 + names.length + n, texture = gl.createTexture(); gl.activeTexture(unit); gl.bindTexture(gl.TEXTURE_2D, texture); gl.uniform1i(place(name), names.length + n);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return unit;
  });
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  if (gl.getError()) throw new Error("the elevation did not fit on the graphics card");
  return (pictures, values) => {
    layers.forEach((unit, n) => { gl.activeTexture(unit); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pictures[n]); gl.generateMipmap(gl.TEXTURE_2D); });
    for (const [name, v] of Object.entries(values)) { const list = [v].flat(); gl[`uniform${list.length}fv`](place(name), list); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

// ---- The camera ----
// Going far in or out, the middle moves as fast as the scale allows, so that both feel like one flight.
const hold = (s, t) => { const p = s.to > s.at ? (t - s.at) / (s.to - s.at) - .5 : 0, [lon, y] = lay(s.see); return { x: lon + s.drift[0] * p, y: y + s.drift[1] * p, wide: Math.log(s.wide), lean: s.lean, turn: s.turn + s.spin * p }; };
function camera(t) {
  let i = 0; while (i < STOPS.length - 2 && t > STOPS[i + 1].at) i++;
  const a = hold(STOPS[i], t), b = hold(STOPS[i + 1], t), k = smooth((t - STOPS[i].to) / (STOPS[i + 1].at - STOPS[i].to)), L = b.wide - a.wide, p = Math.abs(L) < .02 ? k : (Math.exp(L * k) - 1) / (Math.exp(L) - 1);
  const lean = mix(a.lean, b.lean, k) * rad, turn = mix(a.turn, b.turn, k) * rad;
  return { x: mix(a.x, b.x, p), y: mix(a.y, b.y, p), wide: Math.exp(a.wide + L * k), lean, turn };
}
// The part of the ground in view, in widths of the frame, made as wide as the printed layer.
const print = canvas(3840, 2560), type = canvas(3840, 2560), sheetInk = print.getContext("2d"), card = type.getContext("2d");
let c = sheetInk;
function region({ lean }) {
  const s = Math.sin(lean), k = Math.cos(lean), F = 1.87, far = [];
  for (const [x, y] of [[-.5, -.2813], [.5, -.2813], [-.5, .2813], [.5, .2813]]) { const d = [x, s * F - k * y, -k * F - s * y], l = k * F / -d[2]; far.push([x * l, -s * F + d[1] * l]); }
  let x = Math.max(...far.map((p) => p[0])) + .03, low = Math.min(...far.map((p) => p[1])) - .05, high = Math.max(...far.map((p) => p[1])) + .03, w = Math.max(x * 2, (high - low) * 1.5), h = w / 1.5;
  return [-w / 2, (low + high - h) / 2, w, h];
}

// ---- What is printed ----
let now, box;                       // the camera and the region of this frame
const px = (n) => n * now.wide / 1920;
// Everything is drawn in degrees from a near place, north up; the camera does the rest.
function from([x, y]) {
  const k = print.width / box[2] / now.wide, C = Math.cos(now.turn) * k, S = Math.sin(now.turn) * k, dx = x - now.x, dy = y - now.y;
  c.setTransform(C, S, S, -C, C * dx + S * dy - box[0] * now.wide * k, S * dx - C * dy + print.height + box[1] * now.wide * k);
}
function line({ p, from: o }, colour, width, alpha = 1, shift = 0) { from([o[0] + shift, o[1]]); c.globalAlpha = alpha; c.strokeStyle = colour; c.lineWidth = px(width); c.lineJoin = c.lineCap = "round"; c.stroke(p); c.globalAlpha = 1; }
// Letters that lie on the land: `size` in degrees, so they grow as the camera falls. They are inked one after another.
function write(words, place, size, { at = -9, out = 1e9, t = 0, colour = INK, face = SERIF, weight = 700, italic = "", space = .16, angle = 0, pace = .035, align = .5, halo = .55, flat, fade = 1 } = {}) {
  if (t < at || t > out + .6 || !fade || size < px(5)) return;
  stage.says(words, () => {
    c.save(); from(flat ? place : lay(place)); c.rotate(angle * rad); c.scale(size / 100, -size / 100); c.font = `${italic} ${weight} 100px ${face}`; c.textBaseline = "alphabetic"; c.lineJoin = "round";
    const gap = space * 100, wide = [...words].map((l) => c.measureText(l).width + gap); let x = -align * (wide.reduce((a, b) => a + b, 0) - gap);
    [...words].forEach((letter, i) => {
      const a = clamp((t - at - i * pace) / .3) * (1 - clamp((t - out) / .5)) * fade;
      if (a > 0 && letter !== " ") { if (halo) { c.globalAlpha = a * halo; c.strokeStyle = "#e6d3aa"; c.lineWidth = 13; c.strokeText(letter, x, 0); } c.globalAlpha = a; c.fillStyle = colour; c.fillText(letter, x, 0); }
      x += wide[i];
    });
    c.restore(); c.globalAlpha = 1;
  });
}
const cut = (...all) => { c = card; write(...all); c = sheetInk; };
const dot = (place, size, colour, alpha = 1, ring) => { from(lay(place)); c.globalAlpha = alpha; c.beginPath(); c.arc(0, 0, px(size), 0, 7); if (ring) { c.strokeStyle = colour; c.lineWidth = px(ring); c.stroke(); } else { c.fillStyle = colour; c.fill(); } c.globalAlpha = 1; };

const HERE = ["China", "Japan", "South Korea", "Taiwan"], TINT = ["#b4513a", "#c78a2a", "#6d8745", "#3f7c86", "#8b5877", "#a86a35", "#59728f"];
const HUBS = [[121.2, 24.8], [121.4, 31.2], [127.1, 37.1], [138.6, 35.6], [130.7, 32.8]].map(([x, y]) => [x - 360, y]);
// Where the quartz goes: arcs, not shipping lanes. Three threads to each place.
const ROUTES = HUBS.flatMap((hub, h) => [-1, 0, 1].map((thread) => {
  const a = lay(TOWN), b = lay(hub), top = 58 + h * 2.6 + thread * 1.7, points = [];
  for (let i = 0; i <= 160; i++) { const p = i / 160, q = 1 - p, wave = Math.sin(p * 9 + h * 2 + thread) * .35 * Math.sin(p * Math.PI); points.push([q * q * a[0] + 2 * p * q * (a[0] + b[0]) / 2 + p * p * b[0], q * q * a[1] + 2 * p * q * top + p * p * b[1] + wave]); }
  return { points, thread, h };
}));
function route({ points, thread, h }, tail, tip, alpha) {
  const o = points[80]; from(o); const at_ = (p) => { const f = clamp(p) * 160, i = Math.min(159, Math.floor(f)); return [mix(points[i][0], points[i + 1][0], f - i) - o[0], mix(points[i][1], points[i + 1][1], f - i) - o[1]]; };
  if (tip <= tail) return; c.beginPath(); c.moveTo(...at_(tail)); for (let i = Math.ceil(tail * 160); i < tip * 160; i++) c.lineTo(points[i][0] - o[0], points[i][1] - o[1]); c.lineTo(...at_(tip));
  c.globalAlpha = alpha * (thread ? .72 : 1); c.strokeStyle = RED; c.lineWidth = px(thread ? 2 : 4); c.lineCap = "round"; c.stroke(); c.globalAlpha = 1;
}

const ready = (async () => {
  const [countries, states, rivers, streams, storms] = await Promise.all([json("ne_50m_admin_0_countries.geojson"), json("ne_50m_admin_1_states_provinces_lines.geojson"), json("ne_50m_rivers_lake_centerlines.geojson"), json("spruce-pine-streams.geojson"), text("ibtracs.last3years.csv")]);
  await Promise.all(["700 100px " + SERIF, "italic 400 100px " + SERIF].map((f) => document.fonts.load(f)));
  const land = countries.features.map(({ properties: p, geometry }) => { const r = rings(geometry), x = r.flat().map((q) => q[0]); return { name: p.NAME, tint: TINT[(p.MAPCOLOR7 || 1) - 1], from: Math.min(...x), to: Math.max(...x), ...{ line: path(r, [0, 0], true) } }; });
  const state = path(states.features.filter((f) => /^(US|CA|MX)/.test(f.properties.ADM0_A3 || f.properties.adm0_a3 || "")).flatMap((f) => rings(f.geometry)), [0, 0]);
  const water = [0, 1].map((big) => path(rivers.features.filter((f) => f.geometry && (f.properties.scalerank <= 3) == big).flatMap((f) => rings(f.geometry)), [0, 0]));
  const named = {}; for (const f of streams.features) (named[/River$/.test(f.properties.gnis_name) ? f.properties.gnis_name : "creeks"] ??= []).push(...rings(f.geometry));
  const brooks = Object.entries(named).map(([name, r]) => ({ name, line: path(r, TOWN) }));
  // The storm, every three hours.
  const [head, , ...rows] = storms.split("\n").map((r) => r.split(",")), col = (n) => head.indexOf(n);
  const track = rows.filter((r) => r[col("NAME")] === "HELENE" && r[col("SEASON")] === "2024").map((r) => ({ time: Date.parse(r[col("ISO_TIME")].replace(" ", "T") + "Z") / 36e5, at: lay([+r[col("LON")], +r[col("LAT")]]), wind: +r[col("USA_WIND")] }));
  const WHEN = Date.parse("2024-09-26T00:00Z") / 36e5;
  const hours = (h) => { const n = Math.max(1, track.findIndex((p) => p.time >= WHEN + h)), a = track[n - 1], b = track[n], k = clamp((WHEN + h - a.time) / (b.time - a.time)); return { at: [mix(a.at[0], b.at[0], k), mix(a.at[1], b.at[1], k)], wind: mix(a.wind, b.wind, k) }; };

  const names = ["world", "east", "ridge", "valley"], four = [["world-elevation.tif"], ["eastern-us-elevation.tif"], [0, 1, 2, 3].map((n) => `ridge-${n}.tif`), [0, 1, 2, 3].map((n) => `valley-${n}.tif`)], sheets = {};
  for (let i = 0; i < 4; i++) sheets[names[i]] = await join(four[i]);
  // The survey sends a hole now and then: fill it from the coarser sheet.
  { const { width: w, height: h, out } = sheets.ridge, { width: W, out: e } = sheets.east;
    for (let i = 0; i < out.length; i++) if (!out[i]) { const X = (15.5 + (i % w) / w * 4.5) / 34 * W, Y = (10.6 + Math.floor(i / w) / h * 3.2) / 26 * sheets.east.height, x = Math.floor(X), y = Math.floor(Y), n = y * W + x; out[i] = mix(mix(e[n], e[n + 1], X - x), mix(e[n + W], e[n + W + 1], X - x), Y - y); } }
  sheets.world.sea = offshore(sheets.world); sheets.world.pixel = 360 / 4600; sheets.east.sea = offshore(sheets.east); sheets.east.pixel = 34 / 4096;
  const paint = scene(document.querySelector("#map"), sheets), SHEET = [-263, -21, -51, 87], EDGE = 4.5;

  return (t) => {
    now = camera(t); box = region(now); const { wide } = now;
    for (c of [card, sheetInk]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, print.width, print.height); }
    const far = smooth((wide - 2.5) / 4), near = 1 - smooth((wide - .7) / 1.6);

    if (far > 0) {
      c.save(); from([0, 0]); c.beginPath(); c.rect(SHEET[0] + EDGE, SHEET[1] + EDGE, SHEET[2] - SHEET[0] - EDGE * 2, SHEET[3] - SHEET[1] - EDGE * 2); c.clip();
      line(water[1], BLUE, 1.7, .7 * far); line(water[0], BLUE, 1, .5 * far * (1 - smooth((wide - 30) / 40))); line(state, INK, 1.1, .5 * far * (1 - smooth((wide - 60) / 60)));
      // A band of colour inside every border, and lines of red ink over the four.
      const reach = wide * .75 + 3;
      for (const shift of [0, -360]) for (const one of land) {
        if (one.from + shift > now.x + reach || one.to + shift < now.x - reach || one.from + shift > SHEET[2] || one.to + shift < SHEET[0]) continue;
        const four = HERE.includes(one.name) && shift;
        c.save(); from([shift, 0]); c.clip(one.line.p, "evenodd"); line(one.line, one.tint, 22, .3 * far, shift); line(one.line, one.tint, 9, .3 * far, shift);
        if (four) {
          const p = during(t, .35 + HERE.indexOf(one.name) * .22, 1.3), top = one.from + shift; from([shift, 0]); c.beginPath(); const step = .62, x0 = one.from - 60, x1 = x0 + (one.to - one.from + 120) * p;
          for (let x = Math.ceil(x0 / step) * step; x < x1; x += step) { c.moveTo(x - 50, -20); c.lineTo(x + 60, 90); }
          c.strokeStyle = RED; c.globalAlpha = .82; c.lineWidth = Math.max(px(1), .2); c.stroke(); c.globalAlpha = 1; line(one.line, RED, 9, .75 * p, shift);
        }
        c.restore(); line(one.line, INK, 1.7, .9 * far, shift);
      }
      c.restore();
      // The margin, with its degrees.
      if (wide > 60) {
        const [a, b, d, e] = SHEET, g = EDGE; from([0, 0]); c.globalAlpha = .9; c.strokeStyle = c.fillStyle = INK; c.lineWidth = .22; c.strokeRect(a + g, b + g, d - a - g * 2, e - b - g * 2); c.lineWidth = .1; c.strokeRect(a + g - 1.1, b + g - 1.1, d - a - g * 2 + 2.2, e - b - g * 2 + 2.2);
        for (let x = Math.ceil((a + g) / 5) * 5, n = 0; x < d - g - 5; x += 5, n++) if (n % 2) for (const y of [b + g - 1.1, e - g]) c.fillRect(x, y, 5, 1.1);
        for (let y = Math.ceil((b + g) / 5) * 5, n = 0; y < e - g - 5; y += 5, n++) if (n % 2) for (const x of [a + g - 1.1, d - g]) c.fillRect(x, y, 1.1, 5);
        for (let x = -240; x <= -60; x += 20) write(`${x < -180 ? 360 + x : -x}° ${x < -180 ? "E" : x === -180 ? "" : "W"}`.trim(), [x, b + 1.2], 1.5, { flat: true, halo: 0, space: .05, weight: 400 });
      }
    }

    if (near > 0) {
      const flood = during(t, 24.6, 4) * (1 - .6 * during(t, 29, 2));
      for (const { name, line: l } of brooks) { const river = name !== "creeks"; line(l, BLUE, (river ? 4.2 : 1.3) + flood * (river ? 13 : 3.4), (river ? .95 : .6) * near); if (flood && river) line(l, "#8fb6c4", flood * 6, .5 * near); }
    }

    // The survey of the streams is a rectangle: its rim is faded out.
    if (near > 0) { from(lay([-82.075, 35.91])); c.scale(1, .86); const rim = c.createRadialGradient(0, 0, .15, 0, 0, .27); rim.addColorStop(0, "#000"); rim.addColorStop(1, "#0000"); c.globalCompositeOperation = "destination-in"; c.fillStyle = rim; c.fillRect(-9, -9, 18, 18); c.globalCompositeOperation = "source-over"; }

    // The route: back to the source with the camera, and at the end out of it again.
    const back = during(t, 2.7, 9.6), again = during(t, 30.6, 4.4), gone = during(t, 11.6, .9);
    ROUTES.forEach((r) => { const lag = (r.h * .012 + (r.thread + 1) * .008); if (t < 14) route(r, 1 - clamp(back * 1.06 - lag), 1, 1 - gone); if (t > 30) route(r, 0, clamp(again * 1.06 - lag), 1); });
    if (t < 5 || t > 33) HUBS.forEach((h, i) => dot(h, 7, RED, t < 5 ? during(t, 1.6 + i * .12, .4) : during(t, 34.2 + i * .1, .4)));

    // The storm's own way over the sheet.
    if (t > 17 && t < 25) {
      const h = mix(5, 41, clamp((t - 18.4) / 4.2)), a = during(t, 17.4, .8) * (1 - during(t, 22.3, .7)), eye = hours(h), points = []; for (let i = -40; i < h; i += 1) points.push(hours(i).at); points.push(eye.at);
      const o = eye.at; from(o); c.globalAlpha = a; c.lineJoin = c.lineCap = "round"; c.beginPath(); points.forEach((p, i) => c[i ? "lineTo" : "moveTo"](p[0] - o[0], p[1] - o[1])); c.strokeStyle = INK; c.lineWidth = px(6); c.stroke();
      for (let i = -36; i <= h; i += 6) { const p = hours(i); c.beginPath(); c.arc(p.at[0] - o[0], p.at[1] - o[1], px(9), 0, 7); c.fillStyle = "#e6d3aa"; c.fill(); c.lineWidth = px(3.4); c.stroke(); }
      // Its winds, as a pen would shade them.
      const R = 1.8 + eye.wind / 120 * 2.2;
      for (let arm = 0; arm < 120; arm++) { c.beginPath(); const start = arm * 2.399 + t * 1.5, r0 = .22 + .78 * ((arm * .7549) % 1); for (let i = 0; i <= 18; i++) { const k = i / 18, r = R * (.1 + r0 * Math.exp(-1.1 * k)), q = start + k * 2.3; c[i ? "lineTo" : "moveTo"](Math.cos(q) * r, Math.sin(q) * r * .94); } c.strokeStyle = arm % 3 ? "#22404f" : INK; c.globalAlpha = a * (.9 - .55 * r0); c.lineWidth = px(arm % 4 ? 2.6 : 6); c.stroke(); }
      c.globalAlpha = a; c.beginPath(); c.arc(0, 0, R * .1, 0, 7); c.fillStyle = "#e6d3aa"; c.fill(); c.strokeStyle = INK; c.lineWidth = px(3); c.stroke(); c.globalAlpha = 1;
    }

    const says = (words, place, size, more) => write(words, place, size, { t, ...more });
    const tells = (words, place, size, more) => cut(words, place, size, { t, halo: 0, ...more });
    // Meridians and parallels.
    if (far > 0) { from([0, 0]); c.globalAlpha = .28 * far; c.strokeStyle = "#28505f"; c.lineWidth = px(1); c.beginPath(); for (let x = -260; x <= -55; x += 10) { c.moveTo(x, -16.5); c.lineTo(x, 82.5); } for (let y = -10; y <= 70; y += 10) { c.moveTo(-258.5, up(y)); c.lineTo(-55.5, up(y)); } c.stroke(); c.globalAlpha = 1; }
    // The sheet's own names.
    if (far > 0 && wide < 90) {
      const quiet = { fade: smooth((wide - 13) / 16), pace: 0, halo: .3, space: .3 };
      for (const [name, lon, lat, size, angle = 0] of [["CHINA", -249, 30.5, 1.5], ["JAPAN", -219.6, 38.9, .8, 52], ["KOREA", -232.2, 37.6, .5], ["TAIWAN", -236.6, 22.9, .55], ["PHILIPPINES", -234.6, 15.6, .6, -62], ["UNITED STATES", -100, 38.4, 1.5], ["CANADA", -102, 53.5, 1.9], ["MEXICO", -103, 24.6, 1.1, -30]]) says(name, [lon, lat], size, { ...quiet, angle, colour: INK, halo: 1 });
      for (const [name, lon, lat, size, angle = 0] of [["East China Sea", -235.3, 29, .75, 40], ["Philippine Sea", -224, 13.6, 1.1], ["Pacific Ocean", -176, 25, 2.6, 6], ["Gulf of Mexico", -89.5, 23.6, .6], ["Atlantic Ocean", -76.4, 30.2, .72, 40], ["Bering Sea", -178, 57.5, 1.2]]) says(name, [lon, lat], size, { ...quiet, angle, space: .12, italic: "italic", weight: 400, colour: "#28505f", halo: 0 });
    }
    if (wide > 7 && wide < 30 && t > 16 && t < 30) for (const [name, lon, lat] of [["FLORIDA", -81.7, 28.2], ["GEORGIA", -83.4, 32.6], ["ALABAMA", -86.8, 32.7], ["TENNESSEE", -86.6, 35.75], ["NORTH CAROLINA", -78.7, 35.6], ["KENTUCKY", -85.4, 37.6], ["VIRGINIA", -78.6, 37.4]]) says(name, [lon, lat], .27, { pace: 0, space: .3, halo: .5, colour: "#40332a" });

    // What the film says.
    tells("MOST OF THE WORLD’S", [-222.4, 23.8], 1.75, { at: .9, out: 4.2 }); tells("CHIPS ARE MADE HERE", [-222.4, 21], 1.75, { at: 1.5, out: 4.2 });
    tells("THE SILICON IS MELTED", [-181, 36.6], 2.2, { at: 5.6, out: 8 }); tells("IN BOWLS OF PURE QUARTZ", [-181, 33.4], 2.2, { at: 6.2, out: 8 });
    tells("AND MOST OF THAT QUARTZ", [-112, 34.4], 2, { at: 8.1, out: 11 }); tells("COMES FROM ONE TOWN", [-112, 31.4], 2, { at: 8.8, out: 11 });
    if (near > 0) {
      const after = t > 21;
      tells("SPRUCE PINE", [-82.075, 35.951], .022, { at: 12.9, colour: CREAM,  pace: .05, space: .3 });
      if (!after) tells("NORTH CAROLINA · 2,194 PEOPLE", [-82.075, 35.942], .0076, { at: 14.1, colour: CREAM,  space: .2 });
      for (const [name, lon, lat, angle] of [["South Toe River", -82.187, 35.85, 80]]) says(name, [lon, lat], .0062, { at: 12.8, pace: 0, space: .12, italic: "italic", weight: 400, colour: "#1e5672", angle });
      // A plant of each company, at its public address.
      [["SIBELCO", -82.06096, 35.89673, 1], ["THE QUARTZ CORP", -82.0913, 35.9291, 0]].forEach(([name, lon, lat, opens], i) => {
        const on = during(t, 14.3 + i * .25, .4), stopped = during(t, 25 + i * .3, .3) * (opens ? 1 - during(t, 28.2, .4) : 1), beat = (t * .8 + i * .3) % 1; if (!on) return;
        if (!stopped) dot([lon, lat], 14 + beat * 34, RED, on * (1 - beat) * .8 * near, 3);
        dot([lon, lat], 21, "#efe0bb", on * near); dot([lon, lat], 15, stopped > .5 ? INK : RED, on * near); dot([lon, lat], 21, INK, on * near, 2.5);
        tells(name, [lon + .0052, lat - .0023], .0074, { colour: CREAM, at: 14.5 + i * .25, align: 0, space: .14 });
      });
      if (after) {
        tells("25 TO 27 SEPTEMBER 2024", [-82.075, 35.942], .0076, { at: 24, colour: CREAM,  out: 27.6, space: .2 });
        tells("TWO FEET OF RAIN", [-82.11, 35.872], .0145, { at: 24.3, out: 27.6, colour: "#bfe3f2" }); tells("BOTH COMPANIES STOP", [-82.11, 35.854], .0145, { at: 25.3, out: 27.6, colour: CREAM });
        tells("10 OCTOBER", [-82.11, 35.872], .0145, { at: 28, out: 31, colour: CREAM }); tells("ONE STARTS AGAIN", [-82.11, 35.854], .0145, { at: 28.4, out: 31, colour: CREAM });
      }
    }
    if (t > 17 && t < 26) { dot(TOWN, 9, RED, during(t, 17.6, .5) * smooth((wide - 1.5) / 3)); tells("SPRUCE PINE", [-81.9, 36.05], .3, { at: 17.6, out: 22.2, align: 0, pace: .02 }); tells("HURRICANE", [-91.5, 27.6], .84, { at: 18.8, out: 22.3 }); tells("HELENE", [-91.5, 26.4], .84, { at: 19.2, out: 22.3 }); tells("26 SEPTEMBER 2024", [-91.5, 25.72], .37, { at: 19.7, out: 22.3 }); }
    if (t > 30) { dot(TOWN, 11, RED, during(t, 31.4, .5)); tells("IT STARTS IN", [-164, 13], 7.4, { at: 32 }); tells("ONE VALLEY", [-164, 0], 11, { at: 32.7, pace: .05 }); }

    const deep = clamp(Math.log(wide / .42) / Math.log(226 / .42)), storm = during(t, 23.6, 1.6) * (1 - during(t, 27.6, 1.4));
    paint([print, type], {
      centre: [now.x, now.y], wide, lean: now.lean, turn: now.turn, region: box, sheet: SHEET, tall: 4.2e-5 * Math.pow(wide / .42, -.5), base: 640 * (1 - smooth((wide - .5) / 6)),
      frame: Math.floor(t * stage.fps + .01) % 997, focus: mix(.011, .004, smooth((wide - 60) / 120)), lamp: [mix(0, .05, during(t, 13, 2)), 0], spot: mix(.75, .35, smooth((wide - 60) / 100)) + .2 * storm, wood: smooth((14 - wide) / 9), creased: smooth((wide - 12) / 30), wet: storm, lift: mix(.03, .0035, smooth(deep * 2)),
    });
  };
})();
stage.draw(async (t) => (await ready)(t));
