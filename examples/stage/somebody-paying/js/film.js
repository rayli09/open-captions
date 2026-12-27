// ---------------------------------------------------------------- the film

const ink = inkwell(document.getElementById("film")), F = (n) => n / 24; // the times are frames: a beat has ten, so 144 a minute
const T = { cloud: 0, threads: F(50), plume: F(90), turn: F(180), streams: F(200), rivers: F(240), card: F(290), press: F(330), name: F(380), end: F(440) };
const sheet = (w = 1920, h = 1080) => { const c = Object.assign(document.createElement("canvas"), { width: w, height: h }); return [c, c.getContext("2d")]; };
const [words, w] = sheet(), [panel, k] = sheet();
const BOUGHT = ["coffee 4.20", "a tuba 1,150.00", "one banana 0.31", "wedding ring 2,400.00", "cat food 18.40", "a very small hat 8.00", "parking 3.00", "one sock 4.50", "haircut 28.00", "a kite 19.00", "piano lesson 35.00", "soup 7.90", "glue 3.30", "a ladder 89.00", "one stamp 1.20", "tulips 14.00"];

// Words come one by one, each on its frame: [text, frame, x, y, size]. Red is a word that the dust makes room for, green one that swims in it.
function say(list, t, till) { for (const [text, from, x, y, size] of list) { if (t < F(from) - .001 || t >= till) continue; const p = clamp((t - F(from)) / .125); w.font = `600 ${size}px Say`; w.textAlign = "left"; w.letterSpacing = `${-size * .032}px`; w.fillStyle = "#f00"; stage.says(text, () => w.fillText(text, x + 26 * (1 - out3(p)), y)); } }
function tag(text, x, y, size, show = 1) { w.font = `500 ${size}px Tag`; w.textAlign = "left"; w.letterSpacing = "0px"; w.fillStyle = `rgb(0 255 0 / ${show})`; w.fillText(text, x, y); }

const HELD = 61;
function screen(t) {
  k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, 1920, 1080); const open = 1, x = 1040, y = 190, W = 700, H = 690, n = Math.min(HELD, Math.max(0, Math.floor((t - T.press) * 48))), held = t >= T.press; push = t < F(310) ? 1 + .015 * (t - T.card) / F(20) : 1 + .02 * (t - T.press) / F(22); k.save(); // the camera cuts to the card, back, and to the card again
  if (t < F(310)) { k.translate(960, 40); k.scale(1.95 * push, 1.95 * push); k.translate(-x - W / 2, -y); } else if (held && t < F(352)) { k.translate(960, 1040); k.scale(1.75 * push, 1.75 * push); k.translate(-x - W / 2, -y - H); }
 
  k.fillStyle = "#eceae4"; k.beginPath(); k.roundRect(x, y, W, H, 26); k.fill(); const text = (s, X, Y, size, { weight = 500, face = "Say", ink = "#0a0b12", align = "left" } = {}) => { k.font = `${weight} ${size}px ${face}`; k.letterSpacing = face === "Say" ? `${-size * .024}px` : "0px"; k.textAlign = align; k.fillStyle = ink; stage.says(s, () => k.fillText(s, X, Y)); };
  text("Otherwise", x + 42, y + 68, 32, { weight: 700 }); text("02:14:07", x + W - 42, y + 66, 21, { face: "Tag", ink: "#6b6b70", align: "right" }); text("One phone,", x + 40, y + 160, 66, { weight: 600 }); text("61 cards.", x + 40, y + 226, 66, { weight: 600 });
  for (let i = 0; i < HELD; i++) { const c = i % 13, r = Math.floor(i / 13), X = x + 42 + c * 47.8, Y = y + 270 + r * 44, on = i < n; k.fillStyle = on ? "#0a0b12" : "#c9c7c0"; k.beginPath(); k.roundRect(X, Y, 40, 28, 5); k.fill(); k.fillStyle = on ? "#eceae4" : "#8f8d88"; k.fillRect(X, Y + 7, 40, 5); }
  const down = t > T.press - .09 && t < T.press + .05, by = y + 540; k.fillStyle = "#0a0b12"; k.beginPath(); k.roundRect(x + 42 + (down ? 5 : 0), by + (down ? 4 : 0), W - 84 - (down ? 10 : 0), 106 - (down ? 8 : 0), 16); k.fill(); text(!held ? "Hold them all" : n < HELD ? `Holding ${n}` : "All 61 held", x + W / 2, by + 67, 40, { weight: 600, ink: "#eceae4", align: "center" });
  const go = ease((t - F(308)) / F(16)), away = ease((t - T.press - .35) / .5), cx = mix(1850, x + W * .62, go) + away * 260, cy = mix(980, by + 66, go) + away * 300; if (go > 0 && away < 1) { k.translate(cx, cy); k.scale(down ? 1.7 : 2, down ? 1.7 : 2); k.beginPath(); for (const [a, b] of [[0, 0], [0, 23], [5.4, 18], [9, 26], [12.6, 24.4], [9.2, 16.6], [16.4, 16.2]]) k.lineTo(a, b); k.closePath(); k.fillStyle = "#0a0b12"; k.strokeStyle = "#fff"; k.lineWidth = 2.4; k.lineJoin = "round"; k.stroke(); k.fill(); } k.restore();
}
function name() { const [c, x] = sheet(); x.font = "700 330px Say"; x.letterSpacing = "-13px"; x.textAlign = "center"; x.fillText("Otherwise", 953, 610); const d = x.getImageData(0, 0, 1920, 1080).data, spots = []; for (let i = 0; i < 1920 * 1080; i++) if (d[i * 4 + 3] > 127) spots.push(i); const all = new Float32Array(256 * 360 * 2); let seed = 7; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 256 * 360; i++) { const s = spots[Math.floor(random() * spots.length)]; all[i * 2] = s % 1920 + random(); all[i * 2 + 1] = Math.floor(s / 1920) + random(); } return all; }
const ready = Promise.all(["600 100px Say", "700 100px Say", "500 100px Say", "500 40px Tag"].map((f) => document.fonts.load(f))).then(() => ink.letters(name()));

const START = [T.cloud, T.threads, T.plume, T.turn, T.streams, T.rivers, T.name], DOT = [555, 411];
stage.draw(async (t) => {
  await ready; const shot = START.filter((c) => t >= c - .001).length, s = t - START[shot - 1], frame = Math.round(t * stage.fps), base = { shot, s, frame, A: DOT, B: [0, 0], wordsOn: 1 }; w.clearRect(0, 0, 1920, 1080); let look;
  if (shot === 1) { say([["Every speck", 7, 960, 760, 150], ["is somebody paying.", 20, 960, 900, 92]], t, T.threads); look = { side: -1 }; }
  else if (shot === 2) { say([["They all say", 53, 900, 820, 104], ["“it’s me.”", 65, 900, 968, 150]], t, T.plume); look = { A: [mix(300, 380, ease(s / 1.6)), mix(242, 258, ease(s / 1.6))], B: [mix(2150, 1575, out3(s / 1.5)), mix(970, 830, out3(s / 1.5))], specks: [[60000, 0], [5000, 1]], core: 20 * (1 - ease((s - 1) / .4)), side: s < .6 ? 1 : -1 }; }
  else if (shot === 3) { say([["One of them", 95, 1000, 180, 130], ["is lying.", 105, 1000, 310, 130]], t, F(150)); say([["1.00", 165, 625, 434, 96], ["one sticker", 170, 625, 502, 56]], t, T.turn); look = { core: mix(7, 23, ease((s - 1.6) / 1.5)) + 3 * Math.sin(s * 20) * Math.exp(-Math.abs(s - 3.2) * 4), side: 1 }; }
  else if (shot === 4) { look = { core: s < .2 ? 14 : 0, side: -1 }; }
  else if (shot === 5) { say([["A thief,", 206, 190, 190, 130], ["trying your card.", 216, 190, 310, 104]], t, T.rivers); [[0, 1160, .30, 34], [2, 1120, .62, 46], [6, 1420, .02, 40], [4, 1050, .92, 38], [7, 1330, .44, 54]].forEach(([i, x, y, size]) => tag(BOUGHT[i], x + 260 * s * size / 46, 90 + 1000 * y + 330 * (s - .8) * size / 46, size, clamp((s - .35) / .1))); look = { specks: [[90000, 2]], side: -1 }; }
  else if (shot === 6) { say([["And 61 others.", 246, 960, 190, 116]], t, T.card); const held = t - T.press; if (t >= T.card) screen(t); say([["61 people", 352, 190, 210, 120], ["can sleep.", 361, 190, 330, 120]], t, T.name); look = { side: -1, cardOn: t >= T.card ? 1 : 0, gone: held > 0 ? held * .85 : 0 }; if (t >= T.card) ink.card(panel); }
  else { const show = ease((s - .75) / .12); w.font = "500 58px Say"; w.textAlign = "center"; w.letterSpacing = "-1.4px"; w.fillStyle = `rgb(255 0 0 / ${show})`; if (show > 0) stage.says("Finds the payment that isn’t you.", () => w.fillText("Finds the payment that isn’t you.", 960, 770)); look = { specks: [[92160, 3]], grow: clamp((s + .06) / .75), side: -1 }; }
  ink.words(words); ink.draw({ ...base, ...look });
});
