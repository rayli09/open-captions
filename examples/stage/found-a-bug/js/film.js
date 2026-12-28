const C = document.getElementById("film").getContext("2d"), INK = "#142a86";
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), out = (x) => 1 - (1 - clamp(x)) ** 4, back = (x) => { x = clamp(x) - 1; return 1 + 2.6 * x ** 3 + 1.6 * x ** 2; };
const ready = document.fonts.load("60px Young"), hall = Object.assign(document.createElement("canvas"), { width: 1920, height: 1080 }), scene = rooms(hall); let now = -1; // the hall and what happens in it: a model that js/rooms.js draws
function line(s, size, y, t, gone = 0) { // word by word, as if set down
  C.font = `${size}px Young`; C.textBaseline = "alphabetic"; C.fillStyle = INK; const space = C.measureText(" ").width, w = s.split(" "); let x = 960 - C.measureText(s).width / 2;
  for (const [i, one] of w.entries()) { const k = out((t - i * .07) / .3), l = C.measureText(one).width; if (t - i * .07 > 0) { C.globalAlpha = k * (1 - gone); C.fillText(one, x, y + (1 - k) * 46); } x += l + space; } C.globalAlpha = 1;
}
stage.draw(async (t) => {
  await ready; const n = Math.min(LAST, Math.floor(t * 24 + 1e-3)); const p = n - n % STEP;
  if (p !== now) { (await scene)(p / 24); now = p; }
  C.globalAlpha = 1; C.imageSmoothingQuality = "high"; C.drawImage(hall, 0, 0);
  if (t >= BUG && t < LEAVE) line(FOUND, 176, 300, t - BUG - .5);
  if (t >= LEAVE) {
    const e = t - CRASH2, shake = e > 0 ? 16 * Math.exp(-6 * e) * Math.sin(e * 60) : 0, d = clamp((t - LEAVE) / .5); C.save(); C.translate(0, shake);
    const g = C.createLinearGradient(0, 0, 0, 760); g.addColorStop(0, `rgba(238,243,236,${.8 * d})`); g.addColorStop(.72, `rgba(238,243,236,${.7 * d})`); g.addColorStop(1, "rgba(238,243,236,0)"); C.fillStyle = g; C.fillRect(0, -40, 1920, 800);
    const s = t - LEAVE - .4; C.font = "244px Young"; C.fillStyle = INK; let x = 960 - C.measureText(NAME).width / 2; const tip = e > 0 ? out(e / .16) * (1 + .5 * Math.exp(-3.4 * e) * Math.cos(e * 15)) : 0;
    for (const [i, c] of [...NAME].entries()) { const k = back((s - i * .035) / .32), l = C.measureText(c).width; if (s > i * .035) { C.save(); C.globalAlpha = clamp((s - i * .035) / .1); C.translate(x + l * .2, 390 + (1 - k) * 70); if (i === NAME.length - 1) C.rotate(.36 * tip); C.fillText(c, -l * .2, 0); C.restore(); } x += l; }
    C.globalAlpha = 1; if (e < .55) line(TAG, 74, 530, t - LEAVE - 1.05, clamp((e - .4) / .15)); else line(AGAIN, 74, 530, e - .6); C.restore();
  }
});
