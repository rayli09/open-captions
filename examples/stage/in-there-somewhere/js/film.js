// ---------------------------------------------------------------- the film

// Everything sits on beats of .4 s: from, picture. The odd one is always at 960, 480.
const CUTS = [[0, "tower"], [3.6, "eggs"], [4.4, "honey"], [4.8, "cars"], [5.2, "drawers"], [5.6, "umbrellas"], [6, "boxes"], [6.8, "tiles"], [7.6, "seats"], [8.4, "wafer"], [17.6, "tower"]];
const SAID = [[1.8, 3.6, "It’s in there somewhere."], [6.8, 7.6, "What if"], [7.6, 8.4, "you just"], [8.4, 9.8, "asked?"]];
const T = { on: 1, files: 9.8, out: 10.2, ask: 11, asked: 12.7, send: 12.9, open: 13.5, quote: 14.5, back: 17.6, off: 18.8, name: 19.4, end: 24 };
const QUESTION = "Which customer asked for invoices in Finnish?";
const MID = [960, 480], TEAL = "#2fe0cb", PALE = "#eef3f1", SOFT = "#8fa09f", GROUND = "#0c1214";

const chance = (n) => { let v = Math.imul(n ^ 0x5bd1e995, 0x27d4eb2d); v ^= v >>> 15; v = Math.imul(v, 0x85ebca6b); return ((v ^ (v >>> 13)) >>> 0) / 4294967296; };
const KINDS = [["Email", "#d8a45c"], ["Call", "#7fb0d8"], ["Contract", "#b49be0"], ["Chat", "#8fc78a"], ["Notes", "#d98b7c"]];

// One thing somebody wrote down, small. `w` is the side of its square on the screen.
function file(i, j, x, y, w, light, odd) {
  const n = (i + 40) * 97 + j * 13, [kind, colour] = odd ? KINDS[1] : KINDS[Math.floor(chance(n) * 5)], k = w / 280;
  P.save(); P.translate(x - w / 2, y - w / 2); P.scale(k, k); P.globalAlpha *= light;
  if (odd) { P.shadowColor = TEAL; P.shadowBlur = 60 * k; }
  box(P, 0, 0, 280, 280, 16, odd ? TEAL : "#182124"); P.shadowBlur = 0;
  P.fillStyle = odd ? "#0c4b46" : colour; P.beginPath(); P.arc(38, 42, 11, 0, 7); P.fill();
  P.font = "600 24px Sans"; P.textBaseline = "alphabetic"; P.textAlign = "left"; P.fillStyle = odd ? "#0c3834" : "#a9b8b6"; P.fillText(kind, 60, 50);
  P.fillStyle = odd ? "#138f82" : "#334145"; for (let l = 0; l < 5; l++) { const long = 90 + 120 * chance(n + l * 7 + 3); P.beginPath(); P.roundRect(28, 86 + l * 33, l === 0 ? long + 14 : long, l === 0 ? 16 : 11, 6); P.fill(); }
  P.restore();
}

function search(t) {
  const inn = ramp(t, T.files, .3), pitch = mix(304, 152, inOut(ramp(t, T.out, .9))), w = pitch * mix(.945, .9, inn), wave = ramp(t, T.send, .7), open = inOut(ramp(t, T.open, .55));
  P.globalAlpha = inn; P.fillStyle = GROUND; P.fillRect(0, 0, 1920, 1080);
  for (let j = -4; j <= 4; j++) for (let i = -7; i <= 7; i++) {
    const x = MID[0] + i * pitch, y = MID[1] + j * pitch; if ((!i && !j) || x < -w || x > 1920 + w || y < -w || y > 1080 + w) continue;
    const reached = clamp(wave * 9.5 - (9 - Math.hypot(i, j)) * .95 + .4); file(i, j, x, y, w * (1 - .05 * reached), mix(1, .13, reached) * (1 - .75 * open), false);
  }
  // The question, in a field at the foot.
  const field = ramp(t, T.ask - .45, .45), fy = 892 + (1 - out3(field)) * 40, typed = QUESTION.slice(0, Math.round(QUESTION.length * ramp(t, T.ask, T.asked - T.ask)));
  const veil = P.createLinearGradient(0, 700, 0, 1080); veil.addColorStop(0, "rgba(12,18,20,0)"); veil.addColorStop(.6, "rgba(12,18,20,.94)"); P.globalAlpha = field; P.fillStyle = veil; P.fillRect(0, 700, 1920, 380);
  P.save(); P.shadowColor = "rgba(0,0,0,.6)"; P.shadowBlur = 50; P.shadowOffsetY = 16; box(P, 420, fy, 1080, 92, 46, "#f3f1ea"); P.restore();
  if (typed) say(typed, 468, fy + 58, { on: P, family: "Sans", size: 34, align: "left", colour: "#141a1b", space: -.005 });
  P.font = "500 34px Sans"; P.letterSpacing = "-0.17px"; const cx = 470 + P.measureText(typed).width; P.letterSpacing = "0px"; if (t < T.send && (t < T.ask || t > T.asked ? t % .8 < .45 : true)) { P.fillStyle = "#0f9c8d"; P.fillRect(cx, fy + 27, 3, 40); }
  const press = ramp(t, T.send - .06, .06) * (1 - ramp(t, T.send + .06, .2)), lit = typed.length > 0; P.save(); P.translate(1452, fy + 46); P.scale(1 - .1 * press, 1 - .1 * press); P.fillStyle = lit ? "#0f9c8d" : "#c9c9c0"; P.beginPath(); P.arc(0, 0, 31, 0, 7); P.fill(); P.strokeStyle = "#fff"; P.lineWidth = 4.5; P.lineCap = P.lineJoin = "round"; P.beginPath(); P.moveTo(0, 13); P.lineTo(0, -12); P.moveTo(-11, -1); P.lineTo(0, -12); P.lineTo(11, -1); P.stroke(); P.restore();
  say("48,210 emails, calls, contracts and notes", 960, fy + 134, { on: P, family: "Sans", size: 25, colour: SOFT, alpha: field, space: 0 });
  // The one it was opens where it stood.
  P.globalAlpha = inn;
  if (!open) file(0, 0, ...MID, w * (1 + .12 * Math.sin(ramp(t, T.send + .3, .4) * 3.14)), 1, t >= T.files);
  else {
    const ww = mix(w, 1180, open), hh = mix(w, 560, open), x = MID[0] - ww / 2, y = mix(MID[1], 440, open) - hh / 2, read = ramp(t, T.open + .4, .35), rise = (1 - out3(read)) * 16;
    P.save(); P.shadowColor = mixed(open); P.shadowBlur = 70; box(P, x, y, ww, hh, 26, open > .98 ? "#f3f1ea" : blend(open)); P.restore();
    const l = 960 - 590 + 64, o = { on: P, align: "left" }; P.globalAlpha = read;
    say("Harju & Sons", l, 292 + rise, { ...o, size: 104, colour: "#141a1b" }); say("Sanna Harju, on a call with Priya, 3 March", l, 350 + rise, { ...o, family: "Sans", size: 30, colour: "#5b6667", space: 0 });
    const q = ramp(t, T.quote - .3, .4); P.globalAlpha = q; box(P, l, 404, 1052, 224, 18, "#e4e6de");
    say("14:32", l + 34, 460, { ...o, family: "Sans", face: "600", size: 25, colour: "#0c7a6e", space: 0 });
    // How the call sounded there.
    for (let i = 0; i < 70; i++) { const h = 5 + 27 * chance(i * 31 + 5) * (.35 + .65 * Math.abs(Math.sin(i * .21))), past = ramp(t, T.quote, 2.2) * 70 > i; P.fillStyle = past ? "#0f9c8d" : "#b4bcb5"; P.beginPath(); P.roundRect(l + 126 + i * 12.6, 450 - h / 2, 5, h, 2.5); P.fill(); }
    const lines = ["“Could we have our invoices in Finnish?", "My father reads every one of them.”"]; lines.forEach((text, i) => { const m = inOut(ramp(t, T.quote + .15 + i * 1.05, .8)); P.font = "500 46px Read"; if (!i && m) { P.fillStyle = "rgba(47,224,203,.42)"; P.fillRect(l + 30, 502, 790 * m, 50); } say(text, l + 34, 540 + i * 58, { ...o, size: 46, colour: "#141a1b" }); });
  }
}
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), blend = (p) => { const a = hex(TEAL), b = hex("#f3f1ea"); return `rgb(${a.map((v, i) => Math.round(mix(v, b[i], p)))})`; }, mixed = (p) => `rgba(47,224,203,${mix(.9, .28, p)})`;

const ALIVE = {
  eggs: (u) => ({ sweepA: [-500 + 1100 * u, .18, 420, .4] }), honey: (u) => ({ lamp: [0, -60, 170, .5 + 1.6 * u] }), cars: () => ({ lamp: [0, -60, 200, .35] }), drawers: (u) => ({ lamp: [0, -70, 220, .5] }),
  umbrellas: (u) => ({ howA: [1.01 + .02 * u, 0, 1.25, 5], lamp: [0, -60, 200, .35] }), boxes: (u) => ({ lamp: [-20, -60, 170, .4 + 1.2 * u] }), tiles: (u) => ({ howA: [1.004 + .008 * u, 0, 1.2, 0], sweepA: [-900 + 1500 * u, .8, 240, .3] }),
  seats: (u) => ({ howA: [1.004 + .008 * u, 0, 1.1, 0], lamp: [0, -60, 260, .5] }), wafer: (u) => ({ sweepA: [-900 + 1200 * u, .8, 380, .4], lamp: [0, -60, 230, .12 + .2 * Math.sin(u * 8)] }),
};

stage.draw(async (t) => {
  await ready; wipe();
  const [start, kind] = CUTS.findLast(([at]) => at <= t + 1e-6), u = t - start, said = SAID.find(([a, b]) => t >= a - 1e-6 && t < b - 1e-6);
  if (said) say(said[2], 960, 868, { size: 100, alpha: said[0] === 1.8 ? ramp(t, 1.8, .25) : 1 });
  if (kind === "wafer" && t >= T.files) search(t);
  if (kind === "tower") {
    // A tube lamp: it catches, drops, and stays.
    const late = t > 5, k = t - T.on, much = late ? (t < T.off ? 1 : 0) : k < 0 ? 0 : k < .07 ? .7 : k < .14 ? .1 : 1, near = 1.012 + .0035 * (late ? t - T.back : t);
    say("Whereabouts", 960, 640, { size: 168, alpha: ramp(t, T.name, .5) }); say("Just ask where it is.", 960, 732, { size: 56, alpha: ramp(t, T.name + .55, .5) }); say("Search for everything your team has written down", 960, 958, { family: "Sans", size: 30, alpha: ramp(t, T.name + 1.1, .5), space: 0 });
    return print(t, { a: "dark", b: "tower", much, howA: [near, 0, 1.5, 0], howB: [near, 0, 1.5, 0], lamp: [0, -52, 210, .75 * much], shade: late ? .74 : .62 });
  }
  return print(t, { a: kind, howA: [1.004 + .01 * u, 0, 1.1, 0], ...ALIVE[kind]?.(u) });
});
