// ---------------------------------------------------------------- the film

const BEAT = 10 / 24, HUSH = 32 * BEAT, TYPE = HUSH + 1.0, PRESS = 19.5, OUT = 20.25; // seconds: silence, typing, the key, the door
const canvas = document.getElementById("film"), print = camera(canvas);

// Filmed pictures: a folder of frames each, 24 a second.
const CLIPS = { phone: 13, shoes: 20, eye: 28, pen: 20, keys: 28, printer: 8, notes: 1, enter: 33, door: 61, beach: 110, dog: 51, wall: 86 };
const file = (name, i) => `assets/pictures/${name}/${String(i).padStart(3, "0")}.webp`, kept = new Map();
async function picture(name, i) {
  const key = file(name, clamp(Math.floor(i + 1e-4), 0, CLIPS[name] - 1)); if (kept.has(key)) return kept.get(key);
  const image = await createImageBitmap(await (await fetch(key)).blob(), { premultiplyAlpha: "none" }); kept.set(key, image); if (kept.size > 6) { const [old, was] = kept.entries().next().value; was.close(); kept.delete(old); } return image;
}

// A screen: what is on it, and where the lens is at its first and last moment: [x, y, zoom, yaw, pitch, roll, focus]
const S = (draw, a, b = a, more = {}) => ({ draw, a, b, ...more });
// A filmed picture: from which frame, and how the lens moves on it: [x, y, zoom]
const P = (clip, from, a = [0, 0, 1.05], b = a, more = {}) => ({ clip, from, a, b, ...more });
const OLD = ["board_deck_v3.pptx", "board_deck_v4.pptx", "board_deck_v5.pptx", "board_deck_v6.pptx"];
const v6 = "board_deck_v6", FINAL = "board_deck_FINAL", F2 = "board_deck_FINAL_v2", F3 = "board_deck_FINAL_v2_THIS_ONE";
const rename = (list, from, to, at = .1, rate = 30) => (t) => files(t, list, from.slice(0, 11) + (t < at ? from.slice(11) : to.slice(11, 11 + Math.floor((t - at) * rate))));
const dennis = (list, from = .02, dark = false) => (t) => chat(t, list, { from, dark }), D = "Dennis";
const DAY = [
  [0, 2, S((t) => clock(t < .42 ? "4:41" : "4:42"), [790, 362, 3.5, -.30, .10, .03, .1], [812, 362, 4.0, -.24, .08, .02, .1])],
  [2, 2, S(dennis([["Anna", "Lunch was great"], [D, "Quick one!"]]), [520, 372, 4.3, .34, .10, -.03, -.05], [530, 372, 4.7, .28, .08, -.03, -.05])],
  [4, 1, P("phone", 2, [40, 20, 1.15], [60, 30, 1.2])],
  [5, 2, S(dennis([[D, "Quick one!"], [D, "Tiny thing"]]), [520, 366, 4.6, -.30, -.16, .04, 0], [512, 368, 5.0, -.25, -.12, .03, 0])],
  [7, 1, P("shoes", 4, [0, 60, 1.15], [0, 40, 1.22])],
  [8, 3, S(rename(OLD, v6, "board_deck_v7", .35, 12), [590, 412, 3.7, .32, .20, -.04, .0], [620, 410, 4.4, .24, .14, -.03, .0])],
  [11, 1, P("eye", 6, [-40, -10, 1.2], [-60, -10, 1.3])],
  [12, 2, S((t) => chart(t / .7), [760, 340, 2.7, -.36, .16, .03, .1], [880, 380, 3.1, -.30, .12, .02, .15])],
  [14, 1, P("pen", 4, [40, -60, 1.2], [50, -60, 1.25])],
  [15, 2, S(dennis([["Tom", "Who has the deck?"], ["Priya", "Is this the latest one?"]]), [590, 372, 3.6, .30, .12, -.02, 0], [610, 372, 3.9, .24, .10, -.02, 0])],
  [17, 2, S(rename([...OLD.slice(1), "board_deck_v7.pptx"], "board_deck_v7", FINAL, .1, 26), [620, 412, 4.0, -.34, .14, .04, 0], [640, 410, 4.4, -.28, .10, .03, 0])],
  [19, 1, P("keys", 5, [60, 10, 1.15], [80, 10, 1.25])],
  [20, 2, S((t) => numbers(t, ROWS, [3, 4], t < .3 ? "4,111" : "#REF!"), [860, 300, 3.6, .34, -.16, -.03, .1], [930, 296, 4.5, .28, -.12, -.03, .1])],
  [22, 1, S(() => clock("4:56"), [830, 362, 4.6, .26, .10, -.04, .1], [840, 362, 5.0, .22, .08, -.04, .1])],
  [23, 2, S(dennis([[D, "Tiny thing"], [D, "Before you go"]]), [540, 368, 4.3, -.28, .16, .03, 0], [548, 370, 4.7, -.22, .12, .03, 0])],
  // twice as fast from here
  [25, .5, P("printer", 2, [0, 0, 1.2])], [25.5, .5, S(rename([...OLD.slice(2), "board_deck_v7.pptx", "board_deck_FINAL.pptx"], F2, F2, 0, 99), [690, 412, 4.0, .30, .12, -.03, 0])],
  [26, .5, P("notes", 0, [-260, 0, 1.3])], [26.5, .5, P("eye", 22, [-60, -10, 1.45])],
  [27, 1, S(dennis([[D, "Before you go"], [D, "Actually, two things"]], -1), [590, 370, 4.1, .30, -.12, -.03, 0], [596, 370, 4.3, .28, -.10, -.03, 0])],
  [28, .5, P("keys", 22, [80, 20, 1.4])], [28.5, .5, P("shoes", 14, [-200, 90, 1.4])],
  [29, 1, S(rename([...OLD.slice(3), "board_deck_v7.pptx", "board_deck_FINAL.pptx", "board_deck_FINAL_v2.pptx"], F3, F3, 0, 99), [740, 412, 3.2, -.22, .10, .02, .1], [770, 412, 3.4, -.18, .10, .02, .1])],
  [30, .5, P("pen", 14, [60, -80, 1.45])], [30.5, .5, S((t) => numbers(t, ROWS, [3, 4], "#REF!"), [975, 292, 6.2, .24, .10, .04, 0])],
  [31, .5, S(() => inbox("99+"), [840, 215, 3.4, -.24, .10, .05, .1])], [31.5, .5, S(() => clock("4:58"), [850, 362, 6.4, -.16, .06, .02, .1])],
].map(([at, long, shot]) => ({ ...shot, at: at * BEAT, till: (at + long) * BEAT }));
const EVENING = [
  [PRESS - .55, P("enter", 0, [40, 40, 1.12], [50, 50, 1.2])],
  [OUT, P("door", 0, [0, 0, 1.03], [0, 0, 1.08], { warm: .7 })],
  [OUT + 2.5, S(work, [600, 330, 2.35, -.16, .08, .01, -.18], [610, 400, 2.5, -.11, .06, .01, -.18], { warm: 1, open: .11 })],
  [OUT + 5.2, P("beach", 0, [0, 0, 1.02], [0, 0, 1.06], { warm: .6 })],
  [OUT + 7.9, S((t) => chat(t, t < .75 ? [[D, "Quick one! Deck?"]] : [[D, "Quick one! Deck?"], ["Meanwhile", "Done."]], { dark: false, from: t < .75 ? -1 : .75 }), [530, 340, 3.6, .22, .10, -.02, 0], [545, 350, 3.8, .18, .08, -.02, 0], { warm: 1 })],
  [OUT + 9.8, P("dog", 4, [0, 0, 1.03], [0, 0, 1.03], { warm: .6 })],
  [OUT + 11.7, P("wall", 0, [90, 60, 1.12], [150, 110, 1.24], { warm: .5, phone: true })],
].map(([at, shot], i, all) => ({ ...shot, at, till: all[i + 1]?.[0] ?? OUT + 15.2 }));
const NAMED = OUT + 15.2, SHOTS = [...DAY, ...EVENING];

// The glass of the phone in the picture of the wall: its corners in a frame of 1920 x 1080, clockwise from the top left.
const CORNERS = [[1333, 423.6], [1570.7, 492.4], [1410.3, 940.7], [1156.6, 849.8]];
const GLASS = (() => { // the map from picture to page, as eight equations
  const to = [[0, 0], [1, 0], [1, 1], [0, 1]], M = [], R = []; CORNERS.forEach(([x, y], i) => { const [u, v] = to[i]; M.push([x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]); R.push(u, v); });
  for (let i = 0; i < 8; i++) { let p = i; for (let j = i; j < 8; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j; [M[i], M[p]] = [M[p], M[i]]; [R[i], R[p]] = [R[p], R[i]]; for (let j = 0; j < 8; j++) if (j !== i) { const f = M[j][i] / M[i][i]; for (let c = i; c < 8; c++) M[j][c] -= f * M[i][c]; R[j] -= f * R[i]; } }
  const h = R.map((r, i) => r / M[i][i]); return [h[0], h[3], h[6], h[1], h[4], h[7], h[2], h[5], 1];
})();
const name = sheet(1920, 1080), n = name.getContext("2d");
function title(t) {
  n.clearRect(0, 0, 1920, 1080); const p = ease(ramp(t, .25, .7)), q = ease(ramp(t, 1.1, .6)); n.globalAlpha = p; say("Meanwhile", 960, 520, 208, "#fbf6ec", { on: n, face: NAME, align: "center", space: -.02 });
  n.globalAlpha = q; say("It does the work. You do the rest.", 960, 618, 46, "#fbf6ec", { on: n, align: "center", weight: 500 }); n.globalAlpha = ease(ramp(t, 1.9, .6)) * .85; say("An agent for your team’s busywork", 960, 980, 28, "#fbf6ec", { on: n, align: "center", weight: 500 }); n.globalAlpha = 1;
  // Dennis has one more. It isn't yours.
  [[3.0, "Dennis", "Quick one!", WHO.Dennis], [3.75, "Meanwhile", "On it.", RED]].forEach(([from, who, what, colour], i) => { const r = out3(ramp(t, from, .3)), x = 1330, y = 64 + i * 128 + (1 - r) * -40; if (r <= 0) return; n.globalAlpha = r;
    n.fillStyle = "rgb(250 246 240 / .94)"; n.beginPath(); n.roundRect(x, y, 526, 114, 30); n.fill(); n.fillStyle = colour; n.beginPath(); n.roundRect(x + 21, y + 21, 72, 72, 19); n.fill();
    say(who[0], x + 57, y + 71, 41, "#fff", { on: n, align: "center", weight: 700 }); say(who, x + 114, y + 48, 27, "#7a7064", { on: n, weight: 650 }); say(what, x + 114, y + 88, 36, "#2b2722", { on: n, weight: 600 }); });
  n.globalAlpha = 1; return name;
}

stage.draw(async (t) => {
  const frame = Math.round(t * stage.fps), here = SHOTS.find((s) => t >= s.at - 1e-4 && t < s.till - 1e-4), look = { frame };
  if (!here && t < NAMED) return print({ ...look, kind: 2, page: message(t - TYPE) });
  if (!here) { const s = t - NAMED; return print({ ...look, kind: 1, photo: await picture("beach", 62 + s * 9), page: title(s), words: 1, move_: [0, 60, 1.25 + s * .008, mix(3, 4.6, ease(s / .8))], warm: .6, light: mix(1, .62, ease(s / .9)) }); }
  const s = t - here.at, p = s / (here.till - here.at), way = out3(p) * .5 + p * .5, at = here.a.map((v, i) => mix(v, here.b[i], way)), lurch = here.at < HUSH ? 1 - out3(s / .13) : 0;
  if (here.draw) { here.draw(s); return print({ ...look, page: glass, eye: [at[0], at[1], at[2], 2400], lean: [at[3], at[4], at[5], at[6]], warm: here.warm ?? 0, open_: here.open ?? .2, smear: [lurch * 60, lurch * 8] }); }
  const photo = await picture(here.clip, here.from + s * 24), move = { photo, move_: [at[0], at[1], at[2], 0], smear: [lurch * 70, 0], warm: here.warm ?? .1, light: here.clip === "enter" ? 1.1 : 1 };
  here.phone ? print({ ...look, ...move, kind: 3, page: phone(s), glass: GLASS }) : print({ ...look, ...move, kind: 1 });
});
Promise.all([document.fonts.load("400 60px Name"), document.fonts.load("500 60px Ui"), document.fonts.load("700 60px Ui")]);
