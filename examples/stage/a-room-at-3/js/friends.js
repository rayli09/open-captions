// A pointer that can jump and a bird. Both stand on 0, 0, 0 and look at you.
const TIP = [[0, 0], [0, 16], [4, 12.4], [6.4, 18], [9.2, 16.8], [6.8, 11.4], [11.8, 11.4]].map(([x, y]) => [(x - 6.2) * .1, (17.6 - y) * .1]);
const wider = (pts, d) => pts.map((p, i) => { const n = pts.length, a = pts[(i + n - 1) % n], c = pts[(i + 1) % n], u = V.unit([p[0] - a[0], p[1] - a[1], 0]), v = V.unit([c[0] - p[0], c[1] - p[1], 0]), m = V.unit([u[1] + v[1], -u[0] - v[0], 0]), l = d / Math.max(.45, m[0] * u[1] - m[1] * u[0]); return [p[0] - m[0] * l, p[1] - m[1] * l]; });
solid("arrow", TIP, .2); solid("edge", wider(TIP, -.13), .15);
const eyes = (x, y, z, gap, r, to, open = 1) => { for (const s of [-1, 1]) thing([x + s * gap + to[0] * .05, y + to[1] * .05, z], [r, r * 1.35 * open, r * .5], r * .5, Math.min(r * .5, r * 1.35 * open), INK, { rough: .15 }); };
/** p: its foot. pose: lean (turns it), squash (1 is none), look, wide (eyes) */
function arrow(p, { lean = 0, squash = 1, turn = 0, gaze = [0, 0], open = 1, size = 1 } = {}) {
  group(p, [size * (2 - squash), size * squash], qmul(about(0, 0, 1, lean), about(0, 1, 0, turn)), () => { thing([0, 0, 0], [1, 1, 1], 0, 0, rgb(INK).map((v, i) => mix(v, rgb("#4f7dff")[i], AIR.stars)), { mesh: "edge", rough: .5, glow: .5 * AIR.stars }); thing([0, 0, 0], [1, 1, 1], 0, 0, "#ffffff", { mesh: "arrow", rough: .35 }); eyes(-.2, .82, .22, .13, .075, gaze, open); });
}
function bird(p, { flap = 0, lean = 0, squash = 1, turn = 0, gaze = [0, 0], open = 1, beak = 0, size = 1 } = {}) {
  group(p, [size * (2 - squash), size * squash], qmul(about(0, 1, 0, turn), about(0, 0, 1, lean)), () => {
    thing([0, .5, 0], [.44, .46, .42], .42, .42, "#ffcf2e", { rough: .55, wax: .3 }); thing([0, .38, .16], [.3, .3, .3], .3, .3, "#fff0b8", { rough: .6, wax: .3 });
    for (const s of [-1, 1]) { thing([s * (.42 + .16 * flap), .5 + .16 * flap, 0], [.24, .06, .2], .2, .06, "#f5a800", { q: about(0, 0, 1, s * (-1.25 + 1.7 * flap)), rough: .5 }); thing([s * .15, .04, .05], [.03, .07, .03], .03, .02, ORANGE); thing([s * .15, 0, .11], [.08, .025, .1], .06, .02, ORANGE); }
    eyes(0, .66, .37, .16, .065, gaze, open); for (const [y, a] of [[.545 + beak * .04, .12 + beak * .3], [.505 - beak * .04, -.05 - beak * .3]]) thing([0, y, .48], [.1, .028, .12], .08, .026, ORANGE, { q: about(1, 0, 0, -a) });
    for (const [x, a] of [[-.05, .4], [.03, -.1], [.1, -.5]]) thing([x, 1.0, 0], [.035, .12, .035], .035, .035, "#f5a800", { q: about(0, 0, 1, a) });
  });
}
const cloud = (x, y, z, s, seed) => { for (let i = 0; i < 6; i++) { const h = Math.sin(seed * 7 + i * 3.1); ball([x + (i - 2.5) * s * .75, y + s * .25 * h, z + s * .3 * Math.cos(seed + i * 2)], s * (.75 + .25 * h - .1 * Math.abs(i - 2.5)), "#ffffff", { rough: 1, wax: .8, glow: .35 }); } };
