// ---------------------------------------------------------------- the film

const film = dust(document.getElementById("film"));
const T = { cloud: 0, tags: 3.7, threads: 8.0, plume: 11.8, point: 15.9, flip: 18.9, web: 20.3, card: 22.6, press: 25.4, calm: 27.6, name: 30.6, end: 35.5 };
const O = [712, 566]; // where everything goes in and comes out
const sheet = (w = 1920, h = 1080) => { const c = Object.assign(document.createElement("canvas"), { width: w, height: h }); return [c, c.getContext("2d")]; };
const [words, w] = sheet(), [panel, k] = sheet();

// What people are buying. Each speck is one of these.
const BOUGHT = ["coffee 4.20", "one banana 0.31", "socks 9.00", "wedding ring 2,400.00", "bus ticket 2.10", "umbrella 12.50", "cat food 18.40", "a tuba 1,150.00", "parking 3.00", "tulips 14.00", "coffee 4.20", "nails, 200 6.80", "piano lesson 35.00", "one stamp 1.20", "haircut 28.00", "soup 7.90", "a ladder 89.00", "rent 940.00", "chewing gum 1.10", "two pears 1.60", "a tent 210.00", "coffee 4.20", "light bulb 5.40", "goggles 16.00", "birthday cake 32.00", "train to Porto 27.50", "one sock 4.50", "glue 3.30", "a kite 19.00", "toothpaste 2.80", "new tyres 312.00", "a very small hat 8.00"];
const [tags, g] = sheet(1024, 64 * BOUGHT.length);

function say(lines, x, y, size, { align = "center", weight = 500, gap = 1.12, show = 1, face = "Say" } = {}) {
  w.font = `${weight} ${size}px ${face}`; w.textAlign = align; w.textBaseline = "alphabetic"; w.letterSpacing = `${face === "Say" ? -size * .028 : 0}px`; w.fillStyle = `rgb(255 255 255 / ${show})`;
  lines.forEach((line, i) => stage.says(line, () => w.fillText(line, x, y + i * size * gap)));
}
const during = (t, from, till, soft = .35) => ease((t - from) / soft) * (1 - ease((t - till + soft) / soft));

// The one thing with a screen: small, plain, and opened out of the point itself.
const CARD = { x: 1010, y: 318, w: 610, h: 500 }, BUTTON = [CARD.x + 40, CARD.y + 366, 530, 92];
function screen(t) {
  k.clearRect(0, 0, 1920, 1080); const open = out3((t - T.card) / .45); if (open <= 0) return; const c = CARD, held = t >= T.press, down = t > T.press - .08 && t < T.press + .12;
  k.save(); k.globalAlpha = clamp(open * 1.6); k.strokeStyle = "#e8e8e4"; k.lineWidth = 2; k.beginPath(); k.moveTo(O[0] + 26, O[1]); k.lineTo(mix(O[0] + 26, c.x, open), O[1]); k.stroke();
  k.translate(c.x, O[1]); k.scale(open, open); k.translate(-c.x, -O[1]); k.fillStyle = "#eceae4"; k.beginPath(); k.roundRect(c.x, c.y, c.w, c.h, 22); k.fill();
  const text = (s, x, y, size, { weight = 500, face = "Say", ink = "#0a0b12", align = "left" } = {}) => { k.font = `${weight} ${size}px ${face}`; k.letterSpacing = face === "Say" ? `${-size * .022}px` : "0px"; k.textAlign = align; k.fillStyle = ink; stage.says(s, () => k.fillText(s, x, y)); };
  text("Otherwise", c.x + 40, c.y + 62, 27, { weight: 700 }); text("02:14:07", c.x + c.w - 40, c.y + 61, 19, { face: "Tag", ink: "#6b6b70", align: "right" }); k.fillStyle = "#0a0b12"; k.fillRect(c.x + 40, c.y + 88, c.w - 80, 2);
  text("1.00", c.x + 36, c.y + 196, 108, { weight: 600 }); text("one sticker", c.x + 290, c.y + 194, 40);
  text("Same phone, 61 cards, 4 minutes.", c.x + 40, c.y + 262, 30); text("None of them is his.", c.x + 40, c.y + 304, 30);
  const [x, y, W, H] = BUTTON; k.fillStyle = held ? "#0a0b12" : down ? "#2b2c36" : "#0a0b12"; k.beginPath(); k.roundRect(x + (down ? 4 : 0), y + (down ? 3 : 0), W - (down ? 8 : 0), H - (down ? 6 : 0), 14); k.fill(); text(held ? "Held. 61 people can sleep." : "Hold it", x + W / 2, y + 58, 34, { weight: 600, ink: "#eceae4", align: "center" }); k.restore();
  // The hand that presses.
  const go = ease((t - T.card - 1.3) / 1.2), away = ease((t - T.press - .5) / .7), X = mix(1760, x + W * .66, go) + away * 240, Y = mix(1010, y + H * .62, go) + away * 260 + Math.sin(go * 3.14) * -40; if (go > 0 && away < 1) { k.save(); k.translate(X, Y); k.scale(down ? 1.55 : 1.75, down ? 1.55 : 1.75); k.beginPath(); for (const [a, b] of [[0, 0], [0, 23], [5.4, 18], [9, 26], [12.6, 24.4], [9.2, 16.6], [16.4, 16.2]]) k.lineTo(a, b); k.closePath(); k.fillStyle = "#0a0b12"; k.strokeStyle = "#fff"; k.lineWidth = 2; k.lineJoin = "round"; k.stroke(); k.fill(); k.restore(); }
}

function name() { // every speck gets a place in a letter
  const [c, x] = sheet(); x.font = "700 300px Say"; x.letterSpacing = "-11px"; x.textAlign = "center"; x.fillText("Otherwise", 954, 600); const d = x.getImageData(0, 0, 1920, 1080).data, spots = []; for (let i = 0; i < 1920 * 1080; i++) if (d[i * 4 + 3] > 127) spots.push(i);
  const all = new Float32Array(256 * 300 * 2); let seed = 7; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 256 * 300; i++) { const s = spots[Math.floor(random() * spots.length)]; all[i * 2] = s % 1920 + random(); all[i * 2 + 1] = Math.floor(s / 1920) + random(); } return all;
}

const ready = Promise.all(["500 100px Say", "700 100px Say", "600 100px Say", "500 40px Tag"].map((f) => document.fonts.load(f))).then(() => {
  g.fillStyle = "#fff"; g.textBaseline = "middle"; g.textAlign = "center"; g.font = "500 44px Tag"; BOUGHT.forEach((s, i) => g.fillText(s, 512, i * 64 + 34)); film.tags(tags); film.letters(name());
});

stage.draw(async (t) => {
  await ready; const frame = Math.round(t * stage.fps); w.clearRect(0, 0, 1920, 1080); const base = { frame, t, dot_: O };
  const print = (look) => { film.words(words); film.draw({ ...base, wordsOn: 1, ...look }); };

  if (t < T.tags + .9) { // a cloud comes in, and we go into it
    const into = ease((t - T.tags + .9) / 1.8); say(["Every speck is somebody", "paying for something."], 960, 505, 104, { show: during(t, .9, T.tags - .1) });
    return print({ level: mix(-.75, .50, out3(t / 2.6)) - into * 1.5, slope: mix(1.3, .35, ease(t / 3)), drift: t * .11, big: 900 * (1 + into * 2.4), specks: [[26000, { kind: 0, t }]], tags: into > 0 ? [[850, { t, zoom: .085, sharp: 620, rows: BOUGHT.length }]] : [], gain: 1.6 * Math.max(.25, into) });
  }
  if (t < T.threads) return print({ level: -1.2, specks: [[26000, { kind: 0, t }]], tags: [[850, { t, zoom: .085, sharp: 620, rows: BOUGHT.length }]], gain: 1.7 });
  if (t < T.plume) { // threads: black where the mass is white, white where it is black
    const s = t - T.threads; say(["Each of them says:", "“It’s me.”"], 990, 800, 100, { align: "left", show: during(t, T.threads + .5, T.plume - .1) });
    return print({ level: .95 - s * .10, slope: -1.35, drift: 3 + t * .06, specks: [[26000, { kind: 1, t, grow: out3(s / 1.6) * 1.5 }]], gain: 2.4, side: 1 });
  }
  if (t < T.point) { const s = t - T.plume; say(["One of them", "is lying."], 1180, 800, 104, { align: "left", show: during(t, T.plume + .7, T.point - .9) });
    return print({ level: mix(.57, 1.9, ease(s / 2.6)), slope: -1.35 * (1 - ease(s / 2.6)), drift: 3 + t * .06 + s * s * .02, solid: ease((s - 1.8) / 1.2), specks: [[70000, { kind: 2, t: s }], ...(s < .8 ? [[26000, { kind: 1, t, grow: 1.5 * (1 - ease(s / .8)) }]] : [])], gain: mix(1.2, 2.6, ease((s - 1) / 1.5)), side: 1, core: mix(0, 13, ease((s - 1.2) / 2)), coreInk: 0 }); }
  if (t < T.flip) { const s = t - T.point; say(["1.00  one sticker"], O[0] + 44, O[1] + 12, 36, { align: "left", face: "Tag", show: ease((s - .5) / .15) }); say(["A thief, trying out your card."], O[0] + 42, O[1] + 88, 60, { align: "left", show: ease((s - 1.25) / .2) });
    return print({ solid: 1, specks: [[70000, { kind: 2, t: s + T.point - T.plume }]], gain: 2.6, core: 13 + 1.2 * Math.sin(s * 9) * Math.exp(-s), coreInk: 0 }); }
  if (t < T.calm) { // the picture turns over, and the point opens
    const s = t - T.flip, grown = clamp((t - T.web + .5) / 1.3) * 1.5, gone = Math.max(0, (t - T.press) * 1.1); say(["And 61 others."], 1180, 250, 104, { align: "left", show: during(t, T.web + .2, T.card - .1) * 1 }); screen(t); film.card(panel);
    return print({ level: -1.2, solid: 0, core: s < .16 ? 13 : mix(20, 15, ease(s)), coreInk: 1, cardOn: t >= T.card ? 1 : 0, gain: 2.3, specks: [[30000, { kind: 3, t: s - .16 }], ...(grown > 0 ? [[90000, { kind: 4, t, grow: grown, gone }]] : [])] });
  }
  if (t < T.name) { say(["Nobody else had to wait."], 960, 575, 104, { show: during(t, T.calm + .6, T.name - .1) });
    return print({ level: -1.2, specks: [[26000, { kind: 0, t }]], tags: [[850, { t: t + 40, zoom: .05, sharp: 700, rows: BOUGHT.length }]], gain: 1.7 * ease((t - T.calm) / .4) * (1 - .55 * during(t, T.calm + .4, T.name)) }); }
  const s = t - T.name; say(["Finds the payment that isn’t you."], 960, 760, 54, { show: ease((s - 2.0) / .4) });
  print({ level: -1.2, gain: mix(.9, 2.6, ease((s - .6) / 1.4)), specks: [[76800, { kind: 5, t, grow: clamp(s / 1.9) }]] });
});
