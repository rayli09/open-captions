const { width, height, fps } = stage;
const clamp = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, k) => a + (b - a) * k;
const land = (x, p = 3) => 1 - (1 - clamp(x)) ** p, ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
// Each word: when it is said, where its line lies, how it is set, and when the line goes.
const lines = [
  { left: 104, top: 800, size: 118, end: 3.7, words: [["And", .52], ["above", .6], ["us", .92]] },
  { left: 104, top: 924, size: 118, end: 3.7, words: [["loomed", 1.1], ["the", 1.52], ["majestic", 1.66, "slant"]] },
  { left: 104, top: 800, size: 104, end: 9.15, words: [["being", 3.84], ["awakened", 4.2], ["by", 4.74], ["the", 5.02], ["warm,", 5.24, "slant"]] },
  { left: 104, top: 914, size: 104, end: 9.15, words: [["gentle", 6.02, "slant"], ["fingers", 6.3], ["of", 6.86], ["morning", 7.18], ["sun.", 7.5]] },
  { mid: 960, top: 92, size: 132, end: 10.95, words: [["And", 9.48], ["we", 9.66], ["stood", 9.82], ["there,", 10.08]] },
  { mid: 960, top: 92, size: 132, end: 12.72, words: [["the", 11.08], ["two", 11.22], ["of", 11.44], ["us,", 11.6]] },
  { mid: 960, top: 92, size: 132, end: 14.4, words: [["side", 12.76, "slant"], ["by", 12.98, "slant"], ["side,", 13.46, "slant"]] },
  { mid: 960, top: 150, size: 50, end: 16.05, words: [["and", 14.56], ["didn’t", 15.24], ["speak.", 15.6]] },
];
for (const l of lines) {
  l.el = Object.assign(document.createElement("div"), { className: "line", innerHTML: l.words.map(([w, , c = ""]) => `<i class="${c}">${w}</i>`).join("") });
  Object.assign(l.el.style, { top: l.top + "px", fontSize: l.size + "px" });
  if (l.mid) Object.assign(l.el.style, { left: l.mid + "px", translate: "-50%", marginLeft: l.size * .115 + "px" }); else l.el.style.left = l.left + "px";
  type.append(l.el); l.parts = [...l.el.children];
}
const rock = new OffscreenCanvas(width, height).getContext("2d");
scene.width = width; scene.height = height;
const paint = stage.shader(scene, LIGHT);
let cut;
const LOOM = 1.12, HERE = 2.12, TWO = 10.96;
stage.draw(async (t) => {
  await Promise.all(["100px Anton", "500 100px Fraunces", "italic 400 100px Fraunces"].map((f) => document.fonts.load(f)));
  if (!cut) {
    rock.font = "600px Anton"; const w = rock.measureText("ROCKIES").width, wide = 1770 / w;
    rock.setTransform(wide, 0, 0, 1.36, 75, 0); rock.fillText("ROCKIES", 0, 868 / 1.36); cut = 1;
  }
  const go = land((t - LOOM) / 1.05, 4), up = land((t - LOOM - .05) / 1.1, 3), sun = ease((t - 4.1) / 4.2), day = ease((t - 9) / 2.2);
  const apart = ease((t - TWO + .25) / .7), shakes = t > LOOM && t < 3 ? Math.exp(-(t - LOOM) * 2.4) * 7 : 0;
  const s = lerp(1.0, .78, go), x = lerp(0, 1920 - 1920 * .78, go) + 100 * apart, y = height * (1 - s);
  if (t > LOOM && t < 8) stage.says("Rockies", () => {});
  paint({ plate: stage.image("plate"), subject: stage.image("subject"), george: stage.image("george"), letters: rock.canvas,
    time: t, frame: stage.frame, zoom: 1 + .012 * clamp(t / 3) + .03 * land((t - LOOM) / 8, 2), rise: 900 * (1 - up) + shakes * Math.sin(t * 61),
    wall: 1 - ease((t - LOOM) / .26), sun, day, far: lerp(1, 2.25, ease((t - 8.7) / 1.9)), two: t > TWO ? 1 : 0, still: 0,
    him: [x + shakes * Math.sin(t * 47) * .4, y, s, 0], his: [-190, 1080 * (1 - .66) + 480 * (1 - land((t - TWO) / .5, 4)), .66] });
  for (const l of lines) {
    const from = l.words[0][1], on = t >= from - .02 && t < l.end;
    l.el.style.display = on ? "" : "none"; if (!on) continue;
    const gone = clamp((t - l.end + .22) / .22); l.el.style.opacity = 1 - gone;
    l.words.forEach(([, at], i) => { const k = land((t - at + .02) / .34, 4), e = l.parts[i];
      e.style.visibility = t >= at - .02 ? "visible" : "hidden"; e.style.translate = `0 ${(1 - k) * .55 * l.size - gone * 14}px`; e.style.filter = k < .98 ? `blur(${(1 - k) * 12}px)` : "";
      e.style.color = l.end === 9.15 ? `color-mix(in oklab, #ffb45e ${100 * (1 - ease((t - at - .3) / .9))}%, #fff6ea)` : ""; });
  }
});
