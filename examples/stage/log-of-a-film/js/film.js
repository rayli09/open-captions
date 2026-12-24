const BLUE = "#58c4dd", YELLOW = "#ffff00", PINK = "#e05bcb", RED = "#fc6255", GREY = "#bbbbbb", WHITE = "#ffffff";
const L = Math.log(16), TAU = Math.PI * 2;
// When each step starts.
const AT = { ask: .3, film: 3.3, zoom: 4.4, cut: 7.7, unroll: 9, tile: 13.2, corner: 16, tilt: 17.4, strip: 19.8, roll: 20.6, open: 23.7, walk: 25.6, four: 28.6, end: 35.6 };
const LINES = [
  { text: "How do you take the logarithm of a film?", from: AT.ask, to: AT.film },
  { text: "This film is about a film: itself, 16 times smaller", from: AT.film + .5, to: AT.cut },
  { text: "Cut it along one line", from: AT.cut + .1, to: AT.unroll },
  { text: "and unroll it. That is the logarithm", from: AT.unroll + .1, to: AT.tile },
  { text: "Every copy, side by side", from: AT.tile + .1, to: AT.corner },
  { text: "Tilt it until this diagonal stands upright", from: AT.corner + .1, to: AT.strip },
  { text: "Now roll it back up", from: AT.strip + .2, to: AT.open + .3 },
  { text: "Follow the frame once around: you are one film deeper", from: AT.walk - .5, to: AT.four, y: 960, plate: true },
];

const canvas = (width, height) => Object.assign(document.createElement("canvas"), { width, height });

// ---- The drawing: a cinema, whose film shows a cinema, whose open door shows this again.
// One unit is half its width; 0, 0 is the middle, and y goes down.
function film(size, zoom) {
  const sheet = canvas(size, size), g = sheet.getContext("2d");
  g.setTransform(size / 2 * zoom, 0, 0, size / 2 * zoom, size / 2, size / 2);
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647, between = (a, b) => a + (b - a) * random();
  const INK = "#25170f";
  g.lineJoin = g.lineCap = "round";
  const shape = (points) => { const p = new Path2D(); points.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); return p; };
  const box = (x, y, X, Y) => shape([[x, y], [X, y], [X, Y], [x, Y]]);
  const ink = (path, w, colour = INK, alpha = 1) => { g.globalAlpha = alpha; g.strokeStyle = colour; g.lineWidth = w; g.stroke(path); g.globalAlpha = 1; };
  const fill = (path, colour, w = 0, alpha = 1) => { g.globalAlpha = alpha; g.fillStyle = colour; g.fill(path); g.globalAlpha = 1; if (w) ink(path, w); };
  // A line by hand: it wavers a little and presses harder in the middle.
  const hand = (x, y, X, Y, w, colour = INK, alpha = 1) => {
    const n = Math.max(2, Math.ceil(Math.hypot(X - x, Y - y) / (w * 24))), p = new Path2D(), nx = (Y - y), ny = (x - X), l = Math.hypot(nx, ny) || 1;
    p.moveTo(x, y);
    for (let i = 1; i <= n; i++) { const o = i < n ? (random() - .5) * w * .9 : 0; p.lineTo(x + (X - x) * i / n + nx / l * o, y + (Y - y) * i / n + ny / l * o); }
    ink(p, w * between(.75, 1.15), colour, alpha);
  };
  const within = (path, draw) => { g.save(); g.clip(path); draw(); g.restore(); };
  const hatch = (path, [x, y, X, Y], angle, gap, w, alpha = .8, colour = INK) => within(path, () => {
    const cx = (x + X) / 2, cy = (y + Y) / 2, r = Math.hypot(X - x, Y - y) / 2, a = Math.cos(angle), b = Math.sin(angle);
    for (let o = -r; o < r; o += gap * between(.8, 1.2)) hand(cx + a * -r - b * o, cy + b * -r + a * o, cx + a * r - b * o, cy + b * r + a * o, w, colour, alpha);
  });
  const glow = (x, y, r, colour, alpha) => { const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, colour); s.addColorStop(1, colour.slice(0, 7) + "00"); g.globalAlpha = alpha; g.fillStyle = s; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.globalAlpha = 1; };
  // Type is set 1000 times larger and shrunk: canvases round small sizes.
  const type = (text, x, y, size, font, colour, { wide = 0, turn = 0, edge = 0 } = {}) => {
    g.save(); g.translate(x, y); g.rotate(turn); g.scale(size / 100, size / 100);
    g.font = font.replace("$", "100px"); g.letterSpacing = "0px"; g.textAlign = "center"; g.textBaseline = "alphabetic";
    if (wide) g.scale(wide / size * 100 / g.measureText(text).width, 1);
    if (edge) { g.strokeStyle = INK; g.lineWidth = edge; g.strokeText(text, 0, 0); }
    g.fillStyle = colour; g.fillText(text, 0, 0); g.restore();
  };

  // The hall, in perspective: the wall with the screen is at depth 1, and we stand at 0.
  const X = .64, TOP = -.56, FLOOR = .46;
  fill(box(-1.1, -1.1, 1.1, 1.1), "#d8b98a");
  // Ceiling: coffers, each with a shadow side.
  const at = (x, y, d) => [x / d, y / d];
  for (let i = 0; i < 6; i++) for (let j = -4; j < 4; j++) {
    const d = .5 + i * .085, e = d + .085, x = j * .16, m = .014, quad = (o) => shape([at(x + o, TOP, d + o * .5), at(x + .16 - o, TOP, d + o * .5), at(x + .16 - o, TOP, e - o * .5), at(x + o, TOP, e - o * .5)]);
    fill(quad(0), "#cfae7c", .0022); fill(quad(m), "#a87f4e", .0018); fill(quad(m * 2.3), "#8a6238", .0014);
    hatch(quad(m * 2.3), [x / d - .1, TOP / d - .02, (x + .16) / d + .1, TOP / e + .02], .5, .009 / d, .0012, .7);
    fill(new Path2D(`M${(x + .08) / (d + .042) - .008} ${TOP / (d + .042)}a.008 .006 0 1 0 .016 0a.008 .006 0 1 0 -.016 0`), "#f2d684", .0012);
  }
  // Side walls: panels between flat columns, with lamps.
  for (const side of [-1, 1]) {
    const wall = shape([at(side * X, TOP, 1), at(side * X, TOP, .5), at(side * X, FLOOR, .5), at(side * X, FLOOR, 1)]);
    fill(wall, "#b98a5a", .003);
    hatch(wall, [side < 0 ? -1.1 : .6, -1.1, side < 0 ? -.6 : 1.1, .9], 1.5708, .009, .0011, .35);
    for (let i = 0; i < 5; i++) {
      const d = .56 + i * .1, e = d + .068, quad = (y, Y, m = 0) => shape([at(side * X, y, d + m), at(side * X, y, e - m), at(side * X, Y, e - m), at(side * X, Y, d + m)]);
      fill(quad(-.46, .12), "#e6cf9f", .0024); fill(quad(-.43, .09, .008), "#7b2f28", .0016);
      hatch(quad(-.43, .09, .008), [side < 0 ? -1.2 : .6, -.9, side < 0 ? -.6 : 1.2, .3], side * .9, .008, .0012, .6);
      for (let k = 0; k < 7; k++) ink(shape([at(side * X, -.4 + k * .068, d + .034), at(side * X, -.37 + k * .068, d + .044), at(side * X, -.34 + k * .068, d + .034), at(side * X, -.37 + k * .068, d + .024)]), .0016, "#e0b45c");
      fill(quad(.17, .38), "#9a6d41", .0022); hatch(quad(.17, .38), [side < 0 ? -1.2 : .6, .1, side < 0 ? -.6 : 1.2, .8], side * -.5, .009, .001, .5);
      const [lx, ly] = at(side * X, -.12, d - .016); glow(lx, ly - .03, .13, "#ffe9a8", .6);
      fill(shape([[lx - .016, ly], [lx + .016, ly], [lx + .026, ly - .05], [lx - .026, ly - .05]]), "#fff0bd", .0022); fill(shape([[lx - .006, ly], [lx + .006, ly], [lx, ly + .05]]), "#c0903f", .0018);
    }
    for (const y of [TOP, -.5, .145, FLOOR - .03, FLOOR]) hand(...at(side * X, y, 1), ...at(side * X, y, .5), .0034);
  }
  // The wall with the screen: curtains, a valance, the stage and its footlights.
  fill(box(-X, TOP, X, FLOOR), "#6d2520", .004);
  for (const side of [-1, 1]) for (let i = 0; i < 9; i++) {
    const x = side * (.505 + i * .0158), w = .0158 * side, fold = new Path2D(`M${x} ${TOP}C${x + w * .6} -.2 ${x - w * .3} .1 ${x} .42L${x + w} .42C${x + w * .7} .1 ${x + w * 1.6} -.2 ${x + w} ${TOP}Z`);
    fill(fold, i % 2 ? "#a63f33" : "#8b3129", .0018);
    for (let k = 0; k < 5; k++) hand(x + w * (.55 + k * .1), TOP, x + w * (.5 + k * .11), .42, .0011, INK, .75);
    hand(x + w * .22, TOP, x + w * .2, .42, .0016, "#d98468", .7);
  }
  for (let i = 0; i < 13; i++) {
    const x = -X + i * X * 2 / 13, w = X * 2 / 13, scallop = new Path2D(`M${x} ${TOP}L${x + w} ${TOP}L${x + w} -.475Q${x + w / 2} -.415 ${x} -.475Z`);
    fill(scallop, "#a63f33", .0024);
    for (let k = 1; k < 12; k++) { const u = k / 12; hand(x + w * u, TOP, x + w * u, -.475 + .03 * 4 * u * (1 - u) - .004, .0011, INK, .3 + .6 * Math.abs(u - .5) * 1.4); }
    ink(new Path2D(`M${x} -.483Q${x + w / 2} -.423 ${x + w} -.483`), .0045, "#e0b45c");
    for (let k = 0; k <= 16; k++) { const u = k / 16, y = -.475 + .03 * 4 * u * (1 - u); hand(x + w * u, y, x + w * u, y + .014, .002, "#c79a4a"); }
  }
  fill(box(-X, .385, X, FLOOR), "#7a5330", .003);
  for (let x = -X; x < X; x += .04) hand(x, .4, x, FLOOR, .0016);
  hatch(box(-X, .4, X, FLOOR), [-X, .4, X, FLOOR], 0, .006, .001, .5);
  fill(box(-X, .38, X, .4), "#c79a4a", .0024);
  for (let i = -11; i <= 11; i++) { const x = i * .054; glow(x, .372, .045, "#fff0b0", .6); fill(new Path2D(`M${x - .013} .384A.013 .013 0 0 1 ${x + .013} .384Z`), "#fff3c4", .0018); }
  // The floor, its carpet, and rows of seats from the stage to us.
  const floor = shape([at(-X, FLOOR, 1), at(X, FLOOR, 1), at(X, FLOOR, .4), at(-X, FLOOR, .4)]);
  fill(floor, "#4d3322", .003); hatch(floor, [-1.1, .46, 1.1, 1.1], 0, .008, .0012, .6);
  const carpet = (y, Y, lines) => {
    const p = shape([[-.3 * y, y], [.3 * y, y], [.3 * Y, Y], [-.3 * Y, Y]]); fill(p, "#a8322b", .02 * y);
    for (const u of [-.86, -.76, .76, .86]) hand(.3 * u * y, y, .3 * u * Y, Y, .012 * y, "#e0b45c");
    within(p, () => { for (let k = 0; k < lines; k++) { const v = y * (Y / y) ** (k / lines); hand(-.22 * v, v, .22 * v, v, .006 * v, INK, .5); if (k % 3 == 1) fill(shape([[0, v], [.05 * v, v * 1.05], [0, v * 1.1], [-.05 * v, v * 1.05]]), "#e0b45c", .004 * v); } });
  };
  carpet(FLOOR, 1.1, 34);
  for (const d of [.93, .85, .77, .69, .61, .53]) for (let i = 4; i >= 0; i--) for (const side of [-1, 1]) {
    const u = 1 / d, w = .098 * u, x = side * (.168 + i * .108 + .05) * u - w / 2, y = (FLOOR + .01) * u, h = .15 * u;
    if (Math.abs(x) > 1.2) continue;
    const back = new Path2D(`M${x} ${y}V${y - h * .7}Q${x} ${y - h} ${x + w * .3} ${y - h}H${x + w * .7}Q${x + w} ${y - h} ${x + w} ${y - h * .7}V${y}Z`);
    fill(back, "#7d2a24", .0032 * u); hatch(back, [x, y - h, x + w, y], 1.2, .0062 * u, .0011 * u, .7);
    within(back, () => { fill(new Path2D(`M${x + w * .1} ${y}V${y - h * .66}Q${x + w * .1} ${y - h * .9} ${x + w * .34} ${y - h * .9}H${x + w * .6}V${y}Z`), "#b84a3c", 0, .5); for (let k = 1; k < 5; k++) hand(x + w * k / 5, y, x + w * (.5 + (k / 5 - .5) * .9), y - h * .9, .0018 * u); });
    ink(new Path2D(`M${x + w * .02} ${y - h * .68}Q${x} ${y - h} ${x + w * .3} ${y - h * 1.005}H${x + w * .7}Q${x + w} ${y - h} ${x + w * .98} ${y - h * .68}`), .006 * u, "#d9a94e");
    ink(new Path2D(`M${x + w * .3} ${y - h * 1.03}H${x + w * .7}`), .0022 * u);
    fill(box(x - w * .06, y - h * .52, x + w * .04, y), "#5b3a22", .0024 * u);
    fill(box(x + w * .42, y - h * .84, x + w * .58, y - h * .74), "#ecd08a", .0015 * u);
    type(String.fromCharCode(65 + i), x + w * .5, y - h * .755, h * .1, "$ Copperplate", INK);
  }
  // The frame, and the sentence that runs around it.
  const [fx, ft, fb, fw] = [.44, -.36, .3, .066];
  fill(box(-fx - fw - .012, ft - fw - .012, fx + fw + .012, fb + fw + .012), "#8a5f28", .004);
  fill(box(-fx - fw, ft - fw, fx + fw, fb + fw), "#e2b95f", .003);
  hatch(box(-fx - fw, ft - fw, fx + fw, fb + fw), [-.52, -.44, .52, .38], .7854, .0052, .0007, .28);
  for (const m of [.006, .06]) ink(box(-fx - m, ft - m, fx + m, fb + m), .0024);
  const cy = (ft + fb) / 2, sx = fx + fw / 2, sy = (fb - ft) / 2 + fw / 2, deco = "bold $ Copperplate";
  type("A FILM ABOUT A FILM ABOUT", 0, cy - sy + .0165, .05, deco, INK, { wide: .85 });
  type("A FILM ABOUT A FILM", sx - .0165, cy, .05, deco, INK, { wide: .63, turn: Math.PI / 2 });
  type("ABOUT A FILM ABOUT A FILM", 0, cy + sy - .0165, .05, deco, INK, { wide: .85, turn: Math.PI });
  type("ABOUT A FILM ABOUT", -sx + .0165, cy, .05, deco, INK, { wide: .63, turn: -Math.PI / 2 });
  for (const x of [-sx, sx]) for (const y of [cy - sy, cy + sy]) {
    fill(box(x - .03, y - .03, x + .03, y + .03), "#8b3129", .0026);
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; fill(shape([[x, y], [x + .012 * Math.cos(a - .35), y + .012 * Math.sin(a - .35)], [x + .025 * Math.cos(a), y + .025 * Math.sin(a)], [x + .012 * Math.cos(a + .35), y + .012 * Math.sin(a + .35)]]), "#f0cd76", .0013); }
  }

  // ---- What is on the screen: a street at night, with a cinema at its end.
  const screen = box(-fx, ft, fx, fb);
  within(screen, () => {
    const night = g.createLinearGradient(0, ft, 0, .06); night.addColorStop(0, "#173a4b"); night.addColorStop(.7, "#3f7c85"); night.addColorStop(1, "#d9b777"); g.fillStyle = night; g.fillRect(-.5, -.5, 1, 1);
    for (let y = ft; y < .05; y += .0042) for (let x = -.45; x < .45;) { const w = between(.02, .12); if (random() < .8 - (y - ft) * 1.2) hand(x, y, x + w, y, .0011, "#0e2430", .7); x += w + between(.002, .02); }
    for (let i = 0; i < 90; i++) { const x = between(-.44, .44), y = between(-.36, -.12), r = between(.0008, .0024); fill(shape([[x - r, y], [x, y - r * 1.8], [x + r, y], [x, y + r * 1.8]]), "#fff3cf"); }
    // Searchlights and a moon.
    for (const [x, a, b] of [[-.17, -.33, -.24], [.17, .2, .3]]) { fill(shape([[x, -.2], [x + a * .9, -.5], [x + b * .7, -.5]]), "#ffeebb", 0, .3); for (let k = 0; k < 6; k++) hand(x, -.2, x + (a * .9 + (b * .7 - a * .9) * k / 5), -.5, .0008, "#fff3cf", .6); }
    glow(-.2, -.3, .12, "#fff0c0", .6);
    const moon = new Path2D("M-.235 -.3a.035 .035 0 1 0 .07 0a.035 .035 0 1 0 -.07 0"); fill(moon, "#fbeec2", .0018); hatch(moon, [-.21, -.34, -.16, -.26], .9, .0036, .0008, .5);
    for (const [x, y, r] of [[-.21, -.31, .006], [-.192, -.29, .009], [-.215, -.285, .004]]) ink(new Path2D(`M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`), .001);
    for (const [x, y, w] of [[-.28, -.225, .15], [.26, -.27, .17], [.36, -.2, .12], [-.12, -.31, .1]]) for (let k = 0; k < 8; k++) hand(x - w * between(.2, .5), y + k * .0035, x + w * between(.2, .5), y + k * .0035, .0016, k < 4 ? "#dfe6d2" : "#8fb0ae", .75);
    // Houses on both sides, drawn toward the same far point.
    for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
      const d = [1, .87, .76, .665, .58, .5][i], e = [.87, .76, .665, .58, .5, .42][i], up = [-.19, -.155, -.205, -.17, -.2, -.16][(i + (side > 0) * 2) % 6], sx = side * .2;
      const face = shape([[sx / d, up / d], [sx / e, up / e], [sx / e, .0625 / e], [sx / d, .0625 / d]]);
      fill(face, ["#9b6a45", "#b98e5e", "#7f4a38", "#a7805a", "#8b5a40", "#6e4334"][(i + (side > 0) * 3) % 6], .0022);
      hatch(face, [side < 0 ? -.5 : .2, -.4, side < 0 ? -.2 : .5, .15], side * -.35, .0045, .0008, .6);
      for (let r = 0; r < 5; r++) for (let c = 0; c < 2; c++) {
        const a = d + (e - d) * (.14 + c * .42), b = d + (e - d) * (.4 + c * .42), y = up + .022 + r * .034, Y = y + .02; if (Y > .012) continue;
        const lit = random() < .5, pane = shape([[sx / a, y / a], [sx / b, y / b], [sx / b, Y / b], [sx / a, Y / a]]);
        fill(pane, lit ? "#ffdf8a" : "#24414c", .0014); hand(sx / ((a + b) / 2), y / ((a + b) / 2), sx / ((a + b) / 2), Y / ((a + b) / 2), .0009); hand(sx / a, (y + Y) / 2 / a, sx / b, (y + Y) / 2 / b, .0009);
      }
      fill(shape([[sx / d, up / d], [sx / e, up / e], [sx * .97 / e, (up - .008) / e], [sx * .97 / d, (up - .008) / d]]), "#e6cf9f", .0014);
      const shop = shape([[sx / (d - .015), .02 / (d - .015)], [sx / (e + .015), .02 / (e + .015)], [sx / (e + .015), .056 / (e + .015)], [sx / (d - .015), .056 / (d - .015)]]); fill(shop, i % 2 ? "#ffd98a" : "#2c5560", .0016);
      fill(shape([[sx / d, .012 / d], [sx / e, .012 / e], [sx * .9 / e, .026 / e], [sx * .9 / d, .026 / d]]), i % 2 ? "#a63f33" : "#d9a94e", .0016);
    }
    // The street: wet stones that hold the lights.
    const street = shape([[-.2, .0625], [.2, .0625], [.96, .3], [.96, .34], [-.96, .34], [-.96, .3]]);
    fill(street, "#3c4a50", .002);
    within(street, () => {
      for (let y = .066, n = 0; y < .32; y *= 1.055, n++) { hand(-.5, y, .5, y, .0011, INK, .7); for (let x = -9; x <= 9; x++) { const X0 = (x + n % 2 / 2) * .5 * y; hand(X0, y, X0 * 1.055, y * 1.055, .001, INK, .6); } }
      for (let i = 0; i < 260; i++) { const x = between(-1, 1) ** 3 * .42, y = between(.066, .3), w = between(.004, .022) * (y / .1); hand(x - w, y, x + w, y, .0013, random() < .55 ? "#ffd98a" : random() < .5 ? "#e5735a" : "#9fd0cc", .75); }
    });
    for (const side of [-1, 1]) fill(shape([[side * .2, .0625], [side * .46, .1438], [side * .46, .16], [side * .185, .0655]]), "#b7a07a", .0018);
    carpet(1 / 16, .32, 26);
    // The cinema.
    const front = shape([[-.2, .0625], [-.2, -.19], [-.15, -.19], [-.15, -.215], [-.1, -.215], [-.1, -.24], [-.05, -.24], [-.05, -.3], [.05, -.3], [.05, -.24], [.1, -.24], [.1, -.215], [.15, -.215], [.15, -.19], [.2, -.19], [.2, .0625]]);
    fill(front, "#e3c793", .003);
    hatch(front, [-.2, -.3, .2, .06], 0, .0046, .0006, .4);
    for (let x = -.19; x < .195; x += .0095) if (Math.abs(x) > .045) hand(x, Math.abs(x) > .15 ? -.186 : Math.abs(x) > .1 ? -.211 : -.236, x, -.132, .0013, INK, .8);
    for (let x = -.19; x < .195; x += .019) if (Math.abs(x) > .045) { const y = Math.abs(x) > .15 ? -.183 : Math.abs(x) > .1 ? -.208 : -.233; fill(box(x, y, x + .0095, -.134), "#b98e5e", .0009, .8); }
    fill(box(-.036, -.292, .036, -.135), "#8b3129", .002); glow(0, -.21, .1, "#ffcf70", .5);
    [..."CINEMA"].forEach((letter, i) => type(letter, 0, -.27 + i * .0232, .026, "bold $ Futura", "#ffe9a8", { edge: 9 }));
    for (const side of [-1, 1]) for (let i = 0; i < 20; i++) fill(new Path2D(`M${side * .031 - .0022} ${-.287 + i * .0078}a.0022 .0022 0 1 0 .0044 0a.0022 .0022 0 1 0 -.0044 0`), i % 2 ? "#fff6d0" : "#ffcf70", .0006);
    // Ground floor: posters, a box office, and the open door.
    fill(box(-.2, -.075, .2, .0625), "#7b4a30", .002); hatch(box(-.2, -.075, .2, .0625), [-.2, -.08, .2, .07], 1.5708, .0042, .0007, .6);
    for (const [x, colour, name] of [[-.172, "#e6cf9f", "FILM"], [-.116, "#5a9aa0", "ABOUT"], [.116, "#d9774f", "A"], [.172, "#e6cf9f", "FILM"]]) {
      fill(box(x - .023, -.052, x + .023, .03), "#d9a94e", .0016); fill(box(x - .019, -.047, x + .019, .025), colour, .001);
      fill(new Path2D(`M${x - .013} -.02a.013 .013 0 1 0 .026 0a.013 .013 0 1 0 -.026 0`), "#8b3129", .0009); for (let k = 0; k < 9; k++) hand(x, -.02, x + .018 * Math.cos(k * .7), -.02 + .018 * Math.sin(k * .7), .0006);
      type(name, x, .02, .013, "bold $ Futura", INK, { wide: name === "A" ? 0 : .031 });
    }
    fill(box(-.079, -.074, .079, .0625), "#c79a4a", .002); fill(box(-.0705, -.0675, .0705, .0625), "#25170f", .0014);
    for (const side of [-1, 1]) for (let k = 0; k < 6; k++) { const y = -.066 + k * .0215; fill(new Path2D(`M${side * .0748 - .0024} ${y}a.0024 .0024 0 1 0 .0048 0a.0024 .0024 0 1 0 -.0048 0`), "#fff6d0", .0006); }
    // The marquee.
    glow(0, -.1, .24, "#ffdf90", .55);
    fill(shape([[-.185, -.138], [.185, -.138], [.17, -.146], [-.17, -.146]]), "#8b3129", .0016);
    fill(box(-.185, -.138, .185, -.074), "#8b3129", .0026); fill(box(-.174, -.127, .174, -.085), "#fff6da", .0016);
    for (let i = 0; i <= 36; i++) for (const y of [-.1325, -.0795]) fill(new Path2D(`M${-.18 + i * .01 - .0025} ${y}a.0025 .0025 0 1 0 .005 0a.0025 .0025 0 1 0 -.005 0`), i % 2 ? "#fff6d0" : "#ffcf70", .0006);
    hand(-.174, -.106, .174, -.106, .0006, INK, .35);
    type("A FILM ABOUT A FILM", 0, -.0945, .034, "bold $ Futura", INK, { wide: .325 });
    // Street lamps.
    for (const side of [-1, 1]) for (const d of [.8, .56]) { const x = side * .185 / d, y = .066 / d, h = .15 / d; hand(x, y, x, y - h, .0034 / d); hand(x, y - h, x - side * .018 / d, y - h - .006 / d, .0024 / d); glow(x - side * .018 / d, y - h, .06 / d, "#ffe9a8", .9); fill(new Path2D(`M${x - side * .018 / d - .007 / d} ${y - h}a${.007 / d} ${.008 / d} 0 1 0 ${.014 / d} 0a${.007 / d} ${.008 / d} 0 1 0 ${-.014 / d} 0`), "#fff6da", .0014 / d); fill(box(x - .005 / d, y - .02 / d, x + .005 / d, y), INK); }
    // The film has captions, of course.
    type("What’s it about?", 0, .222, .042, "bold $ Charter", "#fff9e6", { edge: 15 });
    type("It’s about a film.", 0, .272, .042, "bold $ Charter", "#ffe45c", { edge: 15 });
  });
  ink(screen, .005);
  // Where the door is, the hall ends in its frame.
  ink(box(-1, -1, 1, 1), .012);
  return sheet;
}

// ---- One shader for every picture. `z` is a place on the plane of tiles; its picture lies
// at e^z. Up to four frames: x, y of the middle, and half the width and height, in pixels.
const look = stage.shader(document.getElementById("plane"), `
    uniform sampler2D whole, middle; uniform vec4 rect[4]; uniform vec4 view[4]; uniform vec4 how[4]; uniform vec4 lines[4];
    uniform vec2 c; uniform float zoom, square, reach, right, strip, cut; const float L = 2.772588722, PI = 3.141592654;
    vec2 mul(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
    vec2 ln(vec2 a) { return vec2(.5 * log(dot(a, a)), atan(a.y, a.x)); }
    // The drawing at e^z. One pixel covers "fine" of the plane there.
    vec3 film(vec2 z, float fine) {
      z.x = mod(z.x, L) - L;
      vec2 p = exp(z.x) * vec2(cos(z.y), -sin(z.y)); float m = max(abs(p.x), abs(p.y)), k = 1.;
      if (m < 1. / 16.) k = 16.;
      p *= k; m *= k; float texels = exp(z.x) * k * fine * 1024.;
      return m < .249 ? textureLod(middle, p * 2. + .5, log2(max(texels * 4., 1.)) - .35).rgb : textureLod(whole, p * .5 + .5, log2(max(texels, 1.)) - .35).rgb;
    }
    float line(float at, float step_, float fine, float wide) { float d = abs(at - step_ * round(at / step_)) / fine; return smoothstep(wide + .6, wide - .6, d); }
    // view: the plane in the middle of the frame, pixels in one unit, and how much is rolled (1 a picture, 0 tiles).
    // how: the tilt, 0 or 1; opacity; how dark the drawing is; and the grid of the empty plane.
    // lines: circles and rays, the tiles' edges, thin axes, and 1 for a small frame that is always full.
    vec3 frame(int n, vec2 px) {
      vec4 r = rect[n], v = view[n], h = how[n], l = lines[n]; vec2 q = px - r.xy;
      if (h.y <= 0. || abs(q.x) > r.z || abs(q.y) > r.w) return vec3(0);
      q.y = -q.y; float s = v.w, fine = 1. / v.z; vec2 g = q * fine + v.xy, w = g - vec2(s, 0), z = w; float rate = fine;
      if (s > .0005) { vec2 u = vec2(1, 0) + s * w; z = ln(u) / s; rate = fine / length(u); }
      vec2 tilt = h.x > .5 ? c : vec2(1, 0), back = vec2(tilt.x, -tilt.y) / dot(tilt, tilt);
      vec2 tile = mul(z, back) + vec2(zoom, 0); float fineTile = rate * length(back);
      // Which copy this is, counted from the one that was cut out.
      float turn = round(z.y / (2. * PI)), aside = max(0., floor(z.x / L) + 1.), far = max(abs(turn), aside);
      float in_ = l.w > .5 ? 1. : max(smoothstep(.8, -.8, (z.x - right) / rate) * float(turn == 0.), smoothstep(0., 1., reach - far));
      in_ *= l.w > .5 ? 1. : mix(1., float(turn == 0.) * smoothstep(.8, -.8, (z.x - right) / rate), strip);
      if (n == 0 && square > 0.) { vec2 a = abs(q * fine); in_ = smoothstep(.8, -.8, (mix(length(a), max(a.x, a.y), square) - 1.) * v.z); }
      // The empty plane: grid, half steps, axes.
      vec3 under = vec3(.137, .42, .557) * (.85 * max(line(g.x, 1., fine, .9), line(g.y, 1., fine, .9)) + .22 * max(line(g.x, .5, fine, .5), line(g.y, .5, fine, .5)));
      vec2 axes = abs(g) * v.z; under = mix(under, vec3(.8), max(smoothstep(1.9, .9, axes.x), smoothstep(1.9, .9, axes.y))) * h.w;
      vec3 p = film(tile, fineTile) * h.z;
      float rings = line(z.x, L / 4., rate, 1.3), rays = line(z.y, PI / 6., rate, 1.1);
      vec3 warm = mix(vec3(1., .39, .33), vec3(1., 1., 0.), fract(-z.x / L));
      p = mix(p, vec3(.345, .77, .867), rays * l.x * .9); p = mix(p, warm, rings * l.x);
      float edges = max(line(tile.x - zoom, L, fineTile, 1.8), line(tile.y - PI, 2. * PI, fineTile, 1.8)); p = mix(p, vec3(1., 1., .1), edges * l.y);
      p = mix(p, vec3(.02), .75 * l.z * max(smoothstep(1.6, .6, axes.x), smoothstep(1.6, .6, axes.y)));
      vec3 all = mix(under, p, in_);
      // Where it was cut.
      if (cut > 0. && n == 0) { float d = abs(abs(z.y) - PI) / rate, along = step(right - 14. * cut, z.x) * step(z.x, right); all = mix(all, vec3(.988, .384, .333), smoothstep(3.4, 2.2, d) * along * min(1., cut * 8.)); }
      return all * h.y;
    }
    void main() {
      vec2 px = at * vec2(1920, 1080); vec3 sum = vec3(0);
      for (int k = 0; k < 9; k++) { vec2 o = (vec2(k % 3, k / 3) - 1.) / 3.; o = vec2(o.x * .96 - o.y * .28, o.x * .28 + o.y * .96); for (int n = 0; n < 4; n++) sum += pow(frame(n, px + o), vec3(2.2)); }
      colour = vec4(pow(sum / 9., vec3(1. / 2.2)), 1);
    }`);

// ---- The chalk: text, arrows and marks over the pictures.
const g = document.getElementById("chalk").getContext("2d");
const clamp = (x) => Math.min(1, Math.max(0, x)), mix = (a, b, x) => a + (b - a) * x;
const smooth = (x) => (x = clamp(x), x * x * x * (10 - 15 * x + 6 * x * x));
const during = (t, from, length = 1) => smooth((t - from) / length);
// Runs of text: a string is upright, [text, colour] is a variable. "^" before a text lifts it.
const runs = (parts) => (Array.isArray(parts) ? parts : [parts]).map((part) => {
  let [text, colour, maths] = typeof part === "string" ? [part, WHITE, false] : [part[0], part[1], part[2] !== "upright"];
  const up = text.startsWith("^"); return { text: up ? text.slice(1) : text, colour, face: maths ? "Maths" : "Main", up };
});
const set = (run, size) => (g.font = `${size * (run.up ? .7 : 1)}px ${run.face}`, g.letterSpacing = "0px", g.measureText(run.text).width);
// Writes text as a pen would: every letter's outline is drawn, then filled, one letter after another.
function write(parts, x, y, size, t, from, to = Infinity, { align = "center", quick = 1.3, plate = 0 } = {}) {
  if (t < from || t > to + .35) return;
  const all = runs(parts), wide = all.reduce((sum, run) => sum + set(run, size), 0), count = all.reduce((sum, run) => sum + [...run.text].length, 0), gone = 1 - clamp((t - to) / .35);
  let left = x - (align === "center" ? wide / 2 : align === "right" ? wide : 0), n = 0;
  g.save(); g.textAlign = "left"; g.textBaseline = "alphabetic"; g.lineJoin = "round";
  if (plate) { g.globalAlpha = .84 * gone * clamp((t - from) / .3); g.fillStyle = "#000"; g.fillRect(left - 34, y - size * 1.02, wide + 68, size * 1.5); }
  const say = () => { for (const run of all) {
    set(run, size); const lift = run.up ? size * .4 : 0; let at = "";
    for (const letter of run.text) {
      const p = clamp(((t - from) / quick - .72 * n++ / count) / .28), px = left + g.measureText(at).width; at += letter;
      if (p <= 0 || letter === " ") continue;
      const pen = clamp(p / .6), full = smooth((p - .4) / .6);
      if (full < 1) { g.globalAlpha = gone * (1 - full * .7); g.strokeStyle = run.colour; g.lineWidth = Math.max(1.4, size * .026); g.setLineDash([pen * size * 2.6, size * 9]); g.strokeText(letter, px, y - lift); g.setLineDash([]); }
      g.globalAlpha = gone * full; g.fillStyle = run.colour; g.fillText(letter, px, y - lift);
    }
    left += g.measureText(run.text).width;
  } };
  stage.says(all.map((run) => run.text).join(""), say); g.restore();
}
// A line drawn up to p, with a tip.
function arrow(points, p, colour = GREY, wide = 6, tip = 30, alpha = 1) {
  if (p <= 0 || alpha <= 0) return;
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1])), total = lengths.reduce((a, b) => a + b, 0);
  let rest = total * p, i = 0; const path = [points[0]];
  while (i < lengths.length - 1 && rest > lengths[i]) { rest -= lengths[i]; path.push(points[++i]); }
  const [x, y] = points[i], [X, Y] = points[i + 1], u = Math.min(1, rest / lengths[i]), end = [x + (X - x) * u, y + (Y - y) * u], a = Math.atan2(Y - y, X - x), s = tip * Math.min(1, p * 3);
  g.save(); g.globalAlpha = alpha; g.strokeStyle = g.fillStyle = colour; g.lineWidth = wide; g.lineCap = "butt"; g.lineJoin = "round"; g.beginPath(); path.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.lineTo(end[0] - Math.cos(a) * s * .8, end[1] - Math.sin(a) * s * .8); g.stroke();
  g.beginPath(); g.moveTo(...end); for (const k of [-1, 1]) g.lineTo(end[0] - Math.cos(a) * s - k * Math.sin(a) * s * .46, end[1] - Math.sin(a) * s + k * Math.cos(a) * s * .46); g.closePath(); if (tip) g.fill(); g.restore();
}
const bend = (x, y, X, Y, out, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, k = 4 * u * (1 - u) * out; return [mix(x, X, u) - (Y - y) * k, mix(y, Y, u) + (X - x) * k]; });
function dot(x, y, r, colour) { g.save(); const glow = g.createRadialGradient(x, y, 0, x, y, r * 4); glow.addColorStop(0, colour + "88"); glow.addColorStop(1, colour + "00"); g.fillStyle = glow; g.fillRect(x - r * 4, y - r * 4, r * 8, r * 8); g.fillStyle = colour; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.restore(); }
// A brace along a line, as TeX draws it.
function brace(x, y, X, Y, p, colour = WHITE) {
  if (p <= 0) return;
  const l = Math.hypot(X - x, Y - y); g.save(); g.globalAlpha = p; g.translate((x + X) / 2, (y + Y) / 2); g.rotate(Math.atan2(Y - y, X - x)); g.scale(p, 1); g.fillStyle = colour; const h = l / 2, b = 20;
  g.beginPath(); g.moveTo(-h, 0); g.bezierCurveTo(-h + 3, b * .75, -h + 20, b * .62, -h + 34, b * .62); g.lineTo(-24, b * .62); g.bezierCurveTo(-8, b * .62, -2, b * .9, 0, b * 1.7); g.bezierCurveTo(2, b * .9, 8, b * .62, 24, b * .62); g.lineTo(h - 34, b * .62); g.bezierCurveTo(h - 20, b * .62, h - 3, b * .75, h, 0);
  g.bezierCurveTo(h - 4, b * .5, h - 20, b * .36, h - 34, b * .36); g.lineTo(24, b * .36); g.bezierCurveTo(8, b * .36, 2, b * .5, 0, b * 1.1); g.bezierCurveTo(-2, b * .5, -8, b * .36, -24, b * .36); g.lineTo(-h + 34, b * .36); g.bezierCurveTo(-h + 20, b * .36, -h + 4, b * .5, -h, 0); g.fill(); g.restore();
}

const MID = [960, 604], HALF = 378;
// Half the height of the disc while it unrolls: a fan, then a strip as high as one full turn.
const tall = (s) => s >= .5 ? 1 / s : s < 1e-4 ? Math.PI : Math.sin(Math.PI * s) / s;
const place = ([x, y, half, high], [ex, ey, scale]) => (gx, gy) => [x + (gx - ex) * scale, y - (gy - ey) * scale];

document.fonts.load("40px Main").then(() => document.fonts.load("40px Maths")).then(() => {
  const whole = film(4096, 1), middle = film(4096, 4);
  let sent = false;
  stage.draw((t) => {
    g.clearRect(0, 0, 1920, 1080);
    // 1 is the picture, 0 the tiles; down and up again.
    const s = 1 - during(t, AT.unroll, 3.7) + during(t, AT.roll, 3), rolled = Math.abs(s) < 1e-3 ? 0 : s;
    const tilt = during(t, AT.tilt, 1.9), angle = -Math.atan2(L, TAU) * tilt, size = Math.cos(Math.atan2(L, TAU)) ** tilt, c = [size * Math.cos(angle), size * Math.sin(angle)];
    const pull = during(t, AT.tile, 2.2) - during(t, AT.strip, .9), open = during(t, AT.open, 2.1), four = during(t, AT.four, 1.7), born = during(t, AT.film, 1);
    // The zoom: once by 16, on to where the frame starts at the top left, a slow drift, and from the board on without end.
    const board = Math.max(0, t - AT.four), zoom = -L * during(t, AT.zoom, 2.9) - 1.93 * during(t, AT.open, 2) - .06 * Math.max(0, t - AT.walk) - L / 4.6 * (board < 1 ? board * board / 2 : board - .5);
    let scale = (HALF - 6) / tall(rolled) * mix(1, .62, pull), ex = mix(-L / 2, 0, rolled);
    if (rolled > 0 && rolled < 1) ex = mix(-L / 2 - .5 * Math.sin(Math.PI * rolled), 0, rolled);
    // From ln( film ) to the frame in the middle, to all of the screen, to its place among four.
    let rect = [MID[0], MID[1], mix(HALF, 900, during(t, AT.unroll - .4, 1)), HALF + 4];
    if (t < AT.film + 1) { rect = [mix(960, MID[0], born), mix(640, MID[1], born), mix(150, HALF, born), mix(150, HALF, born)]; scale = mix(150, HALF, born); }
    else if (t < AT.unroll) scale = HALF;
    rect = [MID[0], mix(rect[1], 540, open), mix(rect[2], 960, open), mix(rect[3], 540, open)].map((v, i) => i ? v : rect[0]); scale *= mix(1, 2.1, open);
    const P = 196, RIGHT = 1560, LEFT = 850, UP = 250, DOWN = 790;
    rect = [RIGHT, DOWN, P, P].map((v, i) => mix(rect[i], v, four)); scale = mix(scale, P, four);
    const eye = [ex, 0, scale], to = place(rect, eye);
    const grid = during(t, AT.cut + .5, .7) * (1 - during(t, AT.tile + .3, .8)), asked = during(t, AT.ask + 1.5, .7);
    const small = [during(t, AT.four + 1.5, .8), during(t, AT.four + 2.1, .8), during(t, AT.four + 2.7, .8)];
    look({
      ...(sent ? {} : { whole, middle }), c, zoom,
      square: t < AT.unroll ? 1 - during(t, AT.cut + .2, .8) + 1e-3 : 0, strip: during(t, AT.strip, .9) * (1 - Number(t > AT.open)),
      reach: t < AT.open ? 6 * during(t, AT.tile, 2.6) * Number(t < AT.roll) : 0, right: 3.2 * open, cut: t < AT.cut ? 0 : during(t, AT.cut + .3, .9) * (1 - during(t, AT.tile, .6)),
      rect: [rect, [RIGHT, UP, P, P], [LEFT, UP, P, P], [LEFT, DOWN, P, P]],
      view: [[ex, 0, scale, rolled], [0, 0, P, 1], [-L / 2, 0, 34, 0], [-L / 2, 0, 34, 0]],
      how: [[1, t < AT.ask + 1.5 ? 0 : asked, 1 - .42 * grid, during(t, AT.unroll - .3, .9) * (1 - open)], [0, small[0], 1, 0], [0, small[1], 1, 0], [1, small[2], 1, 0]],
      lines: [[grid, during(t, AT.tile + .5, .8) * (1 - during(t, AT.strip, .7)), four, 0], [0, 0, 1, 1], [0, 0, 1, 1], [0, 0, 1, 1]],
    });
    sent = true;

    for (const line of LINES) write(line.text, 960, line.y ?? 138, 66, t, line.from, line.to, { plate: line.plate });
    // The question: ln( film ) = ?
    if (t < AT.film + .5) {
      const out = AT.film - .1; write("ln", 650, 676, 130, t, AT.ask + 1.1, out); write("?", 1350, 676, 130, t, AT.ask + 2, out); write("=", 1250, 676, 110, t, AT.ask + 1.8, out);
      const p = during(t, AT.ask + 1.3, .6), gone = 1 - clamp((t - out) / .35);
      g.save(); g.globalAlpha = p * gone; g.strokeStyle = g.fillStyle = WHITE; for (const k of [-1, 1]) { const x = 960 + k * 172; g.beginPath(); g.moveTo(x, 460); g.quadraticCurveTo(x + k * 74, 640, x, 820); g.quadraticCurveTo(x + k * 58, 640, x, 460); g.lineWidth = 2; g.stroke(); g.fill(); } g.restore();
    }
    // The small copy, and by how much it grows.
    if (t > AT.film + 1 && t < AT.cut) {
      const half = Math.min(HALF, HALF / 16 * Math.exp(-zoom)), p = during(t, AT.film + .8, .4) * (1 - during(t, AT.zoom + 2.9, .4));
      g.save(); g.globalAlpha = p; g.strokeStyle = YELLOW; g.lineWidth = 5; g.strokeRect(MID[0] - half, MID[1] - half, 2 * half, 2 * half); g.restore();
      write([["×", GREY, "upright"], [Math.max(1, Math.exp(-zoom)).toFixed(1), YELLOW, "upright"]], 1440, 630, 84, t, AT.film + .9, AT.cut - .3, { align: "left", quick: .7 });
    }
    // The formula stays while the picture unrolls and rolls up.
    write([["w", PINK], " → ln(", ["w", PINK], ")"], 1660, 300, 72, t, AT.unroll + .5, AT.tile - .1);
    write([["z", BLUE], " → ", ["e", WHITE], ["^z", BLUE]], 1660, 300, 72, t, AT.roll + .2, AT.open);
    // Numbers on the axes once it lies flat.
    const flat = during(t, AT.unroll + 3.4, .5) * (1 - during(t, AT.tile, .4)) + 0;
    if (flat > 0) { g.save(); g.globalAlpha = flat; g.fillStyle = WHITE; g.font = "30px Main"; g.textAlign = "center"; for (const n of [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4]) { const [x, y] = to(n, 0); g.fillRect(x - 1, y - 9, 2, 18); if (n > 0) g.fillText(String(n).replace("-", "−"), x, y + 42); } g.textAlign = "left"; g.font = "36px Maths"; for (const [n, text] of [[Math.PI, "πi"], [-Math.PI, "−πi"]]) { const [x, y] = to(0, n); g.fillStyle = YELLOW; g.fillRect(x - 10, y - 1, 20, 3); g.fillText(text, x + 22, y + (n > 0 ? 28 : -8)); } g.restore(); }
    // How large a tile is, and the way to its far corner.
    if (t > AT.tile + 1.4 && t < AT.strip + .5) {
      const p = during(t, AT.tile + 1.5, .6) * (1 - during(t, AT.corner + .2, .4)), at = (x, y) => to(x * c[0] - y * c[1], x * c[1] + y * c[0]);
      if (p > 0) {
        const [x, y] = to(-L, -Math.PI), [X, Y] = to(0, Math.PI); g.save(); g.fillStyle = "#000c"; g.globalAlpha = p; g.fillRect(X + 6, y - (y - Y) / 2 - 44, 150, 84); g.fillRect((x + X) / 2 - 92, y + 40, 184, 78); g.restore();
        brace(X + 8, y, X + 8, Y, 0); g.save(); brace(X, y + 6, x, y + 6, 0); g.restore(); brace(X + 4, Y, X + 4, y, 0);
        g.save(); g.shadowColor = "#000"; g.shadowBlur = 14; brace(X + 6, y, X + 6, Y, p); brace(X, y + 8, x, y + 8, 0); g.restore(); g.save(); g.translate((x + X) / 2, y + 8); brace(-(X - x) / 2, 0, (X - x) / 2, 0, p); g.restore();
        write(["2", ["πi", WHITE]], X + 44, (y + Y) / 2 + 18, 58, t, AT.tile + 1.6, AT.corner + .2, { align: "left", quick: .6 }); write("ln 16", (x + X) / 2, y + 98, 58, t, AT.tile + 1.6, AT.corner + .2, { quick: .6 });
      }
      const from = at(0, -Math.PI), corner = at(-L, Math.PI), grow = during(t, AT.corner + .4, .8), gone = 1 - during(t, AT.strip, .4);
      g.save(); g.shadowColor = "#000"; g.shadowBlur = 16; arrow([from, corner], grow, YELLOW, 9, 40, gone); g.restore();
      if (grow > 0) for (const [x, y] of [from, corner]) { g.save(); g.globalAlpha = gone * grow; dot(x, y, 10, YELLOW); g.restore(); }
    }
    // Along the edge of the golden frame, clockwise as its sentence reads. Rolled up tilted, it does not close: it goes inward.
    if (t > AT.walk && t < AT.four + .4) {
      const p = during(t, AT.walk, 2.6), gone = 1 - during(t, AT.four - .1, .4), corners = [[-.512, .432], [.512, .432], [.512, -.372], [-.512, -.372], [-.512, .432]], ends = [0, .28, .5, .78, 1];
      const spot = (u) => { const k = Math.min(3, ends.findLastIndex((e) => u >= e)), v = (u - ends[k]) / (ends[k + 1] - ends[k]), x = mix(corners[k][0], corners[k + 1][0], v), y = mix(corners[k][1], corners[k + 1][1], v); let a = Math.atan2(y, x); if (k === 3 && a > 0) a -= TAU;
        const z = [Math.log(Math.hypot(x, y)) - zoom - 2 * L, a], w = [z[0] * c[0] - z[1] * c[1], z[0] * c[1] + z[1] * c[0]], r = Math.exp(w[0]); return [...to(r * Math.cos(w[1]), r * Math.sin(w[1])), r]; };
      g.save(); g.globalAlpha = gone; g.strokeStyle = YELLOW; g.lineCap = "round"; g.shadowColor = "#000"; g.shadowBlur = 12;
      const n = Math.ceil(p * 160); let last = spot(0); for (let i = 1; i <= n; i++) { const next = spot(p * i / n); g.lineWidth = 3 + 9 * next[2]; g.beginPath(); g.moveTo(last[0], last[1]); g.lineTo(next[0], next[1]); g.stroke(); last = next; }
      g.shadowBlur = 0; dot(last[0], last[1], 6 + 14 * last[2], YELLOW); g.restore();
    }
    // The whole trip on one board.
    if (t > AT.four + 1) {
      const on = (n) => during(t, AT.four + n, .7), a = AT.four;
      g.save(); g.strokeStyle = "#ffffff"; g.lineWidth = 2; for (const [x, y, p] of [[RIGHT, UP, small[0]], [LEFT, UP, small[1]], [LEFT, DOWN, small[2]], [RIGHT, DOWN, four]]) { g.globalAlpha = p; g.strokeRect(x - P, y - P, 2 * P, 2 * P); } g.restore();
      arrow([[RIGHT - P - 24, UP + 20], [LEFT + P + 24, UP + 20]], on(1.8)); write(["ln(", ["w", PINK], ") ← ", ["w", PINK]], 1205, UP - 22, 48, t, a + 1.8, Infinity, { quick: .7 });
      arrow(bend(LEFT - P - 20, UP, LEFT - P - 20, DOWN, .18), on(2.4)); write([["z", BLUE], " → ", ["c", YELLOW], " · ", ["z", BLUE]], LEFT - P - 150, 538, 56, t, a + 2.4, Infinity, { align: "right", quick: .7 });
      arrow([[LEFT + P + 24, DOWN + 20], [RIGHT - P - 24, DOWN + 20]], on(3)); write([["z", BLUE], " → ", ["e", WHITE], ["^z", BLUE]], 1205, DOWN - 22, 48, t, a + 3, Infinity, { quick: .7 });
      // The number that tilts, on a small plane of its own.
      const p = on(2.9), x = 270, y = 790, u = 108;
      g.save(); g.globalAlpha = p; for (let k = -6; k <= 6; k++) { g.strokeStyle = k ? "#236b8e" : "#ddd"; g.lineWidth = k % 4 ? 1 : 2.4; const o = k * u / 4; g.beginPath(); g.moveTo(x + o, y - 1.5 * u); g.lineTo(x + o, y + 1.5 * u); g.moveTo(x - 1.5 * u, y + o); g.lineTo(x + 1.5 * u, y + o); g.stroke(); } g.restore();
      arrow([[x, y], [x + c[0] * u, y - c[1] * u]], p, YELLOW, 6, 24); write([["c", YELLOW]], x + c[0] * u + 24, y - c[1] * u - 14, 48, t, a + 3.1, Infinity, { quick: .4 });
    }
    const dark = during(t, AT.end, .55); if (dark > 0) { g.fillStyle = `rgba(0,0,0,${dark})`; g.fillRect(0, 0, 1920, 1080); }
  });
});
