// ---------------------------------------------------------------- the clock: 30 frames a second. Words and pictures change on different ones
// One word a beat. `say`: word, first frame. `shots`: picture, first frame, zoom, where it is looked at, seconds already gone. `last`: what the last word does
const ASKED = [
  { long: 87, held: 5, say: [["Could", 0], ["somebody", 9], ["stop", 27], ["the", 36], ["drip?", 45]], shots: [["tap", 0, 1.02, 0, 0, 0], ["stain", 21], ["tap", 54, 1.02, 0, 0, 1.8], ["sink", 72]], last: drips },
  { long: 96, say: [["Keep", 0], ["the", 9], ["milk", 18], ["from", 36], ["boiling", 45], ["over?", 54]], shots: [["simmer", 0], ["boiling", 27]], last: runsOver },
  { long: 87, say: [["Know", 0], ["whose", 9], ["turn", 27], ["it", 36], ["is?", 45]], shots: [["near", 0], ["four", 18]], last: passed },
]; { let f = 0; for (const q of ASKED) { q.from = f; f += q.long; } }
const EACH = 21, LONG = { said: 45, type: 66, build: 48, milk: 75, calm: 21, drip: 81, dry: 15, turn: 72, run: RUNS.length * EACH, shelf: 54, end: 105 }, AT = {}; { let f = ASKED.at(-1).from + ASKED.at(-1).long; for (const [k, n] of Object.entries(LONG)) { AT[k] = f; f += n; } AT.over = f; }

const DID = 22, STOP = 44, TURN = 57, L1 = 520, L2 = 640, SAY = 96, REST = " should fix that.";
function sentence(a = 1) { stage.says(NAME + REST, () => put(NAME + REST, { y: L1, size: SAY, fill: INK, a })); }
// the end: somebody did it, and then it is the name
function ending(f, ball) { const w0 = wide(NAME, SAY), left = W / 2 - wide(NAME + REST, SAY) / 2, stop = left + wide(NAME + " did", SAY) + 17;
  if (f < TURN) { sentence(); if (f >= DID) { stage.says("Somebody did.", () => put(NAME + " did", { x: left, y: L2, size: SAY, align: "left", fill: INK })); const p = out(ramp(f, DID + 2, STOP), 2.4); ball.splice(0, 4, mix(W + 60, stop, p), L2 - 10, 13, -(1 - p) * 30); } return; }
  const p = soft(ramp(f, TURN, TURN + 17)), size = mix(SAY, BIG, p), x = mix(left + w0 / 2, W / 2, p), y = mix(L2, NY - 40, p), end = W / 2 + wide(NAME, BIG) / 2 + 22; stage.says(NAME, () => { const at = spots(size, x); [...NAME].forEach((c, i) => c == "o" ? o(at[i], y - size * .238, size * .245) : put(c, { x: at[i], y, size, fill: INK })); });
  const going = 1 - ramp(f, TURN, TURN + 5); if (going) { put(" did", { x: left + w0, y: L2, size: SAY, align: "left", fill: INK, a: going }); sentence(going); }
  ball.splice(0, 4, mix(stop, end, p), mix(L2 - 10, NY - 54, p) - 60 * sin(PI * p), mix(13, 17, p), p * 9); const s = ramp(f, TURN + 15, TURN + 24); if (s) stage.says(LINE, () => put(LINE, { y: 668, size: 60, fill: INK, a: s })); }

// ---------------------------------------------------------------- one frame: which pictures, how they are looked at, which words
const RIGHT = [1.02, 400, 0], shot = ([n, s, z = 1.02, x = 0, y = 0, T0 = 0], g, long) => [n, max(0, g - s) / F + T0, [z * (1 + .045 * clamp((g - s) / long)), 0, x, y]];
function plan(f) {
  const u = { ma: [1.0, 0, 0, 0], T: 0, paper: 0, ball: [0, 0, 0, 0], shade: 1.8 }, on = Object.keys(AT).findLast((k) => f >= AT[k]), g = f - (AT[on] ?? 0), hand = [.006 * sin(f * .055), .006 * sin(f * .075 + 1)], near = (to) => u.ma[0] = 1 + to;
  if (!on) { const q = ASKED.findLast((q) => f >= q.from), g = f - q.from, k = max(0, q.shots.findLastIndex((s) => g >= s[1])), end = q.shots[k + 1]?.[1] ?? q.long; [u.a, u.T, u.ma] = shot(q.shots[k], g, end - q.shots[k][1]); const n = max(0, q.say.findLastIndex((w) => g >= w[1])), [w, from] = q.say[n]; u.shade = q.held || 1.2; stage.says(w, () => n == q.say.length - 1 ? q.last(g - from) : put(w)); }
  else if (on == "said") { u.paper = 1; sentence(); }
  else if (on == "type" || on == "build") { const m = f - AT.type; maker(m); const p = on == "type" ? out(ramp(g, 0, 66), 2) : out(ramp(g, 0, 40), 3), z = on == "type" ? mix(1.72, 1.8, p) : mix(1.33, 1.25, p);
      u.screen = ["simmer", 0, on == "type" ? { at: [z, 290 * z - 70 * p, 18 * z], lean: [.08 + hand[0], -.04 + hand[1], .1], turn: .012 } : { at: [z, 0, 0], lean: [-.07 + hand[0], .03 + hand[1], .05], turn: -.006 }]; }
  else if (on == "milk") { milk(g); u.screen = ["boiling", min(1.10, .1 + g / 45) , { crop: [.62, 0, 1.36], at: RIGHT, lean: [.07 + hand[0], hand[1], .1] }]; near(.03 * g / LONG.milk); }
  else if (on == "calm") { u.a = "simmer"; u.T = 2 + g / F; u.ma = [1.10 - .05 * out(ramp(g, 0, LONG.calm)), 0, 0, 0]; }
  else if (on == "drip") { drip(g); u.screen = ["tap", .8 + g / F, { crop: [.60, 0, 1.30], at: RIGHT, lean: [.07 + hand[0], hand[1], .1] }]; near(.03 * g / LONG.drip); if (g >= CALL + 4) u.screen[0] = "tapdry"; }
  else if (on == "dry") { u.a = "tapdry"; u.ma = [1.02 + .03 * g / LONG.dry, 0, 0, 0]; }
  else if (on == "turn") { turn(g); u.screen = ["lit", lampAt(g), { crop: [.52, 0, 1.14], at: RIGHT, lean: [.07 + hand[0], hand[1], .1] }]; near(.03 * g / LONG.turn); }
  else if (on == "run") { const k = min(RUNS.length - 1, floor(g / EACH)), h = g - k * EACH; running(k, h); u.screen = [RUNS[k][0], (h - EACH / 2) / F, { crop: [k == 5 ? 1.42 : .62, 0, 1.36], at: RIGHT, lean: [.07 + hand[0], hand[1], .1] }]; near(.02 + .04 * h / EACH); }
  else if (on == "shelf") { shelf(g); const p = soft(ramp(g, 0, 46)), z = mix(2.5, 1.26, p); u.screen = ["simmer", 0, { at: [z, mix(560, 0, p), mix(330, 0, p)], lean: [mix(.12, .03, p) + hand[0], mix(-.09, .02, p) + hand[1], .05], turn: mix(.03, 0, p) }]; }
  else if (on == "end" || on == "over") { u.paper = 1; ending(g, u.ball); }
  return u;
}
const px = new Uint8Array(4);
function show(f, u) { const A = u.screen ? filmed(...u.screen) : u.a ? picture(u.a, u.T, 0) : null, said = u.screen ? 0 : 1;
  GL.activeTexture(GL.TEXTURE2); GL.bindTexture(GL.TEXTURE_2D, typeTex); if (said) { GL.pixelStorei(GL.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); GL.texSubImage2D(GL.TEXTURE_2D, 0, 0, 0, W, H, GL.RGBA, GL.UNSIGNED_BYTE, type); fogs.clearRect(0, 0, 240, 135); fogs.drawImage(type, 0, 0, 240, 135); GL.bindTexture(GL.TEXTURE_2D, fogTex); GL.texSubImage2D(GL.TEXTURE_2D, 0, 0, 0, 240, 135, GL.RGBA, GL.UNSIGNED_BYTE, fog); GL.pixelStorei(GL.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); }
  use(FILM, null, [["A", A], ["B", A], ["words", typeTex], ["fog", fogTex]], { ma: u.ma, mb: u.ma, hole: [0, 0, 0, 0], ball: u.ball, melt: 0, rush: 0, paper: u.paper, bend: 0, seed: f % 977, shade: u.shade, pale: 0, blank: 0, over: 0, said, shine: u.screen ? .3 : 1 });
  GL.readPixels(W / 2, H / 2, 1, 1, GL.RGBA, GL.UNSIGNED_BYTE, px); if (!px[3]) throw Error("the graphics card is gone"); }
stage.draw(async (t) => { await ready; const f = round(t * F); ty.clearRect(0, 0, W, H); ui.setTransform(1, 0, 0, 1, 0, 0); ui.globalAlpha = 1; ui.clearRect(0, 0, W, H); show(f, plan(f)); });
