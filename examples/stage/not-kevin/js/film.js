// He lost one cat, so every line is a missing-cat poster. Each has a hole, and the animal that was brought looks through it.
const CUTS = [0, 1.167, 4.25, 6.167, 8.083, 9.292, 10.542, 11.458, 14, 16.667, 17.333, 18.208, 19.625, 20.833, 21.833, 23.083, 26.417, 27.917, 31.708, 99];
const INK = "#15130f", RED = "#d8202a", WHITE = "#fbfaf5", PINK = "#ff9dbb", YELLOW = "#ffe14d", GREEN = "#a6e87c", BLUE = "#8fd3f4";
const g = document.querySelector("#wall").getContext("2d");
const clamp = (x) => Math.min(1, Math.max(0, x)), out = (x) => 1 - (1 - clamp(x)) ** 3, mix = (a, b, k) => a + (b - a) * k;
const rnd = (n) => { const x = Math.sin(n * 91.7 + 3.1) * 43758.5453; return x - Math.floor(x); };
let rides, paper, kevin, post, ui = [], T = 0;
// A line of letters as wide as the sheet and as tall as asked. font: copier (Anton), typed or pen.
function line(text, x, y, w, h, ink = INK, font = "Anton", stretch = true) {
  g.save(); g.font = `200px ${font}`; const m = g.measureText(text), cap = font === "Anton" ? 172 : font === "Pen" ? 150 : 124, l = m.actualBoundingBoxLeft, wide = l + m.actualBoundingBoxRight;
  const sy = h / cap, sx = stretch ? w / wide : Math.min(sy, w / wide); g.translate(x, y + h); g.scale(sx, stretch ? sy : sx); g.fillStyle = ink; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillText(text, l, 0); g.restore(); return wide * sx;
}
// Where a thing in the room is now, from the measured track.
const ride = (name, t) => { const r = rides[name]; if (!r) return [1, 0, 0, 0]; return r.m[Math.min(r.m.length - 1, Math.max(0, Math.round(t * 24) - r.at))]; };
function lay(name, t, from, cx, cy, tilt, body, seed = 1, hit = .13) {
  const e = out((t - from + 1 / 24) / hit), [a, b, x, y] = name ? ride(name, t) : [1, 0, 0, 0];
  g.save(); g.transform(a, b, -b, a, x, y); g.translate(cx, cy); g.rotate((tilt + (1 - e) * (rnd(seed) > .5 ? 9 : -9)) * Math.PI / 180); const z = mix(1.5, 1, e); g.scale(z, z); g.globalAlpha = clamp(e * 2.5); body(); g.restore();
}
function sheet(x, y, w, h, colour, hole) {
  g.save(); const p = new Path2D(); p.rect(x, y, w, h); if (hole) p.rect(...hole);
  g.shadowColor = "#000000a0"; g.shadowBlur = 26; g.shadowOffsetX = 5; g.shadowOffsetY = 11; g.fillStyle = colour; g.fill(p, "evenodd"); g.shadowColor = "transparent";
  g.clip(p, "evenodd"); g.globalCompositeOperation = "multiply"; g.globalAlpha *= .75; g.drawImage(paper, x - 20, y - 20, Math.max(w + 40, 500), Math.max(h + 40, 700)); g.restore();
}
function tape(x, y, turn, w = 120) { g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = "#e9dfb8b0"; g.fillRect(-w / 2, -21, w, 42); g.fillStyle = "#ffffff30"; g.fillRect(-w / 2, -21, w, 12); g.restore(); }
const says = (rows) => stage.says(rows.join(" "));
// A poster around an animal: hole [x0, y0, x1, y1] in the picture, rows above and below, each [when, text, height, ink?, font?].
function around(t, from, name, [x0, y0, x1, y1], { up = [], down = [], colour = WHITE, tilt = 0, pad = 30, side = 0, right = 0, stamp, seed = 1 }) {
  if (t < from - .001) return; const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, sum = (r) => r.reduce((s, q) => s + q[2] + 20, r.length ? 22 : 0), U = Math.max(pad, sum(up)), D = Math.max(pad, sum(down));
  lay(name, t, from, cx, cy, tilt, () => {
    const l = x0 - cx - pad - side, w = x1 - x0 + 2 * pad + side + right, top = y0 - cy - U; sheet(l, top, w, y1 - y0 + U + D, colour, [x0 - cx, y0 - cy, x1 - x0, y1 - y0]);
    g.strokeStyle = INK; g.lineWidth = 5; g.strokeRect(x0 - cx, y0 - cy, x1 - x0, y1 - y0);
    let y = top + 22; for (const [at, s, h, ink, font] of up) { if (t >= at - .02) line(s, l + 26, y, w - 52, h, ink, font); y += h + 20; }
    y = y1 - cy + 22; for (const [at, s, h, ink, font] of down) { if (t >= at - .02) line(s, l + 26, y, w - 52, h, ink, font); y += h + 20; }
    tape(l + 8, top + 8, -.7); tape(l + w - 8, top + 8, .7);
    if (stamp && t >= stamp[0] - .02) rubber(stamp[1], stamp[2] ?? 0, stamp[3] ?? 0, stamp[4] ?? w * .98, stamp[5] ?? 110, t - stamp[0], stamp[6] ?? -14);
  }, seed); says([...up, ...down].filter(([at]) => t >= at - .02).map((r) => r[1]).concat(stamp && t >= stamp[0] ? [stamp[1]] : []));
}
// A rubber stamp: red, pressed unevenly.
function rubber(text, cx, cy, w, h, age, turn) {
  g.save(); const e = out((age + 1 / 24) / .12), z = mix(1.7, 1, e); g.translate(cx, cy); g.rotate(turn * Math.PI / 180); g.scale(z, z); g.globalAlpha = .94 * clamp(e * 2); g.fillStyle = "#fff8f0e0"; g.fillRect(-w / 2, -h / 2 - 22, w, h + 44); g.lineWidth = 11; g.strokeStyle = RED; g.strokeRect(-w / 2 + 8, -h / 2 - 14, w - 16, h + 28); line(text, -w / 2 + 34, -h / 2 + 4, w - 68, h - 8, RED);
  g.fillStyle = "#fff8f0"; for (let i = 0; i < 70; i++) { g.globalAlpha = .5 * rnd(i); g.beginPath(); g.arc((rnd(i * 3) - .5) * w, (rnd(i * 7) - .5) * h, 1 + 4 * rnd(i * 5), 0, 7); g.fill(); } g.restore();
}
// A strip of paper with a few words.
function strip(t, from, text, x, y, w, h, tilt = 0, colour = WHITE, ink = INK) {
  if (t < from - .02) return; lay(null, t, from, x + w / 2, y + h / 2, tilt, () => { sheet(-w / 2, -h / 2, w, h, colour); line(text, -w / 2 + 24, -h / 2 + 20, w - 48, h - 40, ink); }, from * 7, .11); stage.says(text);
}
function bar(name, t, from, x0, y0, x1, y1) { if (t < from - .001) return; const [a, b, x, y] = ride(name, t), e = out((t - from + 1 / 24) / .12); g.save(); g.transform(a, b, -b, a, x, y); g.fillStyle = "#0a0908"; g.fillRect(x0, y0, (x1 - x0) * e, y1 - y0); g.restore(); }

stage.draw(async (t) => {
  if (!rides) {
    const pic = async (s) => { const i = new Image(); i.src = "assets/" + s; await i.decode(); return i; };
    await Promise.all(["Anton", "Typed", "Pen"].map((f) => document.fonts.load(`40px ${f}`))); [paper, kevin, post] = await Promise.all(["paper.jpg", "kevin.jpg", "post.jpg"].map(pic)); for (let n = 0; n < 39; n++) ui.push(await pic(`ui/${n}.jpg`)); rides = await (await fetch("assets/track.json")).json();
  }
  const k = CUTS.findLastIndex((c) => t >= c - .001), A = CUTS[k], into = t - A; let real = false;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920);
  // A big sheet or stamp knocks the camera a little.
  const hits = [.26, 2.4, 6.98, 9.38, 17.48, 22.54, 24.48, 30.98].reduce((s, h) => t >= h ? s + Math.exp(-(t - h) * 14) : s, 0); g.translate(540, 960); g.scale(1 + .02 * hits, 1 + .02 * hits); g.translate(-540, -960);
  g.drawImage(stage.image("plate"), 0, 0, 1080, 1920);

  if (k === 0) around(t, -1, "o0", [560, 1055, 965, 1610], { up: [[-1, "THIS IS", 150]], down: [[.4, "MY CAT", 170]], tilt: 3, stamp: [.26, "NOT", 0, 190, 440, 190, -11] });
  if (k === 1 || k === 2) {
    // The poster he made: it is filled in as he tells it.
    const put = k === 2; lay(null, t, put ? 0 : 1.2, 262, 1465, -4, () => {
      sheet(-240, -430, 480, 880, YELLOW); if (t > 1.3) line("LOST", -205, -400, 410, 210); if (t > 1.6) line("THIS MORNING", -205, -172, 410, 62);
      const row = (at, name, v, y) => { g.font = "38px Typed"; g.fillStyle = INK; g.textAlign = "left"; g.fillText(name, -205, y); g.fillRect(-205, y + 16, 410, 3); if (t >= at) { g.save(); const e = out((t - at) * 9); g.beginPath(); g.rect(-40, y - 80, 260 * e, 110); g.clip(); line(v, -25, y - 52, 225, 56, "#1746c9", "Pen", false); g.restore(); } };
      if (!put) { row(2.4, "QTY", "one cat", 10); row(3.0, "COLOUR", "white", 120); row(3.8, "NAME", "KEVIN", 230); g.font = "30px Typed"; g.fillText("small, rude", -205, 330); }
      else { g.save(); const e = out((t - 4.7) * 8), z = mix(1.6, 1, e); if (t > 4.68) { g.globalAlpha = clamp(e * 2); g.scale(z, z); g.drawImage(kevin, 0, kevin.height * .12, kevin.width, kevin.width * 1.05, -205, -90, 410, 430); g.lineWidth = 6; g.strokeStyle = INK; g.strokeRect(-205, -90, 410, 430); } g.restore(); line("KEVIN", -205, 360, 410, 66); }
      tape(-240, -425, -.7); tape(240, -425, .7);
    }); stage.says(["LOST", "THIS MORNING", "one cat", "white", "KEVIN"].join(" "));
    if (put) { strip(t, 4.42, "SO I PUT HIS PICTURE UP", 60, 60, 960, 150, -1.5); strip(t, 5.24, "ON EVERY ACCOUNT", 330, 205, 690, 130, 2, BLUE);
      if (t > 5.3) { real = true; lay(null, t, 5.3, 735, 1390, 4, () => { sheet(-315, -300, 630, 600, WHITE); g.drawImage(post, 12, 12, 656, 584, -297, -262, 594, 529); tape(0, -300, .05, 170); }, 4); } }
  }
  if (k === 3) {
    // Five copies fly out behind the real screen.
    real = true; [[150, 1130, -14], [930, 1160, 12], [120, 1660, 9], [955, 1690, -10], [540, 1830, 3]].forEach(([x, y, a], i) => { const at = 7.02 + i * .18; if (t < at) return; const e = out((t - at + .04) * 5); g.save(); g.translate(mix(540, x, e), mix(1450, y, e)); g.rotate(a * e * Math.PI / 180); sheet(-125, -170, 250, 340, [YELLOW, PINK, GREEN, BLUE, WHITE][i]); line("LOST", -100, -152, 200, 80); g.drawImage(kevin, 0, kevin.height * .12, kevin.width, kevin.width * .9, -100, -58, 200, 180); line("KEVIN", -100, 130, 200, 28); g.restore(); });
    lay(null, t, 6.2, 540, 1440, -2, () => { sheet(-425, -285, 850, 570, WHITE); g.drawImage(ui[into < .4 ? 0 : into < .85 ? 22 : 38], 14, 14, 772, 472, -400, -252, 800, 489); tape(-400, -275, -.6); tape(400, -275, .6); }, 2);
    strip(t, 6.17, "I’VE GOT.", 60, 60, 420, 140, -2, BLUE); strip(t, 6.98, "ALL OF THEM", 440, 70, 580, 140, 2, YELLOW); strip(t, 7.5, "AT ONCE!", 400, 205, 560, 150, -2, PINK);
  }
  if (k === 4) { strip(t, 8.1, "AND PEOPLE", 50, 1090, 430, 130, -3); strip(t, 8.4, "HAVE BEEN", 70, 1220, 430, 130, 2); if (t > 8.6) lay(null, t, 8.62, 400, 1590, -5, () => { sheet(-330, -210, 660, 420, PINK); line("SO", -295, -180, 230, 150); g.fillStyle = RED; g.save(); g.translate(130, -100); g.scale(5.6, 5.6); g.beginPath(); g.moveTo(0, 14); g.bezierCurveTo(-26, -4, -14, -20, 0, -8); g.bezierCurveTo(14, -20, 26, -4, 0, 14); g.fill(); g.restore(); if (t > 8.88) line("KIND", -295, 0, 590, 180); tape(-320, -200, -.7); tape(320, -200, .7); }, 5); stage.says("SO KIND"); }
  if (k === 5) {
    around(t, 9.36, "g5", [650, 620, 800, 850], { up: [[9.36, "THEY", 100]], colour: BLUE, tilt: -5, side: 50, stamp: [9.9, "NOT KEVIN", 0, 75, 235, 46], seed: 2 });
    around(t, 9.52, "s5", [825, 800, 985, 915], { up: [[9.52, "KEEP", 84]], colour: GREEN, tilt: 4, right: 20, stamp: [10.02, "NOT KEVIN", 0, 40, 235, 46], seed: 3 });
    around(t, 9.7, "t5", [890, 1090, 1060, 1290], { up: [[9.7, "BRINGING", 76]], colour: PINK, tilt: -2, stamp: [10.14, "NOT KEVIN", 0, 60, 230, 46], seed: 4 });
    around(t, 9.86, "o5", [545, 1085, 840, 1610], { down: [[9.86, "ME", 90], [10.04, "CATS", 150]], tilt: 2, stamp: [10.26, "NOT KEVIN", 0, 140, 400, 90], seed: 5 });
  }
  if (k === 6) around(t, 10.56, "o6", [565, 1085, 960, 1600], { up: [[10.56, "THAT ONE’S", 120]], down: [[10.9, "A GIRL", 190, RED]], colour: PINK, tilt: -3 });
  if (k === 7) {
    around(t, 11.5, "t7", [800, 1085, 1050, 1300], { up: [[11.5, "THAT ONE’S GOT", 90], [11.94, "A COLLAR", 130]], colour: YELLOW, tilt: -2, side: 260, right: 0 });
    if (t > 12.22) { const [a, b, x, y] = ride("t7", t); g.save(); g.transform(a, b, -b, a, x, y); line("WITH", 540, 1130, 225, 120, RED); g.restore(); }
    // The strips you tear off, with the number that is on the collar.
    if (t > 12.2) { const [a, b, x, y] = ride("t7", t); g.save(); g.transform(a, b, -b, a, x, y); for (let i = 0; i < 6; i++) { const at = 12.24 + i * .11; if (t < at) continue; const torn = i === 2 && t > 13.18, f = torn ? t - 13.18 : 0; g.save(); g.translate(522 + i * 92 + f * -160, 1326 + f * f * 900 + f * 60); g.rotate((torn ? f * 2.2 : 0) + .05 * Math.sin(t * 5 + i) * out((t - at) * 6)); const l = 430 * out((t - at) * 7); sheet(-42, 0, 86, l, YELLOW); g.beginPath(); g.rect(-42, 0, 86, l); g.clip(); g.rotate(Math.PI / 2); line(i % 2 ? "PHONE NUMBER" : "SOMEBODY ELSE’S", 20, -28, 390, 56, i % 2 ? RED : INK); g.restore(); } g.restore(); stage.says("SOMEBODY ELSE’S PHONE NUMBER"); }
  }
  if (k === 8) around(t, 14.1, "s8", [600, 735, 960, 940], { up: [[14.1, "AND THE ONE", 90], [14.46, "IN THE SINK", 120]], down: [[14.9, "CAME ON THE TRAIN", 100], [15.56, "FROM LEEDS", 150, RED], [16.08, "WITH A MAN", 100]], colour: GREEN, tilt: 2, side: 200, right: 0 });
  if (k === 9) strip(t, 16.74, "AND I SAID,", 40, 1290, 470, 140, -3);
  if (k === 10) around(t, 0, "o10", [560, 1090, 1020, 1640], { up: [[16.74, "AND I SAID,", 120]], tilt: -2, stamp: [17.48, "THAT’S NOT KEVIN", -215, 60, 830, 200, -8] });
  if (k === 11 || k === 12) {
    strip(t, 18.22, "AND HE SAID, WELL,", 40, 1080, 460, 110, -3); if (t > 18.72) lay(null, t, 18.72, 330, 1520, 3, () => { sheet(-280, -290, 560, 620, WHITE); line("CAN HE STAY", -245, -255, 490, 130); if (t > 19.08) line("ANYWAY?", -245, -100, 490, 170); [["YES", -245], ["NO", 45]].forEach(([s, x]) => { g.lineWidth = 7; g.strokeStyle = INK; g.strokeRect(x, 125, 76, 76); line(s, x + 96, 130, s === "YES" ? 120 : 90, 66); });
      if (t > 20.0) { g.strokeStyle = "#1746c9"; g.lineWidth = 16; g.lineCap = "round"; g.lineJoin = "round"; const q = [[-232, 160], [-205, 196], [-140, 92]], e = clamp((t - 20) / .16); g.beginPath(); g.moveTo(...q[0]); const a = clamp(e * 3), b = clamp(e * 1.5 - .5); g.lineTo(mix(q[0][0], q[1][0], a), mix(q[0][1], q[1][1], a)); if (b) g.lineTo(mix(q[1][0], q[2][0], b), mix(q[1][1], q[2][1], b)); g.stroke(); }
      if (t > 20.1) line("oh no", -200, 232, 330, 64, "#1746c9", "Pen", false); tape(0, -290, .04, 170); }, 6); if (t > 18.72) stage.says("CAN HE STAY ANYWAY? YES NO oh no");
  }
  if (k === 13) around(t, 20.98, "r13", [548, 850, 780, 1330], { up: [[20.98, "IS THIS", 80]], down: [[21.36, "HIM?", 150]], colour: YELLOW, tilt: -3, pad: 34, side: 40 });
  if (k === 14) around(t, 22.1, "r14", [445, 790, 740, 1390], { up: [[22.1, "THAT’S A", 100]], tilt: 2, pad: 34, stamp: [22.54, "RABBIT", 0, 250, 470, 170, -9] });
  if (k === 15) around(t, 23.2, "r15", [492, 850, 745, 1390], { up: [[23.2, "WELL, HE CAME", 80]], down: [[24.08, "WHEN I CALLED", 90], [24.46, "KEVIN", 170, "#1746c9", "Pen"]], colour: PINK, tilt: 2, pad: 30, side: 0 });
  if (k === 16) around(t, 26.44, "r16", [550, 985, 905, 1625], { up: [[26.44, "SO I’VE GOT", 110]], down: [[27.02, "A RABBIT NOW", 150]], colour: GREEN, tilt: 3 });
  if (k === 17) {
    if (t > 28.7 && t < 30.4) { g.save(); g.translate(430, 330); g.rotate(-.1 + .04 * Math.sin(t * 9)); g.globalAlpha = clamp((30.4 - t) * 5); line("meow", 0, -70, 260 * out((t - 28.7) * 6), 74, WHITE, "Pen", false); g.restore(); stage.says("meow"); }
    around(t, 30.95, "k17", [90, 215, 390, 525], { up: [[30.95, "FOUND", 110]], down: [[30.98, "KEVIN.", 130, RED]], colour: YELLOW, tilt: -3, pad: 34 });
  }
  if (k === 18) {
    // Nobody can know, so it is blacked out: the poster, then everybody's eyes.
    const [A1, B1, C1] = [31.74, 32.5, 32.92]; if (t < 33.9) { strip(t, A1, "NOBODY CAN", 30, 1290, 460, 150, -2); strip(t, 32.72, "KNOW ABOUT", 30, 1440, 460, 150, 2); strip(t, 33.08, "THIS.", 30, 1590, 330, 150, -2, YELLOW, RED); }
    if (t < 32.42) around(t, 31, "k18", [90, 150, 390, 445], { up: [[31, "FOUND", 90]], down: [[31, "KEVIN.", 130, RED]], colour: YELLOW, tilt: -3, pad: 34 }); bar("k18", t, 32.42, 196, 226, 318, 268); bar("r18", t, 32.75, 560, 1300, 735, 1374); bar("m18", t, 33.5, 215, 755, 535, 835);
    if (t > 33.9) { lay(null, t, 33.9, 385, 1590, -2, () => { sheet(-340, -190, 680, 380, WHITE); line("PubNio", -300, -150, 600, 180); line("One post, every account.", -300, 70, 600, 66, RED); tape(-330, -180, -.7); tape(330, -180, .7); }, 9); stage.says("PubNio One post, every account."); }
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.font = "26px Typed"; g.textAlign = "left"; g.textBaseline = "alphabetic"; const lab = ["AI-generated people and animals", ...(real ? ["Real PubNio screen, test accounts, sped up"] : [])];
  lab.forEach((s, i) => { const y = 1901 - (lab.length - 1 - i) * 36, w = g.measureText(s).width; g.fillStyle = "#000c"; g.fillRect(20, y - 27, w + 24, 36); g.fillStyle = "#fff"; g.fillText(s, 32, y); });
});
