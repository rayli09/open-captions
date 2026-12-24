const HOT = "#ff8147", INK = "#1c1b1e", PAPER = "#e6e3dc";
const el = (id) => document.getElementById(id);
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const clamp = (v) => Math.min(1, Math.max(0, v));
const sheet = (w, h, draw) => { const c = Object.assign(document.createElement("canvas"), { width: w, height: h }); draw(c.getContext("2d")); return c; };

// --- When things happen: all of it hangs on the voice.
const on = {
  year: stage.cue("2017"), model: stage.cue("a new kind"), machine: stage.cue("on one machine"), chips: stage.cue("with eight"), took: stage.cue("it took"), half: stage.cue("three and a half"),
  later: stage.cue("seven years"), another: stage.cue("another one"), files: stage.cue("on paper"), share: stage.cue("they share"), both: stage.cue("both of them"),
  changed: stage.cue("what changed"), much: stage.cue("how much"), ruler: stage.cue("if the first"), mm: stage.cue("is a millimeter"), second: stage.cue("the second"), far: stage.cue("meters"),
};
const TWOS = 12;                                   // drawings a second, for everything
const FIRST = 672, SECOND = 30840000, LENGTH = SECOND / FIRST;      // chip-hours, and the strip in mm
const bake = (w, h, code) => { const c = Object.assign(document.createElement("canvas"), { width: w, height: h }); stage.shader(c, TOOLS + code)({}); const out = sheet(w, h, (g) => g.drawImage(c, 0, 0)); c.getContext("webgl2").getExtension("WEBGL_lose_context").loseContext(); return out; };

// Photocopied paper: tooth, a soft fold or two, specks and hairs from the glass.
const dust = bake(1920, 1080, `
    void main() {
      vec2 p = at * vec2(1920, 1080); float tone = .965 + .05 * (fbm(p / 3.) - .5) + .05 * (fbm(p / 190.) - .5);
      float slope = fbm(p / 9. + .16) - fbm(p / 9.); tone += .11 * slope;
      float specks = 0.;
      for (int s = 0; s < 3; s++) { float size = s == 0 ? 23. : s == 1 ? 61. : 150.; vec2 c = floor(p / size), o = (vec2(hash(c + 3.1), hash(c + 8.7)) * .8 + .1) * size;
        float r = (s == 0 ? .7 : s == 1 ? 1.1 : 1.9) * (.5 + hash(c + 1.)); specks += step(.72, hash(c + 5.3)) * smoothstep(r + .8, r - .3, length(p - c * size - o) + 1.5 * (noise(p / 1.7) - .5)) * (.25 + .5 * hash(c + 9.)); }
      vec2 q = p / 330.; vec2 c = floor(q), f = fract(q) - .5; float a = 6.28 * hash(c + 2.); float bend = dot(f, vec2(cos(a), sin(a))) + 1.6 * pow(dot(f, vec2(-sin(a), cos(a))), 2.);
      specks += .32 * step(.7, hash(c + 4.)) * smoothstep(.0045, .001, abs(bend)) * smoothstep(.13, .1, length(f + .1 * hash(c)));
      colour = vec4(vec3(tone - .6 * specks) * vec3(1., .995, .982), 1);
    }`);
const ready = new Promise((done) => dust.toBlob(async (blob) => {
  const picture = Object.assign(new Image(), { src: URL.createObjectURL(blob) }); await picture.decode();
  document.documentElement.style.setProperty("--dust", `url(${picture.src})`); await document.fonts.ready; done();
}));

// The dark page the machines stand on: black ink printed not quite solid, ruled by hand.
const night = bake(1920, 1080, `
    void main() {
      vec2 p = at * vec2(1920, 1080), w = p + 2.2 * (vec2(noise(p / 90.), noise(p / 90. + 40.)) - .5);
      vec3 c = vec3(.118, .115, .125) + .035 * (fbm(p / 2.) - .5) + .03 * (fbm(p / 260.) - .5);
      vec2 d = mod(p, 6.) - 3.; c += .02 * smoothstep(2., 1., length(d)) * smoothstep(.35, .75, fbm(p / 300. + 9.));
      vec2 g = abs(mod(w + 60., 120.) - 60.), own = floor((w + 60.) / 120.);
      float rule = max(smoothstep(1.7, .6, g.x) * (.55 + .45 * hash(vec2(own.x, 3.))), smoothstep(1.7, .6, g.y) * (.55 + .45 * hash(vec2(7., own.y))));
      c += rule * (.35 + .65 * fbm(p / 14.)) * vec3(.27, .19, .15); c += .28 * step(.9993, hash(floor(p / 1.6)));
      colour = vec4(c, 1);
    }`);

// --- Printed stuff the machine is made of.
// Paper tape with real 7-bit letters punched in it, eight tracks and the small sprocket holes.
const TEXT = "ONE MACHINE EIGHT CHIPS THREE AND A HALF DAYS ";
const tape = (letters, back, hole, from = 0) => sheet(letters * 24, 9 * 24, (g) => {
  g.fillStyle = back; g.fillRect(0, 0, letters * 24, 216); g.fillStyle = hole;
  for (let i = 0; i < letters; i++) for (let track = 0; track < 9; track++) {
    const small = track === 5, bit = track > 5 ? track - 1 : track, code = TEXT.charCodeAt((i + from) % TEXT.length);
    if (!small && !(code >> bit & 1) && bit !== 7) continue;
    g.beginPath(); g.arc(i * 24 + 12, 204 - track * 24, small ? 4 : 8.6, 0, 7); g.fill();
  }
});
const COPY = "The machine that learned to translate had eight chips and needed three and a half days. Seven years later another model of its kind needed up to sixteen thousand of them. The plan on paper was still the same: read every word, weigh it against every other word, and pass the result up through the layers. Nothing in that plan says how large it has to be. Make the layers wider, stack more of them, feed them more text and give them more chips. The work grows with every step, and so does the bill. ".split(" ");
const news = (back) => sheet(1400, 1400, (g) => {
  g.fillStyle = back; g.fillRect(0, 0, 1400, 1400); g.fillStyle = INK; let n = 0;
  for (let column = 0; column < 5; column++) {
    const x = 16 + column * 278; g.fillRect(x + 264, 0, 1.6, 1400);
    for (let y = 26; y < 1420; y += 30) {
      if (hash(column * 71 + y) > .955) { g.fillRect(x + 90, y + 2, 80, 1.6); y += 14; continue; }
      g.font = "700 26px 'Times New Roman'"; let line = [], wide = 0;
      for (;;) { const word = COPY[n % COPY.length], w = g.measureText(word + " ").width; if (wide + w > 262) break; line.push(word); wide += w; n++; }
      const gap = (254 - wide + g.measureText(" ").width) / Math.max(1, line.length - 1); let at = x;
      for (const word of line) { g.fillText(word, at, y); at += g.measureText(word + " ").width + gap; }
    }
  }
});
// Shade as a printer makes it: dots that grow.
const screen = (w, h, size, ink, dark) => sheet(w, h, (g) => {
  g.fillStyle = ink;
  for (let row = 0; row * size * .5 < h + size; row++) for (let x = row % 2 * size / 2; x < w + size; x += size) { const y = row * size * .5, r = Math.sqrt(clamp(dark(x / w, y / h))) * size * .56; if (r > .3) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }
});
const attention = (back, seed) => sheet(560, 560, (g) => {
  g.fillStyle = back; g.fillRect(0, 0, 560, 560);
  for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) { const near = Math.exp(-Math.abs(x - y) / 1.7) * .8 + hash(x * 17 + y * 5.3 + seed) ** 5; g.globalAlpha = clamp(near); g.fillStyle = INK; g.fillRect(x * 40 + 2, y * 40 + 2, 36, 36); }
  g.globalAlpha = 1; g.strokeStyle = INK; g.lineWidth = 5; g.strokeRect(2, 2, 556, 556);
});

// --- Isometric drawing. Lengths are in tiles; `face` lays a flat picture on a plane.
const C = Math.cos(Math.PI / 6), P = (x, y, z = 0) => [(x - y) * C, (x + y) / 2 - z];
const ways = { top: [C, .5, -C, .5], left: [C, .5, 0, 1], right: [C, -.5, 0, 1] };
function face(g, way, [x, y, z], w, h, ...pictures) {
  g.save(); g.transform(...ways[way], ...P(x, y, z));
  for (const p of pictures) if (typeof p === "string") { g.fillStyle = p; g.fillRect(0, 0, w, h); } else if (typeof p === "function") p(g, w, h); else g.drawImage(p, 0, 0, w, h);
  g.restore();
}
const kit = (hot) => ({
  hot, floor: news(hot), bright: tape(22, hot, INK), dull: tape(22, "#2b2a2e", hot === HOT ? "#d96a37" : "#a9a69f", 9),
});
const kits = { hot: kit(HOT), grey: { ...kit("#f6f2e8"), top: "#e9e4d9", unlit: "#a39e94", lit: "#fbf8f0", dim: "#6f6b66" }, first: { ...kit(HOT), top: "#ff9a68", unlit: HOT, lit: "#ff8a50", dim: "#a8431c" } };
const shadeLeft = screen(900, 260, 9, INK, (x, y) => .08 + .5 * (1 - x) * y), shadeRight = screen(900, 260, 9, "#0d0c0f", (x, y) => .2 + .55 * x * (.4 + y)), shadeBack = screen(900, 260, 9, "#0a090b", (x, y) => .25 + .6 * (1 - y));
const cast = screen(700, 700, 11, "#141316", (x, y) => 1.1 * clamp(1 - Math.hypot(Math.max(.1 - x, 0, x - .8) / .18, Math.max(.1 - y, 0, y - .8) / .18)));
const B = .37, HIGH = .25;

// up: the walls, 0 to 1. chips: how many have landed. tick: which lamps are lit.
function machine(g, kit, { up = 1, chips = 8, tick = 0, fine = true } = {}) {
  face(g, "top", [-.5, -.5, 0], 1, 1, kit.floor);
  if (!up) return;
  const h = HIGH * up;
  if (!fine) {                                     // From afar: flat ink, or it all runs into grey.
    face(g, "top", [-B, -B, 0], 2 * B, 2 * B, "#141316"); face(g, "right", [-B, B, h], 2 * B, h, "#2c2a2e");
    for (let n = 0; n < 8; n++) { const x = -.345 + (n & 1) * .36, y = -.34 + (n >> 1) * .176; face(g, "left", [x, y + .12, .2], .32, .2, "#1b1a1d"); face(g, "top", [x, y, .2], .32, .12, kit.top); }
    face(g, "left", [-B, B, h], 2 * B, h, kit.lit); face(g, "right", [B, B, h], 2 * B, h, kit.dim);
    return;
  }
  if (fine) face(g, "top", [-B - .08, -B - .08, 0], 2 * B + .2, 2 * B + .2, cast);
  face(g, "top", [-B, -B, 0], 2 * B, 2 * B, "#39373c");
  face(g, "left", [-B, -B, h], 2 * B, h, "#201f22", shadeBack);
  face(g, "right", [-B, B, h], 2 * B, h, "#4a484e", shadeBack);
  for (let n = 0; n < 8; n++) {
    const row = n >> 1, side = n & 1, fall = chips - n;
    if (fall <= 0) continue;
    const w = .3, d = .125, x = -.335 + side * .365, y = -.33 + row * .178, tall = .2, z = fall < 1 ? .34 * (1 - fall) : 0;
    face(g, "left", [x, y + d, z + tall], w, tall, "#2a292d", shadeLeft);
    face(g, "right", [x + w, y + d, z + tall], d, tall, "#3a383e", shadeRight);
    face(g, "top", [x, y, z + tall], w, d, kit.top ?? "#6b686f", (g) => {
      g.fillStyle = "#232226"; g.fillRect(w * .07, d * .2, w * .86, d * .6);
      for (let i = 0; i < 11; i++) for (let j = 0; j < 4; j++) { const lit = hash(n * 91 + i * 7 + j * 31 + Math.floor((tick + hash(i * 3 + j + n) * 9) / 3) * 13) > .22; g.fillStyle = lit ? kit.hot : kit.unlit ?? "#6d3f2c"; g.beginPath(); g.arc(w * (.115 + i * .077), d * (.29 + j * .14), d * .045, 0, 7); g.fill(); }
    });
  }
  face(g, "left", [-B, B, h], 2 * B, h, (g, w, h) => g.drawImage(kit.bright, 0, 0, 528, 216 * up, 0, 0, w, h), shadeLeft);
  face(g, "right", [B, B, h], 2 * B, h, (g, w, h) => g.drawImage(kit.dull, 0, 0, 528, 216 * up, 0, 0, w, h), shadeRight);
  // A pale cut edge all round the top.
  g.strokeStyle = "rgb(240 235 228 / .5)"; g.lineWidth = .004; g.beginPath(); for (const p of [[-B, -B], [B, -B], [B, B], [-B, B]]) g.lineTo(...P(...p, h)); g.closePath(); g.stroke();
}

// The model: six sheets, each a table of which word looks at which.
const sheets = Array.from({ length: 6 }, (_, i) => i % 2 ? attention(PAPER, i) : attention(HOT, i * 3));
function model(g, count, at, tick) {
  for (let i = 0; i < count; i++) {
    const z = at + i * .092 + .006 * Math.sin((tick + i * 5) * .33), land = i === count - 1 ? .02 : 0;
    face(g, "top", [-.22, -.22, z - .012 + land], .44, .44, "rgb(10 9 11 / .55)"); face(g, "top", [-.22, -.22, z + land], .44, .44, sheets[i]);
  }
}

// --- A dial for a week.
const DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"], rim = tape(238, HOT, INK, 3), dialShade = screen(600, 600, 10, "#7a2f12", (x, y) => .7 * clamp(Math.hypot(x - .6, y - .64) * 1.7 - .72));
function dial(g, days) {
  const R = 262, r = 206;
  g.save(); g.shadowColor = "rgb(0 0 0 / .6)"; g.shadowBlur = 26; g.shadowOffsetX = 10; g.shadowOffsetY = 14; g.fillStyle = HOT; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.restore();
  for (let i = 0; i < 176; i++) { g.save(); g.rotate(i / 176 * 2 * Math.PI); g.drawImage(rim, i / 176 * 238 * 24, 0, 238 * 24 / 176, 216, -R * Math.PI / 176 - .4, -R, R * 2 * Math.PI / 176 + .8, R - r + 2); g.restore(); }
  g.save(); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = HOT; g.fill(); g.clip(); g.drawImage(dialShade, -r, -r, 2 * r, 2 * r);
  // The time it took, inked in as the hand passes.
  g.fillStyle = INK; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + days / 7 * 2 * Math.PI); g.closePath(); g.fill(); g.restore();
  g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke();
  g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 50px 'Bodoni 72'";
  for (let i = 0; i < 7; i++) {
    const a = (i + .5) / 7 * 2 * Math.PI, tick = i / 7 * 2 * Math.PI, name = () => g.fillText(DAYS[i], Math.sin(a) * r * .75, -Math.cos(a) * r * .75 + 3);
    g.fillStyle = INK; name();
    g.save(); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + days / 7 * 2 * Math.PI); g.clip(); g.fillStyle = HOT; name(); g.restore();
    g.strokeStyle = days > i ? HOT : INK; g.lineWidth = 4; g.beginPath(); g.moveTo(Math.sin(tick) * r * .9, -Math.cos(tick) * r * .9); g.lineTo(Math.sin(tick) * r * .985, -Math.cos(tick) * r * .985); g.stroke();
  }
  g.save(); g.rotate(days / 7 * 2 * Math.PI); g.shadowColor = "rgb(20 5 0 / .55)"; g.shadowBlur = 12; g.shadowOffsetX = 9; g.shadowOffsetY = 13; g.fillStyle = "#f4f1e9";
  g.beginPath(); g.moveTo(-3, -r * .58); g.lineTo(3, -r * .58); g.lineTo(11, 0); g.arc(0, 0, 27, 0, Math.PI); g.lineTo(-11, 0); g.closePath(); g.fill(); g.restore();
  g.fillStyle = INK; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill();
}

// --- The field: 2,000 machines, which is 16,000 chips, nearest first.
const CELL = 1.07, WIDE = 1800, TALL = 960, SMALL = Math.sqrt(WIDE * TALL / 2000 / C) / CELL;
const field = [];
for (let i = -90; i <= 90; i++) for (let j = -90; j <= 90; j++) { const [x, y] = P(i * CELL, j * CELL), far = Math.max(Math.abs(x) / WIDE, Math.abs(y) / TALL); if (far * SMALL < .62) field.push({ x, y, far: far + hash(i * 31 + j) * .0006, first: !i && !j }); }
field.sort((a, b) => a.far - b.far); field.length = 2000;
field.forEach((cell, order) => { cell.order = order; });
const back = [...field].sort((a, b) => a.y - b.y || a.x - b.x);
// Each sprite in ever smaller copies, so that the smallest is still clean. From afar
// the print would run into one grey, so there the machines are cut from flat paper.
const sprite = (kit, fine) => {
  const all = [sheet(1200, 1000, (g) => { g.translate(600, 640); g.scale(640, 640); machine(g, kit, { fine }); })];
  for (let c = all[0]; c.width > 40; all.push(c)) { const last = c; c = sheet(last.width >> 1, last.height >> 1, (g) => { g.imageSmoothingQuality = "high"; g.drawImage(last, 0, 0, last.width >> 1, last.height >> 1); }); }
  return all;
};
const near = { grey: sprite(kits.grey, true), first: sprite(kits.first, true) }, far = { grey: sprite(kits.grey, false), first: sprite(kits.first, false) };
function put(g, all, x, y, size) {
  const wide = size / 640 * 1200, picture = all.findLast((c) => c.width >= wide) ?? all[0];
  g.drawImage(picture, x - wide / 2, y - size, wide, wide / 1.2);
}

const ink = el("night").getContext("2d");
const pop = (t, at) => { const n = Math.round((t - at) * TWOS); return n < 0 ? 0 : [.62, 1.07, .985][n] ?? 1; };
const show = (id, visible, change) => { const node = el(id); node.style.visibility = visible ? "visible" : "hidden"; if (visible && change) node.style.transform = `scale(${change})`; };
const write = (id, text) => { el(id).firstElementChild.textContent = text; };
// A pen line that is drawn, tip last.
const draws = (id, t, at, gone = 99) => { const n = (t - at) * TWOS; el(id).style.visibility = n >= 0 && t < gone ? "visible" : "hidden"; [...el(id).children].forEach((path, i) => { const p = i ? clamp((n - 3) / 1) : clamp((n + 1) / 4); path.style.strokeDasharray = `${p} 2`; path.style.opacity = p > 0 ? 1 : 0; }); };

function chipsAt(now) {
  const t = Math.floor(now * TWOS + 1e-3) / TWOS, tick = Math.round(t * TWOS);
  ink.setTransform(1, 0, 0, 1, 0, 0); ink.drawImage(night, 0, 0);
  // How many machines there are now, and how near the camera has to be to see them all.
  const q = stage.keys(t, [[on.another, 0], [on.another + 1.5, 1, "cubic-bezier(.45,.05,.4,1)"]]), count = Math.round(2000 ** q);
  const size = Math.min(470 * (1 + .012 * t), SMALL * Math.sqrt(2000 / count) * (1 + .012 * (t - 11))), wide = clamp((470 - size) / 300);
  const x = 800 + 160 * wide, y = 770 - 245 * wide + (HIGH / 2) * size * wide * .3;
  if (count > 1) {
    const away = clamp((430 - size) / 300);         // The print gives way to flat paper as they shrink.
    for (const cell of back) if (cell.order < count) {
      const young = cell.order > count * .8 && count < 2000 ? .55 + .45 * (count - cell.order) / (count * .2) : 1;
      for (const [all, seen] of [[near, away < 1 ? 1 : 0], [far, away]]) if (seen) { ink.globalAlpha = seen; put(ink, all[cell.first ? "first" : "grey"], x + cell.x * size, y + cell.y * size, size * young); }
    }
    ink.globalAlpha = 1;
  } else {
    const land = pop(t, on.year + .6);
    if (land) {
      ink.save(); ink.translate(x, y); ink.scale(size * land, size * land);
      const up = stage.keys(t, [[on.machine, 0], [on.machine + .42, 1, "cubic-bezier(.2,.9,.3,1)"]]);
      machine(ink, kits.hot, { up, chips: clamp((t - on.chips + 1 / TWOS) / .75) * 8, tick });
      const sheetsNow = Math.min(6, Math.floor((t - on.model) * 6) + 1), lift = stage.keys(t, [[on.machine - .1, .2], [on.machine + .4, .6, "cubic-bezier(.3,1.3,.5,1)"], [on.another, .6], [on.another + .25, .1, "ease-in"]]);
      if (t >= on.model && t < on.another + .25) {
        // The model runs down into the chips, a dot at a time.
        if (t >= on.chips + .6 && t < on.another) for (let i = 0; i < 7; i++) { const z = lift - .04 - ((i + tick * .34) % 7) * .052; if (z > .24) for (const side of [-.2, .2]) { ink.fillStyle = HOT; ink.beginPath(); ink.ellipse(...P(side, side, z), .0085, .0085, 0, 0, 7); ink.fill(); } }
        model(ink, sheetsNow, lift, tick);
      }
      ink.restore();
    }
    const grow = t < on.another ? pop(t, on.took - .08) : [.9, .55, .2][Math.round((t - on.another) * TWOS)] ?? 0;
    if (grow) { ink.save(); ink.translate(1545, 420); ink.scale(grow, grow); dial(ink, stage.keys(t, [[on.half - .1, 0], [on.half + .95, 3.5, "cubic-bezier(.3,.1,.25,1)"]])); ink.restore(); }
  }
  const spread = t >= on.another - .001, roll = (at) => Math.max(0, Math.floor((t - at) * TWOS) + 1);
  write("year", t < on.later ? Math.max(2017, 2026 - roll(on.year - .3)) : Math.min(2024, 2017 + roll(on.later))); el("year").classList.toggle("bare", count < 2);
  const step = (at) => [1.12, .98][Math.round((t - at) * TWOS)] ?? 1;
  show("machine", t >= on.machine && !spread, step(on.machine));
  write("chips", `${(spread ? count * 8 : Math.max(1, Math.min(8, Math.floor((t - on.chips) / .75 * 8) + 1))).toLocaleString("en")} chip${t < on.chips + .09 ? "" : "s"}`);
  show("chips", t >= on.chips, spread ? 1 : step(on.chips)); el("chips").classList.toggle("bare", !spread); el("chips").style.cssText += spread ? "--x: 104px; --y: 262px; --size: 168px" : "--x: 1100px; --y: 936px; --size: 92px";
  show("days", t >= on.half + .75 && !spread, step(on.half + .75));
  const done = on.another + 1.58; draws("point", t, done); show("that", t >= done, step(done));
}

// --- The cutting mat, in millimetres, and paper tape on it. Everything on it smears together.
const matAt = stage.shader(el("mat"), `
    uniform vec2 cam; uniform float k, smear, one, two; uniform vec2 lanes;
    ${TOOLS}
    float line(float x, float every, float w) { float d = abs(mod(x + every / 2., every) - every / 2.), px = .7 / k; return smoothstep(w + px, w - px, d) * min(1., w * 2.6 * k); }
    vec3 mat(vec2 p) {
      float weave = noise(p * vec2(3.1, 3.1)) - .5 + .7 * (noise(p * 7.) - .5);
      vec3 c = vec3(.12, .225, .30) * (1. + .16 * weave + .16 * (fbm(p / 38.) - .5));
      float rub = .5 + .75 * fbm(p / 2.3 + 5.);
      float l = max(.42 * max(line(p.x, 10., .16), line(p.y, 10., .16)), .72 * max(line(p.x, 50., .24), line(p.y, 50., .24)));
      vec2 q = p / 90.; vec2 i = floor(q), f = fract(q) - .5; float a = 6.28 * hash(i + 2.), cut = abs(dot(f, vec2(cos(a), sin(a)))); 
      c *= 1. - .3 * step(.45, hash(i)) * smoothstep(.0035, .0008, cut) * smoothstep(.45, .3, length(f));
      return mix(c, vec3(.74, .82, .85), l * rub);
    }
    // Paper tape as it was made: an inch wide, ten letters to the inch, eight tracks and a sprocket.
    vec4 tape(vec2 p, float head, float lane) {
      p.y -= lane; float px = .8 / k, side = smoothstep(px, -px, abs(p.y) - 12.7) * smoothstep(-px, px, p.x) * smoothstep(px, -px, p.x - head);
      float letter = floor(p.x / 2.54), track = floor((p.y + 11.43) / 2.54), hole = 1.; vec2 o = vec2(mod(p.x, 2.54) - 1.27, mod(p.y + 11.43, 2.54) - 1.27);
      float r = track == 5. ? .5 : .92, there = track == 5. ? 1. : step(.52, hash(vec2(letter * 1.7, track * 9.1)));
      if (track < 0. || track > 8. || head < 2.) there = 0.;
      hole = there * smoothstep(r + px, r - px, length(o));
      float rim = there * smoothstep(r + .3 + px, r + .1, length(o + vec2(-.12, -.16))) * (1. - hole);
      vec3 c = vec3(1., .505, .278) * (1. + .1 * (fbm(p * 2.2) - .5) + .07 * (noise(p * 9.) - .5)) * (1. + .22 * rim);
      return vec4(c, side * (1. - hole));
    }
    float dark(vec2 p, float head, float lane, float soft) { p.y -= lane; return smoothstep(soft, -soft, abs(p.y) - 12.7) * smoothstep(-soft, soft, p.x) * smoothstep(soft, -soft, p.x - head); }
    void main() {
      vec2 px = at * vec2(1920, 1080) - vec2(960, 540); vec3 sum = vec3(0); int n = smear > .01 ? 28 : 1; float shake = hash(px + smear);
      for (int i = 0; i < n; i++) {
        vec2 p = cam + px / k - vec2(smear * (float(i) + shake) / float(n), 0); vec3 c = mat(p);
        for (int s = 0; s < 2; s++) { float head = s == 0 ? one : two, lane = s == 0 ? lanes.x : lanes.y; if (head <= 0.) continue;
          c *= 1. - .5 * dark(p - vec2(.5, .8), head, lane, .7) - .22 * dark(p - vec2(1.4, 2.2), head, lane, 2.6);
          vec4 t = tape(p, head, lane); c = mix(c, t.rgb, t.a); }
        sum += c;
      }
      colour = vec4(sum / float(n), 1);
    }`);

// --- The two files. A camera on twos over them, never quite still.
const place = { first: [0, 0, -1.3], second: [908, 26, 1.1] };
const figures = document.querySelectorAll(".figure");
function figure(canvas, stacks, gap, wide) {
  canvas.width = 1104; canvas.height = 1260; const g = canvas.getContext("2d"); g.scale(3, 3);
  const paper = attention("#f6f4ee", 4), shade = attention("#b9b6b0", 9);
  stacks.forEach(([count, x]) => { g.save(); g.translate(x, 330); g.scale(wide, wide); for (let i = 0; i < count; i++) { const z = i * gap; if (gap > .05 || i === count - 1) { face(g, "top", [-.5, -.5, z - .02], 1, 1, "rgb(20 20 22 / .5)"); face(g, "top", [-.5, -.5, z], 1, 1, i % 2 ? shade : paper); } else { face(g, "top", [-.5, -.5, z], 1, 1, i % 2 ? "#2a292c" : "#dedbd5"); } } g.restore(); });
}
// Where a word of a file is, in the file's own pixels, before anything is turned.
const boxes = {};
function measure() {
  for (const id of ["first", "second"]) boxes[id] = [...el(id).querySelectorAll(".key")].map((key) => { const a = key.getBoundingClientRect(), b = el(id).getBoundingClientRect(); return { x: a.x - b.x, y: a.y - b.y, w: a.width, h: a.height }; });
  for (const id of ["first", "second"]) boxes[id].forEach((box) => { box.el = document.createElement("i"); box.el.className = "marker"; const high = box.h * .8; Object.assign(box.el.style, { left: `${box.x - 9}px`, top: `${box.y + box.h * .12}px`, width: `${box.w + 13}px`, height: `${high}px`, rotate: "-.4deg" }); el(id).append(box.el); });
  for (const id of ["first", "second"]) { const [x, y, turn] = place[id]; Object.assign(el(id).style, { left: `${x}px`, top: `${y}px`, rotate: `${turn}deg` }); }
}
const world = (id, x, y) => { const [ox, oy, turn] = place[id], a = turn * Math.PI / 180, dx = x - 430, dy = y - 560; return [ox + 430 + dx * Math.cos(a) - dy * Math.sin(a), oy + 560 + dx * Math.sin(a) + dy * Math.cos(a)]; };
const chains = [];
function link(row, rise) {
  const a = boxes.first[row], b = boxes.second[row], from = world("first", a.x + a.w + 26, a.y + a.h * .5), to = world("second", b.x - 28, b.y + b.h * .5), n = Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 27);
  chains[row] = Array.from({ length: n + 1 }, (_, i) => { const p = i / n, dot = document.createElement("i"); dot.className = "hole"; dot.style.left = `${from[0] + (to[0] - from[0]) * p}px`; dot.style.top = `${from[1] + (to[1] - from[1]) * p - rise * (1 - (2 * p - 1) ** 8)}px`; el("desk").append(dot); return dot; });
}
const swipe = (box, t, at, long) => { const p = clamp((t - at + 1 / TWOS) / long); box.el.style.visibility = p > 0 ? "visible" : "hidden"; box.el.style.clipPath = `inset(-20% ${(1 - p) * 100}% -20% -5%)`; };
const string = (dots, t, at, long) => dots.forEach((dot, i) => { const age = Math.round((t - at - i / dots.length * long) * TWOS); dot.style.visibility = age >= 0 ? "visible" : "hidden"; dot.style.scale = age === 0 ? 1.5 : 1; });

function filesAt(now) {
  const t = Math.floor(now * TWOS + 1e-3) / TWOS, drift = t - on.files;
  const cam = stage.keys(t, [[on.files, { x: 846, y: 540, z: .85 }], [on.share - .1, { x: 866, y: 548, z: .87 }, "linear"], [on.share + .33, { x: 872, y: 826, z: 1.13 }, "cubic-bezier(.6,0,.15,1)"], [on.changed + .1, { x: 892, y: 838, z: 1.17 }, "linear"], [on.changed + .6, { x: 892, y: 934, z: 1.19 }, "cubic-bezier(.6,0,.15,1)"], [on.ruler, { x: 900, y: 940, z: 1.225 }, "linear"]]);
  el("desk").style.transform = `translate(960px, 540px) scale(${cam.z}) translate(${-cam.x}px, ${-cam.y}px)`;
  matAt({ cam: [cam.x / 4, cam.y / 4], k: cam.z * 4, smear: 0, one: 0, two: 0, lanes: [0, 0] });
  // The second file lands on "paper".
  const age = Math.round((t - on.files - .25) * TWOS), land = [{ s: 1.16, r: 5, up: "46px 60px 60px" }, { s: 1.03, r: -.8, up: "16px 22px 30px" }][age] ?? { s: 1, r: 0, up: "9px 14px 26px" };
  el("second").style.visibility = age >= 0 ? "visible" : "hidden"; el("second").style.scale = land.s; el("second").style.rotate = `${place.second[2] + land.r}deg`; el("second").style.setProperty("--up", land.up);
  swipe(boxes.first[0], t, on.share + .25, .4); string(chains[0], t, on.share + .7, .5); swipe(boxes.second[0], t, on.both, .5);
  swipe(boxes.first[1], t, on.much - .1, .4); string(chains[1], t, on.much + .35, .4); swipe(boxes.second[1], t, on.much + .75, .55);
}

// --- The ruler. A strip a millimetre long, and one that takes the camera with it.
const RUN = [on.second - .02, on.far + .42];
const head = (t) => { const u = clamp((t - RUN[0]) / (RUN[1] - RUN[0])), half = .5 * Math.exp(-22 * Math.abs(u - .5)); return u <= 0 ? 0 : u >= 1 ? LENGTH : LENGTH * (u < .5 ? half : 1 - half); };
const digits = el("numbers").getContext("2d");
function view(t) {
  const p = stage.keys(t, [[RUN[0], 0], [RUN[1], 1, "cubic-bezier(.4,0,.2,1)"]]), k = 14 + .12 * (t - on.ruler) - 6.4 * p, tip = 1400;
  return { k, x: Math.max((960 - 440) / k, head(t) - (tip - 960) / k), y: 4 + 5 * p };
}
function rulerAt(now) {
  const t = Math.floor(now * TWOS + 1e-3) / TWOS, { k, x, y } = view(t), before = view(t - 1 / TWOS), smear = Math.min(400, Math.max(0, x - before.x) * .6) * (t < RUN[1] ? 1 : 0), long = head(t);
  const X = (mm) => 960 + (mm - x) * k, Y = (mm) => 540 + (mm - y) * k;
  matAt({ cam: [x, y], k, smear: smear < .6 ? 0 : smear, one: 1, two: long, lanes: [-19, 20] });
  digits.clearRect(0, 0, 1920, 1080);
  if (smear < 4) {
    digits.fillStyle = "rgb(214 228 234 / .92)"; digits.font = `600 ${3.1 * k}px "Avenir Next Condensed"`; digits.textAlign = "center";
    const every = x > 500 ? 50 : 10;
    for (let mm = Math.ceil((x - 1000 / k) / every) * every; mm < x + 1000 / k; mm += every) if (mm >= 0) digits.fillText(mm < 500 ? `${mm / 10}` : `${(mm / 1000).toFixed(2)} m`, X(mm) + 1.6 * k * (mm < 500 ? 1 : 3.4), Y(3.9));
    digits.fillRect(X(0) - 1, Y(-.2), 2, .1); for (let mm = Math.max(0, Math.floor(x - 1000 / k)); mm < x + 1000 / k; mm++) { const tall = mm % 10 ? mm % 5 ? 1.5 : 2.4 : 3.6; digits.fillRect(X(mm) - .9, Y(0), 1.8, tall * k); }
  }
  const step = (at) => [1.12, .98][Math.round((t - at) * TWOS)] ?? 1, going = t >= RUN[0] + .3;
  show("less", !going, step(on.ruler)); show("one", t >= on.mm - .05 && !going, step(on.mm - .05)); draws("here", t, on.ruler + .25, RUN[0] + .3);
  const metres = long / 1000; write("far", metres < 1 ? `${Math.max(1, Math.round(long / 10))} cm` : `${Math.round(metres)} m`);
  show("far", t >= RUN[0] + .3); el("far").style.left = `${Math.min(X(long), 1400) - el("far").offsetWidth + 6}px`; 
  show("more", t >= RUN[1], step(RUN[1])); draws("back", t, RUN[1] + .75); show("there", t >= RUN[1] + .67, step(RUN[1] + .67));
}

stage.scene("chips", 0, on.files, (t) => chipsAt(t));
stage.scene("files", on.files, on.ruler, () => filesAt(stage.time));
stage.scene("ruler", on.ruler, stage.duration, () => rulerAt(stage.time));
stage.scene("mat", on.files, stage.duration);

// Over all of it: a lamp from the upper left, never twice as bright, and grain.
const film = stage.shader(el("stand"), `
    uniform float drawing, frame;
    ${TOOLS}
    void main() {
      vec2 p = at * vec2(1920, 1080); float g = 0.;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) g += (hash(floor(p * .8) + vec2(x, y) + frame * 17.) - .5) * (x == 0 && y == 0 ? 1. : x == 0 || y == 0 ? .5 : .22);
      float lamp = .54 - .15 * smoothstep(150., 2000., length((p - vec2(420, 160)) * vec2(1., 1.2))) + .008 * (hash(vec2(drawing, 5.)) - .5);
      colour = vec4(vec3(lamp) * vec3(1.015, 1., .97) + .045 * g, 1);
    }`);

stage.draw(async (t) => {
  await ready;
  film({ drawing: Math.floor(t * TWOS + 1e-3), frame: Math.floor(t * stage.fps + .01) % 97 });
});
figure(figures[0], [[6, 94], [6, 274]], .47, 104); figure(figures[1], [[126, 184]], .0105, 178);
measure(); link(0, 44); link(1, 44);
