// ---------------------------------------------------------------- the film

const print = projector(document.getElementById("film")),
  DRAWN = 12; // drawings a second, as they were
const T = {
  room: 1.5,
  question: 3.6,
  moon: 5.6,
  calendar: 7.0,
  pad: 8.7,
  coffee: 10.7,
  beard: 12.9,
  stale: 15.2,
  machine: 19.0,
  button: 20.5,
  press: 21.2,
  card: 22.5,
  cheer: 27.5,
  outside: 29.3,
  shut: 31.9,
  again: 32.6,
  snap: 34.85,
  name: 35.25,
};
// clip, its first drawing (seconds), where the camera is at the start and at the end: [x, y, zoom], how much faster than it was drawn
const SHOTS = [
  [T.room, "room", 0, [0.5, 0.5, 1.03], [0.53, 0.49, 1.09]],
  [T.question, "question", 0.5, [0.5, 0.5, 1.05], [0.49, 0.52, 1.1], 1.5],
  [T.moon, "moon", 0.35, [0.5, 0.5, 1.09], [0.5, 0.5, 1.13]],
  [T.calendar, "calendar", 0, [0.5, 0.5, 1.03], [0.5, 0.5, 1.03]],
  [T.pad, "room", 2.6, [0.76, 0.43, 1.75], [0.775, 0.4, 2.3]],
  [T.coffee, "coffee", 0.42, [0.5, 0.5, 1.05], [0.48, 0.48, 1.12], 1.3],
  [T.beard, "beard", 0.05, [0.5, 0.5, 1.09], [0.52, 0.49, 1.13], 1.5],
  [T.stale, "stale", 0, [0.52, 0.5, 1.12], [0.5, 0.5, 1.03]],
  [T.machine, "machine", 0.2, [0.5, 0.5, 1.05], [0.44, 0.53, 1.18], 2],
  [T.button, "button", 1, [0.5, 0.5, 1.05], [0.5, 0.5, 1.08]],
  [T.card, "card", 0, [0.5, 0.515, 1.13], [0.5, 0.52, 1.15]],
  [T.cheer, "cheer", 0, [0.5, 0.5, 1.05], [0.5, 0.5, 1.08]],
  [T.outside, "outside", 0, [0.5, 0.5, 1.03], [0.49, 0.5, 1.07]],
  [T.again, "room", 0, [0.765, 0.36, 2.05], [0.765, 0.355, 2.15]],
].map(([at, clip, from, a, b, speed = 1], i, all) => ({ at, clip, from, a, b, speed, till: all[i + 1]?.[0] ?? T.name }));
const COUNT = { room: 60, question: 60, coffee: 60, beard: 60, moon: 60, machine: 60, card: 60, cheer: 60, outside: 72, stale: 60, button: 60 };
const kept = new Map();
async function drawing(clip, i) {
  const key = `assets/pictures/${clip}/${String(clamp(i, 0, COUNT[clip] - 1)).padStart(3, "0")}.avif`;
  if (kept.has(key)) return kept.get(key);
  const image = await createImageBitmap(await (await fetch(key)).blob());
  kept.set(key, image);
  if (kept.size > 5) {
    const [old, was] = kept.entries().next().value;
    was.close();
    kept.delete(old);
  }
  return image;
}

const sheet = () => Object.assign(document.createElement("canvas"), { width: 1920, height: 1080 }),
  board = sheet(),
  b = board.getContext("2d"),
  over = sheet(),
  o = over.getContext("2d");
const INK = "#1d1815",
  CREAM = "#f6ecd4",
  RED = "#ab4032";
let seed = 1;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// Lettering with a thick shadow, each letter on its own little hill.
function arch(c, text, x, y, size, { bend = 0, face = "Fat", fill = CREAM, depth = 12, shade = INK, line = 0, shake = 0, space = 0 } = {}) {
  c.font = `${size}px ${face}`;
  c.textBaseline = "alphabetic";
  c.textAlign = "center";
  const wide = [...text].map((l) => c.measureText(l).width + space),
    all = wide.reduce((p, w) => p + w, 0);
  let at = -all / 2;
  const spots = [...text].map((l, i) => {
    const m = at + wide[i] / 2,
      k = m / (all / 2);
    at += wide[i];
    return [l, x + m, y + bend * k * k + shake * Math.sin(i * 2.1), (bend * k * 2) / (all / 2)];
  });
  const put = (dx, dy, draw) => {
    for (const [l, X, Y, a] of spots) {
      c.save();
      c.translate(X + dx, Y + dy);
      c.rotate(Math.atan(a));
      draw(l);
      c.restore();
    }
  };
  stage.says(text, () => {
    c.fillStyle = shade;
    for (let d = depth; d > 0; d -= 2) put(d, d, (l) => c.fillText(l, 0, 0));
    if (line) {
      c.strokeStyle = shade;
      c.lineWidth = line;
      c.lineJoin = "round";
      put(0, 0, (l) => c.strokeText(l, 0, 0));
    }
    c.fillStyle = fill;
    put(0, 0, (l) => c.fillText(l, 0, 0));
  });
}
const rays = (c, x, y, turn, one, two) => {
  c.fillStyle = one;
  c.fillRect(0, 0, 1920, 1080);
  c.fillStyle = two;
  for (let i = 0; i < 14; i++) {
    const a = turn + (i / 14) * Math.PI * 2;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 2200 * Math.cos(a), y + 2200 * Math.sin(a));
    c.lineTo(x + 2200 * Math.cos(a + 0.224), y + 2200 * Math.sin(a + 0.224));
    c.fill();
  }
};
function opening(i) {
  rays(b, 960, 560, i * 0.008, "#6f6a60", "#837d72");
  const g = b.createRadialGradient(960, 540, 200, 960, 540, 1100);
  g.addColorStop(0, "rgb(30 26 22 / 0)");
  g.addColorStop(1, "rgb(30 26 22 / .8)");
  b.fillStyle = g;
  b.fillRect(0, 0, 1920, 1080);
  const j = (i % 3) - 1;
  arch(b, "The", 960, 270, 92, { face: "Script", depth: 6 });
  arch(b, "ENDLESS", 960, 500 + j, 236, { bend: 46, depth: 20, line: 14 });
  arch(b, "MEETING", 960, 770 - j, 236, { bend: -34, depth: 20, line: 14 });
  arch(b, "a Henceforth cartoon", 960, 952, 62, { face: "Script", depth: 4 });
  return board;
}

const MONTHS = ["JAN", "FEB", "MAR", "APR"];
function calendar(s) {
  // the pages fly off the wall
  const c = b,
    i = Math.floor(s * DRAWN);
  rays(c, 960, 640, 0.3, "#cbc2b0", "#d6cdbb");
  seed = 77;
  const page = (x, y, turn, scale, month, day, ink = INK) => {
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    c.scale(scale, scale);
    c.fillStyle = "rgb(20 16 12 / .35)";
    c.fillRect(-268, -318, 560, 680);
    c.fillStyle = CREAM;
    c.strokeStyle = INK;
    c.lineWidth = 9;
    c.fillRect(-280, -340, 560, 680);
    c.strokeRect(-280, -340, 560, 680);
    c.fillStyle = RED;
    c.fillRect(-280, -340, 560, 170);
    c.strokeRect(-280, -340, 560, 170);
    c.fillStyle = CREAM;
    c.font = "112px Fat";
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    stage.says(month, () => c.fillText(month, 0, -214));
    c.fillStyle = ink;
    c.font = "300px Fat";
    stage.says(String(day), () => c.fillText(day, 0, 170));
    c.restore();
  };
  const days = Math.floor(i * 5.2),
    date = (d) => [MONTHS[clamp(Math.floor(d / 30), 0, 3)], (d % 30) + 1];
  page(960, 560, 0, 1.12, ...date(days));
  c.fillStyle = INK;
  for (const x of [-130, 130]) {
    c.beginPath();
    c.roundRect(960 + x - 13, 130, 26, 96, 13);
    c.fill();
  }
  for (let k = 0; k <= i; k++) {
    const age = (i - k) / DRAWN,
      side = random() * 2 - 1,
      spin = (random() - 0.5) * 7;
    if (k % 3 || age > 1 || age === 0) continue;
    page(960 + side * 1500 * age, 560 - 500 * age + 1700 * age * age, spin * age, 1.12 - age * 0.5, ...date(Math.floor(k * 5.2)), "#8b8172");
  }
  return board;
}

// The card he holds up, written on as it is said, inside the corners in `card.js`.
const ROWS = [
  [23.7, "DECIDED", "Ship it on Tuesday."],
  [25.55, "WHO", "Pip."],
  [26.55, "NEXT MEETING", "None!"],
];
function written(t, i, view) {
  const c = o;
  c.clearRect(0, 0, 1920, 1080);
  const p = CARD[clamp(i, 0, 59)].map(([x, y]) => [((x / 1280 - view[0]) * view[2] + 0.5) * 1920, ((y / 720 - view[1]) * view[2] + 0.5) * 1080]),
    W = 1000,
    H = 710;
  c.save();
  c.transform((p[1][0] - p[0][0]) / W, (p[1][1] - p[0][1]) / W, (p[3][0] - p[0][0]) / H, (p[3][1] - p[0][1]) / H, p[0][0], p[0][1]);
  c.textAlign = "left";
  c.textBaseline = "alphabetic";
  c.fillStyle = RED;
  c.fillRect(6, 6, W - 12, 112);
  c.fillStyle = CREAM;
  c.font = "64px Script";
  stage.says("Henceforth", () => c.fillText("Henceforth", 50, 82));
  c.font = "34px Hand";
  c.textAlign = "right";
  stage.says("Monday, 9:00", () => c.fillText("Monday, 9:00", W - 50, 76));
  c.textAlign = "left";
  ROWS.forEach(([at, label, what], k) => {
    const q = clamp((t - at) / 0.17);
    if (q <= 0) return;
    const y = 236 + k * 178,
      big = 1 + (1 - q) * 0.7;
    c.save();
    c.globalAlpha = clamp(q * 2);
    c.translate(112, y);
    c.scale(big, big);
    c.fillStyle = k === 2 ? RED : "#2f7f79";
    c.font = "34px Hand";
    stage.says(label, () => c.fillText(label, 0, 0));
    c.fillStyle = INK;
    c.font = "62px Fat";
    stage.says(what, () => c.fillText(what, -2, 74));
    c.restore();
    if (k < 2) {
      c.fillStyle = "rgb(29 24 21 / .18)";
      c.fillRect(112, y + 112, W - 224, 4);
    }
  });
  c.restore();
  return over;
}

function closing(s, i) {
  rays(b, 960, 500, i * 0.01, "#e9b44c", "#efc365");
  const p = out3(s / 0.28),
    j = (i % 3) - 1;
  b.save();
  b.translate(960, 520);
  b.scale(0.55 + p * 0.45, 0.55 + p * 0.45);
  b.translate(-960, -520);
  arch(b, "Henceforth", 960, 545 + j, 268, { bend: 40, face: "Script", fill: CREAM, depth: 18, line: 20, shade: "#8f2419" });
  b.restore();
  if (s > 0.5) {
    const q = out3((s - 0.5) / 0.2);
    b.globalAlpha = q;
    arch(b, "Decide once.", 960, 745 + (1 - q) * 30, 96, { face: "Fat", fill: INK, depth: 0 });
  }
  if (s > 0.95) {
    b.globalAlpha = ease((s - 0.95) / 0.4);
    arch(b, "It takes the notes, so the meeting can end.", 960, 860, 44, { face: "Hand", fill: "#5a2a12", depth: 0 });
  }
  b.globalAlpha = 1;
  return board;
}

stage.draw(async (t) => {
  const frame = Math.round(t * stage.fps),
    tick = (s) => Math.floor(s * DRAWN + 1e-4),
    eye = (r, x = 960, y = 540) => [x, y, r, 0];
  if (t < T.room) return print({ frame, picture: opening(tick(t)), view: [0.5, 0.5, 1.02, 0], iris: eye(out3(t / 0.45) * 1250 + 60) });
  if (t >= T.name) {
    const s = t - T.name;
    return print({
      frame,
      picture: closing(s, tick(s)),
      old: 0.25,
      bloom: [960, 540, 4000, 0],
      view: [0.5, 0.5, 1.01, 0],
      iris: eye(out3(s / 0.35) * 1300),
    });
  }
  if (t >= T.shut + 0.62 && t < T.again) return print({ frame, picture: board, iris: eye(-20) });
  const s = SHOTS.find((x) => t >= x.at - 1e-4 && t < x.till - 1e-4),
    run = t - s.at,
    p = ease(run / (s.till - s.at)),
    view = s.a.map((v, i) => mix(v, s.b[i], p));
  view.push(0);
  let i = tick(s.from + run * s.speed);
  if (s.at === T.again) i = 13 - Math.abs(13 - (i % 26)); // he talks forwards and back
  const picture = s.clip === "calendar" ? calendar(run) : await drawing(s.clip, i);
  // The colour starts where the finger lands.
  const spread = t < T.press ? 0 : t >= T.card ? 4000 : 40 + 2300 * ((t - T.press) / (T.card - T.press - 0.25)) ** 1.5,
    jolt = t >= T.press && t < T.press + 0.4 ? (1 - (t - T.press) / 0.4) * Math.sin(frame * 2.6) * 0.008 : 0;
  view[0] += jolt;
  view[1] += jolt * 0.7;
  const close =
    t >= T.again
      ? t > T.snap
        ? eye(Math.max(-20, 330 * (1 - (t - T.snap) / 0.16)), 960, 560)
        : eye(out3((t - T.again) / 0.22) * 330, 960, 560)
      : t > T.shut
        ? eye(mix(1250, -20, ease((t - T.shut) / 0.6)), 480, 520)
        : eye(3000);
  print({
    frame,
    picture,
    view,
    old: t < T.card ? 1 : 0.3,
    lift: spread > 3000 ? 1 : 0,
    bloom: [870, 530, spread, 0],
    iris: close,
    ...(s.clip === "card" ? { words: written(t, i, view) } : {}),
  });
});
Promise.all(["100px Fat", "100px Hand", "100px Script"].map((f) => document.fonts.load(f)));
