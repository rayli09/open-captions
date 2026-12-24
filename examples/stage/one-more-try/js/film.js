// ---- The story: change this first ----
// One line for each try: what went wrong, on which beat he lands, and how he plays it.
// jump: where he leaves the ground (the hole begins at 0), or null if he forgets to.
// wide: letters twice as wide, for short words; big: twice as high too, two rows.
const TRIES = [
  { says: "TOO SOON", lands: 28, from: -340, look: 84, jump: -36 },
  { says: "TOO LATE", lands: 37, jump: null, flap: true },
  { says: "TOO SURE", lands: 45, from: -118, jump: -8, spins: true },
  { says: "ALMOST", lands: 57, from: -118, jump: -1, big: true, hangs: 62 },
  { says: "WRONG FOOT", lands: 62, jump: -14 },
  { says: "LOOKED DOWN", lands: 63, jump: -4, spins: true },
  { says: "AGAIN", lands: 64, jump: -20, wide: true },
  { says: "EYES SHUT", lands: 65, jump: null },
  { says: "SHOWED OFF", lands: 66, jump: -3, spins: true },
  { says: "TOO TIRED", lands: 67, jump: -30 },
  { says: "TOO ANGRY", lands: 68, jump: -9, spins: true },
  { says: "AGAIN", lands: 69, jump: -18, wide: true },
  { says: "BLAMED SHOES", lands: 70, jump: -5 },
  { says: "TOOK ADVICE", lands: 71, jump: null, flap: true },
  { says: "HALF A TRY", lands: 72, jump: -26 },
  { says: "AGAIN", lands: 73, jump: -10, wide: true, spins: true },
  { says: "SLIPPED", lands: 74, jump: null, wide: true },
  { says: "TOO EARLY", lands: 75, jump: -34 },
  { says: "CLOSER", lands: 80, jump: -3, wide: true },
  { says: "SO CLOSE", lands: 84, jump: -22 },
  { says: "SO SO CLOSE", lands: 88, jump: -12 },
  { says: "ONE MORE", lands: 93, jump: null, trips: true },
];
// Holes that were filled before this one, from right to left, and what they were filled with.
const PAST = [
  ["SAYING SORRY", 96, 21, "SAID 'BUT'|TOO LATE|BY TEXT|LAUGHED|TOO QUIET|WROTE IT|TORE IT UP|ALMOST|SENT FLOWERS|'IF I HURT'|AGAIN|HUNG UP|AT THE DOOR|WENT HOME"],
  ["SWIMMING", 90, 27, "SANK|COLD|HELD THE EDGE|DRANK IT|ARMS ONLY|SANK|LEGS ONLY|EYES SHUT|AGAIN|FORGOT AIR|TOES DOWN|SANK|ONE STROKE|TWO STROKES"],
  ["READING", 100, 24, "B OR D|SAW OR WAS|GUESSED|LOST THE LINE|AGAIN|TOO SMALL|THOUGH|THROUGH|TOUGH|SKIPPED IT|ALOUD|UNDER COVERS|AGAIN|ONE PAGE"],
  ["TALKING", 84, 30, "BA|GUH|DA|BABA|NO|NO|MORE|NO|WHAT DAT|MINE|WHY|WHY|WHY|DUCK|NOT DUCK|AGAIN"],
  ["WALKING", 98, 18, "SAT DOWN|WOBBLED|FELL|LET GO|FELL|ONE STEP|FELL|TABLE|TWO STEPS|FELL|AGAIN|THE CAT|FELL|THREE"],
  ["SITTING UP", 96, 25, "ROLLED|TIPPED|SLUMPED|AGAIN|LEANED|TIPPED|HICCUP|AGAIN"],
];
// What is written in the sky: from which beat to which, and where. With `at` it stands still
// while the land runs under it: big dark letters that slide over a light sky are flashes.
const SKY = [
  { text: ["ONE MORE", "TRY"], x: -388, y: -106, size: 4, from: -1, to: 13, at: -250 },
  { text: ["THERE IS A HOLE", "IN THE WAY."], x: -54, y: -98, size: 2, from: 15, to: 60, at: 30 },
  { text: ["EVERY TRY LANDS", "ON THE LAST ONE,"], x: -54, y: -98, size: 2, from: 74, to: 100.5 },
  { text: ["UNTIL IT IS FLOOR."], x: -54, y: -98, size: 2, from: 100.5, to: 110 },
  { text: ["ALL THIS GROUND", "WAS HOLES ONCE."], x: -508, y: -152, size: 6, from: 115, to: 127 },
];
const THIS = "JUMPING", NEXT = "FLYING";
const WALKS = 95, GOES = 127, END = 141;

// ---- The machine: 320 by 180 pixels, 26 colours, nothing else ----
const BEAT = 24, PIT = 96, ROW = 11, ROWS = TRIES.reduce((n, t) => n + (t.big ? 2 : 1), 0), DEEP = ROWS * ROW, CLIFF = 330;
const COLOURS = [
  "#0a141d", "#0f1f2a", "#162d39", "#1f3f4c", "#305966", "#4c7a83", "#78a0a2", "#a3bfba",   // 0-7: stone, dark to light
  "#1c131d", "#42202a", "#7c2a2a", "#c43a25", "#ff5a2e", "#ff8d4e", "#ffc68c", "#fff0d4",   // 8-15: heat
  "#87adb2", "#a0c0c0", "#b8d0cb", "#cddcd3", "#dfe7da", "#eef0e2", "#fbf8ec",              // 16-22: air
  "#5f8f9a", "#f0c9a4", "#26313a",                                                            // 23-25: far hills, skin, boots
];
const RGB = COLOURS.map((c) => { const n = parseInt(c.slice(1), 16); return 255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16; });
const canvas = document.getElementById("screen"), ctx = canvas.getContext("2d");
let W = 320, H = 180, px = new Uint8Array(W * H), X0 = 0, Y0 = 0;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p;
const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const smooth = (p) => p * p * (3 - 2 * p);
const noise = (x, k) => { const i = Math.floor(x); return mix(hash(i, k), hash(i + 1, k), smooth(x - i)); };
// The old way to have more colours than there are: a chequer of thresholds, four by four.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + .5) / 16);
const grid = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const dot = (x, y, c) => { x = Math.round(x) - X0; y = Math.round(y) - Y0; if (c != null && x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = c; };
const box = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x + i, y + j, c); };

// ---- Letters, five by seven, a byte for each column ----
const FONT = Object.fromEntries("A7E1111117E B7F49494936 C3E41414122 D7F4141221C E7F49494941 F7F09090901 G3E4149497A H7F0808087F I417F41 J2040413F01 K7F08142241 L7F40404040 M7F020C027F N7F0408107F O3E4141413E P7F09090906 Q3E4151215E R7F09192946 S4649494931 T01017F0101 U3F4040403F V1F2040201F W3F4038403F X6314081463 Y0708700807 Z6151494543 03E5149453E 1427F40 24261514946 32141454B31 41814127F10 52745454539 63C4A494930 70171090503 83649494936 9064949291E .6060 ,5030 '03 -080808 !5F".split(" ").map((g) => [g[0], g.slice(1).match(/../g).map((h) => parseInt(h, 16))]));
const FAT = { M: [127, 127, 6, 12, 6, 127, 127], W: [127, 127, 48, 24, 48, 127, 127], N: [127, 127, 12, 24, 127, 127] };
// A word as a picture: rows of 0 and 1. Fat letters are the thin ones printed twice, a pixel apart.
function word(text, fat, wide = 1, gap = 1) {
  const cols = [];
  for (const letter of text) {
    if (letter === " ") { for (let i = 0; i < 3 + gap; i++) cols.push(0); continue; }
    const own = fat && FAT[letter], g = own || FONT[letter], n = g.length + (fat && !own ? 1 : 0);
    for (let i = 0; i < n; i++) { const c = (g[i] ?? 0) | (fat && !own ? g[i - 1] ?? 0 : 0); for (let k = 0; k < wide; k++) cols.push(c); }
    for (let i = 0; i < gap; i++) cols.push(0);
  }
  for (let i = 0; i < gap; i++) cols.pop();
  return cols;
}
const print = (cols, x, y, size, colour) => cols.forEach((c, i) => { for (let j = 0; j < 7; j++) if (c >> j & 1) for (let a = 0; a < size; a++) for (let b = 0; b < size; b++) dot(x + i * size + a, y + j * size + b, typeof colour === "function" ? colour(i, j, a, b) : colour); });

// A row of floor: 1 is stone, 2 a letter, 3 its lit upper edge, 0 the joint.
function brick(text, width, { wide, big } = {}) {
  const high = big ? 2 * ROW : ROW, out = new Uint8Array(width * high).fill(1), up = big ? 2 : 1;
  // As wide as it will go: letters twice or three times as wide first, then the gaps between them.
  let cols = word(text, false);
  for (const k of big || wide ? [2] : [1, 2, 3]) for (let gap = 1; gap <= 3 + k; gap++) { const next = word(text, true, k, gap); if (next.length <= width - 6) cols = next; }
  const left = (width - cols.length) >> 1, top = big ? 4 : 2;
  for (let x = 0; x < width; x++) { out[x] = 3; out[(high - 1) * width + x] = 0; }
  cols.forEach((c, i) => { for (let j = 0; j < 7; j++) if (c >> j & 1) for (let k = 0; k < up; k++) if (left + i >= 0 && left + i < width) out[(top + j * up + k) * width + left + i] = 2; });
  return { width, high, out };
}

// ---- The ground, all of it, worked out once ----
const LEFT = -760, WIDE = CLIFF - LEFT, TALL = 460, ground = new Uint8Array(WIDE * TALL), SIGNS = [[-14, THIS, false], [CLIFF - 16, NEXT, false]];
{
  // Rock: blocks of uneven size, each a little lighter or darker.
  for (let y = 0; y < TALL; y++) for (let x = 0; x < WIDE; x++) {
    const r = Math.floor((y + 3 * noise(x / 23, 5)) / 9), shift = Math.floor(hash(r, 3) * 17), c = Math.floor((x + shift + 4 * noise(y / 11, 9)) / 17), joint = (y + 3 * noise(x / 23, 5)) % 9 < 1 || (x + shift + 4 * noise(y / 11, 9)) % 17 < 1;
    ground[y * WIDE + x] = joint ? 10 : 11 + Math.floor(hash(c, r) * 3) + (hash(x, y) > .965 ? 1 : 0);
  }
  let right = -12;
  PAST.forEach(([name, width, rows, words], n) => {
    const list = words.split("|"), x0 = right - width;
    for (let r = 0; r < rows; r++) {
      const { out } = brick(list[(rows - 1 - r) % list.length], width);
      for (let j = 0; j < ROW; j++) for (let i = 0; i < width; i++) { const y = r * ROW + j, x = x0 + i - LEFT; if (x >= 0 && y < TALL) ground[y * WIDE + x] = out[j * width + i]; }
    }
    SIGNS.push([x0 - 4, name, true]);
    right = x0 - 12;
  });
}
let row = 0;
const FLOOR = TRIES.map((t) => { const made = brick(t.says, PIT, t); row += made.high / ROW; return { ...made, top: DEEP - row * ROW }; });

// ---- The game is really played: every try is run once, frame by frame, and kept ----
const JUMP = 3.5, HOLD = .16, FALL = .3, TOP = 2, FASTEST = 4.4;
const at = (beat) => Math.round(beat * BEAT);
function play(n, { from = -112, wait = 16, look = 0, jump, hangs = 0, flap, trips, spins }) {
  const floor = FLOOR[n].top + FLOOR[n].high, path = [], marks = {};
  let x = from, y = 0, vx = 0, vy = 0, pose = "stand", air = false, still = wait, looked = !look, hang = 0, turn = 0, back = false, face = 1;
  for (let f = 0; f < 900; f++) {
    if (still > 0) { still--; vx *= .6; pose = looked || x < -40 ? "stand" : "peer"; if (!still && look && x > -40) { looked = true; back = true; } }
    else if (hang > 0) { hang--; pose = "hang"; if (!hang) { vy = .4; vx = 0; pose = "fall"; } }
    else if (!air) {
      pose = "run"; face = back ? -1 : 1;
      vx = clamp(vx + (back ? -.2 : .2), -TOP, TOP);
      if (back && x < -92) { back = false; still = 9; }
      if (!looked && x > -16) { still = look; marks.look = f; }
      if (looked && !back && jump != null && x + vx > jump) { air = true; vy = -JUMP; marks.jump = f; }
      else if (x > 1) { air = true; vy = trips ? .5 : 0; marks.off = f; if (trips) vx = 1.1; }
    } else {
      vy = Math.min(FASTEST, vy + (vy < 1.2 && jump != null && y < 24 ? HOLD : FALL));
      pose = vy < -.6 ? "jump" : flap && y < 30 ? "flap" : "fall";
      if (y > 6) vx *= .97;
      if (spins && (vy > -1)) turn += 1 / 7;
    }
    x += vx; if (hang <= 0) y += air ? vy : 0;
    if (air && x > PIT - 7) { x = PIT - 7; vx = 0; if (hangs && !marks.hang && y > 8) { hang = hangs; y = 13; vy = 0; marks.hang = f; } }
    if (air && y > 0 && x < 6) x = 6;
    path.push({ x, y, vx, vy, pose, face, turn: Math.floor(turn) % 4, air });
    if (air && y >= floor) { path.at(-1).y = floor; break; }
  }
  return { path, marks, floor };
}
const GAMES = TRIES.map((t, n) => { const g = play(n, t), land = at(t.lands); return { ...g, n, land, start: land - g.path.length + 1 }; });
GAMES[0].path.unshift(...Array.from({ length: GAMES[0].start }, () => GAMES[0].path[0])); GAMES[0].start = 0;
// The last time he does not jump. He tries the floor with one foot, hops on it, and goes on.
const WALK = [];
{
  let x = -112, y = 0, vx = 0, vy = 0, hop = 0, stage_ = 0, wait = 34, turn = 1;
  const plan = [[-9, 2, 40, "peer"], [3, .5, 26, "peer"], [44, .8, 22, "hop"], [44, .8, 26, "hop"], [46, .8, 18, "stand"], [CLIFF - 14, .9, 0, "peer"], [CLIFF - 116, -2, 26, "stand"], [CLIFF - 4, 2, 0, "leap"]];
  let pose = "stand", face = 1;
  for (let f = at(WALKS); f <= at(END) + 60; f++) {
    if (wait > 0) { wait--; vx = 0; if (hop) { vy += .3; y = Math.min(0, y + vy); if (y === 0) hop = 0; } pose = y < 0 ? "jump" : plan[stage_ - 1]?.[3] === "peer" ? "peer" : "stand"; }
    else if (pose === "leap") { vy += vy < 1.2 ? .13 : .3; y += vy; }
    else {
      const [to, speed, rest, then] = plan[stage_], dir = Math.sign(speed); face = dir;
      vx = dir * Math.min(Math.abs(speed), Math.abs(vx) + .2); pose = Math.abs(speed) > 1 ? "run" : "walk";
      if (dir * (x + vx - to) >= 0) { stage_++; wait = stage_ === 6 ? at(GOES + 5) - f : rest; if (then === "hop") { hop = 1; vy = -1.7; } if (then === "leap") { pose = "leap"; vy = -3.7; WALK.leap = f; } else if (stage_ === 6) WALK.edge = f; if (stage_ === 2) WALK.on = f; }
    }
    x += vx; WALK.push({ x, y, vx, vy, pose: pose === "leap" ? "jump" : pose, face, turn: 0, air: y < 0 || pose === "leap" });
  }
}
const STOP = WALK.leap + 27;
const him = (f) => { const f0 = at(WALKS); if (f >= f0) return { n: TRIES.length, s: WALK[Math.min(f, STOP) - f0], k: Math.min(f, STOP) - f0 }; return null; };

// ---- The camera ----
const VIEW = [];
{
  // It goes with him until he falls, goes after him, reads what he left, and is back for the next.
  let x = -250, y = -28;
  const last = GAMES.length - 1;
  for (let f = 0; f <= at(END) + 60; f++) {
    const beat = f / BEAT; let tx = 30, ty = -28, soft = .16;
    const now = GAMES.find((g) => f <= g.land + 24) ?? GAMES[last];
    if (f < GAMES[0].land + 26) { const s = GAMES[0].path[Math.min(f, GAMES[0].path.length - 1)]; tx = Math.min(30, Math.max(x, s.x + (f < at(7) ? 90 : 60))); if (s.y > 16) ty = Math.min(s.y - 4, DEEP - 60); }
    else if (beat < 57) { const s = now.path[clamp(f - now.start, 0, now.path.length - 1)]; if (s.y > 16) ty = Math.min(s.y - 4, now.floor - 60); }
    // While they rain down it stands still and the heap grows up through the picture.
    if (beat >= 57 && beat < 76) { ty = beat < 60.6 ? FLOOR[3].top - 40 : FLOOR[17].top + 69; soft = .12; }
    if (beat >= 76) { ty = -28; soft = .07; }
    if (f >= at(WALKS)) { const s = him(f).s; tx = Math.max(30, Math.min(s.x + 14, CLIFF - 20)); soft = .1; }
    x += (tx - x) * (f < at(8) ? .05 : f < GAMES[0].land ? .14 : soft); y += (ty - y) * soft;
    if (f < at(6)) x = -250;
    VIEW.push([x, y]);
  }
}
// Pixels stay whole, so the zoom goes in steps, on the beat.
const ZOOM = [[0, 6], [110, 5], [111, 4], [112, 3], [113, 2], [GOES + .5, 3], [GOES + 1, 4], [GOES + 1.5, 6]];
const OUT = [-62, 82];
const RISE = 113;

// ---- Pictures ----
const KEY = { R: 12, r: 11, d: 10, F: 24, K: 25, S: 14, s: 13, W: 22, G: 7, B: 0, ".": -1 };
const HEAD = ["...RRRR...", "..RRRRRR..", ".RRRRRRRR.", ".RRRFFFFR.", ".RrFFKFKF.", ".RrFFFFFF.", "..rrFFFF.."];
const COAT = ["..SSSSSS..", ".rRRRRRR..", ".rRRRRRRR.", ".rrRRRRRR.", ".drrrrrrd."];
const LEGS = {
  stand: ["..KK..KK..", "..KK..KKK."],
  peer: ["..KK..KK..", "..KK..KKK."],
  run: [["..KK..KK..", ".KK....KK.", "KK......K."], ["...KKKK...", "..KK.KK...", "..K...KK.."], ["....KKK...", "...KKK....", "...KK....."], ["..KKKK....", ".KK..KK...", "K....KK..."], ["..KK..KK..", ".KK...KK..", ".K.....KK."], ["...KKKK...", "...KK.KK..", "..KK......"]],
  jump: ["..KK..KKK.", ".KK....KK.", ".K........"], fall: ["..KK...KK.", "...KK...KK"], hang: ["...KK.KK..", "...KK.KK..", "....K..K.."],
  flat: [],
};
function put(rows, x, y, { face = 1, sx = 1, sy = 1, turn = 0, tint, rim } = {}) {
  if (rim != null) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(rows, x + a, y + b, { face, tint: rim });
  // Anchored at the feet, in the middle, and stretched or squashed from there.
  const h = rows.length, w = rows[0].length, W2 = Math.round(w * sx), H2 = Math.round(h * sy);
  for (let j = 0; j < H2; j++) for (let i = 0; i < W2; i++) {
    let u = Math.floor((i + .5) / sx), v = Math.floor((j + .5) / sy); if (face < 0) u = w - 1 - u;
    let c = KEY[rows[v]?.[u] ?? "."]; if (c < 0) continue; if (c === 25 && y > 14) c = 4;
    let a = i - (W2 - 1) / 2, b = j - H2 + 1;
    for (let k = 0; k < turn; k++) [a, b] = [-(b + H2 / 2), a - H2 / 2 + 1];
    dot(Math.round(x + a), Math.round(y + b - 1), tint ?? c);
  }
}
function hero(s, f, path, k) {
  const { x, y, pose, face, vy, turn } = s;
  let legs = LEGS[pose] ?? LEGS.fall, up = 0, sx = 1, sy = 1;
  if (pose === "run" || pose === "walk") { const step = Math.floor(Math.abs(x) / (pose === "run" ? 5 : 4)) % 6; legs = LEGS.run[step]; up = step % 3 === 1 ? 1 : 0; }
  if (pose === "flap") legs = LEGS.run[Math.floor(f / 2) % 6];
  if (pose === "jump" && vy < -2.4) { sx = .8; sy = 1.2; } if (pose === "fall" && vy > 3) { sx = .9; sy = 1.1; }
  const breath = pose === "stand" && Math.floor(f / 34) % 2 ? 1 : 0;
  let head = HEAD, coat = COAT.slice(breath);
  if (pose === "peer") head = ["..........", "....RRRR..", "...RRRRRR.", "..RRRRRRRR", "..RRRFFFFR", "..RrFFFFFF", "..RrFFKFKF"];
  if (pose === "fall" && !turn) { const flail = Math.floor(f / 4) % 2; coat = flail ? ["R.SSSSSS.R", "RRRRRRRRRR", "..RRRRRR..", "..RRRRRR..", ".drrrrrrd."] : ["..SSSSSS..", "RRRRRRRRRR", "R.RRRRRR.R", "..RRRRRR..", ".drrrrrrd."]; }
  if (pose === "hang") { coat = ["R.SSSSSSR.", "RRRRRRRRR.", ".rRRRRRR..", ".rrRRRRR..", "..drrrrd.."]; head = [...HEAD]; head[0] = "R..RRRR.R."; head[1] = "R.RRRRRRR."; }
  if (pose === "flap") coat = Math.floor(f / 3) % 2 ? ["R.SSSSSS.R", ".RRRRRRRR.", "..RRRRRR..", ".rrRRRRRR.", ".drrrrrrd."] : ["..SSSSSS..", "RRRRRRRRRR", "R.RRRRRR.R", ".rrRRRRRR.", ".drrrrrrd."];
  // The scarf is where his neck was a moment ago.
  if (path && !turn) {
    let old = null;
    for (let i = 0; i <= 8; i++) {
      const p = path[Math.max(0, k - i)] ?? s, slow = clamp(1 - Math.hypot(s.vx, s.vy) / 1.4), wave = Math.sin(f / 5 - i * .8) * i / 6;
      const now = [mix(p.x - face * (2 + i * .3), x - face * (3 + Math.min(i, 3) * .5), slow), mix(p.y - 7 - i * .1 + wave, y - 7 + i * .5, slow)];
      if (old) { const n = Math.ceil(Math.max(Math.abs(now[0] - old[0]), Math.abs(now[1] - old[1]), 1)); for (let q = 0; q < n; q++) { const u = mix(old[0], now[0], q / n), v = mix(old[1], now[1], q / n); dot(u, v, i > 6 ? 13 : 14); if (i < 6) dot(u, v + 1, 13); } }
      old = now;
    }
  }
  put([...head, ...coat, ...legs], x, y - up, { face, sx, sy, turn });
}

// ---- Air ----
const ridge = (x, k, long, high) => { let y = 0; for (let o = 0, a = 1; o < 4; o++, a /= 2.1) y += a * (1 - Math.abs(2 * noise(x / long * 2 ** o + 40 * o, k + o) - 1)); return y / 1.85 * high; };
const pine = (x, k, every, high) => { let top = 0; for (let c = -1; c <= 1; c++) { const i = Math.floor(x / every) + c, mid = (i + .2 + .6 * hash(i, k)) * every, tall = high * (.5 + .5 * hash(i, k + 1)), d = Math.abs(x - mid); if (hash(i, k + 2) > .18) top = Math.max(top, tall - d * (2.6 + ((tall - d * 3) & 3) * .5)); } return top; };
const HILLS = [
  // how far it goes with the camera, its colour, how high it stands, and its outline
  { far: .06, colour: 17, base: 6, line: (x) => ridge(x, 11, 150, 78) - 6, snow: 21 },
  { far: .14, colour: 16, base: 10, line: (x) => ridge(x, 31, 100, 48) },
  { far: .26, colour: 23, base: 14, line: (x) => 18 + 12 * noise(x / 60, 50) + pine(x, 51, 7, 15) },
  { far: .5, colour: 5, base: 16, line: (x) => 8 + 9 * noise(x / 44, 70) + pine(x, 71, 15, 34) },
];
function air(f, cx) {
  // At the end the sun stands where he will be when the picture stops.
  const sec = f / 60, last = WALK[STOP - at(WALKS)], [sunX, sunY] = f < at(GOES) ? [cx * .98 + W * .4, -50] : [last.x, last.y - 8];
  for (let i = 0; i < W; i++) {
    const wx = X0 + i, lines = HILLS.map((h) => { const u = Math.round(wx - cx * (1 - h.far)); return [h.line(u) - h.base, h.line(u + 2) - h.base, h]; });
    const from = 0, open = wx >= CLIFF ? H : clamp(-Y0 + 1, 0, H);
    for (let j = from; j < open; j++) {
      const wy = Y0 + j, high = -wy, g = grid(wx, wy);
      // Six tones of sky, palest at the horizon, and long flat clouds.
      let v = high > 0 ? 20.6 - high / 34 : 20.3 + high / 46, u = wx - cx * .97 - sec * 1.5;
      const streak = noise(u / 90, Math.floor(wy / 5) + 200) * .6 + noise(u / 31, Math.floor(wy / 3) + 400) * .4; if (streak > .56) v += (streak - .56) * 7;
      if (high < 0) { const roll = noise(u / 40, 300) * 26 + noise(u / 13, 301) * 9, deck = [58, 128, 214, 320].find((d) => -high > d - roll && -high < d - roll + 30); if (deck) v += (1 - (-high - deck + roll) / 30) * 2.6 - .1; }
      const sun = Math.hypot(wx - sunX, wy - sunY); if (sun < 17) v = 22; else if (sun < 38) v += (38 - sun) / 19;
      const sky = clamp(Math.floor(v + g), 16, 22); let c = sky;
      for (const [top, next, h] of lines) if (high < top) {
        const mist = clamp((22 - high) / 70 + (h.far < .3 ? .06 : 0));
        c = h.snow && top - high < 13 - 9 * noise(wx / 3, 7) && high > 38 ? (next > top ? 20 : h.snow) : h.colour === 5 && next < top && g > .55 ? 23 : h.colour;
        if (mist > g * .95) c = high < 6 ? sky : 19 + (g > .5 ? 1 : 0);
      }
      px[j * W + i] = c;
    }
  }
}

// ---- Under the ground: light, and what is hot ----
// When one lands on every beat, the light of the rows stays up: a flash for each would be too many.
const fast = (n) => n > 0 && GAMES[n].land - GAMES[n - 1].land <= BEAT * 1.5;
const heat = (n, f) => { const age = f - GAMES[n].land; return age < 0 ? 0 : .34 + .66 * Math.exp(-age / 95); };
function under(f, done) {
  const last = done >= 0 && f - GAMES[done].land < 9 ? done - 1 : done, top = last < 0 ? DEEP : FLOOR[last].top, hot = [];
  for (let n = Math.max(0, done - 5); n <= done; n++) { const h = heat(n, f); hot.push([FLOOR[n].top + FLOOR[n].high / 2, (fast(n) ? clamp(h, 0, .72) - .3 : h - .3) * 1.35]); }
  const flash = done >= 0 && !fast(done) ? clamp(1 - (f - GAMES[done].land) / 14) : 0, spread = (f - at(RISE)) * 5.2;
  let old = false; if (spread > 0) stage.says(PAST.map((p) => p[3].split("|")[0]).join(" "), () => { old = true; });
  for (let j = Math.max(0, -Y0); j < H; j++) {
    const wy = Y0 + j;
    for (let i = 0; i < W; i++) {
      const wx = X0 + i; if (wx >= CLIFF) break;
      const g = grid(wx, wy), inside = wx >= 0 && wx < PIT && wy < DEEP;
      if (inside && wy >= top) continue;
      const kind = wx < LEFT || wy >= TALL ? 11 : ground[wy * WIDE + wx - LEFT];
      const edge = wx < 0 ? -wx : wx >= PIT ? wx - PIT + 1 : 0;
      // Daylight comes in at the top of the hole and a little way into the soil.
      let day = inside ? 1.9 * Math.exp(-wy / 34) : edge < 3 && wy < DEEP ? 1.6 * Math.exp(-wy / 60) : 0, warm = 0;
      for (const [y, h] of hot) { const dx = inside ? 0 : edge, dy = wy - y; warm = Math.max(warm, h * Math.max(0, 1 - Math.hypot(dx * 1.3, dy) / 84) ** 1.7); }
      warm *= 1.05 + .5 * flash;
      let v;
      if (inside) v = .2 + (kind >= 12 ? .35 : 0) + day;
      else if (kind >= 10) v = kind === 10 ? .35 : .85 + (kind - 11) * .28;
      else {
        // Older tries: dark as rock, until the light gets to them.
        const near = spread > 0 ? clamp((spread - Math.abs(wx - PIT / 2) - wy * .4) / 60) : 0, front = near * (1 - near) * 4;
        v = kind === 0 ? .3 : kind === 3 ? 1.35 : kind === 2 && old ? near === 1 ? wy < 132 ? 6 : 5 : 1 + 4.3 * near : 1 + .5 * near;
        warm += front * (kind === 2 ? 1.1 : .55);
      }
      if (edge && wy < DEEP && edge < 3) v += edge === 1 ? 1.1 : .4;
      if (wx > CLIFF - 5) v += (5 - CLIFF + wx) * .45;
      v += day; if (!inside && kind >= 10) v -= clamp(wy / 420) * .5;
      if (warm > .1 + g * .32) px[j * W + i] = clamp(8 + Math.floor(warm * 2.6 + v * .5 + g * .9), 8, 13);
      else px[j * W + i] = clamp(Math.floor(v + g * .95), 0, 7);
    }
  }
  // Soil and grass over everything but the hole.
  for (let i = 0; i < W; i++) {
    const wx = X0 + i, floor = wx >= 0 && wx < PIT; if (wx >= CLIFF || floor) continue;
    const lip = 3 + Math.floor(noise(wx / 5, 21) * 4), wind = Math.sin(f / 22 + wx / 17) * 1.2;
    for (let y = 0; y < lip; y++) dot(wx, y, y === 0 ? 7 : y === 1 ? 6 : y < lip - 1 ? 5 : 4);
    const tall = hash(wx, 77) > .62 ? 1 + Math.floor(hash(wx, 78) * 4) : 0;
    for (let y = 1; y <= tall; y++) dot(wx + (y > 2 ? Math.round(wind) : 0), -y, y === tall ? 6 : 5);
  }
}
function floors(f, done) {
  for (let n = 0; n <= done; n++) {
    const { width, high, out, top } = FLOOR[n]; if (top > Y0 + H || top + high < Y0) continue;
    const age = f - GAMES[n].land, h = heat(n, f), from = GAMES[n].path.at(-1).x, open = age < 9 ? 6 + 100 * (1 - (1 - age / 9) ** 3) : 999, lift = age < 4 ? 2 : age < 7 ? 1 : 0;
    const body = age < 8 && !fast(n) ? 12 : age < 16 ? 11 : h > .6 ? 10 : 9, rush = f ? Math.abs(VIEW[f][1] - VIEW[f - 1][1]) : 0, ink = rush > 3 ? 11 : rush > 1.4 ? 12 : age < 26 ? 15 : h > .62 ? 14 : 13; // when the camera rushes past, letters are only a smear
    const lay = (which) => { for (let j = 0; j < high; j++) for (let i = 0; i < width; i++) {
      if (Math.abs(i - from) > open) continue; const kind = out[j * width + i], g = grid(i, j + top);
      if ((kind === 2) !== which) continue;
      dot(i, top + j - lift, kind === 2 ? ink : kind === 0 ? 8 : kind === 3 ? (h > .7 ? 13 : 11) : j > high - 4 && g > .5 ? body - 1 : body);
    } };
    lay(false); stage.says(TRIES[n].says, () => lay(true));
  }
}
function sparks(f, done) {
  for (let n = Math.max(0, done - 3); n <= done; n++) {
    const age = f - GAMES[n].land, { x, y } = GAMES[n].path.at(-1); if (age > 50) continue;
    if (age < 20) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .4, r = 26 * (1 - (1 - age / 20) ** 2), big = age < 9 ? 2 : age < 15 ? 1 : 0; for (let u = -big; u <= big; u++) for (let v = -big; v <= big; v++) if (u * u + v * v <= big * big + .5) dot(x + Math.cos(a) * r + u, y - 8 + Math.sin(a) * r * .8 + v, age < 5 ? 15 : 12); }
    for (let i = 0; i < 12; i++) { const life = 20 + hash(i, n) * 30; if (age > life) continue; dot(hash(i, n + 50) * PIT + Math.sin(age / 6 + i) * 2, y - 11 - age * (.3 + hash(n, i) * .9), age > life * .6 ? 11 : 13); }
  }
}
const BIRD = { sit: ["..WWW...", ".WWKWS..", ".WWWW...", "WWGWWW..", ".GGWW...", "...K...."], look: ["..WWW...", "SWKWW...", ".WWWW...", "WWGWWW..", ".GGWW...", "...K...."], up: ["GG......", ".GWW.WW.", "..WWWWKS", "...WWW.."], down: ["......WW.", ".WWWWWWKS", "..GWWW...", ".GG......"] };
function bird(f) {
  const x = -26, y = -29, near = GAMES.findLast((g) => f >= g.start && f <= g.land); const s = f >= at(WALKS) ? him(f).s : near?.path[f - near.start]; const hop = near && f - near.land > -4 && f - near.land < 4; put(s && s.x > x ? BIRD.sit : BIRD.look, x, y - (hop ? 1 : 0), { rim: 2 });
}
// It has come along to the last sign, and is the first to go.
function lastBird(f) {
  const from = WALK.on + 60, off = at(GOES + 3.4), sx = CLIFF - 22, sy = -29;
  if (f < from) return bird(f);
  const go = clamp((f - from) / 90), far = Math.max(0, Math.min(f, STOP) - off);
  if (go < 1) return put(BIRD[f % 12 < 6 ? "up" : "down"], mix(-26, sx, smooth(go)), sy - 40 * Math.sin(go * 3.1416) + 2, { rim: 2 });
  if (!far) return put(f % 90 < 50 ? BIRD.look : BIRD.sit, sx, sy, { rim: 2 });
  put(BIRD[f >= STOP || Math.floor(f / 6) % 2 ? "up" : "down"], sx + far * .62, sy - 46 * (1 - Math.exp(-far / 40)) - Math.sin(far / 14) * 4, { rim: 2 });
}
function signs(f) {
  SIGNS.forEach(([x, name, passed]) => {
    const cols = word(name), w = cols.length + 8, left = x - w + 4; if (left > X0 + W || x + 60 < X0) return;
    const done = passed || name === THIS && f > WALK.on + 90;
    box(x - w / 2 + 2, -14, 2, 14, 3); box(x - w / 2 + 4, -14, 1, 14, 2);
    box(left, -25, w, 12, 3); box(left, -26, w, 11, 21); box(left, -16, w, 1, 7);
    stage.says(name, () => print(cols, left + 4, -24, 1, 1));
    if (done) { const up = passed ? 1 : clamp((f - WALK.on - 90) / 8); const h = Math.round(10 * up); box(left + w - 3, -26 - h, 1, h, 3); if (h > 6) box(left + w - 10, -26 - h, 7, 5, passed ? 6 : 12); }
  });
}
function dust(f) {
  for (let i = 0; i < 46; i++) { const deep = hash(i, 1) > .5 ? 1.15 : .7, u = ((hash(i, 2) * 960 + f * (.12 + .2 * hash(i, 3)) - X0 * deep) % 960 + 960) % 960, v = hash(i, 4) * 190 + Math.sin(f / 50 + i) * 6 - Math.max(0, H - 180) * .1, wy = Y0 + v; if (u < W && wy < -2) dot(X0 + u, wy, 22); }
}

// ---- One frame ----
const HUD = document.createElement("canvas"), small = document.createElement("canvas");
function show(target, zoom) {
  const image = new ImageData(W, H), data = new Uint32Array(image.data.buffer); for (let i = 0; i < px.length; i++) data[i] = RGB[px[i]];
  target.width = W; target.height = H; target.getContext("2d").putImageData(image, 0, 0);
  ctx.imageSmoothingEnabled = false; ctx.drawImage(target, 0, 0, W * zoom, H * zoom);
}
canvas.width = 1920; canvas.height = 1080;
function draw(real) {
  const f = Math.min(real, STOP), beat = f / BEAT, zoom = ZOOM.findLast(([b]) => beat >= b)[1];
  let [cx, cy] = VIEW[f];
  if (zoom < 6) { const wide = (6 - zoom) / 4; cx = mix(cx, OUT[0], wide ** .7); cy = mix(cy, OUT[1], wide ** 1.3); }
  const done = GAMES.findLastIndex((g) => f >= g.land), hit = done >= 0 ? f - GAMES[done].land : 99;
  if (hit < 6 && done < TRIES.length - 1 && !fast(done)) cy += [3, -2, 2, -1, 1, 0][hit];
  W = 1920 / zoom; H = 1080 / zoom; if (px.length !== W * H) px = new Uint8Array(W * H);
  X0 = Math.round(cx - W / 2); Y0 = Math.round(cy - H / 2);
  air(f, cx); dust(f);
  for (const { text, x, y, size, from, to, at: home } of SKY) if (beat >= from && beat < to) {
    const here = clamp(Math.min(beat - from, to - beat) / .8), left = home == null ? x : Math.round(x + cx - home);
    stage.says(text.join(" "), () => text.forEach((line, i) => print(word(line, true), left, y + i * size * 9.5 | 0, size, (a, b, u, v) => (a * size + u) * 7 % 16 + (b * size + v) * 11 % 16 < here * 31 ? 1 : null)));
  }
  signs(f); under(f, done); floors(f, done); lastBird(f);
  const pebble = f - GAMES[0].marks.look - 30 - 0; if (pebble > 0 && pebble < 60) { const y = -1 + .12 * pebble * pebble; if (y < DEEP) box(3 + pebble * .3, y, 2, 2, 6); }
  const walk = him(f);
  if (walk) hero(walk.s, f, WALK, walk.k);
  for (const g of GAMES) if (f >= g.start && f < g.land) {
    const k = f - g.start, s = g.path[k];
    if (g.n && k < 10) { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, r = 16 * (1 - k / 10); box(s.x + Math.cos(a) * r - 1, -8 + Math.sin(a) * r - 1, 2, 2, 12); } continue; }
    hero(s, f, g.path, k);
  }
  sparks(f, done);
  ctx.fillStyle = COLOURS[0]; ctx.fillRect(0, 0, 1920, 1080); show(small, zoom);
  // The counter, always the same size, on glass of its own.
  if (beat >= 6) {
    const n = walk ? (f > at(GOES + 4) ? 1 : TRIES.length + 1) : Math.min(TRIES.length, done + (hit > 8 ? 2 : 1)), a = word("TRY"), b = word(String(n), true);
    W = a.length + b.length + 13; H = 13; X0 = Y0 = 0; const keep = px; px = new Uint8Array(W * H).fill(0);
    stage.says(`TRY ${n}`, () => { print(a, 4, 3, 1, 7); print(b, a.length + 9, 3, 1, 14); });
    const image = new ImageData(W, H), data = new Uint32Array(image.data.buffer); px.forEach((c, i) => { data[i] = RGB[c]; });
    HUD.width = W; HUD.height = H; HUD.getContext("2d").putImageData(image, 0, 0); ctx.drawImage(HUD, 60, 942, W * 6, H * 6); px = keep;
  } else if (Math.floor(f / 24) % 2 === 0 || beat > 5) {
    const a = word("PRESS ANY KEY"); if (!(beat > 5 && Math.floor(f / 4) % 2)) stage.says("PRESS ANY KEY", () => { ctx.fillStyle = COLOURS[2]; a.forEach((c, i) => { for (let j = 0; j < 7; j++) if (c >> j & 1) ctx.fillRect(852 + i * 6, 282 + j * 6, 6, 6); }); });
  }
}
stage.draw((t) => draw(Math.round(t * 60)));
