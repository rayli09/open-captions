const WHITE = 0, YELLOW = 255; // the two pots, as the red of the paint map

// [width, centre lines]. Each M is one stroke, in the order a hand makes them.
const ALPHABET = {
  A: [60, "M1 103C11 72 22 32 31 -2C39 32 49 70 61 104M9 68C24 63 42 61 57 62"],
  B: [54, "M7 0C5 34 6 68 5 101M4 3C32 -7 53 4 48 24C45 38 26 45 9 47C36 43 59 54 55 77C52 98 24 105 3 98"],
  C: [56, "M55 15C44 -6 16 -4 6 27C-4 60 5 98 28 101C42 102 52 93 58 82"],
  D: [58, "M7 1C5 34 7 68 5 100M2 3C38 -5 61 16 59 48C57 82 32 103 2 99"],
  E: [48, "M7 1C5 35 7 68 6 98C20 101 35 99 50 95M6 2C20 2 34 0 48 -3M7 48C19 48 30 46 41 44"],
  F: [46, "M7 1C5 36 7 70 5 104M5 3C20 3 35 0 51 -4M7 49C19 49 31 47 42 45"],
  G: [60, "M55 14C42 -6 15 -4 5 28C-4 62 6 99 30 101C48 102 58 82 57 57C49 55 41 56 33 58"],
  H: [58, "M7 0C5 34 7 68 5 102M55 -3C53 32 55 68 54 104M6 53C22 49 38 48 55 49"],
  I: [14, "M8 0C6 34 8 68 6 102"],
  K: [56, "M7 0C5 34 7 68 5 102M53 -4C39 20 24 39 8 53C26 62 43 82 62 106"],
  L: [46, "M7 0C5 34 7 68 6 98C20 101 34 99 50 94"],
  M: [74, "M3 103C6 68 10 34 13 0C22 28 30 50 38 70C46 48 55 26 63 -3C67 32 70 68 74 104"],
  N: [60, "M5 103C6 68 6 34 7 -1C22 32 38 66 54 101C54 66 55 32 57 -5"],
  O: [60, "M34 -1C10 -4 -2 28 2 58C6 92 24 104 39 99C60 91 65 50 56 24C50 6 38 -4 24 3"],
  P: [52, "M7 1C5 36 7 70 5 104M3 4C33 -8 57 4 52 28C48 49 26 56 7 56"],
  R: [56, "M7 1C5 35 7 69 5 102M3 4C33 -8 55 4 50 26C46 44 26 51 8 52C26 60 44 80 60 106"],
  S: [50, "M50 12C38 -6 8 -4 6 20C4 44 48 48 47 74C46 104 12 107 1 86"],
  T: [54, "M-2 4C18 4 38 1 58 -3M28 2C26 36 28 70 26 104"],
  U: [58, "M6 0C2 40 2 98 27 101C52 102 56 48 55 -3M55 -3C54 34 55 70 58 101"],
  V: [56, "M1 -1C10 34 18 68 26 102C36 66 46 32 58 -6"],
  W: [82, "M1 0C7 36 13 70 20 102C27 74 34 48 41 24C47 50 54 76 61 102C69 66 76 32 84 -5"],
  X: [58, "M4 -1C22 34 40 68 60 104M57 -4C38 34 20 68 -1 103"],
  Y: [56, "M2 -1C10 18 18 36 29 50M59 -5C46 34 30 70 14 106"],
  " ": [32, ""],
  0: [54, "M31 0C10 -4 -1 28 2 58C5 92 22 104 35 99C55 91 58 50 51 24C46 6 34 -2 22 5"],
  1: [40, "M4 22C14 16 22 8 29 -2C27 34 29 68 27 102"],
  2: [54, "M5 20C14 -8 50 -8 49 22C48 48 22 72 3 99C20 95 38 95 57 97"],
};

// Smooth noise from -1 to 1: the hand is never quite steady.
const wobble = (seed, at) => Math.sin(at * 1.7 + seed * 12.9) * .6 + Math.sin(at * 3.9 + seed * 78.2) * .4;
const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const chance = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
// Streaks, 0 to 1: neighbouring bristles run dry together.
const streak = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j), at = (a, b) => chance(a * 7.31 + b * 3.17);
  return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
};

let made = 0;
// Path data -> strokes, each a row of points with the ink's width there.
function strokes(data, { x = 0, y = 0, size = 100, nib = 10, ink = WHITE, shaky = 1, lean = 0 } = {}) {
  const seed = ++made, k = size / 100;
  return data.split(/(?=M)/).filter(Boolean).map((part, index) => {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "path");
    line.setAttribute("d", part);
    const length = line.getTotalLength(), points = [];
    const count = Math.max(6, Math.ceil(length * k / 5));
    for (let i = 0; i <= count; i++) {
      const u = i / count, p = line.getPointAtLength(length * u), far = length * u * k / 90;
      points.push({
        x: x + (p.x + (100 - p.y) * lean) * k + wobble(seed + index, far) * nib * .16 * shaky,
        y: y + p.y * k + wobble(seed + index + .5, far) * nib * .16 * shaky,
        // Pressed at the start, lighter in the fast middle, lifted at the end.
        w: nib * (1.08 - .3 * smooth(u * 3) + .16 * smooth(u * 3 - 1.6) - .3 * smooth(u * 8 - 7)
          + wobble(seed + index + .2, far * 1.6) * .1),
      });
    }
    return { points, ink, nib, seed: seed * 17 + index * 5, length: length * k };
  });
}

// Drag the nib along a stroke, as far as `part` of it. This paints a map, not a picture:
// red is the pot, green how thick the paint lies, blue how wet it still is.
function pull(pen, { points, ink, nib, seed }, part, wet = 0) {
  const last = part * (points.length - 1), hairs = Math.min(38, Math.max(8, Math.round(nib * 1.2)));
  const paint = (thick) => `rgb(${ink} ${Math.round(Math.min(255, thick))} ${Math.round(255 * wet)})`;
  pen.lineCap = pen.lineJoin = "round";
  for (let hair = 0; hair < hairs; hair++) {
    const over = hair / (hairs - 1) - .5, own = chance(seed + hair), reach = last * (1 - .05 * own), step = 3;
    const spot = (i) => {
      const a = points[Math.min(i, points.length - 1)], b = points[Math.max(0, Math.min(i, points.length - 1) - 1)];
      const back = Math.max(0, i - reach), side = (over + wobble(hair + seed, i * .11) * .02) * a.w * 1.14;
      return [a.x + (b.x - a.x) * back + side * .82, a.y + (b.y - a.y) * back - side * .57];
    };
    for (let i = -Math.floor(own * step); i < reach; i += step) {
      // A wide brush carries too little for a long stroke: it leaves streaks bare.
      const dry = smooth((i * 5 / nib - 2) / 9) * smooth((nib - 8) / 16) * .45;
      if (streak(seed + hair * .42, i * .045) < dry) continue;
      const pool = Math.exp(-i * 5 / nib) + .7 * Math.exp((i - points.length + 1) * 5 / nib);
      pen.strokeStyle = paint(125 + 60 * own + 45 * pool + 30 * (Math.abs(over) > .42));
      pen.lineWidth = points[0].w * (1.6 + .8 * own) / hairs;
      pen.beginPath();
      for (let k = Math.max(0, i); k <= Math.min(i + step, reach + 1); k++) pen.lineTo(...spot(k));
      pen.stroke();
    }
  }
  // Where a loaded brush stops hard, it spits a little.
  if (part < 1 || nib < 15 || chance(seed + .5) > nib / 70) return;
  const end = points.at(-1), from = points.at(-4), turn = Math.atan2(end.y - from.y, end.x - from.x);
  for (let n = 0; n < 4; n++) {
    const far = nib * (.7 + 2 * chance(seed + n * 3)), off = turn + (chance(seed + n * 5) - .5) * 1.5;
    pen.fillStyle = paint(210);
    pen.beginPath();
    pen.ellipse(end.x + Math.cos(off) * far, end.y + Math.sin(off) * far, nib * (.03 + .1 * chance(seed + n * 7) ** 2) + .6, nib * (.03 + .06 * chance(seed + n * 7) ** 2) + .6, off, 0, 7);
    pen.fill();
  }
}

// Everything on the glass: strokes with the moments the pen starts and lifts.
const glass = [], DRYING = 1.1; // seconds until a stroke has lost its shine
function draw(from, to, parts, until = Infinity) {
  const hop = 26; // moving to the next stroke takes as long as drawing this much
  const speed = (to - from) / parts.reduce((sum, s) => sum + s.length + hop, -hop);
  for (const s of parts) {
    glass.push({ ...s, from, to: from += s.length * speed, until, dry: Math.min(from + DRYING, until) });
    from += hop * speed;
  }
}
const said = [];
function write(text, from, to, x, y, size, style) {
  said.push([from, text]);
  const parts = [];
  for (const [i, letter] of [...text].entries()) {
    const [width, lines] = ALPHABET[letter];
    // Each letter leans, sits and grows a little differently.
    parts.push(...strokes(lines, { ...style, x, y: y + wobble(i, y) * size * .035,
      size: size * (1 + wobble(i, x) * .05), lean: .1 + wobble(i, x + y) * .035 }));
    x += (width + 20) * size / 100;
  }
  draw(from, to, parts);
}

const small = { nib: 9 }, bold = { nib: 17 }, sun = { nib: 11, ink: YELLOW };

// "We": both of them.
write("WE", .2, .42, 836, 372, 56, small);
write("FOUND", .42, .8, 782, 456, 56, small);
draw(.84, 1.0, strokes("M818 408C798 420 776 424 748 418M770 398C762 405 754 412 748 418C756 426 764 432 773 436", sun));
draw(1.02, 1.18, strokes("M946 406C966 418 984 420 1006 412M984 392C992 399 1000 406 1006 412C1000 420 994 428 988 434", sun));

// The counter, on the hand he holds up.
write("HAVING TO ADD A", 1.24, 1.88, 938, 28, 44, small);
write("COUNTER", 1.92, 2.44, 928, 98, 92, bold);
const digit = (n, cell, from, until) =>
  draw(from, from + .13, strokes(ALPHABET[n][1], { ...bold, ink: YELLOW, x: 1494 + cell * 114, y: 118, size: 104 }), until);
draw(1.98, 2.3, strokes("M1466 84C1580 78 1700 80 1810 76C1814 134 1810 196 1814 256C1700 254 1580 260 1464 258C1460 196 1466 140 1462 80M1578 82C1576 140 1580 196 1577 256M1694 80C1692 140 1696 196 1693 254", { nib: 11 }));
digit(0, 0, 2.3); digit(0, 1, 2.38); digit(0, 2, 2.46, 3.6);

// Keyframes on a line, and the line runs on into the counter.
write("USE", 2.5, 2.66, 66, 64, 44, small);
write("KEYFRAMES", 2.68, 3.16, 184, 40, 100, bold);
const key = (x) => `M${x} 208C${x + 9} 220 ${x + 18} 232 ${x + 27} 240C${x + 18} 250 ${x + 9} 262 ${x} 272C${x - 9} 262 ${x - 18} 252 ${x - 27} 241C${x - 18} 230 ${x - 9} 218 ${x + 2} 206`;
draw(3.0, 3.3, [130, 330, 570, 800].flatMap((x) => strokes(key(x), sun)));
draw(3.36, 3.6, strokes("M66 242C340 234 640 248 930 242C1100 238 1250 246 1440 235M1406 209C1418 217 1430 226 1442 235C1430 245 1420 255 1410 267", { nib: 9 }));
digit(1, 2, 3.62, 4.62);

// A truck goes by, and the counter counts it.
write("WHENEVER", 3.86, 4.16, 1392, 350, 62, small);
write("A TRUCK", 4.16, 4.48, 1386, 442, 98, bold);
write("WENT BY", 4.5, 4.86, 1396, 568, 62, small);
digit(2, 2, 4.64);
draw(3.88, 4.2, strokes("M60 1034C400 1022 800 1040 1200 1030C1450 1024 1700 1036 1868 1022", { nib: 13 }));

// The road is already there to underline this.
write("ALREADY A PRETTY", 5.22, 5.76, 150, 758, 50, small);
write("COMPLEX EDIT", 5.78, 6.42, 140, 838, 172, { nib: 31, ink: YELLOW });

// The truck is drawn three times over, so its lines shiver as it drives.
const TRUCK = "M10 12C120 6 230 10 318 6C322 60 318 120 320 178C220 182 110 178 8 182C4 124 10 68 6 8"
  + "M322 58C352 54 384 56 404 60C424 80 438 104 446 122C452 140 450 160 450 178C408 182 364 178 322 180M346 78C366 76 382 76 396 78C408 92 416 106 422 118C396 122 370 120 346 120C344 106 348 92 345 76";
const HATCH = "M34 40C28 90 34 130 30 156M78 34C70 84 78 124 72 160M122 34C114 84 122 124 116 160M166 32C158 84 166 124 160 160M210 32C202 84 210 124 204 160M254 32C246 84 254 124 248 160M296 30C290 84 298 124 292 158";
const WHEEL = "M30 0C31 18 16 31 -1 30C-19 29 -31 15 -30 -2C-29 -19 -15 -31 2 -30C19 -29 31 -16 30 3M-16 -2C-4 -1 8 1 18 1M1 -17C0 -4 1 8 -1 17";
const WIND = "M-60 44C-120 40 -190 46 -250 42M-40 96C-130 92 -240 100 -330 94M-66 148C-110 144 -160 150 -210 146";
const trucks = [0, 1, 2].map(() => [
  strokes(HATCH, { nib: 26, ink: YELLOW }), strokes(TRUCK, { nib: 12, shaky: 2 }), strokes(WIND, { nib: 9 }),
].flat());
const wheels = strokes(WHEEL, { nib: 12 });
// Painted once each, then only moved.
const sheet = (width, height, x, y, parts) => {
  const g = new OffscreenCanvas(width, height).getContext("2d");
  g.translate(x, y);
  for (const s of parts) pull(g, s, 1, .4);
  return g.canvas;
};
const bodies = trucks.map((parts) => sheet(860, 260, 370, 30, parts)), wheel = sheet(90, 90, 45, 45, wheels);

// A pool of light on the men: their cut-out, averaged over a quarter of a second and
// blurred wide. A cut-out that loses a fast hand for a frame does not show.
stage.draw(async (t) => {
  const near = await Promise.all([-4, -2, 0, 2, 4].map((n) => stage.still("subject", t + n / stage.fps)));
  const light = lit.getContext("2d");
  light.globalCompositeOperation = "copy";
  light.filter = "blur(120px)";
  light.globalAlpha = .3;
  for (const men of near) {
    light.drawImage(men, 0, 0);
    light.globalCompositeOperation = "lighter";
  }
  light.filter = "none";
  light.globalAlpha = 1;
  light.globalCompositeOperation = "source-in";
  light.drawImage(stage.image("plate"), 0, 0);
});

// The paint map becomes paint: a lamp up on the left, and the glass a little in front of the room.
const shine = stage.shader(ink, `
    uniform sampler2D paint;
    const vec2 px = 1. / vec2(1920, 1080);
    float tall(vec2 p, float lod) { return textureLod(paint, at + p * px, lod).g; }
    void main() {
      vec4 here = texture(paint, at); float there = here.a, thick = here.g / max(there, .01), wet = here.b / max(there, .01);
      vec2 fine = vec2(tall(vec2(1, 0), 0.) - tall(vec2(-1, 0), 0.), tall(vec2(0, 1), 0.) - tall(vec2(0, -1), 0.));
      vec2 body = vec2(tall(vec2(3, 0), 1.5) - tall(vec2(-3, 0), 1.5), tall(vec2(0, 3), 1.5) - tall(vec2(0, -3), 1.5));
      vec3 n = normalize(vec3(-.62 * fine - .55 * body, 1)), lamp = normalize(vec3(-.55, -.65, .6));
      // Thin paint shows its stain, thick paint its body; along the rim it dries darker.
      float rim = smoothstep(1., .55, textureLod(paint, at, 2.).a);
      vec3 white = mix(vec3(.86, .83, .76), vec3(1., .98, .925), smoothstep(.3, .75, thick)) * mix(vec3(1), vec3(.93, .9, .85), rim);
      vec3 yellow = mix(vec3(.9, .58, .04), vec3(1., .8, .13), smoothstep(.3, .75, thick)) * mix(vec3(1), vec3(.93, .8, .55), rim);
      vec3 seen = mix(white, yellow, here.r / max(there, .01)) * (.45 + .55 * max(dot(n, lamp), 0.) / lamp.z);
      float glint = pow(max(dot(n, normalize(lamp + vec3(0, 0, 1))), 0.), mix(26., 70., wet)) - pow(normalize(lamp + vec3(0, 0, 1)).z, mix(26., 70., wet));
      seen += max(glint, 0.) * mix(.3, 1.7, wet) * vec3(1., .97, .9);
      there *= mix(.86, .985, smoothstep(.3, .7, thick));
      float shadow = .34 * textureLod(paint, at - vec2(3, 5) * px, 2.2).a + .22 * textureLod(paint, at - vec2(5, 9) * px, 3.5).a;
      colour = vec4(clamp(seen, 0., 1.) * there, there + shadow * (1. - there));
    }`);

const canvas = () => new OffscreenCanvas(1920, 1080).getContext("2d");
const pen = canvas(), dried = canvas();
let known;
stage.draw((t) => {
  // What is dry no longer changes: painted once, and again only when a stroke joins it.
  const dry = glass.filter((s) => t >= s.dry), key = dry.map((s) => t < s.until).join();
  if (key !== known) {
    known = key;
    dried.clearRect(0, 0, 1920, 1080);
    for (const s of dry) {
      if (t < s.until) { pull(dried, s, 1); continue; }
      // Wiped off with a finger: a smear of it stays.
      for (let far = 0; far < 34; far += 2) { dried.save(); dried.globalAlpha = .015; dried.translate(far, -far * .3); pull(dried, s, 1); dried.restore(); }
    }
  }
  for (const [from, text] of said) if (t >= from) stage.says(text);
  pane.style.opacity = smooth((t - 2.2) / .1);
  pen.clearRect(0, 0, 1920, 1080);
  pen.drawImage(dried.canvas, 0, 0);
  for (const s of glass) {
    if (t < s.from || t >= s.dry) continue;
    const u = Math.min(1, (t - s.from) / (s.to - s.from));
    pull(pen, s, (u + smooth(u)) / 2, 1 - smooth((t - s.to) / DRYING));
  }
  const x = -480 + (t - 4.1) * 2650;
  if (x >= -480 && x <= 2300) {
    const bump = Math.abs(Math.sin(x / 90)) * 7;
    pen.drawImage(bodies[Math.floor(t * 10) % 3], x - 370, 806 - bump - 30);
    for (const at of [82, 372]) {
      pen.save();
      pen.translate(x + at, 994);
      pen.rotate(x / 30);
      pen.drawImage(wheel, -45, -45);
      pen.restore();
    }
  }
  shine({ paint: pen.canvas });
});
