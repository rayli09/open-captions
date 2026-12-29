// ---------------------------------------------------------------- the film: what is printed when, which picture of the room, where the camera is
import * as W from "./words.js"; import { room } from "./room.js"; import { strip, tile, badge, tick, PXM, LH } from "./print.js";
const TALL = innerHeight > innerWidth, pick = (wide, tall) => (TALL ? tall : wide), BEAT = 60 / 168, FPS = 30, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
// ---- what comes out, and on which beat its first line does; `every` = beats from line to line
const L = W.LINES, at = [4, 7, 10, 13, 17, 21, 24, 28, 30.5, 33], PLAN = [
  { b: .4, is: "small", text: W.HEAD.small, every: .5 }, { b: 1, is: "title", text: W.HEAD.title, every: .5 }, { b: 2, is: "note", text: W.HEAD.note, every: .5 }, { b: 3, is: "rule" },
  ...L.map((l, i) => ({ b: at[i] ?? 33 + i, is: "line", text: l[0], price: l[1], every: .5 })),
  ...Array.from({ length: 12 }, (_, i) => ({ b: 36 + i * .9, is: "line", text: W.AGAIN.says[i % W.AGAIN.says.length], price: W.AGAIN.price, every: .3 })), { b: 47, is: "rule" },
  { b: 48, is: "total", text: W.TOTAL[0], price: W.TOTAL[1], every: 1 }, { b: 52, is: "then", text: W.THEN[0], every: .5 }, { b: 54, is: "zero", text: W.THEN[1] }, { b: 57, is: "gap", h: .009 },
  { b: 58, is: "name", text: W.NAME }, { b: 60, is: "slogan", text: W.LINE, every: 1 }, { b: 63.5, is: "rule" }, { b: 64, is: "ask", text: W.ASK, every: .5 }, { b: 66, is: "yes", text: W.YES }, 
  { b: 74, is: "total", text: W.SAVED[0], price: W.SAVED[1], every: 2 }, { b: 78, is: "last", text: W.LAST, every: .5 }];
export const END = 89;
// ---- the shots. z = how far in; f = the point of the picture that stays (x, y from the top); sun and sky: the day goes by
const MORNING = { sun: [1.02, .98, .92], sky: [1, .99, .97], w: 0 }, NOON = { sun: [1, .93, .8], sky: [.95, .95, .95], w: 2 }, LATE = { sun: [1.02, .74, .46], sky: [.82, .78, .78], w: 5 }, DUSK = { sun: [.85, .52, .32], sky: [.74, .7, .74], w: 7 }, FRESH = { sun: [1.1, 1.05, .97], sky: [1.04, 1.04, 1.04], w: 11 };
const S = (b, room, z, f, day, o = {}) => ({ b, room, z, f, day, ...o });
const SHOTS = [
  S(0, "a", [1.0, 1.1], pick([.5, .62], [.5, .56]), MORNING), S(12, "b", pick([1.04, 1.14], [1, 1.05]), pick([.56, .62], [.5, .5]), MORNING), S(20, "a", [1.2, 1.28], pick([.5, .66], [.5, .56]), NOON), S(28, "b", pick([1.2, 1.12], [1.07, 1.02]), pick([.52, .66], [.5, .5]), NOON), S(32, "a", [1.08, 1.12], pick([.5, .62], [.5, .56]), LATE),
  S(36, "c", pick([1.26, 1.42], [1.2, 1.3]), pick([.5, 1], [.5, .9]), LATE, { again: 1 }), S(43, "d", [1.0, 1.14], pick([.6, .7], [.62, .66]), LATE, { again: 1 }),
  S(47, "a", [1.06, 1.2], pick([.5, .62], [.5, .56]), DUSK), S(58, "a", [1.02, 1.09], pick([.5, .6], [.5, .56]), FRESH)];
let film; const ready = (async () => {
await Promise.all([document.fonts.load("600 40px Plex"), document.fonts.load("700 40px Plex")]);
const image = async (f) => { if (!f) return null; const i = new Image(); i.src = "assets/" + f; await i.decode(); return i; };
const paper = await strip(PLAN, W, await image(W.LOGO)), again = tile(W.AGAIN, W.INK), R = await room(document.getElementById("film"), TALL, W, { strip: paper.canvas, again, badge: badge(W.NAME, await image(W.BADGE)) });
// how much paper has come out by beat b: a jerk for every line
const MOUTH = .0335; const jerks = []; for (const p of paper.rows) p.steps.forEach((y, i) => jerks.push([p.b + i * (p.every ?? .5), y + MOUTH]));
window.JERKS = jerks.map(([t]) => +t.toFixed(2)); const out = (b) => { let l = 0; for (const [t, y] of jerks) { if (b < t) break; l = mix(l, y, ease((b - t) / .34)); } return l; };
const kick = (b) => { let k = 0; for (const [t] of jerks) if (b >= t && b < t + 1) k = Math.max(k, Math.exp(-(b - t) * 9) * (1 - Math.exp(-(b - t) * 40))); return k; };
film = (t) => {
  const b = t / BEAT + 1e-4, i = SHOTS.findLastIndex((q) => q.b <= b), s = SHOTS[Math.max(0, i)], to = SHOTS[i + 1]?.b ?? END, p = (b - s.b) / (to - s.b), k = kick(b), db = .5 / FPS / BEAT;
  const LINE = 128 / PXM, slide = (b) => LINE * (Math.floor((b - 36) / 1.5) + ease((((b - 36) / 1.5) % 1) / .8));
  // the last seconds: the sun comes all the way in
  const glow = ease((b - 74) / 6), day = { ...s.day }; if (s.day === DUSK) { day.sun = s.day.sun.map((v) => v * (1 - .35 * ease((b - 52) / 5))); }
  R.draw({ room: s.room, zoom: mix(s.z[0], s.z[1], 1 - (1 - p) ** 1.6) * (1 + .006 * k), f: s.f, shake: [Math.sin(b * 41) * .0006 * k, .0022 * k], day, glow, wind: t + day.w * 7, out: s.again ? [9, 9] : [out(b - db), out(b + db)], again: s.again ? [slide(b - db), slide(b + db)] : null, pen: tick(clamp((b - 68) / 1.1)), penAt: paper.pen, grain: Math.floor(t * FPS + .01), lamp: b < .15 ? 0 : 1 });
};
})();
stage.draw(async (t) => { await ready; film(t); });
